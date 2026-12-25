// Variant A, "Triage". The pane answers one question first: does this chat
// need me? Then agents as one tree whose rows carry their own timeline span,
// then the slow gauges.
import {
  activityLabels, clock, compact, contextTone, countSummary, derive, duration, h, hostName, icon,
  loadingLabel, meter, morph, notice, percent, provenance, resetText, shortId, skeleton, sourcesTable,
  stateBar,
} from "../shared.js";

export const css = ["./tokens.css", "./variants/a.css"];

export function head(view, d, pinned) {
  const node = h("header", { class: "a-head", "data-state": d?.headline ?? "unknown" });
  node.append(h("h1", {}, h("span", { class: "sr-only" }, "Session Cockpit: "),
    d ? icon(d.headline) : icon("disconnected"), d ? d.headlineLabel : "Not connected"));
  if (d) {
    node.append(h("p", { class: "a-sub" },
      h("span", {}, hostName(view.binding.host)),
      d.metrics.model.value ? h("span", {}, d.metrics.model.value) : null,
      h("code", { title: view.binding.sessionId }, shortId(view.binding.sessionId)),
      pinned ? h("span", { class: "tag" }, "Pinned to this chat") : null));
  }
  return node;
}

export function attention(d, title = "Needs attention") {
  const acts = d.attention.filter((item) => item.tone !== "neutral");
  const notes = d.attention.filter((item) => item.tone === "neutral");
  const node = h("section", { class: "a-attention", "aria-labelledby": "a-attention" },
    h("h2", { id: "a-attention" }, acts.length ? `${title} · ${acts.length}` : title));
  if (!acts.length) node.append(h("p", { class: "a-clear" }, icon("completed"), "Nothing needs you right now."));
  const list = h("ul", { class: "a-cards" });
  for (const item of acts) {
    const title = item.target ? h("a", { href: `#agent-${item.target}` }, item.title) : item.title;
    list.append(h("li", { class: "a-card", "data-tone": item.tone, "data-key": item.title },
      icon(item.icon), h("div", {}, h("p", { class: "a-card-title" }, title), h("small", {}, item.detail))));
  }
  if (acts.length) node.append(list);
  // Things worth knowing that ask nothing of the reader stay one quiet line each.
  const quiet = h("ul", { class: "a-notes" });
  for (const item of notes) quiet.append(h("li", { "data-key": item.title }, icon(item.icon), h("span", {}, item.title)));
  if (notes.length) node.append(quiet);
  return node;
}

export function agents(d) {
  const total = d.agents.length;
  const node = h("section", { class: "a-agents", "aria-labelledby": "a-agents" },
    h("div", { class: "a-section-head" }, h("h2", { id: "a-agents" }, `Agents · ${total}`),
      total ? h("p", { class: "meta" }, countSummary(d.counts)) : null));
  if (!total) {
    node.append(h("p", { class: "a-empty" }, "This chat has started no child agents. They appear here as soon as one starts."));
    return node;
  }
  node.append(stateBar(d.counts, total));
  if (d.range) {
    node.append(h("div", { class: "a-axis", "aria-hidden": "true" },
      h("span", {}, clock(d.range.start)), h("span", {}, `now ${clock(d.range.end)}`)));
  }
  const list = h("ul", { class: "a-rows" });
  for (const agent of d.agents) {
    const span = d.span(agent);
    const open = !["completed", "failed", "stopped"].includes(agent.state);
    list.append(h("li", { class: "a-row", id: `agent-${agent.id}`, "data-key": agent.id, "data-state": agent.state,
      style: `--depth:${Math.min(agent.depth, 4)}` },
    h("div", { class: "a-name" }, icon(agent.state),
      h("div", {}, h("span", { class: "a-agent" }, agent.name),
        h("small", {}, [activityLabels[agent.state], agent.reason].filter(Boolean).join(" · ")))),
    h("div", { class: "a-time num" }, agent.elapsedMs === null ? "No timing" : duration(agent.elapsedMs)),
    h("div", { class: "track", "aria-hidden": "true" }, span
      ? h("div", { class: "span", "data-open": open || null, style: `left:${span.left.toFixed(2)}%;width:${span.width.toFixed(2)}%` })
      : null)));
  }
  node.append(list);
  return node;
}

