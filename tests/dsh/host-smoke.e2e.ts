// This test is copied into the pinned upstream DSH test tree by CI.
// Real host, loader, session, Markdown and browser; only model output is scripted.
import { resolve } from 'node:path'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { expect, it } from 'vitest'
import type { GenerateOptions, StreamChunk } from '@deepseek-ai/dsh-llm'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'
import type {} from '@deepseek-ai/dsh-agent-default-model'
import { launchWebScaffold } from './scaffold.ts'
import { connectFreshWorkspace, newEnglishPage, writeComposerDraft } from './support.ts'

const provider = 'dsh-openui-smoke'
const model = 'fixed-program'
const program = 'root = Col([Title("OpenUI host smoke"), Text("Rendered inside DSH")])'
const overBudgetRoot = 'root = Col([Title("OpenUI source fallback")])'
const overBudgetProgram = [overBudgetRoot, ...Array.from({ length: 128 }, (_, i) => `item${i} = 0`)].join('\n')
const overBudgetRuntime = 'root = Col(@Each(rows, i, Col(@Each(rows, j, Text(i + j)))))\nrows = @Range(0, 40)'
const reply = 'Before the widget.\n\n```openui\n' + program + '\n```\n\nAfter the widget.\n\n' +
  '```openui\n' + overBudgetProgram + '\n```\n\n' +
  '```openui\n' + overBudgetRuntime + '\n```\n\n```text\nordinary code\n```'
class Adapter extends LlmAdapter {
  requests: GenerateOptions[] = []
  override async listModels(name: string) { return [{ provider: name, id: model, name: model }] }
  override async *stream(_options: GenerateOptions): AsyncIterable<StreamChunk> {
    this.requests.push(_options)
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: reply }
    yield { type: 'block-end', index: 0, block: { type: 'text', text: reply } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}
it('renders admitted OpenUI, falls back for oversized programs, and restores source on unload', async () => {
  const packageDir = process.env.DSH_OPENUI_PLUGIN_DIR
  if (!packageDir) throw new Error('DSH_OPENUI_PLUGIN_DIR is required')
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(packageDir, 'package.json')] })
  const browser = await chromium.launch()
  try {
    const adapter = new Adapter()
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], adapter), 'dsh-openui smoke adapter')
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider, model })
    const entry = await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const page = await newEnglishPage(browser)
    const pageErrors: string[] = []
    page.on('pageerror', e => pageErrors.push(e.message))
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const settled = scaffold.whenTurnSettled(30_000)
    await writeComposerDraft(page, input, 'Show the fixed OpenUI fixture.')
    await input.press('Enter')
    await settled
    expect(adapter.requests).toHaveLength(1)
    expect(JSON.stringify(adapter.requests[0]?.messages)).toContain('DSH OpenUI local UI (experimental)')
    const fence = page.locator('[data-dsh-openui-fence]')
    await fence.getByRole('heading', { name: 'OpenUI host smoke' }).waitFor({ timeout: 15_000 })
    expect(await fence.getByText('Rendered inside DSH', { exact: true }).count()).toBe(1)
    await page.getByText('Before the widget.', { exact: true }).waitFor()
    await page.getByText('After the widget.', { exact: true }).waitFor()
    const unavailable = page.getByRole('region', { name: 'Interface unavailable' })
    await unavailable.waitFor({ timeout: 15_000 })
    expect(await unavailable.getByText('Show source').count()).toBe(1)
    await unavailable.getByText('Show source').click()
    await page.locator('pre').filter({ hasText: overBudgetRoot }).waitFor()
    await page.locator('pre').filter({ hasText: 'rows = @Range(0, 40)' }).waitFor()
    expect(await fence.count()).toBe(1)
    expect(await page.getByRole('heading', { name: 'OpenUI source fallback', exact: true }).count()).toBe(0)
    await page.locator('pre').filter({hasText:'ordinary code'}).waitFor()
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm2-dsh.png'), fullPage: true })
    scaffold.ctx.loader.remove(entry)
    await fence.waitFor({ state: 'detached', timeout: 15_000 })
    await page.locator('pre').filter({ hasText: program }).waitFor({ timeout: 15_000 })
    expect(pageErrors).toEqual([])
  } finally {
    await browser.close()
    await scaffold.close()
  }
}, 120_000)

