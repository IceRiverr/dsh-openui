# R006 — 流式渲染、交互状态与生命周期

日期：2026-12-11  
状态：静态研究完成；运行时实验未执行。  
方法：交叉阅读宿主 fence 契约、OpenUI stream parser、React Renderer、runtime commit 和 state store 源码。下列链接固定至此次调查的上游 commit；文中建议不等于已实现能力。

## 1. 流式端到端链路

DSH 负责接收模型 token、更新消息 Markdown；fence slot 接收累计 code 与 streaming。OpenUI 的公共 Renderer 接收全文 response、isStreaming，内部流式 parser 根据前缀计算 delta。无需 SSE 中间服务，也无需插件自行扫描 DOM。

重要细节：DSH 的 streaming 是**整个文档**状态。当前 fence 即使闭合，后续文字仍可能生成，streaming 仍为 true。不可简单将 closed fence 与 stream settled 视为同一事件。第一版直接使用宿主标志，不猜测闭合；待实测后才决定是否需要 finer-grained 状态。

## 2. 建议的状态机

| 状态 | 渲染行为 | 交互 |
| --- | --- | --- |
| Empty | 保留源码/轻量占位 | 禁用宿主动作 |
| Streaming | 渲染语义上可用子树、暂缺引用占位 | 允许稳定本地交互的可行性待测；禁止外部副作用 |
| Settled valid | 最终 UI | 本地交互 + 明确用户点击的受控 Agent 动作 |
| Settled invalid | 有用部分 + 诊断，或原始源码 | 禁止未验证动作 |
| Unmounted | 清理监听/请求与过期回调 | 不触发任何宿主动作 |

不可将每个 token 变化作为 React key；保持 fence 实例、library 和 callback 语义稳定。对重试、内容替换、消息删除、会话切换，需要明确复位时机。使用稳定宿主消息/围栏 identity（具体字段待查实），不要从动态内容 hash 推导身份。

## 3. 状态初始化与交互

store.initialize 的 pristine default 会随新解析修正；已被用户修改的值不会被新默认覆盖。onStateUpdate 与 initialState 是宿主可用接口，不必每帧建立一份影子 store。若历史重放要恢复用户操作，应以 session/message/fence + schema 版本保存状态，只在新 mount 时恢复；是否持久化及隐私边界待定。历史 DSL 仍可重放不代表交互值已持久化。

@Set/@Reset 由 runtime 本地执行；@ToAssistant 交给宿主。runtime 源码显示 streaming 时跳过 query sync/mutation registration，但裸 DSL 可保持现有 manager 和 imperative actions；因此**不能假定 isStreaming 自动禁止全部动作**。适配层应明确 guard，默认无 toolProvider，阻断未 settle 的外部动作。不得在 render/effect 自动 submit。

## 4. 测试设计（尚未执行）

| Fixture | 输入方式 | 必须观察 |
| --- | --- | --- |
| F01 | 根节点后跟前向引用 | 首个可用节点出现时刻，最终与静态一致 |
| F02 | 中文、引号、转义、跨 chunk 字符串 | 不崩溃，不错误执行 |
| F03 | 同名语句改写、截断状态默认值 | 旧合法结果及 pristine 状态 |
| F04 | 流中操作控件，追加无关语句 | 用户值保持、组件无意外重挂载 |
| F05 | 非追加文本替换、停止生成 | parser reset 与终态诊断 |
| F06 | 同消息多个 fence、不同会话 | 状态隔离 |
| F07 | 关闭插件、未知语言、历史重放 | 源码回退、正常 Markdown 保留 |
| F08 | 流式/重放/切会话时触发 Agent action | 仅正确会话内明确用户动作生效 |
| F09 | 长输出、极深嵌套、异常函数参数 | CPU/内存/节点限制与错误边界 |

测量 TTFR（首个**可使用**的 UI 从首 token 开始的时间）、完整生成至 UI settle 时间、更新次数、峰值内存、错误和 state reset。比较相同 chunk trace 的独立 Renderer 与 DSH 真实宿主；不能将首个 DOM 节点当作首个可用 UI。测试数据须固定版本、种子/输入、chunk schedule；先记录阈值再运行。

## 5. 安全

组件渲染器是真实应用代码；schema 合法不等于行为安全。禁用 HtmlView/任意 JS、自动网络与文件读取、非白名单工具和自定义动作，校验 payload 大小与 URL。动作要验证 session 与真实点击，处理草稿、忙碌状态与重复提交。错误记录应限制尺寸且不默认收集私密提示词/表单内容。

## 证据
- [.agents/notes/implemented/architecture/2026-11-05-markdown-fence-hoc-slot.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/.agents/notes/implemented/architecture/2026-11-05-markdown-fence-hoc-slot.zh.md)
- [packages/lang-core/src/parser/parser.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/parser.ts)
- [packages/lang-core/src/runtime/store.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/store.ts)
- [packages/lang-core/src/runtime/renderer/runtime.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/renderer/runtime.ts)
- [packages/lang-core/src/runtime/renderer/state.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/renderer/state.ts)
- [packages/lang-core/src/runtime/renderer/actions.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/renderer/actions.ts)
- [packages/react-lang/src/Renderer.tsx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/react-lang/src/Renderer.tsx)
- [docs/content/docs/openui-lang/renderer.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/renderer.mdx)
- [src/client/InlineUI.tsx](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/client/InlineUI.tsx)
