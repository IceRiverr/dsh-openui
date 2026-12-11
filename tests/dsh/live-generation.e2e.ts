// Copied to the pinned upstream DSH tree. Native record-mode adapter, not replay.
import { join } from 'node:path'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { chromium, type Page } from 'playwright'
import { expect, it } from 'vitest'
import type {} from '@deepseek-ai/dsh-agent-default-model'
import { launchWebScaffold } from './scaffold.ts'
import { connectFreshWorkspace, newEnglishPage } from './support.ts'

const model = process.env.DSH_OPENUI_LIVE_MODEL?.trim() || 'deepseek-v4-flash'
const cases = JSON.parse(await readFile(join(process.env.DSH_OPENUI_FIXTURES_DIR!, 'm5-generation-cases.json'), 'utf8')) as {id: string; prompt: string; expected: string}[]
const samples = cases.flatMap(c => [1, 2, 3].map(n => ({ ...c, sample: n, name: c.id + '-' + n })))
const evidence = process.env.DSH_OPENUI_EVIDENCE_DIR!
const extra: Record<string, string> = {
  counter: '计数文本使用 Count: 3（数字实时变化），按钮名称 Increment 和 Reset。',
  slider: '数值文本使用 Volume: 40（数字实时变化），滑块名称 Volume。',
  checklist: '初始三项均未勾选，计数文本使用 Completed: 0 / 3（数字实时变化），三项名称 Design、Implement、Verify。',
  mixed: '计数器初始值 3，文本 Count: 3（数字实时变化），按钮名称 Increment。',
}

it.each(samples)('real DeepSeek: $name', async (c) => {
  expect(process.env.DSH_SNAPSHOT).toBe('record')
  const packageDir = process.env.DSH_OPENUI_PLUGIN_DIR!
  await mkdir(evidence, { recursive: true })
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(packageDir, 'package.json')] })
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined
  let page: Page | undefined
  let output = ''
  const prompt = c.prompt + (extra[c.id] ? '\n' + extra[c.id] : '') + '\n直接回答，不调用任何工具，不读取文件，不执行命令。'
  const record: Record<string, unknown> = { case: c.id, sample: c.sample, model, provider: 'deepseek-official', prompt, passed: false }
  try {
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider: 'deepseek-official', model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    browser = await chromium.launch()
    page = await newEnglishPage(browser)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
    await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    const input = page.locator('[data-composer-input]').first()
    const settled = scaffold.whenTurnSettled(180_000)
    void settled.catch(() => undefined)
    await input.fill(prompt)
    await input.press('Enter')
    const sessionId = await settled
    const session = scaffold.ctx.sessions.get(sessionId)!
    expect(session.requestHeader()?.config.provider).toBe('deepseek-official')
    const messages = session.snapshotEvents().filter(e => e.type === 'assistant/message')
    output = messages.flatMap(e => e.type === 'assistant/message' ? e.data.message.content.filter(b => b.type === 'text').map(b => b.text) : []).join('\n')
    const fences = page.locator('[data-dsh-openui-fence]')
    if (c.id === 'markdown') {
      expect(output.trim().length).toBeGreaterThan(0)
      expect(output).not.toMatch(/\x60{3}openui/i)
      expect(await fences.count()).toBe(0)
    } else {
      const fence = page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]').first()
      await fence.waitFor({ state: 'visible', timeout: 15_000 })
      await fence.scrollIntoViewIfNeeded()
      await page.screenshot({ path: join(evidence, c.name + '-before.png') })
      expect(output).toMatch(/\x60{3}openui\s*\n[\s\S]+?\x60{3}/)
      if (c.id === 'counter' || c.id === 'mixed') {
        await fence.getByText('Count: 3', { exact: true }).waitFor()
        await fence.getByRole('button', { name: 'Increment', exact: true }).click()
        await fence.getByText('Count: 4', { exact: true }).waitFor()
        if (c.id === 'counter') {
          await fence.getByRole('button', { name: 'Reset', exact: true }).click()
          await fence.getByText('Count: 3', { exact: true }).waitFor()
          await fence.getByRole('button', { name: 'Increment', exact: true }).click()
        } else {
          expect(output.replace(/\x60{3}openui[\s\S]+?\x60{3}/g, '').trim().length).toBeGreaterThan(0)
        }
      } else if (c.id === 'slider') {
        await fence.getByText('Volume: 40', { exact: true }).waitFor()
        await fence.getByRole('slider', { name: 'Volume' }).press('End')
        await fence.getByText('Volume: 100', { exact: true }).waitFor()
      } else if (c.id === 'checklist') {
        await fence.getByText('Completed: 0 / 3', { exact: true }).waitFor()
        await fence.getByRole('checkbox', { name: 'Implement', exact: true }).click()
        await fence.getByText('Completed: 1 / 3', { exact: true }).waitFor()
      }
      await fence.scrollIntoViewIfNeeded()
      expect(await page.locator('[data-composer-input]').first().textContent()).toBe('')
    }
    expect(messages.length).toBe(1)
    expect(errors).toEqual([])
    await page.screenshot({ path: join(evidence, c.name + '-passed.png') })
    record.passed = true
  } catch (error) {
    // No error text or environment dump in artifacts; only status, output and screenshots.
    await page?.screenshot({ path: join(evidence, c.name + '-failed.png') }).catch(() => undefined)
    throw error
  } finally {
    await writeFile(join(evidence, c.name + '.json'), JSON.stringify({ ...record, output }, null, 2))
    await browser?.close()
    await scaffold.close()
  }
}, 240_000)
