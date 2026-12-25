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

const windows = (short, long) => [
  { name: "5-hour window", usedPercent: short, resetAt: t0 + 52 * minute },
  { name: "7-day window", usedPercent: long, resetAt: t0 + 3 * 24 * 60 * minute },
];

export const scenarios = {
  busy: {
    label: "Busy", hint: "Ten agents, two permission waits, one failure, context nearly full",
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
    label: "Working", hint: "An ordinary turn with three agents and nothing to act on",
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
    label: "Idle, no agents", hint: "Empty state: a bound chat that has started no child agents",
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
    label: "Codex", hint: "What Codex reports today: model and activity only, pinned to its chat", pinned: true,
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
    label: "Test fixture", hint: "The exact fixture of observe-browser.mjs: stale, estimated, missing and unknown readings",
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
