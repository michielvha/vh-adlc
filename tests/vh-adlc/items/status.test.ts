import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { adopt, decide, unregistered, type Entry } from "../../../plugins/vh-adlc/scripts/items/adopt";
import { finish } from "../../../plugins/vh-adlc/scripts/items/finish";
import { forge, type Forge } from "../../../plugins/vh-adlc/scripts/items/forge";
import { readItem, type Context } from "../../../plugins/vh-adlc/scripts/items/item";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import type { Part, Stored } from "../../../plugins/vh-adlc/scripts/items/auto-clean";
import { cleaned, render, status, verdict, type HostStatus } from "../../../plugins/vh-adlc/scripts/items/status";
import { commit, fixture, git, merge } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

let f: ReturnType<typeof fixture>;
afterEach(() => f.end());
const nothing: Forge = { open: [], closed: [], decisions: [], cleared: [], unread: [] };
const everything = () => {
  const records = join(f.context.state, "acme-demo");
  return [git(f.work, "for-each-ref"), git(f.work, "worktree", "list", "--porcelain"), f.databases(), existsSync(records) ? readdirSync(records, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => readFileSync(join(e.parentPath, e.name), "utf8")) : []];
};
/** Reads the status and proves that reading changed nothing. */
const look = (over: Partial<Context> = {}, from: Partial<Forge> = {}) => {
  const before = everything(), result = status({ ...f.context, ...over }, { ...nothing, ...from }, "here");
  expect(everything()).toEqual(before);
  return result;
};
const row = (s: ReturnType<typeof status>, name: string) => s.items.find(i => i.name === name)!;

test("a finished item is shown with what keeps it and the command that ends it", () => {
  f = fixture();
  const one = start(f.context, { name: "one", purpose: "fix the login" }); commit(one.worktree!, "one");
  expect(row(look(), "one")).toMatchObject({ state: "open", purpose: "fix the login" });
  merge(f.work, "one");
  expect(row(look(), "one")).toMatchObject({ state: "finished", next: "finish one", notes: [] });
  writeFileSync(join(one.worktree!, "notes.md"), "mine");
  expect(row(look(), "one").notes.join()).toContain("changed or untracked files");
  expect(verdict([look()], nothing)).toBe("left");
});

test("an open item shows its chats, its loose work and what GitHub says", () => {
  f = fixture();
  const chats = [{ harness: "claude" as const, id: "c1" }];
  const one = start(f.context, { name: "one", purpose: "p", chats, waits: "https://github.com/acme/demo/issues/7" }); commit(one.worktree!, "one"); writeFileSync(join(one.worktree!, "x"), "");
  const notes = (over = {}, from = {}) => row(look(over, from), "one").notes.join("\n");
  expect(notes()).toContain("1 commit not pushed"); expect(notes()).toContain("1 changed file");
  expect(notes({ running: () => true })).not.toContain("not pushed");
  expect(notes({ running: () => true, waiting: () => "permission prompt" })).toContain("waits for: permission prompt");
  const pull = { number: 4, branch: "one", conflict: true, failing: ["test"], url: "u" };
  expect(notes({}, { open: [pull] })).toContain("#4 conflicts"); expect(notes({}, { open: [pull] })).toContain("#4 fails: test");
  expect(notes({}, { closed: [{ number: 3, branch: "one" }] })).toContain("#3 was closed without a merge"); expect(notes({}, { open: [{ ...pull, conflict: false, failing: [] }], closed: [{ number: 3, branch: "one" }] })).not.toContain("#3");
  expect(notes({}, { cleared: ["https://github.com/acme/demo/issues/7"] })).toContain("no longer waits");
});

