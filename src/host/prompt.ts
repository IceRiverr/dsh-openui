import { renderEstimate } from "../library/render-estimate.js";
import { nativeLibrary } from "../library/native.js";
import { programLimits } from "../program-limits.js";
import { quickActions } from "../library/quick-actions.js";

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
  "Use explicit @Set or @Reset for local state. For follow-up use the native @ToAssistant(\"Explain this selection\", $name) or @ToAssistant(\"Submit choices\", {choice: $choice}). Context is optional and may be a scalar, array or object. Inside Form, the official field rules run before a send; include reactive bindings explicitly in context because named formState does not contain them. Prefer explicit actions. A button without an action proposes its label. Model-authored conversation actions show a separate host confirmation; only the host quick actions below send immediately. Cancel sends nothing. No other host actions are available.",
].join("\n\n");
const quickActionPolicy = [
  "## Host quick actions",
  "The following prompts are host-owned. When the user asks for the demo catalog or to try one of these demos, render one Button per action with the exact prompt text inside @ToAssistant. For an action with a context schema, include exactly the listed keys and allowed values; actions without a schema must omit context. A user click sends the prompt immediately as a user message; never add other context or place it inside a Form. Do not invent trusted prompts; every other conversation action still needs host confirmation.",
  ...quickActions.map(action => {
    const line = `- ${action.label} — ${action.description}: @ToAssistant(${JSON.stringify(action.prompt)})`;
    if (action.context === undefined) return line;
    const context = Object.entries(action.context)
      .map(([key, values]) => `${key} ∈ [${values.map(value => JSON.stringify(value)).join(", ")}]`)
      .join("; ");
    return `${line}\n  context: { ${context} }`;
  }),
].join("\n");
export function buildOpenUIPrompt(): string {
  const generated = nativeLibrary.prompt({
    preamble: "DSH OpenUI local UI (experimental)\nAnswer normally in Markdown. Use a complete triple-backtick openui fence when an interactive interface is useful or explicitly requested. Each fence is independent; include concise plain text when useful. Use the official Col root. Never output partial edit-only statements.",
    toolCalls: false, bindings: true, builtinFunctions: true, inlineMode: false, editMode: false,
    examples: [counterExample, renderEstimate].map(code => "\x60\x60\x60openui\n" + code + "\n\x60\x60\x60"),
    additionalRules: [
      "For parameter exploration use one compact interactive panel: state assumptions and units, give meaningful defaults, compute the result locally from the same variables, and offer reset. Keep straightforward explanations in Markdown. Match the user’s language.",
      "When the user wants advice on their chosen values, finish with one clearly labeled @ToAssistant button. Keep its question constant and pass the current inputs and derived results as a small, flat context object with units in the keys. The review dialog lets the user save values locally, change controls and use the same button to compare two sets before sending. For that workflow use a single set of controls and tell the user to save only the FIRST set, adjust the controls, then reopen and tick comparison before confirming. Never tell the user to save twice. Do not duplicate the panel or simulate host submission.",
      "Use only the listed components and functions. Those signatures are the complete registered catalog: a name from another OpenUI library or an older docs example is unregistered and is dropped, not aliased. Native Link is for a user-clicked http(s) URL from the user or a reliable source; never fabricate one. Do not automatically fetch external resources or use Query, Mutation, arbitrary JavaScript or unapproved actions.",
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
  return (generated.slice(0, start) + actionPolicy + "\n\n" + quickActionPolicy + "\n" + generated.slice(end))
    .replaceAll("@OpenUrl, ", "").replaceAll(", @OpenUrl", "");
}
