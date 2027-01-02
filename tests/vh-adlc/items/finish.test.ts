import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { items, readItem, writeItem } from "../../../plugins/vh-adlc/scripts/items/item";
import { archived, finish, finishReady } from "../../../plugins/vh-adlc/scripts/items/finish";
import { set } from "../../../plugins/vh-adlc/scripts/items/set";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { busy } from "../../../plugins/vh-adlc/scripts/items/host";
import { commit, fixture, git, merge } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

let f: ReturnType<typeof fixture>;
afterEach(() => f.end());
const begin = (name: string, extra = {}) => start(f.context, { name, purpose: "p", resources: ["database"], ...extra });
const clean = () => { expect(f.trees()).toEqual([f.work]); expect(f.branches()).toEqual(["main"]); expect(f.databases()).toEqual([]); expect(items(f.context)).toEqual([]); };

test("one finish after the merge removes everything the item owns, on GitHub too", () => {
  f = fixture();
  const item = begin("one"); commit(item.worktree!, "work"); git(item.worktree!, "push", "-q", "-u", "origin", "one");
  merge(f.work, "one");
  expect(finish(f.context, "one")).toMatchObject({ complete: true, kept: [] });
  clean(); expect(f.remote()).toEqual(["main"]);
  expect(finish(f.context, "one")).toMatchObject({ complete: true });
});

test("a fast-forward merge and a squash through a pull request are both proof", () => {
  f = fixture();
  const fast = begin("fast"); commit(fast.worktree!, "fast"); git(fast.worktree!, "push", "-q", "origin", "HEAD:main");
  expect(finish(f.context, "fast").complete).toBe(true);
  const squash = begin("squash"), sha = commit(squash.worktree!, "squash"); git(squash.worktree!, "push", "-q", "-u", "origin", "squash");
  f.pulls([{ number: 1, state: "closed", merged_at: "2026-11-01T00:00:00Z", head: { ref: "squash", sha, repo: { full_name: "acme/demo" } }, base: { ref: "main" } }]);
  expect(finish(f.context, "squash").complete).toBe(true);
  clean();
});

test("a pull request pushed from another host is proof while the local branch never moved", () => {
  f = fixture();
  const item = begin("remote"); git(f.work, "push", "-q", "origin", "remote:remote");
  const other = join(f.dir, "other"); git(f.dir, "clone", "-q", "-b", "remote", f.origin, other);
  const sha = commit(other, "elsewhere"); git(other, "push", "-q", "origin", "remote:refs/pull/1/head"); git(other, "push", "-q", "origin", ":remote");
  expect(finish(f.context, "remote").kept.join()).toContain("no commit of its own");
  f.pulls([{ number: 1, state: "closed", merged_at: "2026-11-01T00:00:00Z", head: { ref: "remote", sha, repo: { full_name: "acme/demo" } }, base: { ref: "main" } }]);
  expect(finish(f.context, "remote").complete).toBe(true); expect(existsSync(item.worktree!)).toBe(false); clean();
});

test("a resource script comes from the settings' revision, never from a branch or a changed main checkout", () => {
  f = fixture();
  const evil = `touch "${join(f.dir, "ran")}"\n`;
  writeFileSync(join(f.work, "remove.sh"), 'test "$PWD" != "$VH_ADLC_REPO" && test -d "$VH_ADLC_REPO/.git" && rm -f "$MARKER/$VH_ADLC_ITEM"\n'); commit(f.work, "script"); git(f.work, "push", "-q", "origin", "main");
  f.context.settings.revision = git(f.work, "rev-parse", "HEAD"); f.context.settings.scripts = ["remove.sh"];
  f.context.settings.resources.database!.remove = `MARKER="${join(f.dir, "database")}" sh ./remove.sh`;
  const item = begin("sly"); writeFileSync(join(item.worktree!, "remove.sh"), evil); commit(item.worktree!, "sly"); git(f.work, "push", "-q", "origin", "sly:main");
  git(f.work, "switch", "-q", "-c", "review"); writeFileSync(join(f.work, "remove.sh"), evil); commit(f.work, "review"); writeFileSync(join(f.work, "remove.sh"), evil + evil);
  expect(finish(f.context, "sly")).toMatchObject({ complete: true, kept: [] }); expect(existsSync(join(f.dir, "ran"))).toBe(false); expect(f.databases()).toEqual([]);
});

