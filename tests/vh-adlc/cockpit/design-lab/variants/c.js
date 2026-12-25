// Variant C, "Ledger". The densest reading: one status sentence, an aligned
// ledger of readings with source and age on every row, an agent outline and a
// newest-first event log in place of the bar timeline.
import {
  activityLabels, clockExact, compact, contextTone, countSummary, derive, duration, exact, h, hostName, icon,
  loadingLabel, meter, morph, notice, percent, provenance, resetText, shortId, skeleton, stateTag,
} from "../shared.js";

export const css = ["./tokens.css", "./variants/c.css"];

function head(view, d, pinned) {
  const node = h("header", { class: "c-head" }, h("h1", { class: "sr-only" }, "Session Cockpit"));
  if (!d) {
    node.append(h("p", { class: "c-status" }, h("span", { class: "state" }, icon("disconnected"), h("span", { class: "state-label" }, "Not connected"))));
    return node;
  }
  node.append(h("p", { class: "c-status" }, stateTag(d.activity),
    h("span", { class: "c-chat" }, hostName(view.binding.host), " ", h("code", { title: view.binding.sessionId }, shortId(view.binding.sessionId)),
      pinned ? h("span", { class: "tag" }, "Pinned to this chat") : null)));
  const acts = d.attention.filter((item) => item.tone !== "neutral");
  const list = h("ul", { class: "c-alerts" });
  for (const item of acts) {
    list.append(h("li", { "data-tone": item.tone, "data-key": item.title }, icon(item.icon),
      h("span", {}, item.target ? h("a", { href: `#agent-${item.target}` }, item.title) : item.title)));
  }
  node.append(acts.length ? list : h("p", { class: "c-clear" }, "Nothing needs you right now."));
  return node;
}

function row(label, value, extra, metric) {
  return h("div", { class: "c-row", "data-key": label, "data-missing": metric.status === "unavailable" || null },
    h("dt", {}, label),
    h("dd", { class: "c-value" }, h("span", { class: "c-figure" }, value), extra ?? null),
    h("dd", { class: "c-prov" }, provenance(metric)));
}

function ledger(view, d, now) {
  const { metrics: m } = d;
  const list = h("dl", { class: "c-ledger" });
  if (m.model.value) list.append(row("Model", m.model.value, null, m.model));
  if (d.contextPct !== null) {
    list.append(row("Context", `${compact(d.used)} / ${compact(d.capacity)}`,
      h("span", { class: "c-bar" }, meter("Context used", d.contextPct, contextTone(d.contextPct)), h("span", {}, percent(d.contextPct))),
      m.contextUsed));
  } else if (d.used !== null) {
    list.append(row("Context", `${exact(d.used)} tokens`, null, m.contextUsed));
  }
  if (m.cacheRead.value !== null) list.append(row("Cache read", `${exact(m.cacheRead.value)} tokens`, null, m.cacheRead));
  if (m.cacheWrite.value !== null) list.append(row("Cache written", `${exact(m.cacheWrite.value)} tokens`, null, m.cacheWrite));
  if (d.cacheLeftMs !== null) {
    list.append(row("Cache expiry", d.cacheLeftMs > 0 ? `in ${duration(d.cacheLeftMs)}` : "Expired",
      h("span", { class: "meta" }, clockExact(m.cacheExpiry.value)), m.cacheExpiry));
  }
  for (const window of m.planWindows.value ?? []) {
    list.append(row(window.name.replace(" window", ""), `${percent(window.usedPercent)} used`,
      h("span", { class: "c-bar" }, meter(`${window.name} used`, window.usedPercent, window.usedPercent >= 80 ? "attention" : "running"),
        window.resetAt === null ? null : h("span", { class: "meta" }, `resets ${resetText(window.resetAt, now)}`)),
      m.planWindows));
  }
  const node = h("section", { class: "c-session", "aria-labelledby": "c-session" }, h("h2", { id: "c-session" }, "Session"), list);
  if (d.missing.length) {
    node.append(h("p", { class: "c-missing" }, `Not reported by ${hostName(view.binding.host)}: `,
      d.missing.map((metric) => metric.label.toLowerCase()).join(", "), "."));
  }
  const { policy: p } = view;
  const policy = h("dl", { class: "c-ledger c-policy" },
    h("div", { class: "c-row" }, h("dt", {}, "Idle policy"),
      h("dd", { class: "c-value" }, h("span", { class: "c-figure" }, p.selected),
        h("span", { class: "meta" }, p.nextAction ?? "nothing scheduled")),
      h("dd", { class: "c-prov" }, provenance(p))));
  for (const option of p.alternatives) {
    policy.append(h("div", { class: "c-row", "data-missing": "", "data-key": option.name }, h("dt", {}, option.name),
      h("dd", { class: "c-value" }, h("span", { class: "c-figure" }, option.available ? "Available" : "Unavailable")),
      h("dd", { class: "c-prov" }, option.reason, option.manual ? ` ${option.manual}` : "")));
  }
  node.append(policy);
  return node;
}

