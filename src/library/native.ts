import { createLibrary } from "@openuidev/react-lang";
import { library as upstream } from "@openuidev/intelligent-ui-library";

// Transitional review exclusions, not a permanent custom component taxonomy.
// Preserve official definitions, names, schemas and functions verbatim.
export const pendingReview = new Set([
  "Image", "YouTube", "Link", "HtmlView", // external resources / execution
  "Form", // native formState admission is the next integration task
  "Svg", "G", "Circle", "Ellipse", "Rect", "Line", "Path", "Polyline", "Polygon", "SvgText", // resource review
]);
const components = Object.values(upstream.components).filter(c => !pendingReview.has(c.name));
const names = new Set(components.map(c => c.name));
const componentGroups = upstream.componentGroups?.map(group => ({
  name: group.name,
  components: group.components.filter(name => names.has(name)),
  ...(group.name === "Layout" ? { notes: group.notes } : {}),
})).filter(group => group.components.length > 0);

export const nativeLibrary = createLibrary({
  root: "Col",
  components,
  functions: Object.values(upstream.functions ?? {}),
  componentGroups,
});
export const nativeProgram = 'root = Col([title, body])\ntitle = Title("Hello, OpenUI")\nbody = Text("Rendered by the official runtime.")\n';