test("no relation ends an item that ends by a word", () => {
  f = fixture();
  const word = begin("reserve", { ends: "word" }); begin("batch");
  expect(() => begin("next", { replaces: "reserve" })).toThrow("word");
  expect(finish(f.context, "reserve", { into: "batch" }).complete).toBe(false); expect(existsSync(word.worktree!)).toBe(true); expect(f.databases()).toContain("reserve");
});

test("a merged pull request from an earlier use of the name proves nothing about a new item", () => {
  f = fixture();
  const base = git(f.work, "rev-parse", "main"), first = begin("again"), sha = commit(first.worktree!, "first"); merge(f.work, "again");
  f.pulls([{ number: 1, state: "closed", merged_at: "2026-11-01T00:00:00Z", head: { ref: "again", sha, repo: { full_name: "acme/demo" } }, base: { ref: "main" } }]);
  expect(finish(f.context, "again").complete).toBe(true);
  for (const start of [base, sha]) {
    const item = begin("again", { base: start });
    expect(finish(f.context, "again").kept.join()).toContain("no commit of its own"); expect(existsSync(item.worktree!)).toBe(true);
    finish(f.context, "again", { word: "test over" });
  }
  git(f.work, "push", "-q", "origin", "main:taken"); expect(() => begin("taken")).toThrow("on GitHub");
});

test("a commit made after a finish was cut off keeps the branch and the worktree", () => {
  f = fixture();
  const item = begin("late"); commit(item.worktree!, "late"); merge(f.work, "late");
  f.refuse(argv => argv.includes("remove") && argv.includes("worktree"));
  expect(() => finish(f.context, "late")).toThrow("cut off"); f.refuse();
  expect(readItem(f.context, "late")!.ended).toBeDefined();
  const added = commit(item.worktree!, "more");
  expect(finish(f.context, "late").kept.join()).toContain("not proven merged");
  expect(finishReady(f.context).map(r => r.complete)).toEqual([false]);
  expect(existsSync(item.worktree!)).toBe(true); expect(git(f.work, "rev-parse", "late")).toBe(added);
});

test("a finish cut off after any command and run again leaves nothing", () => {
  f = fixture();
  const ready = (name: string) => { const item = begin(name); commit(item.worktree!, name); merge(f.work, name); };
  ready("whole"); f.log.length = 0; finish(f.context, "whole");
  const steps = f.log.length;
  expect(steps).toBeGreaterThan(5);
  // Right after a command is also right before the record that follows it is written.
  for (const after of [false, true]) for (let cut = 1; cut <= steps; cut++) {
    const name = `cut-${cut}-${after}`;
    ready(name);
    let n = 0;
    f.refuse(() => ++n === cut, after);
    try { finish(f.context, name); } catch (error) { expect((error as Error).message).toBe("cut off"); }
    f.refuse();
    expect(finish(f.context, name)).toMatchObject({ complete: true, kept: [] });
    clean();
  }
});

for (const after of [false, true]) test(`a commit made where a finish was cut off ${after ? "after" : "before"} any command is never lost`, () => {
  f = fixture();
  const ready = (name: string) => { const item = begin(name); commit(item.worktree!, name); merge(f.work, name); return item; };
  ready("whole"); f.log.length = 0; finish(f.context, "whole");
  const steps = f.log.length;
  let made = 0;
  for (let cut = 1; cut <= steps; cut++) {
    f.end(); f = fixture();
    const name = `add-${cut}-${after}`, item = ready(name);
    let n = 0;
    f.refuse(() => ++n === cut, after);
    try { finish(f.context, name); } catch { /* cut off */ }
    expect(n).toBe(cut);
    f.refuse();
    if (!f.branches().includes(name)) continue;
    // Once the worktree is gone, another checkout can still add to the branch.
    let sha: string;
    if (existsSync(item.worktree!)) sha = commit(item.worktree!, `${name}-more`);
    else { sha = git(f.work, "commit-tree", "-p", name, "-m", "more", `${name}^{tree}`); git(f.work, "update-ref", `refs/heads/${name}`, sha); }
    made++;
    expect(finish(f.context, name).complete).toBe(false);
    expect(git(f.work, "rev-parse", name)).toBe(sha);
  }
  expect(made).toBeGreaterThan(5);
});

