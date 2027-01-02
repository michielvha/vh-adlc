// Each test is a way in which an ending once removed something that was not proven to be the item's own and merged.
import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawn, type Result } from "../../../plugins/vh-adlc/scripts/branches/branches";
import { adopt, unregistered } from "../../../plugins/vh-adlc/scripts/items/adopt";
import { archived, finish, finishReady } from "../../../plugins/vh-adlc/scripts/items/finish";
import { forge } from "../../../plugins/vh-adlc/scripts/items/forge";
import { busy } from "../../../plugins/vh-adlc/scripts/items/host";
import { alone, readItem, writeItem } from "../../../plugins/vh-adlc/scripts/items/item";
import { saved } from "../../../plugins/vh-adlc/scripts/items/saved";
import { set } from "../../../plugins/vh-adlc/scripts/items/set";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { status } from "../../../plugins/vh-adlc/scripts/items/status";
import { commit, fixture, git, merge } from "./fixture";

setDefaultTimeout(300_000);
const plugin = resolve(import.meta.dir, "../../../plugins/vh-adlc"), fakeGh = resolve(import.meta.dir, "../branches/fake-gh.ts");
let f: ReturnType<typeof fixture>;
afterEach(() => f.end());
const begin = (name: string, extra = {}) => start(f.context, { name, purpose: "p", resources: ["database"], ...extra });
/** An item whose branch is merged, and so could end. */
const done = (name: string, extra = {}) => { const item = begin(name, extra), sha = commit(item.worktree!, name); merge(f.work, name); return { item, sha, path: item.worktree! }; };
const whole = (name: string, reason: string) => {
  const before = readItem(f.context, name)!, result = finish(f.context, name);
  expect(result.kept.join("\n")).toContain(reason); expect(result).toMatchObject({ complete: false, removed: [] });
  expect(existsSync(before.worktree!)).toBe(true); expect(f.databases()).toContain(name); expect(f.branches()).toContain(name);
};
const pull = (number: number, ref: string, sha: string, more = {}) => ({ number, state: "closed", merged_at: "2026-11-01T00:00:00Z", head: { ref, sha, repo: { full_name: "acme/demo" } }, base: { ref: "main" }, ...more });

// Identity: a name says nothing about what has it now.

test("a worktree made again at the same path is not the item's", () => {
  f = fixture(); const { path } = done("a");
  git(f.work, "worktree", "unlock", path); git(f.work, "worktree", "remove", path); git(f.work, "worktree", "add", "-q", path, "a");
  whole("a", "is not the one this item");
});

test("a branch made again under the same name is not the item's", () => {
  f = fixture(); const { path } = done("a");
  git(path, "switch", "-q", "--detach"); git(f.work, "branch", "-D", "a"); git(path, "switch", "-q", "-c", "a", "main");
  commit(path, "other"); merge(f.work, "a");
  whole("a", "is not the one this item");
});

test("neither a clone nor a copy of a checkout carries an item's mark along", () => {
  f = fixture(); const { path } = done("a"), clone = join(f.dir, "clone"), copy = join(f.dir, "copy");
  git(f.dir, "clone", "-q", "--no-local", f.work, clone); git(clone, "remote", "set-url", "origin", f.origin); git(clone, "worktree", "add", "-q", join(f.dir, "cloned"), "-b", "a", "origin/a");
  // A copy of the main checkout holds the marks as bytes: its worktree entry and its Git settings.
  cpSync(f.work, copy, { recursive: true, verbatimSymlinks: true });
  const record = readItem(f.context, "a")!;
  for (const [repo, tree] of [[clone, join(f.dir, "cloned")], [copy, path]] as const) {
    writeItem(f.context, { ...record, repo, worktree: tree });
    const result = finish({ ...f.context, repo }, "a");
    expect(result.removed).toEqual([]); expect(result.kept.join()).toContain("is not the one this item");
  }
  writeItem(f.context, record);
  // A copy of the worktree's own folder still points at the original, which stays the only one listed.
  cpSync(path, join(f.dir, "twin"), { recursive: true });
  expect(finish(f.context, "a")).toMatchObject({ complete: true, kept: [] }); expect(existsSync(join(f.dir, "twin/a.txt"))).toBe(true);
});

test("a copied or renamed branch does not count as the item's", () => {
  f = fixture(); const { path } = done("a");
  git(f.work, "branch", "-c", "a", "b"); expect(git(f.work, "config", "--get", "branch.b.vh-adlc-item")).not.toBe("");
  writeItem(f.context, { ...readItem(f.context, "a")!, branch: "b" }); git(path, "switch", "-q", "b");
  whole2("a", "b", "is not the one this item");
});
function whole2(name: string, branch: string, reason: string) {
  const result = finish(f.context, name); expect(result.kept.join()).toContain(reason); expect(result.removed).toEqual([]); expect(f.branches()).toContain(branch);
}

