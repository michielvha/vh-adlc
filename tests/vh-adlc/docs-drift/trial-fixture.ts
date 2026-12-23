import { randomUUID } from "node:crypto";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { computeComponentIdentity } from "../../../plugins/vh-adlc/scripts/docs-drift/bootstrap";
import { canonicalJSON, sha256 } from "../../../plugins/vh-adlc/scripts/docs-drift/protocol";
import { createOwnedObjectStore } from "../../../plugins/vh-adlc/scripts/docs-drift/snapshot";
import { loadTrialContext, TRIAL_CONTEXT_PATH, TRIAL_IDENTITY } from "../../../plugins/vh-adlc/scripts/docs-drift/trial-context";
import { commitAll, git, populateRepository, put } from "./repository-fixture";
import { settingsFixture } from "./settings-fixture";
import { fixture as manifestFixture, bindings, hash, role, source as roleIdentitySource } from "./manifest-fixture";
import { sealPlan } from "../../../plugins/vh-adlc/scripts/docs-drift/journal";
import { effectMarker, validateReviewedManifest, type Effect } from "../../../plugins/vh-adlc/scripts/docs-drift/manifests";
import { publicationMarker } from "../../../plugins/vh-adlc/scripts/docs-drift/report-history";
import { createTrialTransport } from "../../../plugins/vh-adlc/scripts/docs-drift/trial-transport";

/** This creates no native-provider or historical observed-execution evidence. */
export function syntheticTrialFixture(roots: string[], options: { legacy?: boolean; bound_roles?: boolean; max_entry_bytes?: number; temporary_parent?: string; mapped_entry?: "copilot" | "claude"; seed?: { repo: string; commit: string; objects: string[]; resources: [string, Record<string, unknown>][]; settings: ReturnType<typeof settingsFixture> } } = {}) {
  const root = realpathSync(mkdtempSync(join(options.temporary_parent ?? tmpdir(), "vh-docs-trial-"))); roots.push(root);
  const names = ["source", "origin.git", "tracker.git", "artifacts", "objects", "evidence", "component-source", "runtime"];
  for (const name of names) mkdirSync(join(root, name), { mode: 0o700 });
  const source = join(root, "source"), origin = join(root, "origin.git"), tracker = join(root, "tracker.git");
  const scanner = readFileSync(join(import.meta.dir, "fixtures/scanner.js"), "utf8")
    .replace("__FIXTURE_CASE__", JSON.stringify("none")).replace("__FIXTURE_ENDPOINT__", JSON.stringify("http://127.0.0.1:1"));
  if (options.seed) {
    git(source, "init", "--template=", "-b", "main");
    git(source, "fetch", "--no-tags", "--no-write-fetch-head", options.seed.repo, options.seed.commit, ...options.seed.objects);
    git(source, "checkout", "--detach", options.seed.commit);
    git(source, "switch", "-c", "main");
  } else populateRepository(source, false, scanner);
  const settings = structuredClone(options.seed?.settings ?? settingsFixture()); settings.hostname = "docs-drift.invalid";
  if (options.mapped_entry) Object.assign(settings.publication, { entry_actors: { hosted: "fixture-bot", copilot: "fixture-bot", claude: "fixture-bot" } });
  if (options.max_entry_bytes !== undefined) settings.reports.max_entry_bytes = options.max_entry_bytes;
  if (options.bound_roles) {
    for (const entry of Object.values(settings.execution.entries)) {
      for (const selected of [entry.worker, entry.reviewer]) Object.assign(selected, { model: "claude-opus-5.5", identity_source: roleIdentitySource });
    }
  }
  put(source, ".vh-adlc/docs-drift.yaml", canonicalJSON(settings).toString());
  const sourceCommit = commitAll(source);
  git(origin, "init", "--bare", "--template=", "-b", "main");
  // A push starts maintenance in the repository that receives it, which reads only its own configuration.
  git(origin, "config", "maintenance.auto", "false");
  git(source, "remote", "add", "origin", origin);
  git(source, "push", "origin", "main");
  if (options.seed?.objects.length) git(origin, "fetch", "--no-tags", "--no-write-fetch-head", source, ...options.seed.objects);
  if (options.legacy) git(source, "push", "origin", sourceCommit + ":refs/heads/docs-audit/legacy");
  const componentSource = join(root, "component-source"), runtime = join(root, "runtime");
  const pluginSource = join(import.meta.dir, "../../../plugins/vh-adlc");
  mkdirSync(join(componentSource, "plugins"));
  cpSync(pluginSource, join(componentSource, "plugins/vh-adlc"), { recursive: true });
  cpSync(pluginSource, runtime, { recursive: true }); chmodSync(runtime, 0o700);
  git(componentSource, "init", "--template=", "-b", "main");
  const componentCommit = commitAll(componentSource), component = computeComponentIdentity(componentSource, componentCommit);
  const seed = join(root, "tracker-seed"); mkdirSync(seed, { mode: 0o700 });
  const fixtureID = randomUUID();
  const initialState = { schema_version: 1, kind: "docs-drift-synthetic-tracker", fixture_id: fixtureID,
    resources: options.seed?.resources ?? (options.legacy ? [["pulls/77", { id: 1001, number: 77, title: "Legacy title", body: "Legacy body", draft: false,
      state: "open", merged: false, merged_at: null, merge_commit_sha: null, labels: [{ id: 101, name: "documentation" }],
      user: { id: 90, login: "legacy-bot", type: "Bot" },
      head: { ref: "docs-audit/legacy", sha: sourceCommit, repo: { id: 10, full_name: "fixture/docs" } },
      base: { ref: "main", sha: sourceCommit, repo: { id: 10, full_name: "fixture/docs" } } }]] : []),
    labels: [{ id: 101, name: "documentation" }] };
  put(seed, "state.json", canonicalJSON(initialState).toString());
  git(seed, "init", "--template=", "-b", "state");
  const trackerCommit = commitAll(seed);
  git(tracker, "init", "--bare", "--template=", "-b", "state");
  git(tracker, "config", "maintenance.auto", "false");
  git(seed, "push", tracker, "state");
  rmSync(seed, { recursive: true });
  const store = createOwnedObjectStore({ source_repo: source, source_commit: sourceCommit, parent: join(root, "objects"),
    evidence_directory: join(root, "evidence"), repository: TRIAL_IDENTITY.repository, owner: "synthetic", run: fixtureID });
  const manifest = { schema_version: 1, kind: "docs-drift-synthetic-context", fixture_id: fixtureID,
    source_commit: sourceCommit, paths: names, identity: TRIAL_IDENTITY,
    component: { source_commit: componentCommit, component_sha256: component.component_sha256 },
    launcher: { path: settings.runtime_loader.launcher, sha256: sha256(readFileSync(join(source, settings.runtime_loader.launcher))) },
    clients_sha256: sha256(canonicalJSON(settings.clients)), test_grant: { context: "trial", transport: "collector", scope: "synthetic-only" },
    tracker_initial_commit: trackerCommit, origin_initial_refs: git(origin, "for-each-ref", "--format=%(refname) %(objectname)").split("\n").map(row => row.split(" ")),
    object_store: { ...store, root: relative(root, store.root), record_path: relative(root, store.record_path) } };
  put(source, TRIAL_CONTEXT_PATH, canonicalJSON(manifest).toString());
  const contextCommit = commitAll(source);
  return { root, source, origin, tracker, runtime, sourceCommit, contextCommit, manifest, store, settings };
}

