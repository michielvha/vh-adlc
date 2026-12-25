// Variant B, "Instruments". A one-line status strip, then four vital tiles with
// one large number each, then the tree beside a timeline with a time axis.
// Every tile keeps its source and age in view.
import {
  activityLabels, clock, compact, contextTone, derive, duration, h, hostName, icon, loadingLabel, meter,
  morph, notice, percent, provenance, resetText, shortId, skeleton, stateBar, stateOrder, stateTag,
} from "../shared.js";

export const css = ["./tokens.css", "./variants/b.css"];

function strip(view, d, pinned) {
  const node = h("header", { class: "b-strip" }, h("h1", { class: "sr-only" }, "Session Cockpit"));
  if (!d) {
    node.append(h("span", { class: "state" }, icon("disconnected"), h("span", { class: "state-label" }, "Not connected")));
    return node;
  }
  node.append(stateTag(d.activity), h("span", { class: "b-model" }, d.metrics.model.value ?? "Model not reported"),
    h("span", { class: "b-chat" }, hostName(view.binding.host), " ", h("code", { title: view.binding.sessionId }, shortId(view.binding.sessionId)),
      pinned ? h("span", { class: "tag" }, "Pinned to this chat") : null));
  return node;
}

function banner(d) {
  const acts = d.attention.filter((item) => item.tone !== "neutral");
  const node = h("div", { class: "b-banner", "data-tone": acts.length ? acts[0].tone : "neutral", role: "status" });
  if (!acts.length) {
    node.append(icon("completed"), h("span", {}, "Nothing needs you right now."));
    node.dataset.clear = "";
    return node;
  }
  const first = acts[0];
  node.append(icon(first.icon), h("span", {},
    first.target ? h("a", { href: `#agent-${first.target}` }, first.title) : first.title,
    acts.length > 1 ? h("span", { class: "b-more" }, ` and ${acts.length - 1} more: ${acts.slice(1).map((item) => item.title).join("; ")}`) : null));
  return node;
}

function tile(label, body, foot, state) {
  return h("div", { class: "b-tile", "data-key": label, "data-empty": state === "empty" || null },
    h("dt", {}, label), h("dd", {}, ...body, ...foot.map((text) => h("small", { class: "b-foot" }, text))));
}

function vitals(view, d, now) {
  const { metrics: m } = d;
  const list = h("dl", { class: "b-vitals" });
  const absent = [];

  if (d.contextPct !== null) {
    list.append(tile("Context", [
      h("p", { class: "b-big" }, percent(d.contextPct), h("span", {}, " full")),
      meter("Context used", d.contextPct, contextTone(d.contextPct)),
      h("small", {}, `${compact(d.used)} of ${compact(d.capacity)} tokens`),
    ], [provenance(m.contextUsed)]));
  } else if (d.used !== null) {
    list.append(tile("Context", [h("p", { class: "b-big" }, compact(d.used), h("span", {}, " tokens")),
      h("small", {}, "Capacity not reported")], [provenance(m.contextUsed)]));
  } else {
    absent.push("context");
  }

  const cache = [];
  const cacheFoot = [];
  if (d.cacheLeftMs !== null) {
    cache.push(h("p", { class: "b-big" }, d.cacheLeftMs > 0 ? duration(d.cacheLeftMs) : "Expired",
      d.cacheLeftMs > 0 ? h("span", {}, " left") : null),
    h("small", {}, `Expires ${clock(m.cacheExpiry.value)}`));
    cacheFoot.push(provenance(m.cacheExpiry));
  }
  if (m.cacheRead.value !== null || m.cacheWrite.value !== null) {
    cache.push(h("p", { class: "b-pair" },
      h("span", {}, h("strong", {}, m.cacheRead.value === null ? "n/a" : compact(m.cacheRead.value)), " read"),
      h("span", {}, h("strong", {}, m.cacheWrite.value === null ? "n/a" : compact(m.cacheWrite.value)), " written")),
    h("small", {}, "Tokens, last turn"));
    cacheFoot.push(provenance(m.cacheRead.value === null ? m.cacheWrite : m.cacheRead));
  }
  if (cache.length) list.append(tile("Prompt cache", cache, cacheFoot));
  else absent.push("prompt cache");

  if (m.planWindows.value) {
    list.append(tile("Plan usage", m.planWindows.value.flatMap((window) => [
      h("p", { class: "b-window" }, h("span", {}, window.name), h("strong", {}, percent(window.usedPercent))),
      meter(`${window.name} used`, window.usedPercent, window.usedPercent >= 80 ? "attention" : "running"),
      window.resetAt === null ? null : h("small", {}, `Resets ${resetText(window.resetAt, now)}`),
    ]), [provenance(m.planWindows)]));
  } else {
    absent.push("plan usage");
  }

  const total = d.agents.length;
  const legend = h("ul", { class: "b-legend" });
  for (const state of stateOrder) {
    if (d.counts[state]) legend.append(h("li", { "data-key": state }, stateTag(state, `${d.counts[state]} ${activityLabels[state].toLowerCase()}`)));
  }
  list.append(tile("Agents", [
    h("p", { class: "b-big" }, String(total), h("span", {}, total === 1 ? " agent" : " agents")),
    stateBar(d.counts, total), total ? legend : h("small", {}, "None started in this chat"),
  ], []));
  // Readings the host does not send share one tile, so a host that reports
  // little (Codex today) does not fill the pane with empty boxes.
  if (absent.length) {
    list.append(tile(`Not reported by ${hostName(view.binding.host)}`,
      [h("p", { class: "b-none" }, absent.join(", ")), h("small", {}, m.planWindows.reason ?? m.contextUsed.reason)], [], "empty"));
  }
  return h("section", { "aria-labelledby": "b-vitals" }, h("h2", { id: "b-vitals", class: "sr-only" }, "Session telemetry"), list);
}