test("an item of a version without marks is kept until somebody registers its worktree again", () => {
  f = fixture(); const { path } = done("a"), admin = git(path, "rev-parse", "--absolute-git-dir");
  Bun.spawnSync(["rm", join(admin, "vh-adlc-item")]); git(f.work, "config", "--unset", "branch.a.vh-adlc-item");
  whole("a", "start a --here");
  start(f.context, { name: "a", purpose: "p", here: path });
  expect(finish(f.context, "a").complete).toBe(true);
});

test("an item that replaces another ends only that one, not a later item with its name", () => {
  f = fixture(); begin("old"); const next = begin("a", { replaces: "old" });
  finish(f.context, "old", { word: "dropped" });
  const fresh = start({ ...f.context, chat: "other" }, { name: "old", purpose: "different", resources: ["database"] }); commit(fresh.worktree!, "private");
  commit(next.worktree!, "work"); merge(f.work, "a");
  expect(finish(f.context, "a")).toMatchObject({ complete: true, also: [] });
  expect(existsSync(fresh.worktree!)).toBe(true); expect(f.databases()).toEqual(["old"]); expect(f.branches()).toContain("old");
});

test("a parent that ended and whose name is used again does not hold or end the child of the first one", () => {
  f = fixture(); const child = begin("child"), parent = begin("batch"); commit(child.worktree!, "child"); git(parent.worktree!, "merge", "-q", "child");
  expect(finish(f.context, "child", { into: "batch" }).complete).toBe(true);
  writeItem(f.context, { ...readItem(f.context, "batch")!, id: "another" });
  expect(finish(f.context, "batch", { word: "dropped" }).also).toEqual([]); expect(f.branches()).toContain("child");
});

test("a worktree on a branch name that was merged before is new work until it has a commit", () => {
  f = fixture(); const tip = git(f.work, "rev-parse", "HEAD"), path = join(f.dir, "external");
  f.pulls([pull(42, "a", tip)]); git(f.work, "worktree", "add", "-q", "-b", "a", path, tip);
  start(f.context, { name: "a", purpose: "new", here: path });
  expect(finishReady(f.context)).toEqual([]); expect(existsSync(path)).toBe(true);
  const sha = commit(path, "work"); f.pulls([pull(42, "a", tip), pull(43, "a", sha)]);
  expect(finishReady(f.context).map(r => r.complete)).toEqual([true]);
});

test("adopt refuses a name that belongs to another worktree by now", async () => {
  f = fixture(); const path = join(f.dir, "loose"); git(f.work, "worktree", "add", "-q", "-b", "loose", path);
  const [entry] = await unregistered(f.context, "this host");
  start(f.context, { name: "loose", branch: "other", purpose: "same" });
  const result = await adopt(f.context, [{ ...entry!, ends: "merge", purpose: "same" }]);
  expect(result.registered).toEqual([]); expect(result.refused.join()).toContain("another worktree");
});

// Proof: it holds for this moment only.

test("a retry proves the merge again, so a rewritten default branch keeps the rest", () => {
  f = fixture(); const base = git(f.work, "rev-parse", "main"), { sha, path } = done("a");
  f.refuse(argv => argv[0] === "sh"); expect(() => finish(f.context, "a")).toThrow("cut off"); f.refuse();
  expect(readItem(f.context, "a")!.ended).toBeDefined();
  git(f.work, "reset", "-q", "--hard", base); git(f.work, "push", "-q", "--force", "origin", "main");
  whole("a", "not proven merged"); expect(git(f.work, "for-each-ref", "--contains", sha)).toContain("refs/heads/a"); expect(existsSync(path)).toBe(true);
});

test("a branch on GitHub that this host did not push and that is not at the merged commit keeps the item", () => {
  f = fixture(); const elsewhere = join(f.dir, "away"); git(f.dir, "clone", "-q", f.origin, elsewhere);
  const item = begin("a"), path = item.worktree!; commit(path, "first"); commit(path, "second"); merge(f.work, "a"); git(elsewhere, "push", "-q", "origin", "HEAD:refs/heads/a");
  whole("a", "on GitHub"); expect(f.remote()).toEqual(["a", "main"]);
  // An older commit that this host pushed itself is its own.
  git(elsewhere, "push", "-q", "origin", ":a"); expect(existsSync(path)).toBe(true);
  git(f.work, "push", "-q", "origin", "a^:refs/heads/a"); expect(finish(f.context, "a").complete).toBe(true); expect(f.remote()).toEqual(["main"]);
});

