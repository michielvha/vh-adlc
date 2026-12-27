import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { readItem } from "../../../plugins/vh-adlc/scripts/items/item";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { commit, fixture, git } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(120_000);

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
    const path = join(f.context.settings.worktrees, name), existed = existsSync(path), added = existed ? commit(path, name) : undefined;
    const item = start({ ...f.context, settings: { ...f.context.settings, max_running: 99 } }, { name, purpose: "p", resources: ["database"] });
    expect(f.trees()).toContain(item.worktree!);
    expect(f.databases()).toContain(name);
    expect(git(item.worktree!, "rev-parse", "HEAD")).toBe(added ?? item.start);
    // The record is that of an uncut start, except the list of files the start itself wrote: a person may have changed one in between.
    // Without that list, finish saves such a file instead of dropping it.
    const { written: now, ...record } = readItem(f.context, name)!;
    expect(record).toMatchObject({ purpose: "p", ends: "merge", owner: "owner-chat", branch: name, resources: ["database"], worktree: path });
    expect(now).toEqual(added || existed ? undefined : {});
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
