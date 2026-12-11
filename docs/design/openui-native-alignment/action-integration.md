# Action integration

继续使用原生 @Set/@Reset 与 ToAssistant。M6 已证实 SessionFace.beginSubmission/prompt 与确认机制。调查能否使用原生 context/formState 而移除 dshOpenUI 私有标记，确保隐式按钮动作也不能自动发送；用户确认文本及字段必须完整可见。不隐式上传全局状态，不覆盖草稿，禁止跨会话、忙碌/重复提交，拒绝非白名单外部动作。Form 的字段校验、action payload、隐私及大小预算须按上游实际语义验证。自动发送、任意工具执行、外部链接动作不默认启用。