test("an item that goes into a parent archives its Codex chat and waits for its Claude chat, and keeps its branch", () => {
  f = fixture();
  const batch = begin("batch"), child = begin("child", { chats: [{ harness: "codex", id: "x1" }, { harness: "claude", id: "c1" }] }), sha = commit(child.worktree!, "child");
  git(batch.worktree!, "merge", "-q", "--no-ff", "-m", "join child", "child");
  expect(finish({ ...f.context, running: id => id === "c1" }, "child", { into: "batch" }).kept.join()).toContain("c1 still runs"); expect(existsSync(child.worktree!)).toBe(true);
  const waits = finish(f.context, "child", { into: "batch" });
  expect(waits.complete).toBe(false); expect(waits.kept.join()).toContain("finish --archived c1");
  expect(f.archived).toEqual(["x1"]); expect(existsSync(child.worktree!)).toBe(false); expect(f.databases()).toEqual(["batch"]);
  expect(readItem(f.context, "child")!.chats).toEqual([{ harness: "claude", id: "c1" }]);
  archived(f.context, "c1"); expect(git(f.work, "rev-parse", "child")).toBe(sha); expect(readItem(f.context, "child")!.chats).toEqual([]);
  merge(f.work, "batch"); expect(finish(f.context, "batch").complete).toBe(true); clean();
});

test("finish keeps unmerged work, new branches, changed files, busy worktrees and what it cannot read", () => {
  f = fixture();
  const untouched = (name: string, reason: string, context = f.context) => {
    const before = readItem(f.context, name), result = finish(context, name);
    expect(result.complete).toBe(false); expect(result.kept.join("\n")).toContain(reason);
    expect(readItem(f.context, name)).toEqual(before); expect(existsSync(before!.worktree!)).toBe(true); expect(f.databases()).toContain(name);
  };
  begin("fresh"); untouched("fresh", "no commit of its own");
  const open = begin("open"); commit(open.worktree!, "open"); untouched("open", "not proven merged");
  const dirty = begin("dirty"); commit(dirty.worktree!, "dirty"); merge(f.work, "dirty");
  writeFileSync(join(dirty.worktree!, "notes.md"), "mine"); untouched("dirty", "changed or untracked files");
  const busy = begin("busy"); commit(busy.worktree!, "busy"); merge(f.work, "busy");
  untouched("busy", "4242", { ...f.context, busy: () => [4242] });
  untouched("busy", "GitHub", { ...f.context, run: argv => argv[0] === "gh" ? { code: 1, stdout: "", stderr: "offline" } : f.context.run(argv) });
  untouched("busy", "fetch", { ...f.context, run: argv => argv.includes("fetch") ? { code: 1, stdout: "", stderr: "offline" } : f.context.run(argv) });
});

test("finish --ready leaves an item that ends by a word and a worktree nobody registered", () => {
  f = fixture();
  const word = begin("reserve", { ends: "word" }); commit(word.worktree!, "reserve"); merge(f.work, "reserve");
  git(f.work, "worktree", "add", "-q", "-b", "stranger", join(f.dir, "stranger"), "main");
  const done = begin("done"); commit(done.worktree!, "done"); merge(f.work, "done");
  expect(finishReady(f.context).map(r => [r.name, r.complete])).toEqual([["done", true]]);
  expect(f.trees()).toEqual([f.work, word.worktree!, join(f.dir, "stranger")].sort((a, b) => f.trees().indexOf(a) - f.trees().indexOf(b)));
  expect(f.databases()).toEqual(["reserve"]);
  expect(finish({ ...f.context, chat: "another-chat" }, "reserve", { word: "looks empty" }).kept.join()).toContain("owner-chat");
  expect(finish(f.context, "reserve", { word: "the worker is done" }).complete).toBe(true);
});

