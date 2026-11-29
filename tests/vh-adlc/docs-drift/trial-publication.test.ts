import "../prepare-binary";
import { afterAll, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readJournal, sealPlan, type PolicyBinding } from "../../../plugins/vh-adlc/scripts/docs-drift/journal";
import { readAppliedDelivery } from "../../../plugins/vh-adlc/scripts/docs-drift/delivery-proof";
import { PublicationExecutionError } from "../../../plugins/vh-adlc/scripts/docs-drift/attempts";
import { createTrialTransport } from "../../../plugins/vh-adlc/scripts/docs-drift/trial-transport";
import { validateReviewedManifest } from "../../../plugins/vh-adlc/scripts/docs-drift/manifests";
import { readTrialPublication } from "../../../plugins/vh-adlc/scripts/docs-drift/trial-publication";
import { loadTrialContext } from "../../../plugins/vh-adlc/scripts/docs-drift/trial-context";
import { persistTrialTracker, readTrialTracker } from "../../../plugins/vh-adlc/scripts/docs-drift/trial-tracker";
import { publish } from "../../../plugins/vh-adlc/scripts/docs-drift/publish";
import { canonicalJSON, sha256 } from "../../../plugins/vh-adlc/scripts/docs-drift/protocol";
import { persistentTrialPublication, syntheticTrialFixture } from "./trial-fixture";
import { git } from "./repository-fixture";
import { fixture as manifestFixture } from "./manifest-fixture";
import { sharedFixture } from "./shared-fixture";

const roots: string[] = [];
let preserveFailedTrialRoots = false;
afterAll(() => {
  if (preserveFailedTrialRoots) console.error("Preserved failed owned trial roots", JSON.stringify(roots));
  else for (const root of roots) rmSync(root, { recursive: true, force: true });
});

/** Keep test-control process diagnostics outside the immutable fixture and its artifact accounting. */
async function captureTrialCommand(argv: string[], timeout: number, owned = roots) {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), "vh-trial-command-"))); owned.push(directory);
  const { executeOwnedProcess } = await import("../../../plugins/vh-adlc/scripts/docs-drift/owned-process");
  const cwd = process.cwd();
  writeFileSync(join(directory, "invocation.json"), canonicalJSON({ kind: "test-control", argv, cwd, timeout_ms: timeout }), { flag: "wx", mode: 0o600 });
  try {
    const result = await executeOwnedProcess({ argv, cwd,
      env: Object.fromEntries(Object.entries(process.env).filter((pair): pair is [string, string] => typeof pair[1] === "string")),
      capture: "memory", watched_outputs: [], timeout_ms: timeout, stdout: join(directory, "stdout"), stderr: join(directory, "stderr"),
      started: pid => writeFileSync(join(directory, "started.json"), canonicalJSON({ kind: "test-control", pid }), { flag: "wx", mode: 0o600 }) });
    const { captured, ...metadata } = result, stdout = Buffer.from(captured?.stdout ?? []), stderr = Buffer.from(captured?.stderr ?? []);
    writeFileSync(join(directory, "stdout"), stdout, { flag: "wx", mode: 0o600 });
    writeFileSync(join(directory, "stderr"), stderr, { flag: "wx", mode: 0o600 });
    writeFileSync(join(directory, "process.json"), canonicalJSON(metadata), { flag: "wx", mode: 0o600 });
    const diagnostic = JSON.stringify({ directory, ...metadata, stderr: stderr.toString().slice(0, 512) });
    expect(result.reaped, diagnostic).toBe(true); expect(result.timed_out, diagnostic).toBe(false);
    expect(result.output_limit, diagnostic).toBe(false); expect(result.cancelled, diagnostic).toBe(null);
    expect(stdout.length, diagnostic).toBeGreaterThan(0);
    return { stdout, stderr, exitCode: result.exit_code, process: metadata };
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}

test("a report flag cannot authorize synthetic publication", () => {
  const f = syntheticTrialFixture(roots);
  const context = loadTrialContext({ root: f.root, context_commit: f.contextCommit, runtime_directory: f.runtime });
  const request = join(context.artifacts, "request.json");
  writeFileSync(request, canonicalJSON({ approved: true, transport: "native", repository: "real/consumer" }), { mode: 0o600 });
  expect(() => readTrialPublication(context, request)).toThrow("synthetic publication fields");
  expect(git(f.origin, "for-each-ref", "--format=%(refname)")).toBe("refs/heads/main");
});

async function publicationRequest(kind: "advisory" | "resolve" = "advisory", max_entry_bytes?: number, temporary_parent?: string, mapped_entry?: "copilot" | "claude", planVersion: 1 | 2 = 1, owned = roots) {
  const fixture = persistentTrialPublication(owned, { bound_roles: true, max_entry_bytes, temporary_parent, mapped_entry }), { context } = fixture;
  const { review, policy: originalPolicy } = await fixture.options.gate();
  const { plugin_version, source_commit, component_sha256 } = context.component;
  const binding: PolicyBinding = planVersion === 2
    ? { schema_version: 2, policy_sha256: context.context_sha256, component: { plugin_version, source_commit, component_sha256 } }
    : { adoption_sha256: context.context_sha256 };
  const policy = { ...binding, context: originalPolicy.context, transport: originalPolicy.transport, publication_kind: kind,
    pr_draft: originalPolicy.pr_draft, worker: originalPolicy.worker, reviewer: originalPolicy.reviewer,
    ...(originalPolicy.publisher_entry ? { publisher_entry: originalPolicy.publisher_entry } : {}) };
  const options = { ...fixture.options,
    plan: sealPlan({ reviewed: validateReviewedManifest(review), grants: review.grants, ...policy, corrections: [], attention: [] }),
    gate: async () => ({ review, policy }) };
  function retain(name: string, bytes: Uint8Array) {
    writeFileSync(join(context.artifacts, name), bytes, { mode: 0o600 });
    return { path: name, sha256: sha256(bytes) };
  }
  function role(name: "worker" | "reviewer") {
    const selected = review[name], { captured: _captured, ...process } = selected.process;
    return { native: retain(name + ".jsonl", selected.native), returned: retain(name + ".txt", selected.returned), process };
  }
  const request = { schema_version: 1, kind: "docs-drift-synthetic-publication", context_sha256: context.context_sha256,
    entry: mapped_entry ?? "copilot", publication_kind: kind, plan: retain("plan.json", canonicalJSON(options.plan)), worker: role("worker"), reviewer: role("reviewer") };
  const path = join(context.artifacts, "request.json");
  writeFileSync(path, canonicalJSON(request), { mode: 0o600 });
  return { ...fixture, options, request, path };
}

