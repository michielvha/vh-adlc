// Lab scenarios. Each one builds the same snapshot shape the adapters send and
// passes it through the shipped observeSession, so a variant never sees data
// the real panel could not see. "fixture" is the browser test's own fixture.
import { observeSession } from "/plugins/vh-adlc-cockpit/observe.js";
import { now as fixtureNow, selection, snapshot } from "../observe-fixture.js";

export const t0 = fixtureNow;

const usage = "Claude Code session usage";
const turns = "Claude Code turn events";
const minute = 60_000;

function active(host, sessionId, now) {
  return { host, instanceId: "desktop-1", sessionId, generation: 1, boundAt: now - 10_000, expiresAt: now + 30_000 };
}

function read(value, now, source = usage, options = {}) {
  return { value, source, observedAt: now - 2_000, ...options };
}

function child(binding, now, id, name, state, startedAgo, options = {}) {
  const { endedAgo, ...rest } = options;
  return {
    id, name, state, host: binding.host, instanceId: binding.instanceId, rootSessionId: binding.sessionId,
    parentId: binding.sessionId, startedAt: t0 - startedAgo, observedAt: now - 1_000,
    ...(endedAgo === undefined ? {} : { endedAt: t0 - endedAgo }), ...rest,
  };
}

function claude(now, telemetry, children) {
  const binding = active("claude", "0d5c1f7e-8a41-4c7e-9b1e-5f2a9c3e77aa", now);
  return observeSession(binding, {
    binding, capturedAt: now - 500, children: children(binding),
    telemetry: { model: read("claude-opus-5-5", now, "Claude Code session model"), ...telemetry },
  }, now);
}

// Other chats, as an adapter could report them. Fixture only: no adapter exists.
function other(now, host, id, title, reason, sinceAgo, options = {}) {
  return {
    id, host, title, reason, since: t0 - sinceAgo, observedAt: now - 2_000,
    href: host === "codex" ? `codex://threads/${id}` : `#jump-${id}`, ...options,
  };
}
const claudeOthers = (chats) => (now) => ({ source: "Session Cockpit in each chat", chats: chats(now) });
const codexOthers = (chats) => (now) => ({ source: "Codex App Server thread list", chats: chats(now) });

const windows = (short, long) => [
  { name: "5-hour window", usedPercent: short, resetAt: t0 + 52 * minute },
  { name: "7-day window", usedPercent: long, resetAt: t0 + 3 * 24 * 60 * minute },
];

