# Host compatibility: DSH 0.2.2-rc.5 and 0.2.3-alpha.4

状态：Implemented；本地类型、单元、构建与浏览器检查通过；真实 0.2.2 宿主验收尚未执行。

目标是让同一份 `dist/plugin` 同时适用于 DSH 0.2.2-rc.5 和 0.2.3-alpha.4，而不是维护两套客户端包。已观察到的 0.2.2 差异只有两处，均已做运行时回退。

## Client CSS delivery

0.2.3 的 client module registration 支持 deferred `meta()`，`build-plugin.mjs` 曾把 OpenUI CSS 放进 `meta().stylesheets`。0.2.2 的 registration 只有 `{ id, factory }`，没有 `meta`/`stylesheets` 通道；因此 0.2.2 上组件会渲染但没有样式。

现在构建脚本把 CSS 作为 `__DSH_OPENUI_CSS__` 常量放进 client factory；`apply()` 通过 `installStyles` 创建插件拥有的 `<style data-dsh-openui-style>`，并由 `ctx.effect` 负责卸载清理。0.2.3 同样走这条路径，不再使用 `meta`，所以不需要按宿主版本分叉。

- CSS 仍是本地打包产物（字体为 data URL），不引入外部样式表或网络请求。
- 重复加载时先移除旧插件样式，再由新实例安装，避免 HMR/重载留下重复 CSS。
- 构建产物验证脚本检查 CSS 标记、样式安装代码和“无 meta 依赖”。

## Follow-up capability probe

0.2.3 的 `SessionInput` 提供 `canInsertReferences()`；0.2.2 没有。原先 `submitFollowUp` 无条件调用它，会在 0.2.2 上抛错。

现在 `canEditComposer` 只在方法存在时调用；不存在时返回 `true`，继续由 `canSubmitFollowUp` 检查 composer phase、草稿、附件、引用、队列和 Session 生命周期。0.2.2 上的残余差异是 composer block 和部分 subagent 限制没有专用探针，因此回退不如 0.2.3 严格。

## Verified API surface on 0.2.2

以下接口与 0.2.3 目标一致，已在安装的 0.2.2-rc.5 源码中核对：

- `conversation.chat.markdown.fence` 为 session-scope HOC，组件收到 `code`、`streaming`、`children`。
- `ctx.slots.register` 的 `inject(sessionId)` 在 session-scope 注册中可用；0.2.2 的多个官方客户端包使用同一形式。
- `ctx.sessions.binding(sessionId)` 返回带 `ctx` 和 `session` 的 binding；`session.getSnapshot()` 含 `running`、`removed`、`openState`、`pendingSubmissions`、`awaitingFirstTurn`。
- `conversation.input.for(binding.ctx)` 返回带 `state`（`phase`、`draft`、`attachmentIds`、`occurrences`、`queue`）的 input；`beginSubmission` 与 `prompt(content, mode, signal, requestId)` 签名一致。
- `ctx.theme.getTheme().active.colorScheme` 与 `theme/change` 事件存在。

## Local verification

`npm run typecheck`, 32 unit tests, `npm run build:plugin`, `npm run verify:plugin` and the seven Chromium tests pass. A one-off Chromium harness loaded the actual `dist/plugin/client.js` through a 0.2.2-shaped `{ id, factory }` registration (no `meta`, no `canInsertReferences`), materialized it with real React, injected and cleaned up 1,458,816 characters of CSS, and completed a follow-up through `beginSubmission`/`prompt`. That harness is verification evidence, not a committed test.

## Residual work

- 尚未在真实 0.2.2-rc.5 Desktop 上跑宿主 e2e；当前证据是源码 API 核对、单元/构建/浏览器测试。真实宿主需要验证 CSS 确实出现、follow-up 能询问并提交、流式/回退不变。
- 版本门槛尚未加入 manifest：当前 `engines.dsh` 缺失，安装到低于 0.2.2 的宿主不会被阻止；待真实宿主确认后再补。
- 0.2.2 的 composer block/subagent 严格性弱于 0.2.3，已记录为回退残余风险。