test.each([1, 2] as const)("a version-%s synthetic request preserves its original context without a production checklist", async planVersion => {
  const { f, context, path } = await publicationRequest("advisory", undefined, undefined, undefined, planVersion);
  const options = readTrialPublication(context, path);
  expect(options.plan.schema_version).toBe(planVersion);
  if (options.plan.schema_version === 1) expect(options.plan.adoption_sha256).toBe(context.context_sha256);
  else {
    expect(options.plan.policy_sha256).toBe(context.context_sha256);
    expect(options.plan.component.component_sha256).toBe(context.component.component_sha256);
  }
  expect(options.transport.kind).toBe("collector");
  const result = await publish(options);
  expect(result.state).toBe("complete");
  expect(git(f.origin, "rev-parse", "refs/heads/docs-drift/persistent")).toBe(f.sourceCommit);
  expect(git(f.source, "status", "--porcelain")).toBe("");
}, 60000);

test.each(["fixture-digest", "component", "context", "transport"] as const)("current collector policy refuses changed %s before effects", async field => {
  const { f, context, options, request, path } = await publicationRequest("advisory", undefined, undefined, undefined, 2);
  const plan = structuredClone(options.plan);
  if (plan.schema_version !== 2) throw Error("Current collector plan required");
  if (field === "fixture-digest") plan.policy_sha256 = "f".repeat(64);
  if (field === "component") plan.component.component_sha256 = "f".repeat(64);
  if (field === "context") plan.context = "production";
  if (field === "transport") plan.transport = "native";
  const bytes = canonicalJSON(plan);
  writeFileSync(join(context.artifacts, request.plan.path), bytes);
  request.plan.sha256 = sha256(bytes);
  writeFileSync(path, canonicalJSON(request));
  const refs = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)"), tracker = readTrialTracker(context).commit;
  expect(() => readTrialPublication(context, path)).toThrow();
  expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
  expect(readTrialTracker(context).commit).toBe(tracker);
}, 60000);

test("the common publisher consumes original process artifact references", async () => {
  const { context, request, path } = await publicationRequest();
  const workerBytes = canonicalJSON(request.worker.process), reviewerBytes = canonicalJSON(request.reviewer.process);
  writeFileSync(join(context.artifacts, "worker-process.json"), workerBytes, { mode: 0o600 });
  writeFileSync(join(context.artifacts, "reviewer-process.json"), reviewerBytes, { mode: 0o600 });
  const packet = { ...request, worker: { ...request.worker, process: { path: "worker-process.json", sha256: sha256(workerBytes) } },
    reviewer: { ...request.reviewer, process: { path: "reviewer-process.json", sha256: sha256(reviewerBytes) } } };
  writeFileSync(path, canonicalJSON(packet));
  const publication = readTrialPublication(context, path);
  expect((await publish(publication)).state).toBe("complete");
  writeFileSync(join(context.artifacts, "reviewer-process.json"), canonicalJSON({ ...request.reviewer.process, reaped: false }));
  expect(() => readTrialPublication(context, path)).toThrow("artifact changed");
}, 60000);

test.each(["missing-native", "changed-native", "unreaped", "wrong-context", "escaped-plan", "report-approval"] as const)("synthetic publication refuses %s before effects", async scenario => {
  const { f, context, request, path } = await publicationRequest();
  expect(() => readTrialPublication(context, path)).not.toThrow();
  if (scenario === "missing-native") rmSync(join(context.artifacts, request.worker.native.path));
  if (scenario === "changed-native") writeFileSync(join(context.artifacts, request.worker.native.path), "{}\n");
  if (scenario === "unreaped") request.reviewer.process.reaped = false;
  if (scenario === "wrong-context") request.context_sha256 = "f".repeat(64);
  if (scenario === "escaped-plan") request.plan.path = "../source/README.md";
  if (scenario === "report-approval") Object.assign(request, { approved: true });
  writeFileSync(path, canonicalJSON(request));
  const reason = { "missing-native": "worker.jsonl", "changed-native": "synthetic publication original artifact changed",
    unreaped: "synthetic publication native process incomplete", "wrong-context": "synthetic publication context or entry changed",
    "escaped-plan": "invalid docs-drift protocol path", "report-approval": "synthetic publication fields" }[scenario];
  expect(() => readTrialPublication(context, path)).toThrow(reason);
  expect(git(f.origin, "for-each-ref", "--format=%(refname)")).toBe("refs/heads/main");
  expect(git(f.source, "status", "--porcelain")).toBe("");
}, 60000);