test("what is not registered is listed, and nothing passes for clean unless everything was read", () => {
  f = fixture();
  expect(verdict([look()], nothing)).toBe("clean");
  git(f.work, "worktree", "add", "-q", "-b", "stranger", join(f.dir, "stranger"), "main");
  expect(look().unregistered).toEqual([{ path: join(f.dir, "stranger"), branch: "stranger" }]);
  expect(verdict([look()], nothing)).toBe("left");
  expect(verdict([look()], { ...nothing, unread: ["GitHub: offline"] })).toBe("incomplete");
  start(f.context, { name: "one", purpose: "p", chats: [{ harness: "claude", id: "c" }] });
  const s = look({ running: () => { throw new Error("cannot read the Claude chat record 1.json"); } });
  expect(s.unread.join()).toContain("1.json"); expect(verdict([s], nothing)).toBe("incomplete");
});

test("records that cannot be read are not taken for no records", () => {
  f = fixture(); writeFileSync(f.context.state, "");
  const s = status(f.context, nothing, "here"); expect(s.unread.join()).not.toBe(""); expect(verdict([s], nothing)).toBe("incomplete");
});

test("the page starts with what waits for the owner and what failed, and --short counts the rest", () => {
  f = fixture();
  const decisions = [{ number: 9, title: "Pick a name", url: "https://github.com/acme/demo/issues/9", reply: "name A" }, { number: 10, title: "No line", url: "u" }];
  const page = render([look()], { ...nothing, decisions }, true);
  expect(page).toContain('Pick a name: reply "name A"'); expect(page).not.toContain("No line"); expect(page).toContain("1 more without a reply line"); expect(page).toContain("Everything left waits for you.");
  expect(render([look()], { ...nothing, decisions })).toContain("No line");
  start(f.context, { name: "one", purpose: "p" }); git(f.work, "worktree", "add", "-q", "-b", "stranger", join(f.dir, "stranger"), "main");
  const full = { ...nothing, decisions, unread: ["GitHub: offline"] }, busy = render([look()], full, true);
  expect(busy).not.toContain("Everything left waits for you."); expect(busy).toContain("here  1"); expect(busy).not.toContain("[stranger]"); expect(render([look()], full)).toContain("[stranger]");
  const order = ["Waits for the owner", "Not read", "Open", "Not registered"].map(title => busy.indexOf(title));
  expect(order.every(n => n >= 0)).toBe(true); expect([...order].sort((x, y) => x - y)).toEqual(order);
});

test("GitHub's answers are read as they are, and each failure is named", () => {
  const answers: Record<string, unknown> = {
    "pr list --state open": [{ number: 1, headRefName: "a", mergeable: "CONFLICTING", url: "u", title: "t", labels: [{ name: "needs-decision" }], statusCheckRollup: [{ name: "lint", conclusion: "FAILURE" }, { context: "old", state: "ERROR" }, { name: "ok", conclusion: "SKIPPED" }], comments: [{ body: "Reply: `old`" }, { body: "text\nReply: `yes to 1`\n" }, { body: "later talk" }] }],
    "pr list --state closed": [{ number: 2, headRefName: "b", state: "CLOSED" }, { number: 3, headRefName: "c", state: "MERGED" }],
    "issue list": [{ number: 5, title: "i", url: "v", comments: [] }],
    "api repos/x/y/issues/7": { state: "closed" }, "api repos/x/y/issues/8": { state: "open" },
  };
  const run = (argv: string[]) => { const line = argv.slice(1).filter(a => !["--repo", "acme/demo"].includes(a)).join(" "), key = Object.keys(answers).find(k => line.startsWith(k)); return key ? { code: 0, stdout: JSON.stringify(answers[key]), stderr: "" } : { code: 1, stdout: "", stderr: "offline" }; };
  const waits = ["https://github.com/x/y/issues/7", "https://github.com/x/y/pull/8"];
  expect(forge(run, "acme/demo", waits)).toEqual({
    open: [{ number: 1, branch: "a", conflict: true, failing: ["lint", "old"], url: "u" }], closed: [{ number: 2, branch: "b" }], cleared: [waits[0]!], unread: [],
    decisions: [{ number: 5, title: "i", url: "v" }, { number: 1, title: "t", url: "u", reply: "yes to 1" }],
  });
  delete answers["issue list"];
  expect(forge(run, "acme/demo", ["https://example.invalid/x"]).unread).toEqual([expect.stringContaining("needs-decision issues"), expect.stringContaining("https://example.invalid/x")]);
});

