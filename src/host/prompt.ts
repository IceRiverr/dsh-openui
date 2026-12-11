import { nativeLibrary } from "../library/native.js";
import { programLimits } from "../program-limits.js";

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
  "Use explicit @Set or @Reset for local state. For follow-up use the native @ToAssistant(\"Explain this selection\", $name) or @ToAssistant(\"Submit choices\", {choice: $choice}). Context is optional and may be a scalar, array or object. Inside Form, the official field rules run before a send; include reactive bindings explicitly in context because named formState does not contain them. Prefer explicit actions. A button without an action proposes its label. All conversation actions show a separate host confirmation; cancel sends nothing. No other host actions are available.",
].join("\n\n");
export function buildOpenUIPrompt(): string {
  const generated = nativeLibrary.prompt({
    preamble: "DSH OpenUI local UI (experimental)\nAnswer normally in Markdown. Use a complete triple-backtick openui fence when an interactive interface is useful or explicitly requested. Each fence is independent; include concise plain text when useful. Use the official Col root. Never output partial edit-only statements.",
    toolCalls: false, bindings: true, builtinFunctions: true, inlineMode: false, editMode: false,
    examples: ["\x60\x60\x60openui\n" + counterExample + "\n\x60\x60\x60"],
    additionalRules: [
      "Use only the listed components and functions. Native Link is for a user-clicked http(s) URL from the user or a reliable source; never fabricate one. Do not automatically fetch external resources or use Query, Mutation, arbitrary JavaScript or unapproved actions.",
      `Keep each program within ${programLimits.characters} characters and ${programLimits.statements} statements. Split large inline arrays or expressions into named statements. Prefer compact interfaces; ordinary text answers do not need a UI.`,
      "Keep computed lists and repeated components small. Use @Take before @Each when displaying a subset of a list and avoid deeply nested loops.",
    ],
  });
  // In this pinned upstream version the generator's stock action section
  // advertises external navigation and implicit conversation submissions.
  // Replace only that section; keep upstream syntax and function guidance.
  // Use an explicit next-heading delimiter rather than multiline end-of-line.
  const start = generated.indexOf("## Action — Button Behavior");
  if (start < 0) throw new Error("OpenUI action prompt changed; review host action policy");
  const rest = generated.slice(start + "## Action — Button Behavior".length);
  const next = /\n## /.exec(rest);
  if (!next) throw new Error("OpenUI action section boundary changed");
  const end = start + "## Action — Button Behavior".length + next.index;
  return (generated.slice(0, start) + actionPolicy + "\n" + generated.slice(end))
    .replaceAll("@OpenUrl, ", "").replaceAll(", @OpenUrl", "");
}
