# M3 — DSH 端到端流式渲染

状态：实现待验收。目标：固定版本真实 DSH 中，未闭合的 openui 围栏在可解析时开始渲染；前向引用逐渐解析；后续 chunk 不重建已有节点；整个消息 settle 前不允许交互；最终 UI 与完整程序一致。

## 实现
- 复用 M2 fence slot 与公共 OpenUI Renderer，不自行分割 token，不使用内容哈希作为 React key。
- 传递累计源码和宿主 document-level streaming；无 root 时轻量占位，settled 无 root 时保留宿主源码 fallback。
- streaming 期间 inert；禁止工具和 host action。M4 再增加本地控件，不把 M3 的节点 identity 验收冒充交互状态验收。
- Playground 手动 replay 两个累计帧；DSH E2E 使用 gated adapter 在实际消息流中暂停，先断言标题、再追加正文和关闭围栏、最后结束 turn。

## 验收
- M0/M1/M2 原有回归通过。
- 独立浏览器和真实 DSH 中首节点可见于未结束流；保留 DOM identity；整个消息结束前保持 streaming，结束后移除 inert。
- 真实宿主截图：m3-streaming.png / m3-settled.png。失败时保留日志，不降低验收条件。
