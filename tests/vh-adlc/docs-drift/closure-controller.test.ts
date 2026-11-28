/** Synthetic exact permissions and native API, with owned local Git only. No live effect. */
import "../prepare-binary";
import { afterAll, expect, test } from "bun:test";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkClosurePublication, publishClosure } from "../../../plugins/vh-adlc/scripts/docs-drift/closure-controller";
import { captureRepositoryState } from "../../../plugins/vh-adlc/scripts/docs-drift/snapshot";
import { sharedOriginalClosureFixture } from "./original-closure-fixture";
import { git, put } from "./repository-fixture";

const roots: string[] = [];
const sharedClosure = sharedOriginalClosureFixture(roots);
let preserveFailedRoots = false;
afterAll(() => {
  if (preserveFailedRoots) console.error("Preserved failed owned closure fixture roots", JSON.stringify(roots));
  else for (const root of roots) rmSync(root, { recursive: true, force: true });
});

test("normal closure authority check seals the reviewed exact batch without sending any writes", sharedClosure.test(async () => {
  const f = await sharedClosure.get(), before = captureRepositoryState(f.repo);
  const result = await checkClosurePublication(f.publication);
  expect(result.complete, JSON.stringify(result.diagnostics)).toBe(true);
  expect(result.authority).toBe("none");
  expect(result.plan!.manifest_sha256).toBe(f.target.manifest_sha256!);
  const state = JSON.parse(readFileSync(f.service.statePath, "utf8"));
  expect(state.prs[0].state).toBe("open"); expect(state.comments).toEqual({});
  const calls = readFileSync(f.service.calls, "utf8").trim().split("\n").map(line => JSON.parse(line) as { program: string; args: string[] });
  expect(calls.some(call => call.program === "git" && call.args.includes("push") || call.program === "gh" && (call.args.includes("PATCH")
    || call.args.includes("DELETE") || call.args.includes("PUT") || call.args.includes("POST") && !call.args.includes("graphql")
    || call.args.includes("graphql") && call.args.some(arg => /mutation\b/u.test(arg))))).toBe(false);
  expect(captureRepositoryState(f.repo)).toEqual(before);
}), 180000);

test("retained original closure controller publishes only its exact approved explanations and closes", sharedClosure.test(async () => {
  try {
    const f = await sharedClosure.get();
    put(f.repo, "docs/guide.md", "Preserve another documentation draft\n");
    const before = captureRepositoryState(f.repo);
    const controller: typeof import("../../../plugins/vh-adlc/scripts/docs-drift/closure-controller") = await import(join(f.adopted.retained.directory, "scripts/docs-drift/closure-controller.ts"));
    const result = await f.invoke(run => controller.publishClosure(f.publication, run));
    expect(result.state, JSON.stringify({ reason: result.reason, events: result.journal.events.map((event: { kind: string; effect_id: string }) => [event.kind, event.effect_id]) })).toBe("complete");
    const state = JSON.parse(readFileSync(f.service.statePath, "utf8"));
    expect(state.prs[0].state).toBe("closed"); expect(state.prs[1].state).toBe("closed");
    expect(state.comments["1"]).toHaveLength(1);
    expect(state.comments["1"][0].body).toBe(f.target.manifest!.effects.find(effect => effect.kind === "comment-create")!.payload.body);
    expect(git(f.origin, "for-each-ref", "--format=%(refname)", "refs/heads/docs-drift-lease")).toBe("");
    expect(git(f.origin, "for-each-ref", "--format=%(refname)", "refs/heads/docs-drift-receipts/closure-worker")).toBe("refs/heads/docs-drift-receipts/closure-worker");
    const receiptRef = "refs/heads/docs-drift-receipts/closure-worker";
    expect(git(f.origin, "rev-parse", receiptRef)).toBe(result.objects.receipt_object ?? result.objects.object);
    const calls = readFileSync(f.service.calls, "utf8").trim().split("\n").map(line => JSON.parse(line) as { program: string; args: string[] });
    expect(calls.some(call => call.program === "git" && call.args.includes("push")
      && (call.args.includes(":" + receiptRef) || call.args.includes("--delete") && call.args.includes(receiptRef))
      || call.program === "gh" && call.args.includes("DELETE") && call.args.some(arg => arg.includes("git/refs/heads/docs-drift-receipts/")))).toBe(false);
    expect(captureRepositoryState(f.repo)).toEqual(before);
  } catch (error) { preserveFailedRoots = true; throw error; }
}), 365000);

