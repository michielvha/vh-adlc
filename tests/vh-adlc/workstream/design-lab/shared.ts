// Shared by the three variants: the read loop, the view model and the parts
// every design shows the same way (decision cards, history, state labels).
// Types and state names come from the shipped ledger and reader.
import { sessionStates, type Outcome, type Question, type Session, type Snapshot } from "../../../../plugins/vh-adlc/scripts/workstream/ledger";
import type { DashboardView } from "../../../../plugins/vh-adlc/scripts/workstream/reader";

export type Kind = "you" | "blocked" | "failed" | "unknown" | "running" | "done";
export type Group = "you" | "blocked" | "running" | "done";
export type Wait = { id: string; label: string; row?: Row; ask?: Question };
export type Row = {
  session: Session; kind: Kind; group: Group; asks: Question[]; waits: Wait[]; unblocks: Row[];
  decisions: Outcome[]; archived: boolean; checkedLate: boolean;
};
export type Model = {
  view: DashboardView; snapshot: Snapshot; now: number; rows: Row[]; byId: Map<string, Row>;
  groups: Record<Group, Row[]>; archived: Row[]; asks: { ask: Question; row?: Row }[]; unconfirmed: Question[];
  history: Outcome[]; total: number;
};

export const kinds: Record<Kind, { label: string; icon: string }> = {
  you: { label: sessionStates.attention, icon: "you" },
  blocked: { label: sessionStates.blocked, icon: "blocked" },
  failed: { label: sessionStates.failed, icon: "failed" },
  unknown: { label: sessionStates.unknown, icon: "unknown" },
  running: { label: sessionStates.active, icon: "running" },
  done: { label: sessionStates.done, icon: "done" },
};
export const groups: Record<Group, string> = { you: "Needs you", blocked: "Blocked", running: "Running", done: "Finished" };

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Every report-controlled field is rendered as inert text. */
export const esc = (value: string | number) => String(value).replace(/[&<>"']/g, (character) => entities[character]);

const paths: Record<string, string> = {
  you: '<path d="M2.5 3h11v8H8.2L5 13.6V11H2.5z"/><path d="M8 5.2v2.6M8 9.3v.2"/>',
  blocked: '<circle cx="8" cy="8" r="5.6"/><path d="M5.4 8h5.2"/>',
  failed: '<circle cx="8" cy="8" r="5.6"/><path d="m6 6 4 4m0-4-4 4"/>',
  unknown: '<circle cx="8" cy="8" r="5.6" stroke-dasharray="2.2 1.8"/><path d="M6.7 6.6a1.4 1.4 0 1 1 2 1.3c-.5.3-.7.6-.7 1.1M8 10.7v.2"/>',
  running: '<circle cx="8" cy="8" r="5.6"/><path d="m6.9 5.7 3.4 2.3-3.4 2.3z" fill="currentColor"/>',
  done: '<circle cx="8" cy="8" r="5.6"/><path d="m5.4 8.2 1.8 1.8 3.4-3.7"/>',
  built: '<path d="M8 10V3.2M5.4 5.8 8 3.2l2.6 2.6M3 10.2v2.6h10v-2.6"/>',
  decision: '<path d="m8 2.4 5.6 5.6L8 13.6 2.4 8z"/><path d="m6.3 8.1 1.2 1.2 2.2-2.4"/>',
  outside: '<rect x="2.6" y="2.6" width="10.8" height="10.8" rx="2" stroke-dasharray="2.2 1.8"/><path d="M6 10 10 6M7 6h3v3"/>',
  clock: '<circle cx="8" cy="8" r="5.6"/><path d="M8 4.9V8l2 1.3"/>',
  late: '<path d="M8 2.6 14 13H2z"/><path d="M8 6.6v2.8M8 11v.2"/>',
  arrow: '<path d="M3 8h9.5M9 4.5 12.5 8 9 11.5"/>',
};
export const icon = (name: string) => `<svg class="i" viewBox="0 0 16 16" aria-hidden="true">${paths[name]}</svg>`;
export const badge = (kind: Kind) => `<span class="badge k-${kind}">${icon(kinds[kind].icon)}${kinds[kind].label}</span>`;

const absolute = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const dayLabel = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const clock = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function ago(iso: string, now: number) {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  const label = minutes < 1 ? "just now" : minutes < 60 ? minutes + " min ago"
    : minutes < 60 * 36 ? Math.round(minutes / 60) + " h ago" : Math.round(minutes / 1440) + " days ago";
  return `<time datetime="${esc(iso)}" title="${esc(absolute.format(new Date(iso)))}">${label}</time>`;
}

export function buildModel(view: DashboardView & { snapshot: Snapshot }, now = Date.now()): Model {
  const { snapshot } = view;
  const open = (snapshot.asks ?? []).filter(({ status }) => status === undefined || status === "open");
  const published = Date.parse(snapshot.publishedAt);
  const rows: Row[] = snapshot.sessions.map((session) => {
    const asks = open.filter(({ sessionId }) => sessionId === session.id);
    const kind: Kind = asks.length || session.state === "attention" ? "you"
      : session.state === "active" ? "running" : session.state;
    const group: Group = kind === "failed" || kind === "unknown" ? "blocked" : kind;
    return {
      session, kind, group, asks, waits: [], unblocks: [], archived: session.archived === true,
      decisions: (snapshot.outcomes ?? []).filter(({ kind, sessionId }) => kind === "decision" && sessionId === session.id),
      // A row checked long before the snapshot was published is older news than the page date suggests.
      checkedLate: session.checkedAt !== null && kind !== "done" && published - Date.parse(session.checkedAt) > 30 * 60_000,
    };
  });
  const byId = new Map(rows.map((row) => [row.session.id, row]));
  for (const row of rows) {
    const seen = new Set<string>();
    for (const { id, label } of row.session.blockers) {
      const ask = open.find((question) => question.id === id);
      const blocker = byId.get(id);
      if (ask) seen.add(ask.id);
      row.waits.push({ id, label, ...(blocker ? { row: blocker } : {}), ...(ask ? { ask } : {}) });
      if (blocker && !blocker.unblocks.includes(row)) blocker.unblocks.push(row);
    }
    for (const ask of row.asks) if (!seen.has(ask.id)) row.waits.push({ id: ask.id, label: ask.title, ask });
  }
  const live = rows.filter(({ archived }) => !archived);
  const pick = (group: Group) => live.filter((row) => row.group === group);
  return {
    view, snapshot, now, rows, byId, total: live.length,
    groups: { you: pick("you"), blocked: pick("blocked"), running: pick("running"), done: pick("done") },
    archived: rows.filter(({ archived }) => archived),
    asks: open.map((ask) => ({ ask, row: ask.sessionId ? byId.get(ask.sessionId) : undefined })),
    unconfirmed: (snapshot.asks ?? []).filter(({ status, delivery }) => status === "answered" && delivery !== "confirmed"),
    history: [...(snapshot.outcomes ?? [])].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)),
  };
}

