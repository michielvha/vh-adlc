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

  expect(published.changed).toBe(2);
  expect(snapshot.revision).toBe(2);
  expect(snapshot.sessions.map(({ id }) => id)).toEqual(["1127", "1120", "1171"]);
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
  const ledger = initializeLedger(unmanaged, { ...initial, sessions: [oldSession] });
  expect(readSnapshot(ledger).sessions[0]).toEqual(oldSession);
  const invalidIssue = { ...oldSession, reference: { ...reference, state: "merged" } };
  expect(() => initializeLedger(unmanaged, { ...initial, sessions: [invalidIssue] }))
    .toThrow("Invalid GitHub reference");
});

test("the dashboard receives the exact validated snapshot and text stays inert", () => {
  const title = "Audit | cleanup <!-- note --> </script><script>changed</script>";
  const session = { ...initial.sessions[0], name: title };
  const ledger = initializeLedger(unmanaged, { ...initial, sessions: [session] });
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