test("a branch on GitHub that was made again after a cut keeps its place", () => {
  f = fixture(); const { path } = done("a"); git(path, "push", "-q", "origin", "a");
  f.refuse(argv => argv[3] === "update-ref" && argv[4] === "-d" && argv[5] === "refs/heads/a", true);
  expect(finish(f.context, "a").complete).toBe(false); f.refuse(); expect(f.remote()).toEqual(["main"]);
  const other = join(f.dir, "other"); git(f.dir, "clone", "-q", f.origin, other); git(other, "push", "-q", "origin", "main^:refs/heads/a");
  expect(finish(f.context, "a").complete).toBe(false); expect(f.remote()).toEqual(["a", "main"]);
});

test("a child keeps its branch while its parent is open, also when it was merged by itself", () => {
  f = fixture(); const a = begin("a"), b = begin("b"); commit(a.worktree!, "child"); git(b.worktree!, "merge", "-q", "a");
  expect(finish(f.context, "a", { into: "b" }).complete).toBe(true); merge(f.work, "a");
  const result = finish(f.context, "a"); expect(result.complete).toBe(false); expect(result.kept.join()).toContain("b"); expect(f.branches()).toContain("a");
  commit(b.worktree!, "rest"); merge(f.work, "b"); expect(finish(f.context, "b").complete).toBe(true); expect(f.branches()).toEqual(["main"]);
});

test("a replaced item that is made to end by a word in the last moment stays", () => {
  f = fixture(); const old = begin("old"); commit(old.worktree!, "old"); const next = begin("a", { replaces: "old" }); commit(next.worktree!, "a");
  // Another item ends in between, so the look at the ending is old by the time the lock is taken.
  const kid = begin("kid"); commit(kid.worktree!, "kid"); git(next.worktree!, "merge", "-q", "--no-edit", "kid"); expect(finish(f.context, "kid", { into: "a" }).complete).toBe(true); merge(f.work, "a");
  const record = join(f.context.state, "acme-demo", "kid.lock"); let changed = false;
  const stateful = { ...f.context, run: ((argv: string[]) => { if (!changed && existsSync(record)) { changed = true; writeItem(f.context, { ...readItem(f.context, "old")!, ends: "word" }); } return f.context.run(argv); }) as typeof f.context.run };
  finish(stateful, "a"); expect(changed).toBe(true);
  expect(existsSync(old.worktree!)).toBe(true); expect(f.branches()).toContain("old");
});

test("a commit made on no branch while the worktree goes can still be reached", () => {
  f = fixture(); const { path } = done("a"); let fresh = "";
  f.refuse(argv => { if (!fresh && argv[3] === "worktree" && argv[4] === "remove") { git(path, "switch", "-q", "--detach"); fresh = commit(path, "last"); } return false; });
  const result = finish(f.context, "a"); f.refuse();
  expect(fresh).not.toBe(""); expect(git(f.work, "for-each-ref", "--contains", fresh)).toContain("refs/vh-adlc/ended/a/"); expect(result.kept.concat(result.removed).join()).toContain(fresh.slice(0, 12));
});

// Resources and local files.

test("the resource of another item is never taken over by a failed request", () => {
  f = fixture(); const shared = join(f.dir, "shared");
  f.context.settings.resources.database = { create: `mkdir "${shared}"`, remove: `rmdir "${shared}"` };
  begin("owner", { ends: "word" }); const a = begin("a", { resources: [] });
  expect(() => set(f.context, "a", { resources: ["database"] })).toThrow("making database failed");
  expect(readItem(f.context, "a")).toMatchObject({ resources: [] }); expect(readItem(f.context, "a")!.pending ?? []).toEqual([]);
  commit(a.worktree!, "work"); merge(f.work, "a"); expect(finish(f.context, "a").complete).toBe(true); expect(existsSync(shared)).toBe(true);
});

test("asking again for a resource that is there runs nothing", () => {
  f = fixture(); const calls = join(f.dir, "calls");
  f.context.settings.resources.database = { create: `printf x >> "${calls}"`, remove: "true" };
  begin("a"); set(f.context, "a", { resources: ["database", "database"] }); start(f.context, { name: "a", purpose: "p", resources: ["database"] });
  expect(readFileSync(calls, "utf8")).toBe("x"); expect(readItem(f.context, "a")!.resources).toEqual(["database"]);
});

test("a resource whose making was cut off is never removed on a guess", () => {
  f = fixture(); const item = begin("a", { resources: [] }); f.refuse(argv => argv[0] === "sh", true);
  expect(() => set(f.context, "a", { resources: ["database"] })).toThrow("cut off"); f.refuse();
  commit(item.worktree!, "a"); merge(f.work, "a"); whole("a", "set a --resource database");
  set(f.context, "a", { resources: ["database"] }); expect(finish(f.context, "a").complete).toBe(true); expect(f.databases()).toEqual([]);
});

