# R004 — DSH Host / Client 插件架构

日期：2026-12-11  
状态：静态研究完成；运行时实验未执行。  
方法：阅读 DSH 的 Cordis 教程、Slot、系统提示词、Skill、围栏设计记录、真实注册源码及兼容升级说明。下列链接固定至此次调查的上游 commit；文中建议不等于已实现能力。

## 1. 插件而非修改宿主

Cordis 的模块以 apply(ctx) 注册能力，依赖通过服务注入而不是配置文件顺序建立。Host 插件注册 Prompt/Skill 和必要的服务；Client 插件由 Web 模块加载器加载，注册 UI slot。两者可共用同一 npm bundle，但入口与依赖必须区分。

参考 dsh-intelligent-ui 的 cordis.patch.yml 以 bundle patch 插入 Host row；包根 exports 指向 Host，./client 指向 browser bundle，通过 dsh.client 声明加载。其 build.mjs 将 React 等平台依赖 externalize，以使用宿主提供的模块。

## 2. 正式 fence slot

DSH 2026-11-05 已实现的架构记录给出以下契约：
- conversation.chat.markdown.fence 是 session-scoped、按语言分派的 keyed HOC slot。
- MarkdownDelegateFenceInfo 提供 lang、code、streaming、可选 meta；streaming 表示文档是否仍在生成，不等价于当前 fence 尚未闭合。
- lang 与 meta 在首次有正文时已经定稿；每个流式 chunk 以新的 owner props 更新同一层实例。
- children 是原始代码块/内层贡献；不渲染 children 即替换它。层崩溃时该挂载回退到 children。
- 使用 ctx.slots.inject 在 slot 声明的有效生命周期内注册；owner 卸载会清理贡献。

最小注册结构（仅示意，未编译）：

```tsx
ctx.slots.inject("conversation.chat.markdown.fence", () =>
  ctx.slots.register({
    name: "conversation.chat.markdown.fence",
    key: "openui",
    id: "@iceriverr/dsh-openui/fence",
  }, OpenUIFence)
);
```

源码 register.ts 中 math/diff/patch 正是用该接口。fence-slot.client.spec.tsx 测试了 settled math、streaming math fallback、diff 以及未知语言 fallback。它们是宿主测试证据，不是本项目测试结果。

## 3. Prompt 与 Skill

系统提示词 registry 的 section 按 order 排序、同名按 scope 选择，生命周期随 Cordis 注册。AssembleContext 可携带 session、scope、agent 等上下文；systemUpdates 与已提交内容比较。因此不能把提示词处理假定为每次简单拼接完整字符串。

Skill 注册表支持多 provider、scope 覆盖、失效和按需加载。建议用一个精简 system prompt 声明 openui 能力与选择条件，用由实际组件 spec 生成的 Skill/提示词描述完整语法；但是否按需加载会损害首次生成质量需 benchmark。只在客户端可用、用户允许的会话公布相应能力，具体探测方式待验证。无插件时保留普通 Markdown。

## 4. 动作桥接

参考插件 follow-up.ts 使用 setDraft(message) 和 submit()；client/index.tsx 注册 fence slot 并连接对应会话。该路径是有用的实现参考，但不能认为所有 DSH 版本提供相同输入 API。需要确认 scope 绑定、生成中是否允许发送、已有用户草稿处理、会话切换、卸载后的旧回调以及重放。第一版只允许明确点击的 continue_conversation；不可把模型输出的函数名转换成任意宿主工具权限。

## 5. 版本风险

DSH 0.2.3-alpha.2 升级说明指出 ui-slots、ui-primitives、ui-dockkit 迁移为 immediately 动态插件，推荐从 <package>/client 导入；包根在 Node 是空 Host 入口，浏览器兼容别名仍有承诺。不能直接照搬旧插件包根 import 或构建清单。正式原型应固定已安装宿主版本并核查其 exports、Cordis patch 和模块加载协议。

## 6. 结论

原生 Slot 的静态接口证据充分，因此不以 DOM MutationObserver 为首选。还需真实 Web 宿主验证加载、流式、卸载、主题、Prompt 作用域与 action bridge；Desktop/TUI 不作为第一轮兼容承诺。

## 证据
- [docs/cordis-tutorial/01-first-plugin.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/docs/cordis-tutorial/01-first-plugin.zh.md)
- [docs/subsystems/slots.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/docs/subsystems/slots.zh.md)
- [.agents/notes/implemented/architecture/2026-11-05-markdown-fence-hoc-slot.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/.agents/notes/implemented/architecture/2026-11-05-markdown-fence-hoc-slot.zh.md)
- [packages/client/ui-chat/src/client/fence/register.ts](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/client/ui-chat/src/client/fence/register.ts)
- [packages/client/ui-chat/src/client/fence/FenceLayers.tsx](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/client/ui-chat/src/client/fence/FenceLayers.tsx)
- [packages/client/ui-chat/tests/fence-slot.client.spec.tsx](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/client/ui-chat/tests/fence-slot.client.spec.tsx)
- [docs/subsystems/system-prompt.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/docs/subsystems/system-prompt.zh.md)
- [docs/subsystems/skills.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/docs/subsystems/skills.zh.md)
- [docs/upgrade-guide/v0.2.3-alpha.2/client-packages-dynamic-plugins/guide.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/docs/upgrade-guide/v0.2.3-alpha.2/client-packages-dynamic-plugins/guide.zh.md)
- [cordis.patch.yml](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/cordis.patch.yml)
- [scripts/build.mjs](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/scripts/build.mjs)
- [src/client/follow-up.ts](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/client/follow-up.ts)
