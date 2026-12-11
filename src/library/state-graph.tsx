import { defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";

const NodeSchema = z.object({
  id: z.string().max(40),
  label: z.string().max(40),
  description: z.string().max(40).optional(),
});
const EdgeSchema = z.object({
  from: z.string().max(40),
  to: z.string().max(40),
  label: z.string().max(24).optional(),
});

type GraphNode = z.infer<typeof NodeSchema>;
type GraphEdge = z.infer<typeof EdgeSchema>;

const RADIUS = 32;
const COLUMN = 160;
const ROW = 115;
const PADDING = 75;
const ACCENT = "var(--openui-intelligent-chart-1, #0285ff)";
const SOFT = `color-mix(in srgb, ${ACCENT} 14%, transparent)`;
const SURFACE = "var(--openui-intelligent-surface, rgba(127, 127, 127, 0.08))";
const BORDER = "var(--openui-intelligent-faint, rgba(127, 127, 127, 0.35))";
const MUTED = "var(--openui-intelligent-muted, currentColor)";

type Point = { x: number; y: number };
type Layout = { width: number; height: number; positions: Map<string, Point> };

/** Layered left-to-right layout from the first node; back edges do not move columns. */
function layout(nodes: GraphNode[], edges: GraphEdge[]): Layout {
  const ids = new Set(nodes.map(node => node.id));
  const depths = new Map<string, number>();
  const root = nodes[0]?.id;
  if (root) {
    depths.set(root, 0);
    const queue = [root];
    while (queue.length > 0) {
      const current = queue.shift()!;
      const depth = depths.get(current) ?? 0;
      for (const edge of edges) {
        if (edge.from !== current || edge.from === edge.to || !ids.has(edge.to)) continue;
        if (!depths.has(edge.to)) {
          depths.set(edge.to, depth + 1);
          queue.push(edge.to);
        }
      }
    }
  }
  const reachableDepth = Math.max(0, ...depths.values());
  for (const node of nodes) if (!depths.has(node.id)) depths.set(node.id, reachableDepth + 1);

  const layers = new Map<number, GraphNode[]>();
  for (const node of nodes) {
    const depth = depths.get(node.id) ?? 0;
    const layer = layers.get(depth) ?? [];
    layer.push(node);
    layers.set(depth, layer);
  }
  const ordered = [...layers.entries()].sort(([a], [b]) => a - b).map(([, layer]) => layer);
  const tallest = Math.max(1, ...ordered.map(layer => layer.length));
  const width = Math.max(360, PADDING * 2 + Math.max(0, ordered.length - 1) * COLUMN);
  const height = Math.max(240, PADDING * 2 + (tallest - 1) * ROW);
  const positions = new Map<string, Point>();
  ordered.forEach((layer, column) => {
    const top = (height - (layer.length - 1) * ROW) / 2;
    layer.forEach((node, index) => positions.set(node.id, { x: PADDING + column * COLUMN, y: top + index * ROW }));
  });
  return { width, height, positions };
}

const round = (value: number) => Math.round(value * 10) / 10;

function edgePath(from: Point, to: Point, offset: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const px = -uy;
  const py = ux;
  const start = { x: from.x + ux * (RADIUS + 4), y: from.y + uy * (RADIUS + 4) };
  const tip = { x: to.x - ux * (RADIUS + 2), y: to.y - uy * (RADIUS + 2) };
  const base = { x: tip.x - ux * 10, y: tip.y - uy * 10 };
  const control = {
    x: (start.x + base.x) / 2 + px * offset,
    y: (start.y + base.y) / 2 + py * offset,
  };
  return {
    path: `M ${round(start.x)} ${round(start.y)} Q ${round(control.x)} ${round(control.y)} ${round(base.x)} ${round(base.y)}`,
    head: [
      `${round(tip.x)},${round(tip.y)}`,
      `${round(base.x + px * 5)},${round(base.y + py * 5)}`,
      `${round(base.x - px * 5)},${round(base.y - py * 5)}`,
    ].join(" "),
    label: {
      x: (start.x + 2 * control.x + base.x) / 4,
      y: (start.y + 2 * control.y + base.y) / 4 - 5,
    },
  };
}

function StateGraphView({ nodes, edges, active, showAll = false }: {
  nodes: GraphNode[]; edges: GraphEdge[]; active: string; showAll?: boolean;
}) {
  const { width, height, positions } = layout(nodes, edges);
  return <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="State machine graph"
    style={{ display: "block", width: "100%", height: "auto", maxWidth: 640, marginInline: "auto", overflow: "visible" }}>
    <g aria-hidden="true">
      {edges.map((edge, index) => {
        const from = positions.get(edge.from);
        const to = positions.get(edge.to);
        if (!from || !to || edge.from === edge.to) return null;
        const emphasis = edge.from === active;
        const visible = showAll || emphasis;
        const opacity = !visible ? 0 : emphasis ? 1 : 0.3;
        const geometry = edgePath(from, to, edge.from < edge.to ? 26 : -26);
        return <g key={`edge-${index}`}>
          <path d={geometry.path} fill="none" stroke={emphasis ? ACCENT : MUTED}
            strokeWidth={emphasis ? 2.5 : 1.5} opacity={opacity} strokeLinecap="round"/>
          <polygon points={geometry.head} fill={emphasis ? ACCENT : MUTED} opacity={opacity}/>
          {edge.label && emphasis && <text x={geometry.label.x} y={geometry.label.y} textAnchor="middle"
            fontSize={11} fill={MUTED} opacity={emphasis ? 1 : 0.7}>{edge.label}</text>}
        </g>;
      })}
    </g>
    <g>
      {nodes.map(node => {
        const point = positions.get(node.id);
        if (!point) return null;
        const current = node.id === active;
        return <g key={node.id}>
          {current && <circle cx={point.x} cy={point.y} r={RADIUS + 8} fill={ACCENT} opacity={0.2}/>}
          <circle cx={point.x} cy={point.y} r={RADIUS} fill={current ? SOFT : SURFACE}
            stroke={current ? ACCENT : BORDER} strokeWidth={current ? 3 : 1.5} data-active={current ? "true" : "false"}/>
          <text x={point.x} y={point.y + 5} textAnchor="middle" fontSize={15} fontWeight={600}
            fill="currentColor">{node.label}</text>
          {node.description && <text x={point.x} y={point.y + 23} textAnchor="middle" fontSize={11}
            fill={MUTED}>{node.description}</text>}
        </g>;
      })}
    </g>
  </svg>;
}

/** Host-provided state machine graph: model supplies nodes and edges, the component lays them out. */
export const StateGraph = defineComponent({
  name: "StateGraph",
  description: "Responsive state machine graph. List the initial state first; supply nodes and edges once, then bind active to a $variable. No coordinates are needed.",
  props: z.object({
    nodes: z.array(NodeSchema).max(32),
    edges: z.array(EdgeSchema).max(64),
    active: z.string().max(40),
    showAll: z.boolean().optional(),
  }),
  component: ({ props }) => <StateGraphView nodes={props.nodes} edges={props.edges} active={props.active} showAll={props.showAll}/>,
});




