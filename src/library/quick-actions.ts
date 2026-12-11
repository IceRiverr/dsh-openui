/**
 * Host-owned quick actions. Only the exact prompts listed here may be sent
 * without the follow-up confirmation; everything else remains a proposal.
 * The model may select one of these prompts, but cannot author a trusted one.
 */
export type QuickActionValue = string | number | boolean;
/** Allowed context keys and values for a host-owned parameterized action. */
export type QuickActionContext = Readonly<Record<string, readonly QuickActionValue[]>>;

export interface QuickAction {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  /** Exact user message sent by a trusted one-click action. */
  readonly prompt: string;
  /**
   * When present, the action is trusted only with exactly these keys and
   * enumerated values; anything else falls back to confirmation.
   */
  readonly context?: QuickActionContext;
}

/** Demo catalog used by the host prompt and the client trust check. */
export const quickActions: readonly QuickAction[] = [
  {
    id: "agent-loop",
    label: "Agent Loop 可视化调试器",
    description: "逐步执行、上下文变化、工具调用",
    prompt: "开始展示 Intelligent UI Demo 1: Agent Loop 可视化调试器。请尽可能制作完整、可直接交互操作的版本。",
  },
  {
    id: "transformer",
    label: "Transformer 交互式解剖",
    description: "Token、Attention、矩阵与数据流",
    prompt: "开始展示 Intelligent UI Demo 2: Transformer 交互式解剖。请尽可能制作完整、可直接交互操作的版本。",
  },
  {
    id: "bayes",
    label: "贝叶斯推断实验室",
    description: "动态调整先验概率和证据",
    prompt: "开始展示 Intelligent UI Demo 3: 贝叶斯推断实验室。请尽可能制作完整、可直接交互操作的版本。",
  },
  {
    id: "training",
    label: "神经网络训练模拟器",
    description: "参数调整、损失曲线、决策边界",
    prompt: "开始展示 Intelligent UI Demo 4: 神经网络训练模拟器。请尽可能制作完整、可直接交互操作的版本。",
  },
  {
    id: "camera",
    label: "三维相机实验室",
    description: "FOV、透视投影、相机位姿",
    prompt: "开始展示 Intelligent UI Demo 5: 三维相机实验室。请尽可能制作完整、可直接交互操作的版本。",
  },
  {
    id: "skeleton",
    label: "骨骼动画编辑器",
    description: "Pose、关键帧、插值与时间轴",
    prompt: "开始展示 Intelligent UI Demo 6: 骨骼动画编辑器。请尽可能制作完整、可直接交互操作的版本。",
  },
  {
    id: "decision",
    label: "技术方案决策系统",
    description: "多维评价、动态权重、方案排序",
    prompt: "开始展示 Intelligent UI Demo 7: 技术方案决策系统。请尽可能制作完整、可直接交互操作的版本。",
  },
  {
    id: "explain-attention",
    label: "Explain this attention pattern",
    description: "解释当前 Head、temperature 和 Query 的注意力分布",
    prompt: "Explain this attention pattern",
    context: {
      head: ["H1", "H2"],
      temperature: ["Sharp", "Balanced", "Soft"],
      query: ["The", "cat", "sat", "on", "mat"],
    },
  },
];

function plainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function contextMatches(action: QuickAction, context: unknown): boolean {
  if (action.context === undefined) return context === undefined;
  if (!plainRecord(context)) return false;
  const allowedKeys = Object.keys(action.context);
  if (Object.keys(context).length !== allowedKeys.length) return false;
  return allowedKeys.every(key => {
    if (!Object.hasOwn(context, key)) return false;
    const allowed = action.context![key]!;
    return allowed.includes(context[key] as QuickActionValue);
  });
}

/**
 * Resolve an exact host prompt with an allowed context shape.
 * @returns the catalog entry only when the prompt and context are both trusted.
 */
export function trustedQuickAction(text: string, context: unknown): QuickAction | undefined {
  const action = quickActions.find(candidate => candidate.prompt === text);
  return action !== undefined && contextMatches(action, context) ? action : undefined;
}