export const reference = ({ session }: Row) => session.reference
  ? `<span class="ref" title="${session.reference.kind === "issue" ? "Issue" : "Pull request"}, ${session.reference.state}">#${session.reference.number}</span>` : "";

export function meta(row: Row, now: number) {
  const { host, harness, checkedAt } = row.session;
  const checked = checkedAt
    ? `<span class="${row.checkedLate ? "late" : ""}">${row.checkedLate ? icon("late") : ""}checked ${ago(checkedAt, now)}</span>`
    : `<span class="late">${icon("late")}never checked</span>`;
  return `<p class="meta"><span>${esc(harness)} on ${esc(host)}</span>${checked}</p>`;
}

/** The chips that say what a session waits on. A chip for work in this workstream links to it. */
export function waitChips(row: Row, link: (target: Row) => string) {
  return row.waits.map((wait) => {
    if (wait.ask) return `<span class="chip k-you">${icon("you")}Your decision<span class="sr">: ${esc(wait.ask.title)}</span></span>`;
    if (wait.row) return `<a class="chip k-${wait.row.kind}" href="${link(wait.row)}" data-select="s:${esc(wait.row.session.id)}">${icon(kinds[wait.row.kind].icon)}<span>${esc(wait.label)}</span><span class="chip-state">${kinds[wait.row.kind].label}</span></a>`;
    return `<span class="chip k-outside">${icon("outside")}<span>${esc(wait.label)}</span><span class="chip-state">Outside this workstream</span></span>`;
  }).join("");
}

