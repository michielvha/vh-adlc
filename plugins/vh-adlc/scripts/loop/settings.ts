// Loop settings: which route each loop role runs on, read from a repository's
// `.vh-adlc/loop.yaml` through the verified strict reader. A repository without
// the file keeps the host default for every role. The reference is
// references/loop-settings.md.
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { readYAML, settingsFile } from "../settings-file";
import { resolveInside } from "../triage/settings";
import { RUNG_STAGES, type Rung, type RungStage } from "./rungs";
import type { ContractVerifiedMerge } from "./merge";
import { linkTargets, treeEntries, TreeIndex, writeEntries, type TreeEntry } from "./tree-export";

export const LOOP_ROLES = ["author", "implementer", "spec_reviewer", "implementation_reviewer"] as const;
export type LoopRole = typeof LOOP_ROLES[number];
export const REVIEWER_ROLES: readonly LoopRole[] = ["spec_reviewer", "implementation_reviewer"];

export type HostRoute = { route: "host"; model?: string };
export type CommandRoute = { route: "command"; model: string; argv: string[]; model_attestation?: "codex-session" };
export type Route = HostRoute | CommandRoute;
export type RoleRoute = { route: "host" | "command"; model?: string; argv?: string[]; model_attestation?: "codex-session"; fallback?: "no-process-boundary" };

export type LoopOperation = "spec" | "spec review" | "tasks" | "implement" | "review" | "ship" | "investigate" | "resume";
const OPERATION_ROLE: Record<Exclude<LoopOperation, "resume">, LoopRole> = {
  spec: "author", tasks: "author", investigate: "author", "spec review": "spec_reviewer",
  implement: "implementer", ship: "implementer", review: "implementation_reviewer",
};

export type LoopSettings = {
  schema_version: 1;
  root: string;
  configured: boolean;
  settings_path: string;
  /** The settings path the loader was asked for, before following a symlink: `.vh-adlc/loop.yaml` by default. */
  settings_entry: string;
  roles: Record<LoopRole, RoleRoute>;
  /** Directories a shell-enabled reviewer may write to without leaving the review pending. */
  review_scratch: string[];
  /** Local rules every SDD operation reads, named by the repository. */
  project_procedure?: string;
  /** Repository instruction files: read by every operation and checked by every spec review. */
  instruction_files: string[];
  lenses: Lens[];
  verification_rungs: Rung[];
  /** The command run after a merge before a publishing feature is reported delivered. */
  post_merge_watch?: { argv: string[]; no_publication_pattern?: string };
  ci_trigger: "automatic" | "manual";
  /** Extra skip-eligible paths for feature deliveries, honoured only when the resolved delivery convention allows them. */
  skip_ci_paths: string[];
  /** `always` makes invoking investigate the request to write its findings document. */
  findings_document: "on_request" | "always";
  analysis_dir: string;
  /** `isolated` keeps implement out of the primary worktree. */
  implement_worktree: "shared" | "isolated";
  /** `required` makes ship have a user guide written and signed off before a feature PR merges. */
  feature_guide: "none" | "required";
  /** The repository's opt-in to merging contract-verified changes without a separate owner approval. */
  contract_verified_merge?: ContractVerifiedMerge;
  /** Per-user opt-in from loop.local.yaml to fall back to route: host when no command-route boundary exists. */
  fallback_to_host_without_boundary: boolean;
};
export type Lens = { name: string; check: string; severity: "blocking" | "should-fix" | "nit" };

export const LOOP_SETTINGS_KEYS = ["schema_version", "roles", "review_scratch", "project_procedure", "instruction_files", "lenses", "verification_rungs", "ci_trigger", "post_merge_watch", "skip_ci_paths", "findings_document", "analysis_dir", "implement_worktree", "feature_guide", "contract_verified_merge"];
const PLACEHOLDERS = ["{model}", "{prompt}", "{prompt_file}", "{export_dir}"];

