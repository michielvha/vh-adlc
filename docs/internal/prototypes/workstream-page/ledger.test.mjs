import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { initializeLedger, publishLedger, readSnapshot, renderDashboard } from "./ledger.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const unmanaged = read("./fixtures/ledger.md");
const initial = JSON.parse(read("./fixtures/initial.json"));
const clearProbe = JSON.parse(read("./fixtures/clear-startup-probe.json"));
const template = read("./index.html");

test("clearing a dependency updates the same session and preserves the rest of the issue", () => {
  const introduction = "# Original title\n\n";
  const before = introduction + initializeLedger(unmanaged, initial);
  const published = publishLedger(before, clearProbe);
  const snapshot = readSnapshot(published.body);

  expect(published.changed).toBe(4);
  expect(snapshot.revision).toBe(2);
  expect(snapshot.sessions.map(({ id }) => id)).toEqual(["1127", "1120", "1171", "1115"]);
  expect(snapshot.sessions[0].state).toBe("blocked");
  expect(snapshot.sessions[0].reference.state).toBe("open");
  expect(snapshot.sessions[0].blockers).toEqual([{ id: "1171", label: "API error cases" }]);
  expect(snapshot.sessions[1].state).toBe("done");
  expect(snapshot.sessions[1].reference.state).toBe("merged");
  expect(snapshot.sessions[2]).toEqual(initial.sessions[2]);
  expect(published.body.startsWith(introduction)).toBe(true);
  expect(published.body.endsWith(unmanaged)).toBe(true);

  const auditRow = published.body.split("\n").find((line) => line.startsWith("| Complete the audit trail"));
  expect(auditRow).toContain("| Blocked | #1171 API error cases |");
  expect(auditRow).not.toContain("#1120");
});

test("a replay returns byte-identical ledger content and leaves the revision alone", () => {
  const first = publishLedger(initializeLedger(unmanaged, initial), clearProbe);
  const replay = publishLedger(first.body, clearProbe);
  expect(replay).toEqual({ body: first.body, revision: 2, changed: 0 });
});

test("a stale rollback fails even if it supplies a valid earlier session row", () => {
  const first = publishLedger(initializeLedger(unmanaged, initial), clearProbe);
  const rollback = { ...clearProbe, sessions: [initial.sessions[0]] };
  expect(() => publishLedger(first.body, rollback)).toThrow("Snapshot revision changed");
  expect(() => publishLedger(first.body, { ...rollback, expectedRevision: 2 }))
    .toThrow("Session 1127 has an older observation");
});

test("workstream outcomes survive session updates and appear in both views", () => {
  const before = initializeLedger(unmanaged, initial);
  const decision = {
    id: "retry-policy", kind: "decision", sessionId: "1171", title: "Keep the current retry policy",
    detail: "Existing clients need the same error responses.", recordedAt: clearProbe.publishedAt,
  };
  const built = {
    id: "startup-probe", kind: "built", title: "Startup probe fixed",
    detail: "Slow starts are covered.", recordedAt: clearProbe.publishedAt,
    source: "https://github.com/example/repo/pull/1120",
  };
  const update = { ...clearProbe, outcomes: [built, decision] };
  const second = publishLedger(before, update);
  const third = publishLedger(second.body, {
    schemaVersion: 1,
    workstreamId: clearProbe.workstreamId,
    publishedAt: clearProbe.publishedAt,
    expectedRevision: 2,
    sessions: [{ ...clearProbe.sessions[0], next: "Recheck the API fixes." }],
  });
  const snapshot = readSnapshot(third.body);

  expect(snapshot.outcomes).toEqual(expect.arrayContaining([built, decision]));
  expect(third.body).toContain("Startup probe fixed");
  expect(third.body).toContain("[Source](<https://github.com/example/repo/pull/1120>)");
  expect(third.body).toContain("Existing clients need the same error responses.");
  expect(renderDashboard(template, third.body)).toContain(JSON.stringify(snapshot.outcomes));
  expect(publishLedger(second.body, update)).toEqual({ body: second.body, revision: 2, changed: 0 });
  expect(() => publishLedger(second.body, {
    ...update, expectedRevision: 2,
    outcomes: [{ ...decision, recordedAt: "2026-11-28T22:00:00.000Z" }],
  })).toThrow("older record");
  expect(() => publishLedger(before, {
    ...update, outcomes: [{ ...built, source: "javascript:alert(1)" }],
  })).toThrow("must be an HTTPS URL");
});

