# dsh-openui — 初步架构

日期：2026-12-11  
状态：Proposed。方案 C 已选定，具体模块、范围、版本及 API 为草案。

## 1. 目标和非目标

北极星：在 DSH 原生对话中自然、实时、可靠地生成交互式 UI，最大限度复用 OpenUI。

第一版的目标是 Markdown 与 UI 混排、流式渲染、组件组合、客户端响应式交互、明确用户动作回传及基本组件扩展。独立 Artifact、可视化编辑器、版本管理、模板市场、独立聊天应用和自定义语言均非当前目标。领域组件不是基础验证的前置条件。

## 2. 逻辑架构

```mermaid
flowchart TD
    A["DSH Agent / Model / Session"] --> B["Host Adapter: Prompt / Skill"]
    A --> C["Client Adapter: Fence Slot"]
    C --> D["OpenUI Renderer / Runtime"]
    D --> E["Component Library"]
    E --> F["User Interaction"]
    F --> D
    D --> G["Action Bridge"]
    G --> A
```

| 模块 | 职责 | 来源 |
| --- | --- | --- |
| Host Adapter | 按会话提供能力说明、注册必要宿主服务 | 自行实现，参考现有插件 |
| Client Adapter | 识别 openui 围栏，传递源码与 streaming 状态，处理生命周期与降级 | 自行实现 |
| OpenUI Engine | Parser、求值、状态与 React 渲染 | 优先官方包 |
| Component Library | 组件定义、主题、受控函数与动作 | 优先复用，按需扩展 |
| Action Bridge | 验证用户触发动作、会话隔离、去重与宿主调用 | 自行实现 |
| Diagnostics | 非法输出、资源限制、错误边界与可观测性 | 复用上游能力，补充适配层 |

这些是逻辑边界，并不强制拆分为独立 npm 包或预定源码目录。

## 3. 数据流

DSH 将能力说明传给现有模型；模型在正常 Markdown 中输出 openui 围栏。宿主插槽提供源码及生成状态；OpenUI Renderer 负责解释程序并显示组件。用户的勾选、计算、筛选等普通动作留在客户端。只有白名单 Agent 动作在明确用户交互时经 Action Bridge 回到对应会话。

建议使用原生 openui 围栏，不修改 OpenUI Lang；无插件时回退为普通源码块。不要引入第二条模型推理链。

## 4. 设计原则与边界

- Upstream First：依赖官方包，除非实验证明不适用，不 vendoring 整套框架。
- Schema as Source of Truth：优先评估由组件定义生成模型提示词；额外的回答策略与安全约束独立维护。
- Native Integration：优先 DSH 官方 Slot/API；不为未确认的旧版兼容引入 DOM 劫持。
- Streaming First：组件身份不随 token 更新无谓重建；缺失前向引用显示合理占位；结束时结果与完整程序一致。
- Local First：UI 状态与宿主会话状态区分；持久化策略需单独验证。
- Fail safely：错误边界、源码回退、资源上限；不可信程序不能直接获得文件或宿主能力。自由 HTML/JS 默认不进入最小验证范围。
- 明确主题、动作、媒体、网络资源的能力边界。外部链接和资源加载不等于任意工具访问。

## 5. 待定技术问题

依赖版本、Node 版本、构建工具、宿主兼容范围、React 单例策略、OpenUI 库裁剪、提示词预算、持久化方案、动作 schema、注册名称冲突处理、发布名与发布方式均须在研究后确认。

首选考察 conversation.chat.markdown.fence，但其流式语义须通过当前宿主实测，不把参考插件的行为视为宿主保证。

## 6. 验收入口

先进入 [最小技术验证计划](mvp-validation.md) 的依赖检查与最小原型，验证通过后再确定正式工程结构与 API。有关选型证据见 [R000](../research/r000-technology-selection.md)。

## 7. 研究后的修订（2026-12-11）

[R007 综合决策](../research/r007-architecture-decision.md) 汇总了 R000–R006。DSH 源码已明确同一 fence layer 的 chunk 更新契约；OpenUI Renderer 可接受累计全文。建议不重复实现 parser；不以内容 hash 作 React key。streaming 是文档级标志，宿主动作需额外 guard。首轮无 toolProvider、无自由 HTML/JS 或自动外联；安装遥测建议显式关闭。依赖版本与发布包实际兼容性尚未确认。状态仍为 Proposed（用户选择的方案 C 除外）。
