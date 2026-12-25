import { activityLabels } from "./observe.js";

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const clock = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const day = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const hosts = { codex: "Codex", claude: "Claude Code" };
const svgNs = "http://www.w3.org/2000/svg";

// A reader meets states in this order: what needs a person comes first.
const stateOrder = ["waiting-permission", "failed", "running", "waiting", "completed", "stopped", "unknown", "idle"];
const terminal = ["completed", "failed", "stopped"];
const contextWarn = 80;
const contextFull = 95;
const cacheSoonMs = 120_000;

// The page is served with style-src 'self', so styles are set through the
// CSSOM and never as a style attribute.
function h(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (name === "class") node.className = value;
    else if (name === "style") for (const [property, text] of Object.entries(value)) node.style.setProperty(property, text);
    else node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

const shapes = {
  running: [["circle", { cx: 8, cy: 8, r: 4.5, class: "fill" }]],
  idle: [["circle", { cx: 8, cy: 8, r: 4.5, class: "line" }]],
  waiting: [["rect", { x: 4, y: 3.5, width: 2.75, height: 9, rx: 0.8, class: "fill" }],
    ["rect", { x: 9.25, y: 3.5, width: 2.75, height: 9, rx: 0.8, class: "fill" }]],
  "waiting-permission": [["path", { d: "M8 1.6 15 14H1L8 1.6Z", class: "fill" }],
    ["path", { d: "M8 6.2v3.6M8 11.6v.2", class: "knockout" }]],
  completed: [["path", { d: "M2.8 8.6 6.3 12 13.2 4.4", class: "line heavy" }]],
  failed: [["path", { d: "M3.6 3.6 12.4 12.4M12.4 3.6 3.6 12.4", class: "line heavy" }]],
  stopped: [["rect", { x: 3.5, y: 3.5, width: 9, height: 9, rx: 1.5, class: "fill" }]],
  unknown: [["circle", { cx: 8, cy: 8, r: 5.6, class: "line dashed" }], ["path", { d: "M8 7.2v2.4M8 5.4v.2", class: "line" }]],
  disconnected: [["circle", { cx: 8, cy: 8, r: 5.8, class: "line" }], ["path", { d: "M4 12 12 4", class: "line" }]],
  lock: [["rect", { x: 3.5, y: 7, width: 9, height: 6.5, rx: 1.4, class: "fill" }],
    ["path", { d: "M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7", class: "line" }]],
};

function icon(name) {
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  for (const [tag, attrs] of shapes[name] ?? shapes.unknown) {
    const shape = document.createElementNS(svgNs, tag);
    for (const [key, value] of Object.entries(attrs)) shape.setAttribute(key, value);
    svg.append(shape);
  }
  return svg;
}

// A state is an icon shape plus its words. Colour only repeats it.
function stateTag(state) {
  return h("span", { class: "state", "data-state": state }, icon(state), h("span", { class: "state-label" }, activityLabels[state]));
}

function duration(milliseconds) {
  if (milliseconds === null) return "Unknown";
  const seconds = Math.max(0, Math.floor(milliseconds / 1_000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

// A moment on another day is given with its date, so a weekly reset or a late
// expiry never reads as a time today.
function moment(time, now) {
  return day.format(time) === day.format(now) ? clock.format(time) : date.format(time);
}

function provenance(metric) {
  const details = [];
  if (metric.estimated) details.push("Estimated");
  if (metric.status === "stale") details.push("Stale");
  details.push(metric.source ?? "Source unknown");
  details.push(metric.ageMs === null ? "Age unknown" : `${duration(metric.ageMs)} ago`);
  return details.join(" · ");
}

function section(title, id, className) {
  const node = h("section", { class: `panel-section ${className}`, "aria-labelledby": id });
  node.append(h("h2", { id }, title));
  return node;
}

function meter(label, percent, tone) {
  const value = Math.max(0, Math.min(100, percent));
  return h("div", {
    class: "meter", role: "meter", "aria-label": label, "data-tone": tone,
    "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(value),
  }, h("div", { class: "meter-fill", style: { width: `${value.toFixed(1)}%` } }));
}

function contextTone(percent) {
  return percent >= contextFull ? "failed" : percent >= contextWarn ? "attention" : "running";
}

// The view model words the manual route for the chat the pane was opened
// from. A pinned pane can sit beside another chat, so it names the pinned one.
function manualRoute(text, pinned) {
  return pinned ? text.replace("the active chat", "the pinned chat") : text;
}

function derive({ binding, telemetry, agents, policy }, now, pinned) {
  const metrics = Object.fromEntries(telemetry.map((metric) => [metric.key, metric]));
  const activity = Object.keys(activityLabels).find((key) => activityLabels[key] === metrics.activity?.value) ?? "unknown";
  const used = metrics.contextUsed?.value ?? null;
  const capacity = metrics.contextCapacity?.value ?? null;
  const contextPercent = used !== null && capacity ? used / capacity * 100 : null;
  const cacheLeftMs = metrics.cacheExpiry?.value != null ? metrics.cacheExpiry.value - now : null;

  const counts = {};
  const depths = new Map([[binding.sessionId, -1]]);
  const names = new Map();
  const rows = agents.map((agent) => {
    counts[agent.state] = (counts[agent.state] ?? 0) + 1;
    const depth = (depths.get(agent.parentId) ?? -1) + 1;
    depths.set(agent.id, depth);
    names.set(agent.id, agent.name);
    return { ...agent, depth, parentName: names.get(agent.parentId) ?? null };
  });
  const timed = rows.filter((agent) => agent.elapsedMs !== null);
  const range = timed.length ? {
    start: Math.min(...timed.map((agent) => agent.startedAt)),
    end: Math.max(...timed.map((agent) => agent.endedAt)),
  } : null;

  // Items that ask something of the reader, most urgent first, then notes.
  const asks = [];
  for (const agent of rows) {
    if (agent.state === "waiting-permission") {
      asks.push({ key: `permission:${agent.id}`, tone: "attention", icon: "waiting-permission", target: agent.id,
        title: `${agent.name} is waiting for permission`,
        detail: pinned ? "Answer the request in the pinned chat." : "Answer the request in the chat." });
    }
  }
  for (const agent of rows) {
    if (agent.state === "failed") {
      asks.push({ key: `failed:${agent.id}`, tone: "failed", icon: "failed", target: agent.id, title: `${agent.name} failed`,
        detail: agent.elapsedMs === null ? "Timing unavailable." : `Ended ${clock.format(agent.endedAt)} after ${duration(agent.elapsedMs)}.` });
    }
  }
  // Summaries only advise on readings the host reported recently, and say when
  // one is an estimate. An old reading is listed as old in the notes instead.
  const fresh = (metric) => metric?.status === "reported";
  const estimated = (...readings) => readings.some((metric) => metric.estimated) ? " (estimated)" : "";
  if (contextPercent !== null && contextPercent >= contextWarn && fresh(metrics.contextUsed) && fresh(metrics.contextCapacity)) {
    asks.push({ key: "context", tone: contextTone(contextPercent), icon: "waiting-permission",
      title: `Context is ${number.format(Math.round(contextPercent))}% full${estimated(metrics.contextUsed, metrics.contextCapacity)}`,
      detail: manualRoute(policy.alternatives.find((option) => option.manual)?.manual ?? `${number.format(capacity - used)} tokens left.`, pinned) });
  }
  const notes = [];
  if (cacheLeftMs !== null && cacheLeftMs < cacheSoonMs && fresh(metrics.cacheExpiry)) {
    notes.push((cacheLeftMs <= 0 ? "The prompt cache has expired" : `Prompt cache expires in ${duration(cacheLeftMs)}`) +
      estimated(metrics.cacheExpiry));
  }
  const stale = telemetry.filter((metric) => metric.status === "stale");
  if (stale.length) notes.push(`${stale.map((metric) => metric.label).join(", ")}: old reading`);
  if (counts.unknown) notes.push(counts.unknown === 1 ? "1 agent has no recent reading" : `${counts.unknown} agents have no recent reading`);

  // The headline is the largest text on the pane, so it only states an
  // activity the host reported recently. An old reading says that it is old.
  const needsYou = asks.some((item) => item.icon === "waiting-permission" && item.target);
  const current = metrics.activity?.status === "reported";
  const headline = needsYou ? "waiting-permission" : current ? activity : "unknown";
  const headlineLabel = needsYou ? (pinned ? "The pinned chat is waiting for you" : "Waiting for you")
    : current ? activityLabels[activity]
      : metrics.activity?.status === "stale" ? `${activityLabels[activity]} · stale reading` : "Activity unknown";
  return {
    metrics, activity, used, capacity, contextPercent, cacheLeftMs, counts, rows, range, asks, notes, headline, headlineLabel,
  };
}

function headerView(binding, data, pinned) {
  const node = h("header", { class: "cockpit-header", "data-state": data?.headline ?? "unknown" },
    h("h1", {}, h("span", { class: "sr-only" }, "Session Cockpit: "),
      icon(data ? data.headline : "disconnected"), data ? data.headlineLabel : "Not connected"));
  if (data) {
    const host = Object.hasOwn(hosts, binding.host) ? hosts[binding.host] : binding.host;
    node.append(h("div", { class: "binding" }, h("span", {}, host), h("code", {}, binding.sessionId),
      pinned ? h("span", { class: "tag" }, "Pinned to this chat") : null));
  }
  return node;
}

function attentionView(data) {
  const title = data.asks.length ? `Needs attention · ${data.asks.length}` : "Needs attention";
  const node = section(title, "cockpit-attention", "attention");
  if (!data.asks.length) node.append(h("p", { class: "clear" }, icon("completed"), "Nothing needs you right now."));
  else {
    const list = h("ul", { class: "cards" });
    for (const item of data.asks) {
      list.append(h("li", { class: "card", "data-tone": item.tone, "data-key": item.key }, icon(item.icon),
        h("div", {}, h("p", { class: "card-title" },
          item.target ? h("button", { type: "button", class: "card-link", "data-target": `agent-${item.target}` }, item.title) : item.title),
          h("small", {}, item.detail))));
    }
    node.append(list);
  }
  if (data.notes.length) {
    node.append(h("ul", { class: "notes" }, data.notes.map((note) => h("li", { "data-key": note }, icon("unknown"), h("span", {}, note)))));
  }
  return node;
}

function spanStyle(agent, range) {
  const total = Math.max(1, range.end - range.start);
  return {
    left: `${((agent.startedAt - range.start) / total * 100).toFixed(2)}%`,
    width: `${(agent.elapsedMs / total * 100).toFixed(2)}%`,
  };
}

// Tree and timeline are two regions with one row per agent in the same order.
// Side by side their rows share a grid, so a span sits beside its agent.
function activityView(data) {
  const total = data.rows.length;
  const summary = h("div", { class: "activity-summary" });
  if (total) {
    const bar = h("div", { class: "statebar", "aria-hidden": "true" });
    const words = [];
    for (const state of stateOrder) {
      if (!data.counts[state]) continue;
      bar.append(h("span", { "data-state": state, style: { "flex-grow": String(data.counts[state]) } }));
      words.push(`${data.counts[state]} ${activityLabels[state].toLowerCase()}`);
    }
    summary.append(h("p", { class: "metadata" }, `${total} ${total === 1 ? "agent" : "agents"}: ${words.join(", ")}`), bar);
  }

  const tree = section("Agent tree", "cockpit-tree", "tree-region");
  const timeline = section("Timeline", "cockpit-timeline", "timeline-region");
  const layout = h("div", { class: "activity-layout", style: { "--rows": String(Math.max(1, total)) } }, tree, timeline);
  if (!total) {
    tree.append(h("p", { class: "metadata" }, "No confirmed child agents."));
    timeline.append(h("p", { class: "metadata" }, "No child activity yet."));
    return h("div", { class: "activity" }, layout);
  }

  const treeRows = h("ul", { class: "tree" });
  const timelineRows = h("ul", { class: "timeline" });
  for (const agent of data.rows) {
    const depth = { "--depth": String(Math.min(agent.depth, 4)) };
    treeRows.append(h("li", { id: `agent-${agent.id}`, "data-key": agent.id, tabindex: "-1", style: depth },
      h("div", { class: "agent-label" }, h("span", { class: "agent-name" }, agent.name), stateTag(agent.state)),
      // Indentation stops at four levels and says nothing to a screen reader,
      // so every child also names its parent.
      agent.parentName ? h("span", { class: "sr-only" }, `Child of ${agent.parentName}`) : null,
      agent.reason ? h("small", { class: "metadata" }, agent.reason) : null));
    const row = h("li", { class: "timeline-row", "data-key": agent.id, "data-state": agent.state },
      h("span", { class: "timeline-name" }, agent.name));
    if (agent.elapsedMs === null) {
      row.append(h("div", { class: "track", "aria-hidden": "true" }), h("small", { class: "metadata" }, "Timing unavailable"));
    } else {
      row.append(
        h("div", { class: "track", "aria-hidden": "true" },
          h("div", { class: "span", "data-open": !terminal.includes(agent.state), style: spanStyle(agent, data.range) })),
        h("small", { class: "metadata" },
          h("span", { class: "timeline-clock" }, `${clock.format(agent.startedAt)} to ${clock.format(agent.endedAt)} · `),
          duration(agent.elapsedMs)));
    }
    timelineRows.append(row);
  }
  tree.append(treeRows);
  timeline.append(timelineRows);
  return h("div", { class: "activity" }, summary, layout);
}

// sources holds one line per reading behind the row, so a row built from two
// readings never hides that one of them is estimated, stale or from elsewhere.
function row(label, figure, extra, bar, metric, sources = [provenance(metric)], key = label) {
  return h("div", { class: "reading", "data-key": key, "data-missing": metric.status === "unavailable" },
    h("dt", {}, label),
    h("dd", {}, h("p", { class: "reading-value" }, h("span", { class: "figure" }, figure),
      extra ? h("span", { class: "metadata" }, extra) : null), bar,
    sources.map((source) => h("small", { class: "metadata" }, source))));
}

function telemetryView(telemetry, data, now) {
  const node = section("Session telemetry", "cockpit-telemetry", "telemetry-region");
  const list = h("dl", { class: "telemetry" });
  const { metrics: m } = data;
  const shown = new Set();
  const add = (keys, element) => {
    for (const key of keys) shown.add(key);
    list.append(element);
  };
  if (m.model.value !== null) add(["model"], row("Model", m.model.value, null, null, m.model));
  if (m.activity.value !== null) add(["activity"], row("Activity", m.activity.value, null, null, m.activity));
  if (data.contextPercent !== null) {
    add(["contextUsed", "contextCapacity"], row("Context", `${number.format(Math.round(data.contextPercent))}% full`,
      `${number.format(data.used)} of ${number.format(data.capacity)} tokens`,
      meter("Context used", data.contextPercent, contextTone(data.contextPercent)), m.contextUsed,
      provenance(m.contextUsed) === provenance(m.contextCapacity) ? undefined
        : [`Used: ${provenance(m.contextUsed)}`, `Capacity: ${provenance(m.contextCapacity)}`]));
  } else {
    if (data.used !== null) add(["contextUsed"], row("Context used", `${number.format(data.used)} tokens`, null, null, m.contextUsed));
    if (data.capacity !== null) {
      add(["contextCapacity"], row("Context capacity", `${number.format(data.capacity)} tokens`, null, null, m.contextCapacity));
    }
  }
  if (data.cacheLeftMs !== null) {
    add(["cacheExpiry"], row("Cache expiry", data.cacheLeftMs > 0 ? `${duration(data.cacheLeftMs)} left` : "Expired",
      `at ${moment(m.cacheExpiry.value, now)}`, null, m.cacheExpiry));
  }
  if (m.cacheRead.value !== null) add(["cacheRead"], row("Cache read", `${number.format(m.cacheRead.value)} tokens`, "last turn", null, m.cacheRead));
  if (m.cacheWrite.value !== null) add(["cacheWrite"], row("Cache writes", `${number.format(m.cacheWrite.value)} tokens`, "last turn", null, m.cacheWrite));
  if (m.planWindows.value !== null) {
    shown.add("planWindows");
    for (const { name, usedPercent, resetAt } of m.planWindows.value) {
      list.append(row("Plan window", `${name} · ${number.format(usedPercent)}% used`,
        resetAt === null ? null : `resets ${date.format(resetAt)}`, meter(`${name} used`, usedPercent, "running"), m.planWindows,
        undefined, `plan:${name}`));
    }
  }
  // Readings the host did not send share a row when they share a source and a
  // reason, so a host that reports little does not fill the pane with them.
  const missing = new Map();
  for (const metric of telemetry) {
    if (shown.has(metric.key)) continue;
    const key = `${provenance(metric)}\n${metric.reason}`;
    missing.set(key, [...(missing.get(key) ?? []), metric]);
  }
  for (const group of missing.values()) {
    list.append(row(group.map((metric) => metric.label).join(", "), "Unavailable", group[0].reason, null, group[0]));
  }
  node.append(list);
  return node;
}

function policyView(policy, pinned) {
  const node = section("Idle policy", "cockpit-policy", "policy-region");
  const modes = h("ul", { class: "modes" },
    h("li", { class: "mode", "data-selected": true }, icon("completed"), h("span", {}, policy.selected), h("small", {}, "Selected")));
  const reasons = h("ul", { class: "alternatives" });
  for (const { name, reason, manual } of policy.alternatives) {
    modes.append(h("li", { class: "mode", "data-key": name }, icon("lock"), h("span", {}, name), h("small", {}, "Unavailable")));
    reasons.append(h("li", { "data-key": name }, h("span", {}, `${name} · Unavailable`),
      h("small", { class: "metadata" }, reason), manual ? h("small", { class: "metadata" }, manualRoute(manual, pinned)) : null));
  }
  node.append(modes,
    h("p", { class: "metadata" }, `Next action: ${policy.nextAction ?? "None scheduled"} · Last result: ${policy.lastResult ?? "No automatic actions"}`),
    reasons, h("small", { class: "metadata" }, provenance(policy)));
  return node;
}

// Binding failures say what happened and what to do, without the old readings.
function noticeView(binding) {
  const [first, ...rest] = binding.reason.split(". ");
  return h("div", { class: "binding-notice", role: "status" }, icon("disconnected"),
    h("div", {}, h("p", { class: "notice-title" }, rest.length ? first.replace(/\.$/, "") : "No chat is connected"),
      h("p", {}, rest.length ? rest.join(". ") : binding.reason)));
}

function sync(a, b) {
  if (a.nodeType !== Node.ELEMENT_NODE) {
    if (a.data !== b.data) a.data = b.data;
    return;
  }
  for (const { name, value } of [...b.attributes]) {
    if (name !== "style" && a.getAttribute(name) !== value) a.setAttribute(name, value);
  }
  for (const { name } of [...a.attributes]) {
    if (name !== "style" && !b.hasAttribute(name)) a.removeAttribute(name);
  }
  if (a.style && a.style.cssText !== b.style.cssText) a.style.cssText = b.style.cssText;
  morph(a, b);
}

// Updates the live tree in place. Replacing every node on each snapshot drops
// keyboard focus and resets scrolling once a second. A child with data-key
// keeps its node wherever it moves, so a row stays focused when the row above
// it leaves; other children are matched in order. Every live child is tracked,
// keys that repeat included, so one that is not reused is always removed.
// Unwanted nodes go first, because moving a focused node would blur it.
function morph(from, to) {
  const keyed = new Map();
  const loose = [];
  for (const node of from.childNodes) {
    const key = node.dataset?.key;
    if (key === undefined) loose.push(node);
    else keyed.set(key, [...(keyed.get(key) ?? []), node]);
  }
  const result = [...to.childNodes].map((b) => {
    const key = b.dataset?.key;
    const a = key === undefined ? loose.shift() : keyed.get(key)?.shift();
    if (!a || a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) {
      if (a) a.remove();
      return b;
    }
    sync(a, b);
    return a;
  });
  for (const node of [...keyed.values()].flat().concat(loose)) node.remove();
  result.forEach((node, index) => {
    if (from.childNodes[index] !== node) from.insertBefore(node, from.childNodes[index] ?? null);
  });
}

// A card names an agent; activating it moves focus to that agent's row. It is
// a button, not a link: the Codex pane keeps its read credential in the URL
// fragment, which a fragment link would replace.
function listen(root) {
  if (root.dataset.cockpitListening !== undefined) return;
  root.dataset.cockpitListening = "";
  root.addEventListener("click", (event) => {
    const id = event.target.closest?.("[data-target]")?.dataset.target;
    const row = id ? root.querySelector(`#${CSS.escape(id)}`) : null;
    if (!row) return;
    row.scrollIntoView({ block: "nearest" });
    row.focus();
  });
}

function bones(key, className, widths) {
  return h("section", { class: `panel-section skeleton ${className}`, "data-key": `loading:${key}`, "aria-hidden": "true" },
    widths.map((width) => h("span", { class: "bone", style: { width } })));
}

// Shown until the first snapshot arrives, in the outline of the loaded pane.
export function renderLoading(root) {
  const next = document.createElement("div");
  next.append(h("header", { class: "cockpit-header skeleton", "data-key": "loading:header" },
    h("h1", { class: "sr-only" }, "Session Cockpit"), h("p", { class: "sr-only", role: "status" }, "Loading session readings"),
    h("span", { class: "bone", style: { width: "9rem" } }), h("span", { class: "bone", style: { width: "14rem" } })),
  bones("attention", "attention", ["8rem", "100%"]), bones("agents", "", ["6rem", "100%", "100%", "100%"]),
  bones("readings", "", ["8rem", "100%", "100%", "100%", "100%"]));
  morph(root, next);
}

export function renderObserve(root, view, { pinned = false, now = Date.now() } = {}) {
  listen(root);
  const next = document.createElement("div");
  if (view.binding.status !== "bound") {
    next.append(headerView(view.binding, null, pinned), noticeView(view.binding));
  } else {
    const data = derive(view, now, pinned);
    next.append(headerView(view.binding, data, pinned), attentionView(data), activityView(data),
      telemetryView(view.telemetry, data, now), policyView(view.policy, pinned));
  }
  morph(root, next);
}
