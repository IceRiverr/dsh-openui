import { minimalLibrary } from "../library/minimal.js";

// Component signatures come from the same definitions used by the renderer.
// The stock OpenUI prompt advertises external actions and a different fence
// name, so only reuse its component specification for this restricted host.
export function buildOpenUIPrompt(): string {
  const spec = minimalLibrary.toSpec();
  const signatures = Object.values(spec.components).map(c => `- ${c.signature}: ${c.description ?? ""}`).join("\n");
  return [
    "DSH OpenUI local UI (experimental)",
    "Answer normally in Markdown. When the user explicitly requests an interactive UI, you may include a complete program in a triple-backtick openui fence. Each fence is independent. Include a short plain-text explanation so the answer remains useful without the plugin.",
    "Use only the following components, with positional arguments in the exact order shown:",
    signatures,
    "One assignment per line. First write root = Stack([...]). Use named references and forward references; every component must be reachable from root. Use quoted strings, booleans, numbers, arrays and arithmetic or ternary expressions. Declare reactive defaults as $name = value. Bind Slider and Checkbox directly to declared state.",
    "Every Button must explicitly use @Set($name, expression) or @Reset($name). These are local actions only. Do not emit Query, Mutation, @Run, @ToAssistant, @OpenUrl, external resources, arbitrary JavaScript, or any host action. Do not claim UI interaction sends a message. Keep the program below 16384 characters.",
    "Example:",
    "\x60\x60\x60openui",
    'root = Stack([Title("Counter"), readout, increment, reset])',
    '$count = 0',
    'readout = Text("Count: " + $count)',
    'increment = Button("Increment", @Set($count, $count + 1))',
    'reset = Button("Reset", @Reset($count))',
    "\x60\x60\x60",
  ].join("\n");
}