it('filters the production task board locally and sends only the visible tasks to its own session', async () => {
  const code = await readFile(join(process.env.DSH_OPENUI_FIXTURES_DIR!, 'native-task-board.oui'), 'utf8')
  const adapter = new FollowUpAdapter('\x60\x60\x60openui\n' + code + '\x60\x60\x60')
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(process.env.DSH_OPENUI_PLUGIN_DIR!, 'package.json')] })
  const browser = await chromium.launch()
  try {
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], adapter), 'native task board adapter')
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider, model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const page = await newEnglishPage(browser)
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const first = scaffold.whenTurnSettled(60_000)
    void first.catch(() => undefined)
    await writeComposerDraft(page, input, 'Show the production task board.')
    await input.press('Enter')
    const sessionId = await first
    const fence = page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]').first()
    const table = fence.getByRole('table')
    await fence.getByText('Showing 3 tasks', { exact: true }).waitFor()
    expect(await table.getByText('Export preview', { exact: true }).count()).toBe(1)
    await fence.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'dsh-task-board-all.png') })
    await fence.getByRole('radio', { name: 'Blocked', exact: true }).click()
    await fence.getByText('Showing 2 tasks', { exact: true }).waitFor()
    expect(await table.getByText('Review color', { exact: true }).count()).toBe(1)
    expect(await table.getByText('Polish subtitles', { exact: true }).count()).toBe(1)
    expect(await table.getByText('Export preview', { exact: true }).count()).toBe(0)
    expect(adapter.calls).toHaveLength(1)
    await fence.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'dsh-task-board-filtered.png') })

    const explain = fence.getByRole('button', { name: 'Explain selection', exact: true })
    const dialog = page.getByRole('dialog', { name: 'Review before sending' })
    await explain.click()
    await dialog.waitFor()
    const expected = '{"filter":"Blocked","tasks":["Review color","Polish subtitles"]}'
    expect(await dialog.locator('pre').textContent()).toContain(expected)
    await fence.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'dsh-task-board-confirm.png') })
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await dialog.waitFor({ state: 'detached' })
    expect(adapter.calls).toHaveLength(1)

    await explain.click()
    await dialog.waitFor()
    const second = scaffold.whenTurnSettled(60_000)
    void second.catch(() => undefined)
    await dialog.getByRole('button', { name: 'Confirm and send', exact: true }).click()
    expect(await second).toBe(sessionId)
    await page.getByText('FOLLOW_UP_RECEIVED', { exact: true }).waitFor()
    expect(adapter.calls).toHaveLength(2)
    expect(JSON.stringify(adapter.calls[1]?.messages)).toContain(JSON.stringify(expected).slice(1, -1))
  } finally { await browser.close(); await scaffold.close() }
}, 120_000)