function fail(field: string): never { throw Error(`invalid loop settings: ${field}`); }
function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(field);
  return value as Record<string, unknown>;
}
function keys(value: Record<string, unknown>, allowed: readonly string[], field: string) {
  if (Object.keys(value).some(key => !allowed.includes(key))) fail(`${field} contains unsupported fields`);
}
function text(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim() || /[\x00-\x1f\x7f]/.test(value)) fail(field);
  return value;
}

function directories(root: string, value: unknown, field: string): string[] {
  if (!Array.isArray(value)) fail(field);
  const out = value.map((item, index) => {
    const path = text(item, `${field}[${index}]`).replace(/\/+$/, "");
    if (path === "." || path === "") fail(`${field}[${index}] may not be the whole checkout`);
    // A scratch directory is left out of the preservation check, never read, so it is checked by its
    // path alone: in a worktree it may be a symlink into another checkout (shared node_modules).
    if (isAbsolute(path) || path.includes("\\") || path.includes("\0") || path.split("/").some(part => part === ".." || part === "." || part === "") ||
        path.split("/")[0] === ".git") fail(`${field}[${index}]`);
    return path;
  });
  if (new Set(out).size !== out.length) fail(`${field} duplicates`);
  return out;
}

function file(root: string, value: unknown, field: string): string {
  const path = text(value, field);
  let resolved: string;
  try { resolved = resolveInside(root, path); } catch { fail(`${field}: ${path}`); }
  if (!existsSync(resolved) || !statSync(resolved).isFile()) fail(`${field} must reference a file: ${path}`);
  return path;
}

function lenses(value: unknown): Lens[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail("lenses");
  // The return type keeps the severity's literal union, which an object literal would widen to string.
  const out = value.map((item, index): Lens => {
    const field = `lenses[${index}]`, lens = object(item, field);
    keys(lens, ["name", "check", "severity"], field);
    const name = text(lens.name, `${field}.name`);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) fail(`${field}.name`);
    if (lens.severity !== "blocking" && lens.severity !== "should-fix" && lens.severity !== "nit") fail(`${field}.severity`);
    return { name, check: text(lens.check, `${field}.check`), severity: lens.severity };
  });
  if (new Set(out.map(lens => lens.name)).size !== out.length) fail("lenses duplicates");
  return out;
}

function rungs(value: unknown): Rung[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail("verification_rungs");
  const out = value.map((item, index): Rung => {
    const field = `verification_rungs[${index}]`, rung = object(item, field);
    keys(rung, ["name", "when", "command", "procedure", "skipped_pattern", "timeout_minutes", "stages", "inputs"], field);
    const name = text(rung.name, `${field}.name`);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) fail(`${field}.name`);
    let when: Rung["when"];
    if (rung.when === "always") when = "always";
    else {
      const condition = object(rung.when, `${field}.when must be always or {paths}`);
      keys(condition, ["paths"], `${field}.when`);
      if (!Array.isArray(condition.paths) || !condition.paths.length) fail(`${field}.when.paths`);
      when = { paths: condition.paths.map((path, i) => text(path, `${field}.when.paths[${i}]`)) };
    }
    if ((rung.command === undefined) === (rung.procedure === undefined)) fail(`${field} needs exactly one of command or procedure`);
    if (rung.skipped_pattern !== undefined) {
      if (rung.command === undefined) fail(`${field}.skipped_pattern needs a command`);
      try { new RegExp(text(rung.skipped_pattern, `${field}.skipped_pattern`)); } catch { fail(`${field}.skipped_pattern`); }
    }
    if (rung.timeout_minutes !== undefined) {
      if (rung.command === undefined) fail(`${field}.timeout_minutes needs a command`);
      if (!Number.isInteger(rung.timeout_minutes) || (rung.timeout_minutes as number) <= 0) fail(`${field}.timeout_minutes must be a positive whole number of minutes`);
    }
    let inputs: Rung["inputs"];
    if (rung.inputs !== undefined) {
      if (rung.command === undefined) fail(`${field}.inputs needs a command`);
      const block = object(rung.inputs, `${field}.inputs`);
      keys(block, ["paths", "except", "commands"], `${field}.inputs`);
      // `commands` is required, because a tool version is the input that is easiest to forget.
      inputs = { paths: globs(block.paths, `${field}.inputs.paths`, { empty: false }),
        except: block.except === undefined ? [] : globs(block.except, `${field}.inputs.except`, { empty: true }),
        commands: globs(block.commands, `${field}.inputs.commands`, { empty: false }) };
    }
    // Every declared rung gates push, completion and delivery, so a rung may leave out only the task stage.
    let stages: RungStage[] = [...RUNG_STAGES];
    if (rung.stages !== undefined) {
      const list = rung.stages;
      if (!Array.isArray(list) || !list.length || list.some(stage => !RUNG_STAGES.includes(stage as RungStage)) ||
          new Set(list).size !== list.length || !list.includes("completion")) fail(`${field}.stages must be a list of task and completion that includes completion`);
      stages = list as RungStage[];
    }
    return { name, when, stages,
      ...(rung.command === undefined ? { procedure: text(rung.procedure, `${field}.procedure`) } : { command: text(rung.command, `${field}.command`) }),
      ...(rung.skipped_pattern === undefined ? {} : { skipped_pattern: rung.skipped_pattern as string }),
      ...(rung.timeout_minutes === undefined ? {} : { timeout_minutes: rung.timeout_minutes as number }),
      ...(inputs === undefined ? {} : { inputs }) };
  });
  if (new Set(out.map(rung => rung.name)).size !== out.length) fail("verification_rungs duplicates");
  return out;
}

