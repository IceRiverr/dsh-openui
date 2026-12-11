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
const program = 'root = Stack([Title("OpenUI host smoke"), Text("Rendered inside DSH")])'
const reply = 'Before the widget.\n\n```openui\n' + program + '\n```\n\nAfter the widget.\n\n```text\nordinary code\n```'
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
it('loads the built external plugin, renders settled openui fence, and restores source on unload', async () => {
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
    await page.locator('pre').filter({hasText:'ordinary code'}).waitFor()
    await page.screenshot({ path: resolve(process.env.DSH_OPENUI_EVIDENCE_DIR ?? '.', 'm2-dsh.png'), fullPage: true })
    scaffold.ctx.loader.remove(entry)
    await fence.waitFor({ state: 'detached', timeout: 15_000 })
    await page.locator('pre').filter({ hasText: 'root = Stack' }).waitFor({ timeout: 15_000 })
    expect(pageErrors).toEqual([])
  } finally {
    await browser.close()
    await scaffold.close()
  }
}, 120_000)

const streamPrefix = 'Before streaming.\n\n```openui\nroot = Stack([title, body])\ntitle = Title("Streaming title")\n'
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
    const first = fence.locator('h2').filter({ hasText: 'Streaming title' })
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
    expect(await fence.locator('h2, p').allTextContents()).toEqual(['Streaming title', 'Streaming body'])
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
