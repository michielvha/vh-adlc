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

test("accepts a new plugin only with a readable version of its own", () => {
  repository();
  commit({ "README.md": "one" });
  git("switch", "-qc", "work");
  commit(version("0.1.0"));
  expect(check()).toMatchObject({ code: 0, err: "" });
  expect(check("work")).toMatchObject({ code: 0, err: "" });
  git("rm", "-q", `${PLUGIN}/.claude-plugin/plugin.json`);
  commit({ [`${PLUGIN}/a.md`]: "a" });
  expect(check().code).not.toBe(0);
  expect(check("work").code).not.toBe(0);
});

test.each(["1.3", "1.3.0-rc.1", "1.03.0", "01.3.0", "1.3.00"])("refuses version %s, because only MAJOR.MINOR.PATCH without leading zeroes counts", (own) => {
  branch(own);
  for (const head of [[], ["work"]]) expect(check(...head)).toMatchObject({ code: 1, err: expect.stringContaining(`version ${own}, not MAJOR.MINOR.PATCH`) });
});

test.each(["plugin.json", ".antigravity-plugin/plugin.json"])("a %s beside the Claude manifest must hold the same version", (path) => {
  branch("1.2.10");
  const other = (value: string) => commit({ [`${PLUGIN}/${path}`]: JSON.stringify({ version: value }) });
  other("1.2.8");
  for (const head of [[], ["work"]]) {
    expect(check(...head)).toMatchObject({ code: 1, err: expect.stringContaining(`${PLUGIN} has two versions: 1.2.8 in ${path} and 1.2.10 in .claude-plugin/plugin.json`) });
  }
  other("1.2.10");
  for (const head of [[], ["work"]]) expect(check(...head)).toMatchObject({ code: 0, err: "" });
  commit({ [`${PLUGIN}/${path}`]: "{}" });
  for (const head of [[], ["work"]]) expect(check(...head)).toMatchObject({ code: 1, err: expect.stringContaining(`${PLUGIN}/${path} has no readable version`) });
});

test.each(["plugin.json", ".antigravity-plugin/plugin.json"])("a plugin that has only a %s on the base is not new", (path) => {
  repository();
  commit({ [`${PLUGIN}/${path}`]: JSON.stringify({ version: "2.0.0" }) });
  git("switch", "-qc", "work");
  const all = (value: string) => commit({ ...version(value), [`${PLUGIN}/${path}`]: JSON.stringify({ version: value }) });
  all("1.0.0");
  for (const head of [[], ["work"]]) expect(check(...head)).toMatchObject({ code: 1, err: expect.stringContaining("its version 1.0.0 is not above 2.0.0 on main") });
  all("2.0.1");
  for (const head of [[], ["work"]]) expect(check(...head)).toMatchObject({ code: 0, err: "" });
});

// A lookup that fails prints nothing, which must not read as "no such file" or "no change".
test.each(["rev-parse", "merge-base", "diff", "ls-tree", "show"])("fails when git %s fails", (command) => {
  branch("1.2.10");
  commit({ [`${PLUGIN}/plugin.json`]: JSON.stringify({ version: "1.2.10" }) });
  const bin = mkdtempSync(join(tmpdir(), "plugin-version-git-"));
  try {
    writeFileSync(join(bin, "git"), `#!/bin/sh\n[ "$1" = ${command} ] && exit 42\nexec "${Bun.which("git")}" "$@"\n`, { mode: 0o755 });
    const env = { PATH: `${bin}:${process.env.PATH}` };
    for (const head of [[], ["work"]]) expect(run(["bash", join(scripts, "check-plugin-version.sh"), PLUGIN, "main", ...head], env).code).not.toBe(0);
  } finally { rmSync(bin, { recursive: true, force: true }); }
});

test("the binary lock ignores Go tests and their helper, and follows any other change", () => {
  repository();
  const lock = { "plugins/vh-adlc/vh-adlc.lock.json": JSON.stringify({ version: "1.0.0" }) };
  commit({ ...lock, "internal/feature/main.go": "one", "go.mod": "module demo" });
  git("tag", "v1.0.0");
  commit({ "internal/feature/main_test.go": "test", "internal/testrepo/repo.go": "helper", "internal/testrepo/testdata/page.md": "page" });
  git("tag", "v1.0.1");
  commit({ "internal/feature/main.go": "two" });
  git("tag", "v1.0.2");
  git("reset", "-q", "--hard", "v1.0.1");
  commit({ "cmd/demo/testdata/payload": "a program could embed this" });
  git("tag", "v1.0.3");
  write("bin/gh", "#!/usr/bin/env bash\necho \"download $3\" >&2\nexit 9\n");
  run(["chmod", "+x", "bin/gh"]);
  const locked = (tag: string) => run(["bash", join(scripts, "lock-binary.sh"), tag],
    { PATH: `${join(dir, "bin")}:${process.env.PATH}`, GITHUB_OUTPUT: "" });
  expect(locked("v1.0.1")).toMatchObject({ code: 0, out: "skip: no binary change between v1.0.0 and v1.0.1\n" });
  for (const tag of ["v1.0.2", "v1.0.3"]) expect(locked(tag)).toMatchObject({ code: 9, err: `download ${tag}\n` });
});