export function reviseTrialManifest(f: ReturnType<typeof syntheticTrialFixture>, mutate: (manifest: typeof f.manifest) => void) {
  mutate(f.manifest);
  put(f.source, TRIAL_CONTEXT_PATH, canonicalJSON(f.manifest).toString());
  git(f.source, "add", "--", TRIAL_CONTEXT_PATH); git(f.source, "commit", "--amend", "--no-edit");
  return git(f.source, "rev-parse", "HEAD");
}

export function persistentTrialPublication(roots: string[], fixtureOptions: { legacy?: boolean; bound_roles?: boolean; max_entry_bytes?: number; temporary_parent?: string; mapped_entry?: "copilot" | "claude" } = {}) {
  const f = syntheticTrialFixture(roots, fixtureOptions);
  const context = loadTrialContext({ root: f.root, context_commit: f.contextCommit, runtime_directory: f.runtime });
  const settings = context.settings, operation = "persistent-one";
  const effects: Effect[] = [
    { id: "lease", kind: "lease-acquire", payload: { ref: settings.publication.lease_ref } },
    { id: "receipt", kind: "receipt-retain", payload: { ref: settings.publication.receipt_ref_prefix + operation } },
    { id: "push", kind: "push", payload: { ref: "refs/heads/docs-drift/persistent", head: f.sourceCommit } },
    { id: "pr", kind: "pr-create", payload: { base: "main", branch: "docs-drift/persistent", title: "Synthetic docs trial",
      body: publicationMarker(settings, operation) + "\n" + effectMarker("pr"), labels: ["documentation"], draft: true } },
    { id: "release", kind: "lease-release", payload: { ref: settings.publication.lease_ref } },
  ];
  if (fixtureOptions.legacy) {
    const original = { title: "Legacy title", body: "Legacy body", labels: ["documentation"], draft: false };
    effects[3] = { id: "pr", kind: "pr-update", payload: { number: 77, expected_head: f.sourceCommit,
      expected_payload: original, expected_payload_sha256: sha256(canonicalJSON(original)),
      title: "Reviewed legacy update", body: publicationMarker(settings, operation) + "\n" + effectMarker("pr"), labels: ["documentation"], draft: true } };
  }
  const input = manifestFixture({ ...bindings, source_commit: f.sourceCommit, candidate_commit: f.sourceCommit,
    candidate_tree: git(f.source, "rev-parse", f.sourceCommit + "^{tree}"), settings_sha256: sha256(canonicalJSON(f.settings)) }, effects, operation, { actor: "fixture-bot", actor_id: 20, ...(fixtureOptions.mapped_entry ? { publisher_entry: fixtureOptions.mapped_entry } : {}) });
  const configured = { requested_model: "claude-opus-5.5", adopted_model: "claude-opus-5.5", identity_source: roleIdentitySource };
  const selectedRole = fixtureOptions.bound_roles ? configured : role;
  input.policy = { worker: selectedRole, reviewer: selectedRole };
  const policy = { adoption_sha256: fixtureOptions.bound_roles ? context.context_sha256 : hash("synthetic-only"), publication_kind: "advisory" as const,
    context: "trial" as const, transport: "collector" as const, pr_draft: true,
    ...(fixtureOptions.mapped_entry ? { publisher_entry: fixtureOptions.mapped_entry } : {}), worker: selectedRole, reviewer: selectedRole };
  const plan = sealPlan({ reviewed: validateReviewedManifest(input), grants: input.grants, ...policy, corrections: [], attention: [] });
  return { f, context, options: { source_repo: f.source, artifact_root: context.artifacts, object_store: context.store,
    settings, plan, transport: createTrialTransport(context), gate: async () => ({ review: input, policy }) } };
}
