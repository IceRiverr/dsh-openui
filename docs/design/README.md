# Design Index / 设计索引

本目录记录项目设计，不代替实际源码与实验。

| 文档 | 状态 |
| --- | --- |
| [architecture.md](architecture.md) | Proposed；方案 C 的方向已选定，具体接口待验证 |
| [mvp-validation.md](mvp-validation.md) | Proposed |
| [c1-core-layout.md](c1-core-layout.md) | Superseded：历史候选，由 Native Alignment 替代 |
| [m6-action-bridge.md](m6-action-bridge.md) | Validated：Phase 1 受控 Agent 动作，真实在线回传 6/6 |
| [m5-generation.md](m5-generation.md) | Validated：真实模型 15/15 |
| [m4-interactivity.md](m4-interactivity.md) | Validated：真实宿主本地交互验收 |
| [m3-streaming.md](m3-streaming.md) | Validated：端到端流式验收 |
| [m2-dsh-plugin.md](m2-dsh-plugin.md) | Validated：固定版本真实 DSH Web 验收 |
| [m1-renderer.md](m1-renderer.md) | Validated：独立 Renderer 与官方库浏览器 fixture |
| [m0-foundation.md](m0-foundation.md) | Validated：Parser 与工程基础设施；不代表宿主集成验证 |

状态定义：Proposed（待验证或确认）、Accepted（已确认）、Superseded（被后续决策替代）。修改长期决策时说明证据、取舍和影响。研究证据参见 [research](../research/README.md)。

研究阶段综合建议：[R007 架构决策](../research/r007-architecture-decision.md)。静态研究完成；M0 工程基础设施已通过云端验证，M1 独立浏览器验证通过；M2 已通过固定版本真实 DSH Web 验收；M3 已通过真实宿主流式验收；M4 已通过真实宿主本地响应式交互验收；M5 真实模型生成 15/15；M6 真实双向交互 6/6，均已合入并通过主干回归。

## Phase 2 专题（Merged / basic usability validated）

[OpenUI Native Alignment](openui-native-alignment/README.md) — 项目所有者确认的独立重构分支，取代 C1–C6 独立增量合并方案。PR #13 已合入；基本可用性通过，全面矩阵尚待验证。