test("closure execution refuses incomplete permission and sends no native effects without its original run", sharedClosure.test(async () => {
  const { retainSyntheticArtifact } = await import("./original-publication-fixture");
  const { canonicalJSON } = await import("../../../plugins/vh-adlc/scripts/docs-drift/protocol");
  const f = await sharedClosure.get(), before = captureRepositoryState(f.repo);
  const packet = JSON.parse(readFileSync(join(f.artifacts, f.publication.authority.path), "utf8"));
  packet.effects = [];
  const missing = retainSyntheticArtifact(f.artifacts, "missing-closure-effect-permission.json", canonicalJSON(packet));
  const checked = await checkClosurePublication({ ...f.publication, authority: missing });
  expect(checked.complete).toBe(false); expect(checked.plan).toBeNull();
  expect(checked.diagnostics).toContain("Publication authority exact effects required");
  const pending = await publishClosure(f.publication);
  expect(pending.state).toBe("pending");
  expect(pending.journal.events.find(event => event.kind === "attempt-ended")?.payload).toMatchObject({ sent: false, reaped: true });
  const state = JSON.parse(readFileSync(f.service.statePath, "utf8"));
  expect(state.prs[0].state).toBe("open"); expect(state.comments).toEqual({});
  expect(git(f.origin, "for-each-ref", "--format=%(refname)", "refs/heads/docs-drift-lease")).toBe("");
  expect(captureRepositoryState(f.repo)).toEqual(before);
}), 180000);

test.each(["authority", "origin"])("changed closure %s bytes persistently invalidate the batch before another effect", sharedClosure.test(async (kind: string) => {
  try {
    const { spyOn } = await import("bun:test"), { writeFileSync } = await import("node:fs");
    const f = await sharedClosure.get(), before = captureRepositoryState(f.repo);
    const controller: typeof import("../../../plugins/vh-adlc/scripts/docs-drift/closure-controller") = await import(join(f.adopted.retained.directory, "scripts/docs-drift/closure-controller.ts"));
    const journal = await import(join(f.adopted.retained.directory, "scripts/docs-drift/journal.ts")), original = journal.appendOutcome;
    const authority = JSON.parse(readFileSync(join(f.artifacts, f.publication.authority.path), "utf8"));
    const path = join(f.artifacts, kind === "authority" ? f.publication.authority.path : authority.origin.artifact.path), bytes = readFileSync(path);
    let changed = false;
    const fault = spyOn(journal, "appendOutcome").mockImplementation((current: unknown, id: string, outcome: unknown) => {
      const appended = original(current, id, outcome);
      if (id === "lease" && !changed) { changed = true; writeFileSync(path, Buffer.concat([bytes, Buffer.from("\n")])); }
      return appended;
    });
    let pending;
    try { pending = await f.invoke(run => controller.publishClosure(f.publication, run)); }
    finally { fault.mockRestore(); }
    expect(changed).toBe(true); expect(pending.state).toBe("pending");
    expect(pending.journal.events.some((event: { kind: string }) => event.kind === "invalidation")).toBe(true);
    const state = JSON.parse(readFileSync(f.service.statePath, "utf8"));
    expect(state.comments).toEqual({}); expect(state.prs[0].state).toBe("open");
    writeFileSync(path, bytes);
    const callsBefore = readFileSync(f.service.calls, "utf8"), resumed = await f.invoke(run => controller.resumeClosure({ ...f.publication, journal_directory: pending.journal.directory }, run));
    expect(resumed.state).toBe("pending"); expect(resumed.reason).toBe("reconciliation-only-no-replay");
    const later = readFileSync(f.service.calls, "utf8").slice(callsBefore.length).trim().split("\n").filter(Boolean)
      .map(line => JSON.parse(line) as { program: string; args: string[] });
    expect(later.some(call => call.program === "git" && call.args.includes("push") || call.program === "gh"
      && call.args.some(arg => arg.startsWith("repos/")) && call.args.some(arg => ["POST", "PATCH", "PUT", "DELETE"].includes(arg)))).toBe(false);
    expect(JSON.parse(readFileSync(f.service.statePath, "utf8")).comments).toEqual({});
    expect(captureRepositoryState(f.repo)).toEqual(before);
  } catch (error) { preserveFailedRoots = true; throw error; }
}), 600000);
