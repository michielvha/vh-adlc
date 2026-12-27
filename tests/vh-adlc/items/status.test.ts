import { afterEach, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { adopt, unregistered, type Entry } from "../../../plugins/vh-adlc/scripts/items/adopt";
import { finish } from "../../../plugins/vh-adlc/scripts/items/finish";
import { forge, type Forge } from "../../../plugins/vh-adlc/scripts/items/forge";
import { readItem, type Context } from "../../../plugins/vh-adlc/scripts/items/item";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { render, status, verdict } from "../../../plugins/vh-adlc/scripts/items/status";
import { commit, fixture, git, merge } from "./fixture";

let f: ReturnType<typeof fixture>;
afterEach(() => f.end());
const nothing: Forge = { open: [], closed: [], decisions: [], cleared: [], unread: [] };
const everything = () => {
  const records = join(f.context.state, "acme-demo");
  return [git(f.work, "for-each-ref"), git(f.work, "worktree", "list", "--porcelain"), f.databases(), existsSync(records) ? readdirSync(records).map(n => readFileSync(join(records, n), "utf8")) : []];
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

test("owner decisions come with their reply, and the page says when only those are left", () => {
  f = fixture();
  const decisions = [{ number: 9, title: "Pick a name", url: "https://github.com/acme/demo/issues/9", reply: "name A" }, { number: 10, title: "No line", url: "u" }];
  const page = render([look()], { ...nothing, decisions });
  expect(page).toContain("Pick a name"); expect(page).toContain("name A"); expect(page).toContain("no reply line"); expect(page).toContain("Everything left waits for you.");
  start(f.context, { name: "one", purpose: "p" });
  expect(render([look()], { ...nothing, decisions })).not.toContain("Everything left waits for you.");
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

test("adopt puts each unregistered worktree in one group and registers only what the list says", async () => {
  f = fixture();
  const tree = (name: string) => { const path = join(f.dir, "old", name); git(f.work, "worktree", "add", "-q", "-b", name, path, "main"); return path; };
  tree("merged");
  const redone = tree("redone"); commit(redone, "same title"); git(f.work, "commit", "-q", "--allow-empty", "-m", "same title (#12)"); git(f.work, "push", "-q", "origin", "main");
  const own = tree("own"); commit(own, "own work");
  const dirty = tree("dirty"); writeFileSync(join(dirty, "x"), "");
  start(f.context, { name: "known", purpose: "p" });
  const before = everything(), list = await unregistered(f.context);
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
