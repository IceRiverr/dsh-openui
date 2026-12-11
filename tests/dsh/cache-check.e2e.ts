import { createHash, randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import type {} from '@deepseek-ai/dsh-agent-default-model'
import { launchWebScaffold, type WebScaffold } from './scaffold.ts'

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

async function remote<T>(host: WebScaffold, method: string, request: Record<string, unknown>): Promise<T> {
  const response = await host.hostFetch('/api/' + method, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'client-request', rpcId: randomUUID(), method, payload: { args: { request } } }),
  })
  expect(response.ok, method + ' HTTP status').toBe(true)
  const { result } = (await response.json()) as { result: { ok: boolean; value: T; error?: { message: string } } }
  expect(result.ok, result.error?.message ?? method).toBe(true)
  return result.value
}

it('compares real DeepSeek prefix cache across DSH sessions and workspaces', async () => {
  expect(process.env.DSH_SNAPSHOT).toBe('record')
  const evidence = process.env.DSH_OPENUI_EVIDENCE_DIR!
  await mkdir(evidence, { recursive: true })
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
  let scaffold: WebScaffold | undefined
  try {
    scaffold = await launchWebScaffold({ extraInstallAnchors: [join(process.env.DSH_OPENUI_PLUGIN_DIR!, 'package.json')] })
    await scaffold.ctx.agentDefaultModel.saveSelection({ provider: 'deepseek-official', model })
    await scaffold.ctx.loader.create({ name: 'dsh-openui' })
    const sessionIds = new Set<string>()
    for (let workspace = 1; workspace <= 3; workspace++) {
      const path = join(scaffold.workspaceCwd, 'workspace-' + workspace)
      await mkdir(path)
      const createdWorkspace = await remote<{ workspace: { id: string } }>(scaffold, 'workspace/create', { path })
      for (let session = 1; session <= 2; session++) {
        const { sessionId } = await remote<{ sessionId: string }>(scaffold, 'session/create', { workspaceId: createdWorkspace.workspace.id })
        expect(sessionIds.has(sessionId)).toBe(false)
        sessionIds.add(sessionId)
        for (let turn = 1; turn <= 2; turn++) {
          const id = `W${workspace}S${session}T${turn}`
          const count = exchanges.length
          const settled = scaffold.whenTurnSettled(90_000)
          void settled.catch(() => undefined)
          const result = await remote<{ accepted: true }>(scaffold, 'session/prompt', {
            requestId: randomUUID(), sessionId, mode: 'queue',
            content: [{ type: 'text', text: `Cache measurement ${id}. Reply with exactly OK in plain text without using tools.` }],
          })
          expect(result.accepted).toBe(true)
          const settledId = await settled
          expect(settledId).toBe(sessionId)
          await scaffold.ctx.agents.get(settledId)?.whenIdle()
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
            model: requestModel, provider, status, requestsInTurn: captured.length, messages, 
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
        }
      }
    }
  } finally {
    globalThis.fetch = originalFetch
    await writeFile(join(evidence, 'cache-metrics.json'), JSON.stringify(rows, null, 2) + '\n')
    await scaffold?.close()
  }
  expect(rows).toHaveLength(12)
}, 360_000)
