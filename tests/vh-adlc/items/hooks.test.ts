import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { finish, finishReady } from "../../../plugins/vh-adlc/scripts/items/finish";
import { items, readItem, writeItem, type Chat } from "../../../plugins/vh-adlc/scripts/items/item";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { both, commit, far, fixture, git, merge, publish, standIn } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

const plugin = resolve(import.meta.dir, "../../../plugins/vh-adlc"), fakeGh = resolve(import.meta.dir, "../branches/fake-gh.ts");
const wired = (JSON.parse(readFileSync(join(plugin, "hooks/hooks.json"), "utf8")) as { hooks: Record<string, { hooks: { command: string }[] }[]> }).hooks;
let f: ReturnType<typeof fixture>, count = 0;
afterEach(async () => { await settle(); f.end(); });

function setup(adopted = true) {
  f = fixture(); f.context.state = join(f.dir, "xdg/vh-adlc/items");
  git(f.work, "remote", "set-head", "origin", "main");
  if (adopted) { mkdirSync(join(f.work, ".vh-adlc")); writeFileSync(join(f.work, ".vh-adlc/items.yaml"), "schema_version: 1\nworktrees: ../trees\n"); commit(f.work, "settings"); git(f.work, "push", "-q", "origin", "main"); }
  const bin = join(f.dir, "bin"); mkdirSync(bin); writeFileSync(join(bin, "gh"), `#!/bin/sh\nexec "${process.execPath}" "${fakeGh}" "$@"\n`); chmodSync(join(bin, "gh"), 0o755);
}
/** The automatic cleanup stays out of every test that does not ask for it. */
const environment = (root = plugin, platform = "none") => ({ ...process.env, HOME: f.dir, CLAUDE_PLUGIN_ROOT: root, PATH: `${join(f.dir, "bin")}:${process.env.PATH}`, BRANCHES_FIXTURE: join(f.dir, "github.json"), XDG_STATE_HOME: join(f.dir, "xdg"), XDG_CONFIG_HOME: join(f.dir, "config"), CLAUDE_CONFIG_DIR: join(f.dir, "claude"), CODEX_HOME: join(f.dir, "codex"), VH_ADLC_ITEMS_PLATFORM: platform });
/** Runs the command that the plugin registers for an event, as a harness does. */
function hook(event: string, input: Record<string, unknown> = {}, chat = "owner-chat", env: Record<string, string | undefined> = environment()) {
  const command = wired[event]![0]!.hooks[0]!.command, began = performance.now();
  const r = Bun.spawnSync(["sh", "-c", command], {
    stdin: Buffer.from(JSON.stringify({ session_id: chat, transcript_path: `/x/${chat}.jsonl`, cwd: f.work, hook_event_name: event, ...input })), stdout: "pipe", stderr: "pipe", env,
  });
  const out = r.stdout.toString();
  return { ms: performance.now() - began, code: r.exitCode, out, json: out ? JSON.parse(out) as { decision?: string; reason?: string; hookSpecificOutput?: { additionalContext: string } } : undefined, err: r.stderr.toString() };
}
const until = async (done: () => boolean) => { for (let i = 0; i < 300 && !done(); i++) await Bun.sleep(100); expect(done()).toBe(true); };
/** Waits for a background finish, so that it does not outlive its folder. */
const settle = async () => { const folder = f.context.state; for (let i = 0; i < 300 && existsSync(folder) && readdirSync(folder).some(n => n.endsWith(".running") || n === "auto-clean.lock"); i++) await Bun.sleep(100); };
const silent = { code: 0, out: "", err: "" };
const begin = (name: string, extra = {}) => { const item = start(f.context, { name, purpose: `why ${name}`, ...extra }); commit(item.worktree!, `${name}-${++count}`); return item; };

