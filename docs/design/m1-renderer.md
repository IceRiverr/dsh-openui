# M1 — 独立 Renderer 与组件库验证

状态：Validated（浏览器技术验证，非 DSH 宿主验证）。固定候选 OpenUI core/react-lang 1.3.0、Intelligent UI library 0.0.6、React 19.3.1（DSH 0.2.3-alpha.4 源码候选，需 registry/实际验证）。M0 保留。
- 极小组件库与官方库可信固定示例分开；不允许任意 DSL 调用完整官方库。
- 浏览器使用真实 Renderer、Playwright，检查编辑、组件可见性、诊断、外部网络请求；无 toolProvider，无宿主动作。
- Playground 仅供开发，不构成独立聊天产品。M2 验证真实 DSH，不将独立浏览器成功当作宿主成功。
- 验收：npm ci、类型检查、M0 测试、构建、浏览器测试和实际截图；任何失败保留记录。

## 实测证据

- [首次 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48711963462)：依赖、类型、M0、Vite 构建通过；Ubuntu 26.04 不受 Playwright 1.58.2 支持，改用 Ubuntu 24.04。
- [锁定依赖复验](https://github.com/IceRiverr/dsh-openui/actions/runs/48712136273)：浏览器启动成功；测试定位器同时匹配源码与预览内容，严格模式失败，限定 Preview 区域后修复。
- [PR 验收 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48712360539)：npm ci、TypeScript、M0 4/4、构建、Chromium 测试 1/1 全部通过。实际显示两套组件库、编辑最小 DSL、诊断无错误，固定测试未发生额外网络请求或 pageerror。Artifacts: playground-build、browser-evidence（含 m1-official.png）。
- React 19.3.1 与 OpenUI 1.3.0、Intelligent UI 0.0.6 的独立浏览器组合已验证。完整官方库仅为固定可信 fixture，不是对模型任意输入的安全承诺。没有发布 GitHub Pages 或 npm 包。M2 使用真实 DSH 0.2.3-alpha.4 候选进行宿主验证。

本地：npm ci；npm run dev；npm run build:playground；npx playwright install chromium；npm run test:browser。安装时保持遥测 opt-out。
