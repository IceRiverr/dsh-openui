import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { library as officialLibrary, ThemeProvider } from "@openuidev/intelligent-ui-library";

const Title = defineComponent({
  name: "Title", description: "A heading", props: z.object({ text: z.string() }),
  component: ({ props }) => <h2>{props.text}</h2>,
});
const Text = defineComponent({
  name: "Text", description: "A paragraph", props: z.object({ text: z.string() }),
  component: ({ props }) => <p>{props.text}</p>,
});
// Use the public library definitions, not copies of their controls or state runtime.
// Keep the allowlist explicit; the full official library is not the DSH library.
function official(name: string) {
  const component = officialLibrary.components[name];
  if (!component) throw new Error("Missing official component: " + name);
  return component;
}
const Button = { ...official("Button"), description: "Button with explicit local @Set/@Reset or user-confirmed @ToAssistant follow-up." };
const Slider = official("Slider");
const Checkbox = official("Checkbox");

const Stack = defineComponent({
  name: "Stack", description: "A vertical group",
  props: z.object({ children: z.array(z.union([Title.ref, Text.ref, Button.ref, Slider.ref, Checkbox.ref])) }),
  component: ({ props, renderNode }) => <ThemeProvider><section className="preview-stack" style={{ display: "grid", gap: 8, minWidth: 0 }}>{renderNode(props.children)}</section></ThemeProvider>,
});
export const minimalLibrary = createLibrary({ root: "Stack", components: [Stack, Title, Text, Button, Slider, Checkbox] });
export const minimalProgram = 'root = Stack([title, body])\ntitle = Title("Hello, OpenUI")\nbody = Text("Rendered by the official runtime.")\n';
