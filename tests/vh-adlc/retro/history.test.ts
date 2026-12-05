import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, readdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { candidate, cli, machine, record, report, run, scratchRoots } from "./report";

// Reports are owner-only, as save writes them; history skips any others (R-22 F-05).
// Set per test and restored: a umask left behind changes file modes in every later test of this worker.
let inheritedUmask: number;
beforeEach(() => { inheritedUmask = process.umask(0o077); });
afterEach(() => { process.umask(inheritedUmask); });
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

test("history is read-only: it refuses a folder others can read and skips a report others can read, with a fix hint, changing nothing (R-22 F-05, F-06)", () => {
  const root = scratch.make("history-modes"), dir = join(root, "reports");
  mkdirSync(dir, { mode: 0o700 });
  writeFileSync(join(dir, "2026-10-01T10-00-00Z-aaaaaa.md"), report("Legacy, readable by others."), { mode: 0o644 });
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-bbbbbb.json"), record(), { mode: 0o600 });
  chmodSync(join(dir, "2026-10-01T10-00-00Z-aaaaaa.md"), 0o644);
  const modes = () => [dir, join(dir, "2026-10-01T10-00-00Z-aaaaaa.md"), join(dir, "2026-11-01T10-00-00Z-bbbbbb.json")].map((path) => (statSync(path).mode & 0o777).toString(8));
  const result = history(dir);
  expect(result.candidates.map((item) => item.report)).toEqual(["2026-11-01T10-00-00Z-bbbbbb.json"]);
  expect(result.skipped).toEqual([{ name: "2026-10-01T10-00-00Z-aaaaaa.md", reason: expect.stringContaining("chmod 600") }]);
  expect(modes()).toEqual(["700", "644", "600"]);
  chmodSync(dir, 0o755);
  const refused = run(["history", "--dir", dir]);
  expect(refused.code).not.toBe(0);
  expect(refused.body.status).toBe("error");
  expect(String(refused.body.reason)).toContain("chmod 700");
  expect(modes()).toEqual(["755", "644", "600"]);
});

test.skipIf(process.platform !== "darwin")("history treats an access-control entry that grants others access as not owner-only, and leaves it in place (R-22 F-06)", () => {
  const dir = join(scratch.make("history-acl"), "reports");
  mkdirSync(dir, { mode: 0o700 });
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-bbbbbb.json"), record(), { mode: 0o600 });
  expect(Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read", join(dir, "2026-11-01T10-00-00Z-bbbbbb.json")]).exitCode).toBe(0);
  const result = history(dir);
  expect(result.skipped).toEqual([{ name: "2026-11-01T10-00-00Z-bbbbbb.json", reason: expect.stringContaining("chmod -N") }]);
  const listing = Bun.spawnSync(["/bin/ls", "-le", join(dir, "2026-11-01T10-00-00Z-bbbbbb.json")], { stdout: "pipe" }).stdout.toString();
  expect(listing).toContain("everyone allow read");
});

test("a report folder that is a link to an owner-only folder is read like the folder save wrote to (R-24 F-07)", () => {
  const root = scratch.make("history-link"), target = join(root, "target"), link = join(root, "reports");
  mkdirSync(target, { mode: 0o700 });
  // The link is made as a user's shell makes it, under umask 022, so the link itself is not owner-only.
  const previous = process.umask(0o022);
  try { symlinkSync(target, link); } finally { process.umask(previous); }
  expect(run(["save", "--dir", link], record()).body.status).toBe("saved");
  expect(history(link).candidates.length).toBe(1);
});

test.skipIf(process.platform !== "darwin")("a report folder that is a link to a folder with an access-control entry is refused by save and history alike (R-25 F-02)", () => {
  const root = scratch.make("history-link-acl"), target = join(root, "target"), link = join(root, "reports");
  mkdirSync(target, { mode: 0o700 });
  expect(Bun.spawnSync(["/bin/chmod", "+a", "group:everyone allow list,search,file_inherit,directory_inherit", target]).exitCode).toBe(0);
  symlinkSync(target, link);
  const saved = run(["save", "--dir", link], record()).body;
  expect(saved.status).toBe("unsaved");
  expect(String(saved.reason)).toContain("chmod -N");
  expect(readdirSync(target)).toEqual([]);
  const read = run(["history", "--dir", link]);
  expect(read.code).not.toBe(0);
  expect(JSON.stringify(read.body)).toContain("chmod -N");
});

test("the second-run seeds give P3 three matches under different slugs, so the slug rule is exercised (R-27 F-12)", async () => {
  const { SEEDED_REPORTS } = await import("./fixture/data");
  const dir = join(scratch.make("seeded"), "reports");
  mkdirSync(dir, { mode: 0o700 });
  for (const [name, text] of Object.entries(SEEDED_REPORTS)) writeFileSync(join(dir, name), text, { mode: 0o600 });
  const navigation = (history(dir).candidates as { key: string; category: string; report: string }[]).filter((item) => item.category === "navigation");
  expect(navigation.map((item) => item.report).sort()).toEqual(["2026-11-15T10-00-00Z-d4d4d4.json", "2026-11-21T15-00-00Z-0b0b0b.json", "2026-11-21T15-00-00Z-a1a1a1.md"]);
  expect(new Set(navigation.map((item) => item.key)).size).toBe(3);
});
