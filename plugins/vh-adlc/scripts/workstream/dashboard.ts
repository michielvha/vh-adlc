import type { HubStore } from "./hub-store";
import type { HubReport } from "./ledger";
import { isSessionState, replyMatchesChat, sessionStates, type Outcome, type Question, type Session, type SessionState, type Snapshot } from "./ledger";
import type { DashboardView } from "./reader";

const escapeCharacters: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const text = (value: string | number) => String(value).replace(/[&<>"']/g, (character) => escapeCharacters[character]);
const idLabel = (id: string) => /^\d+$/.test(id) ? "#" + id : id;

const referenceIcons = {
  issue: {
    open: { icon: "issue-open", color: "open", label: "Open issue" },
    closed: { icon: "issue-closed", color: "merged", label: "Closed issue" },
  },
  "pull-request": {
    open: { icon: "pr-open", color: "open", label: "Open pull request" },
    merged: { icon: "pr-merged", color: "merged", label: "Merged pull request" },
    closed: { icon: "pr-closed", color: "closed", label: "Closed pull request" },
    draft: { icon: "pr-draft", color: "neutral", label: "Draft pull request" },
  },
};

function icon(symbol: string, outline = false) {
  return `<svg class="inline-icon${outline ? " outline" : ""}" aria-hidden="true"><use href="#icon-${symbol}"></use></svg>`;
}

function renderReference(session: Session) {
  const reference = session.reference;
  if (!reference) return view?.format === "github-markdown" ? "" : `<span class="issue">${text(idLabel(session.id))}</span>`;
  const state = reference.kind === "issue"
    ? referenceIcons.issue[reference.state]
    : referenceIcons["pull-request"][reference.state];
  return `<span class="issue issue-reference"><span class="reference-icon ${state.color}" role="img" aria-label="${state.label}" title="${state.label}">${icon(state.icon)}</span>#${text(reference.number)}</span>`;
}

function renderSessionMeta(session: Session) {
  const claude = session.harness === "Claude Code";
  const date = session.checkedAt ? new Date(session.checkedAt) : null;
  const checked = date ? "Last checked " + dateTime.format(date) : "Last check unknown";
  const visibleCheck = date ? `<span aria-hidden="true">${text(shortTime.format(date) + " · " + shortDate.format(date))}</span>` : "";
  return `
    <div class="session-meta">
      <span class="session-host"><span role="img" aria-label="${text(session.harness)}" title="${text(session.harness)}">${icon(claude ? "claude" : "terminal", !claude)}</span>${text(session.host)}</span>
      <span class="last-check" tabindex="0" role="img" aria-label="${text(checked)}" data-tooltip="${text(checked)}">${icon("clock", true)}${visibleCheck}</span>
    </div>`;
}

const filters = Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-filter]"));
const sessionsList = element("sessions");
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const shortDate = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const ledgerDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });
const shortTime = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
let currentFilter: "all" | SessionState = "all";
let view: DashboardView | undefined;

function element(id: string) {
  const found = document.getElementById(id);
  if (!found) throw new Error("Missing dashboard element " + id);
  return found;
}

function openQuestions(snapshot: Snapshot) {
  return snapshot.asks?.filter(({ status }) => status === undefined || status === "open") ?? [];
}

function blockerLabel({ id, label }: Session["blockers"][number]) {
  return idLabel(id) + " " + label;
}