test("the responsible chat is refused once with the exact command, and then can end", () => {
  setup(); begin("one"); merge(f.work, "one");
  expect(hook("Stop", {}, "stranger")).toMatchObject(silent);
  const refused = hook("Stop"); expect(refused).toMatchObject({ code: 0, json: { decision: "block" } });
  expect(refused.json!.reason).toContain("finish one"); expect(refused.json!.reason).toContain("scripts/items/cli.ts");
  expect(hook("Stop", { stop_hook_active: true })).toMatchObject(silent);
  // A reminder, not a loop: the same finished work is not brought up again on every turn.
  expect(hook("Stop")).toMatchObject(silent);
  expect(finish(f.context, "one").complete).toBe(true); expect(hook("Stop")).toMatchObject(silent);
});

test("a chat is not refused for work that is open, waits for a word, or that it cannot finish itself", () => {
  setup(); begin("open"); begin("word", { ends: "word" }); merge(f.work, "word"); expect(hook("Stop")).toMatchObject(silent);
  begin("theirs", { chats: [{ harness: "claude", id: "worker" }] }); merge(f.work, "theirs");
  mkdirSync(join(f.dir, "claude/sessions"), { recursive: true }); writeFileSync(join(f.dir, "claude/sessions/1.json"), JSON.stringify({ pid: process.pid, sessionId: "worker" }));
  expect(hook("Stop", {}, "worker")).toMatchObject(silent);
  expect(hook("Stop").json!.reason).toContain("worker");
});

test("an archived chat is asked for by its ID", () => {
  setup(); begin("one", { chats: [{ harness: "claude", id: "c1" }] }); merge(f.work, "one"); finish(f.context, "one");
  expect(hook("Stop").json!.reason).toContain("finish --archived c1");
});

test("after a merge in the browser, an open chat cleans up when its next turn ends", async () => {
  setup(); const one = begin("one"), other = begin("other"); writeItem(f.context, { ...readItem(f.context, "other")!, owner: "somebody-else" });
  // Merged on GitHub: this host has not fetched it, and the chat ran only other tools.
  const away = join(f.dir, "away"); git(f.dir, "clone", "-q", f.origin, away); git(f.work, "push", "-q", "origin", "one", "other");
  git(away, "fetch", "-q"); git(away, "merge", "-q", "--no-ff", "-m", "m", "origin/one", "origin/other"); git(away, "push", "-q", "origin", "HEAD:main");
  expect(hook("PostToolUse", { tool_name: "Bash", tool_input: { command: "ls" } })).toMatchObject(silent); expect(existsSync(one.worktree!)).toBe(true);
  expect(hook("Stop")).toMatchObject(silent);
  await until(() => !existsSync(one.worktree!) && !readItem(f.context, "one")); expect(existsSync(other.worktree!)).toBe(true);
});

test("a merge or a push by the responsible chat, and a start of one of its chats, clean up in the background", async () => {
  setup();
  for (const [event, input] of [["PostToolUse", { tool_name: "Bash", tool_input: { command: "cd x && gh pr merge 5 --merge" } }], ["PostToolUse", { tool_name: "Bash", tool_input: { command: "git -C /x push origin main" } }], ["SessionStart", { source: "startup" }]] as const) {
    const one = begin("one"); merge(f.work, "one");
    expect(hook(event, input, "stranger")).toMatchObject(silent); expect(hook(event, input)).toMatchObject(silent);
    await until(() => !existsSync(one.worktree!) && !readItem(f.context, "one")); await settle();
  }
});

test("no hook removes an item that ends by a word or a worktree nobody registered, also when both are merged", async () => {
  setup(); const word = begin("reserve", { ends: "word" }), path = join(f.dir, "stranger");
  git(f.work, "worktree", "add", "-q", "-b", "stranger", path, "main"); commit(path, "stranger"); merge(f.work, "reserve"); merge(f.work, "stranger");
  for (const [event, input] of [["PostToolUse", { tool_name: "Bash", tool_input: { command: "git push" } }], ["Stop", {}], ["SessionStart", {}]] as const) {
    // A normal item in the same run shows that the background finish did its work.
    const one = begin("one", { base: "main" }); merge(f.work, "one"); if (event === "Stop") writeItem(f.context, { ...readItem(f.context, "one")!, reminded: one.start });
    expect(hook(event, input)).toMatchObject(silent);
    await until(() => !readItem(f.context, "one")); await settle();
    expect(existsSync(word.worktree!)).toBe(true); expect(readItem(f.context, "reserve")).toBeDefined(); expect(existsSync(path)).toBe(true);
    expect(f.branches()).toEqual(["main", "reserve", "stranger"]);
  }
});

