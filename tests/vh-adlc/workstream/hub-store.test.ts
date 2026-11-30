import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { HubStore } from "../../../plugins/vh-adlc/scripts/workstream/hub-store";

const binding = { workspaceId: "local", workstreamId: "mac", source: "Mac" };
const admin = { ...binding, role: "admin" } as const;
const browser = { ...binding, role: "browser" } as const;
const start = Date.parse("2026-11-30T12:00:00.000Z");
const age = 2 * 60 * 60_000;

function fixture(run: (value: ReturnType<typeof setup>) => void) {
  const temp = mkdtempSync(join(tmpdir(), "vh-dashboard-store-"));
  const value = setup(join(temp, "dashboard.sqlite"));
  try { run(value); }
  finally { value.close(); rmSync(temp, { recursive: true, force: true }); }
}

function setup(path: string) {
  const clock = { wallMs: start, continuousMs: 1_000 };
  const open = () => new HubStore(path, binding, () => ({ ...clock }));
  let hub = open();
  const activate = (maxAgeMs = age) => ({ schemaVersion: 1, ...hub.activate(admin, { schemaVersion: 1, maxAgeMs }) });
  const prepared = (at = start, title = "Cookie wait") => JSON.stringify({
    schemaVersion: 1, command: "prepare", status: "prepared",
    report: { schemaVersion: 1, ...binding, observedAt: new Date(at).toISOString(),
      historyCoverage: "unknown", sessions: [], deliveries: [], decisions: [],
      questions: [{ id: "cookie", sessionId: null, title, reason: "Choose how to proceed", options: [] }] },
  }) + "\n";
  const issue = (grant: ReturnType<typeof activate>, eventId: string, at = start, title?: string) => {
    const body = { schemaVersion: 1, storeId: grant.storeId, grantId: grant.grantId,
      baseRevision: hub.metadata(admin).revision, observedAt: new Date(at).toISOString() };
    const attempt = hub.issueAttempt(admin, body);
    return { ...body, ...attempt, eventId, prepared: prepared(at, title) };
  };
  return {
    path, clock, activate, issue, prepared, get hub() { return hub; },
    close: () => hub.close(),
    restart: () => { hub.close(); hub = open(); },
  };
}

function fault(check: () => unknown, status: number, reason: string, field?: string) {
  try { check(); }
  catch (error) {
    expect(error).toMatchObject({ status, reason, ...(field ? { field } : {}) });
    return;
  }
  throw new Error("Expected operation to be refused");
}

test("authorization and scope precede version and data access", () => fixture(({ hub, activate }) => {
  const grant = activate();
  fault(() => hub.withdraw(browser, {}), 403, "bad_credentials");
  fault(() => hub.activate({ ...admin, workspaceId: "other" }, {}), 404, "scope_mismatch");
  fault(() => hub.view({ ...browser, workstreamId: "other" }), 404, "scope_mismatch");
  fault(() => hub.withdraw(admin, {}), 422, "unsupported_api", "schemaVersion");
  fault(() => hub.withdraw(admin, { ...grant, schemaVersion: 2 }), 422, "unsupported_api", "schemaVersion");
  expect(hub.metadata(admin).grantId).toBe(grant.grantId);
  expect(hub.view(browser).state).toBe("empty");
}));

test("publication is atomic, exact retry survives a newer revision, and grant retirement wins", () => fixture(({ hub, activate, issue, path }) => {
  const grant = activate();
  const first = issue(grant, "event-1");
  const connection = new Database(path);
  try {
    connection.exec("CREATE TRIGGER reject_receipt BEFORE INSERT ON publication_receipts BEGIN SELECT RAISE(ABORT, 'fixture interruption'); END");
    expect(() => hub.publish(admin, JSON.stringify(first))).toThrow("fixture interruption");
    expect(hub.view(browser).state).toBe("empty");
    expect(hub.receipt(admin, first)).toBeNull();
    connection.exec("DROP TRIGGER reject_receipt");

    const winning = hub.publish(admin, JSON.stringify(first));
    const contender = issue(grant, "contender");
    const newer = issue(grant, "event-2", start, "Choose again");
    const second = hub.publish(admin, JSON.stringify(newer));
    expect(second.revision).toBe(winning.revision + 1);
    expect(hub.publish(admin, JSON.stringify(first))).toEqual(winning);
    expect(hub.receipt(admin, first)).toEqual(winning);
    expect(hub.view(browser).report?.questions[0].title).toBe("Choose again");
    fault(() => hub.publish(admin, JSON.stringify(first, null, 2)), 409, "conflict", "eventId");
    fault(() => hub.publish(admin, JSON.stringify(contender)), 409, "conflict", "baseRevision");
    const pending = issue(grant, "event-3");
    hub.withdraw(admin, grant);
    fault(() => hub.publish(admin, JSON.stringify(pending)), 409, "conflict", "grantId");
    expect(hub.receipt(admin, pending)).toBeNull();
    expect(hub.view(browser).state).toBe("stale");
    const next = activate();
    const reused = issue(next, "event-1");
    expect(hub.publish(admin, JSON.stringify(reused)).grantId).toBe(next.grantId);
    expect(hub.receipt(admin, first)).toEqual(winning);
  } finally { connection.close(); }
}));

