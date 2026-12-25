// D. Desk: the combined design. Decisions in full and in reading order (from the
// Brief), the dependency canvas in place of a blocked list (from the Map), and
// compact cards and on-demand detail (from the Board).
import { buildGraph, graphHtml, outsideGraph, wireGraph } from "../graph";
import { ago, esc, historyList, icon, mount, reference, type Model } from "../shared";
import { decisions, tally } from "./a";
import { card, selection } from "./b";

function render(model: Model, root: HTMLElement) {
  const graph = buildGraph(model);
  const loose = outsideGraph(model, graph);
  const group = (title: string, rows: typeof loose) => rows.length
    ? `<div class="rest-group"><h3>${title}<span class="count">${rows.length}</span></h3><ul class="cards">${rows.map((row) => card(row, model)).join("")}</ul></div>` : "";
  const done = loose.filter((row) => row.group === "done");
  const chained = [...graph.nodes.values()].filter((node) => node.type === "session").length;
  root.innerHTML = `<div class="desk">
    <div class="desk-head">
      ${model.snapshot.progress ? `<p class="lead">${esc(model.snapshot.progress)}</p>` : ""}
      ${tally(model, (name) => name === "you" ? "#you" : name === "blocked" ? "#chains" : "#rest")}
    </div>
    <div class="desk-grid">
      <div class="desk-main">
        <section id="you" aria-labelledby="you-title" tabindex="-1">
          <h2 id="you-title">Needs you<span class="count">${Math.max(model.asks.length, model.groups.you.length)}</span></h2>
          <div class="stack">${decisions(model)}</div>
        </section>
        <section class="canvas" id="chains" aria-labelledby="chains-title" tabindex="-1">
          <h2 id="chains-title">What waits on what<span class="count">${chained}</span></h2>
          ${graph.nodes.size ? `<p class="hint"><span class="hint-wide">Read left to right.</span><span class="hint-narrow">Read top to bottom.</span> Each arrow runs from what must happen first to what it unblocks. Select a box for its detail.</p>
          ${graphHtml(graph)}` : `<p class="calm">${icon("done")}No session waits on a decision or on other work.</p>`}
        </section>
        <section id="rest" aria-labelledby="rest-title" tabindex="-1">
          <h2 id="rest-title">Waiting on nothing<span class="count">${loose.length}</span></h2>
          ${group("Stuck on their own", loose.filter((row) => row.group === "blocked"))}
          ${group("Running", loose.filter((row) => row.group === "running"))}
          ${done.length || model.archived.length ? `<details class="finished" data-keep="done"><summary><h3>Finished<span class="count">${model.groups.done.length} of ${model.total}</span></h3></summary>
            <ul class="done-list">${done.map((row) => `<li>${icon("done")}<button type="button" class="link" data-select="s:${esc(row.session.id)}" data-key="done-${esc(row.session.id)}">${esc(row.session.name)}</button>${reference(row)}
              ${row.session.checkedAt ? `<span class="quiet">${ago(row.session.checkedAt, model.now)}</span>` : ""}</li>`).join("")}</ul>
            ${model.archived.length ? `<p class="quiet">${model.archived.length} archived: ${model.archived.map(({ session }) => esc(session.name)).join(", ")}</p>` : ""}</details>` : ""}
          ${loose.length ? "" : '<p class="calm">Every open session is part of a chain above.</p>'}
        </section>
      </div>
      <aside class="desk-rail" aria-label="History">
        <section class="rail-card"><h2>History</h2>${historyList(model, 6)}</section>
      </aside>
    </div>
    <div data-pane hidden></div>
  </div>`;
  const mark = wireGraph(root, graph);
  // Detail always opens on demand: the page reads top to bottom without a selection.
  selection(root, model, "(min-width: 0) and (max-width: 0)", mark);
  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-select^="q:"]') : null;
    if (!target) return;
    // A decision box in the canvas leads to its full card above, which is already on the page.
    event.stopPropagation();
    const ask = root.querySelector<HTMLElement>(`[data-ask="${CSS.escape(target.dataset.select!.slice(2))}"]`);
    mark(target.dataset.select!);
    ask?.setAttribute("tabindex", "-1");
    ask?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    ask?.focus({ preventScroll: true });
  }, true);
}

const bone = (name: string) => `<div class="bone bone-${name}"></div>`;
if (document.documentElement.dataset.variant === "d") mount({
  render,
  skeleton: `<div class="desk"><div class="desk-head">${bone("s")}${bone("s")}</div><div class="desk-grid"><div class="desk-main">${bone("l")}${bone("l")}${bone("m")}</div><div class="desk-rail">${bone("l")}</div></div></div>`,
});
