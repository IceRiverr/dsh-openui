import { OpenUIFence, type FenceProps } from "./fence.js";
import type { ComponentType } from "react";

// Minimal structurally typed public surface; compatibility is tested against
// the real pinned DSH host, not a replacement slot implementation.
interface SlotContext {
  slots: {
    inject(name: string, install: () => unknown): unknown;
    register(meta: { name: string; key: string; id: string }, component: ComponentType<FenceProps>): unknown;
  };
}
export const name = "dsh-openui";
export const inject = ["slots"];
export function apply(ctx: SlotContext) {
  ctx.slots.inject("conversation.chat.markdown.fence", () =>
    ctx.slots.register({
      name: "conversation.chat.markdown.fence",
      key: "openui",
      id: "dsh-openui/fence",
    }, OpenUIFence));
}
