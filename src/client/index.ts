import { OpenUIFence, type FenceProps, type ThemeSource } from "./fence.js";
import { canSubmitFollowUp, type ComposerSnapshot, type SessionSnapshot } from "./action-bridge.js";
import type { ComponentType } from "react";
interface Binding {
  ctx: unknown;
  session: {
    getSnapshot(): SessionSnapshot;
    beginSubmission(input: { mode: "queue"; text: string; attachments: [] }): { requestId: unknown; abandon(): void };
    prompt(content: { type: "text"; text: string }[], mode: "queue", signal: undefined, requestId: unknown): Promise<{ ok: boolean }>;
  };
}
interface SlotContext {
  slots: {
    inject(name: string, install: () => unknown): unknown;
    register(meta: { name: string; key: string; id: string; inject(sessionId: string): Partial<FenceProps> }, component: ComponentType<FenceProps>): unknown;
  };
  theme: { getTheme(): { active: { colorScheme: "light" | "dark" } } };
  on(event: "theme/change", listener: () => void): () => void;
  sessions: { binding(sessionId: string): Binding | undefined };
  conversation: { input: { for(ctx: unknown): { state: { getSnapshot(): ComposerSnapshot }; canInsertReferences(): boolean } } };
}
export const name = "dsh-openui";
export const inject = ["slots", "sessions", "conversation", "theme"];
export function apply(ctx: SlotContext) {
  const pending = new Set<string>();
  const themeSource: ThemeSource = {
    subscribe: listener => ctx.on("theme/change", listener),
    getSnapshot: () => ctx.theme.getTheme().active.colorScheme,
  };
  ctx.slots.inject("conversation.chat.markdown.fence", () =>
    ctx.slots.register({
      name: "conversation.chat.markdown.fence",
      key: "openui",
      id: "dsh-openui/fence",
      inject(sessionId) {
        const owner = ctx.sessions.binding(sessionId);
        return {
          themeSource,
          submitFollowUp: async message => {
            const binding = ctx.sessions.binding(sessionId);
            if (!binding || binding !== owner || pending.has(sessionId)) return false;
            const input = ctx.conversation.input.for(binding.ctx);
            if (!input.canInsertReferences() || !canSubmitFollowUp(input.state.getSnapshot(), binding.session.getSnapshot())) return false;
            pending.add(sessionId);
            let submission: ReturnType<Binding["session"]["beginSubmission"]> | undefined;
            try {
              submission = binding.session.beginSubmission({ mode: "queue", text: message, attachments: [] });
              const result = await binding.session.prompt([{ type: "text", text: message }], "queue", undefined, submission.requestId);
              if (!result.ok) submission.abandon();
              return result.ok;
            } catch (error) {
              submission?.abandon();
              throw error;
            } finally { pending.delete(sessionId); }
          },
        };
      },
    }, OpenUIFence));
}