const streamPrefix = 'Before streaming.\n\n```openui\nroot = Col([title, body])\ntitle = Title("Streaming title")\n'
const streamBody = 'body = Text("Streaming body")\n'
const streamSuffix = '```\n\nAfter streaming.'
class GatedAdapter extends LlmAdapter {
  private growNow!: () => void
  private finishNow!: () => void
  private growGate = new Promise<void>(resolve => { this.growNow = resolve })
  private finishGate = new Promise<void>(resolve => { this.finishNow = resolve })
  grow() { this.growNow() }
  finish() { this.finishNow() }
  override async listModels(name: string) { return [{ provider: name, id: model, name: model }] }
  override async *stream(_options: GenerateOptions): AsyncIterable<StreamChunk> {
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: streamPrefix }
    await this.growGate
    yield { type: 'text-delta', index: 0, text: streamBody }
    yield { type: 'text-delta', index: 0, text: streamSuffix }
    await this.finishGate
    yield { type: 'block-end', index: 0, block: { type: 'text', text: streamPrefix + streamBody + streamSuffix } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

it('renders before the fence closes, retains the first node and settles after the whole message', async () => {
  const packageDir = process.env.DSH_OPENUI_PLUGIN_DIR
  if (!packageDir) throw new Error('DSH_OPENUI_PLUGIN_DIR is required')
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(packageDir, 'package.json')] })
  const adapter = new GatedAdapter()
  const browser = await chromium.launch()
  try {
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], adapter), 'dsh-openui streaming adapter')
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider, model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const page = await newEnglishPage(browser)
    const pageErrors: string[] = []
    page.on('pageerror', e => pageErrors.push(e.message))
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const settled = scaffold.whenTurnSettled(60_000)
    void settled.catch(() => undefined)
    await writeComposerDraft(page, input, 'Show a streaming OpenUI fixture.')
    await input.press('Enter')
    const fence = page.locator('[data-dsh-openui-fence]')
    const first = fence.getByRole('heading', { name: 'Streaming title', exact: true })
    await first.waitFor({ state: 'visible', timeout: 15_000 })
    expect(await fence.getAttribute('data-openui-streaming')).toBe('true')
    expect(await fence.locator('[inert]').count()).toBe(1)
    expect(await fence.getByText('Streaming body', { exact: true }).count()).toBe(0)
    await first.evaluate(el => el.setAttribute('data-retained', 'yes'))
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm3-streaming.png'), fullPage: true })
    adapter.grow()
    await fence.getByText('Streaming body', { exact: true }).waitFor({ state: 'visible' })
    await page.getByText('After streaming.', { exact: true }).waitFor()
    expect(await fence.getAttribute('data-openui-streaming')).toBe('true')
    expect(await first.getAttribute('data-retained')).toBe('yes')
    adapter.finish()
    await settled
    await page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]').waitFor()
    expect(await fence.locator('[inert]').count()).toBe(0)
    expect(await first.getAttribute('data-retained')).toBe('yes')
    expect(await first.textContent()).toBe('Streaming title')
    expect(await fence.getByText('Streaming body', { exact: true }).count()).toBe(1)
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm3-settled.png'), fullPage: true })
    expect(pageErrors).toEqual([])
  } finally {
    adapter.grow()
    adapter.finish()
    await browser.close()
    await scaffold.close()
  }
}, 120_000)

class LocalControlsAdapter extends LlmAdapter {
  calls = 0
  constructor(private readonly answer: string) { super() }
  override async listModels(name: string) { return [{ provider: name, id: model, name: model }] }
  override async *stream(_options: GenerateOptions): AsyncIterable<StreamChunk> {
    this.calls++
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: this.answer }
    yield { type: 'block-end', index: 0, block: { type: 'text', text: this.answer } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

it('keeps counter, slider and checklist local, isolates two real fences and resets defaults', async () => {
  const packageDir = process.env.DSH_OPENUI_PLUGIN_DIR
  const fixturesDir = process.env.DSH_OPENUI_FIXTURES_DIR
  if (!packageDir || !fixturesDir) throw new Error('plugin and fixture directories are required')
  const code = (await readFile(join(fixturesDir, 'm4-interaction.oui'), 'utf8')).trimEnd()
  const fenceText = '\n\n```openui\n' + code + '\n```\n\n'
  const adapter = new LocalControlsAdapter('First controls.' + fenceText + 'Second controls.' + fenceText)
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(packageDir, 'package.json')] })
  const browser = await chromium.launch()
  try {
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], adapter), 'dsh-openui local controls adapter')
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider, model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const page = await newEnglishPage(browser)
    const pageErrors: string[] = []
    page.on('pageerror', e => pageErrors.push(e.message))
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const settled = scaffold.whenTurnSettled(60_000)
    void settled.catch(() => undefined)
    await writeComposerDraft(page, input, 'Show two independent local control fixtures.')
    await input.press('Enter')
    await settled
    const fences = page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]')
    await fences.nth(1).getByText('Count: 3', { exact: true }).waitFor({ timeout: 15_000 })
    expect(await fences.count()).toBe(2)
    const first = fences.nth(0)
    const second = fences.nth(1)
    await first.getByRole('button', { name: 'Increment', exact: true }).click()
    await first.getByText('Count: 4', { exact: true }).waitFor()
    await first.getByRole('slider', { name: 'Volume' }).press('End')
    await first.getByText('Volume: 100', { exact: true }).waitFor()
    await first.getByRole('checkbox', { name: 'Implement', exact: true }).click()
    await first.getByText('Completed: 2 / 3', { exact: true }).waitFor()
    expect(await second.getByText('Count: 3', { exact: true }).count()).toBe(1)
    expect(await second.getByText('Volume: 40', { exact: true }).count()).toBe(1)
    expect(await second.getByText('Completed: 1 / 3', { exact: true }).count()).toBe(1)
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm4-interaction.png'), fullPage: true })
    await first.getByRole('button', { name: 'Reset', exact: true }).click()
    await first.getByText('Count: 3', { exact: true }).waitFor()
    await first.getByText('Volume: 40', { exact: true }).waitFor()
    await first.getByText('Completed: 1 / 3', { exact: true }).waitFor()
    expect(adapter.calls).toBe(1)
    expect(await input.textContent()).toBe('')
    expect(pageErrors).toEqual([])
  } finally {
    await browser.close()
    await scaffold.close()
  }
}, 120_000)

