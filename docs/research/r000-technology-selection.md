# R000 — 技术选型：Fork vs 新建 DSH OpenUI 插件

- 日期：2026-12-11
- 状态：初步研究完成，方向已选定；工程可行性待验证
- 方法：前期通过 GitHub 仓库元数据、main 文件树、README、关键源码和已知限制进行了静态审查。未安装运行插件，未独立复现 benchmark，未完成安全审计。
- 注意：本文链接使用可变 main 分支；前期调查未记录各上游 commit SHA。正式实验须固定版本或 commit。

## 1. 问题与结论

目标是在 DeepSeek Harness 原生对话中提供生成式 UI，而不是重新开发聊天应用或自建 UI DSL。

选择 **方案 C：独立新建 dsh-openui，以 OpenUI 为上游依赖，参考现有 DSH 插件构建薄适配层**。这是已选定的项目方向，不等于所有依赖均已验证兼容。

## 2. 四个项目的层次

| 项目 | 定位 | 本项目用途 |
| --- | --- | --- |
| [OpenUI](https://github.com/thesysdev/openui) | 通用生成式 UI 语言、解析和 React 渲染框架 | 核心依赖候选 |
| [open-intelligent-ui](https://github.com/thesysdev/open-intelligent-ui) | OpenUI 参考应用 | 产品表现、组件扩展、交互案例 |
| [dsh-intelligent-ui](https://github.com/Zephinel/dsh-intelligent-ui) | Open Intelligent UI 的 DSH 移植与扩展 | 原生插件接口、构建和交互参考 |
| [dsh-genui](https://github.com/omdsh-dev/dsh-genui) | 独立 JSON 声明式 UI 插件 | 流式解析、诊断、测试、安全和组件参考 |

两种 DSH 插件不是同一个协议；前者使用 OpenUI Lang，后者使用 dsh-ui JSON。三个参考仓库在调查时采用 MIT；具体软件包、地图资源、图标和复制代码仍须独立检查许可证。

## 3. dsh-genui

模型在 Markdown 中输出 dsh-ui JSON 围栏。自有 schema、guard、normalization、partial parser、computed state 和 React 组件实现形成完整系统。

源码证据：

- [SKILL.md](https://github.com/omdsh-dev/dsh-genui/blob/main/SKILL.md)：围栏协议、组件规范和回答策略。
- [parse-partial.ts](https://github.com/omdsh-dev/dsh-genui/blob/main/src/client/parse-partial.ts)：扫描未闭合 JSON，构造有界候选并选择有效前缀，支持逐步渲染。
- [schema.ts](https://github.com/omdsh-dev/dsh-genui/blob/main/src/client/genui-runtime/schema.ts)、[guard.ts](https://github.com/omdsh-dev/dsh-genui/blob/main/src/client/guard.ts)：组件定义与不可信数据检查。
- [GenuiBlock.tsx](https://github.com/omdsh-dev/dsh-genui/blob/main/src/client/GenuiBlock.tsx)：本地状态、事件、计算与渲染。
- [dom-fence.tsx](https://github.com/omdsh-dev/dsh-genui/blob/main/src/client/dom-fence.tsx)：通过 DOM 识别、监听及挂载接管渲染，适配层较复杂。
- [fence-feedback.ts](https://github.com/omdsh-dev/dsh-genui/blob/main/src/plugin/fence-feedback.ts)：生成诊断反馈。
- [visual-document.ts](https://github.com/omdsh-dev/dsh-genui/blob/main/src/client/blocks/visual-document.ts)：双层 iframe/CSP 和受控消息桥接。

优势：图表、流程、媒体、数学绘图、3D、Panel 等覆盖丰富；有大量测试和旧版宿主兼容实践。README 当时声明验证过 22 个 DSH Web 版本（不等同于本项目复验）。

代价：需维护自定义 JSON 协议、表达式和渲染器；DOM 接管对宿主变化敏感。它的兼容经验值得借鉴，但不应默认把整个实现带入新项目。

## 4. dsh-intelligent-ui

调查时 package.json 版本为 0.7.0。基于 OpenUI Lang 1.0，既有正文内嵌 UI，也有轮末独立页面、区块编辑、模板、修订历史、导出等产品能力。

源码证据：

- [library.ts](https://github.com/Zephinel/dsh-intelligent-ui/blob/main/src/lib/library.ts)：通过 createLibrary 注册组件、函数、动作；有针对编辑模式的扩展库。
- [render.tsx](https://github.com/Zephinel/dsh-intelligent-ui/blob/main/src/lib/render.tsx)：封装 OpenUI Renderer、错误边界、主题及状态恢复。
- [InlineUI.tsx](https://github.com/Zephinel/dsh-intelligent-ui/blob/main/src/client/InlineUI.tsx)：接收 conversation.chat.markdown.fence 插槽内容；streaming 时保留原代码块，结束后渲染。render.tsx 的 isStreaming 固定为 false，未充分利用上游流式渲染能力。
- [host/index.ts](https://github.com/Zephinel/dsh-intelligent-ui/blob/main/src/host/index.ts)、[client/index.tsx](https://github.com/Zephinel/dsh-intelligent-ui/blob/main/src/client/index.tsx)：宿主 Prompt、Skill、render_ui 工具、Client 插槽及交互。
- [follow-up.ts](https://github.com/Zephinel/dsh-intelligent-ui/blob/main/src/client/follow-up.ts)：通过输入框 draft/submit 回传后续交互。
- [artifact-edit](https://github.com/Zephinel/dsh-intelligent-ui/tree/main/src/client/artifact-edit)：编辑器与版本工作流，是较大复杂度来源。
- [limitations.md](https://github.com/Zephinel/dsh-intelligent-ui/blob/main/docs/limitations.md)：兼容性、生成、导出、持久化及提示词限制。其约 45 KB / 11K tokens 的提示词为上游估算，未独立测量。

优势：使用通用语言运行时、采用原生围栏插槽、具备完整页面编辑能力。

代价：若只需要对话式 UI，会继承大量 Artifact 相关功能；当前流式适配需进一步验证。

## 5. OpenUI 与参考应用

OpenUI Lang 将组件、引用、表达式、响应式状态和动作组织为声明式程序。与 JSON 相比，位置参数及变量引用可能减少重复字段，但也可能增加参数位置错误。不能仅凭上游 Token benchmark 推断 DeepSeek 真实成功率。

[open-intelligent-ui 的 library.ts](https://github.com/thesysdev/open-intelligent-ui/blob/main/src/lib/library.ts) 使用独立 intelligent-ui-library 并通过 library.extend 添加应用特有组件与动作。[package.json](https://github.com/thesysdev/open-intelligent-ui/blob/main/package.json) 列出 lang-core、react-lang、intelligent-ui-library、react-ui 等依赖。说明可以优先验证复用组件与运行时，不需要复制整个 Next.js 聊天应用。

候选依赖：@openuidev/lang-core、@openuidev/react-lang、@openuidev/intelligent-ui-library。应先验证真实导出、许可证、React peer dependencies、DSH 宿主模块加载、CSS 和体积。无需默认引入 react-ui 聊天壳或额外模型网关。

## 6. 四种方案与取舍

| 方案 | 优点 | 代价 |
| --- | --- | --- |
| A：Fork dsh-genui | 功能、流式与兼容实践成熟 | 自定义协议、运行时和宿主兼容负担 |
| B：Fork dsh-intelligent-ui | OpenUI 集成和 Artifact 功能已有 | 大量超出当前目标的产品复杂度 |
| C：OpenUI + 新 DSH 插件 | 复用通用基础设施，控制范围和模块边界 | 需重新验证宿主、流式和交互适配 |
| D：完全从零重写 | 自主控制所有技术层 | 重复建设 Parser、Runtime、组件和验证体系 |

C 最符合轻量、长期可扩展的目标。若必须立即提供成熟 Artifact 编辑器，B 可能更划算；若 React 或宿主兼容性阻止 C 的薄集成，应回到 A/B 或调整依赖策略，而不是默认自己造语言。

## 7. 待验证问题

1. DSH 实际围栏插槽能否持续提供不完整源码和流式状态？能否稳定挂载并保持本地状态？
2. OpenUI 包及组件库与 DSH 的 React 版本、模块加载、构建和主题是否兼容？
3. DeepSeek 对 OpenUI Lang 的首次正确率、修复能力、Token 成本及交互正确率如何？
4. Agent 动作的权限、去重、会话定位、显式用户意图和安全隔离如何保证？
5. 停止生成、历史重放、无插件、非法程序和多会话下是否可靠？

详见 [MVP 验证计划](../design/mvp-validation.md)。这些问题未验证前，不将方案 C 的预期优势写成已实现成果。

## 8. 2026-12-11 固定版本复核

后续研究对以下源码快照重新检查，R000 的方向性判断维持不变。具体证据及修订见 [R001–R007](README.md)。前期正文中的 main 链接保留作为原始研究记录。

| 上游 | 固定 commit |
| --- | --- |
| OpenUI | [1d57534](https://github.com/thesysdev/openui/tree/1d57534909714a1006ad5614444a6bfb3532dc1d) |
| DSH | [da0d984](https://github.com/deepseek-ai/deepseek-harness/tree/da0d9842537f4ce472691d53ad9467eaa5a0b0a8) |
| Open Intelligent UI | [068982d](https://github.com/thesysdev/open-intelligent-ui/tree/068982d3135664386641faab7f2c31feebb1969f) |
| dsh-intelligent-ui | [da92a3d](https://github.com/Zephinel/dsh-intelligent-ui/tree/da92a3da9c024669886f3763c29f0f9b5c9ad64b) |
| dsh-genui | [e494552](https://github.com/omdsh-dev/dsh-genui/tree/e494552e2f2aae12d6eb9e202a00dc6213b95f5d) |

复核确认原生 fence slot 支持 chunk 更新，OpenUI runtime 支持全文增量解析；修正先前关于 React 19 的过强推断：本次 react-lang 源码 peer 声明为 "*"，真实兼容仍需测试。发现安装遥测默认开启及 Query 自动工具能力，已纳入 R007 的默认权限建议。所有结论仍属静态分析。
