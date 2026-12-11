# Official component library

官方 52 名称见 R008 第 3 节。采用官方组件而非自研控件；不设 Legacy。内部实施先替换现有六组件及集成布局/数据/输入，再验证其他官方本地组件、SVG、Form。仅因明确宿主或安全约束暂缓，不因预定 Core/Extended 数量排除。最终目录记录每个组件的允许/暂缓、原因与验收结果。Image/YouTube/HtmlView/外部 Link 等需独立审查；自由代码及任意外联默认禁止。内联 Markdown 链接、CSS 值、表格和子组件路径也在审查范围。组件注册不等于真实模型已验证。完整测试之前不公开发布。

## Implementation checkpoint

Candidate now includes every official definition except Image, YouTube and HtmlView (49 of the 52 names in the fixed source inventory). Form and all ten Svg/G/shape definitions are upstream objects. Link uses the same absolute http(s) helper as upstream inline Markdown, opens only after user navigation, with noopener/noreferrer; @OpenUrl remains blocked by the host bridge. External media requires a separate source/permission policy; HtmlView executes JS and is not admitted. Counts still need verification from installed catalog and browser acceptance. No custom renderer, component, or compatibility layer introduced.

## Reviewed host exception: StateGraph

`StateGraph` is the single added host component. It exists because hand-written SVG state graphs cost 106 statements / 1,896 tokens for five nodes and thirteen edges, near the program limits (R009). The component takes only nodes, edges, active and showAll, caps its inputs, and renders pure SVG; the catalog test records it as the only non-upstream component. See [R010](../../research/r010-state-graph-component.md).
