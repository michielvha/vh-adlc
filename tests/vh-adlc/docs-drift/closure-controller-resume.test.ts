/** Resuming an interrupted closure: synthetic exact permissions and native API, owned local Git only. No live effect. */
import "../prepare-binary";
import { afterAll, expect, test } from "bun:test";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { publishClosure } from "../../../plugins/vh-adlc/scripts/docs-drift/closure-controller";
import { captureRepositoryState } from "../../../plugins/vh-adlc/scripts/docs-drift/snapshot";
import { originalClosureFixture, sharedOriginalClosureFixture } from "./original-closure-fixture";
import { git } from "./repository-fixture";

const roots: string[] = [];
const sharedClosure = sharedOriginalClosureFixture(roots);
let preserveFailedRoots = false;
afterAll(() => {
  if (preserveFailedRoots) console.error("Preserved failed owned closure fixture roots", JSON.stringify(roots));
  else for (const root of roots) rmSync(root, { recursive: true, force: true });
});

test.each(["local", "hosted"])("retained closure resumes an applied close after its local outcome write fails without repeating its explanation: %s", sharedClosure.test(async (entry: string) => {
  try {
    const { spyOn } = await import("bun:test");
    const identities = Object.fromEntries(["hosted", "copilot", "claude", "interactive"].map(name => [name, { actor: "fixture-bot", actor_id: 20 }]));
    const f = entry === "hosted" ? await originalClosureFixture(roots, { entry: "hosted", identities }) : await sharedClosure.get();
    const before = captureRepositoryState(f.repo);
    if (entry === "hosted") {
      const state = JSON.parse(readFileSync(f.service.statePath, "utf8"));
      const repository = { id: 10, full_name: "fixture/docs", default_branch: "main" };
      state.workflow_runs = [{ id: 501, run_attempt: 2, workflow_id: f.snapshot.settings.reports.workflow_id,
        path: f.snapshot.settings.reports.workflow_path, event: "schedule", status: "in_progress", conclusion: null,
        head_sha: f.source, head_branch: "main", repository, head_repository: repository,
        created_at: "2000-01-01T00:00:00Z", updated_at: "2000-01-01T00:00:00Z" }];
      writeFileSync(f.service.statePath, JSON.stringify(state));
    }
    const publication = { ...f.publication, ...(entry === "hosted" ? { hosted_executor: { run_id: 501, run_attempt: 2 } } : {}) };
    const controller: typeof import("../../../plugins/vh-adlc/scripts/docs-drift/closure-controller") = await import(join(f.adopted.retained.directory, "scripts/docs-drift/closure-controller.ts"));
    const journal = await import(join(f.adopted.retained.directory, "scripts/docs-drift/journal.ts"));
    const original = journal.appendOutcome;
    let injected = false;
    const fault = spyOn(journal, "appendOutcome").mockImplementation((current: unknown, id: string, outcome: unknown) => {
      if (id === "close-1" && !injected) { injected = true; throw Error("Synthetic crash after native closure before local outcome"); }
      return original(current, id, outcome);
    });
    let pending;
    try { pending = await f.invoke(run => controller.publishClosure(publication, run)); }
    finally { fault.mockRestore(); }
    expect(injected).toBe(true); expect(pending.state).toBe("pending");
    const receiptRef = f.snapshot.settings.publication.receipt_ref_prefix + pending.journal.plan.manifest.operation_id;
    const receiptObject = git(f.origin, "rev-parse", receiptRef);
    const delivered = JSON.parse(readFileSync(f.service.statePath, "utf8"));
    expect(delivered.prs[0].state).toBe("closed"); expect(delivered.comments["1"]).toHaveLength(1);
    const resumed = await f.invoke(run => controller.resumeClosure({ ...publication, journal_directory: pending.journal.directory }, run));
    expect(resumed.state, JSON.stringify({ reason: resumed.reason })).toBe("complete");
    const repeated = await f.invoke(run => controller.resumeClosure({ ...publication, journal_directory: pending.journal.directory }, run));
    expect(repeated.state).toBe("complete");
    expect(JSON.parse(readFileSync(f.service.statePath, "utf8")).comments["1"]).toHaveLength(1);
    const calls = readFileSync(f.service.calls, "utf8").trim().split("\n").map(line => JSON.parse(line) as { program: string; args: string[] });
    expect(calls.filter(call => call.program === "gh" && call.args.includes("PATCH") && call.args.includes("repos/fixture/docs/pulls/1"))).toHaveLength(1);
    expect(git(f.origin, "for-each-ref", "--format=%(refname)", "refs/heads/docs-drift-lease")).toBe("");
    expect(git(f.origin, "rev-parse", receiptRef)).toBe(receiptObject);
    expect(captureRepositoryState(f.repo)).toEqual(before);
  } catch (error) { preserveFailedRoots = true; throw error; }
}), 600000);

