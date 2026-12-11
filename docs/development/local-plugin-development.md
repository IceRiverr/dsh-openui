# 本地插件安装与实时调试（DSH 0.2.2-rc.5）

状态：已验证安装；客户端 HMR 机制按 DSH `dsh-client-hmr` 源码说明，宿主改动仍需触发一次 recomposition。

## 当前安装状态

当前 Desktop profile 已安装本仓库的构建产物：

- `C:\Users\river\.dsh\profiles\desktop\package.json`
  - `dsh.profile.bundles` 末尾有 `dsh-openui`
  - 依赖为 `"dsh-openui": "link:D:/dev/dsh-openui/dist/plugin"`
- `C:\Users\river\.dsh\profiles\desktop\node_modules\dsh-openui` 是 **Junction**，目标为 `D:\dev\dsh-openui\dist\plugin`
- Loader entry `include:dsh-openui` 处于 active

因此不需要手工创建 symlink；Plugin Manager 的本地目录安装已经完成了 link/junction 和 profile 记录。

## DSH 插件安装方法

DSH 的插件以 **bundle package** 为单位安装。一个可安装包至少包含：

```json
{
  "name": "dsh-openui",
  "version": "0.0.0",
  "type": "module",
  "main": "./index.js",
  "exports": { ".": "./index.js", "./client": "./client.js" },
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web" }
  }
}
```

- Host 半边导出 `apply(ctx, config)`，本插件在 `apply` 中注册 system prompt section。
- Client 半边导出 `name`、`inject`、`apply`，浏览器 artifact 通过 `window.__ModuleLoader__.load({ id, factory })` 注册。
- `cordis.patch.yml` 插入 Loader row，例如本仓库的 `dsh-openui` row。
- 可选元数据：`locale/*.json`、`icon`、`docs`/README；正式发布前应补齐。

安装入口有三种，效果相同，都会写 profile：

1. **Web GUI**：侧边栏 **Plugins** → Add plugin / 选择本地目录。
2. **Agent 工具**：`plugin_manager` 的 `install_bundle`，target 传包名、npm spec 或绝对目录。
3. **CLI**：`dsh plugin --profile <name> add <spec>`。注意 `desktop` profile 由 Electron 独占，CLI 会拒绝；Desktop 请用 GUI 或工具。

本地目录安装时：

- 写入 `package.json` 的 `link:<绝对路径>` 依赖，并在 `node_modules` 建 Junction/symlink；
- `files` 字段不会过滤 linked 目录；
- 被链接的包必须已经构建，`main`/`exports` 指向实际可执行文件；
- 换构建目录或包路径时需要先 Remove 再重新安装，不能只改 profile 里的路径。

安装 Host 代码会在 DSH 进程内执行，不属于 workspace sandbox；只安装可信的本地代码。

## 为什么不手工做软链接

不要自己往 profile 的 `node_modules` 里建 symlink：

- Plugin Manager 管理的依赖、`dsh.profile.bundles` 选择和 patch 记录会不同步；
- pnpm/HMR 会重新整理 `node_modules`，手工链接可能被覆盖；
- DSH HMR 对 profile 下每个 symlink 都会扩大文件比较范围，手工链接可能带来无关的宿主模块重载/重启提示。

正确做法是 `install_bundle` 指向已构建目录，让它生成 `link:` 依赖和 Junction。

## 实时调试

### 客户端：改 UI 后自动热替换

DSH 的 `dsh-client-hmr` 每 500ms stat-poll 每个 Client entry 的 artifact（本插件是 `dist/plugin/client.js`）。重建后：

1. Host HMR 发送 `rebuilt` 帧；
2. 浏览器 invalidate 旧模块、预取新 bundle；
3. 旧 fiber 停掉并清理由 `ctx.effect` 拥有的样式；
4. 新 bundle materialize，重新 mount。

所以日常改 `src/client/**`（OpenUIFence、样式、confirm 区）只需要：

```powershell
cd D:\dev\dsh-openui
npm run watch:plugin
```

`watch:plugin` 会监听 `src/` 和 `scripts/`，防抖后重跑 `build:plugin`。`dist/plugin/client.js` 一更新，DSH 页面应自动替换插件，不需要刷新页面或重启 Desktop。代价是插件内部 React state 会丢失；会话、workspace、连接状态保留。

如果 HMR 没反应：确认 `client.js` 的 mtime 已变、等一拍、查看 Plugins 列表是否有同步错误；必要时在 Plugins 里 toggle 一次或重启。

### 宿主：`index.js` / prompt 改动

Host 半边变化不会走上面那条 client 轮询。默认 profile 的 HMR 不监听 linked 源目录；linked 包文件变化会在**下一次 recomposition** 时被比较并替换。因此改 `src/host/index.ts` 后：

```powershell
npm run build:plugin
```

然后在 Plugins 里把 `dsh-openui` **关闭再打开**，或重启 DSH。关闭再打开会触发 Plugin Manager 的 recomposition，重新加载已变化的 host 文件；不需要改 profile 配置。

### 只调 OpenUI 渲染器

不涉及 DSH 槽位/主题/回传时，优先用仓库自带 playground：

```powershell
npm run dev
```

浏览器打开 Vite 地址，改 `src/client`/`src/library`/fixture 会由 Vite 热更新，反馈比 DSH 宿主快。

## 更新、禁用和卸载

- **更新构建**：`npm run build:plugin`；client 自动 HMR，host 按上面 toggle/restart。
- **禁用**：Plugins 里 toggle `dsh-openui` off；依赖和构建产物保留。
- **卸载**：Plugins 里 Remove，或 `plugin_manager` `remove_bundle`；只移除 profile 记录/Junction，不会删除 `D:\dev\dsh-openui`。
- **换构建目录**：先 Remove，再 install 新目录。

## 当前限制

- 没有 `engines.dsh` 门槛，旧宿主也能安装。
- 插件向所有会话注入约 25KB 的 OpenUI 系统提示词。
- 0.2.2 的 follow-up 回退对 composer block/subagent 的检查弱于 0.2.3，见 [compatibility](../design/openui-native-alignment/compatibility.md)。