test("restart retires links and preserves same-store receipts but never accepts a retired store", () => fixture((f) => {
  const grant = f.activate();
  const request = f.issue(grant, "event");
  const receipt = f.hub.publish(admin, JSON.stringify(request));
  f.restart();
  expect(f.hub.view(browser)).toMatchObject({ storeId: grant.storeId, state: "stale", revision: receipt.revision });
  expect(f.hub.receipt(admin, request)).toEqual(receipt);
  fault(() => f.hub.publish(admin, JSON.stringify(request)), 409, "conflict", "grantId");
  const other = new HubStore(":memory:", binding, () => f.clock);
  try {
    fault(() => other.receipt(admin, request), 409, "scope_mismatch", "storeId");
    expect(other.view(browser).state).toBe("empty");
  } finally { other.close(); }
}));

test("effective time keeps advancing after a forward step, with sleep and corrected wall time", () => fixture(({ hub, activate, issue, clock }) => {
  const grant = activate();
  const first = issue(grant, "event-1");
  hub.publish(admin, JSON.stringify(first));
  const pending = issue(grant, "event-2");
  clock.wallMs = start + age - 600_000;
  expect(hub.view(browser)).toMatchObject({ state: "fresh", remainingMs: 600_000 });
  clock.wallMs = start - 60_000;
  fault(() => issue(grant, "future"), 422, "invalid_report", "observedAt");
  fault(() => hub.publish(admin, JSON.stringify(pending)), 422, "invalid_report", "observedAt");
  clock.wallMs = start;
  const afterCorrection = issue(grant, "event-3");
  clock.continuousMs += 600_000; // mach_continuous_time includes elapsed sleep time.
  expect(hub.view(browser)).toMatchObject({ state: "stale", remainingMs: 0 });
  fault(() => hub.publish(admin, JSON.stringify(afterCorrection)), 422, "expired_report", "observedAt");
  fault(() => issue(grant, "expired"), 422, "expired_report", "observedAt");
  expect(hub.receipt(admin, afterCorrection)).toBeNull();
  clock.wallMs = start + 3 * age;
  const fresh = issue(grant, "fresh", clock.wallMs);
  expect(hub.publish(admin, JSON.stringify(fresh)).revision).toBe(2);
  fault(() => issue(grant, "older", clock.wallMs - 1), 409, "conflict", "observedAt");
}));

test("pairings are exact to the publication and version, and retry never recreates a disabled link", () => fixture(({ hub, activate, issue }) => {
  const grant = activate();
  const report = hub.publish(admin, JSON.stringify(issue(grant, "event")));
  const request = { ...grant, revision: report.revision, requestId: "pair", questionId: "cookie",
    expectedPairingId: null, url: "https://claude.ai/code/session_test?secret=ignored" };
  const pair = hub.pair(admin, "set", request);
  const target = { ...request, pairingId: pair.pairingId! };
  expect(hub.redirect(browser, target)).toBe("https://claude.ai/code/session_test");
  for (const [field, value] of Object.entries({
    storeId: "other", grantId: "other", revision: report.revision + 1, questionId: "other", pairingId: "other",
  })) expect(hub.redirect(browser, { ...target, [field]: value })).toBeNull();
  hub.pair(admin, "remove", { ...request, requestId: "remove", expectedPairingId: pair.pairingId, url: undefined });
  expect(hub.pair(admin, "set", request)).toEqual(pair);
  expect(hub.redirect(browser, target)).toBeNull();
  for (const changed of [{ questionId: "other" }, { expectedPairingId: "other" }, { url: "https://claude.ai/code/cse_new" }]) {
    fault(() => hub.pair(admin, "set", { ...request, ...changed }), 409, "conflict", "requestId");
  }
  fault(() => hub.pair(admin, "remove", { ...request, url: undefined }), 409, "conflict", "requestId");
  const replacement = hub.pair(admin, "set", { ...request, requestId: "replacement" });
  hub.publish(admin, JSON.stringify(issue(grant, "new-view")));
  expect(hub.redirect(browser, { ...target, pairingId: replacement.pairingId! })).toBeNull();
  hub.withdraw(admin, grant);
  fault(() => hub.pair(admin, "set", { ...request, requestId: "after-withdraw" }), 409, "conflict", "grantId");
}));
