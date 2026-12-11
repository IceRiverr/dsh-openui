# M5 — 真实模型生成 UI

状态：Validated（2026-12-11，M5 PR #9）。

## 最小实现

从 M4 的 minimalLibrary.toSpec() 读取实际组件签名；构建阶段生成受限提示词，通过 DSH 原生 systemPrompt.section 注册。Host 仅携带文本，不加载 React。避免直接使用官方完整 prompt，因为默认 fence 名为 openui-lang，且会宣传尚未开放的外部动作。当前仅在用户明确要求交互 UI 时生成完整 openui 围栏，其余使用 Markdown。初版插件安装后全局注册，尚未验证客户端可用性门禁；保留文本解释用于降级。

## 验收

- 单元测试：真实组件签名出现在 prompt 中；内置例子可被正式 Parser 解析。
- 真实 DSH host 测试：固定 adapter 捕获实际 messages，确认系统段已送达，保持原 M2–M4 测试。
- 在线模型验收：使用 DSH 正常对话路径和已配置的真实模型，不引入第二次推理。固定记录版本、输入、原始输出及渲染证据，验证中文计数器、滑块、清单、普通文字问答，以及 Markdown 混排。每类至少三次，记录可解析率、交互正确率及失败样本。无凭据时报告阻塞，不以固定 adapter 代替真实推理。
- M6 的 Agent Action Bridge 不在本阶段。

## 验收证据

M5 head `430e7d8`：[标准 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48727758762)、[宿主 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48727758791)、[真实模型实验](https://github.com/IceRiverr/dsh-openui/actions/runs/48727749773) 均成功。Live 15/15，测试阶段 91.36s，模型 deepseek-v4-flash；Artifact m5-live-screenshots 保存真实输出及截图。受限六组件、固定任务与明确标签，不代表一般开放域成功率。合并提交 `325a449`。
