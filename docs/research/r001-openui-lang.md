# R001 — OpenUI Lang 语言设计

日期：2026-12-11  
状态：静态研究完成；运行时实验未执行。  
方法：阅读官方 syntax、reactive state、actions、queries/mutations、组件定义及表达式解析源码。下列链接固定至此次调查的上游 commit；文中建议不等于已实现能力。

## 1. 语言的定位

OpenUI Lang 不是用于任意执行的 JavaScript，也不是 React JSX 的别名。它是一门面向生成式 UI 的声明式语言。模型生成的是一组有名字的表达式，宿主负责组件定义、解释和执行。它把 UI 的布局、数据、状态与动作连线表达在同一份程序中。与 JSON 树相比，可以通过引用降低重复并把数据与表现拆开。

## 2. 语法和语义

| 类别 | 表达方式 | 设计意义 |
| --- | --- | --- |
| 语句 | identifier = Expression | 命名和复用，而非命令式步骤 |
| 根节点 | root = ... | 显式入口；官方语法文档还允许首个根组件调用作为回退 |
| 原始值 | string、number、boolean、null | 数据表达 |
| 集合 | array、object | 组件子项、表格数据、参数 |
| 组件 | TypeName(arg1, arg2) | 按库定义的 schema 解析 |
| 引用 | identifier | 可以引用后续语句 |
| 状态 | $name = default | 用户操作后重新求值 |
| 表达式 | 算术、比较、逻辑、三元、字段/索引 | 派生计算和条件显示 |
| 函数 | @Name(...) | 解释器内建或库注册函数，不等同于任意 JS |
| Action | @Set、@Reset、@ToAssistant 等 | 用户操作产生本地更新或宿主事件 |
| 数据源 | Query(...)、Mutation(...) | 经显式 toolProvider 获得工具能力 |

组件参数位置由 Zod 字段顺序决定，末尾可选参数可以省略，中间跳过参数通常用 null。不同 library 的同名组件可能有不同签名，必须依据实际注册库生成提示词，不能混用官方 openuiLibrary 与 Intelligent UI 的示例。

前向引用和 root 允许模型先描述界面结构，再生成数据；代价是首个可显示节点取决于根节点及其引用是否已足够解析。语句可读性不保证实际渲染顺序。

## 3. 最小例子

下面是官方文档所用 react-ui/openuiLibrary 签名的示意，不是已在 DSH 验证的程序：

```text
root = Stack([heading, increment, reset])
$count = 0
heading = TextContent("Count: " + $count)
increment = Button("Add", @Set($count, $count + 1))
reset = Button("Reset", @Reset($count))
```

初始显示 0；点击 Add 更新状态，heading 随之变化；Reset 恢复声明默认值。不需要将每个点击发送给模型。若使用另外的组件库，需要重新匹配组件签名。@ToAssistant 则产生 continue_conversation 事件，由宿主决定如何发起后续对话。

## 4. 数据源不是普通本地交互

Query 可在渲染后自动调用宿主暴露的工具；状态变化可触发重新查询，还支持定时刷新。Mutation 由 @Run 触发；Action([...]) 顺序运行，失败的 mutation 可以阻断后续步骤。这使 OpenUI 可描述动态应用，而不只是静态图表。

**项目第一版不暴露 toolProvider，不开放 Query/Mutation、远程自动刷新或任意工具调用。** 这不是说语言不能表达，而是本项目尚未建立权限、数据来源和副作用模型。可以先以受信任本地函数、@Set/@Reset 与受控 @ToAssistant 验证闭环。

## 5. 对生成质量的影响

DSL 的简洁性来自位置参数和复用，不代表错误率必然更低。位置错位、拼写错误、错误引用、组件 schema 演进、过长提示词均可能降低模型可靠性。应对比等价任务的输入和输出 tokens、首次合法率及实际交互正确率。特别测试中文字符串、引号转义、null 占位、前向引用、状态类型、截断及未知组件。

## 6. 结论

保持原生 openui 围栏和原生语言；不发明 dsh 专用语法。语言能力与具体组件能力分开维护；DSL 可生成并不代表宿主允许执行。使用 library spec 自动生成语法提示词，明确额外的安全规则及回答策略。

## 证据
- [docs/content/docs/openui-lang/syntax.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/syntax.mdx)
- [docs/content/docs/openui-lang/reactive-state.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/reactive-state.mdx)
- [docs/content/docs/openui-lang/actions.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/actions.mdx)
- [docs/content/docs/openui-lang/queries-mutations.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/queries-mutations.mdx)
- [docs/content/docs/openui-lang/defining-components.mdx](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/defining-components.mdx)
- [packages/lang-core/src/parser/expressions.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/expressions.ts)
- [packages/lang-core/src/parser/parser.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/parser.ts)