function renderSessions() {
  const stream = view?.snapshot;
  if (!stream) return;
  const asks = stream.asks ?? [];
  const pending = new Set(openQuestions(stream).map(({ sessionId }) => sessionId));
  const expanded = new Map(Array.from(sessionsList.querySelectorAll<HTMLDetailsElement>("details[data-session]"))
    .map((row) => [row.dataset.session, row.open]));
  const focusedRow = document.activeElement?.closest<HTMLDetailsElement>("details[data-session]")?.dataset.session;
  const visible = stream.sessions.filter(({ id, state }) =>
    currentFilter === "attention" ? pending.has(id) : currentFilter === "all" || state === currentFilter,
  ).sort((a, b) => Number(pending.has(b.id)) - Number(pending.has(a.id)));
  const decisions = stream.outcomes?.filter(({ kind }) => kind === "decision") ?? [];
  const empty = element("sessions-empty");
  empty.hidden = visible.length > 0;
  empty.textContent = currentFilter === "attention"
    ? (stream.asks ? "No sessions need your reply." : "Pending questions are unavailable for this snapshot.")
    : stream.sessions.length ? "No sessions match this filter." : "No sessions have been recorded.";
  sessionsList.innerHTML = visible.map((session) => {
    const blockers = session.blockers.map((blocker) => "<span>" + text(blockerLabel(blocker)) + "</span>").join("");
    const open = expanded.get(session.id) ?? (
      session.id === openQuestions(stream)[0]?.sessionId || (visible.length === 1 && currentFilter !== "all")
    );
    const linked = decisions.filter(({ sessionId }) => sessionId === session.id);
    const sessionAsks = asks.filter(({ sessionId }) => sessionId === session.id);
    const question = sessionAsks.find(({ status }) => status === undefined || status === "open");
    const state = pending.has(session.id) ? "attention" : session.state;
    const stateLabel = state === "attention" && !question ? "Waiting" : sessionStates[state];
    const count = linked.length === 1 ? "1 decision" : linked.length + " decisions";
    return `
      <li>
        <details class="session" data-session="${text(session.id)}" ${open ? "open" : ""}>
          <summary>
            <span>
              <span class="session-name">${renderReference(session)}<strong>${text(session.name)}</strong></span>
              <span class="session-activity">${text(session.activity)}</span>
              ${question ? `<span class="session-decision-preview session-ask-preview">${text(question.title)}</span>` : ""}
              ${linked.length ? `<span class="session-decision-preview"><strong>${count}</strong> · ${text(linked[0].title)}</span>` : ""}
            </span>
            <span class="status ${state}">${stateLabel}</span>
          </summary>
          <div class="session-detail">
            ${renderAsks(sessionAsks)}
            <dl class="facts">
              <div class="fact"><dt>Waiting on</dt><dd>${blockers || (question ? "Your reply" : session.state === "unknown" ? "Unknown" : "Nothing")}</dd></div>
              <div class="fact"><dt>Next step</dt><dd>${text(session.next)}</dd></div>
              <div class="fact"><dt>From you</dt><dd>${text(session.owner)}</dd></div>
            </dl>
            ${renderSessionMeta(session)}
            ${renderDecisions(count, linked)}
          </div>
        </details>
      </li>`;
  }).join("");
  if (focusedRow) {
    Array.from(sessionsList.querySelectorAll<HTMLDetailsElement>("details[data-session]"))
      .find((row) => row.dataset.session === focusedRow)?.querySelector("summary")?.focus({ preventScroll: true });
  }
}

function renderAsks(asks: Question[], title = "Owner questions") {
  if (!asks.length) return "";
  const cards = asks.map((ask) => {
    const status = ask.status ?? "open";
    const stateLabel = status === "answered"
      ? ask.delivery === "confirmed" ? "Answer delivered" : "Answered · delivery unconfirmed"
      : status === "withdrawn" ? "Withdrawn" : "Superseded";
    if (status !== "open") {
      return `<article class="ask"><h4>${text(ask.title)}</h4><p>${stateLabel}</p><p>${text(ask.target)}</p></article>`;
    }
    const chat = view?.replyTo;
    const canSend = chat && replyMatchesChat(ask.channel, chat.label);
    const destination = canSend ? chat : view?.chatLinks?.find(({ label }) => label.toLowerCase() === ask.channel.toLowerCase());
    const openChat = destination?.url ? `<a class="ask-chat-link" href="${text(destination.url)}" target="_blank" rel="noreferrer"
      aria-label="Open chat: ${text(destination.label)}"><span>Open chat</span><span class="ask-chat-name">${text(destination.label)}</span></a>` : "";
    const source = ask.source?.startsWith("https://")
      ? `<a href="${text(ask.source)}" target="_blank" rel="noreferrer">Read the source</a>` : "";
    return `
    <article class="ask">
      <div class="ask-heading">
        <div>
          <h4>${text(ask.title)}</h4>
          <p>${text(ask.reason)} ${source}</p>
        </div>
        ${openChat}
      </div>
      ${(chat || view?.chatLinks?.length) && !destination ? `<p class="no-exact-reply">Reply in ${text(ask.channel)}. This chat is not connected.</p>` : ""}
      ${ask.recommendation ? `<p><strong>Ledger recommendation</strong> ${text(ask.recommendation)}</p>` : ""}
      ${ask.options.length ? `<ul class="ask-options">${ask.options.map((option, index) => `
        <li class="choice-row${option.recommended ? " recommended-option" : ""}">
          <div class="choice-summary">
            <div class="choice-heading">
              <strong>${text(option.label)}</strong>
              ${option.recommended ? '<span class="recommendation-label">Recommended</span>' : ""}
            </div>
            ${option.detail ? `<p>${text(option.detail)}</p>` : ""}
          </div>
          <div class="choice-action">${option.reply ? `
            <div class="reply">
              <code>${text(option.reply)}</code>
              ${canSend ? `<button type="button" class="copy send-reply" data-ask="${text(ask.id)}" data-option="${index}"
                aria-label="Send reply for ${text(option.label)}" ${view?.state !== "current" ? "disabled" : ""}>Send reply</button>`
                : destination || chat ? "" : `<button type="button" class="copy" aria-label="Copy reply for ${text(option.label)}">Copy reply</button>`}
            </div>
            <div class="copy-note" role="status"></div>` : destination ? "" : '<span class="no-exact-reply">No exact reply recorded</span>'}
          </div>
        </li>`).join("")}</ul>` : "<p>See the ledger for reply wording.</p>"}
    </article>`;
  });
  return `<section class="asks">${title ? `<h3>${title}</h3>` : ""}${cards.join("")}</section>`;
}

