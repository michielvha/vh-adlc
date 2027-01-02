import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { busy } from "../../../plugins/vh-adlc/scripts/items/host";
import { spawn } from "../../../plugins/vh-adlc/scripts/branches/branches";
import { commit, far, fixture, git, merge } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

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
    return { ...rest, PATH: `${bin}:${process.env.PATH}`, BRANCHES_FIXTURE: join(f.dir, "github.json"), XDG_STATE_HOME: join(f.dir, "xdg"), CLAUDE_CONFIG_DIR: join(f.dir, "claude"), CODEX_HOME: join(f.dir, "codex"), XDG_CONFIG_HOME: join(f.dir, "config"), VH_ADLC_MIN_FREE_GIB: "0", VH_ADLC_MAX_USED_PCT: "101", VH_ADLC_MAX_LOAD_PER_CPU: "9999", ...chat };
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

test("one command starts, shows and finishes items on another host, and names a host that does not answer", () => {
  const run = setup("schema_version: 1\nworktrees: ../trees\nscripts: [db.sh]\nresources:\n  db: { create: sh db.sh up, remove: sh db.sh down }\n");
  writeFileSync(join(f.work, "db.sh"), `[ "$1" = up ] && touch "$HOME/$VH_ADLC_ITEM.db" || rm -f "$HOME/$VH_ADLC_ITEM.db"\n`); commit(f.work, "db"); git(f.work, "push", "-q", "origin", "main");
  const work = far(f), home = join(f.dir, "far"), here = (args: string[]) => run(f.work, args, { CODEX_THREAD_ID: "boss", HOME: f.dir });
  const made = here(["start", "two", "--purpose", "it's \"quoted\" $HOME", "--resource", "db", "--host", "far"]);
  expect(made).toMatchObject({ code: 0, err: "" });
  const tree = join(home, "trees/two"); expect(existsSync(tree)).toBe(true); expect(existsSync(join(home, "two.db"))).toBe(true);
  expect(JSON.parse(readFileSync(join(home, "state/vh-adlc/items/acme-demo/two.json"), "utf8"))).toMatchObject({ owner: "boss", purpose: "it's \"quoted\" $HOME" });
  expect(here(["start", "x", "--purpose", "p", "--host", "off"]).err).toContain("timed out");
  commit(tree, "two"); git(work, "push", "-q", "origin", "two:main");
  const page = here(["status", "--hosts"]).out;
  expect(page).toMatch(/Finished, not cleaned \(1\)\n  far  two/); expect(page).toContain("off  ssh: connect to host off: timed out"); expect(page).toContain("Result: incomplete");
  const done = here(["finish", "--ready", "--hosts"]);
  expect(done.code).toBe(1); expect(done.out).toContain("two: finished"); expect(done.out).toContain("not reached"); expect(existsSync(tree)).toBe(false); expect(existsSync(join(home, "two.db"))).toBe(false);
});

test("after a merge that held branches of two hosts, neither host still lists a branch of the other", () => {
  const run = setup(), work = far(f), here = (args: string[]) => run(f.work, args, { CODEX_THREAD_ID: "boss", HOME: f.dir }), refs = (repo: string) => git(repo, "for-each-ref", "--format=%(refname:lstrip=3)", "refs/remotes/origin").split("\n").filter(r => r !== "HEAD");
  writeFileSync(join(f.dir, "config/vh-adlc/hosts"), "far\n");
  expect(here(["start", "one", "--purpose", "p"]).code).toBe(0); expect(here(["start", "two", "--purpose", "p", "--host", "far"]).code).toBe(0);
  const one = join(f.dir, "trees/one"), two = join(f.dir, "far/trees/two"); commit(one, "one"); commit(two, "two");
  git(one, "push", "-q", "origin", "one"); git(two, "push", "-q", "origin", "two");
  // Somebody else's branch, deleted on GitHub with commits only this host still has.
  git(f.work, "push", "-q", "origin", "one:refs/heads/stranger"); git(work, "fetch", "-q"); git(f.origin, "update-ref", "-d", "refs/heads/stranger");
  git(f.work, "fetch", "-q"); git(one, "merge", "-q", "--no-edit", "origin/two"); merge(f.work, "one");
  expect(refs(f.work)).toContain("two"); expect(refs(work)).toContain("one");
  expect(here(["finish", "--ready", "--hosts"])).toMatchObject({ code: 0, err: "" });
  expect(refs(f.work)).toEqual(["main", "stranger"]); expect(refs(work)).toEqual(["main", "stranger"]);
});

