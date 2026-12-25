// C. Map: the workstream as a dependency canvas.
import { buildGraph, graphHtml, outsideGraph, wireGraph } from "../graph";
import { badge, esc, groups, historyList, mount, reference, type Group, type Model } from "../shared";
import { tally } from "./a";
import { selection } from "./b";

function render(model: Model, root: HTMLElement) {
  const graph = buildGraph(model);
  const loose = outsideGraph(model, graph);
  const solo = (["blocked", "running", "done"] as Group[]).map((group) => {
    const rows = loose.filter((row) => row.group === group);
    if (!rows.length) return "";
    return `<div class="solo-group"><h3>${group === "blocked" ? "Stuck on their own" : groups[group]}<span class="count">${rows.length}</span></h3>
      <ul class="solo-list">${rows.map((row) => `<li><button type="button" class="solo k-${row.kind}" id="row-${esc(row.session.id)}" data-select="s:${esc(row.session.id)}" data-key="solo-${esc(row.session.id)}" aria-pressed="false">
        ${badge(row.kind)}<span class="solo-name">${esc(row.session.name)}</span>${reference(row)}</button></li>`).join("")}</ul></div>`;
  }).join("");
  root.innerHTML = `<div class="map">
    <div class="map-head">
      ${model.snapshot.progress ? `<p class="lead">${esc(model.snapshot.progress)}</p>` : ""}
      ${tally(model, (group) => group === "you" || group === "blocked" ? "#chains" : "#solo")}
    </div>
    <div class="map-grid">
      <div class="map-main">
        <section class="canvas" id="chains" aria-labelledby="chains-title" tabindex="-1">
          <h2 id="chains-title">What waits on what</h2>
          ${graph.nodes.size ? `<p class="hint"><span class="hint-wide">Read left to right.</span><span class="hint-narrow">Read top to bottom.</span> Each arrow runs from what must happen first to what it unblocks. Select a box for its detail.</p>
          ${graphHtml(graph)}` : `<p class="quiet">No session waits on a decision or on other work.</p>`}
        </section>
        <section class="solo-section" id="solo" aria-labelledby="solo-title" tabindex="-1">
          <h2 id="solo-title">Waiting on nothing</h2>
          ${solo || '<p class="quiet">Every session is part of a chain above.</p>'}
        </section>
      </div>
      <aside class="map-side">
        <section class="pane" aria-label="Selected item" data-pane></section>
        <section class="map-history" aria-labelledby="history-title"><h2 id="history-title">History</h2>${historyList(model, 5)}</section>
      </aside>
    </div>
  </div>`;
  const mark = wireGraph(root, graph);
  const first = model.asks[0] ? "q:" + model.asks[0].ask.id : graph.layers[0]?.[0]?.key ?? "s:" + model.rows[0].session.id;
  selection(root, model, "(min-width: 64rem)", mark)(first, false);
}

const bone = (name: string) => `<div class="bone bone-${name}"></div>`;
if (document.documentElement.dataset.variant === "c") mount({
  render,
  skeleton: `<div class="map">${bone("s")}<div class="map-grid"><div class="map-main">${bone("xl")}${bone("m")}</div><div class="map-side">${bone("l")}</div></div></div>`,
});
