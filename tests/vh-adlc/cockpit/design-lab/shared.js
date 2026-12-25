// Helpers the three lab variants share. Each variant reads the same view model
// that the shipped panel reads (observeSession in claude/hooks/observe.js) and
// only decides how to draw it.
import { activityLabels } from "/plugins/vh-adlc-cockpit/observe.js";

export { activityLabels };

const svgNs = "http://www.w3.org/2000/svg";
const full = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const clockFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const clockSeconds = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" });
const hosts = { codex: "Codex", claude: "Claude Code" };

// Thresholds are lab assumptions. The spec names none, so the owner should
// confirm them with the variant.
export const limits = { contextWarn: 80, contextFull: 95, planWarn: 80, cacheSoonMs: 120_000 };

// States in the order a reader should meet them: what needs a person first.
export const stateOrder = ["waiting-permission", "failed", "running", "waiting", "completed", "stopped", "unknown", "idle"];

export function h(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (name === "class") node.className = value;
    else node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

const iconPaths = {
  running: [["circle", { cx: 8, cy: 8, r: 4.5, fill: "currentColor" }]],
  idle: [["circle", { cx: 8, cy: 8, r: 4.5, fill: "none", stroke: "currentColor", "stroke-width": 1.75 }]],
  waiting: [
    ["rect", { x: 4, y: 3.5, width: 2.75, height: 9, rx: 0.8, fill: "currentColor" }],
    ["rect", { x: 9.25, y: 3.5, width: 2.75, height: 9, rx: 0.8, fill: "currentColor" }],
  ],
  "waiting-permission": [
    ["path", { d: "M8 1.6 15 14H1L8 1.6Z", fill: "currentColor" }],
    ["path", { d: "M8 6.2v3.6M8 11.6v.2", stroke: "var(--icon-knockout)", "stroke-width": 1.7, "stroke-linecap": "round" }],
  ],
  completed: [["path", { d: "M2.8 8.6 6.3 12 13.2 4.4", fill: "none", stroke: "currentColor", "stroke-width": 2.1, "stroke-linecap": "round", "stroke-linejoin": "round" }]],
  failed: [["path", { d: "M3.6 3.6 12.4 12.4M12.4 3.6 3.6 12.4", fill: "none", stroke: "currentColor", "stroke-width": 2.1, "stroke-linecap": "round" }]],
  stopped: [["rect", { x: 3.5, y: 3.5, width: 9, height: 9, rx: 1.5, fill: "currentColor" }]],
  unknown: [
    ["circle", { cx: 8, cy: 8, r: 5.6, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-dasharray": "2.4 2" }],
    ["path", { d: "M8 7.2v2.4M8 5.4v.2", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round" }],
  ],
  disconnected: [
    ["circle", { cx: 8, cy: 8, r: 5.8, fill: "none", stroke: "currentColor", "stroke-width": 1.6 }],
    ["path", { d: "M4 12 12 4", stroke: "currentColor", "stroke-width": 1.6, "stroke-linecap": "round" }],
  ],
  question: [
    ["path", { d: "M2 3.2h12v8H8.6L5 14v-2.8H2Z", fill: "currentColor" }],
    ["path", { d: "M6.6 6.1a1.5 1.5 0 1 1 2 1.4c-.4.2-.6.4-.6.8M8 9.9v.1", fill: "none", stroke: "var(--icon-knockout)", "stroke-width": 1.2, "stroke-linecap": "round" }],
  ],
  lock: [
    ["rect", { x: 3.5, y: 7, width: 9, height: 6.5, rx: 1.4, fill: "currentColor" }],
    ["path", { d: "M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7", fill: "none", stroke: "currentColor", "stroke-width": 1.6 }],
  ],
};

export function icon(name) {
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  for (const [tag, attrs] of iconPaths[name] ?? iconPaths.unknown) {
    const shape = document.createElementNS(svgNs, tag);
    for (const [key, value] of Object.entries(attrs)) shape.setAttribute(key, value);
    svg.append(shape);
  }
  return svg;
}

// A state is always an icon shape plus its words. Colour only repeats it.
export function stateTag(state, label = activityLabels[state]) {
  return h("span", { class: "state", "data-state": state }, icon(state), h("span", { class: "state-label" }, label));
}

export function duration(milliseconds) {
  if (milliseconds === null || milliseconds === undefined) return "Unknown";
  const seconds = Math.max(0, Math.floor(milliseconds / 1_000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export function compact(value) {
  if (value < 1_000) return String(value);
  if (value < 100_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  if (value < 1_000_000) return `${Math.round(value / 1_000)}k`;
  return `${(value / 1_000_000).toFixed(2).replace(/0$/, "").replace(/\.0$/, "")}M`;
}

export const exact = (value) => full.format(value);
export const clock = (time) => clockFormat.format(time);
export const clockExact = (time) => clockSeconds.format(time);
export const percent = (value) => `${full.format(Math.round(value))}%`;
export const resetText = (time, now) => time - now < 20 * 3_600_000 ? clock(time) : dayFormat.format(time);
export const hostName = (host) => Object.hasOwn(hosts, host) ? hosts[host] : host;
export const shortId = (id) => id.length > 14 ? `${id.slice(0, 4)}…${id.slice(-4)}` : id;

// The same words the shipped panel uses for where a reading came from.
export function provenance(metric) {
  return [
    metric.estimated ? "Estimated" : null,
    metric.status === "stale" ? "Stale" : null,
    metric.source ?? "Source unknown",
    metric.ageMs === null ? "Age unknown" : `${duration(metric.ageMs)} ago`,
  ].filter(Boolean).join(" · ");
}

export function contextTone(pct) {
  if (pct === null) return "neutral";
  return pct >= limits.contextFull ? "failed" : pct >= limits.contextWarn ? "attention" : "running";
}

export function meter(label, pct, tone = "running") {
  const value = Math.max(0, Math.min(100, pct));
  return h("div", {
    class: "meter", role: "meter", "aria-label": label, "data-tone": tone,
    "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(value),
  }, h("div", { class: "meter-fill", style: `width:${value.toFixed(1)}%` }));
}

export function stateBar(counts, total) {
  const bar = h("div", { class: "statebar", "aria-hidden": "true" });
  for (const state of stateOrder) {
    if (counts[state]) bar.append(h("span", { "data-state": state, style: `flex-grow:${counts[state]}` }));
  }
  if (!total) bar.append(h("span", { "data-state": "none", style: "flex-grow:1" }));
  return bar;
}

export function derive(view, now) {
  const metrics = Object.fromEntries(view.telemetry.map((metric) => [metric.key, metric]));
  const activity = Object.keys(activityLabels).find((key) => activityLabels[key] === metrics.activity?.value) ?? "unknown";
  const used = metrics.contextUsed?.value ?? null;
  const capacity = metrics.contextCapacity?.value ?? null;
  const contextPct = used !== null && capacity ? used / capacity * 100 : null;
  const cacheLeftMs = metrics.cacheExpiry?.value != null ? metrics.cacheExpiry.value - now : null;

  const counts = {};
  const depth = new Map([[view.binding.sessionId, -1]]);
  const agents = view.agents.map((agent) => {
    counts[agent.state] = (counts[agent.state] ?? 0) + 1;
    const level = (depth.get(agent.parentId) ?? -1) + 1;
    depth.set(agent.id, level);
    return { ...agent, depth: level };
  });

  const timed = agents.filter((agent) => agent.elapsedMs !== null);
  const range = timed.length ? {
    start: Math.min(...timed.map((agent) => agent.startedAt)),
    end: Math.max(...timed.map((agent) => agent.endedAt)),
  } : null;
  const span = (agent) => {
    if (!range || agent.elapsedMs === null) return null;
    const total = Math.max(1, range.end - range.start);
    return { left: (agent.startedAt - range.start) / total * 100, width: agent.elapsedMs / total * 100 };
  };

  const attention = [];
  for (const agent of agents) {
    if (agent.state === "waiting-permission") {
      attention.push({ tone: "attention", icon: "waiting-permission", target: agent.id,
        title: `${agent.name} is waiting for permission`, detail: "Answer the request in the chat." });
    }
  }
  for (const agent of agents) {
    if (agent.state === "failed") {
      attention.push({ tone: "failed", icon: "failed", target: agent.id, title: `${agent.name} failed`,
        detail: agent.elapsedMs === null ? "Timing unavailable." : `Ended ${clock(agent.endedAt)} after ${duration(agent.elapsedMs)}.` });
    }
  }
  if (contextPct !== null && contextPct >= limits.contextWarn) {
    const manual = view.policy.alternatives.find((option) => option.manual)?.manual;
    attention.push({ tone: contextTone(contextPct), icon: "waiting-permission",
      title: `Context is ${percent(contextPct)} full`, detail: manual ?? `${compact(capacity - used)} tokens left.` });
  }
  for (const window of metrics.planWindows?.value ?? []) {
    if (window.usedPercent >= limits.planWarn) {
      attention.push({ tone: "attention", icon: "waiting-permission", scope: "account", title: `${window.name} is ${percent(window.usedPercent)} used`,
        detail: window.resetAt === null ? "Reset time not reported." : `Resets ${resetText(window.resetAt, now)}.` });
    }
  }
  if (cacheLeftMs !== null && cacheLeftMs < limits.cacheSoonMs) {
    attention.push({ tone: "neutral", icon: "unknown",
      title: cacheLeftMs <= 0 ? "The prompt cache has expired" : `Prompt cache expires in ${duration(cacheLeftMs)}`,
      detail: metrics.cacheExpiry.estimated ? "Estimated by the adapter, not reported by the host." : "The next turn after that rewrites the cache." });
  }
  const stale = view.telemetry.filter((metric) => metric.status === "stale");
  if (stale.length) {
    attention.push({ tone: "neutral", icon: "unknown",
      title: `${stale.map((metric) => metric.label).join(", ")}: old reading`,
      detail: `Last read ${duration(Math.max(...stale.map((metric) => metric.ageMs)))} ago.` });
  }
  if (counts.unknown) {
    attention.push({ tone: "neutral", icon: "unknown",
      title: counts.unknown === 1 ? "1 agent has no recent reading" : `${counts.unknown} agents have no recent reading`,
      detail: "Their state is shown as Unknown." });
  }

  const needsYou = attention.some((item) => item.tone === "attention" && item.target);
  return {
    metrics, activity, headline: needsYou ? "waiting-permission" : activity,
    headlineLabel: needsYou ? "Waiting for you" : activityLabels[activity],
    used, capacity, contextPct, cacheLeftMs, counts, agents, range, span, attention,
    missing: view.telemetry.filter((metric) => metric.status === "unavailable"),
  };
}

export function countSummary(counts) {
  return stateOrder.filter((state) => counts[state])
    .map((state) => `${counts[state]} ${activityLabels[state].toLowerCase()}`).join(", ");
}

// Binding failures: say what happened, then what to do, and keep the pane's
// outline so reconnecting does not move the page.
export function notice(binding) {
  const [title, ...rest] = binding.reason.split(". ");
  const titles = { mismatch: "The active chat changed", stale: "The chat connection expired", unbound: "No chat is connected" };
  return h("div", { class: "notice", role: "status" },
    icon("disconnected"),
    h("div", {},
      h("p", { class: "notice-title" }, titles[binding.status] ?? title.replace(/\.$/, "")),
      h("p", { class: "notice-body" }, binding.status === "unbound" ? binding.reason : rest.join(". ") || binding.reason),
      h("p", { class: "notice-foot" }, "Readings from the earlier chat are hidden.")));
}

export function skeleton(rows, className = "") {
  const block = h("div", { class: `skeleton ${className}`, "aria-hidden": "true" });
  for (const width of rows) block.append(h("span", { class: "bone", style: `width:${width}` }));
  return block;
}

export function loadingLabel() {
  return h("p", { class: "sr-only", role: "status" }, "Loading session readings");
}

// Update the live tree in place. The shipped panel replaces every node once a
// second, which drops keyboard focus, closes disclosures and resets scrolling.
export function morph(from, to) {
  const current = [...from.childNodes];
  const next = [...to.childNodes];
  for (let index = 0; index < Math.max(current.length, next.length); index++) {
    const a = current[index];
    const b = next[index];
    if (!b) { a.remove(); continue; }
    if (!a) { from.append(b); continue; }
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.dataset?.key !== b.dataset?.key) { a.replaceWith(b); continue; }
    if (a.nodeType !== Node.ELEMENT_NODE) { if (a.data !== b.data) a.data = b.data; continue; }
    for (const { name, value } of [...b.attributes]) {
      if (name !== "open" && a.getAttribute(name) !== value) a.setAttribute(name, value);
    }
    for (const { name } of [...a.attributes]) {
      if (name !== "open" && !b.hasAttribute(name)) a.removeAttribute(name);
    }
    morph(a, b);
  }
}

export function sourcesTable(view) {
  const table = h("table", { class: "sources" },
    h("thead", {}, h("tr", {}, ...["Reading", "Source", "Age"].map((text) => h("th", { scope: "col" }, text)))));
  const body = h("tbody");
  for (const metric of view.telemetry) {
    const flags = [metric.estimated ? "Estimated" : null, metric.status === "stale" ? "Stale" : null,
      metric.status === "unavailable" ? "Not reported" : null].filter(Boolean).join(", ");
    body.append(h("tr", {},
      h("th", { scope: "row" }, metric.label, flags ? h("small", {}, flags) : null),
      h("td", {}, metric.source ?? "Source unknown", metric.reason ? h("small", {}, metric.reason) : null),
      h("td", { class: "num" }, metric.ageMs === null ? "Unknown" : duration(metric.ageMs))));
  }
  body.append(h("tr", {},
    h("th", { scope: "row" }, "Idle policy"), h("td", {}, view.policy.source ?? "Source unknown"),
    h("td", { class: "num" }, view.policy.ageMs === null ? "Unknown" : duration(view.policy.ageMs))));
  table.append(body);
  return table;
}