test("an explicit empty outcome feed differs from a legacy snapshot with no outcome feed", () => {
  const { outcomes, progress, asks, ...legacy } = initial;
  const before = initializeLedger(unmanaged, legacy);
  expect(readSnapshot(before).outcomes).toBeUndefined();
  const after = publishLedger(before, { ...clearProbe, sessions: [], outcomes: [] });
  expect(after.revision).toBe(2);
  expect(readSnapshot(after.body).outcomes).toEqual([]);
});

test("decision history preserves older unlinked records and publication requires a session", () => {
  const [decision] = initial.outcomes;
  const sessionDecision = { ...decision, sessionId: "1127" };
  const sharedDecision = { ...decision, id: "shared-decision", title: "Use one review queue", sessionId: null };
  const { sessionId, ...unlinked } = { ...decision, id: "legacy-decision" };
  const ledger = initializeLedger(unmanaged, { ...initial, outcomes: [sessionDecision, sharedDecision, unlinked] });
  expect(readSnapshot(ledger).outcomes).toEqual([sessionDecision, sharedDecision, unlinked]);
  expect(ledger).toContain("Keep API compatibility in scope** (Complete the audit trail).");
  expect(ledger).toContain("Use one review queue** (Workstream).");
  expect(ledger).toContain("Keep API compatibility in scope** (Session unlinked).");
  expect(readSnapshot(publishLedger(ledger, clearProbe).body).outcomes).toEqual(
    expect.arrayContaining([sharedDecision, unlinked]),
  );
  expect(() => publishLedger(ledger, {
    ...clearProbe,
    outcomes: [{ ...sharedDecision, id: "new-shared-decision" }],
  })).toThrow("needs an owning session");

  const update = { ...clearProbe, outcomes: [{ ...sessionDecision, sessionId: "missing" }] };
  expect(() => publishLedger(ledger, update)).toThrow("references an unknown session");
  expect(() => publishLedger(ledger, {
    ...clearProbe,
    outcomes: [{ ...clearProbe.outcomes[0], sessionId: "1127" }],
  })).toThrow("Only decisions can link to a session");
});

test("pending questions keep their session and a revision can clear them explicitly", () => {
  const ask = {
    id: "review-scope", sessionId: "1127", title: "Which review should run?",
    reason: "The session needs a scope before starting the review.",
    target: "Audit trail review", channel: "Workstream thread",
    options: [{ label: "Focused review", detail: "Review the error handling.", reply: "1127 focused" }],
  };
  const withAsk = initializeLedger(unmanaged, { ...initial, asks: [ask] });
  expect(readSnapshot(withAsk).asks).toEqual([ask]);
  const second = publishLedger(withAsk, clearProbe);
  expect(readSnapshot(second.body).asks).toEqual([ask]);
  const clear = { ...clearProbe, expectedRevision: 2, sessions: [], asks: [] };
  const third = publishLedger(second.body, clear);
  expect(readSnapshot(third.body).asks).toEqual([]);
  expect(publishLedger(third.body, clear).body).toBe(third.body);
  expect(() => publishLedger(third.body, { ...clear, asks: [ask] })).toThrow("Snapshot revision changed");
  expect(() => publishLedger(second.body, { ...clear, asks: [{ ...ask, sessionId: "missing" }] }))
    .toThrow("references an unknown session");
});

