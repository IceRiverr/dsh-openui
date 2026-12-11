# Upstream capabilities

固定 OpenUI 源码 [1d575349](https://github.com/thesysdev/openui/tree/1d57534909714a1006ad5614444a6bfb3532dc1d)，DSH [da0d984](https://github.com/deepseek-ai/deepseek-harness/tree/da0d9842537f4ce472691d53ad9467eaa5a0b0a8)。锁定发布包为 lang-core/react-lang 1.3.0 与 intelligent-ui-library 0.0.6，实际发布包接口以 CI 核验为准。

已观察：官方 library 根为 Col，包含 52 个公开组件名称、componentGroups、functions；公开 createLibrary 与 library.extend 可组合/移除组件。Title 为 text,size?,color?；Text 为 text,size?,color?,weight?...，不再保留自定义签名。Col 在 root 引入默认主题。官方 Text/Title 内联 Markdown 生成 React 节点而非 HTML 注入，链接仍需核验。官方 PromptOptions 支持 preamble、bindings、builtinFunctions、toolCalls、examples、additionalRules；inlineMode 自带不同 fence 名及修改语义，不能直接照搬。官方 ToAssistant 会携带 context/formState，Action Bridge 不需要自建动作语言。

源码：[library](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/library.ts)、[core library](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/library.ts)、[functions](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/functions/index.ts)、[prompt](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/prompt.ts)。仍需核查发布包导出、函数预算、主题接口及完整安全语义。
