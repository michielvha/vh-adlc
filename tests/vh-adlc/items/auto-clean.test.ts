import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { adopt, unregistered } from "../../../plugins/vh-adlc/scripts/items/adopt";
import { autoClean, checkouts, type Stored } from "../../../plugins/vh-adlc/scripts/items/auto-clean";
import { finish } from "../../../plugins/vh-adlc/scripts/items/finish";
import { readItem, writeItem, type Item } from "../../../plugins/vh-adlc/scripts/items/item";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { both, commit, fixture, git, merge, publish, reports, standIn } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

let f: ReturnType<typeof fixture>, s: ReturnType<typeof standIn>;
afterEach(() => f.end());
const began = Date.parse("2027-01-02T12:00:00Z"), minute = 60_000, hour = 60 * minute;
function setup(files: Record<string, string> = both) { f = fixture(); s = standIn(f.dir); if (Object.keys(files).length) publish(f.work, files); }
/** One look, this long after the first. Gives the calls that it made. */
const look = (after = 0, over: Partial<Parameters<typeof autoClean>[0]> = {}) => { autoClean({ state: f.context.state, platform: "linux", now: began + after, plugin: s.plugin, ...over }); return s.calls(); };
const caches = ["clean --caches --dry-run", "clean --caches"];
const plain = (repo = f.work) => [`clean --repo ${repo} --dry-run`, `clean --repo ${repo}`];
const stored = () => JSON.parse(readFileSync(join(f.context.state, "auto-clean.json"), "utf8")) as Stored;
const noted = () => start(f.context, { name: "one", purpose: "p" });
/** What only an older version left: the record of an item, and no note. */
const older = (over: Partial<Item>) => { noted(); rmSync(join(f.context.state, "acme-demo/checkouts"), { recursive: true }); writeItem(f.context, { ...readItem(f.context, "one")!, ...over }); };
/** The caches are not due again in these tests, so the calls are those of the checkout. */
const second = (path: string) => { git(f.dir, "clone", "-q", f.origin, path); return path; };

test("every checkout that counts and the caches are cleaned, with exactly these arguments", () => {
  setup(); noted();
  const other = second(join(f.dir, "other")); start({ ...f.context, repo: other, settings: { ...f.context.settings, worktrees: join(f.dir, "more") } }, { name: "two", purpose: "p" });
  for (const repo of [f.work, other]) mkdirSync(`${repo}-old`);
  expect(look().sort()).toEqual([...caches, ...plain(), ...plain(other)].sort());
  expect([existsSync(`${f.work}-old`), existsSync(`${other}-old`)]).toEqual([false, false]);
  expect(s.asked()).toEqual(["--offline"]);
  expect(stored()).toMatchObject({ plugin: s.plugin, last: { at: "2027-01-02T12:00:00.000Z", freed: 2 ** 30 + 2 ** 21 }, days: { "2027-01-02": 2 ** 30 + 2 ** 21 }, caches: { count: 7, freed: 2 ** 30 }, checkouts: { [f.work]: { count: 2, unmatched: { count: 4 } } } });
  expect(JSON.stringify(stored())).not.toContain("failed");
});

test("a chat that starts or ends a turn in an unrelated repository starts the cleanup of every checkout", async () => {
  setup(); f.context.state = join(f.dir, "xdg/vh-adlc/items"); noted();
  const other = second(join(f.dir, "other")); start({ ...f.context, repo: other, settings: { ...f.context.settings, worktrees: join(f.dir, "more") } }, { name: "two", purpose: "p" });
  const cwd = join(f.dir, "unrelated"); mkdirSync(cwd); git(cwd, "init", "-q");
  const wired = (JSON.parse(readFileSync(join(s.plugin, "hooks/hooks.json"), "utf8")) as { hooks: Record<string, { hooks: { command: string }[] }[]> }).hooks;
  for (const event of ["SessionStart", "Stop"]) {
    for (const name of ["auto-clean.look", "auto-clean.json"]) rmSync(join(f.context.state, name), { force: true });
    for (const repo of [f.work, other]) mkdirSync(`${repo}-old`);
    const r = Bun.spawnSync(["sh", "-c", wired[event]![0]!.hooks[0]!.command], { cwd, env: { ...process.env, HOME: f.dir, CLAUDE_PLUGIN_ROOT: s.plugin, XDG_STATE_HOME: join(f.dir, "xdg"), CLAUDE_CONFIG_DIR: join(f.dir, "claude"), CODEX_HOME: join(f.dir, "codex"), VH_ADLC_ITEMS_PLATFORM: "linux" }, stdin: Buffer.from(JSON.stringify({ session_id: "stranger", cwd, hook_event_name: event })), stdout: "pipe", stderr: "pipe" });
    expect([r.exitCode, r.stdout.toString(), r.stderr.toString()]).toEqual([0, "", ""]);
    for (let i = 0; i < 300 && (s.waiting() < 6 || existsSync(join(f.context.state, "auto-clean.lock"))); i++) await Bun.sleep(100);
    expect(s.calls().sort()).toEqual([...caches, ...plain(), ...plain(other)].sort());
    expect([existsSync(`${f.work}-old`), existsSync(`${other}-old`)]).toEqual([false, false]);
  }
});