test("a queue summary follows the current snapshot and an omitted replacement cannot leave stale prose", () => {
  const before = initializeLedger(unmanaged, { ...initial, progress: "Two fixes still block the audit trail." });
  expect(readSnapshot(before).progress).toBe("Two fixes still block the audit trail.");
  const summary = "The startup probe landed. The audit trail still waits for the API fixes.";
  const update = { ...clearProbe, progress: summary };
  const after = publishLedger(before, update);
  expect(readSnapshot(after.body).progress).toBe(summary);
  expect(after.body).toContain(summary);
  expect(publishLedger(after.body, update).body).toBe(after.body);

  const following = publishLedger(after.body, {
    schemaVersion: 1,
    workstreamId: clearProbe.workstreamId,
    expectedRevision: 2,
    publishedAt: clearProbe.publishedAt,
    sessions: [{ ...clearProbe.sessions[0], activity: "The API fixes are now ready for review." }],
  });
  expect(readSnapshot(following.body).progress).toBeUndefined();
  expect(following.body).not.toContain(summary);
});

test("invalid batches cannot publish a partial snapshot", () => {
  const before = initializeLedger(unmanaged, initial);
  const wrongLedger = { ...clearProbe, workstreamId: "other" };
  const invalidRow = { ...clearProbe.sessions[1], state: ["done"] };
  expect(() => publishLedger(before, wrongLedger)).toThrow("different workstream");
  expect(() => publishLedger(before, { ...clearProbe, sessions: [clearProbe.sessions[0], invalidRow] }))
    .toThrow("Unsupported session state");
  expect(() => publishLedger(before, { ...clearProbe, sessions: [clearProbe.sessions[0], clearProbe.sessions[0]] }))
    .toThrow("Duplicate session ID");
  expect(readSnapshot(before)).toEqual(initial);
});

test("unmanaged and damaged ledgers fail closed", () => {
  const before = initializeLedger(unmanaged, initial);
  expect(() => readSnapshot(unmanaged)).toThrow("no workstream snapshot");
  expect(() => initializeLedger(before, initial)).toThrow("already has");
  expect(() => readSnapshot(before + before)).toThrow("incomplete or ambiguous");
  expect(() => readSnapshot(before.replace('"schemaVersion":1', '"schemaVersion":2')))
    .toThrow("Unsupported workstream schema version");
});

test("GitHub references stay optional and a state must match its item type", () => {
  const { reference, ...oldSession } = initial.sessions[0];
  const ledger = initializeLedger(unmanaged, { ...initial, sessions: [oldSession], outcomes: [], asks: [] });
  expect(readSnapshot(ledger).sessions[0]).toEqual(oldSession);
  const invalidIssue = { ...oldSession, reference: { ...reference, state: "merged" } };
  expect(() => initializeLedger(unmanaged, { ...initial, sessions: [invalidIssue], outcomes: [] }))
    .toThrow("Invalid GitHub reference");
});

test("the dashboard receives the exact validated snapshot and text stays inert", () => {
  const title = "Audit | cleanup <!-- note --> </script><script>changed</script>";
  const session = { ...initial.sessions[0], name: title };
  const ledger = initializeLedger(unmanaged, { ...initial, sessions: [session], outcomes: [initial.outcomes[0]], asks: [] });
  const rendered = renderDashboard(template, ledger);
  const data = rendered.match(/<script type="application\/json" id="ledger-snapshot">(.*)<\/script>/)?.[1];

  expect(ledger).toContain("Audit \\| cleanup &lt;!-- note --&gt;");
  expect(ledger.match(/workstream:start -->/g)).toHaveLength(1);
  expect(ledger.match(/workstream:end -->/g)).toHaveLength(1);
  expect(data).not.toContain("</script>");
  expect(JSON.parse(data)).toEqual(readSnapshot(ledger));
  expect(JSON.parse(data).sessions[0].name).toBe(title);
  expect(() => renderDashboard("<p>Broken template</p>", ledger)).toThrow("no unique snapshot slot");
});