async function copyReply(event: MouseEvent) {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button.copy:not(.send-reply)");
  const code = button?.closest(".reply")?.querySelector("code");
  const note = button?.closest("li")?.querySelector(".copy-note");
  if (!code || !note) return;
  try {
    await navigator.clipboard.writeText(code.textContent ?? "");
    note.textContent = "Reply copied.";
  } catch {
    const selection = window.getSelection();
    if (!selection) {
      note.textContent = "Select and copy the reply above.";
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(code);
    selection.removeAllRanges();
    selection.addRange(range);
    note.textContent = "Reply selected. Press Command-C to copy.";
  }
}

function setFilter(value: "all" | SessionState) {
  currentFilter = value;
  for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.filter === value));
  renderSessions();
}

function renderOutcomes(entries: Outcome[] | undefined, limit: number, historyLabel: string) {
  if (!entries?.length) {
    return '<p class="outcome-empty">' +
      (entries ? "None recorded." : "Unavailable for this snapshot.") + "</p>";
  }
  const items = entries.map(({ title, detail, source, recordedAt }) => `
    <li>
      <strong>${text(title)}</strong>
      <p>${text(detail)}</p>
      <div class="outcome-meta">
        <time datetime="${text(recordedAt)}">${text((view?.format === "github-markdown" ? ledgerDate : dateTime).format(new Date(recordedAt)))}</time>
        ${source?.startsWith("https://") ? `<a href="${text(source)}" aria-label="Source for ${text(title)}" target="_blank" rel="noreferrer">Source</a>` : ""}
      </div>
    </li>`);
  const latest = '<ul class="outcome-list">' + items.slice(0, limit).join("") + "</ul>";
  if (items.length <= limit) return latest;
  return latest + `
    <details class="more-outcomes">
      <summary>${historyLabel}</summary>
      <ul class="outcome-list">${items.slice(limit).join("")}</ul>
    </details>`;
}

function renderDecisions(title: string, entries: Outcome[]) {
  if (!entries.length) return "";
  return `<section class="decision-list">
    <h3>${title}</h3>
    ${renderOutcomes(entries, 3, "Earlier decisions")}
  </section>`;
}

function renderProgress(stream: Snapshot) {
  const active = stream.sessions.filter(({ state }) => state === "active");
  const ask = openQuestions(stream)[0];
  const attention = stream.sessions.find(({ id }) => id === ask?.sessionId);
  const blocked = stream.sessions.find(({ state }) => state === "blocked");
  const lead = attention ?? blocked ?? active[0];
  element("progress-copy").textContent =
    stream.progress ?? (view?.format === "github-markdown"
      ? lead ? lead.name + ". " + lead.activity : "The ledger lists no active sessions."
      : lead?.activity ?? "No active work is reported in this snapshot.");
  const built = stream.outcomes?.filter(({ kind }) => kind === "built");
  element("built-outcomes").innerHTML = renderOutcomes(built, 1, "Earlier deliveries");
  element("progress-active").textContent = active.length > 1
    ? active[0].name + " and " + (active.length - 1) + " more"
    : active[0]?.name ?? "No active sessions.";
  element("progress-blockers").textContent =
    blocked?.blockers.map(blockerLabel).join(" · ") || blocked?.activity || ask?.title || "No reported blockers.";
  element("progress-next").textContent = lead?.next ?? "No next step is recorded.";
}

