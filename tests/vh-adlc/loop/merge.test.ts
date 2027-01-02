// Contract-verified merge: the repository's opt-in, read from the default branch, and the mechanical
// eligibility check that lets a contract-verified PR head merge without a separate owner approval.
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { loadLoopSettings } from "../../../plugins/vh-adlc/scripts/loop/settings";
import { classifyPaths, mergeEligibility } from "../../../plugins/vh-adlc/scripts/loop/merge";
import { runRungs } from "../../../plugins/vh-adlc/scripts/loop/rungs";
import { mergePaths } from "../../../plugins/vh-adlc/scripts/loop/git-paths";

const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });
function git(root: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" } });
  if (run.exitCode !== 0) throw Error(`git ${args.join(" ")}: ${run.stderr.toString()}`);
  return run.stdout.toString().trim();
}
function write(root: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); }
}
function commitAll(root: string, message: string) { git(root, "add", "-A"); git(root, "commit", "-q", "-m", message); return git(root, "rev-parse", "HEAD"); }
function refusal(run: () => unknown): string {
  try { run(); } catch (error) { return String(error); }
  throw Error("the settings were accepted");
}
function checkout(files: Record<string, string>) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-merge-")));
  made.push(root);
  write(root, files);
  return root;
}

const rungs = `verification_rungs:
  - name: unit
    when: always
    command: "true"
  - name: acceptance
    when: { paths: ["internal/**"] }
    command: "test ! -e internal/fail"
  - name: docs-check
    when: { paths: ["docs/**"] }
    procedure: "Run the feature-document checker."
`;
const optIn = `contract_verified_merge:
  owner_gated_paths: [".github/workflows/**", "internal/auth/**"]
  classes:
    - name: provider-acceptance
      contract: The API wire contract, decided by the acceptance suite against the live API.
      paths: ["internal/**", "docs/resources/**", "go.mod", "go.sum"]
      rungs: [unit, acceptance]
    - name: follow-up-verdicts
      contract: The feature-document format, decided by the document checker.
      paths: ["docs/specs/**"]
      rungs: [docs-check]
`;
const settingsText = `schema_version: 1\n${rungs}${optIn}`;