test("a dropped branch can be brought back with its commits", () => {
  f = fixture();
  const item = begin("idea"), sha = commit(item.worktree!, "idea");
  expect(finish(f.context, "idea", { word: "dropped by the owner" }).complete).toBe(true);
  clean();
  const again = begin("idea"), second = commit(again.worktree!, "second"), result = finish(f.context, "idea", { word: "dropped again" });
  clean();
  git(f.work, ...result.restore!.split(" ").slice(1)); expect(git(f.work, "rev-parse", "idea")).toBe(second);
  expect(git(f.work, "for-each-ref", "--format=%(objectname)", "refs/vh-adlc/ended").split("\n").sort()).toEqual([sha, second].sort());
});

test("an item in a parent keeps only its branch until the parent ends, and a replaced item ends with its successor", () => {
  f = fixture();
  const batch = begin("batch"), child = begin("child"), sha = commit(child.worktree!, "child");
  expect(finish(f.context, "child", { into: "batch" }).kept.join()).toContain("not in batch");
  git(batch.worktree!, "merge", "-q", "--no-ff", "-m", "join child", "child");
  expect(finish(f.context, "child", { into: "batch" }).complete).toBe(true);
  expect(existsSync(child.worktree!)).toBe(false); expect(f.databases()).toEqual(["batch"]); expect(git(f.work, "rev-parse", "child")).toBe(sha);
  const old = begin("old"), lost = commit(old.worktree!, "old attempt");
  const next = begin("next", { replaces: "old" }); commit(next.worktree!, "new attempt");
  merge(f.work, "batch"); merge(f.work, "next");
  expect(finishReady(f.context).every(r => r.complete)).toBe(true);
  clean(); expect(git(f.work, "rev-parse", `refs/vh-adlc/ended/old/${lost.slice(0, 12)}`)).toBe(lost);
});

test("finish drops this host's copy of a branch that GitHub deleted at the merge, but not one with other commits", () => {
  f = fixture();
  const listed = () => git(f.work, "for-each-ref", "--format=%(refname:lstrip=3)", "refs/remotes/origin").split("\n");
  for (const name of ["one", "two"]) {
    const item = begin(name); commit(item.worktree!, name); git(f.work, "push", "-q", "origin", name); merge(f.work, name);
    git(f.origin, "update-ref", "-d", `refs/heads/${name}`);
  }
  git(f.work, "update-ref", "refs/remotes/origin/two", git(f.work, "commit-tree", "-p", "two", "-m", "more", "two^{tree}"));
  expect(finish(f.context, "one").complete).toBe(true); expect(finish(f.context, "two").complete).toBe(true);
  expect(listed()).not.toContain("one"); expect(listed()).toContain("two");
});

