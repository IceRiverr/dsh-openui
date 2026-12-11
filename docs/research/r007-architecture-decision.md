# R007 — 综合研究与架构决策

日期：2026-12-11  
状态：静态研究完成；运行时实验未执行。  
方法：综合 R000–R006 的可追溯证据、包元数据、兼容说明和安全边界，制定 Go/No-go 决策。下列链接固定至此次调查的上游 commit；文中建议不等于已实现能力。

## 1. 决策

**方案 C 保持为选定方向。静态研究 Go；运行时可行性尚未通过验证。**

理由：DSH 官方围栏提供所需流式输入与生命周期，OpenUI 公共 Renderer 能接受该输入，已有插件证明两者存在集成路径；官方参考应用展示了可扩展库机制。没有证据要求重新实现语言或 fork 整个应用。

这不等同于证明当前 OpenUI 1.3.0 源码可与任意 DSH 版本组合运行。Phase 0 的文档研究完成，可开始独立技术验证；未完成 E01–E08 前不宣布产品 MVP 完成。

## 2. 决策清单

| ID | 决策 | 状态 |
| --- | --- | --- |
| D01 | 新建独立 DSH 插件，复用 OpenUI | Accepted（用户选定） |
| D02 | 优先使用 conversation.chat.markdown.fence | 推荐，真实宿主验证前 Proposed |
| D03 | 原生 OpenUI Lang + Markdown fence openui | Proposed |
| D04 | 公共 Renderer + 稳定 library；不维护私有 AST/runtime | Proposed |
| D05 | 首轮先极小组件库，再尝试 Intelligent UI library | Proposed |
| D06 | 本地状态优先，仅允许显式 Agent follow-up；无 toolProvider | Proposed |
| D07 | 不支持独立 Artifact、任意 HTML/JS、自动 Query/Mutation、网络/文件访问 | Proposed |
| D08 | 默认关闭可选遥测，安装阶段也显式 opt-out | Proposed |
| D09 | 首轮仅承诺一个明确版本的 DSH Web | Proposed |

## 3. 依赖和构建候选（非锁定）

| 依赖 | 证据 | 建议 |
| --- | --- | --- |
| lang-core / react-lang | OpenUI main 源码版本均 1.3.0 | 查 npm 已发布实际版本，成对固定并验证 |
| intelligent-ui-library | 参考应用 ^0.0.1 | 查实际 exports、peer deps、许可与裁剪能力 |
| React / React DOM | react-lang 源码 peer 为 "*"；参考应用 19；DSH 参考插件用 18 | 使用宿主同一实例，实际 hook/context 测试 |
| Zod | defineComponent 使用 zod/v4 | 与选定的 OpenUI 版本匹配 |
| DSH | 0.2.2 引入相关 slot，0.2.3-alpha.2 动态包迁移 | 以安装时版本及其 /client exports 为准 |
| esbuild | dsh-intelligent-ui 已采用 | 优先验证薄双入口构建，不提前确定正式工具 |

注意 workspace:^ 和 catalog: 是上游 monorepo 中的声明，不是本项目可直接复制的 npm 版本。检查 npm registry 实际 tarball，锁定 resolved versions；本次未下载或执行。

## 4. 新增隐私边界

OpenUI 官方 telemetry 文档说明：lang-core 安装遥测默认开启，运行时遥测默认关闭；可通过 OPENUI_TELEMETRY_DISABLED=1 或 DO_NOT_TRACK=1 禁止安装遥测。参考应用 package.json 还禁止了该包安装脚本。本项目建议安装/CI 默认显式 opt-out，并核查所用版本的 postinstall、浏览器外联及开发工具。不开启 OPENUI_RUNTIME_TELEMETRY_ENABLED。不能仅凭开源或无需 Gateway 宣称完全无网络访问。

## 5. 薄适配层设计

逻辑模块：Host（能力提示、Skill）、Client（fence layer、theme、error boundary）、Library（组件与白名单动作）、Action Bridge（会话与用户意图）、Fixtures（模型输出/生命周期/回归）。构建阶段生成 spec/prompt，避免 Host 依赖 React/DOM。源代码目录待 E01/E02 确定，不人为拆成多个 npm package。

拟定安全准则：无 toolProvider；无自由执行 JS；无模型指定文件路径或任意 URL 的自动读取；只允许明确交互触发的 continue_conversation，且会话 ID、草稿、忙碌状态和长度检查由宿主适配控制。后续开放外部动作必须有独立权限设计。

## 6. 下一阶段：最小技术验证

1. **P0 依赖调查**：记录真实 DSH 安装版本、Node、React、包注册及 npm exports。核查许可/遥测。
2. **E01 独立 Renderer**：自定义少量组件，固定程序验证状态和 chunk stream。
3. **E02/E03 宿主集成**：Host + Client 双入口、原生 slot、固定流式输入。
4. **E04/E05 真实模型和本地交互**：精简 prompt、混排、首次成功率、状态保持。
5. **E06–E08**：受控 Agent 回传、重放/切会话、主题及安全。
6. **Gate**：通过后再增加组件、发布打包和兼容矩阵；失败则记录阻塞并重新评估具体依赖或宿主接口，不默认退回 DOM 劫持或自建 DSL。

详细步骤见 [MVP 验证计划](../design/mvp-validation.md)；测试用例见 [R006](r006-streaming-interactivity.md)。

## 7. 证据与不确定性

- 固定上游 commit 的源码证据已分别归档在 R001–R006。
- 研究未执行 npm 安装、真实 DSH、浏览器、DeepSeek benchmark、性能或安全测试。
- 尚未核实 intelligent-ui-library 实际发布包内部实现与依赖、npm 版本可用性、DSH 实际安装环境及宿主 action API 的完整兼容。
- 不能以参考插件自己的测试成绩或 OpenUI 官方 benchmark 替代本项目实验。产品方向可继续，工程验证仍是 gate。

补充证据：[docs/content/docs/openui-lang/telemetry.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/telemetry.mdx)；[packages/lang-core/package.json](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/package.json)；[packages/react-lang/package.json](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/react-lang/package.json)；[package.json](https://github.com/thesysdev/open-intelligent-ui/blob/068982d3135664386641faab7f2c31feebb1969f/package.json)。