function renderWorkstream(stream: Snapshot) {
  element("workstream-title").textContent = stream.workstream.title;
  element("workstream-description").textContent = stream.workstream.description;
  const github = view?.format === "github-markdown";
  element("preview-source").textContent = github
    ? "Live GitHub ledger" : (view?.demo ? "Sample data" : "Mac dashboard") + " · Revision " + stream.revision;
  element("delivery-label").textContent = github ? "Latest recorded delivery" : "Latest delivery";
  const published = element("snapshot-date");
  published.hidden = false;
  published.innerHTML = `${github ? "Ledger updated" : "Published"} <time datetime="${text(stream.publishedAt)}">${text(dateTime.format(new Date(stream.publishedAt)))}</time>`;

  const open = openQuestions(stream);
  const count = github ? open.length : new Set(open.map(({ sessionId }) => sessionId)).size;
  const metrics = [
    { css: "", symbol: "list-todo", label: "Sessions", count: stream.sessions.length },
    { css: "active", symbol: "circle-play", label: "In progress", count: stream.sessions.filter(({ state }) => state === "active").length },
    { css: "blocked", symbol: "circle-minus", label: "Blocked", count: stream.sessions.filter(({ state }) => state === "blocked").length },
    { css: "attention", symbol: "message-circle-question-mark", label: "Needs you", count: stream.asks ? count : "&mdash;" },
  ];
  element("overview").innerHTML = metrics.map(({ css, symbol, label, count }) =>
    `<div class="metric ${css}"><dt><span class="metric-icon">${icon(symbol, true)}</span>${label}</dt><dd>${count}</dd></div>`,
  ).join("");
  const workstreamQuestions = stream.asks?.filter(({ sessionId }) => sessionId === null) ?? [];
  element("workstream-questions").hidden = !workstreamQuestions.length;
  element("workstream-question-list").innerHTML = renderAsks(workstreamQuestions, "");
  const unlinked = stream.outcomes?.filter(({ kind, sessionId }) => kind === "decision" && !sessionId) ?? [];
  const history = element("unlinked-decisions");
  history.hidden = !unlinked.length;
  element("unlinked-outcomes").innerHTML = renderOutcomes(unlinked, 3, "Earlier records");
  renderProgress(stream);
  renderSessions();
}

