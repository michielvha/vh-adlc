// The scope a spec review after the first receives (docs/specs/proportional-review.md, AC-05): one
// computation both routes share, `bun scripts/loop/cli.ts review-scope`, and the command route's prompt.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { reviewPrompt } from "../../../plugins/vh-adlc/scripts/loop/cli";
import { pagesStub, pathWithYamlReader } from "./pages-stub";

const CLI = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");
const DOC = "docs/specs/f.md";
const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

function git(root: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" } });
  if (run.exitCode !== 0) throw Error(run.stderr.toString());
  return run.stdout.toString().trim();
}
function write(root: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); }
}
function commit(root: string, files: Record<string, string>, message: string) {
  write(root, files); git(root, "add", "-A"); git(root, "commit", "-q", "-m", message);
  return git(root, "rev-parse", "HEAD");
}

const doc = (design: string, rows: string[], records = "") => `---
status: draft
covers:
  - src/
---

# Plan: F

## Scope

The command greets people.

## Design

${design}

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
${rows.join("\n")}
${records}`;
const row = (review: string, sha: string, outcome = "no blocking; 1 should-fix") => `| 2026-11-22 | ${review} | spec | \`${sha.slice(0, 8)}\` | m | procedural | ${outcome} |`;
const RECORD = "\n### R-1\n\nFINDING: F-01\nKIND: judgement\nSEVERITY: should-fix\nWHERE: Design\nEVIDENCE: the greeting omits the name\nPROPOSAL: Say the name.\n";

/** A repository whose first commit is reviewed as R-1, then revised; returns both commits. */
function reviewed(extra: Record<string, string> = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-scope-"))); made.push(root);
  git(root, "init", "-q", "-b", "main");
  const first = commit(root, { [DOC]: doc("The command prints hello.", []), "src/a.ts": "export const a = 1;\n", "AGENTS.md": "# Instructions\n" }, "first");
  return { root, first, extra };
}
function scope(root: string, at: string) {
  const run = Bun.spawnSync([process.execPath, CLI, "review-scope", "--repo", root, "--document", DOC, "--commit", at], { stdout: "pipe", stderr: "pipe", timeout: 60_000 });
  expect(run.stderr.toString()).toBe("");
  return JSON.parse(run.stdout.toString()) as { previous: string; diff: string; full: boolean; reason: string };
}

