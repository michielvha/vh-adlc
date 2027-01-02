import { describe, expect, test } from "bun:test";
import { observeSession } from "../../../plugins/vh-adlc-cockpit/claude/hooks/observe.js";
import { child, now, reading, selection, snapshot } from "./observe-fixture.js";

describe("Observe session projection", () => {
  test.each([
    ["no active chat", null, snapshot(), "unbound"],
    ["no snapshot", selection(), null, "unbound"],
    ["ambiguous selection", { ...selection(), sessionId: "" }, snapshot(), "unbound"],
    ["expired selection", { ...selection(), expiresAt: now }, snapshot(), "stale"],
    ["foreign chat", selection("chat-b"), snapshot(), "mismatch"],
    ["foreign host", { ...selection(), host: "claude" }, snapshot(), "mismatch"],
    ["foreign instance", { ...selection(), instanceId: "desktop-2" }, snapshot(), "mismatch"],
    ["previous connection", selection("chat-a", 2), snapshot(), "mismatch"],
    ["pre-launch snapshot", selection(), { ...snapshot(), capturedAt: now - 11_000 }, "stale"],
    ["future snapshot", selection(), { ...snapshot(), capturedAt: now + 1_000 }, "stale"],
    ["old snapshot on a live selection", { ...selection(), boundAt: now - 120_000 },
      { ...snapshot(), capturedAt: now - 90_000 }, "stale"],
  ] as const)("withholds metadata for %s", (_condition, active, data, status) => {
    const view = observeSession(active, data, now);
    expect(view.binding.status).toBe(status);
    expect(view.telemetry).toEqual([]);
    expect(view.agents).toEqual([]);
    expect(view.binding).not.toHaveProperty("sessionId");
    expect(view.policy).toMatchObject({
      selected: "Observe",
      source: null,
      ageMs: null,
      nextAction: null,
      lastResult: null,
      alternatives: [
        { name: "Keep warm", available: false },
        { name: "Compact when idle", available: false },
      ],
    });
  });

  test.each(["codex", "claude"])("offers manual compaction guidance for %s without dispatch authority", (host) => {
    const active = { ...selection(), host };
    const view = observeSession(active, { ...snapshot(active), compactReady: true }, now);
    const compact = view.policy.alternatives[1];
    expect(view.policy).toMatchObject({ source: "Session Cockpit policy checks", ageMs: 1_000 });
    expect(compact).toMatchObject({ name: "Compact when idle", available: false });
    expect(compact.manual).toContain("/compact");
    expect(view.policy.nextAction).toBeNull();
  });

  test("accepts a new matching lease after a switch or reconnect", () => {
    const active = selection("chat-b", 2);
    const view = observeSession(active, snapshot(active), now);
    expect(view.binding).toMatchObject({ status: "bound", sessionId: "chat-b" });
    expect(view.telemetry.find(({ key }) => key === "model")?.value).toBe("Model B");
    expect(view.agents).toEqual([]);
  });

  test.each([
    ["codex", /verified same-prefix renewal/],
    ["claude", /authoritative cache expiry/],
  ])("explains why Keep warm stays unavailable in %s even with cache counters", (host, reason) => {
    const active = { ...selection(), host };
    const view = observeSession(active, {
      ...snapshot(active),
      warmReady: true,
      telemetry: { cacheRead: reading(30_592), cacheExpiry: reading(now + 60_000) },
    }, now);
    expect(view.policy.selected).toBe("Observe");
    const option = view.policy.alternatives[0];
    expect(option).toMatchObject({ name: "Keep warm", available: false });
    expect(option.reason).toMatch(reason);
  });

  test("keeps telemetry units, source, age, certainty and freshness independent", () => {
    const data = snapshot();
    const view = observeSession(selection(), data, now);
    const metrics = Object.fromEntries(view.telemetry.map((metric) => [metric.key, metric]));
    expect(metrics.contextUsed).toMatchObject({ value: 48_600, unit: "tokens", source: "Host telemetry", ageMs: 4_000 });
    expect(metrics.contextCapacity).toMatchObject({ value: 128_000, unit: "tokens" });
    expect(metrics.cacheRead).toMatchObject({ value: 30_592, status: "stale", ageMs: 90_000 });
    expect(metrics.cacheWrite).toMatchObject({ value: 0, status: "reported", ageMs: 4_000 });
    expect(metrics.cacheExpiry).toMatchObject({ value: now + 600_000, status: "reported", estimated: true });
    expect(metrics.planWindows).toMatchObject({
      value: null,
      status: "unavailable",
      reason: "The host did not report this account’s limits.",
      source: "Rate limits",
      ageMs: 4_000,
    });

    const exact = observeSession(selection(), {
      ...data,
      telemetry: {
        ...data.telemetry,
        cacheExpiry: reading(now + 60_000),
        planWindows: reading([
          { name: "5-hour window", usedPercent: 0, resetAt: now + 2_000 },
          { name: "Spending limit", usedPercent: 110 },
          { name: "Invalid window", usedPercent: -1 },
        ]),
        cacheWrite: reading(-1),
      },
    }, now);
    expect(exact.telemetry.find(({ key }) => key === "cacheExpiry")).toMatchObject({ estimated: false });
    expect(exact.telemetry.find(({ key }) => key === "planWindows")).toMatchObject({
      value: [
        { name: "5-hour window", usedPercent: 0, resetAt: now + 2_000 },
        { name: "Spending limit", usedPercent: 110, resetAt: null },
      ],
      unit: "% used",
    });
    expect(exact.telemetry.find(({ key }) => key === "cacheWrite")).toMatchObject({ status: "unavailable", value: null });
  });

  test("shows only confirmed descendants and keeps permission waits and historical spans visible", () => {
    const data = snapshot();
    data.children.push(
      child("foreign-host", { host: "claude" }),
      child("foreign-instance", { instanceId: "desktop-2" }),
      child("child-of-foreign", { parentId: "foreign" }),
      child("orphan", { parentId: "missing-parent" }),
      child("cycle-a", { parentId: "cycle-b" }),
      child("cycle-b", { parentId: "cycle-a" }),
      child("duplicate"),
      child("duplicate", { parentId: "review" }),
      child("child-of-duplicate", { parentId: "duplicate" }),
    );
    const { agents } = observeSession(selection(), data, now);
    expect(agents.map(({ id }) => id)).toEqual(["review", "verify", "inspect", "unknown"]);
    expect(agents[0]).toMatchObject({ state: "running", elapsedMs: 77_000 });
    expect(agents[1]).toMatchObject({ state: "waiting-permission", parentId: "review" });
    expect(agents[2]).toMatchObject({ state: "completed", startedAt: now - 80_000, endedAt: now - 20_000, elapsedMs: 60_000 });
    expect(agents[3]).toMatchObject({ state: "unknown", elapsedMs: 30_000, reason: "Activity is stale." });
  });
});