const tree = (name: string, at = join(f.dir, "old", name)) => { git(f.work, "worktree", "add", "-q", "-b", name, at, "main"); return at; };

test("adopt puts each unregistered worktree in one group and registers only what the list says", async () => {
  f = fixture();
  tree("merged");
  const redone = tree("redone"); commit(redone, "same title"); git(f.work, "commit", "-q", "--allow-empty", "-m", "same title (#12)"); git(f.work, "push", "-q", "origin", "main");
  const own = tree("own"); commit(own, "own work");
  const dirty = tree("dirty"); writeFileSync(join(dirty, "x"), "");
  start(f.context, { name: "known", purpose: "p" });
  const before = everything(), list = await unregistered(f.context, "here");
  expect(everything()).toEqual(before);
  expect(Object.fromEntries(list.map(e => [e.name, e.group]))).toEqual({ merged: "on main", redone: "probably replaced", own: "work of its own", dirty: "changed files" });
  expect(await adopt(f.context, list)).toEqual({ registered: [], refused: [] });
  const say = (name: string, over: Partial<Entry>) => ({ ...list.find(e => e.name === name)!, ...over });
  commit(redone, "newer"); writeFileSync(join(dirty, "y"), "");
  const result = await adopt(f.context, [say("own", { ends: "merge", purpose: "keep going" }), say("merged", { ends: "word", purpose: "reserved" }), say("redone", { ends: "word", purpose: "p" }), say("dirty", { ends: "merge", purpose: "p" })]);
  expect(result.registered).toEqual(["own", "merged"]); expect(result.refused.map(r => r.split(":")[0])).toEqual(["redone", "dirty"]);
  expect(readItem(f.context, "own")).toMatchObject({ purpose: "keep going", ends: "merge", worktree: own });
  expect((await adopt(f.context, [say("own", { ends: "never" as never, purpose: "p" })])).refused).toHaveLength(1);
  expect(f.trees()).toHaveLength(6); expect(f.branches()).toEqual(["dirty", "known", "main", "merged", "own", "redone"]);
  expect(finish(f.context, "merged", { word: "the owner dropped it" }).complete).toBe(true);
});

test("the list names a worktree after its branch and says what is cheap to know about it", async () => {
  f = fixture();
  tree("fix/712-login", join(f.dir, "a/work")); const detached = join(f.dir, "b7/work"); git(f.work, "worktree", "add", "-q", "--detach", detached, "main");
  const base = tree("base"); commit(base, "base work"); git(f.work, "push", "-q", "origin", "base");
  const top = join(f.dir, "old/top"); git(f.work, "worktree", "add", "-q", "-b", "top", top, "base"); commit(top, "top work");
  writeFileSync(join(top, "scratch 1"), ""); writeFileSync(join(top, "scratch 2"), ""); writeFileSync(join(base, "base.txt"), "edited");
  const known = { pulls: [{ number: 4, branch: "base", state: "closed" }], closedIssues: [712] }, list = await unregistered(f.context, "here", known), entry = (name: string) => list.find(e => e.name === name)!;
  expect(list.map(e => e.name).sort()).toEqual(["b7", "base", "fix-712-login", "top"]);
  expect(entry("fix-712-login").hints).toContain("issue #712 is closed");
  expect(entry("base").hints).toEqual(expect.arrayContaining(["pushed", "contained in top", "pull request #4 closed", "1 changed file, not only new ones: base.txt"]));
  expect(entry("top").hints).toContain("2 changed files, only new ones: scratch 1, scratch 2"); expect(entry("top").hints).not.toContain("pushed");
});

