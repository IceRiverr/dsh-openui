// This test is copied into the pinned upstream DSH test tree by CI.
// Real host, loader, session, Markdown and browser; only model output is scripted.
import { resolve } from 'node:path'
import { join } from 'node:path'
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
  override async listModels(name: string) { return [{ provider: name, id: model, name: model }] }
  override async *stream(_options: GenerateOptions): AsyncIterable<StreamChunk> {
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
    scaffold.ctx.effect(() => scaffold.ctx.llm.registerAdapter([provider], new Adapter()), 'dsh-openui smoke adapter')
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