class FollowUpAdapter extends LlmAdapter {
  calls: GenerateOptions[] = []
  constructor(private readonly firstAnswer?: string) { super() }
  override async listModels(name: string) { return [{ provider: name, id: model, name: model }] }
  override async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    this.calls.push(options)
    const answer = this.calls.length === 1
      ? (this.firstAnswer ?? '\x60\x60\x60openui\nroot = Col([Title("Choose a volume"), slider, send])\n$volume = 40\nslider = Slider($volume, 0, 100, 1, "Volume", "%")\nsend = Button("Explain selection", @ToAssistant("Explain volume", $volume))\n\x60\x60\x60')
      : 'FOLLOW_UP_RECEIVED'
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: answer }
    yield { type: 'block-end', index: 0, block: { type: 'text', text: answer } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}
it('proposes a selected value, protects a draft and submits only after native confirmation', async () => {
  const packageDir = process.env.DSH_OPENUI_PLUGIN_DIR!
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(packageDir, 'package.json')] })
  const adapter = new FollowUpAdapter()
  const browser = await chromium.launch()
  try {
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], adapter), 'dsh-openui follow-up adapter')
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider, model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const page = await newEnglishPage(browser)
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const first = scaffold.whenTurnSettled(60_000)
    void first.catch(() => undefined)
    await writeComposerDraft(page, input, 'Show follow-up fixture.')
    await input.press('Enter')
    const sessionId = await first
    const fence = page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]').first()
    await fence.getByRole('slider', { name: 'Volume' }).press('End')
    await writeComposerDraft(page, input, 'Do not overwrite this draft')
    await fence.getByRole('button', { name: 'Explain selection' }).click()
    const dialog = page.getByRole('dialog', { name: 'Review before sending' })
    const confirm = dialog.getByRole('button', { name: 'Confirm and send', exact: true })
    await confirm.waitFor()
    expect(adapter.calls.length).toBe(1)
    expect(await dialog.locator('pre').textContent()).toContain('100')
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm6-confirm.png') })
    await confirm.click()
    await fence.getByText('Follow-up blocked: session busy or draft not empty.', { exact: true }).waitFor()
    expect(await input.textContent()).toContain('Do not overwrite this draft')
    expect(adapter.calls.length).toBe(1)
    await writeComposerDraft(page, input, '')
    await fence.getByRole('button', { name: 'Explain selection' }).click()
    await dialog.waitFor()
    const second = scaffold.whenTurnSettled(60_000)
    void second.catch(() => undefined)
    await confirm.click()
    expect(await second).toBe(sessionId)
    await page.getByText('FOLLOW_UP_RECEIVED', { exact: true }).waitFor()
    expect(adapter.calls.length).toBe(2)
    expect(JSON.stringify(adapter.calls[1]?.messages)).toContain('Selected data (JSON)')
    expect(JSON.stringify(adapter.calls[1]?.messages)).toContain('100')
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm6-followup.png') })
  } finally { await browser.close(); await scaffold.close() }
}, 120_000)


