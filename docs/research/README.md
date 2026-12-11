# Research Index / 研究索引

更新：2026-12-11。R000–R008 静态研究已归档。M0–M6 已有运行时验收；扩展组件目录实验尚未执行。研究完成不代表对应功能已实现或兼容性通过。

| ID | 研究 | 状态 |
| --- | --- | --- |
| R000 | [技术选型](r000-technology-selection.md) | 静态研究完成，固定快照复核 |
| R001 | [OpenUI Lang](r001-openui-lang.md) | 静态研究完成 |
| R002 | [Parser / Runtime](r002-parser-runtime.md) | 静态研究完成 |
| R003 | [组件库、扩展机制、Prompt](r003-component-library.md) | 静态研究完成；发布包检查待做 |
| R004 | [DSH 插件架构](r004-dsh-plugin-architecture.md) | 静态研究完成 |
| R005 | [现有插件源码分析](r005-existing-plugins.md) | 静态研究完成 |
| R006 | [流式渲染与交互](r006-streaming-interactivity.md) | 静态研究完成；fixtures 待运行 |
| R007 | [综合架构决策](r007-architecture-decision.md) | 静态研究完成；基础架构已开展验证 |
| R008 | [组件目录与能力策略](r008-component-catalog-capability-strategy.md) | 静态研究完成；24 个默认候选与 Benchmark 待验证 |

## 下一步

M6 已完成固定版本验收；R008 提供后续组件扩展的研究依据。独立 Native Alignment 分支承载已授权的官方对齐设计与开发，其候选功能尚未合入 main。遵守 [MVP 验证计划](../design/mvp-validation.md)；实验未完成之前不宣称生产可用。设计文件参见 [design](../design/README.md)。

## 研究方法

每份报告包括问题、上游源码链接及版本、核心机制、取舍、待验证问题。固定源码 commit；如果运行实验，记录可复现环境及原始结果。区分上游声明、源码观察、推断和实测。禁止将未执行的测试写为通过。