async function refresh() {
  const status = element("read-status");
  try {
    const result = await fetch("/api/snapshot", { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!result.ok) throw new Error("Unavailable");
    // This same-origin endpoint serializes a server-validated DashboardView.
    const next = await result.json() as DashboardView;
    const changed = view?.snapshot?.revision !== next.snapshot?.revision
      || view?.format !== next.format || (Boolean(next.replyTo) && view?.state !== next.state);
    view = next;
    const link = document.querySelector<HTMLAnchorElement>("#ledger-link");
    if (link && next.ledgerUrl?.startsWith("https://github.com/")) {
      link.href = next.ledgerUrl;
      link.hidden = false;
    }
    const message = {
      current: "",
      stale: "Could not read the latest snapshot. Showing the last successful read.",
      legacy: "This ledger has no published workstream snapshot yet.",
      unavailable: "The workstream snapshot is unavailable.",
    }[next.state];
    const read = next.lastReadAt
      ? (next.ledgerUrl ? "GitHub checked " : "Last read ") + dateTime.format(new Date(next.lastReadAt)) + "." : "";
    const old = next.state === "current" && next.snapshot && Date.now() - Date.parse(next.snapshot.publishedAt) > 30 * 60_000;
    const age = next.format === "github-markdown" ? "No ledger edit in the last 30 minutes." : "No new snapshot in the last 30 minutes.";
    const statusText = [message, old ? age : "", read].filter(Boolean).join(" ");
    if (status.textContent !== statusText) status.textContent = statusText;
    element("workstream-view").hidden = !next.snapshot;
    if (changed && next.snapshot) renderWorkstream(next.snapshot);
  } catch {
    const warning = view?.snapshot
      ? "Dashboard connection lost. Showing the last successful read."
      : "The workstream snapshot is unavailable.";
    if (status.textContent !== warning) status.textContent = warning;
  } finally {
    window.setTimeout(refresh, 15_000);
  }
}

const dialog = document.querySelector<HTMLDialogElement>("#reply-dialog");
const confirmButton = document.querySelector<HTMLButtonElement>("#confirm-reply");
const cancelButton = document.querySelector<HTMLButtonElement>("#cancel-reply");
const destination = document.querySelector<HTMLAnchorElement>("#reply-chat");
const resultText = element("reply-result");
let toSend: { askId: string; revision: number; option: number } | undefined;
let sending = false;

function prepareReply(event: MouseEvent) {
  if (!(event.target instanceof Element) || !dialog || !confirmButton || !cancelButton || !destination || sending) return;
  const button = event.target.closest<HTMLButtonElement>("button.send-reply");
  const stream = view?.snapshot;
  const chat = view?.replyTo;
  if (!button || !stream || !chat || view?.state !== "current") return;
  const ask = openQuestions(stream).find(({ id }) => id === button.dataset.ask);
  const option = Number(button.dataset.option);
  const choice = ask?.options[option];
  if (!ask || !choice?.reply || !replyMatchesChat(ask.channel, chat.label)) return;
  toSend = { askId: ask.id, revision: stream.revision, option };
  destination.textContent = chat.label;
  destination.href = chat.url;
  element("reply-choice").textContent = ask.title + " · " + choice.label;
  element("reply-text").textContent = choice.reply;
  resultText.textContent = "";
  confirmButton.hidden = false;
  confirmButton.disabled = false;
  cancelButton.textContent = "Cancel";
  dialog.showModal();
  cancelButton.focus();
}

async function sendReply() {
  if (!toSend || sending || !confirmButton || !cancelButton) return;
  sending = true;
  confirmButton.disabled = true;
  cancelButton.disabled = true;
  resultText.textContent = "Checking the latest ledger and sending…";
  try {
    const response = await fetch("/api/replies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toSend),
      signal: AbortSignal.timeout(30_000),
    });
    resultText.textContent = response.status === 202
      ? "Reply queued in the orchestrator chat."
      : await response.text();
  } catch {
    resultText.textContent = "Delivery could not be confirmed. Check the chat before replying again.";
  } finally {
    sending = false;
    toSend = undefined;
    confirmButton.hidden = true;
    cancelButton.disabled = false;
    cancelButton.textContent = "Close";
    cancelButton.focus();
  }
}

cancelButton?.addEventListener("click", () => { if (!sending) dialog?.close(); });
confirmButton?.addEventListener("click", () => { void sendReply(); });
dialog?.addEventListener("cancel", (event) => { if (sending) event.preventDefault(); });

for (const list of [sessionsList, element("workstream-question-list")]) {
  list.addEventListener("click", (event) => { prepareReply(event); void copyReply(event); });
}
for (const button of filters) {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    if (!hubConfig && (filter === "all" || isSessionState(filter))) setFilter(filter);
  });
}
type PrivateView = ReturnType<HubStore["view"]>;
type BrowserState = PrivateView["state"] | "unavailable";
type BrowserConfig = { scope: string; repository?: string };