function watch(value: unknown): LoopSettings["post_merge_watch"] {
  if (value === undefined) return undefined;
  const item = object(value, "post_merge_watch");
  keys(item, ["argv", "no_publication_pattern"], "post_merge_watch");
  if (!Array.isArray(item.argv) || !item.argv.length) fail("post_merge_watch.argv");
  const argv = item.argv.map((part, index) => text(part, `post_merge_watch.argv[${index}]`));
  if (!argv.some(part => part.includes("{merge_sha}"))) fail("post_merge_watch.argv needs {merge_sha}");
  if (item.no_publication_pattern !== undefined) {
    try { new RegExp(text(item.no_publication_pattern, "post_merge_watch.no_publication_pattern")); } catch { fail("post_merge_watch.no_publication_pattern"); }
  }
  return { argv, ...(item.no_publication_pattern === undefined ? {} : { no_publication_pattern: item.no_publication_pattern as string }) };
}

function globs(value: unknown, field: string, options: { empty: boolean }): string[] {
  if (!Array.isArray(value) || (!options.empty && !value.length)) fail(field);
  const out = value.map((item, index) => text(item, `${field}[${index}]`));
  if (new Set(out).size !== out.length) fail(`${field} duplicates`);
  return out;
}

function contractVerifiedMerge(value: unknown, declared: Rung[]): ContractVerifiedMerge {
  const item = object(value, "contract_verified_merge");
  keys(item, ["classes", "owner_gated_paths"], "contract_verified_merge");
  if (!Array.isArray(item.classes) || !item.classes.length) fail("contract_verified_merge.classes must list at least one class");
  const classes = item.classes.map((entry, index) => {
    const field = `contract_verified_merge.classes[${index}]`, cls = object(entry, field);
    keys(cls, ["name", "contract", "paths", "rungs"], field);
    const name = text(cls.name, `${field}.name`);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) fail(`${field}.name`);
    // A class's correctness is decided by executable checks, so it names at least one declared rung.
    const rungs = globs(cls.rungs, `${field}.rungs must name at least one verification rung`, { empty: false });
    for (const rung of rungs) if (!declared.some(item => item.name === rung)) fail(`${field}.rungs names ${rung}, which is not a declared verification rung`);
    return { name, contract: text(cls.contract, `${field}.contract`), paths: globs(cls.paths, `${field}.paths`, { empty: false }), rungs };
  });
  if (new Set(classes.map(cls => cls.name)).size !== classes.length) fail("contract_verified_merge.classes duplicates");
  return { classes, owner_gated_paths: item.owner_gated_paths === undefined ? [] : globs(item.owner_gated_paths, "contract_verified_merge.owner_gated_paths", { empty: true }) };
}

