// scripts/release/check-plugin-version.sh keeps two merges from shipping different packages under one version, and
// scripts/release/lock-binary.sh leaves the lock alone when only test files changed.
import { afterEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const scripts = resolve(import.meta.dir, "../../scripts/release");
const PLUGIN = "plugins/demo";
let dir = "";
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run(cmd: string[], env: Record<string, string> = {}) {
  const result = Bun.spawnSync(cmd, { cwd: dir, env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" });
  return { code: result.exitCode, out: result.stdout.toString(), err: result.stderr.toString() };
}
function git(...args: string[]) {
  const result = run(["git", ...args]);
  if (result.code !== 0) throw new Error(`git ${args.join(" ")}: ${result.err}`);
  return result.out.trim();
}
function write(path: string, value: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), value);
}
function commit(files: Record<string, string>) {
  for (const [path, value] of Object.entries(files)) write(path, value);
  git("add", "-A");
  git("commit", "-qm", "fixture");
}
function repository() {
  dir = mkdtempSync(join(tmpdir(), "plugin-version-check-"));
  git("init", "-qb", "main");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@example.com");
}
const version = (value: string) => ({ [`${PLUGIN}/.claude-plugin/plugin.json`]: JSON.stringify({ version: value }) });
const check = (...head: string[]) => run(["bash", join(scripts, "check-plugin-version.sh"), PLUGIN, "main", ...head]);

// A branch from main at 1.2.9 that changes the plugin and sets `own`, while main moves on to `main`.
function branch(own: string, main?: string) {
  repository();
  commit({ ...version("1.2.9"), [`${PLUGIN}/a.md`]: "a", "README.md": "one" });
  git("switch", "-qc", "work");
  commit({ ...version(own), [`${PLUGIN}/a.md`]: "b" });
  if (main) {
    git("switch", "-q", "main");
    commit({ ...version(main), [`${PLUGIN}/other.md`]: "c" });
    git("switch", "-q", "work");
  }
}

test.each([
  ["the same version", "1.2.9", undefined],
  ["a lower version", "1.2.8", undefined],
  ["a number another merge took first, which merges without a conflict", "1.2.10", "1.2.10"],
  ["a number main has passed", "1.2.10", "1.3.0"],
])("refuses a plugin change with %s", (_, own, main) => {
  branch(own, main);
  for (const head of [[], ["work"]]) {
    const result = check(...head);
    expect(result.code).toBe(1);
    expect(result.err).toContain(`${PLUGIN} changed, but its version ${own} is not above ${main ?? "1.2.9"} on main`);
  }
  if (own === main) expect(run(["git", "merge-tree", "--write-tree", "main", "work"]).code).toBe(0);
});

test("accepts a plugin change with a higher version, compared by number and not as text", () => {
  branch("1.2.10");
  expect(check()).toMatchObject({ code: 0, err: "" });
  expect(check("work")).toMatchObject({ code: 0, err: "" });
});

test("accepts a branch that is behind main and did not change the plugin", () => {
  repository();
  commit({ ...version("1.2.9"), "README.md": "one" });
  git("switch", "-qc", "work");
  commit({ "README.md": "two" });
  git("switch", "-q", "main");
  commit(version("1.2.10"));
  git("switch", "-q", "work");
  expect(check()).toMatchObject({ code: 0, err: "" });
  expect(check("work")).toMatchObject({ code: 0, err: "" });
});

test("without a head it also sees uncommitted and untracked plugin files", () => {
  repository();
  commit({ ...version("1.2.9"), [`${PLUGIN}/a.md`]: "a" });
  expect(check().code).toBe(0);
  write(`${PLUGIN}/new.md`, "new");
  expect(check().code).toBe(1);
  rmSync(join(dir, `${PLUGIN}/new.md`));
  write(`${PLUGIN}/a.md`, "edited");
  expect(check().code).toBe(1);
  expect(check("HEAD").code).toBe(0);
});

test("accepts a new plugin, and refuses a version that is not three numbers", () => {
  repository();
  commit({ "README.md": "one" });
  git("switch", "-qc", "work");
  commit(version("0.1.0"));
  expect(check().code).toBe(0);
  rmSync(dir, { recursive: true, force: true });
  branch("1.3");
  expect(check()).toMatchObject({ code: 1, err: expect.stringContaining("not a MAJOR.MINOR.PATCH version") });
});

test("the binary lock ignores test files and still follows a source change", () => {
  repository();
  const lock = { "plugins/vh-adlc/vh-adlc.lock.json": JSON.stringify({ version: "1.0.0" }) };
  commit({ ...lock, "internal/feature/main.go": "one", "go.mod": "module demo" });
  git("tag", "v1.0.0");
  commit({ "internal/feature/main_test.go": "test", "cmd/demo/testdata/golden.json": "{}", "internal/testrepo/repo.go": "helper" });
  git("tag", "v1.0.1");
  commit({ "internal/feature/main.go": "two" });
  git("tag", "v1.0.2");
  write("bin/gh", "#!/usr/bin/env bash\necho \"download $3\" >&2\nexit 9\n");
  run(["chmod", "+x", "bin/gh"]);
  const locked = (tag: string) => run(["bash", join(scripts, "lock-binary.sh"), tag],
    { PATH: `${join(dir, "bin")}:${process.env.PATH}`, GITHUB_OUTPUT: "" });
  expect(locked("v1.0.1")).toMatchObject({ code: 0, out: "skip: no binary change between v1.0.0 and v1.0.1\n" });
  expect(locked("v1.0.2")).toMatchObject({ code: 9, err: "download v1.0.2\n" });
});
