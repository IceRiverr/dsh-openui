# Research Index / 研究索引

当前阶段：Phase 0。优先理解上游已有能力，避免重复建设。研究文档记录事实、证据和实验，设计决策放入 [design](../design/README.md)。

| ID | 主题 | 状态 |
| --- | --- | --- |
| R000 | [技术选型：Fork vs 新建](r000-technology-selection.md) | 初步完成，待实测 |
| R001 | OpenUI Lang：语法、组件、引用、状态、表达式、函数、Action | Planned |
| R002 | OpenUI Parser / Runtime：从增量源码到 AST、求值与 React 渲染 | Planned |
| R003 | OpenUI 组件库：Schema、Prompt 生成、主题、扩展与依赖 | Planned |
| R004 | DSH 插件架构：Cordis、Host/Client、Slot、Prompt、Skill、Action | Planned |
| R005 | 两个 DSH UI 插件：源码、集成、错误恢复与工程实践 | Planned |
| R006 | 流式渲染与状态：生命周期、历史重放、交互、可靠性 | Planned |
| R007 | 综合验证与架构决策：依赖版本、范围、接口与取舍 | Planned |

## 研究方法

每份报告应包括研究问题、实际查阅的源码/官方文档与版本、核心机制、最小示例、可复用能力、局限、待验证问题及对本项目的影响。若运行实验，附可复现步骤与结果；没有运行则明确标注。

建议顺序：R001 → R002 / R003 → R004 / R005 → R006 → R007。R000 是方向性决策，不是运行时验证结果。
