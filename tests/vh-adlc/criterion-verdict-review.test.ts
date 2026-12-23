// One advisory spec review and criterion-verdict implementation reviews (docs/specs/criterion-verdict-review.md).
// The binary's gate and next step under the companion convention (AC-03, AC-04), and the plugin's switch on
// that convention (AC-10, AC-11). The convention is fetched from vhco-pro/docs by commit, so this file needs
// network access to GitHub, as the checker already does.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { gitEnv, realBinary } from "./fixtures/build";

// The companion convention: the merge of vhco-pro/docs PR 104, the revision the plugin pins.
export const ADVISORY_DOCS = "5e8e154df41ad3c09f06c8231d8d47ccd7767e92";
// The convention the plugin pinned before this feature, with the open-ended loop.
const OLDER_DOCS = "1fbe501bb9cee3e672fbe698c968fe36d8919f4d";
export const SWITCH = "A spec review is one advisory pass.";

const ROOT = resolve(import.meta.dir, "../..");
const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

function run(cwd: string, home: string, cmd: string[]) {
  const r = Bun.spawnSync(cmd, { cwd, env: gitEnv(home), stdout: "pipe", stderr: "pipe", timeout: 120_000 });
  if (r.exitCode !== 0 && cmd[0] === "git") throw Error(`${cmd.join(" ")}: ${r.stderr.toString()}`);
  return r.stdout.toString().trim();
}

let home = "", binary = "", docs = "";
beforeAll(() => {
  home = realpathSync(mkdtempSync(join(tmpdir(), "vh-cvr-"))); made.push(home);
  binary = realBinary(home);
  docs = join(home, "docs"); mkdirSync(docs);
  run(docs, home, ["git", "init", "-q"]);
  for (const sha of [ADVISORY_DOCS, OLDER_DOCS]) {
    run(docs, home, ["git", "fetch", "-q", "--depth", "1", "https://github.com/vhco-pro/docs", sha]);
    run(docs, home, ["git", "update-ref", `refs/heads/r-${sha.slice(0, 8)}`, sha]);
  }
}, 300_000);

const DOC = "docs/specs/f.md";
const RECORDS = `### R-1

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design
EVIDENCE: The greeting omits the person's name.
PROPOSAL: Print the name after hello.
`;

function feature(o: { status: string; design: string; rows: string[]; records?: string; branch?: string }) {
  return `---
status: ${o.status}
status_description: "A fixture."
issue: null
${o.branch ? `branch: ${o.branch}\n` : ""}goal: "The command greets people."
covers:
  - src/
---

# Plan: F

## Context

The command greets people.

## Scope

The command greets people.

## Design

${o.design}

## Acceptance Criteria

- [ ] AC-01: The command prints a greeting.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | \`src/a.test.ts\` runs the command and reads its output. |

## Tasks

- [ ] T1 \`src/a.ts\` - print the greeting; \`src/a.test.ts\` passes (AC-01)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
${o.rows.join("\n")}
${o.records ? `\n${o.records}` : ""}`;
}

/** A repository with a bare origin, so the binary's freshness check finds the default branch. */
function repo() {
  const root = join(home, `repo-${made.length}`); mkdirSync(root); made.push(root);
  const origin = `${root}.git`; made.push(origin);
  run(home, home, ["git", "init", "-q", "--bare", "-b", "main", origin]);
  run(root, home, ["git", "init", "-q", "-b", "main"]);
  run(root, home, ["git", "remote", "add", "origin", origin]);
  return root;
}
/** Commits the files and publishes main, as a default-branch commit would be. */
function commit(root: string, files: Record<string, string>, message: string): string {
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); }
  run(root, home, ["git", "add", "-A"]); run(root, home, ["git", "commit", "-q", "-m", message]);
  run(root, home, ["git", "push", "-q", "origin", "main"]);
  run(root, home, ["git", "remote", "set-head", "origin", "main"]);
  return run(root, home, ["git", "rev-parse", "HEAD"]);
}
function vh(root: string, docsRevision: string, ...args: string[]) {
  const out = run(root, home, [binary, ...args, "--repo", root, "--plugin-pin", docsRevision, "--docs-source", docs]);
  return JSON.parse(out) as { result: string; data: { line?: string; action?: string; failing?: string[] } };
}

/** X: a draft with no review. Then R-1 at X with a should-fix finding, then Y: a revised Design accepted by the owner. */
function accepted() {
  const root = repo();
  const base = { "AGENTS.md": "Feature documents: docs/specs/\n", "src/a.ts": "export const a = 1;\n" };
  const x = commit(root, { ...base, [DOC]: feature({ status: "draft", design: "The command prints hello.", rows: [] }) }, "draft");
  const reviewRow = `| 2026-12-08 | R-1 | spec | \`${x.slice(0, 8)}\` | m | procedural | 1 should-fix |`;
  commit(root, { [DOC]: feature({ status: "draft", design: "The command prints hello.", rows: [reviewRow], records: RECORDS }) }, "R-1");
  const revised = "The command prints hello and the person's name.";
  const y = commit(root, { [DOC]: feature({ status: "draft", design: revised, rows: [reviewRow], records: RECORDS }) }, "apply R-1");
  const acceptRow = `| 2026-12-08 | R-1 | spec | \`${y.slice(0, 8)}\` | n/a | n/a | accepted by owner |`;
  commit(root, { [DOC]: feature({ status: "draft", design: revised, rows: [reviewRow, acceptRow], records: RECORDS }) }, "accept");
  return { root, x, y, revised, rows: [reviewRow, acceptRow] };
}