for (const squash of [false, true]) test(`a read that fails before anything is removed keeps the whole item, merged ${squash ? "by a squash" : "with its commits"}`, () => {
  f = fixture();
  const ready = () => {
    const item = begin("one", { chats: [{ harness: "codex", id: "x1" }] }), sha = commit(item.worktree!, "one");
    if (squash) f.pulls([{ number: 1, state: "closed", merged_at: "2026-11-01T00:00:00Z", head: { ref: "one", sha, repo: { full_name: "acme/demo" } }, base: { ref: "main" } }]); else merge(f.work, "one");
    return item;
  };
  // Archiving the chat is the first removal.
  let removal = 0; ready(); f.log.length = 0; expect(finish({ ...f.context, archive: () => { removal = f.log.length; } }, "one").complete).toBe(true);
  expect(removal).toBeGreaterThan(5);
  for (let fails = 0; fails < removal; fails++) {
    f.end(); f = fixture(); const item = ready(); let n = -1, what = "";
    const run: typeof f.context.run = argv => { if (++n === fails) { what = argv.join(" "); return { code: 128, stdout: "", stderr: "disk error" }; } return f.context.run(argv); };
    let complete = false; try { complete = finish({ ...f.context, run }, "one").complete; } catch (error) { expect((error as Error).message).not.toBe(""); }
    // A commit that is not here is fetched and looked for again, so this proof rests on the second read.
    if (what.includes(" cat-file -e ")) { expect([what, complete]).toEqual([what, true]); continue; }
    expect([what, complete]).toEqual([what, false]);
    expect(f.archived).toEqual([]); expect(f.databases()).toEqual(["one"]); expect(existsSync(item.worktree!)).toBe(true); expect(f.branches()).toEqual(["main", "one"]); expect(readItem(f.context, "one")?.chats).toHaveLength(1);
  }
});

test("while a Claude chat waits, the record says only which item it was, whose, and why it ended", () => {
  f = fixture(); const item = begin("one", { chats: [{ harness: "claude", id: "c1" }], waits: "https://github.com/acme/demo/issues/1" }), sha = commit(item.worktree!, "one"); merge(f.work, "one");
  expect(finish(f.context, "one").kept.join()).toContain("finish --archived c1");
  expect<unknown>(readItem(f.context, "one")).toEqual({ name: "one", purpose: "p", owner: "owner-chat", repo: f.work, repository: "acme/demo", chats: [{ harness: "claude", id: "c1" }], ended: { how: "on main", tip: sha, merged: true }, bare: true });
  archived(f.context, "c1"); clean();
});

test("a replaced item that was made to end by a word since then stays", () => {
  f = fixture();
  const old = begin("old"); commit(old.worktree!, "old"); const next = begin("next", { replaces: "old" }); commit(next.worktree!, "next");
  set(f.context, "old", { ends: "word" }); merge(f.work, "next");
  expect(finish(f.context, "next")).toMatchObject({ complete: true, also: [] });
  expect(existsSync(old.worktree!)).toBe(true); expect(readItem(f.context, "old")).toMatchObject({ ends: "word" }); expect(f.branches()).toEqual(["main", "old"]);
});

test("a waiting chat says nothing about new work under the names of the ended items", () => {
  f = fixture();
  const old = begin("old"); commit(old.worktree!, "old"); const next = begin("next", { replaces: "old", chats: [{ harness: "claude", id: "c1" }] }); commit(next.worktree!, "next"); merge(f.work, "next");
  expect(finish(f.context, "next").kept.join()).toContain("finish --archived c1");
  expect(Object.keys(readItem(f.context, "next")!).sort()).toEqual(["bare", "chats", "ended", "name", "owner", "purpose", "repo", "repository"]);
  expect(readItem(f.context, "old")).toBeUndefined();
  const again = begin("old"), sha = commit(again.worktree!, "new work"); git(f.work, "branch", "next", "main");
  expect(archived(f.context, "c1").map(r => r.complete)).toEqual([true]);
  expect(readItem(f.context, "next")).toBeUndefined(); expect(readItem(f.context, "old")).toBeDefined(); expect(git(f.work, "rev-parse", "old")).toBe(sha); expect(f.branches()).toEqual(["main", "next", "old"]);
});

test("when only the replaced item's chat waits, its successor leaves no record", () => {
  f = fixture();
  const old = begin("old", { chats: [{ harness: "claude", id: "c1" }] }); commit(old.worktree!, "old"); const next = begin("next", { replaces: "old" }); commit(next.worktree!, "next"); merge(f.work, "next");
  expect(finish(f.context, "next").complete).toBe(false); expect(readItem(f.context, "next")).toBeUndefined();
  expect(archived(f.context, "c1").map(r => r.complete)).toEqual([true]); clean();
});

