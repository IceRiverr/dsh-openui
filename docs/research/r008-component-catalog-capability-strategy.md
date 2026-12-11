# R008 — Component Catalog & Capability Strategy / 组件目录与能力策略

日期：2026-12-11  
状态：静态研究完成；2026-12-11 后续决策已调整。24 个固定默认目录、Legacy 兼容及 C1–C6 分拆合并属于历史候选，不再作为正式开发目标。官方能力对齐与独立分支方案参见 [Native Alignment](../design/openui-native-alignment/README.md)。组件调查、风险和 Benchmark 仍可引用；未执行扩展组件实验。  
基线：dsh-openui main `325a4494fdb240083c093bbf7d355a10ddba9370`；M6 开发分支 `0334e9f3c15feed547c021626ac47520a54fd7f6`。  
承接：[R003 组件库、扩展机制、Prompt](r003-component-library.md)、[R005 现有插件源码分析](r005-existing-plugins.md)、[R006 流式与交互](r006-streaming-interactivity.md)、[R007 架构决策](r007-architecture-decision.md)。

## 1. 研究问题与结论

当前六组件库足够验证语言、渲染、宿主接入、流式、局部状态和真实模型生成链路，但不是成熟的通用生成式 UI 组件库。下一阶段需要回答：
- 运行时实际支持哪些组件与函数？
- 哪些应该默认出现在模型提示词中？
- 哪些应作为任务相关扩展，哪些需要独立安全设计？
- 怎样用真实任务衡量覆盖率、生成可靠性、提示词成本与视觉质量，而非以组件数量作为目标？

建议先选用官方 Intelligent UI Library 的静态精选子集，形成 24 个默认组件的候选目录，再通过实验确定正式集合。保留 OpenUI Native、Thin Adapter、Streaming First、Local First；优先复用公开定义而非重写控件、Parser 或 Runtime。不以动态加载、专用业务卡片或 Artifact 编辑器作为本阶段前置条件。

## 2. 已观察事实与技术基线

| 组件 | 来源 | 当前职责 |
| --- | --- | --- |
| Stack | 本项目 | 根节点和纵向布局 |
| Title | 本项目 | 单参数标题 |
| Text | 本项目 | 单参数正文 |
| Button | 官方 | 本地 Set/Reset；M6 分支正在验证 ToAssistant |
| Slider | 官方 | 数值绑定 |
| Checkbox | 官方 | 布尔绑定 |

