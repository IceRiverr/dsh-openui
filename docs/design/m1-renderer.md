# M1 — 独立 Renderer 与组件库验证

状态：实现待验收。固定候选 OpenUI core/react-lang 1.3.0、Intelligent UI library 0.0.6、React 19.3.1（DSH 0.2.3-alpha.4 源码候选，需 registry/实际验证）。M0 保留。
- 极小组件库与官方库可信固定示例分开；不允许任意 DSL 调用完整官方库。
- 浏览器使用真实 Renderer、Playwright，检查编辑、组件可见性、诊断、外部网络请求；无 toolProvider，无宿主动作。
- Playground 仅供开发，不构成独立聊天产品。M2 验证真实 DSH，不将独立浏览器成功当作宿主成功。
- 验收：npm ci、类型检查、M0 测试、构建、浏览器测试和实际截图；任何失败保留记录。
