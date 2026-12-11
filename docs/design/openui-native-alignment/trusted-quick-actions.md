# Trusted quick actions

状态：Implemented；目录中的 7 个演示 prompt 可一键发送，其余模型动作仍确认。

目标：在保持“模型输出不可信”的前提下，提供 ChatGPT 风格的宿主快捷入口：用户点击一次，直接以用户身份发送一条**宿主预先写好的 prompt**，模型随即开始回复。

## 信任边界

- 宿主目录在 [quick-actions.ts](../../../src/library/quick-actions.ts)；每个条目包含 `id`、`label`、`description` 和固定 `prompt`。
- 模型只能通过原生 `@ToAssistant` **引用**目录中的 prompt；不会获得“自动发送”开关。
- 只有同时满足以下条件的 `continue_conversation` 才一键发送：
  - `humanFriendlyMessage` 与目录 prompt 精确相等（trim 后）；
  - 没有 `context`；
  - 没有 `formName`（因此不在 Form 内提交）；
  - 触发者是真实用户手势（React capture 的 `isTrusted`），不是脚本点击。
- 任何一项不满足，仍走原来的确认区：显示预览、`Confirm and send` 才提交。
- 可信动作发送的是**原始 prompt**，不添加 `OpenUI follow-up (user confirmed):` 前缀；未确认动作保持前缀，便于模型区分来源。
- 目录中不存在的文本永远不会被信任；模型无法通过拼接、加 context 或放入 Form 绕过。

## 行为

1. 提示词告诉模型可用的宿主 quick actions，并给出精确 prompt。
2. 模型渲染 `Button("体验", @ToAssistant("<host prompt>"))`。
3. 用户点击；`proposeFollowUp` 判定 `trusted`，`ActiveFence` 直接调用 `submitFollowUp`。
4. 消息进入会话；不出现确认区，模型开始下一轮。
5. 模型伪造、改写、附加 context 或放入 Form 时，确认区仍会出现。

## 目录维护

当前目录包含截图中可见的 7 个 demo（Agent Loop、Transformer、贝叶斯、训练、相机、骨骼、决策）；其余 5 个继续添加到 `quick-actions.ts` 即可。

修改目录后：

- `npm run build:plugin`；
- client 侧自动 HMR；
- host prompt 变化需要在 Plugins 里关闭再打开 `dsh-openui`（或重启），让新目录进入系统提示词。

目录是源码，不是运行时配置；变更新增“可信 prompt”属于权限边界变更，应像代码一样审查。

## Local verification

`npm test` covers the trust boundary and prompt advertisement (31 tests). A real React + Chromium harness rendered `OpenUIFence` and verified:

- a trusted real click sent the exact catalog prompt and showed no confirmation;
- a scripted `.click()` on the same button fell back to the confirmation and sent nothing;
- an untrusted `@ToAssistant` still required `Confirm and send`, then sent the prefixed message with JSON.

A real DSH host one-click e2e has not been run locally yet.

## 残余风险

- 按钮的 label、位置和生成与否仍由模型决定；只有 prompt 内容由宿主固定。模型可以把可信 prompt 放在一个语气不同的按钮上，但发送内容仍是宿主 prompt。
- 目录中的 prompt 本身是宿主内容，仍需避免写入会诱导危险工具调用的文本。
- 当前目录只有 7 个条目；补全 12 个后需要重新验证 prompt 长度和模型选择行为。
- 真实 DSH 宿主的一键发送 e2e 尚未在本机执行；单元测试覆盖信任判定，client 构建通过。