export function askCard(ask: Question, row: Row | undefined, model: Model, heading = "h3") {
  const options = ask.options.map((option) => `
    <li class="option${option.recommended ? " recommended" : ""}">
      <div class="option-text">
        <p class="option-label"><strong>${esc(option.label)}</strong>${option.recommended ? '<span class="tag">Recommended</span>' : ""}</p>
        ${option.detail ? `<p class="option-detail">${esc(option.detail)}</p>` : ""}
      </div>
      ${option.reply ? `<div class="option-reply"><code>${esc(option.reply)}</code>
        <button type="button" class="btn" data-copy="${esc(option.reply)}" aria-label="Copy the reply for ${esc(option.label)}">Copy reply</button></div>`
        : '<p class="option-detail">No exact reply recorded.</p>'}
    </li>`).join("");
  return `<article class="ask" data-ask="${esc(ask.id)}">
    <p class="ask-for">${icon("you")}${row ? `For ${reference(row)} ${esc(row.session.name)}` : "For the whole workstream"}</p>
    <${heading} class="ask-title">${esc(ask.title)}</${heading}>
    <p class="ask-reason">${esc(ask.reason)}</p>
    ${ask.recommendation ? `<p class="ask-recommendation"><strong>Recommendation.</strong> ${esc(ask.recommendation)}</p>` : ""}
    <ul class="options">${options}</ul>
    <p class="ask-foot">Decides: ${esc(ask.target)}. ${ask.channel ? `Paste the reply in <strong>${esc(ask.channel)}</strong>.` : "Find the question in its chat."}</p>
  </article>`;
}

export function historyList(model: Model, limit: number, heading = "h3") {
  if (!model.snapshot.outcomes) return '<p class="quiet">History is unavailable for this snapshot.</p>';
  if (!model.history.length) return '<p class="quiet">Nothing has been delivered or decided yet.</p>';
  const item = (outcome: Outcome) => {
    const row = outcome.sessionId ? model.byId.get(outcome.sessionId) : undefined;
    return `<li class="event event-${outcome.kind}">
      <span class="event-mark">${icon(outcome.kind)}</span>
      <div><p class="event-title"><span class="event-kind">${outcome.kind === "built" ? "Delivered" : "Decided"}</span> ${esc(outcome.title)}</p>
      <p class="event-detail">${esc(outcome.detail)}</p>
      <p class="meta"><time datetime="${esc(outcome.recordedAt)}">${clock.format(new Date(outcome.recordedAt))}</time>${row ? `<span>${reference(row)} ${esc(row.session.name)}</span>` : ""}</p></div>
    </li>`;
  };
  const days = (entries: Outcome[]) => {
    const byDay = Map.groupBy(entries, ({ recordedAt }) => dayLabel.format(new Date(recordedAt)));
    return [...byDay].map(([day, events]) => `<${heading} class="day">${esc(day)}</${heading}><ol class="events">${events.map(item).join("")}</ol>`).join("");
  };
  const rest = model.history.slice(limit);
  return days(model.history.slice(0, limit)) + (rest.length
    ? `<details class="more" data-keep="history"><summary>${rest.length} earlier ${rest.length === 1 ? "entry" : "entries"}</summary>${days(rest)}</details>` : "");
}

export function sessionDetail(row: Row, model: Model, heading = "h3") {
  const { session } = row;
  const waits = waitChips(row, (target) => "#row-" + esc(target.session.id));
  return `<article class="detail">
    <p class="detail-top">${badge(row.kind)}${reference(row)}</p>
    <${heading} class="detail-title">${esc(session.name)}</${heading}>
    <p class="detail-activity">${esc(session.activity)}</p>
    ${row.asks.map((ask) => askCard(ask, row, model, "h4")).join("")}
    <dl class="facts">
      <div><dt>Waiting on</dt><dd>${waits ? `<span class="chips">${waits}</span>` : row.kind === "unknown" ? "Unknown" : "Nothing"}</dd></div>
      ${row.unblocks.length ? `<div><dt>Unblocks</dt><dd>${row.unblocks.map((next) => esc(next.session.name)).join(", ")}</dd></div>` : ""}
      <div><dt>Next step</dt><dd>${esc(session.next)}</dd></div>
      <div><dt>From you</dt><dd>${esc(session.owner)}</dd></div>
    </dl>
    ${meta(row, model.now)}
    ${row.decisions.length ? `<div class="detail-decisions"><h4>${row.decisions.length === 1 ? "1 decision" : row.decisions.length + " decisions"} on this work</h4>
      <ul>${row.decisions.map(({ title, detail }) => `<li><strong>${esc(title)}</strong> ${esc(detail)}</li>`).join("")}</ul></div>` : ""}
  </article>`;
}