function route(role: LoopRole, value: unknown): RoleRoute {
  const field = `roles.${role}`, item = object(value, field);
  if (item.route !== "host" && item.route !== "command") fail(`${field}.route must be host or command`);
  if (item.route === "host") {
    keys(item, ["route", "model"], field);
    return { route: "host", ...(item.model === undefined ? {} : { model: text(item.model, `${field}.model`) }) };
  }
  if (!REVIEWER_ROLES.includes(role)) fail(`${field}: a command route is only for reviewer roles`);
  keys(item, ["route", "model", "argv", "model_attestation"], field);
  if (item.model_attestation !== undefined && item.model_attestation !== "codex-session") fail(`${field}.model_attestation must be codex-session`);
  const model = text(item.model, `${field}.model`);
  if (!Array.isArray(item.argv) || item.argv.length === 0) fail(`${field}.argv`);
  const argv = item.argv.map((part, index) => text(part, `${field}.argv[${index}]`));
  if (PLACEHOLDERS.some(name => argv[0]!.includes(name))) fail(`${field}.argv[0] must be the executable, not a placeholder`);
  if (!argv.some(part => part.includes("{prompt}") || part.includes("{prompt_file}"))) fail(`${field}.argv needs {prompt} or {prompt_file}`);
  for (const part of argv) for (const name of part.match(/\{[a-z_]+\}/g) ?? [])
    if (!PLACEHOLDERS.includes(name)) fail(`${field}.argv has an unknown placeholder ${name}`);
  if (item.model_attestation === "codex-session" && !argv.includes("--json")) fail(`${field}.argv needs --json for codex-session attestation`);
  return { route: "command", model, argv, ...(item.model_attestation === undefined ? {} : { model_attestation: "codex-session" as const }) };
}

/** The per-user override file: outside every repository, it may replace a command route's executable or opt into host fallback without a boundary. */
export function defaultOverridePath(): string {
  const base = process.env.XDG_CONFIG_HOME?.trim() || join(homedir(), ".config");
  return join(base, "vh-adlc", "loop.local.yaml");
}

function applyOverride(roles: Record<LoopRole, RoleRoute>, path: string): { fallbackToHostWithoutBoundary: boolean } {
  if (!existsSync(path)) return { fallbackToHostWithoutBoundary: false };
  const input = object(readYAML(readFileSync(path), reason => fail(`override ${reason}`)), "override object");
  keys(input, ["schema_version", "roles", "fallback_to_host_without_boundary"], "override");
  if (input.schema_version !== 1) fail("override schema_version must be 1");
  if (input.fallback_to_host_without_boundary !== undefined && typeof input.fallback_to_host_without_boundary !== "boolean") {
    fail("override fallback_to_host_without_boundary must be a boolean");
  }
  const entries = object(input.roles ?? {}, "override roles");
  keys(entries, LOOP_ROLES, "override roles");
  for (const [role, value] of Object.entries(entries) as [LoopRole, unknown][]) {
    const field = `override roles.${role}`, item = object(value, field);
    keys(item, ["executable"], field);
    const executable = text(item.executable, `${field}.executable`);
    if (PLACEHOLDERS.some(name => executable.includes(name))) fail(`${field}.executable`);
    // The override file serves every repository on the machine; an entry for a role this repository
    // routes to the host belongs to another repository and changes nothing here.
    const current = roles[role];
    if (current.route !== "command" || !current.argv) continue;
    roles[role] = { ...current, argv: [executable, ...current.argv.slice(1)] };
  }
  return { fallbackToHostWithoutBoundary: input.fallback_to_host_without_boundary === true };
}