describe("the gates under the advisory convention (AC-03)", () => {
  test("a draft with no spec review gets spec review as its next step", () => {
    const root = repo();
    commit(root, { "AGENTS.md": "Feature documents: docs/specs/\n", "src/a.ts": "x\n", [DOC]: feature({ status: "draft", design: "The command prints hello.", rows: [] }) }, "draft");
    expect(vh(root, ADVISORY_DOCS, "next", DOC).data.action).toBe("spec review");
  });

  test("one review at X with a should-fix finding and an acceptance at a later commit Y pass planned", () => {
    const { root } = accepted();
    const gate = vh(root, ADVISORY_DOCS, "gate", "planned", DOC);
    expect(gate.data.line).toContain("pass");
  });

  test("the same document fails planned under the older convention, which wants a fresh review", () => {
    const { root } = accepted();
    const gate = vh(root, OLDER_DOCS, "gate", "planned", DOC);
    expect(gate.data.failing).toContain("spec_review_fresh");
  });
});

describe("drift outside the document stops no gate (AC-04)", () => {
  test("after a covered change, planned and in-progress pass and complete fails only on implementation conditions", () => {
    const { root, revised, rows } = accepted();
    commit(root, { "src/a.ts": "export const a = 2;\n", [DOC]: feature({ status: "planned", design: revised, rows, records: RECORDS }) }, "covered change, planned");
    expect(vh(root, ADVISORY_DOCS, "gate", "planned", DOC).data.line).toContain("pass");
    expect(vh(root, ADVISORY_DOCS, "gate", "in-progress", DOC).data.line).toContain("pass");
    commit(root, { [DOC]: feature({ status: "in-progress", branch: "main", design: revised, rows, records: RECORDS }) }, "in progress");
    const complete = vh(root, ADVISORY_DOCS, "gate", "complete", DOC);
    expect(complete.result).toBe("fail");
    expect(new Set(complete.data.failing)).toEqual(new Set(["all_met", "impl_review_fresh", "impl_review_clean"]));
  });
});

// The plugin's text switch. Each switched file states the new rules after the switch sentence and keeps today's
// rules only after the older-convention marker.
const OLDER = "Under a convention without that sentence";
const SWITCHED: Record<string, { required: string[]; removedKeptOld: string[] }> = {
  "plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md": {
    required: ["never `blocking`", "Accepted limits for this document", "would fail if the criterion broke", "at most five"],
    removedKeptOld: ["Return every finding you can establish"],
  },
  "plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md": {
    required: ["at most one spec review", "disposition", "exactly one more advisory review"],
    removedKeptOld: ["convergence trigger", "drift re-review", "A blocking pass is cleared only by a new independent pass"],
  },
  "plugins/vh-adlc/skills/vh-adlc-review/SKILL.md": {
    required: ["never untick a criterion or start a review", "--recheck", "owner's yes before a third"],
    removedKeptOld: [],
  },
  "plugins/vh-adlc/references/review-protocol.md": {
    required: ["advisory", "--recheck", "The first review covers the whole document. A later one checks the earlier fixes and the diff"],
    removedKeptOld: ["Only a new independent pass clears a blocking pass"],
  },
};
const ORCHESTRATE = "plugins/vh-adlc/references/orchestrate.md";
/** The file with every whitespace run folded to one space, so line wrapping never splits a phrase. */
const folded = (path: string) => readFileSync(join(ROOT, path), "utf8").replace(/\s+/g, " ");

describe("the plugin switches on the advisory convention (AC-10, AC-11)", () => {
  for (const [path, { required, removedKeptOld }] of Object.entries(SWITCHED)) {
    test(`${path} states the one-review rules after the switch and today's only for older conventions`, () => {
      const text = folded(path);
      const at = text.indexOf(SWITCH);
      expect(at).toBeGreaterThanOrEqual(0);
      for (const phrase of required) {
        const found = text.indexOf(phrase, at);
        expect({ phrase, found: found >= 0 }).toEqual({ phrase, found: true });
      }
      const older = text.indexOf(OLDER);
      for (const phrase of removedKeptOld) {
        expect({ phrase, olderMarker: older >= 0 }).toEqual({ phrase, olderMarker: true });
        const first = text.indexOf(phrase);
        expect({ phrase, onlyAfterOlderMarker: first > older }).toEqual({ phrase, onlyAfterOlderMarker: true });
      }
    });
  }

  test("the orchestration reference batches proportionality questions only under an older convention", () => {
    const text = folded(ORCHESTRATE);
    const older = text.indexOf(OLDER), first = text.indexOf("convergence trigger");
    expect(older).toBeGreaterThanOrEqual(0);
    expect(first).toBeGreaterThan(older);
  });
});