function gauge(label, value, detail, bar, metric, foot) {
  const flags = metric && (metric.estimated || metric.status === "stale")
    ? h("span", { class: "tag" }, metric.estimated ? "Estimated" : `Stale · ${duration(metric.ageMs)}`) : null;
  return h("div", { class: "a-gauge", "data-key": label },
    h("div", { class: "a-gauge-line" }, h("span", { class: "a-gauge-label" }, label),
      h("span", { class: "a-gauge-value" }, value, flags)),
    bar, detail ? h("small", {}, detail) : null, foot ? h("small", {}, foot) : null);
}

function session(view, d, now) {
  const node = h("section", { class: "a-session", "aria-labelledby": "a-session" }, h("h2", { id: "a-session" }, "Session"));
  const { metrics: m } = d;
  if (d.contextPct !== null) {
    node.append(gauge("Context", `${percent(d.contextPct)} full`, `${compact(d.used)} of ${compact(d.capacity)} tokens`,
      meter("Context used", d.contextPct, contextTone(d.contextPct)), m.contextUsed));
  } else if (d.used !== null) {
    node.append(gauge("Context", `${compact(d.used)} tokens`, "The host did not report the capacity.", null, m.contextUsed));
  }
  if (d.cacheLeftMs !== null) {
    node.append(gauge("Prompt cache", d.cacheLeftMs > 0 ? `${duration(d.cacheLeftMs)} left` : "Expired",
      `Expires ${clock(m.cacheExpiry.value)}`, null, m.cacheExpiry));
  }
  if (m.cacheRead.value !== null || m.cacheWrite.value !== null) {
    const read = m.cacheRead.value;
    const write = m.cacheWrite.value;
    node.append(gauge("Last turn cache",
      [read === null ? null : `${compact(read)} read`, write === null ? null : `${compact(write)} written`].filter(Boolean).join(" · "),
      "Tokens read from and written to the cache", null,
      m.cacheRead.status === "stale" ? m.cacheRead : m.cacheWrite));
  }
  for (const window of m.planWindows.value ?? []) {
    node.append(gauge(window.name, `${percent(window.usedPercent)} used`,
      window.resetAt === null ? null : `Resets ${resetText(window.resetAt, now)}`,
      meter(`${window.name} used`, window.usedPercent, window.usedPercent >= 80 ? "attention" : "running"), m.planWindows));
  }
  if (d.missing.length) {
    node.append(h("p", { class: "a-missing" }, h("strong", {}, `Not reported by ${hostName(view.binding.host)}: `),
      d.missing.map((metric) => metric.label.toLowerCase()).join(", "), "."));
  }
  return node;
}

function policy(view) {
  const { policy: p } = view;
  const node = h("section", { class: "a-policy", "aria-labelledby": "a-policy" },
    h("div", { class: "a-section-head" }, h("h2", { id: "a-policy" }, "Idle policy"),
      h("p", { class: "a-policy-now" }, h("strong", {}, p.selected), ` · ${p.nextAction ?? "nothing scheduled"}`)));
  const reasons = h("ul", { class: "a-reasons" });
  for (const option of p.alternatives) {
    reasons.append(h("li", { "data-key": option.name }, icon("lock"),
      h("div", {}, h("span", {}, `${option.name} · ${option.available ? "Available" : "Unavailable"}`),
        h("small", {}, option.reason), option.manual ? h("small", { class: "a-manual" }, option.manual) : null)));
  }
  node.append(h("details", {}, h("summary", {}, "Why the other policies are unavailable"), reasons,
    h("small", {}, `Last result: ${p.lastResult ?? "no automatic actions"} · ${provenance(p)}`)));
  return node;
}

export function render(root, view, { now, pinned = false } = {}) {
  const next = document.createElement("div");
  if (!view) {
    next.append(h("header", { class: "a-head" }, skeleton(["9rem", "14rem"])), loadingLabel(),
      h("section", { class: "a-attention" }, skeleton(["7rem", "100%"])),
      h("section", { class: "a-agents" }, skeleton(["6rem", "100%", "100%", "100%"], "tall")),
      h("section", { class: "a-session" }, skeleton(["6rem", "100%", "100%", "100%"], "tall")));
  } else if (view.binding.status !== "bound") {
    next.append(head(view, null, pinned), notice(view.binding));
  } else {
    const d = derive(view, now);
    next.append(head(view, d, pinned), attention(d), agents(d), session(view, d, now), policy(view),
      h("details", { class: "a-sources" }, h("summary", {}, "Sources and age of every reading"), sourcesTable(view)));
  }
  morph(root, next);
}
