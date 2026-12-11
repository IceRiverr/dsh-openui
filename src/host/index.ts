// Prompt is generated from the client library at build time. No React or
// browser library is loaded by the DSH host process.
declare const __DSH_OPENUI_PROMPT__: string;
interface HostContext {
  systemPrompt: {
    section(section: { name: string; order: number; text: string; interpolate: boolean }): () => void;
  };
}
export const name = "dsh-openui";
export const inject = ["systemPrompt"];
export function apply(ctx: HostContext): void {
  ctx.systemPrompt.section({
    name: "dsh-openui:local-ui",
    order: 9000,
    text: __DSH_OPENUI_PROMPT__,
    interpolate: false,
  });
}