test("a merge by the responsible chat ends the items on another host too, and a host that is off is in the log", async () => {
  setup(); const work = far(f), there = { ...f.context, repo: work, state: join(f.dir, "far/state/vh-adlc/items"), settings: { ...f.context.settings, worktrees: join(f.dir, "far/trees") } };
  const here = begin("one"), two = start(there, { name: "two", purpose: "why two" }); commit(two.worktree!, "two"); git(work, "push", "-q", "origin", "two");
  merge(f.work, "one"); git(f.work, "fetch", "-q"); merge(f.work, "origin/two");
  expect(hook("PostToolUse", { tool_name: "Bash", tool_input: { command: "gh pr merge 5" } })).toMatchObject(silent);
  await until(() => !existsSync(here.worktree!) && !existsSync(two.worktree!) && !readItem(there, "two")); await settle();
  const log = readFileSync(join(f.context.state, "hook.log"), "utf8"); expect(log).toContain("two: finished"); expect(log).toMatch(/off:\n  not reached: .*timed out/);
});

test("a chat that starts in a worktree joins its item, or registers the worktree under its own ending", () => {
  setup(); const one = begin("one"), told = hook("SessionStart", { cwd: one.worktree }, "worker").json!.hookSpecificOutput!.additionalContext;
  expect(told).toContain("one"); expect(told).toContain("why one");
  expect(readItem(f.context, "one")!.chats).toEqual([{ harness: "claude", id: "worker" }]);
  hook("SessionStart", { cwd: one.worktree }, "worker"); expect(readItem(f.context, "one")!.chats).toHaveLength(1);
  hook("SessionStart", { cwd: one.worktree, transcript_path: join(f.dir, "codex/sessions/2026/12/27/rollout-x-cx.jsonl") }, "cx"); expect(readItem(f.context, "one")!.chats.at(-1)).toEqual({ harness: "codex", id: "cx" });
  mkdirSync(join(f.dir, "claude/sessions"), { recursive: true }); writeFileSync(join(f.dir, "claude/sessions/1.json"), JSON.stringify({ pid: process.pid, sessionId: "worker", bridgeSessionId: "session_w" }));
  expect(hook("SessionStart", { cwd: one.worktree }, "third").json!.hookSpecificOutput!.additionalContext).toContain("worker");
  const made = join(f.dir, "harness-tree"); git(f.work, "worktree", "add", "-q", "-b", "h", made, "main"); hook("SessionStart", { cwd: made }, "worker");
  expect(readItem(f.context, "h")).toMatchObject({ ends: "chat", owner: "worker", worktree: made, chats: [{ harness: "claude", id: "session_w" }] });
  // The app's ID can be known only later; the record then takes it over, because archiving needs it.
  hook("Stop", { cwd: one.worktree }, "worker"); expect(readItem(f.context, "one")!.chats[0]).toEqual({ harness: "claude", id: "session_w" });
  const before = items(f.context).length; hook("SessionStart", {}, "main-checkout"); expect(items(f.context)).toHaveLength(before);
});

test("a harness worktree ends when its chat is archived without work, and by its merge when there is work", () => {
  setup();
  const tree = (name: string, chats: Chat[]) => { const path = join(f.dir, name); git(f.work, "worktree", "add", "-q", "-b", name, path, "main"); start(f.context, { name, purpose: "p", ends: "chat", here: path, chats }); return path; };
  const empty = tree("empty", [{ harness: "codex", id: "x1" }]), worked = tree("worked", [{ harness: "codex", id: "x2" }]); commit(worked, "worked");
  expect(finishReady(f.context)).toEqual([]);
  const later = { ...f.context, stored: () => true };
  expect(finishReady(later).map(r => [r.name, r.complete])).toEqual([["empty", true]]); expect(existsSync(empty)).toBe(false); expect(existsSync(worked)).toBe(true);
  merge(f.work, "worked"); expect(finishReady(later).map(r => [r.name, r.complete])).toEqual([["worked", true]]);
});

