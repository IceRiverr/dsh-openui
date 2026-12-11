# C1 — Core Layout（下一增量候选）

状态：Superseded（2026-12-11）。项目所有者选择直接对齐 OpenUI，不保留 Stack 或 Legacy 层；原 C1–C6 分拆方案不再作为独立合并路线。参见 [Native Alignment](openui-native-alignment/README.md)。下文保留历史候选，不再作为执行规范。

## 目标

在保留旧 Stack 程序的情况下，增加官方纵横、网格、卡片、文字层次与嵌套布局，使默认模型目录达到 17 个名称、运行时兼容目录达到 18 个（候选数字）。

- 7 layout: Col, Row, Box, Grid, Card, Divider, Spacer
- 7 text: Title, Text, Caption, Label, Badge, List, ListItem
- 3 existing controls: Button, Slider, Checkbox
- Legacy: Stack；必须验证 Title/Text 旧签名与新签名兼容。

优先直接使用固定版本的公开组件定义、ThemeProvider 和现有 Renderer。先核查实际发布包导出与签名；验证 Col root 和旧 Stack root 共存后才修改模型 prompt。对通用 children 槽位、自由尺寸、内联富文本执行 allowlist、无外联、资源及布局验证。不得把 prompt 白名单当作运行时权限边界。

## 实现顺序

1. 先做固定程序实验：官方导出、签名与 root；保留旧 fixture、流式与状态测试。
2. 分离默认目录和 Legacy 的角色；保留现有 library 入口的兼容，不预设复杂插件/动态注册机制。
3. 用实际目录生成 prompt，仅推荐已批准的组件和 Col；旧 Stack 继续渲染。
4. 在真实 DSH 中测试嵌套布局、长文本、宽窄屏、明暗主题与 M6 确认提交；验证不新增意外网络请求。
5. 六类真实模型任务各三次，保存输出、截图、解析和任务断言；测量 prompt 字符/token（如可取得实际 token）、包体积和首个可用 UI 时间。失败样本必须归档。

## 验收任务

指标网格、双列对比、状态列表、分组卡片、嵌套响应式计数器、带 M6 交互的组合界面。固定输入与期望后再跑真实模型；不将截图美观等同于交互正确。正式验收前另测 320/768/1280px 视口、长文本、嵌套、历史重放、Markdown 共存、流式、键盘焦点。

## 非目标

Table/Chart、其他输入组件、自动表单状态上传、SVG、图片、HTML、动态目录、发布均留待后续明确授权。C1 仅为候选增量标签，不替换 M0–M7。

依据：[R008 组件目录与能力策略](../research/r008-component-catalog-capability-strategy.md)。
