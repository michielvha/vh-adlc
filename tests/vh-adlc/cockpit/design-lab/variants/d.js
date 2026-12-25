// Variant D, "Combined", from the owner's review of A, B and C.
//   From A: the headline, the needs-attention list and the agent list whose
//           rows are tree node and timeline span at once.
//   From B: the idle policy chooser and a source-and-age line under every reading.
//   From C: exact ledger readings (tokens, cache read and written, expiry time).
//           C's history log is left out: the agent rows already carry the timeline.
// Added on the owner's second review: an account-wide "Other chats that need
// you" list under the headline (fixture data in the lab, see others.js), and
// plan windows raise attention again when near their limit.
import { agents, attention } from "./a.js";
import { policy } from "./b.js";
import { observeOthers, othersView } from "../others.js";
import {
  clockExact, contextTone, derive, duration, exact, h, hostName, icon, limits, loadingLabel, meter, morph,
  notice, percent, provenance, resetText, shortId, skeleton,
} from "../shared.js";

export const css = ["./tokens.css", "./variants/a.css", "./variants/b.css", "./variants/d.css"];
export const usesOthers = true;

function head(view, d, pinned) {
  const node = h("header", { class: "a-head", "data-state": d?.headline ?? "unknown" });
  node.append(h("h1", {}, h("span", { class: "sr-only" }, "Session Cockpit: "),
    d ? icon(d.headline) : icon("disconnected"), d ? d.headlineLabel : "Not connected"));
  if (d) {
    node.append(h("p", { class: "a-sub" }, h("span", {}, hostName(view.binding.host)),
      h("code", { title: view.binding.sessionId }, shortId(view.binding.sessionId)),
      pinned ? h("span", { class: "tag" }, "Pinned to this chat") : null));
  }
  return node;
}

function row(label, figure, extra, bar, metric) {
  return h("div", { class: "d-row", "data-key": label },
    h("dt", {}, label),
    h("dd", {},
      h("p", { class: "d-value" }, h("span", { class: "d-figure" }, figure),
        extra ? h("span", { class: "meta" }, extra) : null),
      bar, h("small", {}, provenance(metric))));
}

function session(view, d, now) {
  const { metrics: m } = d;
  const list = h("dl", { class: "d-ledger" });
  if (m.model.value) list.append(row("Model", m.model.value, null, null, m.model));
  if (d.contextPct !== null) {
    list.append(row("Context", `${percent(d.contextPct)} full`, `${exact(d.used)} of ${exact(d.capacity)} tokens`,
      meter("Context used", d.contextPct, contextTone(d.contextPct)), m.contextUsed));
  } else if (d.used !== null) {
    list.append(row("Context", `${exact(d.used)} tokens`, "capacity not reported", null, m.contextUsed));
  }
  if (d.cacheLeftMs !== null) {
    list.append(row("Cache expiry", d.cacheLeftMs > 0 ? `${duration(d.cacheLeftMs)} left` : "Expired",
      `at ${clockExact(m.cacheExpiry.value)}`, null, m.cacheExpiry));
  }
  if (m.cacheRead.value !== null) list.append(row("Cache read", `${exact(m.cacheRead.value)} tokens`, "last turn", null, m.cacheRead));
  if (m.cacheWrite.value !== null) list.append(row("Cache written", `${exact(m.cacheWrite.value)} tokens`, "last turn", null, m.cacheWrite));
  for (const window of m.planWindows.value ?? []) {
    list.append(row(window.name, `${percent(window.usedPercent)} used`,
      window.resetAt === null ? "reset time not reported" : `resets ${resetText(window.resetAt, now)}`,
      meter(`${window.name} used`, window.usedPercent, window.usedPercent >= limits.planWarn ? "attention" : "running"), m.planWindows));
  }
  const node = h("section", { class: "d-session", "aria-labelledby": "d-session" }, h("h2", { id: "d-session" }, "Session"), list);
  if (d.missing.length) {
    node.append(h("p", { class: "a-missing" }, h("strong", {}, `Not reported by ${hostName(view.binding.host)}: `),
      d.missing.map((metric) => metric.label.toLowerCase()).join(", "), ". ",
      d.missing[0].reason));
  }
  return node;
}

export function render(root, view, { now, pinned = false, others = null } = {}) {
  const next = document.createElement("div");
  if (!view) {
    // Keyed apart from the loaded sections, so the first snapshot replaces the
    // placeholders where they stand instead of sliding them down the pane.
    const part = (className, rows) => h("section", { class: className, "data-key": "loading" }, skeleton(rows));
    next.append(h("header", { class: "a-head", "data-key": "loading" }, skeleton(["9rem", "11rem"])), loadingLabel(),
      part("o-others", ["11rem", "100%"]), part("a-attention", ["7rem", "100%"]), part("a-agents", ["6rem", "100%", "100%", "100%"]),
      part("d-session", ["6rem", "100%", "100%", "100%", "100%"]));
  } else if (view.binding.status !== "bound") {
    next.append(head(view, null, pinned), notice(view.binding));
  } else {
    const d = derive(view, now);
    next.append(head(view, d, pinned), othersView(observeOthers(others, view.binding.sessionId, now), view.binding.host),
      attention(d, "This chat needs attention"), agents(d), session(view, d, now), policy(view));
  }
  morph(root, next);
}