test("the installed synthetic entry publishes and resumes through the common publisher", async () => {
  try {
  const { f, context, path } = await publicationRequest();
  const entry = join(f.runtime, "scripts/docs-drift/trial-entry.ts");
  const args = ["--synthetic-trial", f.root, "--context-commit", f.contextCommit, "--request", path];
  const published = await captureTrialCommand([process.execPath, entry, "publish", ...args], 45000);
  const report = JSON.parse(published.stdout.toString());
  expect(published.exitCode).toBe(0);
  expect(report.outcome).toBe("complete");
  expect(report.data.state).toBe("complete");
  expect(report.context_sha256).toBe(context.context_sha256);
  expect(report.data.request_sha256).toBe(sha256(readFileSync(path)));
  const tracker = readTrialTracker(context);
  const resumed = await captureTrialCommand([process.execPath, entry, "resume-effects", ...args, "--journal", report.data.journal_directory], 45000);
  expect(resumed.exitCode).toBe(0);
  expect(JSON.parse(resumed.stdout.toString()).data.state).toBe("complete");
  expect(readTrialTracker(context).commit).toBe(tracker.commit);
  expect(git(f.source, "status", "--porcelain")).toBe("");
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}, 90000);

test("a changed original role artifact stops the next write and retains recovery refs", async () => {
  const { f, context, request, path } = await publicationRequest();
  const options = readTrialPublication(context, path), execute = options.transport.execute;
  const attempts: string[] = [];
  options.transport.execute = async (...args) => {
    attempts.push(args[1].id);
    const result = await execute(...args);
    writeFileSync(join(context.artifacts, request.worker.native.path), "{}\n");
    return result;
  };
  const result = await publish(options);
  expect(result.state).toBe("pending");
  expect(result.reason).toBe("current-proof-or-effect-unavailable");
  expect(attempts).toEqual(["lease"]);
  expect(readTrialTracker(context).resources.size).toBe(0);
  if (!result.objects.lease_object || !result.objects.receipt_object) throw Error("missing owned recovery objects");
  expect(git(f.origin, "rev-parse", context.settings.publication.lease_ref)).toBe(result.objects.lease_object);
  expect(git(f.origin, "rev-parse", context.settings.publication.receipt_ref_prefix + options.plan.manifest.operation_id)).toBe(result.objects.receipt_object);
  expect(git(f.source, "status", "--porcelain")).toBe("");
}, 60000);

test("the installed synthetic entry resumes an interrupted applied creation without a duplicate", async () => {
  try {
  const { f, context, path } = await publicationRequest();
  const entry = join(f.runtime, "scripts/docs-drift/trial-entry.ts");
  const args = ["--synthetic-trial", f.root, "--context-commit", f.contextCommit, "--request", path];
  const interrupted = await captureTrialCommand([process.execPath, entry, "publish", ...args, "--interrupt-after", "pr"], 45000);
  const report = JSON.parse(interrupted.stdout.toString());
  expect(interrupted.exitCode).toBe(2);
  expect(report.outcome).toBe("incomplete");
  expect(report.data.state).toBe("pending");
  expect(report.data.interruption_effect_id).toBe("pr");
  const tracker = readTrialTracker(context);
  expect(tracker.resources.size).toBe(1);
  const resumed = await captureTrialCommand([process.execPath, entry, "resume-effects", ...args, "--journal", report.data.journal_directory], 45000);
  expect(resumed.exitCode).toBe(0);
  expect(JSON.parse(resumed.stdout.toString()).data.state).toBe("complete");
  expect(readTrialTracker(context).commit).toBe(tracker.commit);
  expect(git(f.source, "status", "--porcelain")).toBe("");
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}, 90000);

type Recoverable = { f: { root: string; source: string; origin: string; runtime: string }; context: { artifacts: string; store: { root: string } }; path: string };
const trialPaths = ({ f, context, path }: Recoverable) => [f.root, f.source, f.origin, f.runtime, context.artifacts, context.store.root, path];

/** An applied delivery whose outcome was lost, the owner's later edit, and the prepared acknowledgement scope. */
async function editedDelivery(planVersion: 1 | 2, owned = roots) {
  const { f, context, options, path } = await publicationRequest("resolve", undefined, undefined, undefined, planVersion, owned);
  const publication = readTrialPublication(context, path), execute = publication.transport.execute;
  expect(publication.plan.publication_kind).toBe("resolve");
  publication.transport.execute = async (...args) => {
    const captured = await execute(...args);
    if (args[1].id === "pr") throw new PublicationExecutionError(true, true, undefined, captured ?? undefined);
    return captured;
  };
  const interrupted = await publish(publication);
  if (!interrupted.objects.lease_object || !interrupted.objects.receipt_object) throw Error("missing owned recovery objects");
  const tracker = readTrialTracker(context), resource = tracker.resources.get("pulls/501");
  if (!resource) throw Error("missing applied synthetic PR");
  resource.body += "\nSynthetic owner edit"; persistTrialTracker(context, tracker);
  const selectionPath = join(context.artifacts, "ack-selection.json");
  writeFileSync(selectionPath, canonicalJSON({ schema_version: 1, kind: "docs-drift-synthetic-acknowledgement-selection",
    context_sha256: context.context_sha256, journal_directory: interrupted.journal.directory,
    acknowledge_effect_ids: ["pr"], retire_effect_ids: [] }), { mode: 0o600 });
  const entry = join(f.runtime, "scripts/docs-drift/trial-entry.ts");
  const args = ["--synthetic-trial", f.root, "--context-commit", f.contextCommit, "--selection", selectionPath];
  const refs = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)"), trackerCommit = readTrialTracker(context).commit;
  const prepared = await captureTrialCommand([process.execPath, entry, "prepare-acknowledgement", ...args], 45000, owned);
  const report = JSON.parse(prepared.stdout.toString());
  expect(prepared.exitCode).toBe(2);
  expect(report.data.state).toBe("pending");
  expect(report.data.scope.context).toBe("trial");
  expect(report.data.scope.acknowledgements[0].effect_id).toBe("pr");
  expect(report.data.scope_sha256).toBe(sha256(canonicalJSON(report.data.scope)));
  expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
  expect(readTrialTracker(context).commit).toBe(trackerCommit);
  return { f, context, options, path, interrupted: { journal: interrupted.journal,
    objects: { lease_object: interrupted.objects.lease_object, receipt_object: interrupted.objects.receipt_object } }, report, entry, args };
}
const sharedEditedDelivery = sharedFixture(roots, owned => editedDelivery(1, owned), trialPaths);

test.each(["approved", "approved-v2", "standing-procedure", "changed-scope", "missing-proof", "foreign-lease"] as const)("installed recovery presents an exact scope and preserves an edited delivery (%s)", sharedEditedDelivery.test(async (scenario: string) => {
  try {
  const approval = scenario === "approved-v2" ? "approved" : scenario;
  const { f, context, options, path, interrupted, report, entry, args } = scenario === "approved-v2" ? await editedDelivery(2) : await sharedEditedDelivery.get();
  const resource = readTrialTracker(context).resources.get("pulls/501");
  if (!resource) throw Error("missing applied synthetic PR");
  if (approval === "changed-scope") {
    const current = readTrialTracker(context);
    const changed = current.resources.get("pulls/501");
    if (!changed) throw Error("missing applied synthetic PR");
    changed.body += "\nLater owner edit"; resource.body = changed.body;
    persistTrialTracker(context, current);
  }
  let missingProof: string | null = null;
  if (approval === "missing-proof") {
    const captured = readAppliedDelivery({ source_repo: context.source, journal_directory: interrupted.journal.directory,
      effect_id: "pr", settings: context.settings, transport: "collector" });
    missingProof = captured.successes[0].path;
    rmSync(missingProof);
  }
  if (approval === "foreign-lease") git(f.origin, "update-ref", context.settings.publication.lease_ref, f.sourceCommit);
  const preserved = readTrialTracker(context).commit;
  const ownerRequest = join(context.artifacts, "owner-current-request.json");
  writeFileSync(ownerRequest, canonicalJSON({ schema_version: 1, kind: "docs-drift-synthetic-owner-request",
    context_sha256: context.context_sha256, source: approval === "standing-procedure" ? "adopted-procedure" : "owner-current-request", scope_sha256: report.data.scope_sha256 }), { mode: 0o600 });
  const acknowledged = await captureTrialCommand([process.execPath, entry, "acknowledge-delivery", ...args, "--owner-request", ownerRequest], 45000);
  const result = JSON.parse(acknowledged.stdout.toString());
  expect(acknowledged.exitCode).toBe(2);
  expect(result.outcome).toBe("incomplete");
  expect(result.data.state).toBe(approval === "approved" ? "acknowledged" : "pending");
  if (approval === "approved") expect(result.data.reason).toBeNull();
  else if (approval === "standing-procedure" || approval === "changed-scope") {
    expect(result.data.reason).toBe("synthetic acknowledgement exact current owner request required");
    expect(result.data.scope?.kind).toBe("docs-drift-delivery-acknowledgement");
    if (approval === "standing-procedure") expect(result.data.scope_sha256).toBe(report.data.scope_sha256);
    else expect(result.data.scope_sha256).not.toBe(report.data.scope_sha256);
  } else {
    expect(result.data.reason).toContain(approval === "foreign-lease" ? "acknowledgement-owned-lease-changed" : missingProof);
    expect(result.data.scope).toBeNull();
  }
  const journal = readJournal(interrupted.journal.directory, context.source);
  expect(journal.plan.publication_kind).toBe("resolve");
  expect(journal.events.some(event => event.kind === "acknowledged-delivery")).toBe(approval === "approved");
  expect(journal.events.filter(event => event.effect_id === "release" && event.kind === "attempt").length).toBe(approval === "approved" ? 1 : 0);
  expect(readTrialTracker(context).commit).toBe(preserved);
  expect(readTrialTracker(context).resources.get("pulls/501")?.body).toBe(resource.body);
  const transport = createTrialTransport(context);
  expect(await transport.ref(context.settings.publication.lease_ref)).toEqual(approval === "approved" ? { state: "absent" }
    : { state: "present", object: approval === "foreign-lease" ? f.sourceCommit : interrupted.objects.lease_object });
  expect(await transport.ref(context.settings.publication.receipt_ref_prefix + options.plan.manifest.operation_id)).toEqual({ state: "present", object: interrupted.objects.receipt_object });
  expect(git(f.source, "status", "--porcelain")).toBe("");
  if (approval === "approved") {
    const resumed = await captureTrialCommand([process.execPath, entry, "resume-effects", "--synthetic-trial", f.root, "--context-commit", f.contextCommit,
      "--request", path, "--journal", interrupted.journal.directory], 45000);
    expect(resumed.exitCode).toBe(2);
    expect(JSON.parse(resumed.stdout.toString()).data.state).toBe("acknowledged");
    expect(readTrialTracker(context).commit).toBe(preserved);
  }
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}), 120000);

test("publication receipts bind the validated request and a same-plan request change stops the gate", async () => {
  const { context, request, path } = await publicationRequest();
  const original = sha256(readFileSync(path)), publication = readTrialPublication(context, path);
  expect(publication.request_sha256).toBe(original);
  request.entry = "claude";
  writeFileSync(path, canonicalJSON(request));
  expect(publication.request_sha256).toBe(original);
  await expect(publication.gate(null)).rejects.toThrow("synthetic publication request changed");
});

test("a request publication kind must match its sealed plan", async () => {
  const { f, context, request, path } = await publicationRequest();
  Object.assign(request, { publication_kind: "resolve" });
  writeFileSync(path, canonicalJSON(request));
  expect(() => readTrialPublication(context, path)).toThrow("current policy unavailable or changed");
  expect(git(f.origin, "for-each-ref", "--format=%(refname)")).toBe("refs/heads/main");
});

test("installed recovery entries refuse outside, nested and linked journals without changing fixture state", async () => {
  try {
  const { f, context, path } = await publicationRequest();
  const publication = await publish(readTrialPublication(context, path));
  expect(publication.state).toBe("complete");
  const refs = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)"), tracker = readTrialTracker(context).commit;
  const nested = join(context.artifacts, "nested"); mkdirSync(nested, { mode: 0o700 });
  for (const scenario of ["outside", "nested", "linked"] as const) {
    const journal = scenario === "outside" ? join(f.root, "evidence", "outside-journal")
      : scenario === "nested" ? join(nested, "journal") : join(context.artifacts, "linked-journal");
    if (scenario === "linked") symlinkSync(publication.journal.directory, journal);
    else cpSync(publication.journal.directory, journal, { recursive: true });
    const selection = join(context.artifacts, "confined-selection.json"), owner = join(context.artifacts, "confined-owner-request.json");
    writeFileSync(selection, canonicalJSON({ schema_version: 1, kind: "docs-drift-synthetic-acknowledgement-selection",
      context_sha256: context.context_sha256, journal_directory: journal, acknowledge_effect_ids: ["pr"], retire_effect_ids: [] }), { mode: 0o600 });
    writeFileSync(owner, canonicalJSON({ schema_version: 1, kind: "docs-drift-synthetic-owner-request",
      context_sha256: context.context_sha256, source: "owner-current-request", scope_sha256: "f".repeat(64) }), { mode: 0o600 });
    for (const command of ["resume-effects", "prepare-acknowledgement", "acknowledge-delivery", "prepare-reconciliation", "reconcile-publication"] as const) {
      const reconciliation = command === "prepare-reconciliation" || command === "reconcile-publication";
      writeFileSync(selection, canonicalJSON(reconciliation
        ? { schema_version: 1, kind: "docs-drift-synthetic-reconciliation-selection", context_sha256: context.context_sha256,
          journal_directory: journal, retire_effect_ids: ["pr"], retirement_lookups: {} }
        : { schema_version: 1, kind: "docs-drift-synthetic-acknowledgement-selection", context_sha256: context.context_sha256,
          journal_directory: journal, acknowledge_effect_ids: ["pr"], retire_effect_ids: [] }));
      const args = command === "resume-effects" ? ["--request", path, "--journal", journal]
        : ["--selection", selection, ...(["acknowledge-delivery", "reconcile-publication"].includes(command) ? ["--owner-request", owner] : [])];
      const result = await captureTrialCommand([process.execPath, join(f.runtime, "scripts/docs-drift/trial-entry.ts"), command,
        "--synthetic-trial", f.root, "--context-commit", f.contextCommit, ...args], 45000);
      const report = JSON.parse(result.stdout.toString());
      expect(result.exitCode).toBe(2);
      expect(report.outcome).toBe("refused");
      // The context rejects every linked fixture input before any entry reads a journal.
      const reason = scenario === "linked" ? "foreign or linked fixture input" : command === "resume-effects"
        ? "synthetic journal outside owned artifacts" : reconciliation ? "synthetic reconciliation context or journal changed" : "synthetic acknowledgement context or journal changed";
      expect(report.diagnostics[0].message).toContain(reason);
      expect(readTrialTracker(context).commit).toBe(tracker);
      expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
    }
    rmSync(journal, { recursive: true });
    expect(readTrialTracker(context).commit).toBe(tracker);
    expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
  }
  expect(git(f.source, "status", "--porcelain")).toBe("");
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}, 180000);

/** A known-absent PR creation left pending, and its prepared reconciliation scope. */
async function absentDelivery(planVersion: 1 | 2, owned = roots) {
  const { f, context, path } = await publicationRequest("advisory", undefined, undefined, undefined, planVersion, owned), publication = readTrialPublication(context, path), execute = publication.transport.execute;
  publication.transport.execute = async (...args) => {
    if (args[1].id === "pr") throw new PublicationExecutionError(false, true);
    return execute(...args);
  };
  const pending = await publish(publication);
  expect(pending.state).toBe("pending");
  const selection = join(context.artifacts, "reconciliation-selection.json");
  writeFileSync(selection, canonicalJSON({ schema_version: 1, kind: "docs-drift-synthetic-reconciliation-selection",
    context_sha256: context.context_sha256, journal_directory: pending.journal.directory, retire_effect_ids: ["pr"], retirement_lookups: {} }), { mode: 0o600 });
  const entry = join(f.runtime, "scripts/docs-drift/trial-entry.ts"), args = ["--synthetic-trial", f.root, "--context-commit", f.contextCommit, "--selection", selection];
  const journalBefore = readJournal(pending.journal.directory, context.source), trackerBefore = readTrialTracker(context).commit;
  const refsBefore = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)");
  const inspected = await captureTrialCommand([process.execPath, entry, "prepare-reconciliation", ...args], 45000, owned);
  const report = JSON.parse(inspected.stdout.toString());
  expect(inspected.exitCode).toBe(2);
  expect(report.data, JSON.stringify(report)).toBeDefined();
  expect(report.data.state).toBe("pending"); expect(report.data.reason).toBe("inspection-only");
  expect(report.data.scopes).toHaveLength(1);
  expect(report.data.scopes[0].retire_effect_ids).toEqual(["pr"]);
  expect(readJournal(pending.journal.directory, context.source)).toEqual(journalBefore);
  expect(readTrialTracker(context).commit).toBe(trackerBefore);
  expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refsBefore);
  return { f, context, path, pending: { journal: pending.journal }, report, entry, args, trackerBefore };
}
const sharedAbsentDelivery = sharedFixture(roots, owned => absentDelivery(1, owned), trialPaths);