test("the resource commands get the item's own ID, which a later item with the name does not have", () => {
  f = fixture(); const seen = join(f.dir, "ids"); f.context.settings.resources.database = { create: `echo "$VH_ADLC_ITEM_ID" >> "${seen}"`, remove: `echo "$VH_ADLC_ITEM_ID" >> "${seen}"` };
  const { item } = done("a"); finish(f.context, "a"); const again = begin("a");
  expect(readFileSync(seen, "utf8").trim().split("\n")).toEqual([item.id, item.id, again.id]); expect(again.id).not.toBe(item.id);
});

test("a hand-edited local file is saved before the resource's remover can take it", () => {
  f = fixture(); writeFileSync(join(f.work, ".gitignore"), ".env\n");
  f.context.settings.resources.database = { create: 'test -f "$VH_ADLC_WORKTREE/.env" || printf generated > "$VH_ADLC_WORKTREE/.env"', remove: 'rm -f "$VH_ADLC_WORKTREE/.env"' };
  const { path } = { path: begin("a").worktree! }; writeFileSync(join(path, ".env"), "hand-edited"); commit(path, "work"); merge(f.work, "a");
  expect(finish(f.context, "a").complete).toBe(true);
  expect(saved(f.context).map(s => readFileSync(join(s.folder, s.path), "utf8"))).toEqual(["hand-edited"]);
});

test("a file written while the resource goes keeps the worktree", () => {
  f = fixture(); f.context.settings.resources.database!.remove = 'echo new > "$VH_ADLC_WORKTREE/notes.md"'; const { path } = done("a");
  expect(finish(f.context, "a").kept.join()).toContain("changed or untracked files"); expect(existsSync(join(path, "notes.md"))).toBe(true);
});

// Reads: what is cut short is not an answer.

const cutting = (match: (argv: string[]) => boolean, change: (out: string) => string) => { const run = f.context.run; f.context.run = argv => { const r = run(argv); return match(argv) ? { ...r, stdout: change(r.stdout) } : r; }; };

test("a shortened list of worktrees keeps the item", () => {
  f = fixture(); const { path } = done("a"); writeFileSync(join(path, "untracked"), "work");
  cutting(argv => argv[3] === "worktree" && argv[4] === "list", out => out.slice(0, out.indexOf("\0\0") + 2) || out.split("\n\n")[0] + "\n\n");
  whole("a", "list of worktrees is incomplete"); expect(readItem(f.context, "a")!.ended).toBeUndefined();
});

for (const short of ["", "[[", "[]"]) test(`a GitHub list cut to "${short}" ${short === "[]" ? "without a page" : "in the middle"} keeps the item`, () => {
  f = fixture(); const { sha, path } = done("a"); git(path, "push", "-q", "origin", "a");
  f.pulls([pull(42, "another", sha, { state: "open", merged_at: null, base: { ref: "a" } })]);
  cutting(argv => argv[0] === "gh" && argv.some(x => x.includes("state=open")), () => short);
  let kept = ""; try { kept = finish(f.context, "a").kept.join(); } catch (error) { kept = String(error); }
  expect(kept).toContain("GitHub"); expect(f.remote()).toEqual(["a", "main"]); expect(existsSync(path)).toBe(true); expect(f.databases()).toEqual(["a"]);
});

test("a GitHub answer that came with an error message keeps the item", () => {
  f = fixture(); const { sha, path } = done("a"); git(path, "push", "-q", "origin", "a");
  f.pulls([pull(42, "another", sha, { state: "open", merged_at: null, base: { ref: "a" } })]);
  const run = f.context.run; f.context.run = argv => argv[0] === "gh" && argv.some(x => x.includes("state=open")) ? { code: 0, stdout: "[[]]", stderr: "a page could not be read" } : run(argv);
  whole("a", "GitHub"); expect(f.remote()).toEqual(["a", "main"]);
});

test("an open pull request on the branch keeps the whole item, not only the branch", () => {
  f = fixture(); const { sha, path } = done("a"); git(path, "push", "-q", "origin", "a"); f.pulls([pull(42, "another", sha, { state: "open", merged_at: null, base: { ref: "a" } })]);
  whole("a", "#42");
});

test("a process list that failed or stops short is an error, and one that lsof could not complete is read", () => {
  f = fixture(); const { path } = done("a"), platform = Object.getOwnPropertyDescriptor(process, "platform")!, me = process.pid;
  const list = (code: number, stdout: string) => busy(argv => argv[0] === "ps" ? { code: 0, stdout: `4242 1 sleep 30\n${me} 1 bun\n`, stderr: "" } : { code, stdout, stderr: "" }, path);
  Object.defineProperty(process, "platform", { value: "darwin" });
  try {
    for (const [code, out] of [[2, `p4242\nn/\np${me}\nn/\nend 2\n`], [0, `p${me}\nn/\n`], [0, "p1\nn/\nend 0\n"], [0, "p1\nn/\nend 2\n"]] as const) expect(() => list(code, out)).toThrow("running processes");
    expect(list(0, `p4242\nn${path}/x\np${me}\nn/\nend 1\n`)).toEqual([4242]);
  } finally { Object.defineProperty(process, "platform", platform); }
});

