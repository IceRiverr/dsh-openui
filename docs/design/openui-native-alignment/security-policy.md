# Security policy

模型输出不可信。运行时组件/函数与动作边界独立于 prompt。禁止任意 JS/HTML、Query/Mutation provider、宿主工具直通、未经审查的资源访问。限制输入长度、节点/深度、数组、图元、路径、计算和回传大小；验证 CSS 尺寸/颜色及 URL 等间接资源路径。只在用户明确操作时进入宿主确认。历史重放无自动副作用。默认拒绝外部资源或执行型组件，安全审查后按独立策略决定。日志/截图只用合成测试数据，API key 只由已授权 GitHub Secret 注入真实模型步骤。现有 16384 字符上限和 M6 guards 保留，尚不代表完整资源保护。

One controlled exception: a host-owned quick-action prompt may send on a single trusted click. The prompt must exactly match the reviewed catalog; an optional context schema must match exactly with enumerated values; no Form payload is allowed; the click must be a trusted gesture. Any model-authored, altered or out-of-schema message still requires confirmation in a fixed host-owned layer. The catalog and its context schemas are reviewed like code. See [trusted-quick-actions](trusted-quick-actions.md).

## Source review and remaining limits

SVG uses fixed geometry props, finite numeric coercion, restricted path/points/transform strings and shared CSS checks. The upstream CSS helper rejects url/image/var/etc and constrains lengths. Markdown/Link use http(s) navigation and KaTeX sets trust:false. Link navigation requires a trusted user gesture. @OpenUrl remains disabled. React capture guards cover streaming interaction in portals outside the inert DOM subtree. The plugin stylesheet is bundled into the client artifact and installed as one plugin-owned `<style>` element (fonts are data URLs); it does not load an external stylesheet.

Evidence: [SVG helpers](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Svg/helpers.ts), [CSS](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/shared/props.ts), [URL](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/shared/url.ts), [functions helpers](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/functions/helpers.ts).

## Admission before rendering

The installed React Renderer 1.3.0 exposes diagnostics and provider hooks but no work or collection budget. DSH passes the raw Markdown fence body. The adapter checks it with the official `autoClose`, `tokenize` and `split` exports before mounting the Renderer. It rejects OpenUI stored-message markers and nested Markdown fence lines so a second envelope cannot change which program the Renderer receives. The initial limits are 16,384 UTF-16 units, 2,048 lexer tokens, 128 statements and 384 tokens per statement. The limits apply to each cumulative streaming update and to the Playground editor. Rejected DSH fences display source using the host fallback. Regression cases cover incomplete input and the existing executable native fixtures.

Evidence: [Renderer API](https://www.openui.com/docs/openui-lang/renderer), [pinned parser exports](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/index.ts), [pinned runtime](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/runtime/renderer/runtime.ts).

## Runtime budgets

`npm ci` applies a version-checked install patch to the published JavaScript of lang-core 1.3.0, react-lang 1.3.0 and intelligent-ui-library 0.0.6. The patch attaches counters to the existing implementation and checks exact anchors at install time. Recheck those anchors and the budget cases when upgrading any of the three packages. See [the patch](../../../scripts/patch-openui.mjs) and [the limits](../../../scripts/openui-budget.cjs).

| Limit | Initial value | Scope |
| --- | ---: | --- |
| Collection width | 512 | An array or an inspected object's own values |
| Expansion iterations | 1,024 | Cumulative `@Each` items and `@Bucket` periods per budget |
| Evaluation work | 32,768 | AST and value visits, text size and selected loops inside official functions |
| Depth | 64 | Recursive expression evaluation and inspected values |
| Rendered OpenUI components | 256 | Expanded occurrences in the evaluated root, including reused references |
| Text length | 32,768 UTF-16 units | One computed string |

Each fence receives fresh budgets for parser materialization and render evaluation, including streaming updates and reactive re-renders. Collection expansion spends its budget before mapping. `@Range` and `@Flatten` check size before allocating, and `@Join` and `@Replace` check result length before joining. `@Bucket` spends budget on empty periods as well as occupied ones. Tool-free React rendering skips Query/Mutation evaluation.

An exhausted parse or render budget shows the source fallback. `@Set` steps in one action share a budget. If a step exceeds it, that step keeps its previous value and later steps are skipped. Earlier completed steps retain their effects. A rejected reactive assignment also preserves its previous value.

These values are provisional. Full acceptance still needs to measure browser time and actual DOM size, including components with internal expansion such as tables and charts, plus aggregate work across multiple fences and streaming updates.
