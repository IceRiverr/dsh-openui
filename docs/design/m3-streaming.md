# M3 — DSH 端到端流式渲染

状态：Validated（固定版本 DSH 的端到端流式验收通过）。目标：固定版本真实 DSH 中，未闭合的 openui 围栏在可解析时开始渲染；前向引用逐渐解析；后续 chunk 不重建已有节点；整个消息 settle 前不允许交互；最终 UI 与完整程序一致。

## 实现
- 复用 M2 fence slot 与公共 OpenUI Renderer，不自行分割 token，不使用内容哈希作为 React key。
- 传递累计源码和宿主 document-level streaming；无 root 时轻量占位，settled 无 root 时保留宿主源码 fallback。
- streaming 期间 inert；禁止工具和 host action。M4 再增加本地控件，不把 M3 的节点 identity 验收冒充交互状态验收。
- Playground 手动 replay 两个累计帧；DSH E2E 使用 gated adapter 在实际消息流中暂停，先断言标题、再追加正文和关闭围栏、最后结束 turn。

## 验收
- M0/M1/M2 原有回归通过。
- 独立浏览器和真实 DSH 中首节点可见于未结束流；保留 DOM identity；整个消息结束前保持 streaming，结束后移除 inert。
- 真实宿主截图：m3-streaming.png / m3-settled.png。失败时保留日志，不降低验收条件。

## 实测证据（2026-12-11）

- [独立 PR CI 48717484188](https://github.com/IceRiverr/dsh-openui/actions/runs/48717484188)：4/4 Parser 单元测试、2/2 Chromium 浏览器测试通过。新增流式回放测试耗时 760 ms。
- [真实宿主 CI 48717484073](https://github.com/IceRiverr/dsh-openui/actions/runs/48717484073)：DSH 0.2.3-alpha.4 固定源码构建通过，2/2 宿主测试通过；原 M2 用例 4723 ms，新增流式用例 3069 ms。实测未闭合围栏首节点可见，追加引用与闭合围栏后节点仍保留、整条消息 settle 后解除 inert，最终显示预期标题与正文。
- host-evidence artifact 16487729199 包含 m2-dsh.png、m3-streaming.png、m3-settled.png；不代表真实模型生成质量。M4 验证响应式本地交互；停止生成、恶意输入及更广生命周期回归仍待 M7。
- 修复 Playground fixture 双重换行转义（d9de970）；不改变原生 OpenUI 语法。