test("a process that began between the two lists, or in a folder lsof writes with escapes, counts", () => {
  f = fixture(); const { path } = done("a"), platform = Object.getOwnPropertyDescriptor(process, "platform")!, me = process.pid;
  const list = (folder: string, dir: string) => busy(argv => ({ code: 0, stdout: argv[0] === "ps" ? `${me} 1 bun\n` : `p4242\nn${folder}\np${me}\nn/\nend 0\n`, stderr: "" }), dir);
  Object.defineProperty(process, "platform", { value: "darwin" });
  try { expect(list(path, path)).toEqual([4242]); expect(list("/tmp/x-\\xc3\\xa9/sub", "/tmp/x-é")).toEqual([4242]); } finally { Object.defineProperty(process, "platform", platform); }
});

test("a worktree path with a line break is read whole", () => {
  f = fixture(); const path = join(f.dir, "new\nline"); git(f.work, "worktree", "add", "-q", "-b", "loose", path);
  expect(status(f.context, forge(() => ({ code: 0, stdout: "[]", stderr: "" }), "acme/demo", []), "this host").unregistered).toEqual([{ path, branch: "loose" }]);
});

test("a record with something this version does not know keeps everything", () => {
  f = fixture(); done("a"); writeItem(f.context, { ...readItem(f.context, "a")!, volumes: ["data"] } as never); whole("a", "volumes");
});

test("a record with something this version does not know stays after its chat is archived", () => {
  f = fixture(); done("a", { chats: [{ harness: "claude", id: "c1" }] }); finish(f.context, "a");
  writeItem(f.context, { ...readItem(f.context, "a")!, volumes: ["data"] } as never);
  const [result] = archived(f.context, "c1");
  expect(result!.complete).toBe(false); expect(result!.kept.join()).toContain("volumes"); expect(readItem(f.context, "a")).toHaveProperty("volumes");
});

test("a resource without a remover, or scripts that cannot be read, keep the whole item", () => {
  f = fixture(); done("a", { chats: [{ harness: "codex", id: "x1" }] });
  const { resources } = f.context.settings; f.context.settings.resources = {}; whole("a", "no longer say how to remove");
  f.context.settings.resources = resources; f.context.settings.scripts = ["nowhere.sh"]; whole("a", "scripts"); expect(f.archived).toEqual([]);
});

test("a branch that cannot be read is not a branch that is gone", () => {
  f = fixture(); const { path } = done("a"); f.refuse(argv => argv[0] === "sh"); expect(() => finish(f.context, "a")).toThrow("cut off"); f.refuse(); commit(path, "more");
  const run = f.context.run, about = (argv: string[]) => argv[0] === "git" && argv.some(x => x.startsWith("refs/heads/a")) && !argv.includes("reflog") && !argv.includes("merge-base");
  for (const answer of [{ code: 1, stdout: "", stderr: "", timedOut: true }, { code: 128, stdout: "", stderr: "" }, { code: 0, stdout: "", stderr: "warning: ignoring broken ref refs/heads/a" }]) {
    f.context.run = argv => about(argv) ? answer : run(argv);
    const result = finish(f.context, "a"); expect(result.complete).toBe(false); expect(result.removed).toEqual([]);
  }
  expect(spawn(["sh", "-c", "kill -9 $$"]).code).toBeGreaterThan(1);
  expect(existsSync(path)).toBe(true); expect(f.databases()).toEqual(["a"]);
});

test("a worktree that was moved keeps the item", () => {
  f = fixture(); const { path } = done("a"), moved = join(f.dir, "moved"); git(path, "switch", "-q", "--detach");
  git(f.work, "worktree", "unlock", path); git(f.work, "worktree", "move", path, moved);
  const result = finish(f.context, "a"); expect(result.kept.join()).toContain(moved); expect(result.removed).toEqual([]); expect(f.databases()).toEqual(["a"]);
});

test("a resource that went is off the record, so a later run does not remove it again", () => {
  f = fixture(); const calls = join(f.dir, "calls"); f.context.settings.resources.queue = { create: "true", remove: "exit 1" }; f.context.settings.resources.database!.remove = `echo x >> "${calls}"`;
  done("a", { resources: ["database", "queue"] }); expect(finish(f.context, "a").kept.join()).toContain("queue"); expect(readItem(f.context, "a")!.resources).toEqual(["queue"]);
  finish(f.context, "a"); expect(readFileSync(calls, "utf8")).toBe("x\n");
});

