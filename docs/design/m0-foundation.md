# M0 — 开发基础设施

日期：2026-12-11  
状态：工程和 CI 配置准备中；通过条件需真实 CI 结果。

## 范围

仅验证 npm 已发布 OpenUI Lang Core 可以被 TypeScript 工程导入、编译并执行。不是插件、浏览器 Renderer 或 DSH 集成。对应 P0 的一部分；E01–E08 仍未通过。

## 依赖选择

- [lang-core npm](https://www.npmjs.com/package/@openuidev/lang-core) 和 [react-lang npm](https://www.npmjs.com/package/@openuidev/react-lang?activeTab=versions) 显示 1.3.0 已发布。前者在本增量中固定为 1.3.0，后者待 M1。
- [Intelligent UI library npm](https://www.npmjs.com/package/@openuidev/intelligent-ui-library) 可找到公开包；不同抓取时间显示不同版本，CI 查询当前 dist-tag、peer dependencies 和许可证。不在 M0 安装该包。
- 选择 Node 24、npm、TypeScript 5.9.3、Vitest 4.0.18、Zod 4.4.3 作为最小验证候选。直接依赖固定；不是正式插件依赖承诺。
- 参考 [OpenUI 源码 parser 公共入口](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/parser.ts#L789-L853) 与 [schema 类型](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/types.ts)。不复制 Parser。

Chat 执行容器中的 Node 22.16.0 / npm 10.9.2 访问 npm registry 时出现 EAI_AGAIN，未能安装依赖或生成锁文件。因此首次 CI 使用 npm install 生成真实 package-lock.json，作为 artifact 保存；后续提交该锁文件并切换 npm ci 路径。不要伪造锁文件。CI 环境显式关闭 OpenUI 遥测。

## 本地运行（Node 24）

```bash
# macOS/Linux
export OPENUI_TELEMETRY_DISABLED=1
npm install
npm run check
```

PowerShell：先执行 `$env:OPENUI_TELEMETRY_DISABLED="1"`，然后执行相同 npm 命令。有锁文件后使用 npm ci。

## 验收

- [ ] registry 查询和真实 npm 安装成功，保留 lockfile。
- [ ] npm run typecheck 成功。
- [ ] Vitest 四个契约测试通过：参数映射、前向引用、替换全文、未知组件诊断。
- [ ] npm run build 成功。
- [ ] npm run smoke 执行编译后的 JavaScript 成功。
- [ ] CI 运行及日志可读取，锁文件提交后 npm ci 再次通过。

M1 再增加 React Renderer 和独立 Playground；本次不添加 DSH Host/Client、不配置模型密钥、不发布 npm。