describe("opt-in settings", () => {
  test("a repository that declares nothing has no contract-verified merge", () => {
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": `schema_version: 1\n${rungs}` }), { overridePath: null });
    expect(settings.contract_verified_merge).toBeUndefined();
  });

  test("declared classes are read with their contract, paths and rungs", () => {
    const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": settingsText }), { overridePath: null });
    expect(settings.contract_verified_merge).toEqual({
      owner_gated_paths: [".github/workflows/**", "internal/auth/**"],
      classes: [
        { name: "provider-acceptance", contract: "The API wire contract, decided by the acceptance suite against the live API.", paths: ["internal/**", "docs/resources/**", "go.mod", "go.sum"], rungs: ["unit", "acceptance"] },
        { name: "follow-up-verdicts", contract: "The feature-document format, decided by the document checker.", paths: ["docs/specs/**"], rungs: ["docs-check"] },
      ],
    });
  });

  const cls = (body: string) => `schema_version: 1\n${rungs}contract_verified_merge:\n  classes:\n    - name: c\n${body}`;
  const cases: [string, string, string][] = [
    ["no classes", `schema_version: 1\n${rungs}contract_verified_merge:\n  classes: []\n`, "contract_verified_merge.classes must list at least one class"],
    ["a class without checks", cls("      contract: x\n      paths: [a/**]\n      rungs: []\n"), "must name at least one verification rung"],
    ["a class naming an undeclared rung", cls("      contract: x\n      paths: [a/**]\n      rungs: [missing]\n"), "rungs names missing, which is not a declared verification rung"],
    ["a class without a contract", cls("      paths: [a/**]\n      rungs: [unit]\n"), "contract_verified_merge.classes[0].contract"],
    ["a class without paths", cls("      contract: x\n      rungs: [unit]\n"), "contract_verified_merge.classes[0].paths"],
    ["an unknown class field", cls("      contract: x\n      paths: [a/**]\n      rungs: [unit]\n      approve: always\n"), "contract_verified_merge.classes[0] contains unsupported fields"],
    ["an unknown top-level field", `schema_version: 1\n${rungs}contract_verified_merge:\n  enabled: true\n  classes: []\n`, "contract_verified_merge contains unsupported fields"],
    ["duplicate class names", `schema_version: 1\n${rungs}contract_verified_merge:\n  classes:\n    - {name: c, contract: x, paths: [a], rungs: [unit]}\n    - {name: c, contract: y, paths: [b], rungs: [unit]}\n`, "contract_verified_merge.classes duplicates"],
  ];
  for (const [name, text, message] of cases)
    test(`refuses ${name}`, () => {
      expect(refusal(() => loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": text }), { overridePath: null }))).toContain(message);
    });
});

describe("which paths a class covers", () => {
  const settings = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": settingsText, "AGENTS.md": "a\n", "docs/procedure.md": "p\n" }), { overridePath: null });
  const policy = settings.contract_verified_merge!;
  test("a delta entirely inside the class qualifies", () => {
    expect(classifyPaths(settings, policy, "provider-acceptance", ["internal/resource_team.go", "docs/resources/team.md", "go.sum"]).blocking).toEqual([]);
  });
  test("a path outside the class needs the owner", () => {
    expect(classifyPaths(settings, policy, "provider-acceptance", ["internal/a.go", "README.md"]).blocking).toEqual(["outside class provider-acceptance: README.md"]);
  });
  test("a declared owner-gated path needs the owner even inside the class", () => {
    expect(classifyPaths(settings, policy, "provider-acceptance", ["internal/auth/token.go"]).blocking).toEqual(["owner-gated path internal/auth/token.go"]);
  });
  test("a change to the gates themselves always needs the owner", () => {
    const gated = classifyPaths(settings, { ...policy, classes: [{ ...policy.classes[0]!, paths: ["**"] }] }, "provider-acceptance", [".vh-adlc/loop.yaml", "AGENTS.md", "sub/CLAUDE.md", ".github/workflows/ci.yml"]);
    expect(gated.gate).toEqual([".vh-adlc/loop.yaml", "AGENTS.md", "sub/CLAUDE.md", ".github/workflows/ci.yml"]);
  });
  test("agent instructions, agent configuration, Git hooks and code owners are gates in a class that covers every path", () => {
    const wide = { ...policy, classes: [{ ...policy.classes[0]!, paths: ["**"] }] };
    const gates = [".github/copilot-instructions.md", ".github/instructions/go.instructions.md", "GEMINI.md", "sub/AGENTS.override.md", ".mcp.json",
      ".claude/commands/x.md", "sub/.claude/settings.json", ".codex/config.toml", ".cursor/rules/a.mdc", ".gemini/settings.json", ".agents/skills/x/SKILL.md",
      ".githooks/pre-commit", ".husky/pre-push", "CODEOWNERS", ".github/CODEOWNERS", "docs/CODEOWNERS",
      ".github/agents/a.agent.md", ".github/prompts/x.prompt.md", ".github/skills/x/SKILL.md", ".github/hooks/x.json", ".gitattributes", "sub/.gitattributes", ".gitmodules"];
    expect(classifyPaths(settings, wide, "provider-acceptance", gates).gate).toEqual(gates);
    expect(classifyPaths(settings, wide, "provider-acceptance", ["docs/claude/x.md", "src/agents/x.ts", "docs/AGENTS-guide.md", ".github/ISSUE_TEMPLATE/bug.md"]).blocking).toEqual([]);
  });
  const configured = () => loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": `${settingsText}project_procedure: ./guides/team/procedure.md\ninstruction_files: ["CONTRIBUTING.md", "notes/[a].md"]\n`,
    "guides/team/procedure.md": "p\n", "CONTRIBUTING.md": "c\n", "notes/[a].md": "n\n" }), { overridePath: null });
  const every = { owner_gated_paths: ["Deploy/live/**", "ops/*/keys/*.txt"], classes: [{ ...policy.classes[0]!, paths: ["**"] }] };
  test("a gate or owner-gated path is one in any letter case", () => {
    const gates = ["agents.md", "internal/Claude.md", "internal/.CLAUDE/settings.json", ".GitHub/Workflows/ci.yml", "AGENT\u017f.md", "contributing.md", "Guides/Team/Procedure.md"];
    expect(classifyPaths(configured(), every, "provider-acceptance", gates).gate).toEqual(gates);
    expect(classifyPaths(configured(), every, "provider-acceptance", ["deploy/LIVE/a.yaml", "ops/eu/keys/A.TXT"]).ownerGated).toEqual(["deploy/LIVE/a.yaml", "ops/eu/keys/A.TXT"]);
  });
  // Each pair is one file name on a case-insensitive APFS volume.
  test.each([["acce\u1e9e", "access"], ["\u03aa\u0301", "\u0390"], ["\u1fd7", "\u0399\u0308\u0342"], ["\u212a", "k"], ["E\u0301", "\u00e9"]])("%s and %s are one name", (written, name) => {
    const one = { ...every, owner_gated_paths: [`in/${name}/**`] };
    expect(classifyPaths(settings, one, "provider-acceptance", [`in/${written}/a`]).ownerGated).toEqual([`in/${written}/a`]);
  });
  test("a new link or submodule needs the owner wherever it is", () => {
    const { gate, blocking } = classifyPaths(settings, every, "provider-acceptance", ["src/a.ts", "src/lib"], ["src/lib"]);
    expect([gate, blocking]).toEqual([["src/lib"], ["link or submodule src/lib"]]);
  });
  test.each(["./deploy/**", "/deploy/**", ".//deploy/**", "deploy/", "./deploy/"])("the owner-gated pattern %s protects what is under deploy", pattern => {
    const written = { ...every, owner_gated_paths: [pattern] };
    expect(classifyPaths(settings, written, "provider-acceptance", ["deploy/a/b.yaml"]).ownerGated).toEqual(["deploy/a/b.yaml"]);
    expect(classifyPaths(settings, written, "provider-acceptance", ["src/deploy/a"]).blocking).toEqual([]);
  });
  test("an owner-gated pattern that excludes paths keeps matching what it matched", () => {
    const excluding = { ...every, owner_gated_paths: ["!Docs/**"] };
    expect(classifyPaths(settings, excluding, "provider-acceptance", ["docs/a.md", "Docs/a.md"]).ownerGated).toEqual(["docs/a.md"]);
  });
  test("the project procedure and instruction files are gates too", () => {
    const withProcedure = loadLoopSettings(checkout({ ".vh-adlc/loop.yaml": `${settingsText}project_procedure: docs/procedure.md\ninstruction_files: [CONTRIBUTING.md]\n`, "docs/procedure.md": "p\n", "CONTRIBUTING.md": "c\n" }), { overridePath: null });
    const wide = { ...policy, classes: [{ ...policy.classes[0]!, paths: ["**"] }] };
    expect(classifyPaths(withProcedure, wide, "provider-acceptance", ["docs/procedure.md", "CONTRIBUTING.md"]).gate).toEqual(["docs/procedure.md", "CONTRIBUTING.md"]);
  });
  test("an unknown class blocks", () => {
    expect(classifyPaths(settings, policy, "anything", ["internal/a.go"]).blocking).toEqual(["no class named anything"]);
  });
});