function privateDashboard(config: BrowserConfig) {
  const deliveryTime = new Intl.DateTimeFormat(undefined, {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short",
  });
  let retained: PrivateView | undefined;
  let state: BrowserState = "unavailable";
  let lastReadAt = "";
  let sequence = 0;
  let refreshTimer: number | undefined;
  let staleTimer: number | undefined;
  let freshness: { remainingMs: number; elapsedStart: number; wallStart: number } | undefined;
  let linksConfirmed = false;
  let filter: "all" | SessionState = "all";
  const questions = element("workstream-questions");
  const sessions = element("sessions-title").closest("section")!;
  const titleBar = sessions.querySelector(".panel-title")!;
  titleBar.after(questions);
  questions.classList.remove("panel", "progress-summary");
  questions.classList.add("hub-questions");
  element("unlinked-title").textContent = "Decision history";
  element("sessions-title").textContent = "Workstream queue";
  filters[0]?.parentElement?.setAttribute("aria-label", "Filter workstream queue");

  function evidence(url?: string) {
    if (!url || !config.repository || !url.startsWith(config.repository + "/")) return "";
    return `<a href="${text(url)}" target="_blank" rel="noreferrer">Source</a>`;
  }

  function history(items: HubReport["decisions"], primary = false) {
    if (!items.length) return '<p class="outcome-empty">None recorded.</p>';
    const html = items.map(({ title, recordedAt, recordedPrecision, detail, source }) => {
      const byDay = recordedPrecision === "day";
      const datetime = byDay ? recordedAt.slice(0, 10) : recordedAt;
      const label = (byDay ? ledgerDate : deliveryTime).format(new Date(recordedAt));
      return `<li>
        <strong>${text(title)}</strong>${detail ? `<p>${text(detail)}</p>` : ""}
        <div class="outcome-meta"><time datetime="${text(datetime)}">${text(label)}</time>${evidence(source)}</div>
      </li>`;
    });
    const list = (items: string[]) => `<ul class="outcome-list">${items.join("")}</ul>`;
    return primary && html.length > 1
      ? list(html.slice(0, 1)) + '<details class="more-outcomes"><summary>Earlier deliveries</summary>' + list(html.slice(1)) + "</details>"
      : list(html);
  }

  function metrics(report: HubReport) {
    const rows = [
      { css: "", symbol: "list-todo", label: "Sessions", count: report.sessions.length },
      { css: "active", symbol: "circle-play", label: "In progress", count: report.sessions.filter(({ state }) => state === "active").length },
      { css: "blocked", symbol: "circle-minus", label: "Blocked", count: report.sessions.filter(({ state }) => state === "blocked").length },
      { css: "attention", symbol: "message-circle-question-mark", label: "Needs you", count: report.questions.length },
    ];
    element("overview").innerHTML = rows.map(({ css, symbol, label, count }) =>
      `<div class="metric ${css}"><dt><span class="metric-icon">${icon(symbol, true)}</span>${label}</dt><dd>${count}</dd></div>`,
    ).join("");
  }

  function focusQueueHeading() {
    const heading = element("sessions-title");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function renderQuestions(report: HubReport) {
    if (questions.contains(document.activeElement) && document.activeElement?.matches("[data-native-chat]")) {
      focusQueueHeading();
    }
    questions.hidden = filter !== "all" && filter !== "attention";
    const list = element("workstream-question-list");
    const names = new Map(report.sessions.map(({ id, name }) => [id, name]));
    list.innerHTML = report.questions.length ? report.questions.map((question) => `<article class="ask hub-question" data-hub-question="${text(question.id)}">
      <div class="ask-heading">
        <div>
          <p class="question-session">${text((question.sessionId && names.get(question.sessionId)) || "No session assigned")}</p>
          <h3>${text(question.title)}</h3>
          <p>${text(question.reason)} ${evidence(question.source)}</p>
        </div>
        <a class="ask-chat-link" data-native-chat hidden>Open chat</a>
      </div>
      <dl class="question-facts">
        <div><dt>Target</dt><dd>${text(question.target ?? "Not recorded")}</dd></div>
        <div><dt>Revision</dt><dd>${text(question.targetRevision ?? "Not recorded")}</dd></div>
        <div><dt>Answer channel</dt><dd>${text(question.channel ?? "Not recorded")}</dd></div>
      </dl>
      ${question.recommendation && !question.options.some(({ recommended }) => recommended)
        ? `<p><strong>Recommendation</strong> ${text(question.recommendation)}</p>` : ""}
      ${question.options.length ? `<ul class="ask-options">${question.options.map((option) => `
        <li class="choice-row${option.recommended ? " recommended-option" : ""}">
          <div class="choice-summary"><div class="choice-heading"><strong>${text(option.label)}</strong>
            ${option.recommended ? '<span class="recommendation-label">Recommended</span>' : ""}</div>
            ${option.detail ? `<p>${text(option.detail)}</p>` : ""}
            ${option.authorization ? `<p class="option-authority">Allows ${text(option.authorization)}</p>` : ""}</div>
          ${option.reply ? `<div class="choice-action reply"><code>${text(option.reply)}</code></div>` : ""}
        </li>`).join("")}</ul>` : ""}
      <p class="native-guidance" data-native-guidance>Find the original question in native chat.</p>
    </article>`).join("") : '<p class="empty">No unanswered questions.</p>';
    updateLinks();
  }

  function updateLinks() {
    const active = state === "fresh" && linksConfirmed;
    const pairings = new Map(retained?.pairings.map(({ questionId, pairingId }) => [questionId, pairingId]));
    for (const card of questions.querySelectorAll<HTMLElement>("[data-hub-question]")) {
      const link = card.querySelector<HTMLAnchorElement>("[data-native-chat]")!;
      const guidance = card.querySelector<HTMLElement>("[data-native-guidance]")!;
      const questionId = card.dataset.hubQuestion!;
      const pairingId = pairings.get(questionId);
      if (document.activeElement === link && (!pairingId || state !== "fresh")) focusQueueHeading();
      link.hidden = !pairingId;
      if (active && retained?.grantId && pairingId) {
        const { storeId, grantId, revision } = retained;
        const selectors = new URLSearchParams({ storeId, grantId, revision: String(revision), questionId, pairingId });
        link.href = config.scope + "/open?" + selectors;
        link.removeAttribute("aria-disabled");
        link.removeAttribute("tabindex");
        guidance.hidden = true;
      } else {
        link.removeAttribute("href");
        link.setAttribute("aria-disabled", "true");
        link.tabIndex = -1;
        guidance.hidden = false;
      }
    }
  }

  function renderQueue(report: HubReport) {
    const expanded = new Set([...sessionsList.querySelectorAll<HTMLDetailsElement>("details[open]")].map((row) => row.dataset.session));
    const focused = document.activeElement?.closest<HTMLDetailsElement>("details[data-session]")?.dataset.session;
    const visible = filter === "attention" ? [] : report.sessions.filter(({ state }) => filter === "all" || filter === state);
    sessionsList.hidden = filter === "attention";
    const empty = element("sessions-empty");
    empty.hidden = filter === "attention" || Boolean(visible.length);
    empty.textContent = report.sessions.length ? "No sessions match this filter." : "No sessions have been reported.";
    sessionsList.innerHTML = visible.map((session) => `<li><details class="session" data-session="${text(session.id)}" ${expanded.has(session.id) ? "open" : ""}>
      <summary><span><span class="session-name"><strong>${text(session.name)}</strong></span>
      <span class="session-activity">${text(session.activity)}</span></span>
      <span class="status ${session.state}">${session.state === "attention" ? "Waiting" : sessionStates[session.state]}</span></summary>
      <div class="session-detail"><dl class="facts">
      <div class="fact"><dt>Waiting on</dt><dd>${session.blockers.map((item) => `<span>${text(blockerLabel(item))}</span>`).join("") || "None reported"}</dd></div>
      <div class="fact"><dt>Next step</dt><dd>${text(session.next)}</dd></div>
      <div class="fact"><dt>From you</dt><dd>${text(session.owner)}</dd></div></dl>${renderSessionMeta(session)}</div>
    </details></li>`).join("");
    if (focused) [...sessionsList.querySelectorAll<HTMLDetailsElement>("details")].find((row) => row.dataset.session === focused)
      ?.querySelector("summary")?.focus({ preventScroll: true });
  }

  function renderReport(report: HubReport) {
    const active = report.sessions.filter(({ state }) => state === "active");
    const blocked = report.sessions.find(({ state }) => state === "blocked");
    const lead = blocked ?? active[0];
    element("workstream-title").textContent = report.source;
    const observed = element("snapshot-date");
    observed.hidden = false;
    observed.innerHTML = `Observed <time datetime="${text(report.observedAt)}">${text(report.observedAt)}</time>`;
    element("workstream-description").textContent = "Reported by the orchestrator";
    element("progress-copy").textContent = lead?.activity ?? "No active work is reported.";
    element("progress-active").textContent = active.map(({ name }) => name).join(" · ") || "No active sessions.";
    element("progress-blockers").textContent = blocked?.blockers.map(blockerLabel).join(" · ") || "No reported blockers.";
    element("progress-next").textContent = lead?.next ?? "No next step is recorded.";
    element("built-outcomes").innerHTML = history(report.deliveries, true);
    element("unlinked-outcomes").innerHTML = history(report.decisions);
    element("unlinked-decisions").hidden = filter !== "all";
    const coverage = element("history-coverage");
    coverage.hidden = false;
    coverage.textContent = report.historyCoverage === "complete" ? "Complete recorded history" :
      report.historyRange ? "Incomplete history · " + report.historyRange.start + " to " + report.historyRange.end :
      report.historyCoverage === "unknown" ? "Incomplete history · Coverage unknown" : "Incomplete history";
    metrics(report);
    renderQuestions(report);
    renderQueue(report);
  }

  function renderStatus() {
    const node = element("read-status");
    const labels = { empty: "Empty", unavailable: "Unavailable", fresh: "Fresh", stale: "Stale" };
    const messages = {
      empty: "This workstream has no published report.",
      unavailable: "The dashboard could not load a report.",
      fresh: "",
      stale: "Showing the last report. Native chat links are disabled.",
    };
    node.innerHTML = `<strong class="report-state ${state}">${labels[state]}</strong>`
      + (messages[state] ? `<span>${messages[state]}</span>` : "")
      + (lastReadAt ? `<span>Last read <time datetime="${text(lastReadAt)}">${text(dateTime.format(new Date(lastReadAt)))}</time></span>` : "");
    element("workstream-view").hidden = !retained?.report;
    updateLinks();
  }

  function expire() {
    window.clearTimeout(staleTimer);
    freshness = undefined;
    linksConfirmed = false;
    state = "stale";
    renderStatus();
  }

  function budgetLeft(sample: NonNullable<typeof freshness>) {
    const elapsed = Math.max(0, performance.now() - sample.elapsedStart, Date.now() - sample.wallStart);
    return sample.remainingMs - elapsed;
  }

  async function check() {
    window.clearTimeout(refreshTimer);
    if (freshness && budgetLeft(freshness) <= 0) expire();
    const current = ++sequence;
    const elapsedStart = performance.now();
    const wallStart = Date.now();
    try {
      const response = await fetch(config.scope + "/view", { cache: "no-store", signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error("Unavailable");
      const next = await response.json() as PrivateView;
      if (current !== sequence) return;
      lastReadAt = new Date().toISOString();
      const different = next.revision !== retained?.revision || next.storeId !== retained?.storeId;
      retained = next;
      state = next.state;
      const sample = { remainingMs: next.remainingMs, elapsedStart, wallStart };
      const remaining = budgetLeft(sample);
      window.clearTimeout(staleTimer);
      if (state === "fresh" && remaining <= 0) state = "stale";
      linksConfirmed = state === "fresh";
      freshness = linksConfirmed ? sample : undefined;
      if (linksConfirmed) staleTimer = window.setTimeout(expire, Math.min(remaining, 0x7fffffff));
      if (next.report && different) renderReport(next.report);
      renderStatus();
    } catch {
      if (current !== sequence) return;
      window.clearTimeout(staleTimer);
      freshness = undefined;
      state = retained?.report ? "stale" : "unavailable";
      linksConfirmed = false;
      renderStatus();
    } finally {
      if (current === sequence && document.visibilityState === "visible") refreshTimer = window.setTimeout(check, Math.max(0, 15_000 - (performance.now() - elapsedStart)));
    }
  }

  function resume() {
    linksConfirmed = false;
    updateLinks();
    if (document.visibilityState === "visible") void check();
  }

  for (const button of filters) button.addEventListener("click", () => {
    const selected = button.dataset.filter;
    if (selected !== "all" && !isSessionState(selected)) return;
    filter = selected;
    for (const choice of filters) choice.setAttribute("aria-pressed", String(choice === button));
    element("unlinked-decisions").hidden = filter !== "all";
    if (retained?.report) {
      // Changing the filter keeps question text and pairing controls in place.
      questions.hidden = filter !== "all" && filter !== "attention";
      renderQueue(retained.report);
    }
  });
  window.addEventListener("focus", resume);
  window.addEventListener("pageshow", resume);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") resume();
    else {
      ++sequence;
      window.clearTimeout(refreshTimer);
      linksConfirmed = false;
      updateLinks();
    }
  });
  resume();
}

const hubConfig = (window as Window & { workstreamHub?: BrowserConfig }).workstreamHub;
if (hubConfig) privateDashboard(hubConfig);
else void refresh();