test("one decision can cover a group or a list of names, and never the group with changed files", () => {
  const entry = (name: string, group: Entry["group"]) => ({ name, group, ends: "", purpose: "" }) as Entry;
  const list = [entry("a", "on main"), entry("b", "on main"), entry("c", "changed files"), entry("d", "work of its own")];
  const picked = (d: Parameters<typeof decide>[1]) => decide(list, d).filter(e => e.ends).map(e => `${e.name} ${e.ends} ${e.purpose}`);
  expect(picked({ group: "on main", ends: "word", purpose: "old" })).toEqual(["a word old", "b word old"]);
  expect(picked({ names: ["c", "d"], ends: "merge", purpose: "go on" })).toEqual(["c merge go on", "d merge go on"]);
  expect(() => decide(list, { group: "changed files", ends: "word", purpose: "old" })).toThrow("by name");
  expect(() => decide(list, { names: ["a", "zz"], ends: "word", purpose: "old" })).toThrow("zz");
  expect(() => decide(list, { group: "no such", ends: "word", purpose: "old" })).toThrow("no such");
  expect(list.every(e => e.ends === "")).toBe(true);
});

test("a list that GitHub may have cut short is not read", () => {
  const run = (count: number) => (argv: string[]) => { const limit = Number(argv[argv.indexOf("--limit") + 1]), many = Array.from({ length: Math.min(count, limit) }, (_, i) => ({ number: i, title: "t", url: "u", headRefName: "b", state: "OPEN", labels: [], comments: [], statusCheckRollup: [] })); return { code: 0, stdout: JSON.stringify(argv.includes("closed") && !argv.includes("is:unmerged") ? [] : many), stderr: "" }; };
  const some = forge(run(201), "acme/demo", []); expect(some.unread).toEqual([]); expect(some.decisions).toHaveLength(201); expect(some.open).toHaveLength(201);
  const most = forge(run(5000), "acme/demo", []); expect(most.unread).toHaveLength(3); expect(verdict([], most)).toBe("incomplete");
});

test("a worktree whose folder is gone still gets one of the four groups, and a second edit of a new file is noticed", async () => {
  f = fixture();
  const moved = tree("moved"); renameSync(moved, `${moved}-elsewhere`);
  const own = tree("own"); writeFileSync(join(own, "notes"), "one");
  const list = await unregistered(f.context, "here"), of = (name: string) => list.find(e => e.name === name)!;
  expect(of("moved")).toMatchObject({ group: "changed files", hints: [expect.stringContaining("not there")] });
  expect(() => decide(list, { group: "changed files", ends: "word", purpose: "p" })).toThrow("by name");
  writeFileSync(join(own, "notes"), "changed since");
  const late = await adopt(f.context, [{ ...of("own"), ends: "word", purpose: "p" }, { ...of("moved"), ends: "word", purpose: "p" }]);
  expect(late.registered).toEqual([]); expect(late.refused.join()).toContain("files changed since");
});

// What the automatic cleanup left behind.

const gib = 2 ** 30, now = new Date(2027, 0, 2, 15, 0).getTime(), ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
const good = (at: string, over: Partial<Part> = {}): Part => ({ at, count: 1, freed: 0, unmatched: { count: 64, bytes: 2.1 * gib }, ...over });
const caches = (over: Partial<Part> = {}): Part => ({ at: ago(3), count: 9, freed: 0, caches: [{ name: "npm", bytes: 6.1 * gib }, { name: "go", bytes: 138 * gib }, { name: "pip", bytes: 300 * 2 ** 20, unreadable: true }], ...over });
/** One host as `status` shows it, from what its file holds. */
const host = (stored?: Partial<Stored>, name = "build-1", platform = "linux"): HostStatus => {
  mkdirSync(f.context.state, { recursive: true });
  if (stored) writeFileSync(join(f.context.state, "auto-clean.json"), JSON.stringify({ plugin: "/opt/the plugin", days: {}, checkouts: {}, last: { at: ago(0.5), freed: 31.2 * gib }, ...stored }));
  return { host: name, items: [], unregistered: [], saved: [], unread: [], cleaned: cleaned(f.context.state, platform, now) };
};
const page = (...hosts: HostStatus[]) => render(hosts, nothing, false, now);