/** main holds the policy; a feature branch changes `files`. */
function repo(files: Record<string, string>, policy = settingsText) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-merge-repo-")));
  made.push(root);
  git(root, "init", "-q", "-b", "main");
  write(root, { ".vh-adlc/loop.yaml": policy, "internal/provider.go": "package p\n", "README.md": "r\n" });
  commitAll(root, "base");
  git(root, "switch", "-q", "-c", "feat/x");
  write(root, files);
  const head = commitAll(root, "change");
  return { root, head };
}

describe("merge eligibility at the exact head", () => {
  test("a provider change inside its class with passing checks is eligible", async () => {
    const { root, head } = repo({ "internal/resource_team.go": "package p\n" });
    const result = await mergeEligibility(root, { base: "main", head, className: "provider-acceptance" });
    expect(result.eligible).toBe(true);
    expect(result.results.map(r => [r.name, r.state, r.commit])).toEqual([["unit", "passed", head], ["acceptance", "passed", head]]);
    expect(result.semantic_checks.length).toBeGreaterThan(0);
  });

  test("a failing acceptance check leaves the merge with the owner", async () => {
    const { root, head } = repo({ "internal/fail": "x\n" });
    const result = await mergeEligibility(root, { base: "main", head, className: "provider-acceptance" });
    expect(result.eligible).toBe(false);
    expect(result.blocking).toEqual(["rung acceptance: failed"]);
  });

  test("a written-procedure rung counts only through its record", async () => {
    const { root, head } = repo({ "docs/specs/feature.md": "verdicts\n" });
    expect((await mergeEligibility(root, { base: "main", head, className: "follow-up-verdicts" })).blocking).toEqual(["rung docs-check: not run"]);
    const recorded = await mergeEligibility(root, { base: "main", head, className: "follow-up-verdicts", records: new Map([["docs-check", { state: "passed", reason: "recorded: checker exit 0" }]]) });
    expect(recorded.eligible).toBe(true);
  });

  test("the policy comes from the default branch, so a PR cannot opt itself in", async () => {
    const { root, head } = repo({ ".vh-adlc/loop.yaml": settingsText, "internal/a.go": "package p\n" }, `schema_version: 1\n${rungs}`);
    const result = await mergeEligibility(root, { base: "main", head, className: "provider-acceptance" });
    expect(result.opted_in).toBe(false);
    expect(result.eligible).toBe(false);
  });

  test("a PR that edits the opt-in is gated", async () => {
    const { root, head } = repo({ ".vh-adlc/loop.yaml": `${settingsText}# widened\n`, "internal/a.go": "package p\n" });
    const result = await mergeEligibility(root, { base: "main", head, className: "provider-acceptance" });
    expect(result.gate_paths).toEqual([".vh-adlc/loop.yaml"]);
    expect(result.results).toEqual([]);
    expect(result.eligible).toBe(false);
  });

  test("a checkout that is not the observed PR head is refused", async () => {
    const { root } = repo({ "internal/a.go": "package p\n" });
    const result = await mergeEligibility(root, { base: "main", head: "main", className: "provider-acceptance" });
    expect(result.blocking).toEqual(["head mismatch"]);
  });

  test("a shallow clone and one with grafts are refused, since their merge base can be another", async () => {
    const { root, head } = repo({ "internal/a.go": "package p\n" });
    const shallow = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-merge-shallow-")));
    made.push(shallow);
    git(shallow, "clone", "-q", "--depth", "1", "--no-single-branch", `file://${root}`, ".");
    expect((await mergeEligibility(shallow, { base: "origin/main", head, className: "provider-acceptance" })).blocking).toEqual(["incomplete history"]);
    write(root, { ".git/info/grafts": `${head}\n` });
    expect((await mergeEligibility(root, { base: "main", head, className: "provider-acceptance" })).blocking).toEqual(["incomplete history"]);
  });

  test("a recorded procedure does not count after a rung that left files behind", async () => {
    const settings = settingsText.replace('command: "true"', 'command: "echo x > junit.xml"').replace("rungs: [docs-check]", "rungs: [unit, docs-check]");
    const root = checkout({ ".vh-adlc/loop.yaml": settings, "docs/specs/f.md": "a\n" });
    git(root, "init", "-q", "-b", "main"); commitAll(root, "base");
    git(root, "switch", "-q", "-c", "feat/x"); write(root, { "docs/specs/f.md": "b\n" });
    const head = commitAll(root, "change");
    const result = await mergeEligibility(root, { base: "main", head, className: "follow-up-verdicts", records: new Map([["docs-check", { state: "passed", reason: "recorded: ok" }]]) });
    expect(result.eligible).toBe(false);
    expect(result.results.map(item => [item.name, item.state])).toEqual([["unit", "not run"], ["docs-check", "not run"]]);
  });

  test("uncommitted changes are refused, since they are not what merges", async () => {
    const { root, head } = repo({ "internal/a.go": "package p\n" });
    write(root, { "internal/b.go": "package p\n" });
    const result = await mergeEligibility(root, { base: "main", head, className: "provider-acceptance" });
    expect(result.blocking).toEqual(["uncommitted changes"]);
  });
});

