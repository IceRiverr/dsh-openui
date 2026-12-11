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