test.each(["approved", "approved-v2", "missing", "wrong-purpose", "foreign-lease"])("installed trial reconciliation uses the common recovery authority and preserves non-success: %s", sharedAbsentDelivery.test(async (scenario: string) => {
  try {
  const approval = scenario === "approved-v2" ? "approved" : scenario;
  const { f, context, pending, report, entry, args, trackerBefore } = scenario === "approved-v2" ? await absentDelivery(2) : await sharedAbsentDelivery.get();
  const originBytes = Buffer.from("Synthetic actual current owner request approves only the presented known-absence retirement and owned lease settlement.\n");
  writeFileSync(join(context.artifacts, "reconciliation-owner.txt"), originBytes, { mode: 0o600 });
  const authority = join(context.artifacts, "reconciliation-owner.json");
  writeFileSync(authority, canonicalJSON({ schema_version: 1, kind: "docs-drift-recovery-authority", purpose: approval === "wrong-purpose" ? "acknowledgement" : "reconciliation",
    scope_sha256s: report.data.scope_sha256s, origin: { kind: "owner-current-request", artifact: { path: "reconciliation-owner.txt", sha256: sha256(originBytes) } } }), { mode: 0o600 });
  if (approval === "foreign-lease") git(f.origin, "update-ref", context.settings.publication.lease_ref, f.sourceCommit);
  const beforeApply = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)");
  const applied = await captureTrialCommand([process.execPath, entry, "reconcile-publication", ...args,
    ...(approval === "missing" ? [] : ["--owner-request", authority])], 45000);
  const result = JSON.parse(applied.stdout.toString());
  expect(applied.exitCode).toBe(2);
  if (approval === "missing") {
    expect(result.outcome).toBe("refused");
    expect(result.diagnostics[0].message).toContain("owner request required");
  } else {
    expect(result.data.state, JSON.stringify(result)).toBe(approval === "approved" ? "retired" : "pending");
    if (approval === "wrong-purpose") expect(result.data.reason).toBe("reconciliation-authority-or-evidence-unavailable");
    if (approval === "foreign-lease") expect(result.data.reason).toBe("foreign-publication-lease");
  }
  const journal = readJournal(pending.journal.directory, context.source);
  expect(journal.events.some(event => event.kind === "retired-absence" && event.effect_id === "pr")).toBe(approval === "approved");
  expect(journal.events.some(event => event.kind === "outcome" && event.effect_id === "pr")).toBe(false);
  expect(readTrialTracker(context).commit).toBe(trackerBefore);
  if (approval === "approved") {
    expect(git(f.origin, "for-each-ref", "--format=%(refname)", context.settings.publication.lease_ref)).toBe("");
    const repeated = await captureTrialCommand([process.execPath, entry, "reconcile-publication", ...args, "--owner-request", authority], 45000);
    expect(repeated.exitCode).toBe(2); expect(JSON.parse(repeated.stdout.toString()).data.state).toBe("retired");
  } else expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(beforeApply);
  if (approval === "wrong-purpose") {
    const corrected = JSON.parse(readFileSync(authority, "utf8")); corrected.purpose = "reconciliation";
    writeFileSync(authority, canonicalJSON(corrected));
    const accepted = await captureTrialCommand([process.execPath, entry, "reconcile-publication", ...args, "--owner-request", authority], 45000);
    expect(accepted.exitCode).toBe(2);
    expect(JSON.parse(accepted.stdout.toString()).data.state).toBe("retired");
    expect(readTrialTracker(context).commit).toBe(trackerBefore);
  }
  expect(git(f.source, "status", "--porcelain")).toBe("");
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}), 180000);


