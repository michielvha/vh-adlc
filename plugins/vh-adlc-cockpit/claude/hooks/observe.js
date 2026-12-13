// The connection lease and telemetry have independent clocks. An adapter may
// attest the active chat now and still have only an old reading for a metric.
const snapshotMaxAge = 30_000;
const readingMaxAge = 60_000;

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const isTime = (value) => isCount(value) && value <= 8.64e15;
const list = (value) => Array.isArray(value) ? value : [];

export const activityLabels = Object.freeze({
  idle: "Idle",
  running: "Running",
  waiting: "Waiting",
  "waiting-permission": "Waiting for permission",
  completed: "Completed",
  failed: "Failed",
  stopped: "Stopped",
  unknown: "Unknown",
});

function isActivity(value) {
  return typeof value === "string" && Object.hasOwn(activityLabels, value);
}

function planWindows(value) {
  return list(value)
    .filter((window) => isText(window?.name) && Number.isFinite(window.usedPercent) && window.usedPercent >= 0)
    .map(({ name, usedPercent, resetAt }) => ({
      name, usedPercent, resetAt: isTime(resetAt) ? resetAt : null,
    }));
}

const fields = [
  { key: "model", label: "Model", read: (value) => isText(value) ? value : null },
  { key: "activity", label: "Activity", read: (value) => isActivity(value) ? activityLabels[value] : null },
  { key: "contextUsed", label: "Context used", unit: "tokens", read: (value) => isCount(value) ? value : null },
  { key: "contextCapacity", label: "Context capacity", unit: "tokens", read: (value) => isCount(value) ? value : null },
  { key: "cacheRead", label: "Cache read", unit: "tokens", read: (value) => isCount(value) ? value : null },
  { key: "cacheWrite", label: "Cache writes", unit: "tokens", read: (value) => isCount(value) ? value : null },
  { key: "cacheExpiry", label: "Cache expiry", read: (value) => isTime(value) ? value : null },
  { key: "planWindows", label: "Plan windows", unit: "% used", read: (value) => {
    const windows = planWindows(value);
    return windows.length ? windows : null;
  } },
];

function hasIdentity(binding) {
  return isText(binding?.host) && isText(binding.instanceId) &&
    isText(binding.sessionId) && isCount(binding.generation);
}

function checkBinding(active, snapshot, now) {
  const binding = snapshot?.binding;
  if (!hasIdentity(active) || !hasIdentity(binding)) {
    return { status: "unbound", reason: "Open Session Cockpit from an active chat." };
  }
  if (active.host !== binding.host || active.instanceId !== binding.instanceId ||
      active.sessionId !== binding.sessionId || active.generation !== binding.generation) {
    return { status: "mismatch", reason: "The active chat changed. Reopen Session Cockpit from that chat." };
  }
  if (!isTime(now) || !isTime(active.boundAt) || !isTime(active.expiresAt) ||
      !isTime(snapshot.capturedAt) || active.expiresAt <= now ||
      snapshot.capturedAt < active.boundAt || snapshot.capturedAt > now ||
      now - snapshot.capturedAt >= snapshotMaxAge) {
    return { status: "stale", reason: "The chat connection expired. Reconnect from the active chat." };
  }
  return { status: "bound", host: active.host, sessionId: active.sessionId };
}

function readMetric(field, reading, capturedAt, now) {
  const source = isText(reading?.source) ? reading.source : null;
  const observedAt = isTime(reading?.observedAt) && reading.observedAt <= capturedAt
    ? reading.observedAt : null;
  const ageMs = observedAt === null ? null : now - observedAt;
  const value = source && observedAt !== null ? field.read(reading.value) : null;
  const metric = { key: field.key, label: field.label, unit: field.unit, source, ageMs };
  if (value === null) {
    return {
      ...metric, value, status: "unavailable", estimated: false,
      reason: isText(reading?.reason) ? reading.reason : "The host has no verified reading.",
    };
  }
  return {
    ...metric, value, estimated: reading.estimated === true,
    status: ageMs >= readingMaxAge ? "stale" : "reported",
  };
}