test("status and the adopt list can be read before a repository uses work items; registering cannot", () => {
  const run = setup(); git(f.work, "rm", "-q", ".vh-adlc/items.yaml"); commit(f.work, "off"); git(f.work, "push", "-q", "origin", "main");
  git(f.work, "worktree", "add", "-q", "-b", "old", join(f.dir, "old"), "main");
  expect(run(f.work, ["status", "--short"]).out).toContain("this host  1"); expect(run(f.work, ["status"]).out).toContain("old [old]");
  const list = join(f.dir, "list.json"); expect(run(f.work, ["adopt", "--output", list]).out).toContain("on main: 1");
  expect(run(f.work, ["adopt", "--from", list])).toMatchObject({ code: 2 });
});

test("one list covers all hosts, one decision registers on each, and one word ends several", () => {
  const run = setup(), work = far(f), here = (args: string[]) => run(f.work, args, { CODEX_THREAD_ID: "boss", HOME: f.dir });
  writeFileSync(join(f.dir, "config/vh-adlc/hosts"), "far\n");
  git(f.work, "worktree", "add", "-q", "-b", "a", join(f.dir, "a"), "main"); git(work, "worktree", "add", "-q", "-b", "b", join(f.dir, "far/b"), "origin/main"); git(work, "worktree", "add", "-q", "-b", "c", join(f.dir, "far/c"), "origin/main"); writeFileSync(join(f.dir, "far/c/x"), "");
  const list = join(f.dir, "list.json"); expect(here(["adopt", "--output", list, "--hosts"])).toMatchObject({ code: 0, err: "" });
  const entries = JSON.parse(readFileSync(list, "utf8")) as { name: string; host: string; hints: string[] }[];
  expect(entries.map(e => `${e.host} ${e.name}`)).toEqual(["this host a", "far b", "far c"]); expect(entries[0]!.hints).toContain("same commit on far");
  const done = here(["adopt", "--from", list, "--group", "on main", "--ends", "word", "--purpose", "old"]);
  expect(done).toMatchObject({ code: 0, err: "" }); expect(done.out).toContain("a"); expect(done.out).toContain("b");
  expect(existsSync(join(f.dir, "far/state/vh-adlc/items/acme-demo/b.json"))).toBe(true); expect(existsSync(join(f.dir, "far/state/vh-adlc/items/acme-demo/c.json"))).toBe(false);
  const ended = here(["finish", "a", "b", "--word", "the owner dropped them", "--hosts"]);
  expect(ended).toMatchObject({ code: 0, err: "" }); expect(existsSync(join(f.dir, "a"))).toBe(false); expect(existsSync(join(f.dir, "far/b"))).toBe(false); expect(existsSync(join(f.dir, "far/c"))).toBe(true);
});

test("--help prints the commands, and so does a call without one", () => {
  const run = setup();
  for (const args of [["--help"], ["-h"], ["start", "--help"]]) { const r = run(f.dir, args); expect(r).toMatchObject({ code: 0, err: "" }); expect(r.out).toContain("start NAME --purpose"); }
  expect(run(f.dir, [])).toMatchObject({ code: 2, err: expect.stringContaining("start NAME --purpose") });
});

test("a name with a type prefix makes that branch, and every command takes it", () => {
  const run = setup();
  expect(run(f.work, ["start", "docs/one", "--purpose", "p"])).toMatchObject({ code: 0, err: "" });
  const tree = join(f.dir, "trees/docs-one"); expect(git(tree, "branch", "--show-current")).toBe("docs/one");
  expect(run(f.work, ["start", "docs/one", "--purpose", "p"]).code).toBe(0);
  expect(run(f.work, ["start", "docs-one", "--purpose", "p"]).err).toContain("docs/one");
  expect(run(f.work, ["set", "docs/one", "--purpose", "q"]).out).toContain("docs-one: q");
  expect(run(f.work, ["start", "fix/two", "--purpose", "again", "--replaces", "docs/one"]).code).toBe(0);
  commit(join(f.dir, "trees/fix-two"), "two"); merge(f.work, "fix/two");
  expect(run(f.work, ["finish", "fix/two"])).toMatchObject({ code: 0, err: "" }); expect(f.branches()).toEqual(["main"]);
  // Refused before anything is written down, so nothing is left to clean up.
  git(f.work, "branch", "docs");
  for (const name of ["docs/one", "docs//x", "fix/x.lock"]) expect(run(f.work, ["start", name, "--purpose", "p"]).code).toBe(2);
  expect(run(f.work, ["status", "--json"]).out).toContain('"items":[]');
});