async function retainedPublication(dispatched: boolean, owned = roots) {
  const { f, context, path } = await publicationRequest("advisory", undefined, undefined, undefined, 1, owned), publication = readTrialPublication(context, path), execute = publication.transport.execute;
  if (!dispatched) publication.transport.execute = async (...args) => {
    if (args[1].id === "pr") throw new PublicationExecutionError(false, true);
    return execute(...args);
  };
  const original = await publish(publication);
  expect(original.state).toBe(dispatched ? "complete" : "pending");
  return { f, context, path, publication, original: { journal: original.journal } };
}
const sharedRetainedPublication = sharedFixture(roots, owned => retainedPublication(true, owned), trialPaths);

test.each(["published", "published-foreign-lease", "published-foreign-schema", "never-dispatched"])("installed trial retained recovery observes missing local proof without replay: %s", sharedRetainedPublication.test(async (scenario: string) => {
  try {
  const { f, context, publication, original } = scenario === "never-dispatched" ? await retainedPublication(false) : await sharedRetainedPublication.get();
  if (scenario === "published-foreign-lease") {
    const { writePlanObject } = await import("../../../plugins/vh-adlc/scripts/docs-drift/journal");
    const { review, policy } = await publication.gate(null);
    const foreignReview = manifestFixture(publication.plan.manifest.bindings, publication.plan.manifest.effects, "other-operation");
    foreignReview.policy = review.policy;
    const foreign = sealPlan({ reviewed: validateReviewedManifest(foreignReview), grants: foreignReview.grants, ...policy, corrections: [], attention: [] });
    const objects = writePlanObject(context.store, foreign);
    git(f.origin, "fetch", "--no-tags", "--no-write-fetch-head", context.store.root, objects.object);
    git(f.origin, "update-ref", context.settings.publication.lease_ref, objects.object);
  }
  if (scenario === "published-foreign-schema") {
    const { writeMetadataObject } = await import("../../../plugins/vh-adlc/scripts/docs-drift/git");
    const blob = writeMetadataObject(context.store.root, "blob", canonicalJSON({ schema_version: 99, kind: "future-foreign-lease" }));
    const tree = writeMetadataObject(context.store.root, "tree", Buffer.concat([Buffer.from("100644 plan.json\0"), Buffer.from(blob, "hex")]));
    const object = writeMetadataObject(context.store.root, "commit", Buffer.from(`tree ${tree}\nauthor Fixture <fixture@example.invalid> 0 +0000\ncommitter Fixture <fixture@example.invalid> 0 +0000\n\nForeign lease\n`));
    git(f.origin, "fetch", "--no-tags", "--no-write-fetch-head", context.store.root, object);
    git(f.origin, "update-ref", context.settings.publication.lease_ref, object);
  }
  const operation = original.journal.plan.manifest.operation_id;
  renameSync(original.journal.directory, join(context.artifacts, "unavailable-original-journal"));
  renameSync(join(context.artifacts, operation + ".journal-owner.json"), join(context.artifacts, "unavailable-original-journal-owner.json"));
  for (const name of ["request.json", "worker.jsonl", "reviewer.jsonl"]) renameSync(join(context.artifacts, name), join(context.artifacts, "unavailable-" + name));
  const refs = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)"), tracker = readTrialTracker(context).commit;
  const entry = join(f.runtime, "scripts/docs-drift/trial-entry.ts"), args = ["--synthetic-trial", f.root, "--context-commit", f.contextCommit,
    "--operation-id", operation, "--entry", "copilot"];
  const { executeOwnedProcess } = await import("../../../plugins/vh-adlc/scripts/docs-drift/owned-process");
  const { verifiedHelperEnvironment } = await import("../../../plugins/vh-adlc/scripts/docs-drift/git");
  async function invoke(command: "inspect-retained" | "restore-retained") {
    const prefix = join(context.artifacts, command);
    const completed = await executeOwnedProcess({ argv: [process.execPath, entry, command, ...args], cwd: context.source,
      env: Object.fromEntries(Object.entries(verifiedHelperEnvironment()).filter((pair): pair is [string, string] => typeof pair[1] === "string")), capture: "memory", watched_outputs: [], timeout_ms: 45000,
      stdout: prefix + ".stdout", stderr: prefix + ".stderr",
      started: pid => writeFileSync(prefix + "-started.json", canonicalJSON({ pid, command, argv: [process.execPath, entry, command, ...args], cwd: context.source }), { flag: "wx", mode: 0o600 }) });
    const { captured, ...metadata } = completed;
    writeFileSync(prefix + ".stdout", captured?.stdout ?? new Uint8Array(), { flag: "wx", mode: 0o600 });
    writeFileSync(prefix + ".stderr", captured?.stderr ?? new Uint8Array(), { flag: "wx", mode: 0o600 });
    writeFileSync(prefix + "-process.json", canonicalJSON(metadata), { flag: "wx", mode: 0o600 });
    const diagnostic = JSON.stringify({ command, ...metadata, stderr: Buffer.from(captured?.stderr ?? []).toString().slice(0, 512) });
    expect(completed.reaped, diagnostic).toBe(true); expect(completed.timed_out, diagnostic).toBe(false);
    expect(completed.exit_code, diagnostic).toBe(command === "inspect-retained" || scenario !== "never-dispatched" ? 0 : 2);
    return JSON.parse(Buffer.from(captured?.stdout ?? []).toString());
  }
  const inspection = await invoke("inspect-retained");
  expect(inspection.data.authority).toBe("none"); expect(inspection.data.operation_id).toBe(operation);
  expect(inspection.data.inspection_observations.find((row: { effect_id: string }) => row.effect_id === "pr").state).toBe(scenario !== "never-dispatched" ? "done" : "absent");
  expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
  expect(readTrialTracker(context).commit).toBe(tracker);
  const report = await invoke("restore-retained");
  expect(report.data.authority).toBe("none"); expect(report.data.state).toBe(scenario !== "never-dispatched" ? "complete" : "pending");
  expect(report.data.inspection_observations).toEqual(inspection.data.inspection_observations);
  expect(report.data).not.toHaveProperty("observations");
  if (scenario === "never-dispatched") expect(report.data.reason).toBe("retained-restore-no-replay");
  const journal = readJournal(report.data.journal_directory, context.source);
  expect(journal.header.recovery_mode).toBe("observation-only");
  expect(journal.events.some(event => event.kind === "attempt")).toBe(false);
  expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
  expect(readTrialTracker(context).commit).toBe(tracker);
  expect(git(f.source, "status", "--porcelain")).toBe("");
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}), 240000);


