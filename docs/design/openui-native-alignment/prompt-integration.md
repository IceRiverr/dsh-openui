# Prompt integration

优先官方 library.prompt({preamble, bindings:true, toolCalls:false, ...}) 或公开 generateSystemPrompt；在构建阶段生成纯文本。不要重复维护组件签名/函数语法。DSH 需明确 Markdown 与完整 openui 围栏、Col 根、无工具执行、宿主确认和数据边界。官方 inlineMode 有 openui-lang fence 与增量编辑假设，不能直接开启。若 stock prompt 宣传不可执行的动作/组件，则最小化替换对应段落并做断言，记录偏离。禁止把 prompt 当作安全控制。检查每个示例的 Parser 结果及实际模型请求；记录提示词长度与真实 token（可取得时）。
