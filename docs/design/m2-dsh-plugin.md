# M2 — 最小 DSH 宿主集成

状态：Validated（固定版本真实 DSH Web 宿主验收已通过；不代表发布或其他宿主版本兼容）。

## 目标

复用 M1 RendererView 与极小组件库。Host 仅为加载伴随入口，不注入 Prompt；Client 在原生 conversation.chat.markdown.fence slot 注册 openui 层。仅渲染 settled 程序，streaming 时保留 children；M3 再开启流式。无 toolProvider、网络组件或宿主动作。

## 验证方法

目标 DSH 源码固定为 0.2.3-alpha.4 / da0d9842537f4ce472691d53ad9467eaa5a0b0a8。使用真实 DSH Web Scaffold，外部本地插件包通过 Loader 加载，仅用确定性 LlmAdapter 替代远程模型。DSH 上游源码不在本仓库 fork，CI checkout 固定快照。

- [DSH Fence 注册](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/client/ui-chat/src/client/fence/register.ts)
- [真实客户端插件测试](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/apps/web/tests/client-plugin-live.e2e.ts)
- [流式围栏测试参考](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/apps/web/tests/streaming-fence-highlight.e2e.ts)

验收：真实宿主构建与加载、混排、普通代码不受影响、插件卸载恢复源码、无浏览器异常；保留截图和 CI。若上游安装/构建或测试失败，报告阻塞并保留 PR；不以 mock host 替代。M3–M7 依赖此门禁。

## 实测证据（2026-12-11）

- [PR CI 48713212829](https://github.com/IceRiverr/dsh-openui/actions/runs/48713212829)：通过，含 M0 Parser、M1 Chromium 回归。
- [宿主 CI 48713212906](https://github.com/IceRiverr/dsh-openui/actions/runs/48713212906)：真实依赖安装、构建、Chromium、外部插件加载与宿主测试均通过；1/1，测试耗时 4812 ms。验证真实 DSH 中 settled openui 围栏、前后 Markdown、普通代码围栏、卸载后恢复源码及无 pageerror。
- 同一运行的 artifacts 包含 dsh-local-plugin（101186 字节 ZIP）和 host-evidence（61306 字节 ZIP，含 m2-dsh.png）。
- 未验证真实模型推理、流式 UI、交互动作或其他 DSH 版本。M3 开始在同一真实宿主链路验证流式行为。