test("adopt says that it does not know existing resources, and registers one that is named", () => {
  const run = setup("schema_version: 1\nworktrees: ../trees\nresources:\n  db: { create: touch \"$VH_ADLC_REPO/../$VH_ADLC_ITEM.db\", remove: rm -f \"$VH_ADLC_REPO/../$VH_ADLC_ITEM.db\" }\n");
  for (const name of ["a", "b"]) git(f.work, "worktree", "add", "-q", "-b", name, join(f.dir, name), "main");
  writeFileSync(join(f.dir, "a.db"), "");
  const list = join(f.dir, "list.json"), decision = ["adopt", "--from", list, "--ends", "word", "--purpose", "old"];
  expect(run(f.work, ["adopt", "--output", list]).out).toContain("which of them have a db");
  expect(run(f.work, [...decision, "--group", "on main", "--resource", "db"]).err).toContain("--names");
  expect(run(f.work, ["adopt", "--from", list, "--resource", "db"]).code).toBe(2);
  expect(run(f.work, [...decision, "--names", "a", "--resource", "nothing"]).out).toContain('no resource "nothing"');
  expect(run(f.work, [...decision, "--names", "a", "--resource", "db"])).toMatchObject({ code: 0, err: "" });
  expect(existsSync(join(f.dir, "a.db"))).toBe(true);
  expect(run(f.work, ["finish", "a", "--word", "dropped"])).toMatchObject({ code: 0, err: "" }); expect(existsSync(join(f.dir, "a.db"))).toBe(false); expect(existsSync(join(f.dir, "a"))).toBe(false);
});

test("adopt and finish work on a busy host, and only an entry with a resource needs free disk", () => {
  const run = setup("schema_version: 1\nworktrees: ../trees\nmax_running: 1\nresources:\n  db: { create: touch \"$VH_ADLC_REPO/../$VH_ADLC_ITEM.db\", remove: rm -f \"$VH_ADLC_REPO/../$VH_ADLC_ITEM.db\" }\n"), work = far(f);
  writeFileSync(join(f.dir, "config/vh-adlc/hosts"), "far\n");
  const at = (env: object) => (cwd: string, ...args: string[]) => run(cwd, args, { CODEX_THREAD_ID: "boss", HOME: f.dir, ...env });
  const busy = at({ VH_ADLC_MAX_LOAD_PER_CPU: "-1" }), full = at({ VH_ADLC_MAX_LOAD_PER_CPU: "-1", VH_ADLC_MIN_FREE_GIB: "99999999" });
  for (const name of ["a", "b", "c"]) git(f.work, "worktree", "add", "-q", "-b", name, join(f.dir, name), "main");
  git(work, "pull", "-q"); git(work, "worktree", "add", "-q", "-b", "d", join(f.dir, "far/d"), "main");
  const list = join(f.dir, "list.json"), decide = (names: string, ...more: string[]) => ["adopt", "--from", list, "--ends", "word", "--purpose", "old", "--names", names, ...more];
  busy(f.work, "adopt", "--output", list, "--hosts");
  expect(full(f.work, ...decide("a"))).toMatchObject({ code: 0, err: "" });
  const refused = full(f.work, ...decide("b,d", "--resource", "db"));
  expect(refused.out.match(/no room for a new resource: blocked [^\n]*GiB free/g)).toHaveLength(2); expect(refused.out).not.toContain("load");
  expect([existsSync(join(f.dir, "b.db")), existsSync(join(f.dir, "far/d.db"))]).toEqual([false, false]);
  expect(busy(f.work, ...decide("b,d", "--resource", "db"))).toMatchObject({ code: 0, err: "" });
  expect([existsSync(join(f.dir, "b.db")), existsSync(join(f.dir, "far/d.db"))]).toEqual([true, true]);
  // New work, and a chat that registers its own worktree, still need room.
  for (const [cwd, ...more] of [[f.work], [join(f.dir, "c"), "--here"]] as const) expect(busy(cwd, "start", "c", ...more, "--purpose", "p").err).toContain("no room for new work: blocked load");
  expect(full(f.work, "finish", "a", "b", "d", "--word", "dropped", "--hosts")).toMatchObject({ code: 0, err: "" });
  for (const gone of ["a", "b", "b.db", "far/d", "far/d.db"]) expect([gone, existsSync(join(f.dir, gone))]).toEqual([gone, false]);
});