it('switches between real session scopes and reopens history without automatic follow-up', async () => {
  const packageDir = process.env.DSH_OPENUI_PLUGIN_DIR!
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(packageDir, 'package.json')] })
  const adapter = new FollowUpAdapter()
  const browser = await chromium.launch()
  try {
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], adapter), 'dsh-openui lifecycle adapter')
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider, model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const page = await newEnglishPage(browser)
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const first = scaffold.whenTurnSettled(60_000)
    void first.catch(() => undefined)
    await writeComposerDraft(page, input, 'Lifecycle session A')
    await input.press('Enter')
    const a = await first
    const fence = page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]').first()
    const dialog = page.getByRole('dialog', { name: 'Review before sending' })
    await fence.getByRole('button', { name: 'Explain selection' }).click()
    await dialog.waitFor()
    expect(adapter.calls).toHaveLength(1)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await dialog.waitFor({ state: 'detached' })

    await page.getByRole('button', { name: 'New session', exact: true }).last().click()
    await page.getByText('Into the Unknown', { exact: true }).waitFor()
    const second = scaffold.whenTurnSettled(60_000)
    void second.catch(() => undefined)
    await writeComposerDraft(page, input, 'Lifecycle session B')
    await input.press('Enter')
    const b = await second
    expect(b).not.toBe(a)
    expect(adapter.calls).toHaveLength(2)
    await page.getByText('FOLLOW_UP_RECEIVED', { exact: true }).waitFor()
    expect(await page.locator('[data-dsh-openui-fence]').count()).toBe(0)

    await page.locator('[data-row-key="session:' + a + '"]').click()
    await fence.getByRole('button', { name: 'Explain selection' }).waitFor()
    expect(adapter.calls).toHaveLength(2)
    await page.reload()
    await fence.getByRole('button', { name: 'Explain selection' }).waitFor({ timeout: 30_000 })
    expect(await page.getByRole('dialog', { name: 'Review before sending' }).count()).toBe(0)
    expect(adapter.calls).toHaveLength(2)
    await fence.getByRole('slider', { name: 'Volume' }).press('End')
    await fence.getByRole('button', { name: 'Explain selection' }).click()
    const followUp = scaffold.whenTurnSettled(60_000)
    void followUp.catch(() => undefined)
    await page.getByRole('dialog', { name: 'Review before sending' })
      .getByRole('button', { name: 'Confirm and send' }).click()
    expect(await followUp).toBe(a)
    expect(adapter.calls).toHaveLength(3)
    expect(JSON.stringify(adapter.calls[2]?.messages)).toContain('Selected data (JSON)')
    expect(JSON.stringify(adapter.calls[2]?.messages)).toContain('100')
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm6-history-followup.png') })
  } finally { await browser.close(); await scaffold.close() }
}, 120_000)


it('validates official Form and submits only native context and the named form fields', async () => {
  const code = await readFile(join(process.env.DSH_OPENUI_FIXTURES_DIR!, 'native-form.oui'), 'utf8')
  const adapter = new FollowUpAdapter('\x60\x60\x60openui\n' + code + '\x60\x60\x60')
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(process.env.DSH_OPENUI_PLUGIN_DIR!, 'package.json')] })
  const browser = await chromium.launch()
  try {
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], adapter), 'native form adapter')
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider, model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const page = await newEnglishPage(browser)
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const first = scaffold.whenTurnSettled(60_000)
    void first.catch(() => undefined)
    await writeComposerDraft(page, input, 'Show the native form.')
    await input.press('Enter')
    const id = await first
    const fence = page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]').first()
    const submit = fence.getByRole('button', { name: 'Submit form', exact: true })
    await submit.click()
    await fence.getByRole('alert').first().waitFor()
    expect(await page.getByRole('dialog', { name: 'Review before sending' }).count()).toBe(0)
    expect(adapter.calls).toHaveLength(1)
    await fence.getByRole('textbox', { name: /Name/ }).fill('Alice')
    await fence.getByRole('textbox', { name: /Note/ }).fill('Synthetic note')
    await submit.click()
    const dialog = page.getByRole('dialog', { name: 'Review before sending' })
    await dialog.waitFor()
    const message = await dialog.locator('pre').textContent()
    expect(message).toContain('{"name":"Alice"}')
    expect(message).toContain('{"noteInput":"Synthetic note"}')
    expect(message).not.toContain('UNRELATED_FIXTURE_VALUE')
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'native-form-confirm.png'), fullPage: true })
    const second = scaffold.whenTurnSettled(60_000)
    void second.catch(() => undefined)
    await dialog.getByRole('button', { name: 'Confirm and send' }).click()
    expect(await second).toBe(id)
    expect(adapter.calls).toHaveLength(2)
    await page.getByText('FOLLOW_UP_RECEIVED', { exact: true }).waitFor()
  } finally { await browser.close(); await scaffold.close() }
}, 120_000)