/** A proportional strip of the four groups. Widths are SVG attributes, so the page needs no inline style. */
export function strip(model: Model) {
  let x = 0;
  const total = Math.max(1, model.total);
  const parts = (Object.keys(groups) as Group[]).map((group) => {
    const width = model.groups[group].length / total * 100;
    const part = width ? `<rect class="strip-${group}" x="${x + 0.3}" y="0" width="${Math.max(0, width - 0.6)}" height="6" rx="1.2"/>` : "";
    x += width;
    return part;
  }).join("");
  const text = (Object.keys(groups) as Group[]).map((group) => model.groups[group].length + " " + groups[group].toLowerCase()).join(", ");
  return `<svg class="strip" viewBox="0 0 100 6" preserveAspectRatio="none" role="img" aria-label="${model.total} sessions: ${text}">${parts}</svg>`;
}

function freshState(model: Model) {
  const old = model.now - Date.parse(model.snapshot.publishedAt) > 30 * 60_000;
  return model.view.state === "stale" ? ["stale", "late", "Stale", "The last read failed. This is the last report that arrived, so check the chat before you reply."]
    : old ? ["quiet", "clock", "No new report", "Nothing has been published for more than 30 minutes."]
    : ["fresh", "done", "Fresh", ""];
}

export function freshness(model: Model) {
  const { view, snapshot, now } = model;
  const state = freshState(model);
  return `<span class="fresh fresh-${state[0]}">${icon(state[1])}<strong>${state[2]}</strong></span>
    <span>Revision ${snapshot.revision}, published ${ago(snapshot.publishedAt, now)}</span>
    ${view.lastReadAt ? `<span>read ${ago(view.lastReadAt, now)}</span>` : ""}`;
}

function stateScreen(title: string, body: string, action = "") {
  return `<section class="state-screen"><h2>${title}</h2><p>${body}</p>${action}</section>`;
}

type Variant = { render(model: Model, root: HTMLElement): void; skeleton: string; afterRender?(): void };

