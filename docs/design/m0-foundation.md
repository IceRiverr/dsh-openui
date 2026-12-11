# M0 — 开发基础设施

日期：2026-12-11  
状态：Validated；真实 npm 安装及锁定依赖后的复验均通过。

## 范围

仅验证 npm 已发布 OpenUI Lang Core 可以被 TypeScript 工程导入、编译并执行。不是插件、浏览器 Renderer 或 DSH 集成。对应 P0 的一部分；E01–E08 仍未通过。

## 依赖选择

- [lang-core npm](https://www.npmjs.com/package/@openuidev/lang-core) 和 [react-lang npm](https://www.npmjs.com/package/@openuidev/react-lang?activeTab=versions) 显示 1.3.0 已发布。前者在本增量中固定为 1.3.0，后者待 M1。
- [Intelligent UI library npm](https://www.npmjs.com/package/@openuidev/intelligent-ui-library) 可找到公开包；不同抓取时间显示不同版本，CI 查询当前 dist-tag、peer dependencies 和许可证。不在 M0 安装该包。
- 选择 Node 24、npm、TypeScript 5.9.3、Vitest 4.0.18、Zod 4.4.3 作为最小验证候选。直接依赖固定；不是正式插件依赖承诺。
- 参考 [OpenUI 源码 parser 公共入口](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/parser.ts#L789-L853) 与 [schema 类型](https://github.com/thesysdev/openui/blob/1d57534909714a1006ad5614444a6bfb3532dc1d/packages/lang-core/src/parser/types.ts)。不复制 Parser。

Chat 执行容器中的 Node 22.16.0 / npm 10.9.2 访问 npm registry 时出现 EAI_AGAIN，未能安装依赖或生成锁文件。因此首次 CI 使用 npm install 生成真实 package-lock.json，作为 artifact 保存；通过后将真实锁文件提交并切换 npm ci。不要伪造锁文件。CI 环境显式关闭 OpenUI 遥测。

## 本地运行（Node 24）

```bash
# macOS/Linux
export OPENUI_TELEMETRY_DISABLED=1
npm ci
npm run check
```

PowerShell：先执行 `$env:OPENUI_TELEMETRY_DISABLED="1"`，然后执行相同 npm 命令。使用 npm ci 按锁文件安装。

## 验收

- [x] registry 查询和真实 npm 安装成功，保留 lockfile。
- [x] npm run typecheck 成功。
- [x] Vitest 四个契约测试通过：参数映射、前向引用、替换全文、未知组件诊断。
- [x] npm run build 成功。
- [x] npm run smoke 执行编译后的 JavaScript 成功。
- [x] CI 运行及日志可读取，锁文件提交后 npm ci 再次通过。

M1 再增加 React Renderer 和独立 Playground；本次不添加 DSH Host/Client、不配置模型密钥、不发布 npm。

## 首次 CI 证据

- [Run 48706258798](https://github.com/IceRiverr/dsh-openui/actions/runs/48706258798)：成功；Node 24.22.3、npm 安装、1 个测试文件 / 4 个测试通过、类型检查、编译和执行成功。
- registry 显示 lang-core/react-lang 1.3.0 已发布；intelligent-ui-library 当前为 0.0.6。其 React peer dependency 为 ^18.3.1 || ^19.0.0；真实 DSH 兼容仍待验证。
- [锁文件生成 run](https://github.com/IceRiverr/dsh-openui/actions/runs/48706428198)：从真实 npm install 日志提取完整 50416 字节 JSON，验证根包与核心依赖版本后提交；移除临时导出步骤，后续 CI 使用 npm ci。

## 锁定依赖复验与结论

- [Run 48706540358](https://github.com/IceRiverr/dsh-openui/actions/runs/48706540358)，对应工程提交 `51aa61d71642c858c043e4e704467fa06fdf3d30`：全部步骤成功；使用已提交的 lockfile 执行 `npm ci`，4/4 测试通过，类型检查、编译及编译后冒烟测试通过。
- M0 验收完成。没有执行 React Renderer、真实 DSH 插件或 DeepSeek 测试。下一增量 M1 应优先建立独立 Renderer Playground；不提前实现 DSH Adapter。
