import { nativeLibrary } from "../library/native.js";

// Let OpenUI own syntax, groups, signatures, built-in and library functions.
// The host supplies only the communication contract and action policy.
export const counterExample = [
  'root = Col([Title("Counter"), readout, increment, reset])',
  '$count = 0',
  'readout = Text("Count: " + $count)',
  'increment = Button("Increment", @Set($count, $count + 1))',
  'reset = Button("Reset", @Reset($count))',
].join("\n");
const actionPolicy = [
  "## Action — Button Behavior",
  "Use explicit @Set or @Reset for local state. A follow-up requires an explicit @ToAssistant(\"Explain this selection\", {dshOpenUI: true, selection: $name}) with a declared binding. The host displays a separate confirmation before submitting. Never use implicit label actions. No other host actions are available.",
].join("\n\n");
export function buildOpenUIPrompt(): string {
  const generated = nativeLibrary.prompt({
    preamble: "DSH OpenUI local UI (experimental)\nAnswer normally in Markdown. Use a complete triple-backtick openui fence when an interactive interface is useful or explicitly requested. Each fence is independent; include concise plain text when useful. Use the official Col root. Never output partial edit-only statements.",
    toolCalls: false, bindings: true, builtinFunctions: true, inlineMode: false, editMode: false,
    examples: ["\x60\x60\x60openui\n" + counterExample + "\n\x60\x60\x60"],
    additionalRules: [
      "Use only the listed components and functions. Do not use external resources, Query, Mutation, arbitrary JavaScript or unapproved actions. Do not fabricate URLs.",
      "Keep each program below 16384 characters. Prefer compact, useful interfaces; ordinary text answers do not need a UI.",
    ],
  });
  // In this pinned upstream version the generator's stock action section
  // advertises external navigation and implicit conversation submissions.
  // Replace only that section; keep upstream syntax and function guidance.
  const actionSection = /^## Action — Button Behavior[\s\S]*?(?=^## |$)/m;
  // Use an explicit next-heading delimiter rather than multiline end-of-line.
  const start = generated.indexOf("## Action — Button Behavior");
  if (start < 0 || !actionSection.test(generated)) throw new Error("OpenUI action prompt changed; review host action policy");
  const rest = generated.slice(start + "## Action — Button Behavior".length);
  const next = /\n## /.exec(rest);
  if (!next) throw new Error("OpenUI action section boundary changed");
  const end = start + "## Action — Button Behavior".length + next.index;
  return (generated.slice(0, start) + actionPolicy + "\n" + generated.slice(end))
    .replaceAll("@OpenUrl, ", "").replaceAll(", @OpenUrl", "");
}
