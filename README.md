# dsh-openui

**OpenUI for DeepSeek Harness**

A lightweight, streaming-first generative UI plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), powered by [OpenUI](https://github.com/thesysdev/openui).

基于 OpenUI，为 DeepSeek Harness 提供轻量、实时、可靠、可扩展的生成式 UI 能力。

## 在对话中对比两套参数

> 我在规划一段 10 秒的动画，想自己拖动帧率和每帧渲染秒数，马上看到总帧数和总耗时，试两套参数后请你根据我的选择分析怎么压缩时间。

在模型生成的面板中调整第一组参数，点分析按钮，选择「暂存参数，不发送」。调整第二组，再点同一个按钮。核对变化项，勾选附上暂存参数，编辑问题并确认发送。只想比较数值时，查看对照表后取消即可。

每张卡片只在内存中保留一组参数。刷新、卸载或更换程序会清除暂存。需要模型通过同一个固定问题的 `@ToAssistant` 动作传出当前数据。没有分析按钮时，可明确要求模型补上。

本地体验可运行 `npm run dev` 并打开终端地址下的 [/?estimate](http://127.0.0.1:5173/?estimate)。此页只模拟提交，无需模型或 DSH。见 [实际宿主实验](docs/research/r011-compare-followup.md)。

## Status / 项目状态

**Phase 0 — 静态研究已归档；Phase 1 — M0–M6 已通过概念验证；Phase 2 — Native Alignment 已合入并通过基本可用性验收。**

当前版本已加入 DSH 0.2.2-rc.5 客户端兼容回退（运行时 CSS 注入、`canInsertReferences` 特性检测）；已在该版本 Web 宿主验证参数对比和回传，完整组件/主题矩阵仍未完成。见 [兼容性说明](docs/design/openui-native-alignment/compatibility.md)。

M2 已构建可由固定 DSH 0.2.3-alpha.4 源码环境加载的最小实验插件；尚无正式发布版本，尚未确认广泛的宿主兼容范围。不要把计划中的能力理解为已实现功能。

## North Star / 北极星目标

让用户在 DSH 的正常对话中自然地阅读、操作和迭代模型生成的交互式界面，同时最大限度复用 OpenUI 的基础设施，保持自身实现简洁。

## Principles / 核心原则

- **OpenUI Native** — 复用 OpenUI Lang、Parser、Runtime 和组件生态，不另造语言。
- **Streaming First** — 从最小技术验证开始关注流式渲染和交互状态保持。
- **Minimal Integration** — 优先使用 DSH 原生扩展接口，保持宿主适配层薄。
- **Local First** — 普通界面交互在客户端完成；只有明确的 Agent 动作才回传。
- **Progressive Enhancement** — 无插件时保留可读的 Markdown 和围栏源码；异常不破坏会话。

模型推理由 DSH 负责，不要求引入独立模型调用链或 Thesys 云端 Gateway。

## Roadmap / 路线图

| 阶段 | 目标 | 状态 |
| --- | --- | --- |
| Phase 0 | 研究、架构决策与技术验证设计 | Static research completed |
| Phase 1 | 最小 DSH 插件：Markdown 内嵌、流式渲染、响应式状态、Agent 交互 | M0–M6 validated |
| Phase 2 | OpenUI Native Alignment | PR #13 merged; basic usability validated |
| Phase 3 | 生产就绪：完整组件、主题、窄屏、性能及发布准备 | 后续；未完成 |

独立 Artifact 编辑器、版本管理、模板市场等不属于当前最小验证范围。

## Documentation / 文档

- [AGENTS.md](AGENTS.md) — Agent 协作与开发原则
- [研究索引](docs/research/README.md)
- [R000 技术选型研究](docs/research/r000-technology-selection.md)
- [R007 综合架构决策](docs/research/r007-architecture-decision.md)
- [设计索引](docs/design/README.md)
- [初步架构](docs/design/architecture.md)
- [最小技术验证计划](docs/design/mvp-validation.md)
- [M0 开发基础设施](docs/design/m0-foundation.md)
- [M1 Renderer 验证](docs/design/m1-renderer.md)
- [M2 DSH 宿主验证](docs/design/m2-dsh-plugin.md)
- [M3 流式渲染验证](docs/design/m3-streaming.md)
- [M4 响应式交互验证](docs/design/m4-interactivity.md)
- [M5 真实模型生成验证](docs/design/m5-generation.md)
- [M6 受控 Agent 双向交互验证](docs/design/m6-action-bridge.md)
- [Phase 2 兼容性说明（0.2.2 / 0.2.3）](docs/design/openui-native-alignment/compatibility.md)
- [宿主可信快捷动作](docs/design/openui-native-alignment/trusted-quick-actions.md) — 一键发送的信任边界
- [本地插件安装与实时调试](docs/development/local-plugin-development.md) — link/Junction、watch、HMR 边界
- [开发工作流与自主合并](docs/development/development-workflow.md) — 默认 Merge Commit，临时分支验收后清理；指定长期分支独立维护

## References / 参考项目

- [thesysdev/openui](https://github.com/thesysdev/openui) — 核心基础设施
- [OpenUI documentation](https://www.openui.com/)
- [thesysdev/open-intelligent-ui](https://github.com/thesysdev/open-intelligent-ui) — 应用级参考
- [Zephinel/dsh-intelligent-ui](https://github.com/Zephinel/dsh-intelligent-ui) — DSH 集成参考
- [omdsh-dev/dsh-genui](https://github.com/omdsh-dev/dsh-genui) — JSON 运行时与工程实践参考

本项目为独立社区项目，非 DeepSeek 或 Thesys 官方插件。

## License

MIT. See [LICENSE](LICENSE).

## Phase 2 — OpenUI Native Alignment

M0–M6 概念验证已完成主干验收。独立 Native Alignment 分支已通过基本可用性验收，并由 [PR #13](https://github.com/IceRiverr/dsh-openui/pull/13) 普通合入 main；[标准 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48750253455) 和 [真实宿主 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48750253465) 均通过。完整组件、主题、窄屏和性能矩阵仍待验证；尚非正式发布。参见 [专题设计](docs/design/openui-native-alignment/README.md)。