test("an end that was cut off can still go into a parent, and then keeps its branch and record", () => {
  f = fixture(); const { path } = done("a"); f.refuse(argv => argv[0] === "sh"); expect(() => finish(f.context, "a")).toThrow("cut off"); f.refuse();
  begin("b"); expect(finish(f.context, "a", { into: "b" }).complete).toBe(true);
  expect(existsSync(path)).toBe(false); expect(f.branches()).toContain("a"); expect(readItem(f.context, "a")).toMatchObject({ into: { name: "b" } }); expect(readItem(f.context, "a")!.ended).toBeUndefined();
});

// Two at once.

test("a lock is never empty, and one whose process is gone is taken over once", () => {
  f = fixture(); begin("a"); const path = join(f.context.state, "acme-demo", "a.lock");
  alone(f.context, "a", () => { expect(readFileSync(path, "utf8")).toBe(String(process.pid)); expect(() => alone(f.context, "a", () => 0)).toThrow("is being changed"); });
  writeFileSync(path, "999999999"); expect(alone(f.context, "a", () => 1)).toBe(1); expect(existsSync(path)).toBe(false);
  // Written by something else or not whole: nobody can say that its owner is gone.
  writeFileSync(path, ""); expect(() => alone(f.context, "a", () => 1)).toThrow("is being changed");
});

// Chats and hooks.

test("finish --archived takes a Claude chat only", () => {
  f = fixture(); const { path } = done("a", { chats: [{ harness: "codex", id: "x1" }] });
  expect(() => archived(f.context, "x1")).toThrow("Codex chat"); expect(existsSync(path)).toBe(true);
  expect(finish(f.context, "a").complete).toBe(true); expect(f.archived).toEqual(["x1"]);
});

test("the reminder's command works with a space in the path, and the turn after it starts the cleanup itself", async () => {
  f = fixture(); f.context.state = join(f.dir, "xdg/vh-adlc/items"); const space = join(f.dir, "work space"); renameSync(f.work, space); f.context.repo = space;
  mkdirSync(join(space, ".vh-adlc")); writeFileSync(join(space, ".vh-adlc/items.yaml"), "schema_version: 1\nworktrees: ../trees\n"); commit(space, "settings"); git(space, "push", "-q", "origin", "HEAD:main"); git(space, "remote", "set-head", "origin", "main");
  const bin = join(f.dir, "bin"); mkdirSync(bin); writeFileSync(join(bin, "gh"), `#!/bin/sh\nexec "${process.execPath}" "${fakeGh}" "$@"\n`); chmodSync(join(bin, "gh"), 0o755);
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, CODEX_THREAD_ID: "owner-chat", CLAUDE_PLUGIN_ROOT: plugin, HOME: f.dir, VH_ADLC_ITEMS_PLATFORM: "none", BRANCHES_FIXTURE: join(f.dir, "github.json"), XDG_STATE_HOME: join(f.dir, "xdg"), XDG_CONFIG_HOME: join(f.dir, "config"), CLAUDE_CONFIG_DIR: join(f.dir, "claude"), CODEX_HOME: join(f.dir, "codex") };
  const hook = (active: boolean) => Bun.spawnSync(["bun", join(plugin, "scripts/items/hook.ts")], { cwd: space, env, stdin: Buffer.from(JSON.stringify({ cwd: space, hook_event_name: "Stop", session_id: "owner-chat", stop_hook_active: active })), stdout: "pipe", stderr: "pipe" }).stdout.toString();
  const ready = (name: string) => { const item = start(f.context, { name, purpose: "p" }); commit(item.worktree!, name); merge(space, name); return item.worktree!; };
  const one = ready("one"), command = (JSON.parse(hook(false)) as { reason: string }).reason.match(/Run: ([^\n]+)/)![1]!;
  const ran = Bun.spawnSync(["sh", "-c", command], { cwd: f.dir, env, stdout: "pipe", stderr: "pipe" });
  expect(ran.stderr.toString()).toBe(""); expect(existsSync(one)).toBe(false);
  const two = ready("two"); hook(false); expect(existsSync(two)).toBe(true); expect(hook(true)).toBe("");
  for (let n = 0; n < 100 && existsSync(two); n++) await Bun.sleep(200);
  expect(existsSync(two)).toBe(false);
});

// What the reading of 86ee385d showed.

/** What the hook writes for a chat that starts in a worktree nobody registered. */
const session = (name: string, from: string) => {
  const path = join(f.dir, name); git(f.work, "worktree", "add", "-q", "-b", name, path, from);
  return start(f.context, { name, purpose: "p", ends: "chat", here: path, chats: [{ harness: "codex", id: "x1" }] });
};
const unmerged = () => { git(f.work, "switch", "-q", "-c", "elsewhere"); const sha = commit(f.work, "elsewhere"); git(f.work, "switch", "-q", "main"); return sha; };

