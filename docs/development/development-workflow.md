# 开发工作流：主干开发与自主合并

状态：Accepted（2026-12-11，项目所有者确认方案 C；取代此前默认 Squash 的规则）

## 1. 分支模型

采用 Trunk-Based Development + 短生命周期功能分支 + PR/CI 验收。
- `main`：最近一次已验收的稳定开发基线，不要求已经达到正式发布状态。
- `dev/mN-<topic>`：每个可独立验收的开发增量；过大的增量继续拆分。
- `fix/<topic>`：独立缺陷修复。
- `experiment/<topic>`：隔离不确定的技术实验；实验不自动进入主干。

不建立长期 develop 分支。开始下一增量前，从已验证的最新 main 创建新分支，不在上一个功能分支上累积后续开发。一般按 M0–M7 顺序进行；可拆分但不跳过依赖和验收门禁。

## 2. 开发循环

1. 检查 main、现有分支、PR、工作区改动和研究/设计记录，定义当前增量范围与可验证的完成条件。
2. 从最新 main 创建短生命周期分支；实现与测试一起交付。
3. 执行适用的本地或云端检查，提交并创建 PR。记录实际运行证据、失败及已知限制，不把未运行的检查写作成功。
4. 确认最新 PR head 的 CI 已通过、合并目标未发生未经验证的变化，且无冲突及阻塞；必要时同步主干并重新测试。
5. 默认 Create a merge commit（普通合并），保留 PR 分支上的提交与集成拓扑。使用预期 head SHA 防止误合并新提交；不绕过保护规则，不强制推送 main。
6. 合并后核验 main 内容与 CI；若主干有回归，优先修复或回退，再继续新功能。主干 CI 尚未完成时不得标记通过。
7. 验证主干稳定后清理已合并且无其他用途的临时分支（工具不支持时记录待清理），再从主干开始下一增量。

## 3. 提交历史与合并策略

**Preserve History by Default — 默认保留历史（方案 C）。**

- 正常提交：每次提交尽量表达一个清晰的工程意图，尽可能保持可构建、可测试；不以提交数量为目标，不为了合并而判断哪些提交值得保留。
- 分支同步：仅在确有必要时优先 Rebase 到最新 main；有本地 Git 环境时可启用 `git config rerere.enabled true`，逐项检查复用的冲突解决结果。共享分支或已有审查的分支不得擅自重写；需取得相应授权并使用精确的 `--force-with-lease`，重新审查和验证最新 head。无安全重写能力时采用普通同步合并或报告阻塞。
- 最终集成：GitHub 选择 Create a merge commit（API merge_method=merge，CLI gh pr merge --merge）。这是默认规则，即使分支只有一个提交也保留 PR 集成节点。分支同步时的 Rebase 不等同于最终 Rebase and Merge。
- Squash 和 Rebase and Merge 不是常规合并方式；仅在有明确特殊理由且项目所有者确认时使用。不强制整理已提交的过程性历史。保留的历史不代表所有中间提交均已通过完整 CI。
- 不重写已进入 main 的历史。此前 M0 采用的 Squash 合并保持原样；新规则从本次规范更新开始生效。
- 查看主干集成记录：`git log --first-parent --oneline main`；查看完整历史：`git log --graph --oneline --decorate main`。无需通过丢弃提交来获得简明视图。
- 整体回退已合并 PR 时，先确认主线父节点与后续依赖，再考虑 `git revert -m 1 <merge-commit>`，通过新 PR 和 CI 验证。
- 不引入长期 develop 分支或强制 Stacked PR；必要时另行评估。

### 决策依据

选择方案 C 主要是降低 AI Agent 对提交保留价值的主观判断成本，保留原始分支提交（以最终合入时的分支为准）及集成边界，支持后续回溯、选择性回退与定位。DSH 的实际主干历史包含普通合并，例如 [Feedback 修复](https://github.com/deepseek-ai/deepseek-harness/commit/85ed63a)；其[分支同步决策](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/.agents/notes/implemented/process/2026-11-19-prefer-rebase-with-rerere.md)偏好 Rebase，[堆叠 PR 合并规范](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/.agents/skills/dsh-merging-stacked-prs/SKILL.md)明确使用 --merge。仅借鉴相关原则，不声称 DSH 所有 PR 都强制普通合并，也不照搬其复杂工作流。

## 4. Definition of Done

每个 PR 的验收至少检查：
- 本次功能与预定范围一致，达到独立可验证的交付目标。
- 依赖安装、类型检查、单元测试、构建和适用的集成测试通过；锁文件与依赖一致。
- 已有能力不回退，涉及 UI 的变更有真实浏览器或实际宿主验证，不能只依据编译。
- 文档、使用说明、实验结果及限制与实际实现一致。
- 最新 PR 对应的必要 CI 已成功，目标分支无冲突、无未解决阻塞；不可将前一个 commit 的成功当作最新 commit 的验收。

如缺少实际环境、权限或测试能力，则保留分支与 PR，明确阻塞，不宣称完成，不合并未经验证的功能。文档增量只需适用的检查，但不能跳过仓库已有的必要 CI。

## 5. 自主权限

项目所有者授权 Agent 对已授权范围内的功能增量、缺陷修复、测试/CI 改进、普通文档更新，在满足上述验收标准后自主提交和合并 PR，无需逐次征求合并许可。

此授权不等于自行扩大产品范围、持续后台开发或擅自发布。以下事项先与项目所有者确认：核心架构变更、产品/UI 方向变化、破坏性 API/数据协议修改、正式发布或 npm 发布、许可证变更、涉及凭据或高风险权限设置的操作。不得提交密钥或私有数据。遇到超出当前任务范围的工作，应先提出建议。

## 6. GitHub 设置

推荐开启 main 分支保护或 ruleset：要求 PR、必要 CI 检查通过，禁止强制推送与删除 main。推荐允许 Merge Commit，不启用与普通合并冲突的强制线性历史规则。实际设置与权限需单独核验；本规范不表示已经配置 GitHub 服务端规则。

## 7. 增量门禁

| 增量 | 建议分支 | 主要验收 |
| --- | --- | --- |
| M0 | dev/m0-foundation | 真实依赖安装、锁文件、类型检查、Parser 测试、构建与执行 |
| M1 | dev/m1-renderer | 独立浏览器真实 OpenUI Renderer 渲染 |
| M2 | dev/m2-interactivity | 本地响应式状态与交互 |
| M3 | dev/m3-streaming | 流式渲染与状态保持 |
| M4 | dev/m4-dsh-plugin | 真实 DSH 宿主加载和内嵌渲染 |
| M5 | dev/m5-generation | 真实模型生成 UI |
| M6 | dev/m6-action-bridge | 受控 Agent 双向交互 |
| M7 | dev/m7-hardening | 生命周期、安全、可靠性及打包；发布另行授权 |

M0–M7 为开发增量，和 [技术验证计划](../design/mvp-validation.md) 的 E01–E08 相互关联，但并不一一等同。以实际能力和实验结果为准。
