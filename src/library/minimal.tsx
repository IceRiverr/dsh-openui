import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";

const Title = defineComponent({
  name: "Title", description: "A heading", props: z.object({ text: z.string() }),
  component: ({ props }) => <h2>{props.text}</h2>,
});
const Text = defineComponent({
  name: "Text", description: "A paragraph", props: z.object({ text: z.string() }),
  component: ({ props }) => <p>{props.text}</p>,
});
const Stack = defineComponent({
  name: "Stack", description: "A vertical group",
  props: z.object({ children: z.array(z.union([Title.ref, Text.ref])) }),
  component: ({ props, renderNode }) => <section className="preview-stack">{renderNode(props.children)}</section>,
});
export const minimalLibrary = createLibrary({ root: "Stack", components: [Stack, Title, Text] });
export const minimalProgram = 'root = Stack([title, body])\ntitle = Title("Hello, OpenUI")\nbody = Text("Rendered by the official runtime.")\n';