/** Reads loop settings for `root`. `overridePath: null` ignores any per-user override. */
export function loadLoopSettings(root: string, options: { settingsPath?: string; overridePath?: string | null; /** Told the paths the settings name before they are checked. */ named?: (paths: string[]) => void } = {}): LoopSettings {
  root = realpathSync(root);
  const inside = (path: string) => { try { return resolveInside(root, path); } catch { fail("settings path"); } };
  const settingsRead = settingsFile({ root, name: "loop", settingsPath: options.settingsPath, inside, fail });
  const input = object(settingsRead.value, "settings object");
  keys(input, LOOP_SETTINGS_KEYS, "settings");
  if (settingsRead.configured && input.schema_version !== 1) fail("schema_version must be 1");
  options.named?.([input.project_procedure, input.analysis_dir, ...(Array.isArray(input.instruction_files) ? input.instruction_files : [])].filter(path => typeof path === "string"));
  const declared = input.roles === undefined ? {} : object(input.roles, "roles");
  keys(declared, LOOP_ROLES, "roles");
  const roles = Object.fromEntries(LOOP_ROLES.map(role =>
    [role, declared[role] === undefined ? { route: "host" } : route(role, declared[role])])) as Record<LoopRole, RoleRoute>;
  const overridePath = options.overridePath === undefined ? defaultOverridePath() : options.overridePath;
  const override = overridePath !== null ? applyOverride(roles, overridePath) : { fallbackToHostWithoutBoundary: false };
  const review_scratch = input.review_scratch === undefined ? [] : directories(root, input.review_scratch, "review_scratch");
  const instruction_files = input.instruction_files === undefined ? [] : (() => {
    if (!Array.isArray(input.instruction_files)) fail("instruction_files");
    const out = input.instruction_files.map((item, index) => file(root, item, `instruction_files[${index}]`));
    if (new Set(out).size !== out.length) fail("instruction_files duplicates");
    return out;
  })();
  const declaredRungs = rungs(input.verification_rungs);
  return { schema_version: 1, root, configured: settingsRead.configured, settings_path: settingsRead.path,
    settings_entry: options.settingsPath ?? ".vh-adlc/loop.yaml", roles, review_scratch,
    ...(input.project_procedure === undefined ? {} : { project_procedure: file(root, input.project_procedure, "project_procedure") }),
    instruction_files, lenses: lenses(input.lenses), verification_rungs: declaredRungs,
    ...(input.contract_verified_merge === undefined ? {} : { contract_verified_merge: contractVerifiedMerge(input.contract_verified_merge, declaredRungs) }),
    ...(input.post_merge_watch === undefined ? {} : { post_merge_watch: watch(input.post_merge_watch) }),
    ci_trigger: input.ci_trigger === undefined ? "automatic" : input.ci_trigger === "manual" || input.ci_trigger === "automatic" ? input.ci_trigger : fail("ci_trigger must be automatic or manual"),
    implement_worktree: input.implement_worktree === undefined ? "shared" : input.implement_worktree === "isolated" || input.implement_worktree === "shared" ? input.implement_worktree : fail("implement_worktree must be shared or isolated"),
    feature_guide: input.feature_guide === undefined ? "none" : input.feature_guide === "required" || input.feature_guide === "none" ? input.feature_guide : fail("feature_guide must be none or required"),
    findings_document: input.findings_document === undefined ? "on_request" : input.findings_document === "always" || input.findings_document === "on_request" ? input.findings_document : fail("findings_document must be on_request or always"),
    analysis_dir: input.analysis_dir === undefined ? "docs/analysis" : (() => { const dir = text(input.analysis_dir, "analysis_dir").replace(/\/+$/, ""); try { resolveInside(root, dir); } catch { fail("analysis_dir"); } return dir; })(),
    skip_ci_paths: input.skip_ci_paths === undefined ? [] : (Array.isArray(input.skip_ci_paths) ? input.skip_ci_paths.map((p, i) => text(p, `skip_ci_paths[${i}]`)) : fail("skip_ci_paths")),
    fallback_to_host_without_boundary: override.fallbackToHostWithoutBoundary };
}

