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

test("the loop's end-of-work cleanup holds the scratch and engine rules and passes --siblings", () => {
  const cleanup = flat(section(read("plugins/vh-adlc/references/loop.md"), "## Clean up when the session's work is done"));
  expect(cleanup).toContain(SCRATCH);
  expect(cleanup).toContain(ENGINE);
  // No example of scratch a run creates may be a container engine of its own (R-9 F-01).
  expect(cleanup).not.toContain("temporary container engine");
  expect(cleanup).toContain("`vh-adlc clean --dry-run --compose --kind --siblings`");
  expect(cleanup).toContain("`vh-adlc clean --compose --kind --siblings`");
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
  expect(reference).toContain("at the end of a session's work");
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
  expect(skill).toContain("when the user asked for cleanup and at the end of a session's work");
  expect(skill).toContain(CHECK);
  const cli = flat(read("docs/reference/cli.md"));
  expect(cli).toContain("A session passes `--siblings` when you ask for cleanup and at the end of its work.");
  for (const phrase of ["`clean [--dry-run] [--older-than <duration>] [--compose] [--kind] [--siblings]`", "`siblings`", "`siblings-unavailable`", "An older binary refuses"]) expect(cli).toContain(phrase);
  const workflows = flat(section(read("docs/user-guides/workflows.md"), "## Host cleanup"));
  expect(workflows).toContain("`--siblings`");
  expect(workflows).toContain("beside the repository");
  expect(workflows).toContain(CHECK);
});