function tree(d) {
  const node = h("section", { class: "b-tree", "aria-labelledby": "b-tree" }, h("h2", { id: "b-tree" }, "Agent tree"));
  if (!d.agents.length) {
    node.append(h("p", { class: "b-empty" }, "No confirmed child agents."));
    return node;
  }
  const list = h("ul");
  for (const agent of d.agents) {
    list.append(h("li", { id: `agent-${agent.id}`, "data-key": agent.id, style: `--depth:${Math.min(agent.depth, 4)}` },
      h("span", { class: "b-agent" }, agent.name), stateTag(agent.state),
      agent.reason ? h("small", {}, agent.reason) : null));
  }
  node.append(list);
  return node;
}

function timeline(d) {
  const node = h("section", { class: "b-timeline", "aria-labelledby": "b-timeline" }, h("h2", { id: "b-timeline" }, "Timeline"));
  if (!d.agents.length) {
    node.append(h("p", { class: "b-empty" }, "No child activity yet."));
    return node;
  }
  if (d.range) {
    const middle = d.range.start + (d.range.end - d.range.start) / 2;
    node.append(h("div", { class: "b-axis", "aria-hidden": "true" },
      h("span", {}, clock(d.range.start)), h("span", {}, clock(middle)), h("span", {}, "now")));
  }
  const list = h("ul");
  for (const agent of [...d.agents].sort((a, b) => (a.startedAt ?? Infinity) - (b.startedAt ?? Infinity))) {
    const span = d.span(agent);
    const open = !["completed", "failed", "stopped"].includes(agent.state);
    list.append(h("li", { "data-key": agent.id, "data-state": agent.state },
      h("div", { class: "b-line" }, h("span", { class: "b-agent" }, agent.name),
        h("span", { class: "meta num" }, agent.elapsedMs === null ? "No timing" : duration(agent.elapsedMs))),
      h("div", { class: "track", "aria-hidden": "true" }, span
        ? h("div", { class: "span", "data-open": open || null, style: `left:${span.left.toFixed(2)}%;width:${span.width.toFixed(2)}%` })
        : null)));
  }
  node.append(list);
  return node;
}

export function policy(view) {
  const { policy: p } = view;
  const modes = h("ul", { class: "b-modes" },
    h("li", { class: "b-mode", "data-selected": "" }, icon("completed"), h("span", {}, p.selected), h("small", {}, "Selected")));
  const reasons = h("ul", { class: "b-reasons" });
  for (const option of p.alternatives) {
    modes.append(h("li", { class: "b-mode", "data-key": option.name }, icon("lock"), h("span", {}, option.name),
      h("small", {}, option.available ? "Available" : "Unavailable")));
    reasons.append(h("li", { "data-key": option.name }, h("strong", {}, `${option.name}: `), option.reason,
      option.manual ? h("small", {}, option.manual) : null));
  }
  return h("section", { class: "b-policy", "aria-labelledby": "b-policy" }, h("h2", { id: "b-policy" }, "Idle policy"), modes,
    h("p", { class: "meta" }, `Next action: ${p.nextAction ?? "none scheduled"} · Last result: ${p.lastResult ?? "no automatic actions"}`),
    reasons, h("small", { class: "b-foot" }, provenance(p)));
}

export function render(root, view, { now, pinned = false } = {}) {
  const next = document.createElement("div");
  if (!view) {
    const tiles = h("div", { class: "b-vitals" });
    for (let index = 0; index < 4; index++) tiles.append(h("div", { class: "b-tile" }, skeleton(["5rem", "6.5rem", "100%", "8rem"], "tile")));
    next.append(h("header", { class: "b-strip" }, skeleton(["12rem"])), loadingLabel(),
      h("div", { class: "b-banner", "data-clear": "" }, skeleton(["11rem"])), tiles);
  } else if (view.binding.status !== "bound") {
    next.append(strip(view, null, pinned), notice(view.binding));
  } else {
    const d = derive(view, now);
    next.append(strip(view, d, pinned), banner(d), vitals(view, d, now),
      h("div", { class: "b-activity" }, tree(d), timeline(d)), policy(view));
  }
  morph(root, next);
}
