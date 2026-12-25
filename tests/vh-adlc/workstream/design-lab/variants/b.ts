// B. Board: four lanes by what the work needs, with a detail pane beside them.
import { ago, askCard, badge, detailPane, esc, groups, historyList, icon, kinds, mount, reference, sessionDetail, strip, type Group, type Model, type Row } from "../shared";

export function card(row: Row, model: Model) {
  const { session } = row;
  const line = row.asks[0]?.title ?? session.activity;
  const facts = [
    row.asks.length ? `${row.asks.length === 1 ? "1 question" : row.asks.length + " questions"} for you` : "",
    row.kind !== "you" && row.waits.length ? "waits on " + row.waits.map(({ label }) => esc(label)).join(", ") : "",
    row.unblocks.length ? "unblocks " + row.unblocks.length : "",
  ].filter(Boolean).join(" · ");
  return `<li><button type="button" class="card k-${row.kind}" id="row-${esc(session.id)}" data-select="s:${esc(session.id)}" data-key="card-${esc(session.id)}" aria-pressed="false">
    <span class="card-top">${badge(row.kind)}${reference(row)}</span>
    <span class="card-name">${esc(session.name)}</span>
    ${row.kind === "done" ? "" : `<span class="card-line">${esc(line)}</span>`}
    ${facts ? `<span class="card-facts">${facts}</span>` : ""}
    ${row.kind === "done" ? "" : `<span class="card-age${row.checkedLate || !session.checkedAt ? " late" : ""}">${
      row.checkedLate || !session.checkedAt ? icon("late") : ""}${session.checkedAt ? "checked " + ago(session.checkedAt, model.now) : "never checked"}</span>`}
  </button></li>`;
}

export function lanes(model: Model, order: Group[] = ["you", "blocked", "running", "done"]) {
  return order.map((group) => {
    const rows = model.groups[group];
    const kind = group === "running" ? "running" : group;
    return `<section class="lane k-${kind}" aria-labelledby="lane-${group}">
      <h2 id="lane-${group}">${icon(kinds[kind].icon)}${groups[group]}<span class="count">${rows.length}</span></h2>
      ${rows.length ? `<ul class="cards">${rows.map((row) => card(row, model)).join("")}</ul>` : `<p class="lane-empty">None</p>`}
      ${group === "done" && model.archived.length ? `<p class="lane-empty">${model.archived.length} archived</p>` : ""}
    </section>`;
  }).join("");
}

/** Wires selection: a card or a waiting-on chip shows that session in the pane. */
export function selection(root: HTMLElement, model: Model, wide: string, onSelect?: (key: string) => void) {
  const pane = detailPane(root, wide);
  const detail = (key: string) => {
    if (key.startsWith("q:")) {
      const found = model.asks.find(({ ask }) => "q:" + ask.id === key);
      return found ? askCard(found.ask, found.row, model) : "";
    }
    if (key.startsWith("x:")) {
      const waiting = model.rows.filter(({ waits }) => waits.some(({ id, row, ask }) => !row && !ask && "x:" + id === key));
      return `<article class="detail"><p class="detail-top"><span class="badge k-outside">${icon("outside")}Outside this workstream</span></p>
        <h3 class="detail-title">${esc(waiting[0]?.waits.find(({ id }) => "x:" + id === key)?.label ?? "")}</h3>
        <p class="detail-activity">Nobody in this workstream can clear this. It holds up ${waiting.map(({ session }) => esc(session.name)).join(", ")}.</p></article>`;
    }
    const row = model.byId.get(key.slice(2));
    return row ? sessionDetail(row, model) : "";
  };
  const select = (key: string, userAction: boolean) => {
    const html = detail(key);
    if (!html) return;
    for (const button of root.querySelectorAll<HTMLElement>("button[data-select]")) button.setAttribute("aria-pressed", String(button.dataset.select === key));
    onSelect?.(key);
    pane.show(html, userAction);
  };
  const pick = (event: Event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-select]") : null;
    if (!target) return;
    if (target instanceof HTMLAnchorElement) {
      // On a narrow screen the chip is a plain link to the row. Beside a pane it selects instead.
      if (!pane.isWide()) {
        (document.getElementById("sheet") as HTMLDialogElement).close();
        event.preventDefault();
        const row = document.getElementById("row-" + target.dataset.select!.slice(2));
        row?.scrollIntoView({ block: "center" });
        row?.focus({ preventScroll: true });
        return;
      }
      event.preventDefault();
    }
    select(target.dataset.select!, true);
  };
  root.addEventListener("click", pick);
  document.getElementById("sheet")!.onclick = pick;
  return select;
}

export const firstKey = (model: Model) => {
  const row = model.groups.you[0] ?? model.groups.blocked[0] ?? model.groups.running[0] ?? model.rows[0];
  return "s:" + row.session.id;
};

function render(model: Model, root: HTMLElement) {
  root.innerHTML = `<div class="board">
    <section class="pulse" aria-label="Summary">
      ${model.snapshot.progress ? `<p class="lead">${esc(model.snapshot.progress)}</p>` : ""}
      ${strip(model)}
    </section>
    <div class="board-grid">
      <div class="lanes">${lanes(model)}</div>
      <aside class="pane" aria-label="Selected session" data-pane></aside>
    </div>
    <section class="board-history" aria-labelledby="history-title"><h2 id="history-title">History</h2><div class="history-columns">${historyList(model, 9)}</div></section>
  </div>`;
  selection(root, model, "(min-width: 76rem)")(firstKey(model), false);
}

const bone = (name: string) => `<div class="bone bone-${name}"></div>`;
if (document.documentElement.dataset.variant === "b") mount({
  render,
  skeleton: `<div class="board">${bone("s")}<div class="board-grid"><div class="lanes">${bone("lane").repeat(4)}</div><div class="pane">${bone("lane")}</div></div></div>`,
});