test("set gives a registered worktree a test database, also when it is run from inside it", () => {
  const run = setup("schema_version: 1\nworktrees: ../trees\nresources:\n  database:\n    create: touch \"$VH_ADLC_REPO/../made-$VH_ADLC_ITEM\"\n    remove: rm -f \"$VH_ADLC_REPO/../made-$VH_ADLC_ITEM\"\n"), tree = join(f.dir, "mine"), made = join(f.dir, "made-mine");
  git(f.work, "worktree", "add", "-q", "-b", "mine", tree, "main"); expect(run(tree, ["start", "mine", "--here", "--purpose", "p"]).code).toBe(0); expect(existsSync(made)).toBe(false);
  expect(run(tree, ["set", "mine", "--resource", "database"])).toMatchObject({ code: 0, err: "", out: expect.stringContaining("with database") }); expect(existsSync(made)).toBe(true);
  expect(run(tree, ["set", "--take-from", "old", "--word", "yes", "--resource", "database"]).code).toBe(2);
  commit(tree, "work"); merge(f.work, "mine"); expect(run(f.work, ["finish", "--ready"]).code).toBe(0); expect(existsSync(made)).toBe(false); expect(existsSync(tree)).toBe(false);
});

test("an item on another host is held to that host's size or file, and not to this one's", () => {
  const run = setup(), work = far(f), home = join(f.dir, "far"), here = (args: string[]) => run(f.work, args, { CODEX_THREAD_ID: "boss", HOME: f.dir, VH_ADLC_MEMINFO: join(f.dir, "meminfo") });
  // This host is held by its 3 CPUs and the other by its 20 GiB of memory, so a mix of the two gives another number than 5.
  const tool = (name: string, body: string) => { writeFileSync(join(f.dir, "bin", name), `#!/bin/sh\n${body}\n`); chmodSync(join(f.dir, "bin", name), 0o755); };
  tool("getconf", `cat "$HOME/cpus"`); writeFileSync(join(f.dir, "meminfo"), `MemTotal: ${400 * 1024 * 1024} kB\n`);
  writeFileSync(join(f.dir, "cpus"), "3\n"); writeFileSync(join(home, "cpus"), "8\n"); writeFileSync(join(home, "meminfo"), `MemTotal: ${20 * 1024 * 1024} kB\n`);
  mkdirSync(join(home, "claude/sessions"), { recursive: true }); writeFileSync(join(home, "claude/sessions/1.json"), JSON.stringify({ pid: process.pid, sessionId: "w" }));
  let n = 0;
  const go = () => {
    const name = `i${++n}`, r = here(["start", name, "--purpose", "p", "--host", "far"]), record = join(home, `state/vh-adlc/items/acme-demo/${name}.json`);
    if (r.code === 0) writeFileSync(record, JSON.stringify({ ...JSON.parse(readFileSync(record, "utf8")), chats: [{ harness: "claude", id: "w" }] }));
    return r;
  };
  for (let i = 0; i < 5; i++) expect(go()).toMatchObject({ code: 0, err: "" });
  const full = go(); expect(full.code).not.toBe(0); expect(full.err).toContain("at most 5 items run at once, by default (8 CPUs, 20 GiB memory)");
  mkdirSync(join(f.dir, ".config/vh-adlc"), { recursive: true }); writeFileSync(join(f.dir, ".config/vh-adlc/max-running"), "1\n");
  mkdirSync(join(home, ".config/vh-adlc"), { recursive: true }); writeFileSync(join(home, ".config/vh-adlc/max-running"), "6\n");
  expect(go()).toMatchObject({ code: 0, err: "" });
  const again = go(); expect(again.code).not.toBe(0); expect(again.err).toContain("at most 6 items run at once, from ~/.config/vh-adlc/max-running"); expect(existsSync(join(home, "trees/i8"))).toBe(false);
  expect(git(work, "worktree", "list").split("\n")).toHaveLength(7);
});
