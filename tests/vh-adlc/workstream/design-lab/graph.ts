// The dependency canvas used by the Map and the Desk. Nodes are real buttons in
// columns; the arrows are an SVG drawn from the measured button positions, so
// the same markup works left to right on a wide screen and top to bottom on a
// phone. Each arrow runs from what must happen first to what it unblocks.
import { esc, icon, kinds, reference, type Model, type Row } from "./shared";
import type { Question } from "../../../../plugins/vh-adlc/scripts/workstream/ledger";

export type GraphNode = { key: string; layer: number; before: GraphNode[]; after: GraphNode[] } &
  ({ type: "session"; row: Row } | { type: "ask"; ask: Question } | { type: "outside"; label: string });

export function buildGraph(model: Model) {
  const nodes = new Map<string, GraphNode>();
  const node = (key: string, make: () => Record<string, unknown>) => {
    if (!nodes.has(key)) nodes.set(key, { key, layer: 0, before: [], after: [], ...make() } as GraphNode);
    return nodes.get(key)!;
  };
  const edge = (from: GraphNode, to: GraphNode) => {
    if (from === to || to.before.includes(from)) return;
    to.before.push(from);
    from.after.push(to);
  };
  // Decisions first, so they lead the first column in the order they were asked.
  for (const { ask, row } of model.asks) {
    const from = node("q:" + ask.id, () => ({ type: "ask", ask }));
    if (row) edge(from, node("s:" + row.session.id, () => ({ type: "session", row })));
  }
  for (const row of model.rows) {
    if (row.archived || !row.waits.length) continue;
    const to = node("s:" + row.session.id, () => ({ type: "session", row }));
    for (const wait of row.waits) {
      edge(wait.ask ? node("q:" + wait.ask.id, () => ({ type: "ask", ask: wait.ask }))
        : wait.row ? node("s:" + wait.row.session.id, () => ({ type: "session", row: wait.row }))
        : node("x:" + wait.id, () => ({ type: "outside", label: wait.label })), to);
    }
  }
  // Longest path from the left. A cycle in the report cannot loop: a node already on the path keeps its column.
  const depth = (current: GraphNode, path: Set<GraphNode>): number => {
    if (path.has(current)) return 0;
    path.add(current);
    const value = current.before.length ? 1 + Math.max(...current.before.map((previous) => depth(previous, path))) : 0;
    path.delete(current);
    return value;
  };
  for (const current of nodes.values()) current.layer = depth(current, new Set());
  // Work that waits on nothing sits right before what it unblocks, which keeps its arrow short.
  for (const current of nodes.values()) {
    if (current.type === "session" && !current.before.length && current.after.length) {
      current.layer = Math.min(...current.after.map(({ layer }) => layer)) - 1;
    }
  }
  const layers: GraphNode[][] = [];
  for (const current of nodes.values()) (layers[current.layer] ??= []).push(current);
  // Order each column by where its predecessors sit, so chains stay on one line where they can.
  const position = new Map<GraphNode, number>();
  layers.forEach((layer, index) => {
    if (index) layer.sort((a, b) => mean(a) - mean(b));
    layer.forEach((current, row) => position.set(current, row));
  });
  function mean(current: GraphNode) {
    const placed = current.before.filter((previous) => position.has(previous));
    return placed.length ? placed.reduce((sum, previous) => sum + position.get(previous)!, 0) / placed.length : Number.MAX_SAFE_INTEGER;
  }
  return { nodes, layers: layers.filter(Boolean) };
}

function nodeButton(current: GraphNode) {
  const relation = [
    current.before.length ? "waits on " + current.before.length : "",
    current.after.length ? "unblocks " + current.after.length : "",
  ].filter(Boolean).join(" · ");
  const [kind, glyph, label, title, ref] = current.type === "ask"
    ? ["you", "you", "Your decision", current.ask.title, ""]
    : current.type === "outside" ? ["outside", "outside", "Outside this workstream", current.label, ""]
    : [current.row.kind, kinds[current.row.kind].icon, kinds[current.row.kind].label, current.row.session.name, reference(current.row)];
  const id = current.type === "session" ? ` id="row-${esc(current.row.session.id)}"` : "";
  return `<li><button type="button" class="node k-${kind} node-${current.type}"${id} data-node="${esc(current.key)}" data-select="${esc(current.key)}" data-key="node-${esc(current.key)}" aria-pressed="false">
    <span class="node-kind">${icon(glyph)}${label}${ref}</span>
    <span class="node-title">${esc(title)}</span>
    ${relation ? `<span class="node-relation">${relation}</span>` : ""}
  </button></li>`;
}

export function graphHtml(graph: ReturnType<typeof buildGraph>) {
  if (!graph.nodes.size) return "";
  return `<div class="graph" data-graph>
    <svg class="edges" aria-hidden="true" focusable="false"></svg>
    ${graph.layers.map((layer, index) => `<ol class="layer" aria-label="Step ${index + 1} of ${graph.layers.length}">${layer.map(nodeButton).join("")}</ol>`).join("")}
  </div>`;
}

/** Draws the arrows and keeps them in place when the canvas resizes. Returns a function that marks a selection. */
export function wireGraph(root: HTMLElement, graph: ReturnType<typeof buildGraph>) {
  const canvas = root.querySelector<HTMLElement>("[data-graph]");
  if (!canvas) return () => {};
  const svg = canvas.querySelector<SVGSVGElement>("svg.edges")!;
  const element = new Map([...canvas.querySelectorAll<HTMLElement>("[data-node]")].map((button) => [button.dataset.node!, button]));
  let selected = "";

  function draw() {
    const box = canvas!.getBoundingClientRect();
    const vertical = getComputedStyle(canvas!).flexDirection === "column";
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    let lane = 0;
    let markup = "";
    for (const to of graph.nodes.values()) {
      for (const from of to.before) {
        const a = element.get(from.key)!.getBoundingClientRect();
        const b = element.get(to.key)!.getBoundingClientRect();
        const y2 = b.top - box.top + b.height / 2;
        const x2 = b.left - box.left;
        let path: string;
        if (vertical) {
          // On a phone the arrows run down a margin on the left, like a branch graph.
          const y1 = a.top - box.top + a.height / 2;
          const x = Math.max(3, x2 - 10 - (lane++ % 3) * 7);
          path = `M${x2} ${y1}H${x + 6}Q${x} ${y1} ${x} ${y1 + 6}V${y2 - 6}Q${x} ${y2} ${x + 6} ${y2}H${x2 - 1}`;
        } else {
          const x1 = a.right - box.left;
          const y1 = a.top - box.top + a.height / 2;
          const bend = Math.max(18, (x2 - x1) / 2);
          path = `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2 - 1} ${y2}`;
        }
        const state = from.type === "ask" ? " edge-you" : from.type === "session" && from.row.kind === "done" ? " edge-done" : "";
        const hot = selected && (from.key === selected || to.key === selected) ? " edge-hot" : "";
        markup += `<path class="edge${state}${hot}" d="${path}"/><path class="edge-head${state}${hot}" d="M${x2} ${y2}l-7-4v8z"/>`;
      }
    }
    svg.innerHTML = markup;
  }
  new ResizeObserver(draw).observe(canvas);
  draw();
  return (key: string) => {
    selected = key;
    for (const [id, button] of element) button.setAttribute("aria-pressed", String(id === key));
    draw();
  };
}

/** Sessions that take no part in any chain. */
export const outsideGraph = (model: Model, graph: ReturnType<typeof buildGraph>) =>
  model.rows.filter((row) => !row.archived && !graph.nodes.has("s:" + row.session.id));