test("a chat's worktree that began at an unmerged commit stays when the chat is archived", () => {
  f = fixture(); f.context.stored = () => true; const sha = unmerged(), item = session("wip", sha); git(f.work, "push", "-q", "origin", "wip"); git(f.work, "branch", "-q", "-D", "elsewhere");
  expect(finishReady(f.context)).toEqual([]);
  const result = finish(f.context, "wip"); expect(result).toMatchObject({ complete: false, removed: [] }); expect(result.kept.join()).toContain("not proven merged");
  expect(existsSync(item.worktree!)).toBe(true); expect(f.remote()).toEqual(["main", "wip"]); expect(f.branches()).toContain("wip");
});

test("a worktree that somebody locked stays", () => {
  f = fixture(); f.context.stored = () => true; const item = session("wip", "main"); git(f.work, "worktree", "unlock", item.worktree!); git(f.work, "worktree", "lock", "--reason", "keep", item.worktree!);
  const result = finish(f.context, "wip"); expect(result).toMatchObject({ complete: false, removed: [] }); expect(result.kept.join()).toContain("not by this item: keep"); expect(existsSync(item.worktree!)).toBe(true);
});

test("dropped work leaves its branch on GitHub and says so", () => {
  f = fixture(); const item = begin("a"); commit(item.worktree!, "a"); git(f.work, "push", "-q", "origin", "a");
  const result = finish(f.context, "a", { word: "dropped" }); expect(result.complete).toBe(true); expect(result.left).toContain("origin/a");
  expect(f.remote()).toEqual(["a", "main"]); expect(f.branches()).toEqual(["main"]);
});

test("a pull request merged before a worktree without work of its own was registered proves nothing about it", () => {
  f = fixture(); const sha = unmerged(); f.pulls([pull(42, "a", sha)]);
  const path = join(f.dir, "loose"); git(f.work, "worktree", "add", "-q", "-b", "a", path, sha);
  expect(start(f.context, { name: "a", purpose: "p", here: path }).earlier).toEqual([42]);
  expect(finish(f.context, "a").complete).toBe(false); expect(existsSync(path)).toBe(true);
});

test("a chat's worktree that later ends by its merge is not ended by an earlier pull request", () => {
  f = fixture(); const sha = unmerged(); f.pulls([pull(42, "a", sha)]);
  const item = session("a", sha); writeItem(f.context, { ...readItem(f.context, "a")!, earlier: [], chats: [] });
  expect(finish(f.context, "a").complete).toBe(false);
  set(f.context, "a", { ends: "merge" }); expect(finish(f.context, "a").complete).toBe(false); expect(existsSync(item.worktree!)).toBe(true);
});

test("a squash of the parent ends the child's branch too", () => {
  f = fixture(); const a = begin("a"), b = begin("b"); commit(a.worktree!, "child"); git(b.worktree!, "merge", "-q", "a"); const sha = commit(b.worktree!, "rest");
  expect(finish(f.context, "a", { into: "b" }).complete).toBe(true); f.pulls([pull(7, "b", sha)]);
  expect(finish(f.context, "b").complete).toBe(true); expect(f.branches()).toEqual(["main"]); expect(readItem(f.context, "a")).toBeUndefined();
});

test("a child's branch that moved on after it went into its parent stays when the parent is dropped", () => {
  f = fixture(); const a = begin("a"), b = begin("b"); commit(a.worktree!, "child"); git(b.worktree!, "merge", "-q", "a"); finish(f.context, "a", { into: "b" });
  git(f.work, "switch", "-q", "a"); const more = commit(f.work, "more"); git(f.work, "switch", "-q", "main");
  const result = finish(f.context, "b", { word: "dropped" }); expect(result.complete).toBe(false); expect(git(f.work, "rev-parse", "a")).toBe(more);
});

test("a branch below the name of one that is gone is not taken for it", () => {
  f = fixture(); const { path } = done("a"); f.refuse(argv => argv[3] === "update-ref" && argv[5] === "refs/heads/a", true); finish(f.context, "a"); f.refuse();
  expect(existsSync(path)).toBe(false); git(f.work, "branch", "a/b", "main");
  expect(finish(f.context, "a").complete).toBe(true); expect(f.branches()).toEqual(["a/b", "main"]);
});

test("a program started from a folder with a space in its name counts as in use", () => {
  f = fixture(); const platform = Object.getOwnPropertyDescriptor(process, "platform")!, me = process.pid;
  Object.defineProperty(process, "platform", { value: "darwin" });
  try { expect(busy(argv => ({ code: 0, stdout: argv[0] === "ps" ? `${me} 1 bun\n4242 1 sh /x/work space/run.sh now\n` : `p${me}\nn/\np4242\nn/\nend 0\n`, stderr: "" }), "/x/work space")).toEqual([4242]); } finally { Object.defineProperty(process, "platform", platform); }
});

