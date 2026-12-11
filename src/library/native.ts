import { createLibrary } from "@openuidev/react-lang";
import { library as upstream } from "@openuidev/intelligent-ui-library";
import { StateGraph } from "./state-graph.js";

// Transitional review exclusions, not a permanent custom component taxonomy.
// Preserve official definitions, names, schemas and functions verbatim.
export const pendingReview = new Set([
  "Image", "YouTube", "HtmlView", // automatic external media or executable pages
]);
const upstreamComponents = Object.values(upstream.components).filter(c => !pendingReview.has(c.name));
const components = [...upstreamComponents, StateGraph];
const names = new Set(components.map(c => c.name));
const componentGroups = [
  ...(upstream.componentGroups?.map(group => ({
    name: group.name,
    components: group.components.filter(name => names.has(name)),
    ...(group.name === "Layout" ? { notes: group.notes } : {}),
  })).filter(group => group.components.length > 0) ?? []),
  {
    name: "State",
    components: ["StateGraph"],
    notes: ["Use StateGraph(nodes, edges, active, showAll) for state machines; bind active to a $variable and keep coordinates out of the program."],
  },
];

export const nativeLibrary = createLibrary({
  root: "Col",
  components,
  functions: Object.values(upstream.functions ?? {}),
  componentGroups,
});
export const nativeProgram = 'root = Col([title, body])\ntitle = Title("Hello, OpenUI")\nbody = Text("Rendered by the official runtime.")\n';