test("each hook is silent and quick for a chat without items, with 100 records on the host", () => {
  setup(); begin("one");
  const one = readItem(f.context, "one")!;
  for (let i = 0; i < 99; i++) writeItem(f.context, { ...one, name: `r${i}`, branch: `r${i}`, worktree: `/none/${i}`, owner: "somebody" });
  const slow: string[] = [];
  // The median, because on a busy host one run of any program can take far longer. The slowest is printed.
  const check = (what: string, run: () => ReturnType<typeof hook>) => {
    const times = Array.from({ length: 20 }, () => { const r = run(); expect(r).toMatchObject(silent); return r.ms; }).sort((a, b) => a - b), median = (times[9]! + times[10]!) / 2;
    if (median > 200) slow.push(`${what}: ${median.toFixed(0)} ms`);
    console.log(`${what}: median ${median.toFixed(0)} ms, slowest ${times[19]!.toFixed(0)} ms`);
  };
  for (const [event, input] of [["SessionStart", {}], ["PostToolUse", { tool_name: "Bash", tool_input: { command: "git push" } }], ["Stop", {}]] as const) {
    check(event, () => hook(event, input, "nobody"));
  }
  // The responsible chat of all of them, with nothing to do.
  for (const item of items(f.context)) writeItem(f.context, { ...item, owner: "owner-chat" });
  check("Stop for 100 own items", () => hook("Stop"));
  expect(slow).toEqual([]);
});

test("a repository without the settings file gets nothing, and a hook that fails says so only in its log", () => {
  setup(false); const path = join(f.dir, "plain"); git(f.work, "worktree", "add", "-q", "-b", "plain", path, "main");
  expect(hook("SessionStart", { cwd: path })).toMatchObject(silent); expect(items(f.context)).toEqual([]);
  mkdirSync(join(f.context.state, "acme-demo"), { recursive: true }); writeFileSync(join(f.context.state, "acme-demo/bad.json"), "{ half");
  expect(hook("Stop")).toMatchObject(silent); expect(readFileSync(join(f.context.state, "hook.log"), "utf8")).toContain("Stop");
});

test("on a host without Bun every hook ends quietly", () => {
  setup(); const few = join(f.dir, "few"); mkdirSync(few); for (const name of ["sh", "cat"]) symlinkSync(Bun.which(name)!, join(few, name));
  for (const groups of Object.values(wired)) for (const group of groups) for (const entry of group.hooks) {
    const r = Bun.spawnSync(["/bin/sh", "-c", entry.command], { env: { PATH: few, CLAUDE_PLUGIN_ROOT: plugin }, stdin: Buffer.from('{"tool_input":{"command":"git push"}}'), stdout: "pipe", stderr: "pipe" });
    expect([r.exitCode, r.stdout.toString(), r.stderr.toString()]).toEqual([0, "", ""]);
  }
});

test("a shell command that merges and pushes nothing does not start Bun, in any repository", () => {
  setup(false); begin("one"); const started = join(f.dir, "started"), bun = join(f.dir, "bin/bun");
  writeFileSync(bun, `#!/bin/sh\necho x >> "${started}"\nexec "${process.execPath}" "$@"\n`); chmodSync(bun, 0o755);
  const after = (command: unknown, more = {}) => { const r = hook("PostToolUse", { tool_name: "Bash", tool_input: { command }, ...more }, "nobody"); expect(r).toMatchObject(silent); };
  for (const command of ["ls", "git status", "gh pr view 1", undefined]) after(command);
  after("ls", { tool_response: { stdout: "x".repeat(3_000_000) } });
  expect(existsSync(started)).toBe(false);
  // Every command that the hook acts on still reaches it, however it is written.
  const all = ["git push", "gh pr merge 1", "gh  pr\n merge", "cd /elsewhere && git -C x push origin main", `echo "$'\\ é" && git push`];
  for (const command of all) after(command);
  expect(readFileSync(started, "utf8").split("\n")).toHaveLength(all.length + 1);
});