test("ignored files that Git listed with an error, or not to the end, keep the item", () => {
  f = fixture(); done("a"); const run = f.context.run;
  for (const spoil of [(r: Result) => ({ ...r, stderr: "warning: could not open directory" }), (r: Result) => ({ ...r, stdout: ".en" })]) {
    f.context.run = argv => argv.includes("--directory") ? spoil(run(argv)) : run(argv);
    const result = finish(f.context, "a"); expect(result.complete).toBe(false); expect(result.kept.join()).toContain("ignored files"); expect(existsSync(readItem(f.context, "a")!.worktree!)).toBe(true);
  }
  f.context.run = argv => argv.includes("refs/worktree/") ? { ...run(argv), stderr: "warning: ignoring broken ref" } : run(argv);
  expect(finish(f.context, "a").kept.join()).toContain("per-worktree ref");
});

test("status is incomplete when GitHub answered with an error message or a merge could not be read", () => {
  f = fixture(); begin("a");
  expect(forge(() => ({ code: 0, stdout: "[]", stderr: "a page is missing" }), "acme/demo", []).unread).toHaveLength(3);
  const run = f.context.run, clean = forge(() => ({ code: 0, stdout: "[]", stderr: "" }), "acme/demo", []);
  f.context.run = argv => argv.includes("fetch") ? { code: 1, stdout: "", stderr: "no network" } : run(argv);
  expect(status(f.context, clean, "this host").unread.join()).toContain("no network");
});

test("start refuses an item that is there with another ending", () => {
  f = fixture(); begin("a"); expect(() => begin("a", { ends: "word" })).toThrow("ends by a merge"); expect(readItem(f.context, "a")!.ends).toBe("merge");
});

// Locks that a client puts on the worktrees it makes.

/** A merged item whose worktree holds this lock instead of the item's own, and which has the Claude chat session_1. */
const locked = (reason: string) => {
  const { path } = done("a", { chats: [{ harness: "claude", id: "session_1" }] });
  git(f.work, "worktree", "unlock", path); git(f.work, "worktree", "lock", "--reason", reason, path); return path;
};
const stays = (path: string, reason: string) => { const result = finish(f.context, "a"); expect(result).toMatchObject({ complete: false, removed: [] }); expect(result.kept.join()).toContain(reason); expect(existsSync(path)).toBe(true); };

test("the client's lock for the item's own chat holds until that chat is on record as archived, and then all goes", () => {
  f = fixture(); const path = locked(`claude agent bridge-cse_1 (pid ${process.pid} start 1)`);
  f.context.running = () => true; stays(path, "still runs"); expect(() => archived(f.context, "session_1")).toThrow("still runs");
  f.context.running = () => false; stays(path, "finish --archived session_1");
  expect(archived(f.context, "session_1").map(r => r.complete)).toEqual([true]);
  expect(existsSync(path)).toBe(false); expect(readItem(f.context, "a")).toBeUndefined(); expect(f.branches()).toEqual(["main"]);
});

test("the archived chat's lock counts again when that chat runs again", () => {
  f = fixture(); const path = locked("claude agent bridge-cse_1 (pid 1 start 1)"); writeFileSync(join(path, "untracked"), "x"); archived(f.context, "session_1");
  expect(existsSync(path)).toBe(true); rmSync(join(path, "untracked")); f.context.running = id => id === "session_1"; stays(path, "locked");
});

for (const [whose, reason] of [["another chat's", "claude agent bridge-cse_2 (pid 1 start 1)"], ["a person's", "keep this"], ["an unreadable", "claude agent bridge-cse_1"], ["a longer", "claude agent bridge-cse_1 (pid 1 start 1) and mine"]] as const) test(`${whose} lock holds, also when the item's chat is archived`, () => {
  f = fixture(); const path = locked(reason); expect(archived(f.context, "session_1").map(r => r.complete)).toEqual([false]); stays(path, reason);
});

test("a subagent's lock holds while its process lives", () => {
  f = fixture(); const start = process.platform === "linux" ? readFileSync("/proc/self/stat", "utf8").split(") ").at(-1)!.split(" ")[19] : "1", path = locked(`claude agent agent-a1 (pid ${process.pid} start ${start})`);
  archived(f.context, "session_1"); stays(path, "agent-a1");
  git(f.work, "worktree", "unlock", path); git(f.work, "worktree", "lock", "--reason", `claude agent agent-a1 (pid ${2 ** 22 + 1} start 1)`, path);
  expect(finish(f.context, "a").complete).toBe(true); expect(existsSync(path)).toBe(false);
});

test("a new purpose does not replace somebody else's lock", () => {
  f = fixture(); const path = locked("keep this"); set(f.context, "a", { purpose: "other" }); stays(path, "keep this");
});