function agentActivity(node, capturedAt, now) {
  const observedAt = isTime(node.observedAt) && node.observedAt <= capturedAt ? node.observedAt : null;
  const startedAt = observedAt !== null && isTime(node.startedAt) && node.startedAt <= observedAt ? node.startedAt : null;
  const endedAt = startedAt !== null && isTime(node.endedAt) && node.endedAt >= startedAt &&
    node.endedAt <= observedAt ? node.endedAt : null;
  const terminal = node.state === "completed" || node.state === "failed" || node.state === "stopped";
  const stale = observedAt !== null && now - observedAt >= readingMaxAge;
  const state = observedAt !== null && (!stale || terminal) && isActivity(node.state)
    ? node.state : "unknown";
  const spanEnd = terminal ? endedAt : observedAt;
  return {
    id: node.id, parentId: node.parentId, name: isText(node.name) ? node.name : node.id,
    state, startedAt, endedAt: spanEnd,
    elapsedMs: startedAt !== null && spanEnd !== null ? spanEnd - startedAt : null,
    reason: state === "unknown" && stale ? "Activity is stale." : null,
  };
}

function confirmedAgents(active, children, capturedAt, now) {
  const byId = new Map();
  for (const node of list(children)) {
    if (node?.host !== active.host || node.instanceId !== active.instanceId ||
        node.rootSessionId !== active.sessionId || !isText(node.id) || node.id === active.sessionId) continue;
    byId.set(node.id, byId.has(node.id) ? null : node);
  }

  const byParent = new Map();
  for (const node of byId.values()) {
    if (!isText(node?.parentId)) continue;
    const siblings = byParent.get(node.parentId) ?? [];
    siblings.push(node);
    byParent.set(node.parentId, siblings);
  }

  // Walk only from the verified root. Disconnected cycles and ambiguous IDs
  // cannot admit their descendants to the view.
  const agents = [];
  const pending = [...(byParent.get(active.sessionId) ?? [])].reverse();
  while (pending.length) {
    const node = pending.pop();
    agents.push(agentActivity(node, capturedAt, now));
    const children = byParent.get(node.id) ?? [];
    for (let index = children.length - 1; index >= 0; index--) pending.push(children[index]);
  }
  return agents;
}

// active comes from the host connection. A snapshot can only attest telemetry
// for that selection, and cannot choose or renew the active chat.
export function observeSession(active, snapshot, now = Date.now()) {
  const binding = checkBinding(active, snapshot, now);
  const bound = binding.status === "bound";
  const reason = bound ? "Automatic actions require verified owner approval and a measured benefit." : binding.reason;
  const renewalReason = {
    codex: "Keep warm requires a verified same-prefix renewal and cache expiry from Codex.",
    claude: "Keep warm requires an authoritative cache expiry and a verified renewal receipt from Claude Code.",
  };
  const manualCompact = bound && Object.hasOwn(renewalReason, binding.host)
    ? "Run /compact in the active chat to summarize it manually." : null;
  return {
    binding,
    telemetry: bound
      ? fields.map((field) => readMetric(field, snapshot.telemetry?.[field.key], snapshot.capturedAt, now))
      : [],
    agents: bound ? confirmedAgents(active, snapshot.children, snapshot.capturedAt, now) : [],
    policy: {
      selected: "Observe",
      source: bound ? "Session Cockpit policy checks" : null,
      ageMs: bound ? now - snapshot.capturedAt : null,
      nextAction: null,
      lastResult: null,
      alternatives: [
        { name: "Keep warm", available: false, reason: bound && Object.hasOwn(renewalReason, binding.host) ? renewalReason[binding.host] : reason },
        { name: "Compact when idle", available: false, reason, manual: manualCompact },
      ],
    },
  };
}
