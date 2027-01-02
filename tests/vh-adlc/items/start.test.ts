import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { readItem } from "../../../plugins/vh-adlc/scripts/items/item";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { commit, fixture, git } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

let f: ReturnType<typeof fixture>;
afterEach(() => f.end());

test("start records the purpose and makes the worktree, branch and resource", () => {
  f = fixture();
  const item = start(f.context, { name: "one", purpose: "fix the login", resources: ["database"] });
  expect(readItem(f.context, "one")).toEqual(item);
  expect(item).toMatchObject({ purpose: "fix the login", ends: "merge", owner: "owner-chat", branch: "one", start: git(f.work, "rev-parse", "origin/main") });
  expect(f.trees()).toContain(item.worktree!);
  expect(git(f.work, "worktree", "list", "--porcelain")).toContain("locked vh-adlc item one: fix the login");
  expect(f.databases()).toEqual(["one"]);
});

test("a start cut off after any command and run again ends in the same state", () => {
  f = fixture();
  start(f.context, { name: "whole", purpose: "reference", resources: ["database"] });
  const steps = f.log.length;
  let kept = 0;
  for (const after of [false, true]) for (let cut = 1; cut <= steps; cut++) {
    // A new repository each time: every worktree in it adds commands, and then the last steps are never reached.
    f.end(); f = fixture();
    const name = `cut-${cut}-${after}`;
    let n = 0;
    f.refuse(() => ++n === cut, after);
    try { start(f.context, { name, purpose: "p", resources: ["database"] }); } catch (error) { expect((error as Error).message).toBe("cut off"); }
    expect(n).toBe(cut);
    f.refuse();
    // Somebody may already work there before the second run.
    const path = join(f.context.settings.worktrees, name), added = existsSync(path) ? commit(path, name) : undefined;
    const item = start({ ...f.context, settings: { ...f.context.settings, max_running: 99 } }, { name, purpose: "p", resources: ["database"] });
    expect(f.trees()).toContain(item.worktree!);
    expect(f.databases()).toContain(name);
    expect(git(item.worktree!, "rev-parse", "HEAD")).toBe(added ?? item.start);
    // The record is that of an uncut start. saved.test.ts has the case of a resource that writes files.
    const { written: now, ...record } = readItem(f.context, name)!;
    expect(record).toMatchObject({ purpose: "p", ends: "merge", owner: "owner-chat", branch: name, resources: ["database"], worktree: path });
    expect(now).toEqual({});
    if (added) kept++;
  }
  expect(kept).toBeGreaterThan(0);
});

test("start refuses on a blocked host, above the limit, without a purpose and for an unknown resource", () => {
  f = fixture();
  const go = (context: object, options: object) => () => start({ ...f.context, ...context }, { name: "x", purpose: "p", ...options });
  expect(go({ capacity: () => ({ ok: false, detail: "blocked /: 4 GiB free" }) }, {})).toThrow("4 GiB free");
  expect(go({}, { purpose: " " })).toThrow("purpose");
  expect(go({}, { resources: ["queue"] })).toThrow("queue");
  expect(go({}, { name: "../x" })).toThrow("name");
  const limited = { ...f.context, settings: { ...f.context.settings, max_running: 1 } };
  start(limited, { name: "first", purpose: "p", chats: [{ harness: "claude", id: "c1" }] });
  expect(() => start({ ...limited, running: () => true }, { name: "second", purpose: "p" })).toThrow("max_running");
  expect(f.trees()).toHaveLength(2);
});

test("the limit is the repository's number, the host's, the smaller of both, or the default", () => {
  const byDefault = { count: 3, origin: "by default (4 CPUs, 8 GiB memory)", own: false }, own = (count: number) => ({ count, origin: "from ~/.config/vh-adlc/max-running", own: true });
  const repository = "from max_running in .vh-adlc/items.yaml";
  for (const [max_running, sessions, limit, origin] of [
    [undefined, byDefault, 3, byDefault.origin], [2, byDefault, 2, repository], [5, byDefault, 5, repository],
    [undefined, own(5), 5, own(5).origin], [undefined, own(1), 1, own(1).origin], [5, own(4), 4, own(4).origin], [4, own(5), 4, repository],
  ] as const) {
    f = fixture();
    const c = { ...f.context, settings: { ...f.context.settings, max_running }, capacity: () => ({ ok: true, detail: "", sessions }), running: () => true };
    const go = (n: number) => start(c, { name: `i${n}`, purpose: "p", chats: [{ harness: "claude", id: `c${n}` }] });
    for (let n = 1; n <= limit; n++) go(n);
    expect(() => go(limit + 1)).toThrow(`at most ${limit} items run at once, ${origin}, and these still run: i1`);
    expect(f.trees()).toHaveLength(limit + 1);
    f.end();
  }
  f = fixture();
});