test("each part runs again only after its own time, whatever the disk and the load are", () => {
  setup(); noted(); look();
  const bin = join(f.dir, "busy"), ran = join(f.dir, "ran"); mkdirSync(bin);
  for (const [name, text] of [["df", "/dev/x 100 100 0 100% /"], ["uptime", "load averages: 999 999 999"]]) { writeFileSync(join(bin, name!), `#!/bin/sh\ntouch "${ran}"\necho "${text}"\n`); chmodSync(join(bin, name!), 0o755); }
  const full = { env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } };
  const file = join(f.context.state, "auto-clean.json"), first = readFileSync(file, "utf8");
  for (const [after, calls] of [[5 * hour, []], [7 * hour, plain()], [23 * hour, plain()], [25 * hour, [...caches, ...plain()]]] as const) for (const over of [{}, full]) {
    writeFileSync(file, first); rmSync(join(f.context.state, "auto-clean.look"));
    expect(look(after, over)).toEqual([...calls]);
  }
  expect(existsSync(ran)).toBe(false);
  // A clock that was set back does not stop the cleanup until it has caught up.
  expect(look(-400 * hour)).toEqual([...caches, ...plain()]);
});

test("the time of one part says nothing about the other", () => {
  setup(); noted(); look();
  const other = second(join(f.dir, "other")); start({ ...f.context, repo: other, settings: { ...f.context.settings, worktrees: join(f.dir, "more") } }, { name: "two", purpose: "p" });
  expect(look(3 * hour)).toEqual(plain(other));
  expect(look(7 * hour)).toEqual(plain()); expect(look(10 * hour)).toEqual(plain(other));
});

test("a part that failed runs at the next look, and a look comes after an hour", () => {
  setup(); noted(); s.answer("plain-dry", { ...reports["plain-dry"], result: "fail", findings: [{ code: "manifest-invalid" }] }, 1);
  expect(look()).toEqual([...caches, plain()[0]!]);
  expect(look(59 * minute)).toEqual([]); expect(look(61 * minute)).toEqual([plain()[0]!]);
  s.answer("plain-dry", reports["plain-dry"]); expect(look(123 * minute)).toEqual(plain()); expect(stored().checkouts[f.work]!.failed).toBeUndefined();
  expect(look(185 * minute)).toEqual([]);
});

test("a checkout counts from its first start, also when the item is finished before the first look", () => {
  setup(); const one = noted(); commit(one.worktree!, "one"); merge(f.work, "one");
  expect(finish(f.context, "one").complete).toBe(true); expect(readItem(f.context, "one")).toBeUndefined();
  expect(look()).toEqual([...caches, ...plain()]);
});

test("a checkout counts after adopt", async () => {
  setup(); git(f.work, "worktree", "add", "-q", "-b", "old", join(f.dir, "tree"), "main");
  expect(look()).toEqual([]);
  await adopt(f.context, (await unregistered(f.context, "here")).map(e => ({ ...e, ends: "merge" as const, purpose: "p" })));
  rmSync(join(f.context.state, "acme-demo/old.json"));
  expect(look(2 * hour)).toEqual([...caches, ...plain()]);
});

