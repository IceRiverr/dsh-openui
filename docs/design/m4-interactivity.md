# M4 — 响应式本地交互

状态：实现待验收。

## 范围

保留既有 Stack、Title、Text DSL 接口，直接使用 OpenUI 官方 Intelligent UI Library 0.0.6 的 Button、Slider、Checkbox 定义及主题 Provider。通过显式组件 allowlist 组合公开 createLibrary；复用 OpenUI 的原生 reactive state、@Set、@Reset 与表达式求值，不引入第二个状态管理器。完整官方库仍只用于可信固定 Playground fixture；不向 DSH 注册 HTML、媒体、外链等组件。

## 验收

- 同一份 fixtures/m4-interaction.oui 用于独立浏览器及真实 DSH 测试。计数、滑块和三项清单更新依赖文本；Reset 恢复声明默认值。
- 独立 Playground 改变源程序时保留已修改状态；真实 DSH 两个相同围栏各自持有独立状态。交互结束后 adapter.calls 仍为 1（仅原始生成）；不提交后续消息。
- 保持 M3 文档级 streaming inert 门禁；所有外部动作继续由 RendererView 忽略且无 toolProvider。状态持久化、主题跟随、真实模型、宿主动作桥接不属于本阶段。
- 使用官方组件定义而非私有 import 路径；若整库传递性打包增加体积，记录实际体积，后续评估裁剪。CSS 通过 DSH module loader stylesheet 元数据提供。
- 两套 CI 均通过后方可合并，记录实际运行证据。

上游：[官方组件导出](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/index.ts)、[Slider binding](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Slider/index.tsx)、[Checkbox binding](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Checkbox/index.tsx)。