/**
 * Loop settings as committed at `commit`: the review policy a review recorded against that commit
 * applies, whatever the working tree holds. Only the per-user executable override stays local.
 */
export function loadLoopSettingsAt(repo: string, commit: string, options: { overridePath?: string | null } = {}): LoopSettings {
  repo = realpathSync(repo);
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-adlc-loop-policy-")));
  try {
    // The file could be read, but context reports an export-ignore mark as an error, so a review refuses it too.
    const ignored = exportIgnored(repo, commit);
    if (ignored) throw Error(ignored);
    // Only the settings file and what it names, with the links on the way, so nothing else in the commit matters here.
    const needed = new Map<string, TreeEntry>();
    let index: TreeIndex, targets: ReturnType<typeof linkTargets>;
    const reading = (step: () => void) => { try { step(); } catch (error) { fail(`commit ${commit} cannot be read: ${(error as Error).message}`); } };
    const hold = (paths: string[]) => reading(() => {
      const added = paths.flatMap(path => {
        const { via, spelled } = index.follow(Buffer.from(path), targets);
        if (spelled !== undefined) throw Error(`${path} is not in the commit, which spells it ${spelled}`);
        return via;
      }).filter(entry => !needed.has(entry.path.toString("latin1")));
      for (const entry of added) needed.set(entry.path.toString("latin1"), entry);
      for (const name of readdirSync(dir)) rmSync(join(dir, name), { recursive: true, force: true });
      writeEntries(repo, [...needed.values()], dir);
    });
    reading(() => { const entries = treeEntries(repo, commit); index = new TreeIndex(entries); targets = linkTargets(repo, entries); });
    hold(["yaml", "json", "yml"].map(suffix => `.vh-adlc/loop.${suffix}`));
    const settings = loadLoopSettings(dir, { ...options, named: hold });
    return { ...settings, root: repo };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Why `loadLoopSettingsAt` refuses `commit` because `git archive` drops its settings file, or null. The
 * archive itself decides, so an export-ignore on the file or on any parent directory counts.
 */
export function exportIgnored(repo: string, commit: string, entry = ".vh-adlc/loop.yaml"): string | null {
  const git = (...args: string[]) => Bun.spawnSync(["git", "--no-replace-objects", ...args], { cwd: repo, stdout: "pipe", stderr: "ignore" });
  const held = git("cat-file", "-t", `${commit}:${entry}`);
  if (held.exitCode !== 0) return null;
  if (held.stdout.toString().trim() !== "blob") return `invalid loop settings: ${entry} at ${commit} is not a file`;
  // Only the settings path is archived, so a large tree is never buffered; export-ignore on the file or
  // on a parent directory still leaves it out.
  const archive = git("archive", "--format=tar", commit, "--", entry);
  const listed = Bun.spawnSync(["tar", "-t"], { stdin: archive.stdout, stdout: "pipe", stderr: "ignore" });
  if (listed.exitCode !== 0) return null;
  return listed.stdout.toString().split("\n").includes(entry) ? null
    : `invalid loop settings: the settings file at ${commit} is excluded from git archive (export-ignore)`;
}

/** The role and route an operation runs on. Resume follows the operation it continues. */
export function routeFor(settings: LoopSettings, operation: LoopOperation,
  options: { continues?: Exclude<LoopOperation, "resume">; boundaryAvailable?: boolean } = {}): RoleRoute & { role: LoopRole } {
  let target: Exclude<LoopOperation, "resume">;
  if (operation === "resume") {
    if (options.continues === undefined) throw Error("invalid loop route: resume needs the operation it continues");
    target = options.continues;
  } else target = operation;
  const role = OPERATION_ROLE[target];
  if (role === undefined) throw Error(`invalid loop route: unknown operation ${String(target)}`);
  const chosen = settings.roles[role];
  if (chosen.route === "command" && settings.fallback_to_host_without_boundary && options.boundaryAvailable === false) {
    return { role, route: "host", model: chosen.model, fallback: "no-process-boundary" };
  }
  return { role, ...chosen };
}