/** Runs the reader's loop: read on open, on tab return and every 15 seconds, and redraw only when the report changed. */
export function mount(variant: Variant) {
  const query = new URLSearchParams(location.search);
  const scenario = query.get("scenario") ?? "busy";
  const root = document.getElementById("view")!;
  const status = document.getElementById("status")!;
  const announce = document.getElementById("announce")!;
  let drawn = "";
  let first = true;
  let timer: number | undefined;

  const theme = query.get("theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  for (const select of document.querySelectorAll<HTMLSelectElement>(".lab-bar select")) {
    const key = select.name;
    select.value = key === "design" ? location.pathname.replace(/\//g, "") : query.get(key) ?? (key === "theme" ? "auto" : "busy");
    select.addEventListener("change", () => {
      const next = new URLSearchParams(location.search);
      if (key !== "design") next.set(key, select.value);
      location.assign((key === "design" ? "/" + select.value : location.pathname) + "?" + next);
    });
  }

  function show(html: string, signature: string, busy = false) {
    if (drawn === signature) return;
    drawn = signature;
    root.setAttribute("aria-busy", String(busy));
    root.innerHTML = html;
  }

  async function read() {
    window.clearTimeout(timer);
    try {
      const response = await fetch(`/api/snapshot?scenario=${encodeURIComponent(scenario)}&first=${first ? 1 : 0}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error("Unavailable");
      const view = await response.json() as DashboardView;
      first = false;
      if (!view.snapshot) {
        document.getElementById("title")!.textContent = "Workstream";
        status.innerHTML = `<span class="fresh fresh-quiet">${icon("clock")}<strong>Empty</strong></span>`;
        show(stateScreen("No report yet", "This ledger has no published workstream snapshot. The page fills in after the orchestrator's next status pass."), "legacy");
        return;
      }
      const model = buildModel(view as DashboardView & { snapshot: Snapshot });
      document.getElementById("title")!.textContent = model.snapshot.workstream.title;
      document.getElementById("description")!.textContent = model.snapshot.workstream.description;
      status.innerHTML = freshness(model);
      const signature = [view.state, model.snapshot.workstream.id, model.snapshot.revision, model.snapshot.publishedAt].join("|");
      if (signature === drawn) return;
      if (!model.rows.length) {
        show(stateScreen("Nothing reported yet", "The orchestrator has published a snapshot with no sessions. Sessions appear here as soon as it reports one."), signature);
        return;
      }
      const focused = document.activeElement?.closest<HTMLElement>("[data-key]")?.dataset.key;
      const open = new Set([...root.querySelectorAll<HTMLDetailsElement>("details[open][data-keep]")].map((node) => node.dataset.keep));
      drawn = signature;
      root.setAttribute("aria-busy", "false");
      variant.render(model, root);
      // The notice is part of the drawn report, so it never moves the header.
      const [tone, glyph, , note] = freshState(model);
      if (note) root.insertAdjacentHTML("afterbegin", `<p class="notice fresh-${tone}">${icon(glyph)}<span>${note}</span></p>`);
      for (const node of root.querySelectorAll<HTMLDetailsElement>("details[data-keep]")) if (open.has(node.dataset.keep)) node.open = true;
      if (focused) root.querySelector<HTMLElement>(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
      variant.afterRender?.();
    } catch {
      if (drawn && drawn !== "loading" && drawn !== "error") {
        // Keep the last report on screen and say that it is old.
        status.querySelector(".fresh")?.replaceWith(Object.assign(document.createElement("span"), {
          className: "fresh fresh-stale", innerHTML: icon("late") + "<strong>Connection lost</strong>" }));
        return;
      }
      status.innerHTML = `<span class="fresh fresh-stale">${icon("late")}<strong>Unavailable</strong></span>`;
      show(stateScreen("The workstream could not be loaded", "No earlier report is kept in this tab. The page retries every 15 seconds.",
        '<button type="button" class="btn btn-primary" data-retry>Try again now</button>'), "error");
    } finally {
      if (document.visibilityState === "visible") timer = window.setTimeout(read, 15_000);
    }
  }

  document.addEventListener("click", async (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest("[data-retry]")) {
      status.innerHTML = `<span class="fresh fresh-quiet">${icon("clock")}<strong>Reading</strong></span>`;
      void read();
      return;
    }
    const button = event.target.closest<HTMLButtonElement>("button[data-copy]");
    if (!button) return;
    const original = button.textContent;
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? "");
      button.textContent = "Copied";
      announce.textContent = "Reply copied: " + button.dataset.copy;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.previousElementSibling!);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(range);
      button.textContent = "Selected";
      announce.textContent = "Reply selected. Copy it with your keyboard.";
    }
    window.setTimeout(() => { button.textContent = original; }, 2000);
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void read(); });
  status.innerHTML = `<span class="fresh fresh-quiet">${icon("clock")}<strong>Reading</strong></span>`;
  show(`<div class="skeleton" aria-hidden="true">${variant.skeleton}</div><p class="sr">Reading the workstream.</p>`, "loading", true);
  void read();
}

/** Detail beside the canvas on wide screens, in a dialog on narrow ones. Used by the Board and the Map. */
export function detailPane(root: HTMLElement, wide: string) {
  const pane = root.querySelector<HTMLElement>("[data-pane]")!;
  const sheet = document.getElementById("sheet") as HTMLDialogElement;
  const body = sheet.querySelector<HTMLElement>("[data-sheet-body]")!;
  (sheet.querySelector("[data-close]") as HTMLElement).onclick = () => sheet.close();
  return {
    isWide: () => window.matchMedia(wide).matches,
    show(html: string, userAction: boolean) {
      pane.innerHTML = html;
      if (!userAction || window.matchMedia(wide).matches) return;
      body.innerHTML = html;
      sheet.showModal();
    },
  };
}