test("an installed post-effect framing handoff retains the retired journal and observed lease result", async () => {
  try {
  const { reconcileAbsent } = await import("../../../plugins/vh-adlc/scripts/docs-drift/recovery");
  const { recoveryEffectsOutput } = await import("../../../plugins/vh-adlc/scripts/docs-drift/recovery-output");
  const { OUTPUT_LIMIT } = await import("../../../plugins/vh-adlc/scripts/docs-drift/owned-process");
  const probe = persistentTrialPublication(roots, { bound_roles: true });
  const limit = canonicalJSON(probe.options.plan).length + 128;
  // Keep the valid retained plan within the configured bound while the full report repeats a long owned path.
  const parent = realpathSync(mkdtempSync(join(tmpdir(), "vh-trial-deep-parent-"))); roots.push(parent);
  let temporaryParent = parent;
  while (temporaryParent.length < Math.ceil(limit / 2) + 256) {
    temporaryParent = join(temporaryParent, "p".repeat(160)); mkdirSync(temporaryParent, { mode: 0o700 });
  }
  const { f, context, path } = await publicationRequest("advisory", limit, temporaryParent), publication = readTrialPublication(context, path), execute = publication.transport.execute;
  expect(canonicalJSON(publication.plan).length).toBeLessThan(limit);
  publication.transport.execute = async (...args) => {
    if (args[1].id === "pr") throw new PublicationExecutionError(false, true);
    return execute(...args);
  };
  const pending = await publish(publication);
  expect(pending.state).toBe("pending");
  const preflight = recoveryEffectsOutput({ command: "reconcile-publication", source: context.source_commit, outcome: "incomplete", capacity_check: true,
    result: { state: "pending", reason: null, journal: pending.journal }, limit: OUTPUT_LIMIT });
  expect(Buffer.byteLength(JSON.stringify(preflight) + "\n")).toBeLessThan(limit);
  const inspected = await reconcileAbsent({ source_repo: context.source, journal_directory: pending.journal.directory,
    object_store: context.store, settings: context.settings, transport: createTrialTransport(context), retire_effect_ids: ["pr"], inspect_only: true,
    authorize: async () => null });
  expect(inspected.reason).toBe("inspection-only");
  const scopes = inspected.inspection_scopes!;
  const selection = join(context.artifacts, "small-reconciliation-selection.json"), authority = join(context.artifacts, "small-reconciliation-authority.json");
  writeFileSync(selection, canonicalJSON({ schema_version: 1, kind: "docs-drift-synthetic-reconciliation-selection",
    context_sha256: context.context_sha256, journal_directory: pending.journal.directory, retire_effect_ids: ["pr"], retirement_lookups: {} }), { mode: 0o600 });
  const origin = Buffer.from("Synthetic current owner request approves exactly this retirement scope and owned lease settlement.\n");
  writeFileSync(join(context.artifacts, "small-owner.txt"), origin, { mode: 0o600 });
  writeFileSync(authority, canonicalJSON({ schema_version: 1, kind: "docs-drift-recovery-authority", purpose: "reconciliation",
    scope_sha256s: scopes.map(scope => sha256(canonicalJSON(scope))),
    origin: { kind: "owner-current-request", artifact: { path: "small-owner.txt", sha256: sha256(origin) } } }), { mode: 0o600 });
  const { executeOwnedProcess } = await import("../../../plugins/vh-adlc/scripts/docs-drift/owned-process");
  const { verifiedHelperEnvironment } = await import("../../../plugins/vh-adlc/scripts/docs-drift/git");
  const argv = [process.execPath, join(f.runtime, "scripts/docs-drift/trial-entry.ts"), "reconcile-publication",
    "--synthetic-trial", f.root, "--context-commit", f.contextCommit, "--selection", selection, "--owner-request", authority];
  const prefix = join(context.artifacts, "post-effect-command"), applied = await executeOwnedProcess({ argv, cwd: context.source,
    env: Object.fromEntries(Object.entries(verifiedHelperEnvironment()).filter((pair): pair is [string, string] => typeof pair[1] === "string")),
    capture: "memory", watched_outputs: [], timeout_ms: 90000, stdout: prefix + ".stdout", stderr: prefix + ".stderr",
    started: pid => writeFileSync(prefix + "-started.json", canonicalJSON({ pid, argv, cwd: context.source }), { flag: "wx", mode: 0o600 }) });
  const { captured, ...metadata } = applied;
  writeFileSync(prefix + ".stdout", captured?.stdout ?? new Uint8Array(), { flag: "wx", mode: 0o600 });
  writeFileSync(prefix + ".stderr", captured?.stderr ?? new Uint8Array(), { flag: "wx", mode: 0o600 });
  writeFileSync(prefix + "-process.json", canonicalJSON(metadata), { flag: "wx", mode: 0o600 });
  const diagnostic = JSON.stringify({ ...metadata, stderr: Buffer.from(captured?.stderr ?? []).toString().slice(0, 512) });
  expect(applied.reaped, diagnostic).toBe(true); expect(applied.timed_out, diagnostic).toBe(false); expect(applied.exit_code, diagnostic).toBe(2);
  const stdout = Buffer.from(captured?.stdout ?? []);
  const report = JSON.parse(stdout.toString()), journal = readJournal(pending.journal.directory, context.source);
  expect(journal.events.some(event => event.kind === "retired-absence" && event.effect_id === "pr")).toBe(true);
  expect(journal.events.some(event => event.kind === "outcome" && event.effect_id === "pr")).toBe(false);
  expect(git(f.origin, "for-each-ref", "--format=%(refname)", context.settings.publication.lease_ref)).toBe("");
  expect(report.outcome, JSON.stringify(report)).toBe("incomplete");
  expect(report.diagnostics[0].code).toBe("synthetic-output-bound-after-effects");
  expect(report.data.state).toBe("retired"); expect(report.data.operation_id).toBe(journal.plan.manifest.operation_id);
  expect(report.data.journal_directory).toBe(journal.directory); expect(report.data.revision).toBe(journal.revision);
  expect(stdout.length).toBeLessThanOrEqual(limit);
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}, 365000);

test("installed retained inspection and restoration refuse a structurally valid plan from another trial context", async () => {
  try {
    const { writePlanObject } = await import("../../../plugins/vh-adlc/scripts/docs-drift/journal");
    const { f, context, options } = persistentTrialPublication(roots, { bound_roles: true });
    const changed = { ...options.plan, adoption_sha256: "f".repeat(64) }, object = writePlanObject(context.store, changed);
    git(f.origin, "fetch", "--no-tags", "--no-write-fetch-head", context.store.root, object.object);
    git(f.origin, "update-ref", context.settings.publication.receipt_ref_prefix + changed.manifest.operation_id, object.object);
    const refs = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)"), tracker = readTrialTracker(context).commit;
    for (const command of ["inspect-retained", "restore-retained"]) {
      const result = await captureTrialCommand([process.execPath, join(f.runtime, "scripts/docs-drift/trial-entry.ts"), command,
        "--synthetic-trial", f.root, "--context-commit", f.contextCommit, "--operation-id", changed.manifest.operation_id, "--entry", "copilot"], 45000);
      expect(result.exitCode, JSON.stringify({ process: result.process, stderr: result.stderr.toString().slice(0, 512) })).toBe(2);
      const report = JSON.parse(result.stdout.toString());
      expect(report.outcome).toBe("refused");
      expect(report.diagnostics[0].message).toBe("synthetic retained original context changed");
      expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
      expect(readTrialTracker(context).commit).toBe(tracker);
    }
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}, 180000);


test("installed publish capacity refusal preserves the cause and creates no journal or refs", async () => {
  try {
    const probe = persistentTrialPublication(roots, { bound_roles: true }), limit = canonicalJSON(probe.options.plan).length + 128;
    const parent = realpathSync(mkdtempSync(join(tmpdir(), "vh-capacity-parent-"))); roots.push(parent);
    let temporaryParent = parent;
    while (temporaryParent.length < limit - 500) { temporaryParent = join(temporaryParent, "p".repeat(120)); mkdirSync(temporaryParent, { mode: 0o700 }); }
    const { f, context, path } = await publicationRequest("advisory", limit, temporaryParent);
    expect(canonicalJSON(readTrialPublication(context, path).plan).length).toBeLessThan(limit);
    const { assertTrialEffectCapacity } = await import("../../../plugins/vh-adlc/scripts/docs-drift/trial-output");
    expect(() => assertTrialEffectCapacity({ command: "publish", operation_id: "persistent-one", journal_directory: join(context.artifacts, "docs-drift-persistent-one"), limit }))
      .toThrow("Configured output bound cannot retain trial recovery metadata");
    const before = readdirSync(context.artifacts), refs = git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)");
    const tracker = readTrialTracker(context).commit;
    const result = await captureTrialCommand([process.execPath, join(f.runtime, "scripts/docs-drift/trial-entry.ts"), "publish",
      "--synthetic-trial", f.root, "--context-commit", f.contextCommit, "--request", path], 45000);
    expect(result.exitCode, JSON.stringify({ process: result.process, stderr: result.stderr.toString() })).toBe(2);
    const report = JSON.parse(result.stdout.toString());
    expect(report.outcome).toBe("refused");
    expect(report.diagnostics[0].message).toBe("Configured output bound cannot retain trial recovery metadata");
    expect(readdirSync(context.artifacts)).toEqual(before);
    expect(git(f.origin, "for-each-ref", "--format=%(refname) %(objectname)")).toBe(refs);
    expect(readTrialTracker(context).commit).toBe(tracker);
  } catch (error) { preserveFailedTrialRoots = true; throw error; }
}, 120000);


