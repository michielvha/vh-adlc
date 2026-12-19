// AC-07 of docs/specs/clean-sibling-leftovers.md: the loop's scratch and container engine rules, the
// maintenance path rule, and the documentation of the siblings section and the --siblings flag.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const flat = (text: string) => text.replace(/\s+/g, " ");

// section returns the text under a heading up to the next heading of the same or a higher level.
function section(text: string, heading: string): string {
  const start = text.indexOf(`\n${heading}\n`);
  expect(start).toBeGreaterThanOrEqual(0);
  const level = heading.match(/^#+/)![0].length;
  const rest = text.slice(start + heading.length + 2);
  const next = rest.search(new RegExp(`\\n#{1,${level}} `));
  return next < 0 ? rest : rest.slice(0, next);
}

const SCRATCH = "Create per-run scratch, work directories, clones and retained review output under the project's temp root from `vh-adlc env`, or under `$TMPDIR`, or `/tmp` when `$TMPDIR` is unset or inside the repository's parent directory; never in the repository's parent directory. The maintenance report candidate worktree is the one exception.";
const ENGINE = "A run that needs a container engine uses the host's existing one and never starts its own daemon, whose root-owned data the user cannot remove and which can change the host's firewall rules.";

test("closeout keeps open work and removes only disposable session-owned resources", () => {
  const cleanup = flat(section(read("plugins/vh-adlc/references/loop.md"), "## Clean up when the session's work is done"));
  expect(cleanup).toContain(SCRATCH);
  expect(cleanup).toContain(ENGINE);
  // No example of scratch a run creates may be a container engine of its own (R-9 F-01).
  expect(cleanup).not.toContain("temporary container engine");
  expect(cleanup).toContain("Remove what this session created and no longer needs");
  expect(cleanup).toContain("Keep what open work still depends on");
  expect(cleanup).toContain("never touch what another session created");
  expect(cleanup).not.toContain("`vh-adlc clean");
  expect(cleanup).toContain("Name what you removed and the space it freed");
  expect(cleanup).toContain("list anything you kept");
  expect(cleanup).toContain("When a retry is dropped, remove only what this session created and no open work needs");
});

test("workstream closeout uses session ownership in both guides", () => {
  const closeout = flat(section(read("docs/concepts/orchestration.md"), "## Close-out"));
  const reference = flat(read("plugins/vh-adlc/references/orchestrate.md"));
  expect(closeout).toContain("the orchestrator removes only what it created and no open work needs");
  expect(closeout).toContain("reports what it removed and kept");
  expect(closeout).not.toContain("`vh-adlc clean");
  const rule = reference.slice(reference.indexOf("After the workstream's last merge"));
  const cleanup = rule.split("## Project procedure section")[0];
  expect(cleanup).toContain("remove only what the orchestrator created and no open work needs");
  expect(cleanup).toContain("Report what it removed and kept");
  expect(cleanup).not.toContain("`vh-adlc clean");
});

test("the maintenance procedure puts run paths where the loop puts scratch", () => {
  expect(flat(read("plugins/vh-adlc/references/maintenance.md"))).toContain(
    "Choose fresh run-specific paths/refs under the location `references/loop.md` names for scratch,");
});

test("the clean reference documents the section, the flag, the kinds, the reasons and the note", () => {
  const reference = flat(read("plugins/vh-adlc/references/clean.md"));
  for (const phrase of ["siblings:", "`--siblings`", "`entries: true`", "`sibling`", "`sibling_entry`", "`siblings-unavailable`",
    "`repository`", "`worktree`", "`git-repository`", "`not-a-directory`", "`changed`", "`needs --siblings`",
    "`temp_root` counts only on the default branch", "An older binary refuses"]) expect(reference).toContain(phrase);
  expect(reference).toContain("Use the same cleanup flags in the dry run and the applied run");
  expect(reference).toContain("apply it with the same authorized flags when the procedure allows");
  expect(reference).toContain("If the dry run has a failing finding, report it and stop");
  expect(reference).not.toContain("at the end of a session's work");
});

// The binary check the guides name. `vh-adlc clean --help` prints only a usage report, so it cannot be the check
// (R-3); an older binary answers the flag with usage.
const CHECK = "`vh-adlc clean --dry-run --siblings`";

test("no guide names --help as the binary check, and each names the --siblings dry run", () => {
  for (const path of ["plugins/vh-adlc/references/clean.md", "plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md", "docs/reference/cli.md", "docs/user-guides/workflows.md"]) {
    const text = flat(read(path));
    expect(text).not.toContain("clean --help");
    expect(text).toContain(CHECK);
  }
});

test("the clean skill, the CLI reference and the workflows guide describe --siblings", () => {
  const skill = flat(read("plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md"));
  expect(skill).toContain("`--siblings`");
  expect(skill).toContain("Add `--siblings` when the user asks for cleanup");
  expect(skill).toContain("If the dry run has a failing finding, report it and stop");
  expect(skill).toContain("Use the same cleanup flags in the dry run and the applied run");
  expect(skill).toContain(CHECK);
  const cli = flat(read("docs/reference/cli.md"));
  expect(cli).toContain("A session passes `--siblings` when you ask for cleanup.");
  for (const phrase of ["`clean [--dry-run] [--older-than <duration>] [--compose] [--kind] [--siblings]`", "`siblings`", "`siblings-unavailable`", "An older binary refuses"]) expect(cli).toContain(phrase);
  const workflows = flat(section(read("docs/user-guides/workflows.md"), "## Host cleanup"));
  expect(workflows).toContain("`--siblings`");
  expect(workflows).toContain("beside the repository");
  expect(workflows).toContain("all eligible matches for that engine");
  expect(workflows).toContain(CHECK);
});

test("the operations guide authorizes engine flags and stops after a failed preview", () => {
  const operation = flat(section(read("docs/reference/operations.md"), "### vh-adlc-clean"));
  expect(operation).toContain("applies with the same cleanup flags only after the dry run answers without a failing finding");
  expect(operation).toContain("Ask for `--compose` or `--kind` by flag");
  expect(operation).toContain("Each flag applies to all eligible matches for that engine");
  expect(operation).not.toContain("name Compose projects or kind clusters");
  expect(operation).toContain("If the dry run has a failing finding, it reports it and stops");
});

test("space-blocked cleanup applies beyond /tmp", () => {
  const skill = flat(read("plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md"));
  const operation = flat(section(read("docs/reference/operations.md"), "### vh-adlc-clean"));
  const intake = flat(read("plugins/vh-adlc/references/lifecycle.md"));
  expect(intake).toContain("Host cleanup, or a session blocked on space");
  expect(intake).not.toContain("a session blocked by a full `/tmp`");
  for (const guide of [skill, operation]) {
    expect(guide).toContain("the session is blocked on space");
    expect(guide).not.toContain("because `/tmp` is full");
  }
});

test("terminal fallback preserves the authorized preview and stop condition", () => {
  const fallback = flat(section(read("plugins/vh-adlc/references/clean.md"), "## When the binary cannot run"));
  expect(fallback).toContain("Start with `vh-adlc clean --dry-run` in a terminal");
  expect(fallback).toContain("apply only if the preview succeeds without a failing finding");
  expect(fallback).toContain("Use the same authorized cleanup flags in both runs");
  const skill = flat(read("plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md"));
  expect(skill).toContain("For `pid-namespace`, stop automated cleanup and give the user the terminal procedure in `references/clean.md`");
  expect(skill).toContain("The terminal procedure starts with a dry run and applies only after a successful preview with the same authorized flags");
  expect(skill).not.toContain("refuses with `pid-namespace`, give the user the one line");
  expect(fallback).toContain("from the same repository or with the same `--repo`");
  const compatibility = flat(section(read("docs/reference/compatibility.md"), "## Host cleanup"));
  expect(compatibility).toContain("preview in a terminal and apply only after the preview succeeds");
  expect(compatibility).toContain("references/clean.md#when-the-binary-cannot-run");
});

test("an invalid manifest stops cleanup and reports the finding", () => {
  const skill = flat(read("plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md"));
  expect(skill).toContain("If the preview reports `manifest-invalid`, report the manifest finding and stop");
  expect(skill).toContain("If an older binary returns `usage` for an unsupported command or flag");
  expect(skill).not.toContain("or refuses a manifest with a `siblings` section");
});
