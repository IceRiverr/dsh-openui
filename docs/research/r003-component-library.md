# R003 — 组件库、扩展机制与 Prompt

日期：2026-12-11  
状态：静态研究完成；运行时实验未执行。  
方法：阅读 OpenUI 的 defineComponent/createLibrary 文档和 core/react library 源码，检查参考应用的真实依赖及扩展代码。下列链接固定至此次调查的上游 commit；文中建议不等于已实现能力。

## 1. 三个层次

- Lang core 定义库的 schema、签名、序列化和提示词生成；与 React 渲染器分开。
- react-lang 定义 React component renderer，将 core library 封装成可供 Renderer 使用的库。
- 具体库定义组件 UI、函数和动作。例如 react-ui 的 openuiLibrary 与 intelligent-ui-library 不是同一个库；不能直接混用各自签名。

参考应用 open-intelligent-ui 的 library.ts 通过 intelligentUiLibrary.extend 增加 SearchImage、MapView、MapMarker 和自定义 actions，而不是手写完整组件集合。其 package.json 依赖 intelligent-ui-library ^0.0.1、react-lang/lang-core ^1.1.1、react-ui ^0.18.1、React 19.2.3；它还包含 Next.js 聊天壳。只复用库，不复用聊天应用，是合理的依赖方向。

注意：本次未取得 intelligent-ui-library 独立发布包的完整内部源码、peer dependency 和 dist 内容；不据此断言它能直接在 DSH 中运行。

## 2. Schema 驱动

defineComponent 接受 name、description、props（Zod object）和 component。字段的顺序定义 DSL 的位置参数；.ref 描述子组件类型；renderNode 渲染由解释器解析的子节点。createLibrary 声明 root、components、functions、actions；library.toSpec() 产生序列化规范，extend 支持增加或调整库内容。Zod schema 不应与模型使用说明手工重复维护。

一个最小示意（未运行）：

```tsx
import { defineComponent, createLibrary } from "@openuidev/react-lang";
import { z } from "zod/v4";

const Metric = defineComponent({
  name: "Metric",
  description: "Display a label and a value",
  props: z.object({ label: z.string(), value: z.string() }),
  component: ({ props }) => <div>{props.label}: {props.value}</div>,
});
export const library = createLibrary({ root: "Metric", components: [Metric] });
```

对应 DSL 为 root = Metric("Shots", "24 / 30")。如果需要自由布局，则需额外注册容器及其子节点契约。组件接口变化（特别是调整参数顺序）可能破坏历史消息，应保留兼容签名或做版本迁移。

## 3. Prompt 构建

官方推荐 CLI generate 产生静态 prompt 和 serialized spec；后端 generateSystemPrompt 可根据 spec 与 promptOptions 生成按需提示词。Gateway 不是生成 UI 的必要条件。我们的 DSH Host 只需要规范或预生成文本，Client 持有实际组件；避免 Host 因生成 prompt 导入 DOM/React 组件实现。

建议 build 阶段由同一 library 产出 spec + prompt，测试两者一致性。仅注入当前可用组件与允许能力；不得让模型生成未经注册的动作。测量最小库与完整库的输入 token 成本。R005 的完整插件提示词估算并不是我们的成本。

## 4. 组件范围与候选顺序

| 阶段 | 范围 | 原因 |
| --- | --- | --- |
| E01 | 自定义极小库：容器、文本、按钮 | 排除第三方大组件的影响，验证 runtime |
| E02–E05 | 尝试官方 Intelligent UI library 的基础子集 | 验证可复用性、状态、主题 |
| 后续 | 表格、图表、输入、SVG 等按任务加入 | 测量收益、体积和稳定性 |
| 暂缓 | 地图、搜图、HtmlView、复杂媒体/外部工具 | 额外网络、权限或沙盒边界 |

若完整包不可裁剪、依赖宿主不兼容的 React 或全局 CSS，则使用少量自定义组件继续验证；这不意味着 fork OpenUI 或重写运行时。所有组件须有 schema、说明、最小 fixture、错误/长文本/窄屏用例，交互组件额外测试动作与状态。

## 5. 主题和依赖

参考应用显式使用 ThemeProvider 与 CSS。DSH 适配应将宿主明暗主题和必要 design tokens 映射到局部容器，避免覆盖全局样式。先核验真实 npm 包的 exports、版本、许可证、peer deps、CSS 和体积；测试仅使用宿主 React 实例，不引入第二份 React。当前源码 react-lang peerDependencies 的 react/react-dom 为 "*"，并非 React 19 硬约束；仍不能据此推断 React 18 运行兼容。

## 证据
- [docs/content/docs/openui-lang/defining-components.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/defining-components.mdx)
- [docs/content/docs/openui-lang/system-prompts.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/system-prompts.mdx)
- [packages/lang-core/src/library.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/library.ts)
- [packages/react-lang/src/library.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/react-lang/src/library.ts)
- [packages/react-lang/package.json](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/react-lang/package.json)
- [src/lib/library.ts](https://github.com/thesysdev/open-intelligent-ui/blob/068982d3135664386641faab7f2c31feebb1969f/src/lib/library.ts)
- [package.json](https://github.com/thesysdev/open-intelligent-ui/blob/068982d3135664386641faab7f2c31feebb1969f/package.json)