test.each([["copilot", 1], ["claude", 1], ["copilot", 2], ["claude", 2]] as const)("mapped %s version-%s collector publication and retained inspection preserve the original entry", async (entry, planVersion) => {
  const { collectTrialRetained } = await import("../../../plugins/vh-adlc/scripts/docs-drift/trial-recovery");
  const f = await publicationRequest("advisory", undefined, undefined, entry, planVersion);
  const options = readTrialPublication(f.context, f.path);
  expect(options.plan.manifest.publisher_entry).toBe(entry);
  const published = await publish(options);
  expect(published.state).toBe("complete");
  const before = readTrialTracker(f.context);
  const inspected = await collectTrialRetained(f.context, { operation_id: options.plan.manifest.operation_id, entry });
  expect(inspected.policy_state).toBe("current");
  expect(inspected.authority).toBe("none");
  const other = entry === "copilot" ? "claude" : "copilot";
  writeFileSync(f.path, canonicalJSON({ ...f.request, entry: other }));
  expect(() => readTrialPublication(f.context, f.path)).toThrow("current publisher entry changed");
  const foreign = await collectTrialRetained(f.context, { operation_id: options.plan.manifest.operation_id, entry: other });
  expect(foreign.policy_state).toBe("unavailable-or-changed");
  expect(foreign.authority).toBe("none");
  expect(readTrialTracker(f.context).commit).toBe(before.commit);
}, 120000);
