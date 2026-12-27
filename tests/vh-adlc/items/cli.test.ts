import { afterEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { busy } from "../../../plugins/vh-adlc/scripts/items/host";
import { spawn } from "../../../plugins/vh-adlc/scripts/branches/branches";
import { commit, fixture, git, merge } from "./fixture";

const cli = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/items/cli.ts"), fakeGh = resolve(import.meta.dir, "../branches/fake-gh.ts");
let f: ReturnType<typeof fixture>;
afterEach(() => f.end());

/** The command as an agent runs it: its own process, stand-ins on PATH and a home of its own. */
function setup(settings = "schema_version: 1\nworktrees: ../trees\n") {
  f = fixture();
  mkdirSync(join(f.work, ".vh-adlc")); writeFileSync(join(f.work, ".vh-adlc/items.yaml"), settings); commit(f.work, "settings"); git(f.work, "push", "-q", "origin", "main");
  const bin = join(f.dir, "bin"); mkdirSync(bin);
  writeFileSync(join(bin, "gh"), `#!/bin/sh\nexec "${process.execPath}" "${fakeGh}" "$@"\n`); chmodSync(join(bin, "gh"), 0o755);
  const env = (chat: Record<string, string>) => {
    const { CLAUDE_CODE_SESSION_ID: _a, CODEX_THREAD_ID: _b, ...rest } = process.env;
    return { ...rest, PATH: `${bin}:${process.env.PATH}`, BRANCHES_FIXTURE: join(f.dir, "github.json"), XDG_STATE_HOME: join(f.dir, "xdg"), CLAUDE_CONFIG_DIR: join(f.dir, "claude"), CODEX_HOME: join(f.dir, "codex"), VH_ADLC_MIN_FREE_GIB: "0", VH_ADLC_MAX_USED_PCT: "101", VH_ADLC_MAX_LOAD_PER_CPU: "9999", ...chat };
  };
  return (cwd: string, args: string[], chat: Record<string, string> = { CODEX_THREAD_ID: "boss" }) => {
    const r = Bun.spawnSync(["bun", cli, ...args, "--repository", "acme/demo"], { cwd, env: env(chat), stdout: "pipe", stderr: "pipe" });
    return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
  };
}

test("an item starts and finishes from a Codex chat on a host without Claude Code", () => {
  const run = setup();
  const made = run(f.work, ["start", "one", "--purpose", "fix the login"]);
  expect(made).toMatchObject({ code: 0, err: "" });
  const tree = join(f.dir, "trees/one"); expect(made.out).toContain(tree); expect(existsSync(tree)).toBe(true);
  expect(run(f.work, ["finish", "one"])).toMatchObject({ code: 1 });
  commit(tree, "work"); merge(f.work, "one");
  // Also from inside another worktree of the repository, and by --ready.
  const done = run(f.work, ["finish", "--ready"]);
  expect(done).toMatchObject({ code: 0, err: "" }); expect(done.out).toContain("one"); expect(existsSync(tree)).toBe(false); expect(f.branches()).toEqual(["main"]);
  expect(run(f.work, ["finish", "one"]).out).toContain("no record");
});

test("a finish run inside the worktree it would remove keeps it and says why", () => {
  const run = setup(); run(f.work, ["start", "one", "--purpose", "p"]);
  const tree = join(f.dir, "trees/one"); commit(tree, "work"); merge(f.work, "one");
  const inside = run(tree, ["finish", "one"]);
  expect(inside.code).toBe(1); expect(inside.out).toContain("in use"); expect(existsSync(tree)).toBe(true);
});

test("--here registers the present worktree without making or moving anything", () => {
  const run = setup(), tree = join(f.dir, "mine"); git(f.work, "worktree", "add", "-q", "-b", "mine", tree, "main");
  expect(run(tree, ["start", "mine", "--here", "--purpose", "a preview", "--ends", "word"]).code).toBe(0);
  commit(tree, "work"); merge(f.work, "mine");
  expect(run(f.work, ["finish", "--ready"]).code).toBe(0); expect(existsSync(tree)).toBe(true);
  expect(run(f.work, ["finish", "mine", "--word", "done"], { CLAUDE_CODE_SESSION_ID: "other" }).code).toBe(1);
  expect(run(f.work, ["finish", "mine", "--word", "done"]).code).toBe(0); expect(existsSync(tree)).toBe(false);
  expect(run(f.work, ["start", "main", "--here", "--purpose", "p"]).err).toContain("main checkout");
});

test("wrong use names the mistake and changes nothing", () => {
  const run = setup();
  for (const [args, word] of [[["start", "x"], "purpose"], [["start", "x", "--purpose", "p", "--word", "w"], "--word"], [["finish"], "name"], [["finish", "--ready", "x"], "name"], [["start", "x", "--purpose", "p", "--ends", "never"], "--ends"], [["polish"], "usage"]] as const) {
    const r = run(f.work, [...args]); expect(r.code).toBe(2); expect(r.err).toContain(word);
  }
  expect(run(f.work, ["start", "x", "--purpose", "p"], {}).err).toContain("--chat");
  expect(f.trees()).toEqual([f.work]);
});

test("a repository without the settings file is refused by name", () => {
  const run = setup(); git(f.work, "rm", "-q", ".vh-adlc/items.yaml"); commit(f.work, "off"); git(f.work, "push", "-q", "origin", "main");
  expect(run(f.work, ["start", "x", "--purpose", "p"])).toMatchObject({ code: 2, err: expect.stringContaining(".vh-adlc/items.yaml") });
});

test("a process in a folder, or one started from a file there, uses it", async () => {
  f = fixture(); const dir = realpathSync(f.work);
  const at = Bun.spawn(["sleep", "20"], { cwd: dir }); writeFileSync(join(dir, "s.sh"), "sleep 20; :\n");
  const from = Bun.spawn(["sh", join(dir, "s.sh")], { cwd: "/" });
  await Bun.sleep(200);
  try { const seen = busy(spawn, dir); expect(seen).toContain(at.pid); expect(seen).toContain(from.pid); expect(seen).not.toContain(process.pid); expect(busy(spawn, `${dir}-other`)).toEqual([]); }
  finally { at.kill(); from.kill(); }
});