test("a host whose cleanup works shows the last run, 30 days, what no rule matched and the caches, and stays clean", () => {
  f = fixture();
  const date = (days: number) => ago(days * 24).slice(0, 10);
  const one = host({ days: { [date(31)]: 1000 * gib, [date(30)]: 500 * gib, [date(29)]: 380.8 * gib, [date(0)]: 31.2 * gib }, caches: caches(), checkouts: { "/a": good(ago(1)), "/b": good(ago(1), { unmatched: { count: 70, bytes: 3 * gib } }) } });
  expect(page(one)).toBe(`Cleaned (1)
  build-1  today 14:30: 31.2 GiB; in 30 days 412 GiB. No rule matched 64 things in /tmp, 2.1 GiB
           caches: go 138 GiB, npm 6.1 GiB, pip 300 MiB (not read in full)

Result: clean`);
  expect(page(host({ checkouts: { "/a": good(ago(1), { unmatched: { count: 0, bytes: 0 } }) }, last: { at: ago(30), freed: 0 } }))).toContain("  build-1  yesterday 09:00: nothing; in 30 days nothing\n");
  expect(page(host({ last: { at: ago(72), freed: 5 } }))).toContain("2026-12-30 15:00: under 1 MiB");
});

test("one failed part makes the host failed, with one code and the command that shows more", () => {
  f = fixture();
  const fails = (failed: string) => good(ago(30), { failed }), line = (stored: Partial<Stored>) => { const h = host(stored); expect(verdict([h], nothing)).toBe("left"); const text = page(h); expect(text).toContain("Result: left: 1 failed cleanup"); expect(text).not.toContain("waits for you"); return text.split("\n")[1]; };
  expect(line({ caches: caches(), checkouts: { "/a": good(ago(1)), "/b c": fails("manifest-invalid"), "/d": fails("timeout") } })).toBe("  build-1  failed yesterday 09:00: manifest-invalid -> vh-adlc clean --dry-run --repo '/b c'");
  expect(line({ caches: caches({ failed: "cache-refused" }), checkouts: { "/a": fails("timeout"), "/b": good(ago(1)) } })).toBe("  build-1  failed today 12:00: cache-refused -> vh-adlc clean --caches --dry-run");
  expect(line({ caches: caches({ failed: "no-binary" }) })).toBe("  build-1  failed today 12:00: no-binary -> bash '/opt/the plugin/scripts/ensure-vh-adlc.sh'");
  expect(line({ checkouts: { "/a": fails("no-binary") } })).toContain("no-binary -> bash '/opt/the plugin/scripts/ensure-vh-adlc.sh'");
  // Only the same part can end the failure.
  expect(verdict([host({ caches: caches(), checkouts: { "/a": good(ago(0)) } })], nothing)).toBe("clean");
});

test("each host has one result, and a Mac or a host where nothing ran yet changes nothing", () => {
  f = fixture();
  const text = page(host(undefined, "new"), host(undefined, "laptop", "darwin"), host({}, "ok"), host({ caches: caches({ failed: "no-binary" }) }, "bad"));
  expect(text).toContain("Cleaned (4)"); expect(text).toContain("  new  has not run yet"); expect(text).toContain("  laptop  cleanup runs on Linux only"); expect(text).toContain("  bad  failed today");
  expect(verdict([host({}, "ok"), host(undefined, "laptop", "darwin")], nothing)).toBe("clean");
  writeFileSync(join(f.context.state, "auto-clean.json"), "{ half"); expect(page(host())).toContain("has not run yet");
});
