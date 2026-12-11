# R005 — 现有 DSH UI 插件源码分析

日期：2026-12-11  
状态：静态研究完成；运行时实验未执行。  
方法：复核两套插件及 Open Intelligent UI 的固定 commit；结合 R000 的前期源码和文档调查。下列链接固定至此次调查的上游 commit；文中建议不等于已实现能力。

## 1. 两个不同的产品体系

| 维度 | dsh-genui | dsh-intelligent-ui |
| --- | --- | --- |
| 协议 | dsh-ui JSON | OpenUI Lang |
| 语言 runtime | 自有 schema、guard、computed、partial parser | OpenUI runtime + 自有组件与扩展 |
| 正文接入 | dom-fence 接管宿主 DOM | 原生 keyed HOC fence slot |
| 流式 | 有限候选 JSON 前缀解析 | 当前 InlineUI 等待结束 |
| 产品重心 | 正文、Panel、丰富可视化和交互 | 正文、轮末卡片、Artifact 编辑修订 |
| Host | Prompt、Skill、校验/渲染工具及反馈 | Prompt、Skill、render_ui、编辑与结果管理 |

功能范围并不互斥。无需把两套应用级机制全部复刻。

## 2. dsh-genui 源码证据

parse-partial.ts（183 行）维护已完成组件的合法前缀，扫描括号、字符串和转义；候选上限默认 32，加上初次完整 JSON 尝试，防止病态输入产生无界解析尝试。该实现适用于其 JSON 语义，不应直接套在 OpenUI DSL 上。

dom-fence.tsx（2167 行）使用 DOM 识别、MutationObserver 和 React 挂载；处理旧宿主的生命周期和流式情况，同时引入宿主结构耦合。其工程经验可以转换为测试：多围栏、局部流式、消息切换、滚动虚拟化、重复挂载、源文本保留。

src/plugin/index.ts 注册系统提示词和插件工具/服务。visual-document.ts 以双层文档和 sandbox iframe 隔离自由代码；CSP 默认拒绝外部连接，桥接检查 message 来源及 origin。若以后引入 HtmlView 等能力，应独立设计沙盒，不把已有实现视为完整安全审计。

## 3. dsh-intelligent-ui 源码证据

InlineUI.tsx 在 streaming 时 return children，render.tsx 给 Renderer 的 isStreaming 固定为 false。缺失流式不是 OpenUI 能力缺失，而是该插件的适配选择。Host index 还包含卡片生成、验证及编辑业务。client/index.tsx 的 fence 注册、turnTail、toolview、输入区、导出等是分开的产品功能。

scripts/build.mjs 的 Host 与 Client 分别打包，外部化宿主平台依赖；React 与 DSH 包共享是原型需要借鉴的构建策略。follow-up.ts 通过输入框回传后续用户操作。它给方案 C 提供可参考的薄切片，但不证明官方最新包已兼容最新宿主。

## 4. 复用决策

| 资产 | 决定 |
| --- | --- |
| dsh-intelligent-ui 的 fence 接入与 bundle manifest | 参考并按当前宿主核验 |
| 两者的 Prompt/Skill 策略 | 参考，自动生成 schema 部分 |
| dsh-genui 的容错与兼容测试 | 转化为本项目 fixtures |
| dsh-genui 的 JSON parser/schema | 不移植；协议不同 |
| dsh-intelligent-ui 的 Artifact 编辑器 | 当前不移植 |
| 自由代码 Sandbox | 暂缓；以后专门安全评估 |
| Open Intelligent UI 的组件扩展 | 参考，优先直接复用上游 package |

除研究中的链接与必要简短接口示意，本轮没有复制第三方源码。后续实际借用时保留 MIT 版权及 NOTICE，并审查资源许可证。

## 5. 还未验证

未运行两个插件、未独立复核其测试结果及全部兼容版本；不能比较真实 TTFR、Token 或渲染性能。R006/R007 的建议需 E01–E08 验证。

## 证据
- [src/client/parse-partial.ts](https://github.com/omdsh-dev/dsh-genui/blob/e494552e2f2aae12d6eb9e202a00dc6213b95f5d/src/client/parse-partial.ts)
- [src/client/dom-fence.tsx](https://github.com/omdsh-dev/dsh-genui/blob/e494552e2f2aae12d6eb9e202a00dc6213b95f5d/src/client/dom-fence.tsx)
- [src/plugin/index.ts](https://github.com/omdsh-dev/dsh-genui/blob/e494552e2f2aae12d6eb9e202a00dc6213b95f5d/src/plugin/index.ts)
- [src/client/blocks/visual-document.ts](https://github.com/omdsh-dev/dsh-genui/blob/e494552e2f2aae12d6eb9e202a00dc6213b95f5d/src/client/blocks/visual-document.ts)
- [src/client/InlineUI.tsx](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/client/InlineUI.tsx)
- [src/lib/render.tsx](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/lib/render.tsx)
- [src/client/index.tsx](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/client/index.tsx)
- [src/host/index.ts](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/host/index.ts)
- [src/client/follow-up.ts](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/src/client/follow-up.ts)
- [scripts/build.mjs](https://github.com/Zephinel/dsh-intelligent-ui/blob/da92a3da9c024669886f3763c29f0f9b5c9ad64b/scripts/build.mjs)
- [src/lib/library.ts](https://github.com/thesysdev/open-intelligent-ui/blob/068982d3135664386641faab7f2c31feebb1969f/src/lib/library.ts)