const caches = ["clean --caches --dry-run", "clean --caches"], stored = () => JSON.parse(readFileSync(join(f.context.state, "auto-clean.json"), "utf8")) as { caches: { failed?: string }; checkouts: Record<string, { failed?: string }> };
const look = () => existsSync(join(f.context.state, "auto-clean.look")), again = () => rmSync(join(f.context.state, "auto-clean.look"), { force: true });

test("the hooks do not wait for the cleanup and print nothing about it, also when it hangs, fails or has no binary", async () => {
  setup(); publish(f.work, both); const s = standIn(f.dir), linux = environment(s.plugin, "linux"), plain = [`clean --repo ${f.work} --dry-run`, `clean --repo ${f.work}`]; begin("one");
  const ended = async () => { await until(look); await settle(); };
  for (const event of ["SessionStart", "Stop"]) {
    again(); rmSync(join(f.context.state, "auto-clean.json"), { force: true }); s.hang("caches-dry");
    expect(hook(event, {}, "nobody", linux)).toMatchObject(silent);
    await until(() => s.waiting() === 1); expect(existsSync(join(f.context.state, "auto-clean.json"))).toBe(false);
    // The next turns end while the first cleanup still waits, and start no other one.
    expect(hook("Stop", {}, "nobody", linux)).toMatchObject(silent); again(); expect(hook("Stop", {}, "nobody", linux)).toMatchObject(silent);
    s.go("caches-dry"); await until(() => s.waiting() === 4); await settle(); expect(s.calls()).toEqual([...caches, ...plain]);
  }
  again(); rmSync(join(f.context.state, "auto-clean.json")); s.answer("caches-dry", "", 7); expect(hook("Stop", {}, "nobody", linux)).toMatchObject(silent); await ended(); expect(stored().caches.failed).toBe("exit-7");
  again(); s.install("echo nothing here >&2; exit 1"); expect(hook("SessionStart", {}, "nobody", linux)).toMatchObject(silent); await ended(); expect(stored().caches.failed).toBe("no-binary");
  // Nothing went wrong in the hook itself.
  expect(readFileSync(join(f.context.state, "hook.log"), "utf8")).toBe("");
});

test("two chats that start together give one cleanup, and a host that is not Linux gives none", async () => {
  setup(); publish(f.work, both); const s = standIn(f.dir); begin("one");
  hook("SessionStart", {}, "nobody", environment(s.plugin, "darwin")); await Bun.sleep(500); expect(look()).toBe(false);
  const env = environment(s.plugin, "linux"), chats = ["a", "b"].map(id => Bun.spawn(["sh", "-c", wired.SessionStart![0]!.hooks[0]!.command], { env, stdin: Buffer.from(JSON.stringify({ session_id: id, cwd: f.dir, hook_event_name: "SessionStart" })), stdout: "pipe", stderr: "pipe" }));
  for (const chat of chats) expect([await chat.exited, await new Response(chat.stdout).text(), await new Response(chat.stderr).text()]).toEqual([0, "", ""]);
  await until(() => s.waiting() === 4); await settle(); await Bun.sleep(500); await settle();
  expect(s.calls()).toHaveLength(4); expect(s.asked()).toHaveLength(1);
  // Nothing else on the host gets slower for it.
  // The lowest is 19 on Linux and 20 on macOS.
  const [nice, disk] = s.priority(); expect(Number(nice)).toBeGreaterThanOrEqual(19); expect(disk).toBe(Bun.which("ionice") ? "idle" : undefined);
});

