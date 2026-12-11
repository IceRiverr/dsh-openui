# OpenUI Native Alignment — Phase 2

状态：项目方向 Accepted；实现进行中，未完成综合验收。日期 2026-12-11。
分支：`refactor/openui-native-alignment`。基线 M6 合并 `7097eea9fd3934478c0c33b9e9e408a5fdab10d1`，与通过三套验收的 `dc415d6a0fab60b69cb25a18e933995168e0980b` tree 完全相同。主干保留独立回归门禁。

北极星：以尽可能少的自有代码，让 OpenUI 官方能力在 DeepSeek Harness 中可靠工作。不新造 UI 框架，不维护概念验证接口的兼容层。

| 文档 | 职责 |
| --- | --- |
| [goals](goals.md) | 范围、目标、非目标、结束条件 |
| [upstream-capabilities](upstream-capabilities.md) | 固定上游及公开 API、证据 |
| [architecture](architecture.md) | 宿主与上游职责 |
| [component-library](component-library.md) | 官方目录对齐策略 |
| [prompt-integration](prompt-integration.md) | 官方生成器与宿主约束 |
| [action-integration](action-integration.md) | 官方动作、表单与宿主提交 |
| [security-policy](security-policy.md) | 模型输出不可信，能力控制 |
| [validation-plan](validation-plan.md) | 轻量检查、集中验收、结束条件 |
| [development-log](development-log.md) | 可接续的实际进展 |

依赖 R003、R005、R008 的研究事实；R008 的 Legacy/固定 24/分拆合并决策被替代。内部工作项不单独合并。正式发布另行授权。
