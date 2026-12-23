// Contract-verified merge: the repository's opt-in, read from the default branch, and the mechanical
// eligibility check that lets a contract-verified PR head merge without a separate owner approval.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { loadLoopSettings } from "../../../plugins/vh-adlc/scripts/loop/settings";
import { classifyPaths, mergeEligibility } from "../../../plugins/vh-adlc/scripts/loop/merge";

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
      ".claude/commands/x.md", "sub/.claude/settings.json", ".claude", ".codex/config.toml", ".cursor/rules/a.mdc", ".gemini/settings.json", ".agents/skills/x/SKILL.md",
      ".githooks/pre-commit", ".husky/pre-push", "CODEOWNERS", ".github/CODEOWNERS", "docs/CODEOWNERS", ".vh-adlc",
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
  test("the directories that hold a gate or owner-gated path are gated themselves, and ordinary files in them are not", () => {
    const parents = [".github", "docs", "guides", "guides/team", "notes", "Docs"];
    expect(classifyPaths(configured(), every, "provider-acceptance", parents).gate).toEqual(parents);
    expect(classifyPaths(configured(), every, "provider-acceptance", ["deploy", "Deploy/live", "ops", "ops/eu/keys"]).ownerGated).toEqual(["deploy", "Deploy/live", "ops", "ops/eu/keys"]);
    expect(classifyPaths(configured(), every, "provider-acceptance", [".github/ISSUE_TEMPLATE/bug.md", "docs/guide.md", "guides/other.md", "guides/team/x.md", "notes/a.md", "Deploy/test/a.yaml", "ops/eu/readme.txt", "sub", "ops/eu"]).blocking).toEqual([]);
  });
  test("an owner-gated pattern with braces protects the directories of every alternative", () => {
    const braces = { ...every, owner_gated_paths: ["{ops,infra/{eu,us}}/live/**"] };
    const paths = ["ops", "ops/live", "ops/live/a", "infra", "infra/eu", "infra/us/live", "infra/us/live/b"];
    expect(classifyPaths(settings, braces, "provider-acceptance", paths).ownerGated).toEqual(paths);
    expect(classifyPaths(settings, braces, "provider-acceptance", ["ops/a", "infra/eu/a", "infra/asia"]).blocking).toEqual([]);
  });
  test.each(["./deploy/**", "/deploy/**", ".//deploy/**", "deploy/", "./deploy/"])("the owner-gated pattern %s protects what is under deploy", pattern => {
    const written = { ...every, owner_gated_paths: [pattern] };
    expect(classifyPaths(settings, written, "provider-acceptance", ["deploy/a/b.yaml", "deploy"]).ownerGated).toEqual(["deploy/a/b.yaml", "deploy"]);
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

  test("uncommitted changes are refused, since they are not what merges", async () => {
    const { root, head } = repo({ "internal/a.go": "package p\n" });
    write(root, { "internal/b.go": "package p\n" });
    const result = await mergeEligibility(root, { base: "main", head, className: "provider-acceptance" });
    expect(result.blocking).toEqual(["uncommitted changes"]);
  });
});
