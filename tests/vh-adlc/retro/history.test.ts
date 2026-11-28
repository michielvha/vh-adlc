import { afterEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { candidate, cli, machine, record, report, run, scratchRoots } from "./report";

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

// What history returns for a legacy free-text report: its machine fields only (owner decision "101 b").
const machineOf = (item: Record<string, unknown>) => ({ key: item.key, category: item.category, home_class: item.home_class, severity: item.severity, status: item.status, recurs: item.recurs });

test("an absent or empty folder is a first run", () => {
  const root = scratch.make("history-empty");
  for (const dir of [join(root, "absent"), root]) {
    expect(history(dir)).toEqual({ status: "ok", first_run: true, excluded: [], skipped: [], candidates: [] });
  }
});

test("history returns records and the machine fields of legacy reports, lists excluded and skipped ones, and ignores other files", () => {
  const dir = scratch.make("history");
  const other = machine({ key: "navigation:repository:settings-pointer" });
  const covered = machine({ key: "deterministic-checks:repository:generated-files", category: "deterministic-checks", status: "covered" });
  const legacy = candidate({ key: "tool-economy:repository:large-output", category: "tool-economy", summary: "Legacy prose that is never returned" });
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.json"), record([other, covered]));
  writeFileSync(join(dir, "2026-11-02T10-00-00Z-bbbbbb.json"), record([machine({ key: "tool-economy:vh-adlc:big-output", category: "tool-economy", home_class: "vh-adlc" })]));
  writeFileSync(join(dir, "2026-11-03T10-00-00Z-cccccc.json"), record([machine()], 3));
  writeFileSync(join(dir, "2026-11-04T10-00-00Z-dddddd.json"), "{ not json");
  writeFileSync(join(dir, "2026-10-01T10-00-00Z-eeeeee.md"), report("Legacy report.", [legacy]));
  writeFileSync(join(dir, ".0123456789ab.tmp"), record());
  writeFileSync(join(dir, ".hidden.json"), record());
  writeFileSync(join(dir, "notes.txt"), record());
  mkdirSync(join(dir, "nested.json"));
  const result = history(dir, "2026-11-02T10-00-00Z-bbbbbb.json");
  expect(result.first_run).toBe(false);
  expect(result.excluded).toEqual(["2026-11-02T10-00-00Z-bbbbbb.json"]);
  expect(result.skipped.map((entry) => entry.name)).toEqual(["2026-11-03T10-00-00Z-cccccc.json", "2026-11-04T10-00-00Z-dddddd.json"]);
  expect(result.skipped[0].reason).toContain("newer");
  expect(result.candidates).toEqual([
    { ...machineOf(legacy), report: "2026-10-01T10-00-00Z-eeeeee.md" },
    { ...other, report: "2026-11-01T10-00-00Z-aaaaaa.json" },
    { ...covered, report: "2026-11-01T10-00-00Z-aaaaaa.json" },
  ]);
  expect(JSON.stringify(result)).not.toContain("Legacy prose");
});

test("history never repeats a legacy report's text, its unsafe references or its rejected values (R-21 F-06, F-07)", () => {
  const dir = scratch.make("history-legacy");
  const secret = ["sk-", "Ab1Cd2Ef3Gh4Ij5Kl6Mn7Op8"].join("");
  const valued = candidate({ summary: `Stop pasting api_key=${secret} into commands`, home: `notes ${secret}.md`, recurs: ["2026-09-01T10-00-00Z-aaaaaa.md", `${secret}.md`] });
  writeFileSync(join(dir, "2026-10-01T10-00-00Z-aaaaaa.md"), report("Old.", [valued]));
  writeFileSync(join(dir, "2026-10-02T10-00-00Z-bbbbbb.md"), report("Bad category.", [candidate({ category: secret })]));
  const result = run(["history", "--dir", dir]);
  expect(result.code).toBe(0);
  expect(result.stdout).not.toContain(secret);
  const body = result.body as unknown as History;
  expect(body.candidates).toEqual([{ ...machineOf(valued), recurs: ["2026-09-01T10-00-00Z-aaaaaa.md"], report: "2026-10-01T10-00-00Z-aaaaaa.md" }]);
  expect(body.skipped.map((entry) => entry.name)).toEqual(["2026-10-02T10-00-00Z-bbbbbb.md"]);
});

test("a folder holding only excluded or skipped reports is not a first run", () => {
  const dir = scratch.make("history-only-excluded");
  writeFileSync(join(dir, "2026-11-02T10-00-00Z-bbbbbb.json"), record());
  const result = history(dir, "2026-11-02T10-00-00Z-bbbbbb.json");
  expect(result).toMatchObject({ first_run: false, excluded: ["2026-11-02T10-00-00Z-bbbbbb.json"], candidates: [] });
});

test("a report folder that cannot be read is an error, not a first run (R-10 F-15)", () => {
  const root = scratch.make("history-locked"), locked = join(root, "locked"), dir = join(locked, "reports");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.json"), record());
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
  const saved = inRepo(["save", "--repo", "."], record());
  expect(saved.body.status).toBe("saved");
  expect(String(saved.body.folder).startsWith(join(state, "vh-adlc", "retro") + "/")).toBe(true);
  const read = inRepo(["history", "--repo", "."]);
  expect(read.code).toBe(0);
  expect((read.body.candidates as { report: string }[]).map((item) => item.report)).toEqual([String(saved.body.name)]);
  expect(inRepo(["history", "--repo", ".", "--exclude", String(saved.body.name)]).body.excluded).toEqual([String(saved.body.name)]);
  for (const bad of ["../other.json", "x$(touch PWNED).json", "2026-11-01T10-00-00Z-aaaaaa.json;id", "notes.json"]) {
    const refused = inRepo(["history", "--repo", ".", "--exclude", bad]);
    expect({ bad, code: refused.code === 0 ? 0 : "refused" }).toEqual({ bad, code: "refused" });
  }
});

test("history reads only regular report files and lists linked or dangling entries as skipped (R-8 F-04)", () => {
  const root = scratch.make("history-links"), dir = join(root, "reports"), outside = join(root, "outside.json");
  mkdirSync(dir);
  writeFileSync(outside, record([machine({ key: "navigation:repository:outside" })]));
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.json"), record());
  symlinkSync(outside, join(dir, "2026-11-02T10-00-00Z-bbbbbb.json"));
  symlinkSync(join(root, "missing.json"), join(dir, "2026-11-03T10-00-00Z-cccccc.json"));
  const result = history(dir);
  expect(result.candidates.map((item) => item.report)).toEqual(["2026-11-01T10-00-00Z-aaaaaa.json"]);
  expect(result.skipped.map((entry) => entry.name)).toEqual(["2026-11-02T10-00-00Z-bbbbbb.json", "2026-11-03T10-00-00Z-cccccc.json"]);
  expect(result.first_run).toBe(false);
});

test.skipIf(process.platform !== "darwin")("history makes the report folder and its reports owner-only before reading them (R-21 F-08)", () => {
  const dir = scratch.make("history-acl");
  writeFileSync(join(dir, "2026-10-01T10-00-00Z-aaaaaa.md"), report("Legacy, readable by everyone."));
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-bbbbbb.json"), record());
  for (const path of [dir, join(dir, "2026-10-01T10-00-00Z-aaaaaa.md"), join(dir, "2026-11-01T10-00-00Z-bbbbbb.json")]) {
    expect(Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read", path]).exitCode).toBe(0);
  }
  expect(history(dir).candidates.length).toBe(2);
  const acl = (path: string) => Bun.spawnSync(["/bin/ls", "-lde", path], { stdout: "pipe" }).stdout.toString().split("\n").slice(1).filter((line) => /^\s*\d+:/.test(line));
  for (const path of [dir, join(dir, "2026-10-01T10-00-00Z-aaaaaa.md"), join(dir, "2026-11-01T10-00-00Z-bbbbbb.json")]) {
    expect({ path, acl: acl(path) }).toEqual({ path, acl: [] });
  }
});
