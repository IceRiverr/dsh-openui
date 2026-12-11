# Architecture

DSH Agent / Session → Host system prompt → official OpenUI program in openui fence → DSH native fence slot → official Renderer and Library → local state or native Action → host-owned confirmation and scoped Session.prompt.

dsh-openui 只维护宿主集成、能力策略、Prompt 的必要适配、主题连接、资源限制、生命周期和证据。OpenUI 维护语言、Parser、Renderer、组件、Schema、函数、状态及动作求值。组件注册与 Prompt 同源；无第二条模型链，无 DOM 劫持，无历史兼容库。优先从公开 library 派生；确需重组时保留原始组件对象而不是复制组件定义。保留当前 M6 用户确认和 Session 防串边界，逐步消除额外的私有约定，而不扩大宿主权限。