test("an item from before this version counts, unless the hook recorded it by itself", () => {
  setup(); older({ ends: "merge" }); expect(look()).toEqual([...caches, ...plain()]);
  const wait = (over: Partial<Item>) => { writeItem(f.context, { ...readItem(f.context, "one")!, ...over }); return checkouts(f.context.state); };
  expect(wait({ ends: "word" })).toEqual([f.work]); expect(wait({ ends: "chat", purpose: "worktree of claude chat c1" })).toEqual([]);
  // A finished item that waits for its chat does not say any more how it ended.
  expect(wait({ ends: undefined, bare: true })).toEqual([]); expect(wait({ purpose: "fix the login" })).toEqual([f.work]);
});

test("nothing runs without a checkout that counts", () => {
  setup(); expect(look()).toEqual([]); expect(s.asked()).toEqual([]);
  noted(); expect(look(2 * hour, { platform: "darwin" })).toEqual([]);
  // A checkout without a fetched default branch says nothing about it.
  git(f.work, "symbolic-ref", "--delete", "refs/remotes/origin/HEAD"); expect(look(4 * hour)).toEqual([]);
  git(f.work, "remote", "set-head", "origin", "main"); renameSync(f.work, `${f.work}-gone`); expect(look(6 * hour)).toEqual([]);
  renameSync(`${f.work}-gone`, f.work); expect(look(8 * hour)).toEqual([...caches, ...plain()]);
});

test("the two files count only on the fetched default branch", () => {
  setup({}); noted(); mkdirSync(join(f.work, ".vh-adlc"));
  for (const [path, text] of Object.entries(both)) writeFileSync(join(f.work, path), text);
  git(f.work, "remote", "set-head", "origin", "main"); expect(look()).toEqual([]);
  publish(f.work, { ".vh-adlc/items.yaml": both[".vh-adlc/items.yaml"] }); git(f.work, "push", "-q", "origin", "+HEAD~1:refs/heads/x");
  expect(checkouts(f.context.state)).toEqual([f.work]);
});

test("a checkout with only items.yaml has the caches cleaned and not its folders", () => {
  setup({ ".vh-adlc/items.yaml": both[".vh-adlc/items.yaml"] }); noted(); expect(look()).toEqual(caches);
});

test("a record that cannot be read does not stop the others", () => {
  setup(); noted(); writeFileSync(join(f.context.state, "acme-demo/bad.json"), "{ half"); writeFileSync(join(f.context.state, "acme-demo/checkouts/bad.json"), "3"); expect(look()).toEqual([...caches, ...plain()]);
  writeFileSync(join(f.context.state, "auto-clean.json"), "{ half"); expect(look(2 * hour)).toEqual([...caches, ...plain()]);
});

for (const part of ["plain", "caches"] as const) for (const [what, code, change] of [
  ["a failure behind a note", "removal-failed", (r: object) => [{ ...r, result: "fail", findings: [{ code: "engine-absent" }, { code: "removal-failed" }, { code: "error" }] }, 1]],
  ["an error", "pid-namespace", (r: object) => [{ ...r, result: "error", findings: [{ code: "pid-namespace" }], data: null }, 4]],
  ["an older binary", "usage", (r: object) => [{ ...r, result: "usage", findings: [{ code: "usage" }], data: null }, 2]],
  ["a good report with exit code 1 and no finding", "exit-1", (r: object) => [{ ...r, findings: [] }, 1]],
  ["a good report with exit code 1 and a note", "exit-1", (r: object) => [{ ...r, findings: [{ code: "engine-absent" }] }, 1]],
  ["the result of another kind of run", "unreadable", (r: object) => [{ ...r, result: "pass", findings: [] }, 0]],
  ["broken JSON", "unreadable", () => ['{"result":"answered"', 0]],
  ["a report without its numbers", "unreadable", (r: object) => [{ ...r, findings: [], data: {} }, 0]],
  ["a report of another command", "unreadable", (r: object) => [{ ...r, command: "env" }, 0]],
  ["a code that is no code", "unreadable", (r: object) => [{ ...r, result: "fail", findings: [{ code: "x\u001b[2J" }] }, 1]],
  ["no output and exit code 3", "exit-3", () => ["", 3]],
  ["no answer in time", "timeout", undefined],
] as [string, string, ((r: object) => [unknown, number]) | undefined][]) test(`a dry run of ${part} with ${what} is the only call, and its code is saved`, () => {
  setup(); noted();
  if (change) s.answer(`${part}-dry`, ...change(reports[`${part}-dry`])); else s.hang(`${part}-dry`);
  const mine = part === "plain" ? plain() : caches, theirs = part === "plain" ? caches : plain();
  expect(look(0, change ? {} : { limit: 3000 }).sort()).toEqual([mine[0]!, ...theirs].sort());
  const now = stored(), [own, other] = part === "plain" ? [now.checkouts[f.work]!, now.caches!] : [now.caches!, now.checkouts[f.work]!];
  expect([own.failed, other.failed]).toEqual([code, undefined]);
});

