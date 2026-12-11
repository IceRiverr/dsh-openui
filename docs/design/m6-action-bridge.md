# M6 — Agent Action Bridge

状态：Validated（2026-12-11，Phase 1 固定版本概念验证；以下描述历史 M6 实现，现行 Native Alignment 参见专题）。复用 OpenUI 原生 @ToAssistant 及 DSH SessionFace 的 beginSubmission/prompt。明确 marker {dshOpenUI: true, selection: $value} 区分默认 Button 动作。仅生成候选消息；宿主确认面板展示完整文本与 JSON，用户真实点击 Send follow-up 才提交。使用 session-scoped fence inject，绑定原 Session generation，读取 composer 和 session snapshot；拒绝忙碌、草稿、附件、引用、队列、不可继续或消失的会话；同会话并发锁，不经 slash 命令，不修改草稿，不开放任意工具。普通 @Set/@Reset 不变，外部动作不执行。第一版只传显式 selection，不隐式收集 formState 或自动同步对话。

## 验收

单元测试验证白名单、长度、草稿和忙碌 guard；固定 DSH Adapter 测试真实浏览器中的 proposal、修改值、草稿保护、同一 session 的第二次请求以及截图。另需真实在线 M6 生成与回传、多会话切换、重复点击与历史重放验证；不将当前测试代码当作已通过。M5 live 结果单独归档。

## 上游证据

- OpenUI pinned 1d57534909714a1006ad5614444a6bfb3532dc1d: packages/lang-core/src/runtime/renderer/actions.ts、parser/builtins.ts。
- DSH pinned da0d9842537f4ce472691d53ad9467eaa5a0b0a8: packages/api/session-controller/src/client/contract/session.ts、snapshot.ts；packages/client/ui-conversation/src/client/contract/input.ts；packages/client/ui-chat/src/client/contract/slots.ts。

## 已验证基线与补充门禁

初版 `0334e9f` 的[标准 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48729610609)及[真实宿主 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48729610596)通过。补充提交加入原生在线 DeepSeek 六组（数值/对象各三次，确认、取消、双击、第二轮文本）和固定宿主 Session 切换/重载专项用例；最新 head 必须重新通过标准、宿主和 live 三套验收。此前的成功不能代替新测试。原后续候选：[C1 Core Layout](c1-core-layout.md)，现已被 Native Alignment 替代。

## 最终验收记录

PR [#10](https://github.com/IceRiverr/dsh-openui/pull/10) head `dc415d6a0fab60b69cb25a18e933995168e0980b` 的[标准 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48734105851)、[DSH 宿主 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48734105876)、[在线双向交互](https://github.com/IceRiverr/dsh-openui/actions/runs/48734098114) 均成功。在线六组（音量/清单各三次）6/6，测试阶段 66.91s；固定宿主含 Session 切换、历史重载与草稿保护。普通合并 `7097eea9fd3934478c0c33b9e9e408a5fdab10d1` 的 tree 与验收 head 相同，[main 标准 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48735055475) 与 [main 宿主 CI](https://github.com/IceRiverr/dsh-openui/actions/runs/48735055426) 均成功。在线测试为固定任务与固定模型，不代表任意程序或所有宿主版本已验证。

临时分支 `dev/m4-interactivity`、`dev/m4-closeout`、`dev/m5-generation`、`dev/m6-action-bridge` 与 `docs/r008-component-catalog` 于 2026-12-11 再次核验相对 main `e01fea4101faa7ebb5994026896c1787a2e1813b` ahead=0，无开放 PR 依赖。当前 GitHub 连接器没有删除分支引用操作，保留待清理；不改变全局自动删除设置。独立重构分支不属于自动清理对象；`dev/openui-acceptance-20261211` 仍有 2 个主干不可达提交，不删除。
