// Native record mode: actual DeepSeek, real DSH host and Chromium.
import { join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, type Page } from 'playwright'
import { expect, it } from 'vitest'
import type {} from '@deepseek-ai/dsh-agent-default-model'
import { launchWebScaffold } from './scaffold.ts'
import { connectFreshWorkspace, newEnglishPage } from './support.ts'

const model = process.env.DSH_OPENUI_LIVE_MODEL?.trim() || 'deepseek-v4-flash'
const evidence = process.env.DSH_OPENUI_EVIDENCE_DIR!
const cases = [
  {
    id: 'volume',
    prompt: '请生成可操作的 OpenUI 音量滑块，初始40，范围0到100，步长1，名称Volume。按钮名称Explain selection。用原生@ToAssistant及显式dshOpenUI标记，让按钮将实时数值作为selection（单个数字，不是字符串）交给Agent。后续收到确认的消息时，用简短普通文本复述选中的数值。不要调用工具。',
    expected: 100,
  },
  {
    id: 'checklist',
    prompt: '请生成OpenUI三项可独立勾选的清单，初始均未勾选，名称Design、Implement、Verify。按钮名称Explain selection。用原生@ToAssistant及显式dshOpenUI标记，将当前选择作为selection对象提交给Agent：键为design、implement、verify，值为对应布尔值。后续收到确认消息时，用简短普通文本复述选中的项目，不调用工具。',
    expected: { design: true, implement: false, verify: true },
  },
]
const samples = cases.flatMap(c => [1, 2, 3].map(n => ({ ...c, name: c.id + '-' + n })))
const delimiter = '\n\nSelected data (JSON):\n'

it.each(samples)('live follow-up: $name', async c => {
  expect(process.env.DSH_SNAPSHOT).toBe('record')
  await mkdir(evidence, { recursive: true })
  const scaffold = await launchWebScaffold({ extraInstallAnchors: [join(process.env.DSH_OPENUI_PLUGIN_DIR!, 'package.json')] })
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined
  let page: Page | undefined
  const record: Record<string, unknown> = { model, provider: 'deepseek-official', case: c.name, prompt: c.prompt, expected: c.expected, passed: false }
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
    const first = scaffold.whenTurnSettled(180_000)
    void first.catch(() => undefined)
    await input.fill(c.prompt)
    await input.press('Enter')
    const id = await first
    const session = scaffold.ctx.sessions.get(id)!
    expect(session.requestHeader()?.config.provider).toBe('deepseek-official')
    const assistantTexts = () => session.snapshotEvents().flatMap(e => e.type === 'assistant/message'
      ? [e.data.message.content.filter(b => b.type === 'text').map(b => b.text).join('')] : [])
    const userTexts = () => session.snapshotEvents().flatMap(e => e.type === 'user/message' && e.data.source.kind === 'user'
      ? [e.data.content.filter(b => b.type === 'text').map(b => b.text).join('')] : [])
    record.firstOutput = assistantTexts()
    expect(assistantTexts()).toHaveLength(1)
    expect(userTexts()).toHaveLength(1)
    const fence = page.locator('[data-dsh-openui-fence][data-openui-streaming="false"]').first()
    await fence.waitFor({ state: 'visible', timeout: 15_000 })
    if (c.id === 'volume') await fence.getByRole('slider', { name: 'Volume', exact: true }).press('End')
    else {
      await fence.getByRole('checkbox', { name: 'Design', exact: true }).click()
      await fence.getByRole('checkbox', { name: 'Verify', exact: true }).click()
    }
    const trigger = fence.getByRole('button', { name: 'Explain selection', exact: true })
    const confirmation = fence.getByRole('region', { name: 'OpenUI follow-up confirmation' })
    const send = confirmation.getByRole('button', { name: 'Send follow-up', exact: true })
    await trigger.click()
    await send.waitFor()
    const proposed = (await confirmation.locator('pre').textContent())!
    record.proposed = proposed
    expect(proposed).toContain(delimiter)
    expect(JSON.parse(proposed.split(delimiter)[1]!)).toEqual(c.expected)
    await page.screenshot({ path: join(evidence, c.name + '-confirmation.png') })
    // Cancel must be local; only the subsequent trusted Send click submits.
    await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click()
    await confirmation.waitFor({ state: 'detached' })
    expect(userTexts()).toHaveLength(1)
    await trigger.click()
    const second = scaffold.whenTurnSettled(180_000)
    void second.catch(() => undefined)
    await send.click({ clickCount: 2 })
    expect(await second).toBe(id)
    await fence.getByText('Follow-up accepted.', { exact: true }).waitFor()
    expect(userTexts()).toHaveLength(2)
    expect(userTexts()[1]).toBe(proposed)
    const replies = assistantTexts()
    record.followUpOutput = replies[1]
    expect(replies).toHaveLength(2)
    expect(replies[1]?.trim().length).toBeGreaterThan(0)
    if (c.id === 'volume') expect(replies[1]).toContain('100')
    else {
      expect(replies[1]).toMatch(/Design|设计/i)
      expect(replies[1]).toMatch(/Verify|验收|验证/i)
    }
    expect(errors).toEqual([])
    await page.screenshot({ path: join(evidence, c.name + '-passed.png') })
    record.passed = true
  } catch (error) {
    await page?.screenshot({ path: join(evidence, c.name + '-failed.png') }).catch(() => undefined)
    throw error
  } finally {
    await writeFile(join(evidence, c.name + '.json'), JSON.stringify(record, null, 2))
    await browser?.close()
    await scaffold.close()
  }
}, 420_000)