function outline(d) {
  const node = h("section", { class: "c-agents", "aria-labelledby": "c-agents" },
    h("h2", { id: "c-agents" }, `Agents · ${d.agents.length}`));
  if (!d.agents.length) {
    node.append(h("p", { class: "c-empty" }, "No confirmed child agents."));
    return node;
  }
  node.append(h("p", { class: "meta c-counts" }, countSummary(d.counts)));
  const list = h("ul", { class: "c-outline" });
  for (const agent of d.agents) {
    list.append(h("li", { id: `agent-${agent.id}`, "data-key": agent.id, "data-state": agent.state, style: `--depth:${Math.min(agent.depth, 4)}` },
      icon(agent.state), h("span", { class: "c-agent" }, agent.name),
      h("span", { class: "c-state" }, [activityLabels[agent.state], agent.reason].filter(Boolean).join(" · ")),
      h("span", { class: "num c-elapsed" }, agent.elapsedMs === null ? "no timing" : duration(agent.elapsedMs))));
  }
  node.append(list);
  return node;
}

export function log(d) {
  const events = [];
  for (const agent of d.agents) {
    if (agent.startedAt === null) continue;
    events.push({ at: agent.startedAt, state: "running", text: `${agent.name} started` });
    if (["completed", "failed", "stopped"].includes(agent.state) && agent.endedAt !== null) {
      events.push({ at: agent.endedAt, state: agent.state,
        text: `${agent.name} ${activityLabels[agent.state].toLowerCase()} after ${duration(agent.elapsedMs)}` });
    }
  }
  events.sort((a, b) => b.at - a.at);
  const node = h("section", { class: "c-log", "aria-labelledby": "c-log" }, h("h2", { id: "c-log" }, "History"));
  if (!events.length) {
    node.append(h("p", { class: "c-empty" }, "No child activity yet."));
    return node;
  }
  const list = h("ol", { reversed: true });
  for (const event of events.slice(0, 8)) {
    list.append(h("li", { "data-state": event.state, "data-key": `${event.at}${event.text}` },
      h("time", {}, clockExact(event.at)), icon(event.state), h("span", {}, event.text)));
  }
  node.append(list);
  if (events.length > 8) node.append(h("small", {}, `${events.length - 8} earlier events not shown`));
  return node;
}

export function render(root, view, { now, pinned = false } = {}) {
  const next = document.createElement("div");
  if (!view) {
    next.append(h("header", { class: "c-head" }, skeleton(["10rem", "13rem"])), loadingLabel(),
      h("div", { class: "c-body" },
        h("section", { class: "c-session" }, skeleton(["5rem", "100%", "100%", "100%", "100%", "100%"], "rows")),
        h("div", { class: "c-side" }, h("section", { class: "c-agents" }, skeleton(["5rem", "100%", "100%", "100%"], "rows")))));
  } else if (view.binding.status !== "bound") {
    next.append(head(view, null, pinned), notice(view.binding));
  } else {
    const d = derive(view, now);
    next.append(head(view, d, pinned),
      h("div", { class: "c-body" }, ledger(view, d, now), h("div", { class: "c-side" }, outline(d), log(d))));
  }
  morph(root, next);
}
