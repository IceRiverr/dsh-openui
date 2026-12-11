# AGENTS.md

## 项目目标

dsh-openui 是独立的 DeepSeek Harness Generative UI 插件，采用 OpenUI 作为语言与渲染基础设施。先阅读 README.md、docs/design/architecture.md 和 docs/research/README.md，确认当前阶段。

## 工作原则

1. 研究先于设计，设计先于实现。架构、协议、依赖、宿主接口等长期决策应基于官方文档、源码与可复现实验。
2. OpenUI Native：优先使用上游公开 API 和软件包，不重复实现 Parser、Runtime 或整套组件库。确需偏离时记录原因与代价。
3. Thin Adapter：宿主专有接口限制在 DSH 适配层；优先使用正式 Slot/API，不默认采用 DOM 劫持。
4. Streaming First：验证实际流式生命周期、前向引用、状态保持、最终一致性与错误降级。
5. Local First：普通计算、筛选和状态更新在客户端完成；用户明确触发的 Agent 动作通过受控桥接执行。
6. Treat model output as untrusted：限制资源、表达式及动作权限；模型生成的代码不得直接访问宿主、凭据、文件系统或工具。
7. Scope discipline：每次只推进明确目标。研究与实现分开，静态研究完成后仅在明确授权时开始最小验证；最小闭环验证之前不扩展至编辑器、模板市场、版本管理等功能。

## 文档约定

- docs/research/：研究证据、机制、取舍和实验结果，使用 rNNN-topic.md 命名。记录日期、上游版本或 commit、源码链接与已知局限。
- docs/design/：设计决策、接口边界与验证计划。标明 Proposed、Accepted 或 Superseded。
- README.md：项目定位、阶段、可用性与文档入口。

区分已观察事实、上游自述、工程推断和待验证假设。不得声称运行了未执行的测试。不重复维护同一事实，使用相对链接指向原始记录。引用或复制第三方代码时保留版权和许可声明。

## 开发与提交

修改前检查仓库现状，不覆盖他人改动。每次实验记录输入、环境、步骤、预期、结果及失败案例。实现阶段运行适当的类型检查、单元测试与真实宿主验证，并报告未执行项。采用小而可审查的提交。不提交凭据、私有数据、缓存或无关文件；不擅自发布 npm 包、改变许可证或重写 Git 历史。

## 分支与自主合并

遵守 [开发工作流](docs/development/development-workflow.md)。每个增量从最新已验证的 main 建立短生命周期分支；通过当前 PR 的全部适用验收后默认 Squash and Merge，核验主干再开展下一增量。项目所有者已授权对任务范围内的普通功能、修复、测试、CI 和文档改进自主合并。未通过验证、核心架构或产品方向变化、破坏性协议修改及正式发布不在此自主授权范围内。
