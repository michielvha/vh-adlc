import { afterEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { candidate, report, run, scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

type History = {
  status: string; first_run: boolean; excluded: string[];
  skipped: { name: string; reason: string }[]; candidates: (Record<string, unknown> & { report: string })[];
};

function history(dir: string, ...exclude: string[]): History {
  const result = run(["history", "--dir", dir, ...exclude.flatMap((name) => ["--exclude", name])]);
  expect(result.code).toBe(0);
  return result.body as unknown as History;
}

test("an absent or empty folder is a first run", () => {
  const root = scratch.make("history-empty");
  for (const dir of [join(root, "absent"), root]) {
    expect(history(dir)).toEqual({ status: "ok", first_run: true, excluded: [], skipped: [], candidates: [] });
  }
});

test("history returns earlier candidates with their report, lists excluded and skipped reports, and ignores other files", () => {
  const dir = scratch.make("history");
  const other = candidate({ key: "navigation:repository:settings-pointer", summary: "Other session" });
  const covered = candidate({ key: "deterministic-checks:repository:generated-files", category: "deterministic-checks", status: "covered" });
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.md"), report("Other session.", [other, covered]));
  writeFileSync(join(dir, "2026-11-02T10-00-00Z-bbbbbb.md"), report("Saved earlier in this conversation.", [candidate({ key: "tool-economy:vh-adlc:big-output", category: "tool-economy", home_class: "vh-adlc" })]));
  writeFileSync(join(dir, "2026-11-03T10-00-00Z-cccccc.md"), report("Newer format.", [candidate()], 2));
  writeFileSync(join(dir, "2026-11-04T10-00-00Z-dddddd.md"), "# Broken\n\n```retro-report\nformat: 1\ncandidates: [unclosed\n```\n");
  writeFileSync(join(dir, ".0123456789ab.tmp"), report("Left by a killed save."));
  writeFileSync(join(dir, ".hidden.md"), report("Dot-named."));
  writeFileSync(join(dir, "notes.txt"), report("Not a report."));
  mkdirSync(join(dir, "nested.md"));
  const result = history(dir, "2026-11-02T10-00-00Z-bbbbbb.md");
  expect(result.first_run).toBe(false);
  expect(result.excluded).toEqual(["2026-11-02T10-00-00Z-bbbbbb.md"]);
  expect(result.skipped.map((entry) => entry.name)).toEqual(["2026-11-03T10-00-00Z-cccccc.md", "2026-11-04T10-00-00Z-dddddd.md"]);
  expect(result.skipped[0].reason).toContain("format 2");
  expect(result.candidates).toEqual([
    { ...other, report: "2026-11-01T10-00-00Z-aaaaaa.md" },
    { ...covered, report: "2026-11-01T10-00-00Z-aaaaaa.md" },
  ]);
});

test("a folder holding only excluded or skipped reports is not a first run", () => {
  const dir = scratch.make("history-only-excluded");
  writeFileSync(join(dir, "2026-11-02T10-00-00Z-bbbbbb.md"), report("Earlier in this conversation."));
  const result = history(dir, "2026-11-02T10-00-00Z-bbbbbb.md");
  expect(result).toMatchObject({ first_run: false, excluded: ["2026-11-02T10-00-00Z-bbbbbb.md"], candidates: [] });
});

test("every report save writes is read back by history with all its candidates", () => {
  const dir = join(scratch.make("history-roundtrip"), "reports");
  const candidates = [
    candidate(),
    candidate({ key: "review-standards:repository:no-duplicate-helpers", category: "review-standards", home: "docs/procedure.md", severity: "high", status: "recurring", recurs: ["2026-11-01T10-00-00Z-aaaaaa.md"], summary: "Reuse existing helpers" }),
  ];
  const saved = run(["save", "--dir", dir], report("Round trip.", candidates));
  expect(saved.body.status).toBe("saved");
  expect(history(dir).candidates).toEqual(candidates.map((item) => ({ ...item, report: String(saved.body.name) })));
});

test("a report folder that cannot be read is an error, not a first run (R-10 F-15)", () => {
  const root = scratch.make("history-locked"), locked = join(root, "locked"), dir = join(locked, "reports");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.md"), report("Hidden."));
  chmodSync(locked, 0o000);
  try {
    const result = run(["history", "--dir", dir]);
    expect(result.code).not.toBe(0);
    expect(result.body.status).toBe("error");
  } finally {
    chmodSync(locked, 0o700);
  }
});

test("history reads only regular report files and lists linked or dangling entries as skipped (R-8 F-04)", () => {
  const root = scratch.make("history-links"), dir = join(root, "reports"), outside = join(root, "outside.md");
  mkdirSync(dir);
  writeFileSync(outside, report("Outside the report folder.", [candidate({ key: "navigation:repository:outside", summary: "Outside" })]));
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.md"), report("Valid."));
  symlinkSync(outside, join(dir, "2026-11-02T10-00-00Z-bbbbbb.md"));
  symlinkSync(join(root, "missing.md"), join(dir, "2026-11-03T10-00-00Z-cccccc.md"));
  const result = history(dir);
  expect(result.candidates.map((item) => item.report)).toEqual(["2026-11-01T10-00-00Z-aaaaaa.md"]);
  expect(result.skipped.map((entry) => entry.name)).toEqual(["2026-11-02T10-00-00Z-bbbbbb.md", "2026-11-03T10-00-00Z-cccccc.md"]);
  expect(result.first_run).toBe(false);
});