test("a hook that fails, or whose plugin folder is gone, ends without output and without an error", () => {
  setup(); const bun = join(f.dir, "bin/bun");
  for (const code of [1, 2, 134]) {
    writeFileSync(bun, `#!/bin/sh\ncat > /dev/null\necho broken >&2\nexit ${code}\n`); chmodSync(bun, 0o755);
    for (const event of ["SessionStart", "PostToolUse", "Stop"]) expect(hook(event, { tool_input: { command: "git push" } })).toMatchObject({ code: 0, out: "" });
  }
  // An update removes the folder of the old version while a chat still runs its hooks.
  for (const groups of Object.values(wired)) for (const { hooks: [entry] } of groups) {
    const r = Bun.spawnSync(["sh", "-c", entry!.command], { env: { ...process.env, CLAUDE_PLUGIN_ROOT: join(f.dir, "gone") }, stdin: Buffer.from('{"tool_input":{"command":"git push"}}'), stdout: "pipe", stderr: "pipe" });
    expect([r.exitCode, r.stdout.toString()]).toEqual([0, ""]);
  }
});

test("a merge ends the item of a chat whose only work is on another host, and then forgets that host", async () => {
  setup(); const work = far(f); writeFileSync(join(f.dir, "config/vh-adlc/hosts"), "");
  const notes = () => { const at = join(f.context.state, "acme-demo/away"); return existsSync(at) ? readdirSync(at) : []; }, cli = join(plugin, "scripts/items/cli.ts");
  const env = { ...process.env, HOME: f.dir, PATH: `${join(f.dir, "bin")}:${process.env.PATH}`, BRANCHES_FIXTURE: join(f.dir, "github.json"), XDG_STATE_HOME: join(f.dir, "xdg"), XDG_CONFIG_HOME: join(f.dir, "config"), CLAUDE_CONFIG_DIR: join(f.dir, "claude"), CODEX_HOME: join(f.dir, "codex"), VH_ADLC_MIN_FREE_GIB: "0", VH_ADLC_MAX_USED_PCT: "101", VH_ADLC_MAX_LOAD_PER_CPU: "9999" };
  const made = Bun.spawnSync(["bun", cli, "start", "two", "--purpose", "p", "--host", "far", "--repository", "acme/demo", "--chat", "owner-chat"], { cwd: f.work, env, stdout: "pipe", stderr: "pipe" });
  expect([made.exitCode, made.stderr.toString()]).toEqual([0, ""]); expect(items(f.context)).toEqual([]); expect(notes()).toEqual(["far--two.json"]);
  const two = join(f.dir, "far/trees/two"); expect(existsSync(two)).toBe(true); commit(two, "two");
  const push = { tool_name: "Bash", tool_input: { command: "git push" } };
  expect(hook("PostToolUse", push)).toMatchObject(silent); await settle(); expect(existsSync(two)).toBe(true); expect(notes()).toHaveLength(1);
  git(work, "push", "-q", "origin", "two:main");
  expect(hook("PostToolUse", push)).toMatchObject(silent); await until(() => !existsSync(two) && !notes().length); await settle();
});

test("a finished item that something keeps is brought up also when the merge was a squash", async () => {
  setup(); const one = begin("one"), sha = git(f.work, "rev-parse", "one"); git(f.work, "push", "-q", "origin", "one");
  f.pulls([{ number: 1, state: "closed", merged_at: "2026-11-01T00:00:00Z", head: { ref: "one", sha, repo: { full_name: "acme/demo" } }, base: { ref: "main" } }]);
  writeFileSync(join(one.worktree!, "left"), "");
  expect(hook("PostToolUse", { tool_name: "Bash", tool_input: { command: "gh pr merge 1 --squash" } })).toMatchObject(silent); await until(() => !!readItem(f.context, "one")?.proven); await settle();
  expect(hook("Stop").json).toMatchObject({ decision: "block", reason: expect.stringContaining("finish one") }); expect(hook("Stop")).toMatchObject(silent); await settle();
  // New work on the branch is not finished.
  begin("other"); const more = begin("more"); writeItem(f.context, { ...readItem(f.context, "more")!, proven: "0".repeat(40) }); expect(existsSync(more.worktree!)).toBe(true);
  expect(hook("Stop")).toMatchObject(silent); await settle();
});