describe("review-scope", () => {
  test("picks the previous spec review even with an acceptance row after it, and leaves the Review Log out of the diff", () => {
    const { root, first } = reviewed();
    const x = commit(root, { [DOC]: doc("The command prints hello and the person's name.", [row("R-1", first), row("R-1", first, "accepted by owner").replace("| m | procedural |", "| n/a | n/a |")], RECORD) }, "revise");
    const s = scope(root, x);
    expect(s.full).toBe(false);
    expect(s.previous).toBe(first);
    expect(s.diff).toContain("+The command prints hello and the person's name.");
    expect(s.diff).toContain("-The command prints hello.");
    expect(s.diff).not.toContain("R-1");
    expect(s.diff).not.toContain("FINDING");
  });

  test("skips a row whose commit is not an ancestor of the reviewed commit", () => {
    const { root, first } = reviewed();
    git(root, "switch", "-q", "-c", "elsewhere");
    const other = commit(root, { "notes.md": "x\n" }, "elsewhere");
    git(root, "switch", "-q", "main");
    const x = commit(root, { [DOC]: doc("The command prints hello twice.", [row("R-1", first), row("R-2", other)], RECORD) }, "revise");
    const s = scope(root, x);
    expect([s.full, s.previous]).toEqual([false, first]);
  });

  test("takes the highest review number that is an ancestor, whatever the order of the rows", () => {
    const { root, first } = reviewed();
    const second = commit(root, { [DOC]: doc("The command prints hello twice.", [row("R-1", first)], RECORD) }, "second");
    git(root, "switch", "-q", "-c", "elsewhere");
    const other = commit(root, { "notes.md": "x\n" }, "elsewhere");
    git(root, "switch", "-q", "main");
    for (const rows of [
      [row("R-10", second), row("R-9", first)],
      [row("R-9", first), row("R-10", second)],
      [row("R-11", other), row("R-10", second), row("R-9", first)],
      [row(`R-1${"0".repeat(30)}`, second), row("R-99999999999999999999", first)],
    ]) {
      const x = commit(root, { [DOC]: doc("The command prints hello thrice.", rows, RECORD) }, "revise");
      expect(scope(root, x).previous).toBe(second);
    }
  });

  test("reads only the table below the Review Log heading, not a row that text or a stored review quotes", () => {
    const { root, first } = reviewed();
    const second = commit(root, { [DOC]: doc("The command prints hello twice.", [row("R-1", first)], RECORD) }, "second");
    const table = "| Date | Review | Kind | Commit | Model | Isolation | Outcome |\n| --- | --- | --- | --- | --- | --- | --- |\n";
    const quoted = table + row("R-999", first), fence = (text: string) => "```markdown\n" + text + "\n```\n";
    for (const [design, records] of [
      ["Design.", RECORD + quoted + "\n"],
      ["Design.", RECORD + "\n" + fence(quoted)],
      ["Design.", "\nText between.\n\n" + row("R-999", first) + "\n" + RECORD],
      ["Design.\n\n" + quoted, RECORD],
      ["Design.\n\n" + fence("## Review Log\n\n" + quoted), RECORD],
    ]) {
      const x = commit(root, { [DOC]: doc(design, [row("R-1", first), row("R-2", second)], records) }, "revise");
      expect(scope(root, x).previous).toBe(second);
    }
  });

  test("is a full pass with no previous spec review", () => {
    const { root, first } = reviewed();
    const s = scope(root, first);
    expect(s).toMatchObject({ previous: "", diff: "", full: true, reason: "no previous spec review" });
  });

  test("stays scoped and names the file when a covered path changed", () => {
    const { root, first } = reviewed();
    const x = commit(root, { "src/a.ts": "export const a = 2;\n", [DOC]: doc("The command prints hello.", [row("R-1", first)], RECORD) }, "code");
    const s = scope(root, x);
    expect([s.full, s.previous, s.diff]).toEqual([false, first, ""]);
    expect(s.reason).toBe("changed since the previous spec review: src/a.ts");
  });

  for (const bridge of ["AGENTS.md", "CLAUDE.md", ".github/copilot-instructions.md"]) {
    test(`stays scoped and names the file when the docs pin bridge file ${bridge} changed`, () => {
      const { root, first } = reviewed();
      const x = commit(root, { [bridge]: "# Instructions\nRead https://github.com/vhco-pro/docs/blob/0123456789012345678901234567890123456789/AGENTS.md\n", [DOC]: doc("The command prints hello.", [row("R-1", first)], RECORD) }, "pin");
      const s = scope(root, x);
      expect([s.full, s.previous]).toEqual([false, first]);
      expect(s.reason).toContain(bridge);
    });
  }

  test("a change to an uncovered path keeps the pass scoped", () => {
    const { root, first } = reviewed();
    const x = commit(root, { "README.md": "readme\n", [DOC]: doc("The command prints hello loudly.", [row("R-1", first)], RECORD) }, "readme");
    const s = scope(root, x);
    expect([s.full, s.reason]).toEqual([false, ""]);
  });
});

