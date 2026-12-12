# Research Index / 研究索引

更新：2026-12-12。R000–R010 静态研究已归档。M0–M6 已有运行时验收；Native Alignment 基本可用性实验已通过，完整组件矩阵仍待验证。研究完成不代表对应功能已实现或兼容性通过。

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
| R009 | [OpenUI Lang 1.0 能力审计：FSM 样本](r009-openui-lang-capability-audit.md) | Playground 实测完成；真实 DSH 对话桥与流式矩阵待验证 |
| R010 | [宿主自定义 StateGraph](r010-state-graph-component.md) | 组件、浏览器与单测通过；大图性能/移动端待验证 |

## 交互体验

- [R011 暂存一组参数并比较](r011-compare-followup.md) · DSH 0.2.2-rc.5 Web 两轮对话实测。

## 下一步

M6 已完成固定版本验收；R008 的固定目录与 Legacy 策略已被 Native Alignment 替代。PR #13 已合入，基本可用性验收通过；后续全面验证与生产就绪工作另行推进。遵守 [MVP 验证计划](../design/mvp-validation.md)；实验未完成之前不宣称生产可用。设计文件参见 [design](../design/README.md)。

## 研究方法

每份报告包括问题、上游源码链接及版本、核心机制、取舍、待验证问题。固定源码 commit；如果运行实验，记录可复现环境及原始结果。区分上游声明、源码观察、推断和实测。禁止将未执行的测试写为通过。
