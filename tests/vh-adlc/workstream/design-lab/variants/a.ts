// A. Brief: a reading page in the order the owner asks the questions.
import { ago, askCard, badge, esc, groups, historyList, icon, kinds, meta, mount, reference, strip, waitChips, type Group, type Model, type Row } from "../shared";

const anchor = (row: Row) => "#row-" + esc(row.session.id);

export function tally(model: Model, href: (group: Group) => string) {
  return `<nav class="tally" aria-label="At a glance"><ul>${(Object.keys(groups) as Group[]).map((group) => {
    const count = group === "you" ? Math.max(model.asks.length, model.groups.you.length) : model.groups[group].length;
    const kind = group === "running" ? "running" : group;
    return `<li><a class="tally-cell k-${kind}${count ? "" : " is-zero"}" href="${href(group)}" data-key="tally-${group}">
      <span class="tally-count">${count}</span><span class="tally-label">${icon(kinds[kind].icon)}${groups[group]}</span></a></li>`;
  }).join("")}</ul></nav>`;
}

export function decisions(model: Model, heading = "h3") {
  const waiting = model.groups.you.filter(({ asks }) => !asks.length);
  return model.asks.map(({ ask, row }) => askCard(ask, row, model, heading)).join("")
    + waiting.map((row) => `<article class="row" id="row-${esc(row.session.id)}"><p class="row-top">${badge(row.kind)}${reference(row)}</p>
      <${heading}>${esc(row.session.name)}</${heading}><p class="row-activity">${esc(row.session.activity)}</p>
      <p class="row-next"><strong>From you.</strong> ${esc(row.session.owner)}</p></article>`).join("")
    + (model.unconfirmed.length ? `<p class="unconfirmed">${icon("clock")}${model.unconfirmed.length === 1 ? "1 answer is" : model.unconfirmed.length + " answers are"} recorded but not yet confirmed as delivered: ${
      model.unconfirmed.map(({ title }) => esc(title)).join("; ")}</p>` : "")
    || `<p class="calm">${icon("done")}Nothing needs you right now.</p>`;
}

function blockedRow(row: Row, model: Model) {
  return `<article class="row k-${row.kind}" id="row-${esc(row.session.id)}">
    <p class="row-top">${badge(row.kind)}${reference(row)}</p>
    <h3>${esc(row.session.name)}</h3>
    <p class="row-activity">${esc(row.session.activity)}</p>
    ${row.waits.length ? `<p class="row-waits"><span class="row-label">Waiting on</span><span class="chips">${waitChips(row, anchor)}</span></p>` : ""}
    <p class="row-next"><strong>Then.</strong> ${esc(row.session.next)}</p>
    ${meta(row, model.now)}
  </article>`;
}

function runningRow(row: Row, model: Model) {
  return `<article class="line" id="row-${esc(row.session.id)}">
    <h3>${reference(row)} ${esc(row.session.name)}</h3>
    <p class="row-activity">${esc(row.session.activity)}</p>
    <p class="row-next"><strong>Next.</strong> ${esc(row.session.next)}</p>
    ${meta(row, model.now)}
  </article>`;
}

function render(model: Model, root: HTMLElement) {
  const { groups: g } = model;
  const section = (group: Group, body: string, empty: string) => `<section id="${group}" aria-labelledby="${group}-title" tabindex="-1">
    <h2 id="${group}-title">${groups[group]}<span class="count">${group === "you" ? Math.max(model.asks.length, g.you.length) : g[group].length}</span></h2>
    ${body || `<p class="calm">${empty}</p>`}</section>`;
  // Sessions that wait on the owner's decision are listed under it, not repeated as rows.
  const blocked = g.blocked;
  const done = g.done.map((row) => `<li id="row-${esc(row.session.id)}">${icon("done")}<span>${reference(row)} ${esc(row.session.name)}</span>
    ${row.session.checkedAt ? `<span class="quiet">${ago(row.session.checkedAt, model.now)}</span>` : ""}</li>`).join("");
  root.innerHTML = `<div class="brief">
    <div class="brief-main">
      ${model.snapshot.progress ? `<p class="lead">${esc(model.snapshot.progress)}</p>` : ""}
      ${tally(model, (group) => "#" + group)}
      ${section("you", `<div class="stack">${decisions(model)}</div>`, "")}
      ${section("blocked", blocked.map((row) => blockedRow(row, model)).join(""), "Nothing is blocked.")}
      ${section("running", g.running.map((row) => runningRow(row, model)).join(""), "Nothing is running.")}
      <section id="done" aria-labelledby="done-title" tabindex="-1">
        <details class="finished" data-keep="done"><summary><h2 id="done-title">Finished<span class="count">${g.done.length} of ${model.total}</span></h2></summary>
        ${done ? `<ul class="done-list">${done}</ul>` : '<p class="calm">Nothing has finished yet.</p>'}
        ${model.archived.length ? `<p class="quiet">${model.archived.length} archived: ${model.archived.map(({ session }) => esc(session.name)).join(", ")}</p>` : ""}</details>
      </section>
    </div>
    <aside class="brief-rail" aria-label="Progress and history">
      <section class="rail-card"><h2>Progress</h2>
        <p class="progress-figure"><strong>${g.done.length}</strong> of ${model.total} finished</p>${strip(model)}</section>
      <section class="rail-card"><h2>History</h2>${historyList(model, 6)}</section>
    </aside>
  </div>`;
}

const bone = (height: string) => `<div class="bone bone-${height}"></div>`;
if (document.documentElement.dataset.variant === "a") mount({
  render,
  skeleton: `<div class="brief"><div class="brief-main">${bone("s")}${bone("m")}${bone("l")}${bone("l")}${bone("m")}</div><div class="brief-rail">${bone("m")}${bone("l")}</div></div>`,
});
