# R009 — OpenUI Lang 1.0 能力审计：以 FSM 模拟回答为样本

- 日期：2026-12-12
- 上游文档：OpenUI Lang 1.0 [Specification](https://www.openui.com/docs/openui-lang/specification)、[Defining Components](https://www.openui.com/docs/openui-lang/defining-components)、[@openuidev/react-ui 组件库](https://www.openui.com/docs/api-reference/react-ui)
- 本仓库依赖：`@openuidev/lang-core` 1.3.0、`@openuidev/react-lang` 1.3.0、`@openuidev/intelligent-ui-library` 0.0.6（`package-lock.json` 固定）
- 样本：用户提供的 ChatGPT 模拟回答“有限状态机 / 状态爆炸 / StateGraph”，原样使用 `TextContent`、`Stack`、`Buttons`、`BarChart`、`Series`、`"large-heavy"`、`"secondary"` 等写法
- 相关实现：[fixtures/fsm-*.oui](../../fixtures/)、[tests/browser/fsm.spec.ts](../../tests/browser/fsm.spec.ts)

## 1. 问题

这份模拟回答声称按“OpenUI Lang 1.0”编写，但未在真实渲染器运行。需要回答两件事：

1. 这些交互能力（本地状态、响应式表达式、Action 序列、条件渲染、图表/SVG、对话桥）在本仓库的 OpenUI 运行时里是否成立？
2. 如果不成立，缺的是语言能力、组件能力，还是“组件库词汇表”不一致？

## 2. 方法

1. 用真实 `nativeLibrary`（`intelligent-ui-library` 0.0.6，排除 Image/YouTube/HtmlView，共 49 个组件）解析原样程序，记录 `meta.errors` / `meta.unresolved`。
2. 将四个 Demo 机械翻译为当前目录的正式组件与签名，放入 `fixtures/fsm-*.oui`：
   - `fsm-turnstile.oui`：闸机状态机、事件历史、本地重置
   - `fsm-character.oui`：角色状态机、非法转换保护、转换规则表
   - `fsm-explosion.oui`：四维状态数量、Sliders、KPI、Chart、Table
   - `fsm-graph.oui`：无自定义 `StateGraph` 时，用 Svg 图元手绘响应式状态图
3. 用生产 `Renderer` 在 Vite playground 中以 Playwright/Chrome 执行真实点击、拖动、重置，读取可访问性角色与文本；截图保存在 `test-results/`（本地，未提交）。
4. 单测覆盖 4 个新 fixture 的零错误解析、程序预算与官方词汇拒绝。

## 3. 原样程序的解析结果

| 样本 | 解析结果 | 主要错误 |
| --- | --- | --- |
| 闸机（turnstile 摘录） | `root` = `Card`，6 errors | `unknown-component`：`TextContent`、`Stack`、`Buttons` |
| 角色状态机 | `root` = `Card`，6 errors | `unknown-component`：`TextContent`、`Stack`；`type-mismatch`：`Button` variant `"secondary"` |
| 状态爆炸 | `root` = `Card`，8 errors | `unknown-component`：`TextContent`、`Stack`、`BarChart` |
| StateGraph | `root` = null，1 error | `unknown-component`：`Stack`，无根组件 |

关键事实：

- 错误组件被**丢弃**，其余树继续渲染。闸机程序在 Playground 里只显示一个空的 `Card`，底部是 `Diagnostics: 6 errors`；浏览器截图见本地 `test-results/fsm-official-program.png`。
- 根语句本身是 `Card` 时，`root` 仍解析成功，因此不会触发“整段源码回退”；结果是**空白界面而不是可见错误**。
- 这不是语言 1.0 的失败：`Action([...])`、`@Set`、`@Reset($a, $b)`、`@ToAssistant(msg, context)`、对象字面量、三元、`!`、`@Append`、中文对象键都在真实解析器中通过。

## 4. 翻译后的验收结果

| 能力 | 结论 | 证据 |
| --- | --- | --- |
| Parser / 前向引用 | 通过 | 4 个 fixture `0 errors`、`unresolved=[]`；原样程序按预期报 `unknown-component` |
| Component Registry | 部分 | 49 个预注册组件可渲染；无模型侧运行时注册，无 `StateGraph` 等自定义组件 |
| Reactive State | 通过 | `$state`、`$events = []`、布尔 `$showAll` 读写正常 |
| Expression Evaluator | 通过 | 算术、比较、`&&`/`||`、三元、字符串拼接、`@Count`/`@Append`/`@Join` |
| Dependency Tracking | 通过 | 四个 Slider 改动后 KPI `72→180`、Chart 与 Table 同步更新 |
| Action Executor | 通过 | `Action([...])` 顺序执行；`@Set` 后接 `@Set`；`@Reset` 多变量重置 |
| Conditional Rendering | 部分 | `$show ? a : b` 可选择整个组件并随点击切换；无独立 `@If`/visible 原语 |
| Data Binding | 通过 | 同一 `$state`/`$events` 驱动文字、List、Table、Chart、Svg 属性 |
| Custom Visualization | 部分 | `Svg` + `G`/`Circle`/`Path`/`SvgText` 可按状态改填充并手绘连线和节点；无自动布局 |
| Conversation Bridge | 语言通过，宿主策略受限 | `@ToAssistant(msg, {state, events})` 可解析；DSH 对非白名单动作要求二次确认，不自动调用 LLM |
| Streaming Renderer | 通过（既有测试） | 既有流式单测/浏览器用例覆盖；本次 fixture 均为完整程序，未重复做逐字流 |
| State Persistence | 部分 | 同一挂载期间编辑源码仍保留状态（既有用例）；刷新/卸载后不持久化 |

四个翻译后的 Demo 在 Chromium 中全部通过：状态切换、历史记录、非法转换（Dead 后 Move 仍为 Dead）、重置、Slider 联动、SVG 高亮、条件组件切换、`Text` 换行。

补充 `fixtures/fsm-character-graph.oui` 复现参考截图中的 Character FSM：5 节点手绘 Svg 图、当前节点光晕、按当前状态过滤的连线、6 个事件按钮的 `disabled` 绑定、历史计数与重置。该程序 106 statements / 1,896 tokens，仍在 128 statements / 2,048 tokens 的准入限制内；`Button` 第 7 个位置参数是 `disabled`，配合 `!canMove` 可让“实心/禁用”状态完全由响应式表达式驱动。

## 5. 发现的能力问题

### F1 组件库词汇不一致（首要问题）

OpenUI 官方文档的默认库是 `openuiLibrary`（`Stack` 根）与 `openuiChatLibrary`（`Card` 根），示例使用 `TextContent`、`Stack`、`BarChart`、`Series`；本插件使用 `intelligent-ui-library`，根是 `Col`，文本是 `Title`/`Text`，布局是 `Col`/`Row`，图表是 `Chart(type, data, x, series)`。两套库的同名组件签名也可能不同（R001 已记录）。

因此“按官方文档写的程序”在本插件中不是能力不足，而是**目标库不同**。模型若从 docs 学习，必须被宿主 prompt 的组件清单约束；否则会稳定产出 `unknown-component`。

### F2 样式 token 不一致，且失败方式不同

- `TextContent(..., "large-heavy")`：`Text` 的 size 只有 `xs/sm/md/lg`，`Title` 才有 `sm..3xl`。
- `Button(..., "secondary")`：variant 只有 `solid/outline/soft/ghost`，解析器报 `type-mismatch` 并丢弃该 prop。
- `Color` 在 schema 中是自由字符串（`z.string()`），所以把 `"semibold"` 放进第三个位置会静默变成 `color:semibold`，而不是报错。

### F3 未知组件是静默降级

`unknown-component` 只进入 `meta.errors`，生产 fence 不展示这些错误；根组件存在时也不会走源码回退。用户看到的是空白卡片。这是比“名称不一致”更危险的失败模式：模型和用户都得不到修正信号。

后续修复：`RendererView` 现在展示可关闭的 `Interface diagnostics` 诊断条；超限/格式拒绝由 `OpenUIFence` 显示原因并把源码折叠到 `Show source`。见第 6 节第 2 条。

### F4 位置参数与 `null` 占位

`Text(text, size?, color?, weight?)` 的第三个参数是 `color`，不是 `weight`。正确写法是 `Text("…", "lg", null, "semibold")`。当前 schema 不会阻止把 weight 写进 color 槽，只会生成非法 CSS 值。需要在 prompt 示例与校验反馈中明确。

### F5 `List` 的 timeline 不是 marker

正确签名是 `List(items, marker?, timeline?)`；`List($events, "timeline")` 会报 `field "/marker" expects one of ["bullet","number","none"]`。应写 `List($events, "bullet", true)`。

### F6 Chart 的非 ASCII series key 会得到空图

`Chart("bar", [{label: "组合状态", 状态数量: 72}], "label", ["状态数量"])` 解析 `0 errors`，但柱子不渲染，坐标轴退化为 0，图例显示 `状态数量`。改回 ASCII key（`count`）后正常。属上游图表数据映射问题；应在 prompt/示例中要求 series key 使用 ASCII 标识符，或在上层校验。

### F7 自定义可视化只能靠 Svg 图元

没有 `StateGraph(nodes, edges, active)` 这类运行时自定义组件注册；模型只能手写坐标。`Svg` 方案可工作（见 `fsm-graph.oui`），但没有自动布局、边路由、缩放。若需要通用图组件，必须在宿主库扩展，而不是期待模型生成。

### F8 对话桥受宿主策略约束

`@ToAssistant("…", {state: $state, events: $events})` 在语言层成立，宿主会收到 `continue_conversation` 与 `params.context`。本插件的策略是：只有宿主白名单 quick action 可一键发送；模型生成的普通对话动作必须二次确认。这不是能力缺陷，但“点击后立即得到 AI 新回答”的体验与官方 demo 不同。

## 6. 建议

1. **保持单一目录**：继续以 `intelligent-ui-library` 为唯一词汇表，不为 `TextContent`/`Stack`/`BarChart` 增加别名；在 prompt 中明确“清单之外的名字未注册且会被丢弃”（已加入 `src/host/prompt.ts`）。
2. **让失败可见（已实现）**：`RendererView` 在最终帧显示可关闭的诊断条，列出被丢弃的组件名、数量、错误码与未解析引用，不展示程序文本；`OpenUIFence` 对预算/格式拒绝显示致命提示，源码折叠在 `Show source` 中，`programLimitIssue` 给出具体原因。尚未实现“简化渲染”，超限仍不渲染主界面。
3. **补一个状态机范式示例**：当前 prompt 只有计数器示例，未展示 `Action([...])`、数组状态、`List(..., "bullet", true)`、`Chart` 组合。建议加入一个短 FSM 示例，减少模型自创写法。
4. **记录约束**：`Text` 的 `null` 占位、Color 自由字符串、`List` timeline、Chart ASCII series key 应进入 prompt 的 additionalRules 或组件 notes。
5. **自定义图形走库扩展**：确需 `StateGraph` 时，在宿主侧注册组件并走现有安全评审，不引入模型可执行代码。

## 7. 未验证项

- 未在真实 DSH 会话中点击 `@ToAssistant` 完成“确认→发送→新回答”的完整链路；只验证了语言解析、既有 bridge 单测与 playground 渲染。
- 未用真实模型重新生成这四个 Demo；样本是人工翻译，不是模型产出。
- 未测试移动端、深色模式、流式逐字渲染下的布局稳定性。
- 未验证 Chart 非 ASCII key 的上游根因（仅观察渲染结果），也未提交上游 issue。
- 浏览器验收使用系统 Chrome（Playwright `channel: "chrome"`）；CI 使用 bundled Chromium，需在 CI 复跑。