describe("links and submodules in a PR", () => {
  const every = settingsText.replace('paths: ["internal/**", "docs/resources/**", "go.mod", "go.sum"]', 'paths: ["**"]');
  /** Puts a submodule at `path`, checked out at a new commit of its own, so the working tree stays clean. */
  function submodule(root: string, path = "vendor/x") {
    const at = join(root, path);
    mkdirSync(at, { recursive: true });
    git(at, "init", "-q"); git(at, "commit", "-q", "--allow-empty", "-m", "s");
    git(root, "update-index", "--add", "--cacheinfo", `160000,${git(at, "rev-parse", "HEAD")},${path}`);
  }
  /** A default branch that holds a link, a submodule, a gate file and some directories. */
  function links() {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-merge-links-")));
    made.push(root);
    git(root, "init", "-q", "-b", "main");
    write(root, { ".vh-adlc/loop.yaml": every, ".claude/settings.json": "{}\n", "docs/a.md": "a\n", "other/a.md": "o\n", "lib/x.ts": "x\n" });
    symlinkSync("docs", join(root, "manual"));
    submodule(root, "vendor/held");
    commitAll(root, "base");
    git(root, "switch", "-q", "-c", "feat/x");
    return root;
  }
  async function decision(root: string) {
    const { eligible, gate_paths, blocking } = await mergeEligibility(root, { base: "main", head: git(root, "rev-parse", "HEAD"), className: "provider-acceptance" });
    return { eligible, gate_paths, blocking };
  }
  async function pr(change: (root: string) => void) { const root = links(); change(root); commitAll(root, "change"); return decision(root); }
  const needs = (...paths: string[]) => ({ eligible: false, gate_paths: paths, blocking: paths.map(path => `link or submodule ${path}`) });
  test("a new link needs the owner, and so does one that takes the place of a file or a directory", async () => {
    expect(await pr(root => symlinkSync("docs", join(root, "guide")))).toEqual(needs("guide"));
    expect(await pr(root => { rmSync(join(root, "lib/x.ts")); symlinkSync("../docs/a.md", join(root, "lib/x.ts")); })).toEqual(needs("lib/x.ts"));
    expect(await pr(root => { rmSync(join(root, "docs"), { recursive: true }); symlinkSync("other", join(root, "docs")); })).toEqual(needs("docs"));
  });
  test("a link that is renamed, points elsewhere, is removed or becomes a file needs the owner", async () => {
    expect(await pr(root => renameSync(join(root, "manual"), join(root, "handbook")))).toEqual(needs("handbook", "manual"));
    expect(await pr(root => { rmSync(join(root, "manual")); symlinkSync("other", join(root, "manual")); })).toEqual(needs("manual"));
    expect(await pr(root => rmSync(join(root, "manual")))).toEqual(needs("manual"));
    expect(await pr(root => { rmSync(join(root, "manual")); write(root, { manual: "text\n" }); })).toEqual(needs("manual"));
  });
  test("a submodule that is new, moves to another commit, is removed or becomes a file needs the owner", async () => {
    expect(await pr(root => submodule(root))).toEqual(needs("vendor/x"));
    expect(await pr(root => { git(join(root, "vendor/held"), "commit", "-q", "--allow-empty", "-m", "next"); })).toEqual(needs("vendor/held"));
    expect(await pr(root => rmSync(join(root, "vendor/held"), { recursive: true }))).toEqual(needs("vendor/held"));
    expect(await pr(root => { rmSync(join(root, "vendor/held"), { recursive: true }); write(root, { "vendor/held": "text\n" }); })).toEqual(needs("vendor/held"));
  });
  test("a directory of gate files replaced by a plain file is caught through the files it loses", async () => {
    expect(await pr(root => { rmSync(join(root, ".claude"), { recursive: true }); writeFileSync(join(root, ".claude"), "x"); })).toEqual({ eligible: false, gate_paths: [".claude/settings.json"], blocking: ["gate path .claude/settings.json"] });
  });
  test("ordinary changes stay ordinary beside a link and a submodule the PR leaves alone", async () => {
    expect(await pr(root => write(root, { "docs/a.md": "b\n", "lib/y.ts": "y\n" }))).toEqual({ eligible: true, gate_paths: [], blocking: [] });
  });
  test("the decision is the same whatever Git settings the repository or its .gitmodules hold", async () => {
    const ignoring = links();
    submodule(ignoring); write(ignoring, { "docs/a.md": "b\n" }); commitAll(ignoring, "change");
    git(ignoring, "config", "diff.ignoreSubmodules", "all");
    expect(await decision(ignoring)).toEqual(needs("vendor/x"));

    const declared = links();
    git(declared, "switch", "-q", "main");
    write(declared, { ".gitmodules": '[submodule "x"]\n\tpath = vendor/x\n\turl = ./x\n\tignore = all\n' }); commitAll(declared, "declare");
    git(declared, "switch", "-q", "-C", "feat/x");
    submodule(declared); write(declared, { "docs/a.md": "b\n" }); commitAll(declared, "change");
    expect(await decision(declared)).toEqual(needs("vendor/x"));
  });
  test("every changed path is listed from the root, in a directory with diff.relative set too", () => {
    const root = links(), lib = join(root, "lib");
    symlinkSync("docs", join(root, "guide")); write(root, { "lib/x.ts": "y\n" }); commitAll(root, "change");
    git(root, "config", "diff.relative", "true");
    expect(mergePaths(lib, "main", "HEAD")).toEqual({ paths: ["guide", "lib/x.ts"], links: ["guide"] });
  });
  test("a replacement object does not change the decision", async () => {
    const root = links();
    symlinkSync("docs", join(root, "guide")); write(root, { "docs/a.md": "b\n" }); commitAll(root, "change");
    const tree = git(root, "rev-parse", "HEAD^{tree}");
    git(root, "rm", "-q", "--cached", "guide");
    const without = git(root, "write-tree");
    git(root, "read-tree", tree);
    git(root, "replace", tree, without);
    // With the replacement in force Git compares the checkout with the other tree, so only the index can keep it clean.
    writeFileSync(join(root, ".git/info/exclude"), "guide\n");
    git(root, "read-tree", without);
    expect(git(root, "status", "--porcelain")).toBe("");
    expect(await decision(root)).toEqual(needs("guide"));
  });
  test("a change that shows against only one of several merge bases needs the owner", async () => {
    const root = links();
    symlinkSync("docs", join(root, "guide")); write(root, { "AGENTS.md": "a\n" });
    const a = commitAll(root, "a");
    git(root, "switch", "-q", "main"); write(root, { "GEMINI.md": "b\n" });
    const b = commitAll(root, "b");
    // Each side merges the other, and main takes all three out again. Against a only GEMINI.md shows, against b only the others.
    git(root, "merge", "-q", "--no-edit", a);
    for (const path of ["guide", "AGENTS.md", "GEMINI.md"]) rmSync(join(root, path));
    commitAll(root, "undo");
    git(root, "switch", "-q", "feat/x"); git(root, "merge", "-q", "--no-edit", b);
    write(root, { "lib/x.ts": "z\n" }); commitAll(root, "change");
    expect(git(root, "merge-base", "--all", "main", "HEAD").split("\n").sort()).toEqual([a, b].sort());
    const { eligible, gate_paths } = await decision(root);
    expect([eligible, gate_paths.sort()]).toEqual([false, ["AGENTS.md", "GEMINI.md", "guide"]]);
  });
});

