import { afterEach, beforeEach, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { archiveCodex, chats, type Places } from "../../../plugins/vh-adlc/scripts/items/chats";
import { items, readItem } from "../../../plugins/vh-adlc/scripts/items/item";
import { archived, finish } from "../../../plugins/vh-adlc/scripts/items/finish";
import { set, take } from "../../../plugins/vh-adlc/scripts/items/set";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { commit, fixture, git, merge } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

let dir: string, p: Places, f: ReturnType<typeof fixture> | undefined;
beforeEach(() => { dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-chats-"))); p = { claude: join(dir, "claude"), codex: join(dir, "codex") }; });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); f?.end(); f = undefined; });

const claude = (name: string, value: unknown) => { mkdirSync(join(p.claude, "sessions"), { recursive: true }); writeFileSync(join(p.claude, "sessions", name), typeof value === "string" ? value : JSON.stringify(value)); };
const codex = (id: string, events: string[], lock = false) => {
  const day = join(p.codex, "sessions/2026/12/27"), rollout = join(day, `rollout-2026-12-27T07-00-00-${id}.jsonl`);
  mkdirSync(day, { recursive: true }); mkdirSync(join(p.codex, "thread-writer-locks"), { recursive: true });
  writeFileSync(rollout, events.map(type => JSON.stringify({ type: "event_msg", payload: { type } })).join("\n") + "\n");
  if (lock) writeFileSync(join(p.codex, "thread-writer-locks", `${id}.lock`), "");
  return rollout;
};

test("a Claude chat runs while its process does, by either of its IDs", () => {
  claude("1.json", { pid: process.pid, sessionId: "local", bridgeSessionId: "session_app", status: "waiting", waitingFor: "permission prompt" });
  claude("2.json", { pid: 2 ** 22 + 1, sessionId: "gone" });
  const seen = chats(p);
  expect(seen.running("local")).toBe(true); expect(seen.running("session_app")).toBe(true);
  expect(seen.running("gone")).toBe(false); expect(seen.running("never")).toBe(false);
  expect(seen.waiting("session_app")).toBe("permission prompt");
  if (process.platform === "linux") { claude("1.json", { pid: process.pid, procStart: "1", sessionId: "reused" }); expect(chats(p).running("reused")).toBe(false); }
});

test("a host without a session folder has no Claude chats, and an unreadable record is an error, not an absence", () => {
  expect(chats(p).running("any")).toBe(false);
  claude("1.json", "{ half");
  expect(() => chats(p).running("any")).toThrow("1.json");
});

test("a Codex chat runs while a process holds it and its last turn is open", () => {
  codex("idle", ["task_started", "task_complete"], true); codex("open", ["task_started", "task_complete", "task_started"], true); codex("crashed", ["task_started"]);
  codex("stopped", ["task_started", "turn_aborted"], true);
  const held = chats({ ...p, held: () => true });
  expect(["idle", "open", "crashed", "stopped"].map(held.running)).toEqual([false, true, false, false]);
  expect(chats({ ...p, held: () => false }).running("open")).toBe(false);
  if (Bun.which("flock")) {
    const lock = join(p.codex, "thread-writer-locks/open.lock"), holder = Bun.spawn(["flock", lock, "sh", "-c", "echo held; sleep 20"], { stdout: "pipe" });
    return holder.stdout.getReader().read().then(() => { expect(chats(p).running("open")).toBe(true); holder.kill(); });
  }
});

test("a Codex chat counts as running when its files do not prove that it stopped", () => {
  codex("new", [], true); writeFileSync(codex("half", ["task_started", "task_complete"], true), '{"type":"event_msg","payload":{"type":"task_complete"}}\n{"type":"event_msg","payload":{"type":"task_sta');
  codex("otherc", ["task_started", "task_complete"], true); writeFileSync(join(p.codex, "thread-writer-locks/c.lock"), "");
  const held = chats({ ...p, held: () => true }); expect(["new", "half", "c"].map(held.running)).toEqual([true, true, true]);
  rmSync(join(p.codex, "thread-writer-locks"), { recursive: true }); writeFileSync(join(p.codex, "thread-writer-locks"), "not a folder");
  expect(() => chats(p).running("new")).toThrow();
});

test("archiving a Codex chat is believed only when the chat is in the archive, and may be repeated", () => {
  const rollout = codex("done", ["task_complete"]), calls: string[][] = [];
  const run = (moves: boolean) => (argv: string[]) => {
    calls.push(argv);
    if (moves) { mkdirSync(join(p.codex, "archived_sessions"), { recursive: true }); rmSync(rollout); writeFileSync(join(p.codex, "archived_sessions", "rollout-x-done.jsonl"), ""); }
    return { code: 0, stdout: "", stderr: "" };
  };
  expect(() => archiveCodex(p, run(false), "done")).toThrow("not in the archive");
  archiveCodex(p, run(true), "done"); expect(calls.at(-1)).toEqual(["codex", "archive", "done"]);
  const before = calls.length; archiveCodex(p, run(true), "done"); expect(calls).toHaveLength(before);
});

test("a Codex chat is archived by finish; a Claude chat stays as the only thing on record until it is said to be archived", () => {
  f = fixture();
  const both = [{ harness: "codex", id: "x1" }, { harness: "claude", id: "c1" }] as const;
  for (const into of [false, true]) {
    f.archived.length = 0;
    const item = start(f.context, { name: "one", purpose: "p", resources: ["database"], chats: [...both] }); commit(item.worktree!, `work-${into}`);
    const running = { ...f.context, running: (id: string) => id === "c1" };
    if (into) { const batch = start(f.context, { name: "batch", purpose: "p" }); git(batch.worktree!, "merge", "-q", "--no-ff", "-m", "join", "one"); } else merge(f.work, "one");
    expect(finish(running, "one", into ? { into: "batch" } : {}).kept.join()).toContain("c1 still runs"); expect(existsSync(item.worktree!)).toBe(true); expect(f.archived).toEqual([]);
    const result = finish(f.context, "one", into ? { into: "batch" } : {});
    expect(result.complete).toBe(false); expect(result.kept.join()).toContain("c1"); expect(f.archived).toEqual(["x1"]);
    expect(existsSync(item.worktree!)).toBe(false); expect(f.databases()).toEqual([]);
    expect(readItem(f.context, "one")!.chats).toEqual([{ harness: "claude", id: "c1" }]);
    expect(() => archived(running, "c1")).toThrow("still runs");
    expect(archived(f.context, "c1").every(r => r.complete)).toBe(true);
    if (into) { merge(f.work, "batch"); expect(finish(f.context, "batch").complete).toBe(true); }
    expect(items(f.context)).toEqual([]); expect(f.branches()).toEqual(["main"]); expect(f.archived).toEqual(["x1"]);
  }
});

test("only the responsible chat changes an item, and taking over needs a stopped chat and a recorded word", () => {
  f = fixture();
  start(f.context, { name: "one", purpose: "p" });
  const other = { ...f.context, chat: "other" };
  expect(() => set(other, "one", { purpose: "mine" })).toThrow("owner-chat");
  expect(set(f.context, "one", { purpose: "clearer", ends: "word", waits: "https://example.invalid/1" })).toMatchObject({ purpose: "clearer", ends: "word", waits: "https://example.invalid/1" });
  expect(git(f.work, "worktree", "list", "--porcelain")).toContain("clearer");
  expect(() => take(other, "owner-chat", " ")).toThrow("word");
  expect(() => take({ ...other, running: () => true }, "owner-chat", "the owner said so")).toThrow("still runs");
  expect(() => take({ ...other, running: () => { throw new Error("cannot read"); } }, "owner-chat", "the owner said so")).toThrow("cannot read");
  expect(readItem(f.context, "one")!.owner).toBe("owner-chat");
  expect(take(other, "owner-chat", "the owner said so")).toEqual(["one"]);
  expect(readItem(f.context, "one")).toMatchObject({ owner: "other", taken: [{ from: "owner-chat", word: "the owner said so" }] });
  expect(finish(f.context, "one", { word: "drop" }).complete).toBe(false); expect(finish(other, "one", { word: "the owner dropped it" }).complete).toBe(true);
});
