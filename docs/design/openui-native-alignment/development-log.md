# Development log

## 2026-12-11 — 分支启动

- M6 PR #10 最新 head 三套 CI 全绿，真实模型 6/6；已普通合并为 `7097eea9fd3934478c0c33b9e9e408a5fdab10d1`。合并树与已验收 head 相同，主干复验独立进行。
- 项目所有者授权大型独立分支和官方对齐方向；删除 Legacy 设计，R008/C1 保留历史研究证据。
- 已建立专题文档。下一工作：直接替换组件库及所有可执行 Stack fixtures，接入官方 prompt 生成器；逐步核验函数、表单、主题、资源策略及其他官方组件。尚未执行对齐分支检查或综合验收。

## Native catalog / prompt implementation (first code increment)

Replaced minimal custom components with official Col/Title/Text and all public definitions except the explicit temporary review set. No Legacy component or special renderer. Retain official functions and groups; use upstream prompt generator with DSH preamble, example and a restricted host action section. Executable Stack fixtures updated to Col; browser/DSH assertions use official accessibility roles. Added lightweight branch-only CI. Form, SVG and external media/execution paths remain pending review; function resource budgets, indirect CSS/links, native action payload and theme still need review. Candidate is not release-ready; no complete browser or live test run claimed.

## Native actions, form, theme

First alignment head 5c6002a passed [lightweight CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48735754074). Removed private dshOpenUI marker from executable fixtures and prompt; native context and strictly scoped formState use existing confirmation bridge. Registered official Form. Added DSH theme service getTheme()/theme/change subscription and official ThemeProvider; no DOM observation or copied palette. Unit tests cover named-field extraction and no unrelated store leakage. Full form and theme browser checks pending. Remaining: SVG review, indirect navigation/portal safety, resource budgets and complete final validation.

## Drawing and combined fixtures

Native action/form/theme head d612330 passed [lightweight CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48736782233). Review official SVG, CSS and Link implementation; admit Svg and all shapes plus native Link as candidates, retain Image/YouTube/HtmlView exclusions. Add portal-aware streaming capture guard and reject malformed named form payload. New fixtures cover computed dashboard, reactive drawing and native form; add parser, browser and real host acceptance cases. Full browser and real-model tests remain deferred per phase agreement. Next: check lightweight CI, investigate resource limits and finish final acceptance harness (theme, remaining component coverage, performance and live tasks).

## Raw program admission

Drawing and combined fixtures head `bf845b7` passed [lightweight CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48737431689). Added pre-render raw source and token budgets using the official lexer and statement splitter. DSH preserves the Markdown source fallback and the Playground reports rejected input. Fixed the existing host unload assertion to check the current `Col` program, and added a host acceptance case for an over-budget fence alongside a valid fence. Runtime expansion budgets and full browser, DSH and model acceptance remain open. See [security policy](security-policy.md) for the checked limits and remaining coverage.

## Runtime collection expansion and evaluation

Added version-checked budget hooks to the installed OpenUI parser, evaluator and React runtime. Lightweight cases exercise real React rendering with normal fixtures, computed lists, nested `@Each` in streaming and final frames, static reference expansion, wide `@Range` and `@Flatten`, sparse `@Bucket`, expensive `@MovingAvg` and rejected reactive state writes. The browser suite now includes the fallback, source replacement and click-time `@Set` behavior for the final acceptance run. See [security policy](security-policy.md) for the limits and remaining measurements.

Local Node 24.24.0 passed a clean offline `npm ci` and the lightweight `npm run check` (27 tests, typecheck, compile, smoke and both builds). Browser, DSH host and live-model acceptance remain deferred.

## Basic usability acceptance

Added a production task board with three synthetic tasks. Filtering to Blocked updates the count and table without another model call. The confirmation shows the active filter and the two visible task names. Cancel sends nothing and a double-click on Send starts exactly one turn in the original session. Host replay also checks that a runtime-budget rejection returns the offending fence to source while a valid sibling still renders.