test("a failed removal is saved with what went, and a dry run frees nothing", () => {
  setup(); noted(); s.answer("caches-real", { ...reports["caches-real"], result: "fail", findings: [{ code: "removal-failed" }] }, 1); s.answer("plain-dry", { ...reports["plain-dry"], result: "fail", findings: [{ code: "removal-failed" }] }, 1);
  expect(look()).toEqual([...caches, plain()[0]!]);
  expect(stored()).toMatchObject({ caches: { failed: "removal-failed", freed: 2 ** 30, caches: [{ name: "go" }, { name: "npm" }] }, days: { "2027-01-02": 2 ** 30 } });
  expect(stored().checkouts[f.work]!.freed).toBe(0);
});

test("the room freed adds up for each day, for 30 days", () => {
  setup({ ".vh-adlc/items.yaml": both[".vh-adlc/items.yaml"] }); noted();
  for (const day of [0, 1, 1.5, 2, 31]) look(day * 24 * hour);
  expect(stored().days).toEqual({ "2027-01-04": 2 ** 30, "2027-02-02": 2 ** 30 });
});

test("a failure ends when its checkout is gone or no longer takes part", () => {
  setup(); noted(); const failing = () => s.answer("plain-dry", { ...reports["plain-dry"], result: "fail", findings: [{ code: "manifest-invalid" }] }, 1);
  const other = second(join(f.dir, "other")); start({ ...f.context, repo: other, settings: { ...f.context.settings, worktrees: join(f.dir, "more") } }, { name: "two", purpose: "p" });
  failing(); look(); expect(Object.keys(stored().checkouts).sort()).toEqual([other, f.work].sort());
  rmSync(other, { recursive: true }); look(2 * hour); expect(Object.keys(stored().checkouts)).toEqual([f.work]);
  publish(f.work, { ".vh-adlc/cleanup.yaml": undefined }); look(4 * hour); expect(stored().checkouts).toEqual({});
  // Nobody would look at the caches again either once no checkout counts.
  s.answer("caches-dry", "", 3); expect(look(30 * hour)).toEqual([caches[0]!]); expect(stored().caches!.failed).toBe("exit-3");
  rmSync(f.work, { recursive: true }); expect(look(32 * hour)).toEqual([]); expect(stored().caches).toBeUndefined();
});

test("only the locked binary runs: another one on PATH is not started and nothing is downloaded", () => {
  setup(); noted(); const bin = join(f.dir, "path"), ran = join(f.dir, "ran"); mkdirSync(bin);
  for (const name of ["vh-adlc", "curl", "wget", "gh"]) { writeFileSync(join(bin, name), `#!/bin/sh\necho ${name} >> "${ran}"\n`); chmodSync(join(bin, name), 0o755); }
  const home = mkdtempSync(join(f.dir, "home-")), plugin = resolve(import.meta.dir, "../../../plugins/vh-adlc");
  look(0, { plugin, env: { ...process.env, HOME: home, XDG_CACHE_HOME: join(home, ".cache"), PATH: `${bin}:${process.env.PATH}` } });
  expect(existsSync(ran)).toBe(false); expect(readdirSync(home)).toEqual([]);
  expect(stored()).toMatchObject({ plugin, caches: { failed: "no-binary" }, checkouts: { [f.work]: { failed: "no-binary" } } });
  // With the binary there, both parts run at the next look.
  expect(look(2 * hour)).toEqual([...caches, ...plain()]);
});

test("a look does nothing while another one runs, and a lock that a killed run left does not stop it", () => {
  setup(); noted(); const lock = join(f.context.state, "auto-clean.lock");
  writeFileSync(lock, String(process.ppid)); expect(look()).toEqual([]);
  writeFileSync(lock, "4194311"); expect(look()).toEqual([...caches, ...plain()]); expect(existsSync(lock)).toBe(false);
});