export const scenarios = {
  busy: {
    label: "Busy", hint: "Ten agents, two permission waits, one failure, context nearly full, six other chats waiting",
    others: claudeOthers((now) => [
      other(now, "claude", "7a1e", "Fix flaky launcher heartbeat test", "permission", 4 * minute, { detail: "Bash: make test-integration" }),
      other(now, "claude", "9c40", "Spec: state upload fencing", "question", 11 * minute, { detail: "Which lock timeout should the spec name?" }),
      other(now, "claude", "b3d2", "Upgrade golangci-lint across satellites", "failed", 26 * minute, { detail: "Turn ended with an error" }),
      other(now, "claude", "e811", "Docs drift sweep for the Helm guide", "finished", 3 * minute),
      other(now, "claude", "f2c9", "Review PR 1588 placement bounds", "finished", 52 * minute, { observedAt: t0 - 9 * minute, href: null }),
      other(now, "codex", "019b2f4c-3333-7000-8000-3aa1c0de0003", "Triage backlog for the provider", "permission", 90_000, { detail: "Command approval" }),
      other(now, "claude", "0d5c1f7e-8a41-4c7e-9b1e-5f2a9c3e77aa", "This chat must not list itself", "permission", 60_000),
    ]),
    view: (now) => claude(now, {
      activity: read("running", now, turns),
      contextUsed: read(171_400, now), contextCapacity: read(200_000, now),
      cacheRead: read(164_210, now, turns, { observedAt: now - 40_000 }),
      cacheWrite: read(3_180, now, turns, { observedAt: now - 40_000 }),
      cacheExpiry: read(t0 + 100_000, now, usage, { estimated: true }),
      planWindows: read(windows(82, 41), now),
    }, (b) => [
      child(b, now, "plan", "Plan the launcher fix", "completed", 14 * minute, { endedAgo: 11 * minute }),
      child(b, now, "impl", "Implement placement bounds", "running", 10 * minute),
      child(b, now, "tests", "Run launcher integration tests", "waiting-permission", 4 * minute, { parentId: "impl" }),
      child(b, now, "lint", "Lint backend module", "completed", 6 * minute, { parentId: "impl", endedAgo: 5 * minute }),
      child(b, now, "repro", "Reproduce the launcher heartbeat regression on the slot database", "failed", 8 * minute,
        { parentId: "impl", endedAgo: 7 * minute }),
      child(b, now, "review", "Review changes", "running", 3 * minute),
      child(b, now, "verify", "Verify fixtures", "waiting-permission", 2 * minute, { parentId: "review" }),
      child(b, now, "probe", "Probe adapter version", "stopped", 90_000, { parentId: "verify", endedAgo: 60_000 }),
      child(b, now, "docs", "Check documentation impact", "waiting", 70_000),
      child(b, now, "explore", "Explore audit ledger", "running", 5 * minute, { observedAt: t0 - 90_000 }),
    ]),
  },
  working: {
    label: "Working", hint: "An ordinary turn with three agents; one other chat has finished",
    others: claudeOthers((now) => [other(now, "claude", "e811", "Docs drift sweep for the Helm guide", "finished", 3 * minute)]),
    view: (now) => claude(now, {
      activity: read("running", now, turns),
      contextUsed: read(76_300, now), contextCapacity: read(200_000, now),
      cacheRead: read(71_950, now, turns, { observedAt: now - 25_000 }),
      cacheWrite: read(1_240, now, turns, { observedAt: now - 25_000 }),
      cacheExpiry: read(t0 + 250_000, now, usage, { estimated: true }),
      planWindows: read(windows(12, 30), now),
    }, (b) => [
      child(b, now, "explore", "Explore handlers", "completed", 6 * minute, { endedAgo: 4 * minute }),
      child(b, now, "impl", "Add the route", "running", 3 * minute),
      child(b, now, "test", "Write the handler test", "running", 80_000, { parentId: "impl" }),
    ]),
  },
  empty: {
    label: "Idle, no agents", hint: "Empty state: a bound chat with no child agents, and no other chat waiting",
    others: claudeOthers(() => []),
    view: (now) => claude(now, {
      activity: read("idle", now, turns),
      contextUsed: read(24_100, now), contextCapacity: read(200_000, now),
      cacheRead: read(22_870, now, turns, { observedAt: now - 30_000 }),
      cacheWrite: read(410, now, turns, { observedAt: now - 30_000 }),
      cacheExpiry: read(t0 + 180_000, now, usage, { estimated: true }),
      planWindows: read(windows(12, 30), now),
    }, () => []),
  },
  codex: {
    label: "Codex", hint: "What Codex reports today: model and activity only, pinned to its chat; two other threads waiting", pinned: true,
    others: codexOthers((now) => [
      other(now, "codex", "019b2f4c-1111-7000-8000-3aa1c0de0001", "Port TFE run permissions", "permission", 6 * minute, { detail: "Command approval" }),
      other(now, "codex", "019b2f4c-2222-7000-8000-3aa1c0de0002", "Review cockpit policy metadata", "question", 2 * minute),
    ]),
    view: (now) => {
      const binding = active("codex", "019b2f4c-6d1e-7a53-b0c4-2e8f51a7d9c3", now);
      return observeSession(binding, {
        binding, capturedAt: now - 500,
        telemetry: {
          model: { value: "gpt-6.2-sol", source: "Codex hooks", observedAt: now - 3_000 },
          activity: { value: "running", source: "Codex hooks", observedAt: now - 3_000 },
        },
        children: [
          child(binding, now, "019b2f4c-aaaa-7c21e9aa", "worker · 7c21e9aa", "running", 2 * minute),
          child(binding, now, "019b2f4c-bbbb-51b0d3f4", "explorer · 51b0d3f4", "completed", 5 * minute, { endedAgo: 3 * minute }),
        ],
      }, now);
    },
  },
  fixture: {
    label: "Test fixture", hint: "The exact fixture of observe-browser.mjs: stale, estimated, missing and unknown readings; other chats not reported",
    view: () => observeSession(selection(), snapshot(selection()), fixtureNow),
  },
  loading: { label: "Loading", hint: "Before the first snapshot arrives", view: () => null },
  mismatch: {
    label: "Chat changed", hint: "Error: the pane was opened from another chat",
    view: () => observeSession(selection("chat-b", 2), snapshot(selection()), fixtureNow),
  },
  expired: {
    label: "Expired", hint: "Error: the connection lease ran out",
    view: () => observeSession(selection(), snapshot(selection()), selection().expiresAt),
  },
  unbound: { label: "No chat", hint: "Error: opened without a chat, or the read connection failed", view: () => observeSession(null, null) },
};