- [Browser CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48745397604) passed with 27 unit tests and seven Chromium scenarios, including the filtered board.
- [DSH host integration](https://github.com/IceRiverr/dsh-openui/actions/runs/48745397553) passed seven scenarios on the pinned DSH Web 0.2.3-alpha.4 source build, including the task board and runtime fallback.
- [Live generation baseline](https://github.com/IceRiverr/dsh-openui/actions/runs/48744969453) passed 15 scenarios on `b5883b1`. [Live follow-up](https://github.com/IceRiverr/dsh-openui/actions/runs/48745397468) passed all nine samples with DeepSeek V4 Flash, including three independently generated task boards. Each board sent only its two filtered tasks and the model named both in the reply.

The acceptance branch changed CI triggers and added test coverage while exercising the runtime from `b5883b1`. Screenshots and recorded live outputs are attached to the relevant workflow runs. This checks the basic trial path on the pinned DSH version. The full component, theme, mobile and performance matrix remains open.

## DSH 0.2.2-rc.5 compatibility fallback

Added the client CSS delivery and follow-up probe fallback described in [compatibility.md](compatibility.md). The client bundle now carries its CSS into the factory and installs a plugin-owned `<style>` under `ctx.effect`; it no longer relies on the 0.2.3-only `meta().stylesheets` channel. `canEditComposer` keeps the `canInsertReferences` check when available and falls back to the existing composer/session guards on 0.2.2.

Local `npm run typecheck`, 32 unit tests, `build:plugin`, `verify:plugin` and the seven Chromium tests pass. Real 0.2.2-rc.5 host acceptance and the full component/theme matrix remain open; the compatibility document records the verified 0.2.2 API surface and residual composer-block/subagent gap.

## Host-owned quick actions

Added an exact host prompt catalog (`src/library/quick-actions.ts`) and one-click sending for catalog prompts with no Form and a trusted user gesture. Parameterized entries may declare an exact context key/value allowlist; `Explain this attention pattern` uses one for `head`, `temperature` and `query`. All other model-authored or out-of-schema actions open a fixed host-owned confirmation layer instead of the previous inline block at the end of the fence. Unit tests cover the trust boundary, context whitelist and prompt advertisement; a React/Chromium harness verified trusted click, parameterized trusted click, scripted click and untrusted confirmation behavior. Real-host one-click acceptance remains open.

## FSM capability audit

Audited a ChatGPT-generated OpenUI 1.0 FSM answer against the installed catalog. The sample uses the docs' `openuiLibrary` vocabulary (`TextContent`, `Stack`, `Buttons`, `BarChart`, `Series`) and is rejected here with 6–8 `unknown-component` errors while the empty `Card` still renders; the name mismatch is catalog choice, not missing language capability. Added four translated fixtures and Chromium scenarios covering local state, `Action([...])`, multi-variable `@Reset`, array history, conditional component selection, `Text` newlines, reactive Slider/Chart/Table, and a hand-laid reactive Svg state graph. Also recorded two silent failure modes: unknown components disappear without a user-visible diagnostic, and non-ASCII `Chart` series keys produce an empty plot. Added one prompt rule that the printed signatures are the complete registered catalog. A fifth fixture reproduces the reference Character FSM screenshot: a five-node Svg graph with an active-node halo, edges filtered by current state, and six event buttons whose `disabled` state is bound to `can*` expressions (106 statements, 1,896 tokens). See [R009](../../research/r009-openui-lang-capability-audit.md). Real DSH follow-up click-through and streaming matrix remain open.

## Visible interface diagnostics

Unknown components used to disappear into an empty card: `RendererView` now keeps the final parse result and shows a dismissible notice naming the dropped components, issue codes and unresolved references, without exposing program text. Fatal admission failures (`OpenUIFence`) show the reason from the new `programLimitIssue` helper and keep the source behind a `Show source` disclosure instead of presenting raw code by default. Streaming frames suppress the notice; editing the source resets it. Unit tests cover bounded summarization and each admission reason; two Chromium scenarios cover the notice, dismissal and re-showing for a new source.

## Host StateGraph component

Added the one reviewed host component, `StateGraph(nodes, edges, active, showAll)`, to replace hand-written SVG coordinates for state machines. It lays out nodes in layers from the first node, caps arrays and strings, and renders pure SVG with theme tokens; no actions, URLs or free code. The 5-node / 9-edge fixture drops from the R009 hand-written 106 statements and 1,896 tokens to 13 statements and 382 tokens. Catalog tests assert every other component still reuses the upstream object. See [R010](../../research/r010-state-graph-component.md). Large-graph performance, self-loops and mobile layout remain open.
