import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { expect, it } from 'vitest'
import type {} from '@deepseek-ai/dsh-agent-default-model'
import { launchWebScaffold } from './scaffold.ts'
import { connectFreshWorkspace, newEnglishPage } from './support.ts'

const model = process.env.DSH_OPENUI_LIVE_MODEL?.trim() || 'deepseek-v4-flash'
const openuiStart = 'DSH OpenUI local UI (experimental)'
const openuiEnd = 'Keep computed lists and repeated components small. Use @Take before @Each when displaying a subset of a list and avoid deeply nested loops.'
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const countBytes = (value: string) => Buffer.byteLength(value)
const commonPrefix = (left: string, right: string) => {
  let index = 0
  while (index < left.length && index < right.length && left[index] === right[index]) index++
  return index
}

interface Exchange {
  system: string
  tools: string
  model: string
  messages: number
  status: number
  harnessIdentityHash: string
  headersMs: number
}

it('compares real DeepSeek prefix cache across DSH sessions and workspaces', async () => {
  expect(process.env.DSH_SNAPSHOT).toBe('record')
  const evidence = process.env.DSH_OPENUI_EVIDENCE_DIR!
  await mkdir(evidence, { recursive: true })
  const harnessHome = await mkdtemp(join(tmpdir(), 'dsh-openui-cache-home-'))
  const originalFetch = globalThis.fetch
  const exchanges: Exchange[] = []
  const rows: Array<Record<string, unknown>> = []
  const saved = new Map<string, Exchange>()
  globalThis.fetch = async (resource, init) => {
    const url = resource instanceof Request ? resource.url : String(resource)
    if (!new URL(url, 'http://localhost').pathname.endsWith('/messages') || init?.method !== 'POST' || typeof init.body !== 'string') {
      return originalFetch(resource, init)
    }
    const body = JSON.parse(init.body)
    if (typeof body.system !== 'string' || !body.system.includes(openuiStart)) {
      return originalFetch(resource, init)
    }
    const started = performance.now()
    const response = await originalFetch(resource, init)
    exchanges.push({
      system: body.system,
      tools: JSON.stringify(body.tools ?? []),
      model: body.model,
      messages: body.messages.length,
      status: response.status,
      harnessIdentityHash: hash(new Headers(init.headers).get('x-deepseek-harness-user-id') ?? ''),
      headersMs: Math.round(performance.now() - started),
    })
    return response
  }
  try {
    for (let workspace = 1; workspace <= 3; workspace++) {
      // The scaffold recreates this symlink on every boot even with a shared home.
      await rm(join(harnessHome, 'profiles', 'scaffold', 'node_modules', 'dsh-openui'), { force: true })
      const scaffold = await launchWebScaffold({ harnessHome, extraInstallAnchors: [join(process.env.DSH_OPENUI_PLUGIN_DIR!, 'package.json')] })
      let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined
      try {
        await scaffold.ctx.agentDefaultModel.saveSelection({ provider: 'deepseek-official', model })
        await scaffold.ctx.loader.create({ name: 'dsh-openui' })
        browser = await chromium.launch()
        const page = await newEnglishPage(browser)
        await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
        await page.waitForSelector('[class*="frame"]', { timeout: 30_000 })
        await connectFreshWorkspace(page, scaffold.workspaceCwd)
        let previousSessionId: string | undefined
        for (let session = 1; session <= 2; session++) {
          if (session === 2) await page.getByRole('button', { name: 'New session', exact: true }).last().click()
          let sessionId: string | undefined
          for (let turn = 1; turn <= 2; turn++) {
            const id = `W${workspace}S${session}T${turn}`
            const count = exchanges.length
            const settled = scaffold.whenTurnSettled(90_000)
            void settled.catch(() => undefined)
            const input = page.locator('[data-composer-input]').first()
            await input.fill(`Cache measurement ${id}. Reply with exactly OK in plain text without using tools.`)
            await input.press('Enter')
            const settledId = await settled
            const actualSession = scaffold.ctx.sessions.get(settledId)!
            const provider = actualSession.requestHeader()?.config.provider
            const usage = actualSession.snapshotEvents().filter(event => event.type === 'assistant/message').at(-1)?.data.usage
            const captured = exchanges.slice(count)
            const exchange = captured.at(-1)
            expect(exchange, `${id}: real Messages request carrying the OpenUI section`).toBeDefined()
            const { system, tools, harnessIdentityHash, headersMs, status, messages, model: requestModel } = exchange!
            const start = system.indexOf(openuiStart)
            const end = system.indexOf(openuiEnd, start)
            expect(end, `${id}: end of OpenUI prompt`).toBeGreaterThan(start)
            const through = end + openuiEnd.length
            expect(usage, `${id}: provider usage persisted on assistant message`).toBeDefined()
            const { cacheReadTokens: hit, cacheWriteTokens: write = 0, inputTokens: uncached, outputTokens: output } = usage!
            const total = (hit ?? 0) + write + (uncached ?? 0)
            const baselineId = turn === 2 ? `W${workspace}S${session}T1` : session === 2 ? `W${workspace}S1T1` : 'W1S1T1'
            const baseline = saved.get(baselineId)
            const matchedSys = baseline === undefined ? undefined : commonPrefix(system, baseline.system)
            const row = {
              id, comparison: turn === 2 ? 'continuation' : session === 2 ? 'same-workspace-new-session' : workspace === 1 ? 'initial' : 'new-workspace',
              baseline: baseline === undefined ? undefined : baselineId,
              model: requestModel, provider, status, requestsInTurn: captured.length, messages, sessionIdMatches: settledId === sessionId,
              hit, write, uncached, total, output, hitPercent: total > 0 ? Math.round(10000 * (hit ?? 0) / total) / 100 : undefined, headersMs,
              promptSha256: hash(system.slice(start, through)), throughPromptSha256: hash(system.slice(0, through)), systemSha256: hash(system), toolsSha256: hash(tools),
              systemBytes: countBytes(system), beforePromptBytes: countBytes(system.slice(0, start)), throughPromptBytes: countBytes(system.slice(0, through)),
              afterPromptBytes: countBytes(system.slice(through)), beforePromptContainsCwd: system.slice(0, start).includes(scaffold.workspaceCwd),
              matchedSystemBytes: matchedSys === undefined ? undefined : countBytes(system.slice(0, matchedSys)),
              matchedThroughPrompt: matchedSys === undefined ? undefined : matchedSys >= through,
              sameTools: baseline === undefined ? undefined : baseline.tools === tools,
              sameHarnessIdentity: baseline === undefined ? undefined : baseline.harnessIdentityHash === harnessIdentityHash,
            }
            saved.set(id, exchange!)
            rows.push(row)
            console.log('OPENUI_CACHE ' + JSON.stringify(row))
            expect(provider).toBe('deepseek-official')
            expect(status).toBe(200)
            expect(typeof uncached).toBe('number')
            expect(captured).toHaveLength(1)
            if (turn === 1) {
              expect(settledId).not.toBe(previousSessionId)
              sessionId = settledId
              previousSessionId = settledId
            } else {
              expect(settledId).toBe(sessionId)
            }
          }
        }
      } finally {
        await browser?.close()
        await scaffold.close()
      }
    }
  } finally {
    globalThis.fetch = originalFetch
    await rm(harnessHome, { recursive: true, force: true })
    await writeFile(join(evidence, 'cache-metrics.json'), JSON.stringify(rows, null, 2) + '\n')
  }
  expect(rows).toHaveLength(12)
}, 360_000)
