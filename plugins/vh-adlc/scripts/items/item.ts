// The record of a work item: what only its creator knows. Git and GitHub are read each time, never copied here.
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";
import type { Run } from "../branches/branches";

export type Ending = "merge" | "chat" | "word";
export interface Chat { harness: "claude" | "codex"; id: string; archived?: boolean }
export interface Item {
  name: string; purpose: string; ends: Ending; owner: string; repo: string; start: string; branch: string;
  worktree?: string; resources: string[]; chats: Chat[]; replaces?: string; waits?: string;
  /** The item whose branch took this one's commits; only the branch is left then. */
  into?: string;
  /** Written once the ending is proven, so an interrupted finish goes on after the branch is gone. */
  ended?: { how: string; tip: string; merged: boolean };
}
export interface Settings { worktrees: string; max_running: number; disposable: string[]; resources: Record<string, { create: string; remove: string }> }
export interface Context {
  repo: string; repository: string; state: string; run: Run; chat: string; settings: Settings;
  capacity: () => { ok: boolean; detail: string };
  /** The processes that work in a directory. */
  busy: (path: string) => number[];
  /** Whether a chat still runs; without it no chat counts as running. */
  live?: (chat: Chat) => boolean;
}

const folder = (c: Context) => join(c.state, c.repository.replace("/", "-"));
const file = (c: Context, name: string) => join(folder(c), `${valid(name)}.json`);
export function valid(name: string): string {
  if (!/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(name) || /\.(json|lock)$|\.\./.test(name)) throw new Error(`"${name}" is not a usable item name: use letters, digits, dots, dashes and underscores`);
  return name;
}
export function readItem(c: Context, name: string): Item | undefined {
  let text: string;
  try { text = readFileSync(file(c, name), "utf8"); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  return JSON.parse(text) as Item;
}
/** A rename replaces the record whole, so a reader never sees half of one. */
export function writeItem(c: Context, item: Item): Item {
  mkdirSync(folder(c), { recursive: true, mode: 0o700 });
  const path = file(c, item.name), next = `${path}.${process.pid}`;
  writeFileSync(next, JSON.stringify(item, null, 2) + "\n", { mode: 0o600 });
  renameSync(next, path);
  return JSON.parse(JSON.stringify(item)) as Item;
}
export const removeItem = (c: Context, name: string) => rmSync(file(c, name), { force: true });
export function items(c: Context): Item[] {
  let names: string[];
  try { names = readdirSync(folder(c)); } catch { return []; }
  return names.filter(n => n.endsWith(".json")).sort().map(n => readItem(c, n.slice(0, -5))).filter(i => i !== undefined);
}

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException).code === "EPERM"; } };
/** Runs `work` while no other process does so for this item. A lock whose process is gone does not count. */
export function alone<T>(c: Context, name: string, work: () => T): T {
  mkdirSync(folder(c), { recursive: true, mode: 0o700 });
  const path = join(folder(c), `${valid(name)}.lock`);
  for (let attempt = 0; ; attempt++) {
    try { const fd = openSync(path, "wx", 0o600); writeSync(fd, String(process.pid)); closeSync(fd); break; } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      let holder = NaN;
      try { holder = Number(readFileSync(path, "utf8")); } catch { /* released just now */ }
      if (attempt > 0 || (holder > 0 && alive(holder))) throw new Error(`${name} is being changed by process ${holder || "unknown"}; run the command again`);
      rmSync(path, { force: true });
    }
  }
  try { return work(); } finally { rmSync(path, { force: true }); }
}
/** Runs a repository's own command in its main checkout, so an item's branch cannot supply the script. */
export const resource = (c: Context, item: Item, command: string) =>
  c.run(["sh", "-c", 'cd "$1" && VH_ADLC_ITEM="$2" VH_ADLC_WORKTREE="$3" exec sh -c "$4"', "sh", item.repo, item.name, item.worktree ?? "", command]);
