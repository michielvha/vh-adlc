import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { HubStore } from "../../../plugins/vh-adlc/scripts/workstream/hub-store";

const binding = { workspaceId: "local", workstreamId: "mac", source: "Mac" };
const admin = { ...binding, role: "admin" } as const;
const browser = { ...binding, role: "browser" } as const;
const start = Date.parse("2026-11-30T12:00:00.000Z");
const age = 2 * 60 * 60_000;

function fixture(run: (value: ReturnType<typeof setup>) => void, repository?: string) {
  const temp = mkdtempSync(join(tmpdir(), "vh-dashboard-store-"));
  const value = setup(join(temp, "dashboard.sqlite"), repository);
  try { run(value); }
  finally { value.close(); rmSync(temp, { recursive: true, force: true }); }
}

function setup(path: string, repository?: string) {
  const clock = { wallMs: start, continuousMs: 1_000 };
  let afterSample: (() => void) | undefined;
  const open = () => new HubStore(path, { ...binding, ...(repository ? { repository } : {}) }, () => {
    const sample = { ...clock };
    const callback = afterSample;
    afterSample = undefined;
    callback?.();
    return sample;
  });
  let hub = open();
  const activate = (maxAgeMs = age) => {
    const { storeId, grantGeneration } = hub.metadata(admin);
    return { schemaVersion: 1, ...hub.activate(admin, { schemaVersion: 1, storeId, grantGeneration, maxAgeMs }) };
  };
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
    afterNextSample: (callback: () => void) => { afterSample = callback; },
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

test("publish resamples both clocks before commit and leaves no receipt for a refused attempt", () => {
  for (const step of [
    { wallMs: 999, continuousMs: 1_000, reason: "expired_report" },
    { wallMs: -1, continuousMs: 1, reason: "invalid_report" },
  ]) fixture(({ hub, activate, issue, afterNextSample, clock }) => {
    const grant = activate(1_000);
    const request = issue(grant, "late");
    afterNextSample(() => { clock.wallMs += step.wallMs; clock.continuousMs += step.continuousMs; });
    fault(() => hub.publish(admin, JSON.stringify(request)), 422, step.reason, "observedAt");
    expect(hub.receipt(admin, request)).toBeNull();
    expect(hub.view(browser)).toMatchObject({ revision: 0, report: null });
  });
});

test("wrong-store requests leave an active store byte-for-byte unchanged", () => fixture(({ hub, activate, issue, path, clock }) => {
  const grant = activate();
  const request = issue(grant, "event");
  hub.publish(admin, JSON.stringify(request));
  const { grantGeneration } = hub.metadata(admin);
  const wrong = { ...request, storeId: "other-store", grantGeneration, pairingProtocol: 2 };
  const before = readFileSync(path);
  clock.wallMs += 1_000;
  clock.continuousMs += 1_000;
  for (const refuse of [
    () => hub.receipt(admin, wrong),
    () => hub.activate(admin, wrong),
    () => hub.withdraw(admin, wrong),
    () => hub.issueAttempt(admin, wrong),
    () => hub.publish(admin, JSON.stringify(wrong)),
    () => hub.pair(admin, "remove", wrong),
    () => hub.inspectQuestion(admin, wrong),
  ]) {
    fault(refuse, 409, "scope_mismatch", "storeId");
    expect(readFileSync(path).equals(before)).toBe(true);
  }
  expect(hub.redirect(browser, wrong)).toBeNull();
  expect(readFileSync(path).equals(before)).toBe(true);
}));

test("a prepared report outside the binding leaves the clock and attempt byte-exact", () => fixture(({ hub, activate, issue, path, clock }) => {
  const grant = activate();
  const request = issue(grant, "event");
  const before = readFileSync(path);
  clock.wallMs += 1_000;
  clock.continuousMs += 1_000;
  for (const field of ["workspaceId", "workstreamId", "source", "referenceRepository"] as const) {
    const prepared = JSON.parse(request.prepared);
    prepared.report[field] = field === "referenceRepository" ? "https://github.com/example/other" : "different";
    fault(() => hub.publish(admin, JSON.stringify({ ...request, prepared: JSON.stringify(prepared) })),
      422, "scope_mismatch", field);
    expect(readFileSync(path).equals(before)).toBe(true);
  }
  const receipt = hub.publish(admin, JSON.stringify(request));
  expect(receipt.revision).toBe(1);
  expect(hub.receipt(admin, request)).toEqual(receipt);
}));

test("repository binding refuses colliding item numbers and leaves the attempt usable", () => {
  const repository = "https://github.com/example/work";
  fixture(({ hub, activate, issue, path }) => {
    const grant = activate();
    const request = issue(grant, "event");
    const prepared = JSON.parse(request.prepared);
    prepared.report.references = [{ kind: "issue", number: 12, state: "closed" }];
    const commit = (referenceRepository: string) => hub.publish(admin, JSON.stringify({
      ...request, prepared: JSON.stringify({ ...prepared, report: { ...prepared.report, referenceRepository } }),
    }));
    const before = readFileSync(path);
    fault(() => commit("https://github.com/example/other"), 422, "scope_mismatch", "referenceRepository");
    expect(readFileSync(path).equals(before)).toBe(true);
    expect(hub.receipt(admin, request)).toBeNull();
    const receipt = commit(repository);
    expect(hub.receipt(admin, request)).toEqual(receipt);
    expect(hub.view(browser).report?.references).toEqual(prepared.report.references);
  }, repository);
});

test("startup rejects a populated preceding store or foreign database without altering bytes", () => {
  const directory = mkdtempSync(join(tmpdir(), "vh-dashboard-previous-store-"));
  try {
    for (const [label, diskVersion] of [["previous", 1], ["foreign", 0]] as const) {
      const path = join(directory, label + ".sqlite");
      const legacy = new Database(path);
      legacy.exec("CREATE TABLE retained_report (value TEXT NOT NULL); INSERT INTO retained_report VALUES ('preserve me');");
      if (diskVersion === 1) legacy.exec("PRAGMA user_version = 1;");
      legacy.close();
      const before = readFileSync(path);
      expect(() => new HubStore(path, binding, () => ({ wallMs: start, continuousMs: 1_000 })))
        .toThrow(diskVersion === 1 ? "Use --store with a fresh name" : "Unsupported dashboard store schema");
      expect(readFileSync(path).equals(before)).toBe(true);
    }
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("startup binds the optional repository and preserves receipts through matching restarts", () => fixture((f) => {
  const grant = f.activate();
  const body = f.issue(grant, "retained");
  const receipt = f.hub.publish(admin, JSON.stringify(body));
  f.close();
  const before = readFileSync(f.path);
  const different = { ...binding, repository: "https://github.com/example/dashboard-fixture" };
  const clock = () => ({ ...f.clock });
  expect(() => new HubStore(f.path, different, clock)).toThrow("Dashboard store binding does not match");
  expect(readFileSync(f.path).equals(before)).toBe(true);

  const current = new HubStore(f.path, binding, clock);
  try { expect(current.receipt(admin, body)).toEqual(receipt); }
  finally { current.close(); }
}));

test("binding refusal allows SQLite recovery only in the selected store", () => fixture((f) => {
  const grant = f.activate();
  const request = f.issue(grant, "retained-before-crash");
  const publication = f.hub.publish(admin, JSON.stringify(request));
  const pairing = f.hub.pair(admin, "set", { ...grant, pairingProtocol: 2, revision: publication.revision,
    requestId: "retained-pairing", questionId: "cookie", expectedPairingId: null,
    url: "https://claude.ai/code/session_test" });
  f.close();
  const seed = new Database(f.path);
  seed.exec("CREATE TABLE fixture_padding (data BLOB); WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<64) "
    + "INSERT INTO fixture_padding SELECT zeroblob(4096) FROM n;");
  seed.close();

  const interrupt = Bun.spawnSync([process.execPath, "-e", `
    import { Database } from "bun:sqlite";
    const db = new Database(Bun.argv[1]);
    db.exec("PRAGMA cache_size=2; PRAGMA cache_spill=ON; PRAGMA journal_mode=DELETE; PRAGMA synchronous=OFF; BEGIN IMMEDIATE; "
      + "UPDATE state SET value='uncommitted'; DELETE FROM pairing_receipts; DELETE FROM publication_receipts; "
      + "UPDATE fixture_padding SET data=randomblob(4096);");
    process.kill(process.pid, "SIGKILL");
  `, f.path]);
  expect(interrupt.signalCode).toBe("SIGKILL");

  const other = f.path + ".inactive";
  const control = f.path + ".control";
  const suffix = "-journal";
  expect(readFileSync(f.path + suffix).subarray(0, 8).toString("hex")).toBe("d9d505f920a163d7");
  for (const destination of [other, control]) {
    copyFileSync(f.path, destination);
    copyFileSync(f.path + suffix, destination + suffix);
  }
  const untouched = [readFileSync(other), readFileSync(other + suffix)];
  const clock = () => ({ ...f.clock });
  const snapshot = (path: string) => {
    const database = new Database(path);
    try { return ["identity", "state", "publication_receipts", "pairing_receipts"]
      .map(table => database.query("SELECT * FROM " + table).all()); }
    finally { database.close(); }
  };
  const original = snapshot(control);
  for (const mismatch of [{ workspaceId: "another" }, { workstreamId: "windows" }, { source: "Wrong source" },
    { repository: "https://github.com/wrong/repo" }]) {
    copyFileSync(other, f.path);
    copyFileSync(other + suffix, f.path + suffix);
    expect(() => new HubStore(f.path, { ...binding, ...mismatch }, clock)).toThrow("Dashboard store binding does not match");
    expect(existsSync(f.path + suffix)).toBe(false);
    expect(snapshot(f.path)).toEqual(original);
  }
  expect([readFileSync(other), readFileSync(other + suffix)]).toEqual(untouched);

  const recovered = new HubStore(f.path, binding, clock);
  try {
    expect(recovered.view(browser).report?.questions[0].title).toBe("Cookie wait");
    expect(recovered.receipt(admin, request)).toEqual(publication);
    const fixtureDb = new Database(f.path, { readonly: true });
    try {
      const { value } = fixtureDb.query<{ value: string }, []>("SELECT value FROM pairing_receipts").get()!;
      expect(JSON.parse(value)).toEqual(pairing);
    } finally { fixtureDb.close(); }
  } finally { recovered.close(); }
}));

test("activation requires the exact generation confirmed by the owner", () => fixture((f) => {
  const first = f.hub.metadata(admin);
  const input = { schemaVersion: 1, storeId: first.storeId, grantGeneration: first.grantGeneration };
  fault(() => f.hub.activate(admin, { schemaVersion: 1 }), 422, "invalid_report", "grantGeneration");
  const winner = f.hub.activate(admin, input);
  const active = f.hub.metadata(admin);
  expect(active.grantId).toBe(winner.grantId);
  expect(active.grantGeneration).not.toBe(first.grantGeneration);
  fault(() => f.hub.activate(admin, input), 409, "conflict", "grantGeneration");
  expect(f.hub.metadata(admin)).toEqual(active);

  f.hub.withdraw(admin, { schemaVersion: 1, ...winner });
  const withdrawn = f.hub.metadata(admin);
  fault(() => f.hub.activate(admin, { ...input, grantGeneration: active.grantGeneration }), 409, "conflict", "grantGeneration");
  expect(f.hub.metadata(admin)).toEqual(withdrawn);
  f.restart();
  const restarted = f.hub.metadata(admin);
  fault(() => f.hub.activate(admin, { ...input, grantGeneration: withdrawn.grantGeneration }), 409, "conflict", "grantGeneration");
  expect(f.hub.metadata(admin)).toEqual(restarted);
  expect(f.hub.activate(admin, { ...input, grantGeneration: restarted.grantGeneration }).grantId).toBeString();
}));

test("effective time keeps advancing after a forward step, with sleep and corrected wall time", () => fixture(({ hub, activate, issue, clock }) => {
  const grant = activate();
  const first = issue(grant, "event-1");
  hub.publish(admin, JSON.stringify(first));
  const pending = issue(grant, "event-2");
  const original = hub.view(browser);
  const originalReceipt = hub.receipt(admin, first);
  clock.wallMs = start + age - 600_000;
  expect(hub.view(browser)).toMatchObject({ state: "fresh", remainingMs: 600_000 });
  clock.wallMs = start - 60_000;
  fault(() => issue(grant, "future"), 422, "invalid_report", "observedAt");
  fault(() => hub.publish(admin, JSON.stringify(pending)), 422, "invalid_report", "observedAt");
  expect(hub.view(browser)).toMatchObject({ revision: original.revision, report: original.report });
  expect(hub.receipt(admin, first)).toEqual(originalReceipt);
  expect(hub.receipt(admin, pending)).toBeNull();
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
  for (const pairingProtocol of [undefined, 1, "2"]) {
    fault(() => hub.pair(admin, "set", { ...request, pairingProtocol }), 422, "unsupported_api", "pairingProtocol");
  }
  expect(hub.inspectQuestion(admin, request).pairingId).toBeNull();
  const confirmed = { ...request, pairingProtocol: 2 };
  const pair = hub.pair(admin, "set", confirmed);
  for (const pairingProtocol of [undefined, 3]) {
    fault(() => hub.pair(admin, "set", { ...confirmed, pairingProtocol }), 422, "unsupported_api", "pairingProtocol");
  }
  expect(hub.pair(admin, "set", confirmed)).toEqual(pair);
  const target = { ...confirmed, pairingId: pair.pairingId! };
  expect(hub.redirect(browser, target)).toBe("https://claude.ai/code/session_test");
  for (const [field, value] of Object.entries({
    storeId: "other", grantId: "other", revision: report.revision + 1, questionId: "other", pairingId: "other",
  })) expect(hub.redirect(browser, { ...target, [field]: value })).toBeNull();
  const remove = { ...confirmed, requestId: "remove", expectedPairingId: pair.pairingId, url: undefined };
  for (const pairingProtocol of [undefined, 1, "2"]) {
    fault(() => hub.pair(admin, "remove", { ...remove, pairingProtocol }), 422, "unsupported_api", "pairingProtocol");
  }
  expect(hub.redirect(browser, target)).toBe("https://claude.ai/code/session_test");
  hub.pair(admin, "remove", remove);
  expect(hub.pair(admin, "set", confirmed)).toEqual(pair);
  expect(hub.redirect(browser, target)).toBeNull();
  for (const changed of [{ questionId: "other" }, { expectedPairingId: "other" }, { url: "https://claude.ai/code/cse_new" }]) {
    fault(() => hub.pair(admin, "set", { ...confirmed, ...changed }), 409, "conflict", "requestId");
  }
  fault(() => hub.pair(admin, "remove", { ...confirmed, url: undefined }), 409, "conflict", "requestId");
  const newVersion = hub.inspectQuestion(admin, target).pairingId;
  expect(newVersion).not.toBeNull();
  fault(() => hub.pair(admin, "set", { ...confirmed, requestId: "stale-first" }), 409, "conflict", "expectedPairingId");
  expect(hub.redirect(browser, { ...target, pairingId: newVersion })).toBeNull();
  const replacement = hub.pair(admin, "set", { ...confirmed, expectedPairingId: newVersion, requestId: "replacement" });
  hub.publish(admin, JSON.stringify(issue(grant, "new-view")));
  expect(hub.redirect(browser, { ...target, pairingId: replacement.pairingId! })).toBeNull();
  hub.withdraw(admin, grant);
  fault(() => hub.pair(admin, "set", { ...confirmed, requestId: "after-withdraw" }), 409, "conflict", "grantId");
}));

test("Codex pairing is scoped to an existing local chat and its exact request", () => fixture(({ hub, activate, issue }) => {
  const grant = activate();
  const report = hub.publish(admin, JSON.stringify(issue(grant, "codex-event")));
  const request = { ...grant, revision: report.revision, requestId: "codex-pair", questionId: "cookie",
    expectedPairingId: null, provider: "codex", pairingProtocol: 2 };
  const chatId = "01A22E78-1AF9-7470-91A2-CB02677717D7";
  for (const url of [
    "https://claude.ai/code/session_test", "codex://threads/new", "codex://settings",
    `codex://threads/${chatId}?prompt=hello`, `codex://threads/${chatId}#another`,
    `codex://threads/${chatId}/`, `codex://threads/%30${chatId.slice(1)}`,
    `codex://owner@threads/${chatId}`, `codex://threads:1/${chatId}`,
    `codex://threads/${chatId}\n`,
  ]) {
    fault(() => hub.pair(admin, "set", { ...request, url }), 422, "invalid_report", "url");
  }
  expect(hub.metadata(admin)).toMatchObject({ pairingProtocol: 2, nativeChatProviders: ["claude", "codex"] });
  fault(() => hub.pair(admin, "set", { ...request, provider: "unknown", url: "codex://threads/" + chatId }),
    422, "invalid_report", "provider");
  const input = { ...request, url: "codex://threads/" + chatId };
  const pairing = hub.pair(admin, "set", input);
  expect(hub.redirect(browser, { ...request, pairingId: pairing.pairingId })).toBe("codex://threads/" + chatId.toLowerCase());
  expect(hub.pair(admin, "set", input)).toEqual(pairing);
  fault(() => hub.pair(admin, "set", { ...input, provider: "claude" }), 409, "conflict", "requestId");
}));

test("the two publication requests accept equivalent UTC offsets and distinguish invalid shape from syntax",
  () => fixture(({ hub, activate, prepared }) => {
    const grant = activate();
    const before = hub.view(browser);
    const target = { ...grant, baseRevision: 0, observedAt: "2026-11-30T14:00:00+02:00", eventId: "offset-event" };
    fault(() => hub.publish(admin, "["), 400, "invalid_report");
    fault(() => hub.publish(admin, "[]"), 422, "invalid_report", "body");
    expect(hub.view(browser)).toMatchObject({ revision: before.revision, report: before.report });
    expect(hub.receipt(admin, target)).toBeNull();
    const confirmedAt = "2026-11-30T11:59:58.000Z";
    const otherAt = "2026-11-30T11:59:59.000Z";
    for (const nestedAt of [confirmedAt, otherAt]) {
      const request = { ...target, observedAt: confirmedAt };
      const { attemptId } = hub.issueAttempt(admin, request);
      fault(() => hub.publish(admin, JSON.stringify({ ...request, attemptId, observedAt: otherAt,
        prepared: prepared(Date.parse(nestedAt)) })), 409, "conflict", "observedAt");
      expect(hub.view(browser)).toMatchObject({ revision: before.revision, report: before.report });
      expect(hub.receipt(admin, target)).toBeNull();
    }
    const { attemptId } = hub.issueAttempt(admin, target);
    const result = hub.publish(admin, JSON.stringify({
      ...target, attemptId, observedAt: "2026-11-30T09:00:00-03:00", prepared: prepared(),
    }));
    expect(result.revision).toBe(1);
    expect(hub.view(browser).report?.observedAt).toBe("2026-11-30T12:00:00.000Z");
  }));
