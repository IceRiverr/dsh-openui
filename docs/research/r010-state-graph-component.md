# R010 — 宿主自定义 `StateGraph` 组件

- 日期：2026-12-12
- 相关实现：[state-graph.tsx](../../src/library/state-graph.tsx)、[state-graph.oui](../../fixtures/state-graph.oui)、[state-graph.spec.ts](../../tests/browser/state-graph.spec.ts)
- 上游版本：lang-core / react-lang 1.3.0、intelligent-ui-library 0.0.6

## 问题

R009 里的 Character FSM 手写 Svg 图达到 **106 statements / 1,896 tokens / 8,574 chars**，其中 13 条边各需要一条 `Path` 和一个箭头 `Polygon`。模型要自己算坐标、曲线和箭头；再加一个状态或几条边就会超过 128 statements / 2,048 tokens 的准入限制。这不是某个 Demo 的写法问题，而是缺少图组件。

## 决策

增加一个宿主注册的 `StateGraph`，只接受数据，不接受坐标：

```text
StateGraph(nodes: {id, label, description?}[], edges: {from, to, label?}[], active: string, showAll?: boolean)
```

- `nodes`：最多 32 个；`edges`：最多 64 条；字符串长度有上限。
- 第一个节点视为初始状态，按有向边 BFS 分层；回边不影响列，避免双向转换把根节点推到最右。
- 同一层的节点按声明顺序垂直排列；节点半径、列距、行距固定。
- `active` 绑定 `$variable`；只有 `edge.from === active` 的边和节点高亮。`showAll` 控制是否显示其余边。
- 纯 SVG 渲染，无 HTML、URL、脚本、查询或动作；颜色只使用主题 token 与一个 `color-mix` 浅色强调。
- 不接受 `x`/`y` 坐标，模型不能靠几何值绕过布局。

## 验收

- `fixtures/state-graph.oui`：5 节点 / 9 条边，**13 statements / 382 tokens / 1,344 chars**，比手写版本少约 93 条语句、少约 80% tokens。
- Chromium：图可见、`active` 从 Idle 切到 Run 后仍恰好一个高亮节点、`showAll` 可切换、0 errors。
- 单测：catalog 断言除 `StateGraph` 外全部组件仍是上游对象；prompt 包含 `StateGraph(nodes:` 签名。
- 上限：数组与字符串上限由 Zod 校验，超限按 `type-mismatch` 丢弃组件，并进入 R009 的可见诊断。

## 已知限制

- 布局是简单的分层布局，不是通用图布局；边多时仍会交叉。
- 自环（`from === to`）和未在 `nodes` 中声明的端点不渲染。
- 只有从初始状态可达的节点会参与分层；不可达节点放在最后一层。
- 没有编辑态、拖拽、缩放、无障碍节点列表；图整体是一个 `role="img"`，当前状态仍需文字兜底。
- 大图（接近 32/64 上限）没有性能基准；仍受宿主组件渲染预算约束。

## 安全与兼容

组件是宿主代码，不是模型生成代码；不引入 `Query`、`Mutation`、外部资源或自由 HTML。`StateGraph` 是本仓库唯一新增的宿主组件；catalog 测试显式记录这个例外，其余组件保持上游对象不变。若未来上游提供等价组件，应优先迁移并删除该自定义实现。