describe("a saved pass at the merge", () => {
  const CLI = join(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");
  /** The unit rung counts its starts in `counter` and passes unless `fail` exists beside it. */
  function setup() {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-merge-saved-"))); made.push(dir);
    const counter = join(dir, "starts"), fail = join(dir, "fail");
    const command = `echo x >> ${counter}; test ! -e ${fail}`;
    const policy = settingsText.replace('command: "true"\n', `command: ${JSON.stringify(command)}\n    inputs: { paths: ["**"], except: ["docs/**"], commands: ["echo 1"] }\n`);
    const { root, head } = repo({ "internal/a.go": "package p\n" }, policy);
    const unit = () => loadLoopSettings(root, { overridePath: null }).verification_rungs.find(rung => rung.name === "unit")!;
    return { root, head, fail, unit, starts: () => existsSync(counter) ? readFileSync(counter, "utf8").length / 2 : 0, saved: () => readdirSync(join(root, ".git/vh-adlc/passes")) };
  }
  const check = (root: string, head: string, again = false) => mergeEligibility(root, { base: "main", head, className: "provider-acceptance", again });

  test("it counts for a later head with the same inputs, and the reason names the rung, commit and date", async () => {
    const { root, head, unit, starts } = setup();
    await runRungs(root, [unit()]);
    write(root, { "docs/resources/a.md": "a\n" });
    const later = commitAll(root, "a document"), result = await check(root, later);
    expect(result).toMatchObject({ eligible: true, blocking: [], results: [{ name: "unit", state: "passed", commit: later, reused: { commit: head } }, { name: "acceptance", reason: "exit 0" }], inputs: { reading_ms: expect.any(Number) } });
    expect(result.reason).toMatch(new RegExp(`reused: unit \\(ran at ${head.slice(0, 7)} on \\d{4}-\\d\\d-\\d\\dT`));
    expect(result.reason).not.toContain("passed at this head");
    expect(starts()).toBe(1);
  });

  test("without one the check runs, and the reason is as before", async () => {
    const { root, head, starts } = setup(), result = await check(root, head);
    expect(result.reason).toBe("every changed path is inside the class and every named check passed at this head; confirm the semantic checks before merging");
    expect(starts()).toBe(1);
  });

  test("one that the branch saved under a weaker rung does not count", async () => {
    const { root, head, fail, unit, starts } = setup();
    await runRungs(root, [{ ...unit(), command: "true" }]);
    await runRungs(root, [{ ...unit(), inputs: { ...unit().inputs!, except: ["internal/**"] } }]);
    writeFileSync(fail, "");
    expect(await check(root, head)).toMatchObject({ eligible: false, blocking: ["rung unit: failed"] });
    expect(starts()).toBe(2);
  });

  test("one for bytes that are not those of the PR head does not count, although Git reports a clean worktree", async () => {
    const { root, head, unit, starts } = setup();
    git(root, "update-index", "--assume-unchanged", "internal/a.go"); write(root, { "internal/a.go": "package q\n" });
    await runRungs(root, [unit()]);
    expect(git(root, "status", "--porcelain")).toBe("");
    const result = await check(root, head);
    expect(result).toMatchObject({ eligible: false, results: [{ name: "unit", state: "not run", off_commit: true }, { name: "acceptance", state: "not run" }] });
    expect(result.results[0]!.reason).toContain("internal/a.go");
    expect(starts()).toBe(1);
  });

  test("one earned under a longer time limit does not count", async () => {
    const { root, head, unit, starts } = setup();
    await runRungs(root, [unit()]);
    const result = await mergeEligibility(root, { base: "main", head, className: "provider-acceptance", timeoutMs: 30_000 });
    expect(result.results[0]!.reused).toBeUndefined();
    expect(starts()).toBe(2);
  });

  test("--again true runs the check, and a failure leaves the merge with the owner and no saved pass", async () => {
    const { root, head, fail, unit, starts, saved } = setup();
    await runRungs(root, [unit()]);
    expect((await check(root, head, true)).results[0]!.reused).toBeUndefined();
    expect(starts()).toBe(2);
    writeFileSync(fail, "");
    const run = Bun.spawnSync([process.execPath, CLI, "merge-eligibility", "--repo", root, "--base", "main", "--head", head, "--class", "provider-acceptance", "--again", "true"], { stdout: "pipe", stderr: "pipe" });
    expect(run.exitCode).toBe(3); expect(JSON.parse(run.stdout.toString()).blocking).toEqual(["rung unit: failed"]);
    expect(starts()).toBe(3); expect(saved()).toEqual([]);
  });
});
