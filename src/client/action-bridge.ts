/** Model output can propose a message, never submit it. */
export type FollowUp = { message: string };
export type SubmitFollowUp = (message: string) => Promise<boolean>;
function safeJSON(value: unknown): boolean {
  let budget = 4096;
  function visit(v: unknown, depth: number): boolean {
    if (--budget < 0 || depth > 8) return false;
    if (v === null || typeof v === "boolean") return true;
    if (typeof v === "number") return Number.isFinite(v);
    if (typeof v === "string") { budget -= v.length; return budget >= 0; }
    if (Array.isArray(v)) return v.length <= 128 && v.every(item => visit(item, depth + 1));
    if (typeof v !== "object" || (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null)) return false;
    const entries = Object.entries(v);
    return entries.length <= 128 && entries.every(([k, item]) => {
      budget -= k.length;
      return !["__proto__", "constructor", "prototype"].includes(k) && visit(item, depth + 1);
    });
  }
  return visit(value, 0);
}
export function proposeFollowUp(event: unknown): FollowUp | null {
  if (typeof event !== "object" || !event) return null;
  const e = event as { type?: unknown; params?: { context?: unknown }; humanFriendlyMessage?: unknown };
  if (e.type !== "continue_conversation" || typeof e.humanFriendlyMessage !== "string") return null;
  const context = e.params?.context;
  if (!context || typeof context !== "object" || Array.isArray(context) || !safeJSON(context)) return null;
  const data = context as Record<string, unknown>;
  // Explicit marker excludes the official Button's implicit label action.
  if (data.dshOpenUI !== true || Object.keys(data).some(k => k !== "dshOpenUI" && k !== "selection")) return null;
  const text = e.humanFriendlyMessage.trim();
  if (!text || text.length > 2000) return null;
  const message = "OpenUI follow-up (user confirmed):\n" + text +
    (Object.hasOwn(data, "selection") ? "\n\nSelected data (JSON):\n" + JSON.stringify(data.selection) : "");
  return message.length <= 4096 ? { message } : null;
}
export interface ComposerSnapshot {
  phase: string; draft: string; attachmentIds: readonly unknown[];
  occurrences: readonly unknown[]; queue: readonly unknown[];
}
export interface SessionSnapshot {
  running: boolean; removed: boolean; openState: string;
  pendingSubmissions: readonly unknown[]; awaitingFirstTurn: boolean;
}
export function canSubmitFollowUp(input: ComposerSnapshot, session: SessionSnapshot): boolean {
  return input.phase === "plain" && input.draft === "" && input.attachmentIds.length === 0 &&
    input.occurrences.length === 0 && input.queue.length === 0 && !session.running &&
    !session.removed && session.openState === "open" && !session.awaitingFirstTurn &&
    session.pendingSubmissions.length === 0;
}