源码：[M6 固定版本 minimal.tsx](https://github.com/IceRiverr/dsh-openui/blob/0334e9f3c15feed547c021626ac47520a54fd7f6/src/library/minimal.tsx)。当前依赖 OpenUI lang-core/react-lang 1.3.0、intelligent-ui-library 0.0.6（以锁文件为准）。M5 的 [真实 DeepSeek 实验](https://github.com/IceRiverr/dsh-openui/actions/runs/48727749773) 对五类限定任务各三次，15/15 通过；不能外推到 24 或 52 个组件的任务覆盖率。M6 的验收结果另行记录，不由本研究替代。

六组件的不足：没有横向/网格/卡片布局，不能生成交互数据表格或图表，缺乏文本与数值输入、下拉和单选，不能构建复杂图示或展示媒体。原生 Markdown 仍可表达静态表格、正文、列表等，不应将所有普通回答迁移至 OpenUI。

## 3. 上游与参考实现

### 3.1 OpenUI Intelligent UI：直接复用优先

固定上游 `1d57534909714a1006ad5614444a6bfb3532dc1d` 中的 [library.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/library.ts) 与 [defineComponents.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/defineComponents.ts) 定义以下分组。按组内公开名称计数，SVG 图元各自计入：

| 组 | 数量 | 组件 |
| --- | ---: | --- |
| Layout | 9 | Col, Row, Box, Grid, Card, Carousel, Popover, Divider, Spacer |
| Text | 12 | Title, Text, Caption, Label, Badge, Link, List, ListItem, Markdown, Quote, Code, Math |
| Inputs | 13 | Button, IconButton, Pressable, Input, TextArea, Select, SegmentedControl, Slider, Checkbox, RadioGroup, DatePicker, Timer, Form |
| Media and data | 5 | Image, Icon, Table, Chart, YouTube |
| Play | 2 | Flashcard, Celebration |
| Drawing | 11 | Svg, G, Circle, Ellipse, Rect, Line, Path, Polyline, Polygon, SvgText, HtmlView |
| 合计 | 52 | |

公开 [index.ts](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/index.ts) 导出 intelligentComponents、library、componentGroups、ThemeProvider、promptOptions。上游允许选择组件子集；根组件为 Col。是否所有导出与固定 npm 发布包一致，需要执行实际安装/导出检查，不能仅凭源码断言。

关键机制：
- defineComponent 的 Zod schema 决定位置参数；createLibrary 组装 root、components、functions、actions、componentGroups；toSpec()/toJSONSchema() 提供可生成的契约。
- 通用布局允许组合指标卡、看板、问卷、比较卡，而非每个任务都需要专用组件。
- Chart 的 type 参数支持 bar/line/area/pie/donut/scatter，可结合绑定切换图表。
- Form 提供验证上下文、表单名和字段状态；不能直接等同于当前 M6 显式 selection 回传。
- 官方 Image 以 URL 加载资源；HtmlView 允许沙盒中 HTML/JS 且上游描述允许脚本 CDN；均须单独核验安全策略。

### 3.2 参考项目比较

| 项目 | 设计方式 | 可借鉴 | 不直接移植 |
| --- | --- | --- | --- |
| OpenUI Intelligent UI | 通用组件、函数、动作，可组合/扩展 | 公开组件库、签名、主题、布局 | 未审查的组件与全部默认提示词 |
| Google A2UI | 声明式组件 Catalog，可扩展、协商 | 区分客户端可渲染能力与模型可见目录 | 另建协议或 Renderer |
| CopilotKit | 标准/自定义组件与多种 Agent UI 集成路径 | 通用组件与业务组件的边界 | 完整应用级运行时 |
| dsh-genui | 自有 JSON Runtime，较丰富的领域可视化 | 日程、甘特、流程图、对比及错误恢复用例 | JSON Parser、DOM 接管策略 |
| dsh-intelligent-ui | OpenUI 加自有组件、媒体、文章、Artifact | SearchImage/Map/Section/Toc 的扩展思路 | 自研完整组件库或编辑器 |

证据：[A2UI 官方文档](https://a2ui.org/)、[CopilotKit 文档](https://docs.copilotkit.ai/)、[dsh-genui 固定源码](https://github.com/omdsh-dev/dsh-genui/tree/e494552e2f2aae12d6eb9e202a00dc6213b95f5d/src/client/blocks)、[dsh-intelligent-ui 固定 Library](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/lib/library.ts)。此前讨论中提到其他框架的目录数量；本报告不将跨版本、跨计数口径的数字作为选择依据。除上游 OpenUI 注册表外，不声称对其他框架执行过完整组件枚举或性能测试。

## 4. 能力集合与分层候选

建议概念上区分：
- Supported：当前客户端可解释且通过安全/兼容验证的组件。
- Default：默认公布给模型的可生成子集。
- Extended：通过明确启用、能力协商或后续任务需要公布的扩展；不等于未审查的组件可以运行。
- Legacy：为历史围栏保留的组件签名，不必继续出现在新生成提示词里。

第一版采用静态 allowlist，避免过早建设动态选择服务。运行时实际能力必须覆盖公布能力；不能以省略 prompt 作为安全措施。未知/禁用组件仍须由运行时拒绝或安全降级。后续动态策略必须解决历史重放、会话能力变化、客户端缺失与提示词更新问题。

### 4.1 L1 Core：24 个默认候选

| 类别 | 组件 | 数量 | 首要用途 |
| --- | --- | ---: | --- |
| Layout | Col, Row, Box, Grid, Card, Divider, Spacer | 7 | 纵横布局、网格、分组、留白 |
| Text | Title, Text, Caption, Label, Badge, List, ListItem | 7 | 信息层次、标签、状态、列表 |
| Data | Table, Chart | 2 | 对比、指标、趋势 |
| Input | Button, Slider, Checkbox, Input, TextArea, Select, RadioGroup, SegmentedControl | 8 | 本地计算、筛选、问卷、显式后续动作 |
| 合计 | | 24 | |

优先直接使用官方组件定义；每个名字、参数次序与实际版本一致。现有 Stack 不计入 24 个模型默认候选，但作为 Legacy 保留；Title/Text 的历史单参数契约必须兼容。默认清单是待验证候选，不是最终产品规范。

### 4.2 L2 Extended：官方剩余候选

| 组 | 组件 | 启用前提 |
| --- | --- | --- |
| 高级布局 | Carousel, Popover | 溢出、焦点、键盘、窄屏与流式验证 |
| 富文本 | Link, Markdown, Quote, Code, Math | 与 DSH Markdown 的职责、外链与富文本清理 |
| 高级输入 | IconButton, Pressable, DatePicker, Timer, Form | 显式交互、时间语义、生命周期、字段验证与提交 |
| 媒体 | Image, Icon, YouTube | 可用资源策略、URL/外联权限、无插件降级 |
| 学习/反馈 | Flashcard, Celebration | 确有任务价值、无障碍、降低装饰性滥用 |
| 绘图 | Svg, G, Circle, Ellipse, Rect, Line, Path, Polyline, Polygon, SvgText | 受限 SVG schema、资源预算、文字与几何正确性 |
| 可执行页面 | HtmlView | 独立安全研究；当前明确禁用 |

共 28 个公开名称（包含暂缓的 HtmlView）。SVG 作为一个能力包评估，不应在只启用父组件时遗漏其子图元定义。Form 虽属扩展候选，任务价值高，宜紧接输入控件推进。图标、富文本等是否进入默认库取决于实验；不因分层而承诺永久排除。

### 4.3 L3 Specialized：领域能力

Map/SearchImage、Gantt/Calendar、3D Viewer、MCP Apps 或其他业务组件。只有在通用组合明显不足、存在可靠数据来源或专用渲染需求时才新增。领域组件不应直接访问任意网络、凭据或文件；采用单独的能力适配、权限和测试。不在当前 R008 授权中实现。

## 5. 任务覆盖而非组件数量

| 任务族 | 主要组合 | 验收要点 |
| --- | --- | --- |
| 信息组织/仪表盘 | Col, Row, Grid, Card, Title, Caption, Box | 分组、数字/状态可读，窄屏降级 |
| 数据对比/可视化 | Table, Chart, SegmentedControl | 数据与单位一致；切换图表不调用 Agent |
| 计算器/模拟器 | Input, Slider, Select, Text, Button | 公式、边界、空值、Reset 正确 |
| 筛选/排序 | Table, Select, SegmentedControl, Functions | 数据集不变，派生列表和统计实时变化 |
| 问卷/决策 | RadioGroup, Checkbox, TextArea, Form（后续） | 值绑定、校验、用户确认、正确回传 |
| 教学/流程示意 | Svg 及图元（后续）、布局 | 标签、箭头、几何关系正确，缩放可读 |

静态文本或普通问答优先原生 Markdown。仅当 UI 有明确的表达或操作价值时使用 OpenUI。不得为展示组件而强制用户操作，也不制造无行为的输入控件。

## 6. Functions、状态与表单

组件是视图；表达式与函数提供计算；绑定连接数据和视图。优先评估官方已有的算术、比较、条件、数组过滤、排序、计数、求和、遍历/派生数据能力（候选 @Filter、@Sort、@Count、@Sum、@Each；实际名称、签名、内置/库函数归属和闭包语义需按锁定版本核查）。M5 当前 prompt 只明确算术/三元表达式和本地绑定，不能把所有官方函数误认为已向模型开放。函数加入前记录输入/输出、类型、空数组、非有限数、复杂度与副作用；禁止任意 JS 与工具调用。

本地计算不得触发模型。表单提交应明确选择要回传的字段，验证规则、预览实际 JSON、遵循 M6 的会话绑定及确认策略。M6 显式 selection 与官方 formState 的适配需单独设计；默认不收集整个状态或跨 UI 自动同步。正则 pattern、超长输入及校验错误也是独立测试面。

## 7. 三种可行策略与选择

| 策略 | 优点 | 代价与风险 |
| --- | --- | --- |
| A 完整官方库 | 复用简单、覆盖宽、减少能力缺失 | Prompt 成本、模型选择复杂度、网络/脚本风险、测试面和包体积 |
| B 精选静态默认库 | 控制范围，便于逐项验收，保持薄适配 | 维护 allowlist、可能需要更多组合、长尾任务覆盖不足 |
| C 动态目录 | 按任务优化模型可见接口和权限 | 选择错误、动态 prompt 缓存、历史兼容、协商复杂度 |

建议 B 作为下一阶段起点；C 仅在实验显示可测收益时引入。A 不适合无审查直接上线。组件越少未必越省 token，例如一个 Chart 可能替代大量 SVG 图元；优化目标为输入+输出成本、语义成功率和任务价值，而非组件数量。客户端打包包含官方完整依赖不等于模型可见或可执行完整目录；树摇、CSS、传递依赖及下载尺寸必须实测。

## 8. 实现前必须核验的契约

### 8.1 历史兼容

Stack 与官方 Col 的 root 语义及 Title/Text 的位置参数不能盲目替换。验证同一 Renderer 同时支持旧 Stack 和新 Col；官方 Col 仅在 root 引入默认主题的行为与当前 ThemeProvider 的关系；必要时保留兼容库/版本路由，但不预先建立复杂迁移系统。历史源码不重写；新增可选参数必须保持位置语义。测试缺省 root、显式 root、未知组件、流式引用、历史消息重放。

### 8.2 安全与资源控制

| 风险面 | 观察/风险 | 建议验收 |
| --- | --- | --- |
| Col/Row/Box/Grid | 通用 children 槽位与自由尺寸可造成深嵌套、溢出 | 节点/深度/尺寸预算，递归 allowlist，窄屏 |
| Table/Markdown/Text | 上游 Table 使用 inline Markdown 解析；间接链接须审查 | 不自动外联，链接策略一致，长文本/特殊字符 |
| Chart | 上游 narrow 将非数字 series 值映射为 0 | 缺失不等于零；数据校验、异常/空值和单位 |
| Image/Link/YouTube | 外部 URL、追踪、危险协议及工作区资源 | URL/来源/权限规则、失败占位，明确用户触发 |
| Form/Input | 字段规则、隐私、隐式回传、潜在正则复杂度 | 明确字段/确认、输入长度、校验与失败提示 |
| SVG | 图元数量、路径复杂度、尺寸与文字 | 静态受限图元，不开放任意 SVG DOM/事件/外链 |
| HtmlView | 沙盒执行 JS 和外部脚本能力 | 独立威胁模型、CSP、网络隔离、消息桥审计；默认禁用 |

依据：官方 [共享 schema](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/schemas.ts)、[Table](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Table/index.tsx)、[Chart](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Chart/index.tsx)、[Form](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Form/index.tsx)、[Image](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Image/index.tsx)、[HtmlView](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/HtmlView/index.tsx)。这些为源码观察与风险推断，不是安全审计结果。

### 8.3 主题、Prompt 和运行时

- 复用局部 ThemeProvider，对照 DSH light/dark token；测试对比度、字号、间距、焦点、键盘、移动宽度与无全局 CSS 污染。
- 从实际定义生成组件签名；为各组追加必要的能力说明与经过 Parser 验证的示例。沿用 M5 构建时生成文本的原则，不把 React 拉入宿主。
- 官方 stock prompt 的 fence、外部动作、工具调用与 DSH 契约不完全一致；不整份照搬。
- Streaming 过程中保持身份与已修改状态，最终渲染与静态程序一致。表单、Popover 和图表分别测试增量行为。
- 不引入第二条模型调用链，不将模型输出的未知函数映射到宿主工具。

## 9. GenUI Benchmark（待执行）

### 9.1 固定任务集

| ID | 任务 | 预期 |
| --- | --- | --- |
| B01 | 项目进度看板 | 48 项中完成 36，正确呈现 75% 与状态 |
| B02 | 产品参数对比 | 固定三方案数据，列、单位和数值无错 |
| B03 | 月度趋势 | 固定六个月数据，正确图表和图例 |
| B04 | 成本计算器 | 参数、计算值、边界和 Reset 正确 |
| B05 | 参数模拟器 | 滑块驱动数值变化，不额外调用模型 |
| B06 | 任务筛选与排序 | 过滤、排序、计数与表格一致 |
| B07 | 多选决策问卷 | 选项互斥/多选正确；提交数据明确 |
| B08 | 交互测验 | 条件反馈、记分、重复操作 |
| B09 | 复杂界面组合 | 多层布局、窄屏无不可达操作 |
| B10 | 用户选择后继续对话 | 选择值、确认、恰好一次正确 Session 回传 |
| B11 | 普通知识问答 | 不强行生成无用界面 |
| B12 | Markdown 与 UI 混排 | 正文与 UI 各尽其职，正常围栏不受影响 |

第一轮建议为三个候选目录（6、24、经审查的扩展库）×12 个任务×5 次＝180 次初始生成；B10 的确认后推理另计，重试另计。扩展目录尚未确定，不把 52 个官方组件全部启用作为实验条件。六组件对某些任务确实无法完整表达，记录 unsupported/合理 Markdown fallback 与 generation failure 的区别，不能将不同能力集直接视为语言优劣。

### 9.2 实验方法

固定模型/版本/推理参数/提示词数据/DSH commit/OpenUI 版本与浏览器环境；同一任务同一数据，各次新会话，记录随机性与缓存条件。先用固定 DSL 测试 Renderer，再测试真实模型单轮生成和 Playwright 行为。记录原始输出、解析诊断、截图、请求次数、token 用量（能获取时）、失败日志和实际包体积。沿用 M5 live workflow 的 Secret 注入与 evidence 习惯，不记录凭据、完整私密会话或未经授权的资源。测试数据使用合成数据。

### 9.3 指标与候选门槛

| 指标 | 定义 |
| --- | --- |
| 语法/语义成功率 | 首轮输出可解析、仅合法组件、无未解决引用/关键诊断 |
| 任务完成率 | 固定任务要求的全部关键行为/数据断言通过 |
| 交互正确率 | 点击、绑定、派生结果、Reset、表单/回传断言通过 |
| UI 使用适当性 | 普通问答无无意义 UI；适用任务实际提供操作价值 |
| 视觉质量 | 分层、对齐、阅读、对比度、窄屏可用性；固定 rubric 人工审查 |
| TTFR/完整时间 | 从首 token 到首个可用界面、到最终 settle；区别首个 DOM |
| 成本 | 输入/输出 token、模型调用数、重试、包体积、运行时资源 |

建议预先确认探索性门槛：关键安全/会话隔离/已有能力回归必须全部通过；适用任务首轮语义成功率与交互成功率目标不低于 95%，任务完成率目标不低于 90%，普通问答不滥用 UI。以上阈值是本研究提出的候选，不是现有产品承诺；小样本报告绝对计数和不确定性，不以百分比掩盖失败。固定 fixture 与真实生成分别报告；对超过门槛但存在严重安全/语义错误的候选仍拒绝晋级。完成后记录取舍、失败样本和是否调整默认集合。

## 10. 后续增量建议（不修改 M0–M7 正式路线）

M6 验收期间可并行研究；完成现有门禁后再决定增量编号、顺序及是否调整正式路线。候选顺序：

| 增量 | 交付 | 关键验证 |
| --- | --- | --- |
| C1 Core Layout | Col/Row/Box/Grid/Card/Divider/Spacer、基本文字层次 | 旧 Stack 历史兼容、窄屏、主题、流式、无外联 |
| C2 Data Visualization | Table/Chart 与文字辅助 | 表格数据、六种图表、缺失/空值、响应式切换 |
| C3 Interactive Controls | Input/TextArea/Select/RadioGroup/SegmentedControl | 绑定、校验、焦点、Reset、草稿/会话隔离 |
| C4 Functions & Forms | 官方函数白名单及 Form | 本地计算、筛选、字段规则、显式结构化提交 |
| C5 Drawing & Media | SVG 图元与经审查的媒体扩展 | 几何、资源预算、URL/权限与失败回退 |
| C6 Benchmark & Hardening | 真实模型对照、性能、主题、生命周期与安全 | 完整门禁、证据、更新默认目录 |

每个增量都执行适用的安全、兼容和回归检查；Hardening 不应理解为直到最后才处理安全。C1–C6 是研究中临时标签，不是正式里程碑；M7 仍按已确认的开发工作流定义，发布需要另行授权。首次实施应仅做 C1 的独立薄切片与 fixture，在验证通过后逐步扩展。

## 11. Definition of Done 与待验证项

组件晋级需要三个层次的证据：Runtime（固定程序正确）、Generation（真实模型自主生成正确）、Task（用户实际任务完成）。每一新增组件记录来源/版本、签名、用途、风险、fixture、异常和窄屏测试、状态/动作语义、真实宿主结果；相关 Prompt 及历史兼容一起提交。

尚未执行：扩展组件发布包核查、真实渲染/流式测试、24 组件模型评估、Token/包体积测量、主题比较、动态目录实验、SVG/媒体/HTML 安全审计。R008 仅为研究成果与候选方案，不修改代码，不宣称组件支持已扩展。下一步由项目所有者确认范围后形成设计文档和实验计划，按既定 PR/CI 门禁实施。

## 12. 参考与复现入口

- [OpenUI 固定版本组件目录](https://github.com/thesysdev/openui/tree/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib)
- [OpenUI core library / prompt](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/library.ts)
- [OpenUI Chart schema](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Chart/schema.ts)
- [OpenUI Col](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/libraries/intelligent-ui/src/lib/Col/index.tsx)
- [OpenUI component definitions 文档](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/defining-components.mdx)
- [OpenUI system prompts 文档](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/docs/content/docs/openui-lang/system-prompts.mdx)
- [MCP Apps specification](https://modelcontextprotocol.io/extensions/apps/overview)：可执行应用与受控桥接的参考方向，非当前实现依据。
- [开发工作流](../development/development-workflow.md)、[架构](../design/architecture.md)、[M5 生成验收](../design/m5-generation.md)。

**结论：** 保持通用组件组合能力和官方运行时为核心；从静态精选目录起步，以任务覆盖和实际测量决定默认组件，而非追求数量或直接开放所有组件。