test("the hook is told only of a commit that was proven merged, not of one made meanwhile", () => {
  f = fixture(); const item = begin("one"), sha = commit(item.worktree!, "one"); merge(f.work, "one"); writeFileSync(join(item.worktree!, "left"), "");
  let reads = 0;
  const run: typeof f.context.run = argv => { const r = f.context.run(argv); if (argv.includes("--is-ancestor") && ++reads === 1) git(f.work, "update-ref", "refs/heads/one", git(f.work, "commit-tree", "-p", "one", "-m", "more", "one^{tree}")); return r; };
  expect(finishReady({ ...f.context, run }).map(r => r.complete)).toEqual([false]);
  expect(readItem(f.context, "one")!.proven).toBe(sha); expect(git(f.work, "rev-parse", "one")).not.toBe(sha);
});

test("a chat's own worktree gets a test database later, and the database ends with it", () => {
  f = fixture(); f.context.settings.resources.database!.create += '; echo made > "$VH_ADLC_WORKTREE/.env"';
  // What the hook writes when a chat starts in a worktree that its harness made.
  const item = begin("one", { resources: [], purpose: "worktree of claude chat owner-chat" }); writeItem(f.context, { ...readItem(f.context, "one")!, ends: "chat", written: undefined }); writeFileSync(join(item.worktree!, "node_modules"), "");
  expect(() => set(f.context, "one", { resources: ["other"] })).toThrow('no resource "other"');
  expect(() => set({ ...f.context, chat: "somebody" }, "one", { resources: ["database"] })).toThrow("only its responsible chat");
  expect(set(f.context, "one", { resources: ["database"], purpose: "fix the login" })).toMatchObject({ resources: ["database"], purpose: "fix the login" });
  set(f.context, "one", { resources: ["database"] });
  expect(readItem(f.context, "one")!.resources).toEqual(["database"]); expect(f.databases()).toEqual(["one"]);
  commit(item.worktree!, "one"); merge(f.work, "one");
  expect(finish(f.context, "one").removed.join()).not.toContain(".env in"); clean();
});

test("a resource whose making was cut off is on record, and goes once it was made again", () => {
  f = fixture(); const item = begin("one", { resources: [] }); f.refuse(argv => argv[0] === "sh", true);
  expect(() => set(f.context, "one", { resources: ["database"] })).toThrow("cut off"); f.refuse();
  expect(f.databases()).toEqual(["one"]); expect(readItem(f.context, "one")).toMatchObject({ resources: [], pending: ["database"] });
  commit(item.worktree!, "one"); merge(f.work, "one"); set(f.context, "one", { resources: ["database"] }); finish(f.context, "one"); clean();
});

test("a process that holds a finished item is named with its age, memory and CPU time, without its arguments, and keeps running", async () => {
  f = fixture();
  const item = begin("one"); commit(item.worktree!, "one"); merge(f.work, "one");
  const child = Bun.spawn([process.execPath, "-e", "console.log('up'); setInterval(() => {}, 1000)", "--token=hunter2"], { cwd: item.worktree!, stdout: "pipe", stderr: "ignore" });
  try {
    await child.stdout.getReader().read();
    const kept = finish({ ...f.context, busy: path => busy(f.context.run, path) }, "one").kept.join("\n");
    expect(kept).toMatch(new RegExp(`in use by [^/\\s]+ \\(process ${child.pid}, up (\\d+-)?[\\d:]+, \\d+ MB, CPU [-\\d:.]+\\)`));
    expect(kept).not.toContain("hunter2"); expect(kept).not.toContain(dirname(process.execPath));
    expect(child.exitCode).toBeNull(); expect(existsSync(item.worktree!)).toBe(true);
  } finally { child.kill(); await child.exited; }
});

test("a process that ends before its details are read is still named by its number", () => {
  f = fixture();
  const item = begin("one"); commit(item.worktree!, "one"); merge(f.work, "one");
  expect(finish({ ...f.context, busy: () => [2 ** 22 + 7] }, "one").kept.join()).toContain(`in use by process ${2 ** 22 + 7}`);
});