describe("the command route's prompt carries the scope", () => {
  test("reviewPrompt states a scoped pass with its previous commit and diff, and a full pass with its reason", () => {
    const input = { repository: "r", document: DOC, commit: "c", kind: "spec", docsRevision: "x", binary: "b", pluginPin: "p" };
    const scoped = reviewPrompt({ ...input, scope: { previous: "abc123", diff: "+a changed line", full: false, reason: "" } });
    expect(scoped).toContain("Scope: scoped re-review since the previous spec review at abc123");
    expect(scoped).toContain("+a changed line");
    expect(scoped).not.toContain("Covered or pin files");
    const drifted = reviewPrompt({ ...input, scope: { previous: "abc123", diff: "", full: false, reason: "changed since the previous spec review: src/a.ts" } });
    expect(drifted).toContain("Covered or pin files changed since the previous spec review: src/a.ts");
    const full = reviewPrompt({ ...input, scope: { previous: "", diff: "", full: true, reason: "no previous spec review" } });
    expect(full).toContain("Scope: full pass (no previous spec review)");
  });

  test("the review command computes the scope and hands it to the reviewer", () => {
    const { root, first } = reviewed();
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-scope-stub-"))); made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh"), seen = join(stubDir, "prompt.txt");
    writeFileSync(stub, `#!/bin/bash\nprintf '%s' "$2" > ${seen}\ncommit=$(grep -o 'Commit: [0-9a-f]*' <<<"$2" | cut -d' ' -f2)\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    const settings = `schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-test\n    argv: [${stub}, "{model}", "{prompt}"]\n`;
    const x = commit(root, { ".vh-adlc/loop.yaml": settings, [DOC]: doc("The command prints hello and waves.", [row("R-1", first)], RECORD) }, "revise");
    const pages = pagesStub("abc");
    made.push(pages.dir);
    const run = Bun.spawnSync([process.execPath, CLI, "review", "--repo", root, "--document", DOC, "--commit", x, "--kind", "spec", "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def"],
      { stdout: "pipe", stderr: "pipe", env: { ...process.env, XDG_CONFIG_HOME: join(tmpdir(), "vh-loop-scope-no-override"), ...pages.env, PATH: pathWithYamlReader() }, timeout: 60_000 });
    const outcome = JSON.parse(run.stdout.toString() || "{}");
    if (outcome.records_file) made.push(dirname(outcome.records_file));
    expect({ code: run.exitCode, outcome }, run.stderr.toString()).toMatchObject({ code: 0, outcome: { status: "ready" } });
    const prompt = readFileSync(seen, "utf8");
    expect(prompt).toContain(`Scope: scoped re-review since the previous spec review at ${first}`);
    expect(prompt).toContain("+The command prints hello and waves.");
  });
});

// The accepted limits a spec review receives and does not raise again (docs/specs/criterion-verdict-review.md, AC-01).
const limitedDoc = (scope: string, deferred: string | null) => `---
status: draft
covers:
  - src/
---

# Plan: F

## Scope

${scope}

## Design

The command prints hello.
${deferred === null ? "" : `
## Deferred

${deferred}
`}
## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
`;

type Limits = { scope: string[]; deferred: string };

describe("review-scope carries the accepted limits", () => {
  const SCOPE = `The command greets people.

Not handled: a name longer than the terminal is cut short, because
wrapping it would need the terminal's width (R-1 F-02).

- Greets in English.
- Not handled: greetings in other languages, because no translator exists (R-2 F-01).`;
  const DEFERRED = "- D-01: Greeting by nickname. From: owner cut on 2026-12-01. Verdict: pending.\n- D-02: Colour output. From: author cut. Verdict: pending.";

  function at(scopeText: string, deferred: string | null) {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-limits-"))); made.push(root);
    git(root, "init", "-q", "-b", "main");
    return { root, sha: commit(root, { [DOC]: limitedDoc(scopeText, deferred), "src/a.ts": "export const a = 1;\n" }, "first") };
  }

  test("holds each Scope limit whole, a wrapped paragraph and a list item alike, and the Deferred body", () => {
    const { root, sha } = at(SCOPE, DEFERRED);
    const s = scope(root, sha) as unknown as { limits: Limits };
    expect(s.limits.scope).toEqual([
      "Not handled: a name longer than the terminal is cut short, because wrapping it would need the terminal's width (R-1 F-02).",
      "- Not handled: greetings in other languages, because no translator exists (R-2 F-01).",
    ]);
    expect(s.limits.deferred).toBe(DEFERRED);
  });

  // From R-5 on AC-01: a numbered item right after a limit is its own item, and an indented continuation stays with it.
  test("keeps a limit apart from a following numbered item and keeps an indented continuation, even after a blank line", () => {
    const scopeText = `Not handled: a first limit, because one reason (R-1 F-01).
1. Greets in English.
2. Greets once per call.

- Not handled: a second limit, because
  another reason that wraps (R-1 F-02).

  It continues after a blank line inside the item.
- Greets loudly.`;
    const { root, sha } = at(scopeText, null);
    const s = scope(root, sha) as unknown as { limits: Limits };
    expect(s.limits.scope).toEqual([
      "Not handled: a first limit, because one reason (R-1 F-01).",
      "- Not handled: a second limit, because another reason that wraps (R-1 F-02). It continues after a blank line inside the item.",
    ]);
  });

  // From R-6 on AC-01: nested bullets and a paragraph inside an item stay with it, and a heading joins no limit.
  test("keeps a limit's nested items and inner paragraph, and keeps a heading out of the next limit", () => {
    const scopeText = `Not handled: a first limit, because one reason (R-1 F-01).
1. Greets in English.

- Not handled: a nested limit, because
  - its first sub-point
  - its second sub-point

  and a paragraph inside the item.
- Greets loudly.

### Supported uses
Not handled: a last limit, because a reason (R-2 F-01).`;
    const { root, sha } = at(scopeText, null);
    const s = scope(root, sha) as unknown as { limits: Limits };
    expect(s.limits.scope).toEqual([
      "Not handled: a first limit, because one reason (R-1 F-01).",
      "- Not handled: a nested limit, because - its first sub-point - its second sub-point and a paragraph inside the item.",
      "Not handled: a last limit, because a reason (R-2 F-01).",
    ]);
  });

  // Found by running the parser over docs/specs: consecutive wrapped limits with no blank line between them.
  test("keeps consecutive limits apart when no blank line separates them", () => {
    const scopeText = `The command greets people.
Not handled: a first limit, because a reason that
wraps onto a second line (R-1 F-01).
Not handled: a second limit, because another reason (R-1 F-02).`;
    const { root, sha } = at(scopeText, null);
    const s = scope(root, sha) as unknown as { limits: Limits };
    expect(s.limits.scope).toEqual([
      "Not handled: a first limit, because a reason that wraps onto a second line (R-1 F-01).",
      "Not handled: a second limit, because another reason (R-1 F-02).",
    ]);
  });

  // From R-7 on AC-01: limits nested under a parent item are limits of their own, without their siblings.
  test("keeps limits nested under a parent item apart from the parent and from a supported sibling", () => {
    const scopeText = `- Supported behaviours:
  - Not handled: a first nested limit, because a reason (R-1 F-01).
  - Greets in English.
  - Not handled: a second nested limit, because
    another reason (R-1 F-02).
- Greets loudly.`;
    const { root, sha } = at(scopeText, null);
    const s = scope(root, sha) as unknown as { limits: Limits };
    expect(s.limits.scope).toEqual([
      "- Not handled: a first nested limit, because a reason (R-1 F-01).",
      "- Not handled: a second nested limit, because another reason (R-1 F-02).",
    ]);
  });

  test("is empty when the document has neither", () => {
    const { root, sha } = at("The command greets people.", null);
    const s = scope(root, sha) as unknown as { limits: Limits };
    expect(s.limits).toEqual({ scope: [], deferred: "" });
  });

  test("reviewPrompt puts the limits under one heading, and (none) for an empty list", () => {
    const input = { repository: "r", document: DOC, commit: "c", kind: "spec", docsRevision: "x", binary: "b", pluginPin: "p" };
    const full = { previous: "", diff: "", full: true, reason: "no previous spec review" };
    const withLimits = reviewPrompt({ ...input, scope: { ...full, limits: { scope: ["Not handled: one case, because of a reason (R-1 F-01)."], deferred: "- D-01: Later. From: author cut. Verdict: pending." } } });
    expect(withLimits).toContain("## Accepted limits for this document");
    const block = withLimits.slice(withLimits.indexOf("## Accepted limits for this document"));
    expect(block).toContain("Not handled: one case, because of a reason (R-1 F-01).");
    expect(block).toContain("- D-01: Later. From: author cut. Verdict: pending.");
    const empty = reviewPrompt({ ...input, scope: { ...full, limits: { scope: [], deferred: "" } } });
    expect(empty).toContain("## Accepted limits for this document");
    const emptyBlock = empty.slice(empty.indexOf("## Accepted limits for this document"));
    expect(emptyBlock.match(/\(none\)/g)?.length).toBe(2);
  });
});

// The script reads the Review Log itself, because the binary reads only the working tree and names one review. This
// table holds the two readers together: both must name the same latest spec review, or the script gives a full pass.
describe("review-scope and the vh-adlc binary", () => {
  const HEADER = "| Date | Review | Kind | Commit | Model | Isolation | Outcome |\n", LINE = "| --- | --- | --- | --- | --- | --- | --- |\n";
  const table = (...rows: string[]) => HEADER + LINE + rows.join("\n") + "\n";
  const fence = (text: string) => "```markdown\n" + text + "```\n";
  const stored = (id: string, body = "NO FINDINGS") => `\n### ${id}\n\n${body}\n`;
  type Fixture = { log: string; context?: string; want: "newest" | "full" };
  const cases = (newest: string, old: string, tag: string): Record<string, Fixture> => {
    const both = [row("R-2", old), row("R-12", newest)], wrong = row("R-999", old);
    const acceptance = row("R-13", old, "accepted by owner").replace("| m | procedural |", "| n/a | n/a |");
    return {
      "newest last": { log: "## Review Log\n\n" + table(...both), want: "newest" },
      "newest first": { log: "## Review Log\n\n" + table(...both.toReversed()), want: "newest" },
      "other spacing in the heading": { log: "##  Review Log \n\n" + table(...both), want: "newest" },
      "other spacing in the table": { log: "## Review Log\n\n" + table(...both).replace("| Date | Review |", "|Date|  Review  |").replace("| --- | --- |", "|:--|--:|"), want: "newest" },
      "CRLF line ends": { log: ("## Review Log\n\n" + table(...both)).replaceAll("\n", "\r\n"), want: "newest" },
      "an escaped pipe in a cell": { log: "## Review Log\n\n" + table(...both.map((line) => line.replace("no blocking", "a \\| b"))), want: "newest" },
      "an acceptance with a higher number": { log: "## Review Log\n\n" + table(...both, acceptance), want: "newest" },
      "a header without a separator before the table": { log: "## Review Log\n\n" + HEADER + wrong + "\n\n" + table(...both), want: "newest" },
      "a fenced table before the table": { log: "## Review Log\n\n" + fence(table(wrong)) + "\n" + table(...both), want: "newest" },
      "a row cut off from the table": { log: "## Review Log\n\n" + table(...both) + "\nText.\n\n" + wrong + "\n", want: "newest" },
      "a row quoted in a stored review": { log: "## Review Log\n\n" + table(...both) + stored("R-2", "EVIDENCE: it says\n" + table(wrong)), want: "newest" },
      "a fenced row in a stored review": { log: "## Review Log\n\n" + table(...both) + stored("R-2", fence(table(wrong))), want: "newest" },
      "a fenced Review Log heading before the section": { context: fence("## Review Log\n\n" + table(wrong)), log: "## Review Log\n\n" + table(...both), want: "newest" },
      "a table with the same header before the section": { context: table(wrong), log: "## Review Log\n\n" + table(...both), want: "newest" },
      "a row with an unreadable ID": { log: "## Review Log\n\n" + table(...both, row("R-bad", old)), want: "full" },
      "a row with a cell too many": { log: "## Review Log\n\n" + table(row("R-2", old) + " more |", both[1]), want: "full" },
      "a review number twice": { log: "## Review Log\n\n" + table(...both, row("R-12", old)), want: "full" },
      "a review number twice, written differently": { log: "## Review Log\n\n" + table(...both, row("R-012", old)), want: "full" },
      "a branch name in a Commit cell": { log: "## Review Log\n\n" + table(both[0], both[1].replace(/`[^`]*`/, "`main`")), want: "full" },
      "a backtick inside a Commit cell": { log: "## Review Log\n\n" + table(both[0], both[1].replace(newest.slice(0, 8), newest.slice(0, 4) + "`" + newest.slice(4, 8))), want: "full" },
      "a tag object in a Commit cell": { log: "## Review Log\n\n" + table(both[0], both[1].replace(newest.slice(0, 8), tag)), want: "full" },
      "the heading twice": { log: "## Review Log\n\n" + table(...both) + "\n## Review Log\n\n" + table(wrong), want: "full" },
      "no table": { log: "## Review Log\n\nNone.\n", want: "full" },
    };
  };

  const base = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-readers-"))); made.push(base);
  const source = join(import.meta.dir, "../../..");
  const binary = join(base, "vh-adlc");
  const docs = join(base, "docs"), repo = join(base, "repo"), origin = join(base, "origin");
  const PAGE = "conventions/feature-documents.md";
  let pin = "", old = "", newest = "", tag = "";
  const text = (fixture: { log: string; context?: string }) => {
    const conforming = readFileSync(join(source, "internal/testrepo/testdata/docs/conforming.md"), "utf8");
    return conforming.slice(0, conforming.indexOf("## Review Log")).replace("Why the fixture exists.\n", `Why the fixture exists.\n\n${fixture.context ?? ""}`) + fixture.log;
  };
  beforeAll(() => {
    const build = Bun.spawnSync(["go", "build", "-o", binary, "./cmd/vh-adlc"], { cwd: source, stderr: "pipe" });
    if (build.exitCode !== 0) throw Error(build.stderr.toString());
    for (const dir of [docs, repo, origin]) mkdirSync(dir);
    git(docs, "init", "-q", "-b", "main");
    pin = commit(docs, { [PAGE]: readFileSync(join(source, "internal/testrepo/testdata/docs/feature-documents.md"), "utf8") }, "page");
    git(origin, "init", "-q", "--bare", "-b", "main");
    git(repo, "init", "-q", "-b", "main");
    git(repo, "remote", "add", "origin", origin);
    old = commit(repo, { [DOC]: text({ log: "## Review Log\n\n" + table() }) }, "old");
    newest = commit(repo, { "notes.md": "x\n" }, "newest");
    git(repo, "tag", "-a", "-m", "a tag", "v1");
    tag = git(repo, "rev-parse", "v1");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "remote", "set-head", "origin", "main");
  }, 120_000);

  for (const [name, { want }] of Object.entries(cases("a".repeat(40), "b".repeat(40), "c".repeat(40)))) {
    test(`${name}: ${want === "full" ? "a full pass" : "the same review"}`, () => {
      const fixture = cases(newest, old, tag)[name];
      const x = commit(repo, { [DOC]: text(fixture) }, name);
      const s = scope(repo, x);
      if (want === "full") {
        expect(s).toMatchObject({ previous: "", diff: "", full: true });
        expect(s.reason).toStartWith("the Review Log could not be read with certainty: ");
        return;
      }
      const run = Bun.spawnSync([binary, "fresh", DOC, "--repo", repo, "--plugin-pin", pin, "--docs-source", docs],
        { stdout: "pipe", stderr: "pipe", env: { ...process.env, HOME: base, XDG_CACHE_HOME: join(base, "cache") } });
      const report = JSON.parse(run.stdout.toString());
      expect([report.result, report.data?.spec_review]).toMatchObject(["answered", { review: "R-12", commit: newest.slice(0, 8) }]);
      expect([s.full, s.previous]).toEqual([false, newest]);
      // The diff shows the fixture's own context and nothing of the log.
      expect(s.diff).not.toContain("R-12");
      expect(s.diff).not.toContain(" ## Review Log");
    });
  }

  test("a quoted section heading in a fence is no Scope", () => {
    const x = commit(repo, { [DOC]: text({ context: fence("## Scope\n\nNot handled: an example.\n"), log: "## Review Log\n\n" + table() }) }, "scope");
    expect(JSON.stringify(scope(repo, x))).not.toContain("an example");
  });
});
