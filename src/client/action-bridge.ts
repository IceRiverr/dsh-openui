import { trustedQuickAction } from "../library/quick-actions.js";

/**
 * Model output can propose a message, never submit it by itself. A host-owned
 * quick-action prompt is the one exception: it is sent immediately because the
 * message was authored by the host, not by the model.
 */
export type Snapshot = { data: string; values?: Record<string, string> };
export type FollowUp = Snapshot & { message: string; question: string; trusted: boolean };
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
function plainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
/** Only the named form, never the fallback whole-store snapshot. */
function namedFormFields(name: string, state: unknown): Record<string, unknown> | null {
  if (!plainRecord(state) || !Object.hasOwn(state, name)) return null;
  const form = state[name];
  if (!plainRecord(form) || Object.keys(form).length > 128) return null;
  const fields: Record<string, unknown> = Object.create(null);
  for (const [key, entry] of Object.entries(form)) {
    if (["__proto__", "constructor", "prototype"].includes(key) || key.startsWith("$")) return null;
    // The native store wraps fields as {value, componentType}; metadata is not user data.
    if (!plainRecord(entry) || !Object.hasOwn(entry, "value")) return null;
    fields[key] = entry.value;
  }
  return safeJSON(fields) ? fields : null;
}
export function proposeFollowUp(event: unknown): FollowUp | null {
  if (!plainRecord(event) || event.type !== "continue_conversation" ||
      typeof event.humanFriendlyMessage !== "string" || !plainRecord(event.params)) return null;
  if (Object.keys(event.params).some(k => k !== "context")) return null;
  const text = event.humanFriendlyMessage.trim();
  if (!text || text.length > 2000) return null;
  const context = event.params.context;
  if (context !== undefined && !safeJSON(context)) return null;
  const name = event.formName;
  if (name !== undefined && (typeof name !== "string" || !name || name.length > 128 ||
      name.startsWith("$") || ["__proto__", "constructor", "prototype"].includes(name))) return null;
  const fields = typeof name === "string" ? namedFormFields(name, event.formState) : null;
  if (typeof name === "string" && plainRecord(event.formState) &&
      Object.hasOwn(event.formState, name) && fields === null) return null;
  // Reactive bindings are not named form entries in upstream 1.3.0:
  // include them explicitly in native @ToAssistant(message, context).
  // An absent named form payload is allowed for an all-reactive form.
  let body = text;
  if (context !== undefined) body += "\n\nSelected data (JSON):\n" + JSON.stringify(context);
  if (fields && Object.keys(fields).length) body += "\n\nForm fields (JSON):\n" + JSON.stringify(fields);
  // A trusted action must match the host catalog exactly and carry only the
  // context keys/values the catalog permits. Anything else needs confirmation.
  const action = name === undefined ? trustedQuickAction(text, context) : undefined;
  if (body.length > 4096) return null;
  // Freeze display values at click time. Never read the renderer store again.
  const values = plainRecord(context) && !fields
    ? Object.fromEntries(Object.entries(context).map(([key, value]) => [key, JSON.stringify(value)]))
    : undefined;
  return { message: body, question: text, data: body.slice(text.length), values, trusted: action !== undefined };
}
export interface ComposerSnapshot {
  phase: string; draft: string; attachmentIds: readonly unknown[];
  occurrences: readonly unknown[]; queue: readonly unknown[];
}
/**
 * DSH 0.2.2 has no composer-reference capability probe. Its absence must not
 * disable follow-up: the phase/draft/session guards below still apply, and
 * hosts that expose the probe keep its stricter block/subagent checks.
 */
export function canEditComposer(input: { canInsertReferences?: () => boolean }): boolean {
  return typeof input.canInsertReferences !== "function" || input.canInsertReferences();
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
