# R002 — OpenUI Parser 与 Runtime

日期：2026-12-11  
状态：静态研究完成；运行时实验未执行。  
方法：阅读 lang-core parser、materialize、evaluate-tree、store、renderer runtime 和 React Renderer 的实际实现。下列链接固定至此次调查的上游 commit；文中建议不等于已实现能力。

## 1. 模块边界

此次 OpenUI main 源码中 lang-core 和 react-lang 的 package.json 均为 1.3.0（源码声明，不代表 npm 已发布或兼容 DSH）。React 层负责 React 组件、Context、渲染生命周期；平台无关的解释和运行逻辑已进一步集中在 lang-core。插件不应调用内部私有模块作为长期接口。

```mermaid
flowchart TD
  S["DSL growing text"] --> T["Preprocess / tokenize / split"]
  T --> E["Expression AST / typed statements"]
  E --> M["Build result / materialize / validate"]
  M --> V["Runtime evaluateRoot"]
  V --> N["React RenderNode"]
  U["User action"] --> K["State store / action handler"]
  K --> V
```

## 2. Parser 源码追踪

parser.ts 的静态 parse 路径先预处理并 tokenize、split，再解析表达式、分类语句，构造符号表和结果。parseExpression 处理表达式语法；materialize.ts 把位置参数映射为 schema 字段、解析引用和生成 ElementNode 等值。buildResult 为组件分配 componentId，挑选入口，提取状态、数据源及诊断。evaluateRoot/evaluateElementProps 负责运行时动态属性，不应把 AST 与最终 React element 混为一谈。

流式解析提供 push(chunk, complete)、set(fullText, complete)、getResult(complete)。源码 543–747 行显示其实现：
- 保存 buf 原始全文、cleaned 预处理视图、completedEnd 水位、completedStmtMap。
- 识别字符串转义、括号深度、三元表达式和语句边界；已完成语句进入缓存。
- 未结束尾语句经 autoClose 尝试临时闭合，构建当前结果。
- 若旧语句被不完整的新定义覆盖，暂保留旧语句；避免把仍在生长的 $变量名字误认为完整声明。
- 若 set 收到不是现有前缀的文本，重置解析缓存。若 preprocess 改变已完成前缀，也重扫。

因此宿主可直接传递越来越长的 fence code，无需自行切 delta。它不是保证所有输入都能无错误渲染的魔法，预处理及结果构造仍有成本；不宣称整个更新过程严格 O(n)。

## 3. Runtime 与 React

runtime/renderer/runtime.ts 使用 parser.set(bundle.program, !isStreaming) 并构造求值上下文（state、query、functions、actions）；render 和 commit 分离。commitFrame 初始化状态，协调查询/变更注册，报告诊断。Query 同步和 Mutation 注册在 streaming 阶段有 guard。

store.ts 的 Map + snapshot + listener 是响应式基础。pristine 标记尚未被用户修改的默认值，后续解析可更新 pristine default；用户设定和已恢复值不被新的声明默认值覆盖。initialize 接受 persisted 值，因此宿主不应每个 chunk 都传回陈旧的 initialState。声明暂时消失不会自动删除 store key。

Renderer.tsx 中的 React 层使用 statementId/componentId 做绑定和比较；memo 比较忽略无意义的 partial 变化。ElementErrorBoundary 保存最近一次成功 children，避免瞬时错误导致空白。Renderer 支持 response、isStreaming、library、onAction、onError、initialState、onStateUpdate、onParseResult 等接口。

## 4. 需要验证的边界

同一 Renderer 实例及稳定 library 是保留状态的必要条件之一，但不是 DSH 虚拟列表重挂载下的充分保证。不同围栏可有相同 DSL 变量名，必须彼此隔离。程序改写、消息重试、回滚应定义明确的 identity 与 reset 策略。不能用全文 hash 作为每一帧 key，否则每个 token 都可能重挂载。

最小原型应通过公共 Renderer API；不要在 Client 自行再维护一份 parser cache/AST 或状态图。可用 createParser/createStreamingParser 公共入口建立离线 fixtures；记录最终结果、诊断与渲染一致性。

## 证据
- [packages/lang-core/src/parser/parser.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/parser.ts)
- [packages/lang-core/src/parser/expressions.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/expressions.ts)
- [packages/lang-core/src/parser/materialize.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/materialize.ts)
- [packages/lang-core/src/runtime/evaluate-tree.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/evaluate-tree.ts)
- [packages/lang-core/src/runtime/store.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/store.ts)
- [packages/lang-core/src/runtime/renderer/runtime.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/renderer/runtime.ts)
- [packages/lang-core/src/runtime/renderer/state.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/renderer/state.ts)
- [packages/lang-core/src/runtime/renderer/actions.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/renderer/actions.ts)
- [packages/react-lang/src/Renderer.tsx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/react-lang/src/Renderer.tsx)
- [docs/content/docs/openui-lang/renderer.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/renderer.mdx)
