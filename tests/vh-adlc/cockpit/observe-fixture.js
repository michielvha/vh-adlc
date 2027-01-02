export const now = Date.UTC(2026, 11, 12, 14, 30);

export function selection(sessionId = "chat-a", generation = 1) {
  return {
    host: "codex",
    instanceId: "desktop-1",
    sessionId,
    generation,
    boundAt: now - 10_000,
    expiresAt: now + 30_000,
  };
}

export function reading(value, options = {}) {
  return { value, source: "Host telemetry", observedAt: now - 4_000, ...options };
}

export function child(id, overrides = {}) {
  return {
    id,
    host: "codex",
    instanceId: "desktop-1",
    rootSessionId: "chat-a",
    parentId: "chat-a",
    name: id,
    state: "running",
    startedAt: now - 80_000,
    observedAt: now - 3_000,
    ...overrides,
  };
}

export function snapshot(binding = selection()) {
  return {
    binding,
    capturedAt: now - 1_000,
    telemetry: {
      model: reading(binding.sessionId === "chat-a" ? "Model A" : "Model B"),
      activity: reading("running"),
      contextUsed: reading(48_600),
      contextCapacity: reading(128_000),
      cacheRead: reading(30_592, { source: "Last-turn usage", observedAt: now - 90_000 }),
      cacheWrite: reading(0, { source: "Last-turn usage" }),
      cacheExpiry: reading(now + 600_000, { source: "Adapter estimate", estimated: true }),
      planWindows: reading(undefined, { source: "Rate limits", reason: "The host did not report this account’s limits." }),
    },
    children: [
      child("review", { name: "Review changes" }),
      child("verify", { parentId: "review", name: "Verify fixtures", state: "waiting-permission" }),
      child("inspect", { name: "Inspect snapshot", state: "completed", endedAt: now - 20_000 }),
      child("unknown", { name: "Check adapter version", observedAt: now - 90_000, startedAt: now - 120_000 }),
      child("foreign", { name: "Unrelated chat", rootSessionId: "chat-b" }),
    ],
  };
}