test("edited delivered explanations invalidate original closure recovery even after their text is restored", sharedClosure.test(async () => {
  try {
    const { spyOn } = await import("bun:test");
    const { writeFileSync } = await import("node:fs");
    const f = await sharedClosure.get(), before = captureRepositoryState(f.repo);
    const controller: typeof import("../../../plugins/vh-adlc/scripts/docs-drift/closure-controller") = await import(join(f.adopted.retained.directory, "scripts/docs-drift/closure-controller.ts"));
    const journal = await import(join(f.adopted.retained.directory, "scripts/docs-drift/journal.ts"));
    const append = journal.appendOutcome;
    let injected = false;
    const fault = spyOn(journal, "appendOutcome").mockImplementation((current: unknown, id: string, outcome: unknown) => {
      if (id === "close-1" && !injected) { injected = true; throw Error("Synthetic lost closure outcome"); }
      return append(current, id, outcome);
    });
    let pending;
    try { pending = await f.invoke(run => controller.publishClosure(f.publication, run)); }
    finally { fault.mockRestore(); }
    expect(injected).toBe(true); expect(pending.state).toBe("pending");
    const state = JSON.parse(readFileSync(f.service.statePath, "utf8")), body = state.comments["1"][0].body;
    state.comments["1"][0].body += "Later owner explanation edit\n";
    writeFileSync(f.service.statePath, JSON.stringify(state));
    await expect(f.invoke(run => controller.resumeClosure({ ...f.publication, journal_directory: pending.journal.directory }, run)))
      .rejects.toThrow("Current own closure effect changed");
    const invalidated = journal.readJournal(pending.journal.directory, f.repo);
    expect(invalidated.events.some((event: { kind: string }) => event.kind === "invalidation")).toBe(true);
    state.comments["1"][0].body = body;
    writeFileSync(f.service.statePath, JSON.stringify(state));
    const resumed = await f.invoke(run => controller.resumeClosure({ ...f.publication, journal_directory: pending.journal.directory }, run));
    expect(resumed.state).toBe("pending"); expect(resumed.reason).toBe("reconciliation-only-no-replay");
    const writes = readFileSync(f.service.calls, "utf8").trim().split("\n").map(line => JSON.parse(line) as { program: string; args: string[] })
      .filter(call => call.program === "gh" && call.args.includes("PATCH") && call.args.includes("repos/fixture/docs/pulls/1"));
    expect(writes).toHaveLength(1);
    expect(JSON.parse(readFileSync(f.service.statePath, "utf8")).comments["1"]).toHaveLength(1);
    expect(git(f.origin, "for-each-ref", "--format=%(refname)", "refs/heads/docs-drift-lease")).toBe("refs/heads/docs-drift-lease");
    expect(captureRepositoryState(f.repo)).toEqual(before);
  } catch (error) { preserveFailedRoots = true; throw error; }
}), 600000);


test("a mistaken closure resume selection leaves its pending journal unchanged and correct resume can finish", sharedClosure.test(async () => {
  try {
    const { spyOn } = await import("bun:test"), { canonicalDigest } = await import("../../../plugins/vh-adlc/scripts/docs-drift/protocol");
    const f = await sharedClosure.get(), before = captureRepositoryState(f.repo);
    const controller: typeof import("../../../plugins/vh-adlc/scripts/docs-drift/closure-controller") = await import(join(f.adopted.retained.directory, "scripts/docs-drift/closure-controller.ts"));
    const journal = await import(join(f.adopted.retained.directory, "scripts/docs-drift/journal.ts")), original = journal.appendOutcome;
    let interrupted = false;
    const fault = spyOn(journal, "appendOutcome").mockImplementation((current: unknown, id: string, outcome: unknown) => {
      if (id === "close-1" && !interrupted) { interrupted = true; throw Error("Synthetic lost local close outcome"); }
      return original(current, id, outcome);
    });
    let pending;
    try { pending = await f.invoke(run => controller.publishClosure(f.publication, run)); }
    finally { fault.mockRestore(); }
    expect(interrupted).toBe(true); expect(pending.state).toBe("pending");
    const options = { ...f.publication, journal_directory: pending.journal.directory };
    const journalBefore = canonicalDigest(journal.readJournal(options.journal_directory, f.repo));
    await expect(f.invoke(run => controller.resumeClosure({ ...options, selection: { ...f.options.selection, consolidation: 999 } }, run)))
      .rejects.toThrow("Original closure controller inputs changed");
    expect(canonicalDigest(journal.readJournal(options.journal_directory, f.repo))).toBe(journalBefore);
    const resumed = await f.invoke(run => controller.resumeClosure(options, run));
    expect(resumed.state, JSON.stringify(resumed.reason)).toBe("complete");
    expect(JSON.parse(readFileSync(f.service.statePath, "utf8")).comments["1"]).toHaveLength(1);
    expect(captureRepositoryState(f.repo)).toEqual(before);
  } catch (error) { preserveFailedRoots = true; throw error; }
}), 600000);
