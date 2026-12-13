import { activityLabels } from "./observe.js";

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const clock = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const hosts = { codex: "Codex", claude: "Claude Code" };

function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function duration(milliseconds) {
  if (milliseconds === null) return "Unknown";
  const seconds = Math.floor(milliseconds / 1_000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function section(title, id) {
  const node = el("section", "panel-section");
  const heading = el("h2", "", title);
  heading.id = id;
  node.setAttribute("aria-labelledby", id);
  node.append(heading);
  return node;
}

function metricValue(metric) {
  if (metric.value === null) return "Unavailable";
  if (metric.key === "cacheExpiry") return date.format(metric.value);
  if (metric.unit === "tokens") return `${number.format(metric.value)} tokens`;
  return metric.value;
}

function metricDetails(metric) {
  const details = [];
  if (metric.estimated) details.push("Estimated");
  if (metric.status === "stale") details.push("Stale");
  details.push(metric.source ?? "Source unknown");
  details.push(metric.ageMs === null ? "Age unknown" : `${duration(metric.ageMs)} ago`);
  return details.join(" · ");
}

function telemetryView(telemetry) {
  const node = section("Session telemetry", "cockpit-telemetry");
  const entries = el("dl", "telemetry");
  for (const metric of telemetry) {
    const entry = el("div", "metric");
    const value = el("dd", "metric-value");
    if (metric.key === "planWindows" && metric.value) {
      const windows = el("ul", "windows");
      for (const { name, usedPercent, resetAt } of metric.value) {
        const row = el("li", "", `${name} · ${number.format(usedPercent)}% used`);
        if (resetAt !== null) row.append(el("small", "", `Resets ${date.format(resetAt)}`));
        windows.append(row);
      }
      value.append(windows);
    } else {
      value.append(el("span", "", metricValue(metric)));
    }
    value.append(el("small", "metadata", metricDetails(metric)));
    if (metric.reason) value.append(el("small", "", metric.reason));
    entry.append(el("dt", "", metric.label), value);
    entries.append(entry);
  }
  node.append(entries);
  return node;
}

function policyView(policy) {
  const node = section("Idle policy", "cockpit-policy");
  const summary = el("dl", "policy-summary");
  for (const [label, value] of [
    ["Selected", policy.selected],
    ["Next action", policy.nextAction ?? "None scheduled"],
    ["Last result", policy.lastResult ?? "No automatic actions"],
  ]) {
    const detail = el("div");
    detail.append(el("dt", "", label), el("dd", "", value));
    summary.append(detail);
  }
  const alternatives = el("ul", "alternatives");
  for (const { name, reason, manual } of policy.alternatives) {
    const option = el("li");
    option.append(el("span", "", `${name} · Unavailable`), el("small", "metadata", reason));
    if (manual) option.append(el("small", "metadata", manual));
    alternatives.append(option);
  }
  node.append(summary, el("small", "metadata", metricDetails(policy)), alternatives);
  return node;
}

function treeView(binding, agents, pinned) {
  const node = section("Agent tree", "cockpit-tree");
  const root = el("ul", "tree");
  const chat = el("li", "tree-root", pinned ? "Pinned chat" : "Current chat");
  root.append(chat);
  node.append(root);
  if (!agents.length) {
    chat.append(el("p", "metadata", "No confirmed child agents."));
    return node;
  }

  const parents = new Map([[binding.sessionId, chat]]);
  for (const agent of agents) {
    const parent = parents.get(agent.parentId);
    let branch = parent.lastElementChild;
    if (branch?.tagName !== "UL") {
      branch = el("ul");
      parent.append(branch);
    }
    const row = el("li");
    const label = el("div", "agent-label");
    const state = el("span", "activity", activityLabels[agent.state]);
    state.dataset.activity = agent.state;
    label.append(el("span", "agent-name", agent.name), state);
    const elapsed = agent.elapsedMs === null ? "Elapsed time unavailable" : duration(agent.elapsedMs);
    const details = [elapsed, agent.reason].filter(Boolean).join(" · ");
    row.append(label, el("small", "metadata", details));
    parents.set(agent.id, row);
    branch.append(row);
  }
  return node;
}

function timelineView(agents) {
  const node = section("Timeline", "cockpit-timeline");
  if (!agents.length) {
    node.append(el("p", "metadata", "No child activity yet."));
    return node;
  }
  const spans = agents.filter((agent) => agent.elapsedMs !== null);
  const range = spans.reduce(({ start, end }, agent) => ({
    start: Math.min(start, agent.startedAt),
    end: Math.max(end, agent.endedAt),
  }), { start: Infinity, end: -Infinity });
  const total = Math.max(1, range.end - range.start);
  const ordered = [...agents].sort((a, b) => (a.startedAt ?? Infinity) - (b.startedAt ?? Infinity));
  const rows = el("ul", "timeline");
  for (const agent of ordered) {
    const row = el("li", "timeline-row");
    row.append(el("span", "agent-name", agent.name));
    if (agent.elapsedMs === null) {
      row.append(el("small", "metadata", "Timing unavailable"));
    } else {
      const track = el("div", "track");
      const bar = el("div", "span");
      bar.dataset.activity = agent.state;
      bar.style.left = `${(agent.startedAt - range.start) / total * 100}%`;
      bar.style.width = `${agent.elapsedMs / total * 100}%`;
      track.setAttribute("aria-hidden", "true");
      track.append(bar);
      const start = clock.format(agent.startedAt);
      const end = clock.format(agent.endedAt);
      row.append(track, el("small", "metadata", `${start} to ${end} · ${duration(agent.elapsedMs)}`));
    }
    rows.append(row);
  }
  node.append(rows);
  return node;
}

export function renderObserve(root, { binding, telemetry, agents, policy }, { pinned = false } = {}) {
  const header = el("header", "cockpit-header");
  header.append(el("h1", "", "Session Cockpit"));
  if (binding.status !== "bound") {
    const notice = el("p", "binding-notice", binding.reason);
    notice.setAttribute("role", "status");
    root.replaceChildren(header, notice);
    return;
  }
  const source = el("div", "binding");
  const host = Object.hasOwn(hosts, binding.host) ? hosts[binding.host] : binding.host;
  source.append(el("span", "", host), el("code", "", binding.sessionId));
  if (pinned) source.append(el("span", "", "Pinned to this chat"));
  header.append(source);
  const activity = el("div", "activity-layout");
  activity.append(treeView(binding, agents, pinned), timelineView(agents));
  const telemetrySection = telemetryView(telemetry);
  const policySection = policyView(policy);
  if (pinned) {
    root.replaceChildren(header, activity, telemetrySection, policySection);
  } else {
    root.replaceChildren(header, telemetrySection, policySection, activity);
  }
}
