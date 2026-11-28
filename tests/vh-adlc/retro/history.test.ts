import { afterEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { candidate, cli, report, run, scratchRoots } from "./report";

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

test("save and history take --repo . and work out the folder themselves; history refuses an excluded name save could not have printed", () => {
  const root = scratch.make("history-repo"), repo = join(root, "repo"), state = join(root, "state");
  mkdirSync(repo);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", XDG_STATE_HOME: state };
  expect(Bun.spawnSync(["git", "-C", repo, "init", "-q"], { env }).exitCode).toBe(0);
  const inRepo = (args: string[], input = "") => {
    const child = Bun.spawnSync([process.execPath, cli, ...args], { cwd: repo, env, stdin: new TextEncoder().encode(input), stdout: "pipe", stderr: "pipe" });
    return { code: child.exitCode, body: JSON.parse(child.stdout.toString()) as Record<string, unknown> };
  };
  const saved = inRepo(["save", "--repo", "."], report("Saved through --repo."));
  expect(saved.body.status).toBe("saved");
  expect(String(saved.body.folder).startsWith(join(state, "vh-adlc", "retro") + "/")).toBe(true);
  const read = inRepo(["history", "--repo", "."]);
  expect(read.code).toBe(0);
  expect((read.body.candidates as { report: string }[]).map((item) => item.report)).toEqual([String(saved.body.name)]);
  expect(inRepo(["history", "--repo", ".", "--exclude", String(saved.body.name)]).body.excluded).toEqual([String(saved.body.name)]);
  for (const bad of ["../other.md", "x$(touch PWNED).md", "2026-11-01T10-00-00Z-aaaaaa.md;id", "notes.md"]) {
    const refused = inRepo(["history", "--repo", ".", "--exclude", bad]);
    expect({ bad, code: refused.code === 0 ? 0 : "refused" }).toEqual({ bad, code: "refused" });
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

test("history redacts candidate text from a report written before the redaction fixes (R-20 F-05)", () => {
  const dir = scratch.make("history-old");
  const secret = ["old", "Api", "Key", "Value", "9Z"].join("");
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.md"), report("Old.", [candidate({ summary: `Stop pasting api_key=${secret} into commands` })]));
  const result = run(["history", "--dir", dir]);
  expect(result.code).toBe(0);
  expect(result.stdout).not.toContain(secret);
  const listed = (result.body.candidates as { summary: string; key: string }[]);
  expect(listed.map((item) => item.key)).toEqual(["navigation:repository:settings-file-pointer"]);
  expect(listed[0].summary).toContain("<REDACTED>");
});
