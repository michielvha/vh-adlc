// The record of a work item: what only its creator knows. Git and GitHub are read each time, never copied here.
import { linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import type { Result, Run } from "../branches/branches";

export type Ending = "merge" | "chat" | "word";
export interface Chat { harness: "claude" | "codex"; id: string }
/** Another item. The ID tells it from a later one that has its name. */
export interface Other { name: string; id: string }
export interface Item {
  /** Tells two items apart that had the same name. */
  id: string;
  name: string; purpose: string; ends: Ending; owner: string; repo: string; repository: string; start: string; branch: string;
  worktree?: string; chats: Chat[]; replaces?: Other; waits?: string;
  /** Its create command succeeded, so it is this item's. */
  resources: string[];
  /** Its create command was started and gave no answer yet. Nobody knows whether it is there. */
  pending?: string[];
  /** Each time another chat became responsible, and on whose word. */
  taken?: { from: string; word: string }[];
  /** Its Claude chats that the agent recorded as archived while the worktree was there. A lock the client left for one of them is no reason to keep it. */
  archived?: string[];
  /** Local files that its start put there, by content. */
  written?: Record<string, string>;
  /** Pull requests merged under this branch name before the item began; they prove nothing about it. */
  earlier: number[];
  /** The item whose branch took this one's commits; only the branch is left then. */
  into?: Other & { /** The commit that the other one had taken. */ tip?: string };
  /** Written once the ending is proven. A merge is proven again by every run; the commit and a person's word stay when the branch is gone. */
  ended?: { how: string; tip: string; merged: boolean };
  /** Everything but its chats is gone, and items that end with it may be left. */
  emptied?: true;
  /** Only chats are left to archive. Then the record holds only the name, purpose, owner, checkout, `ended` and the chats. */
  bare?: true;
  /** The commit that a finish proved merged while something else kept the item, so that the hook can say so without asking GitHub. */
  proven?: string;
  /** What the hook reminded the responsible chat of already. */
  reminded?: string;
}
/** `revision` is the commit the settings were read from, and `scripts` the paths its resource commands need. */
export interface Settings { revision: string; scripts: string[]; worktrees: string; /** Absent: the host decides. */ max_running?: number | undefined; disposable: string[]; resources: Record<string, { create: string; remove: string }> }
/** What the capacity check said. Without room there is no number. */
export type Capacity = { ok: true; detail: ""; sessions: Sessions } | { ok: false; detail: string; sessions?: undefined };
/** How many items of one responsible chat run at once on this host. `own` is a number that somebody chose for it. */
export interface Sessions { count: number; origin: string; own: boolean }
export interface Context {
  repo: string; repository: string; state: string; run: Run; chat: string; settings: Settings;
  capacity: () => Capacity;
  /** Why the disk has no room, without a look at the load. */
  full: () => string | undefined;
  /** The processes that work in a directory. */
  busy: (path: string) => number[];
  /** Whether a chat still runs. Throws when this host cannot tell. */
  running: (id: string) => boolean;
  /** What a chat waits for, such as a permission prompt. */
  waiting?: (id: string) => string | undefined;
  /** Archives a Codex chat. Throws unless it is in the archive afterwards. */
  archive: (chat: Chat) => void;
  /** Whether a Codex chat is in the archive already. */
  stored?: (chat: Chat) => boolean;
}

/** Where the records of all repositories are. */
export const stateRoot = (env: Record<string, string | undefined> = process.env) => join(env.XDG_STATE_HOME || join(homedir(), ".local/state"), "vh-adlc/items");
const folder = (c: Context) => join(c.state, c.repository.replace("/", "-"));
const file = (c: Context, name: string) => join(folder(c), `${valid(name)}.json`);
export function valid(name: string): string {
  if (!/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(name) || /\.(json|lock)$|\.\./.test(name)) throw new Error(`"${name}" is not a usable item name: use letters, digits, dots, dashes and underscores, and a slash after a prefix as in docs/${name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "guide"}`);
  return name;
}
/** The item name for a branch such as docs/one: record files and folders cannot hold the slash. */
export const plain = (name: string) => name.replaceAll("/", "-");
/** A free item name made from a folder name. */
export function itemName(from: string, taken: Set<string>): string {
  const base = from.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/\.{2,}/g, ".").replace(/^[^A-Za-z0-9]+|\.(json|lock)$/g, "").slice(0, 70) || "worktree";
  let name = base;
  for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
  return name;
}
export function readItem(c: Context, name: string): Item | undefined {
  let text: string;
  try { text = readFileSync(file(c, name), "utf8"); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  const item = JSON.parse(text) as Item;
  // An older version wrote only the name, which proves nothing.
  for (const key of ["into", "replaces"] as const) { const other: unknown = item[key]; if (typeof other === "string") item[key] = { name: other, id: "" }; }
  return item;
}
/** A rename replaces the record whole, so a reader never sees half of one. */
export function writeItem(c: Context, item: Item): Item {
  mkdirSync(folder(c), { recursive: true, mode: 0o700 });
  const path = file(c, item.name), next = `${path}.${process.pid}`;
  writeFileSync(next, JSON.stringify(item, null, 2) + "\n", { mode: 0o600 });
  renameSync(next, path);
  return JSON.parse(JSON.stringify(item)) as Item;
}
/** An item that this host started on another one. The record is there; this only tells the merge hook here to ask that host. */
export interface Away { host: string; name: string; owner: string; repo: string; repository: string }
const away = (c: Context) => join(folder(c), "away");
export function noteAway(c: Context, host: string, name: string): void {
  mkdirSync(away(c), { recursive: true, mode: 0o700 });
  writeFileSync(join(away(c), `${host}--${valid(name)}.json`), JSON.stringify({ host, name, owner: c.chat, repo: c.repo, repository: c.repository } satisfies Away) + "\n", { mode: 0o600 });
}
export const dropAway = (c: Context, host: string, name: string) => rmSync(join(away(c), `${host}--${valid(name)}.json`), { force: true });
export function aways(c: Context): Away[] {
  let names: string[];
  try { names = readdirSync(away(c)); } catch (error) { return none(error); }
  return names.sort().map(n => JSON.parse(readFileSync(join(away(c), n), "utf8")) as Away);
}
/** Nothing was ever written there. Any other failure is not the same as no records. */
function none(error: unknown): [] { if ((error as NodeJS.ErrnoException).code === "ENOENT") return []; throw error; }
export const removeItem = (c: Context, name: string) => rmSync(file(c, name), { force: true });
export function items(c: Context): Item[] {
  let names: string[];
  try { names = readdirSync(folder(c)); } catch (error) { return none(error); }
  return names.filter(n => n.endsWith(".json")).sort().map(n => readItem(c, n.slice(0, -5))).filter(i => i !== undefined);
}

/** The reflog tells work done here from commits the branch only started at or was moved to. */
export const ownWork = (log: string[]) => log.some(line => /^(commit|cherry-pick|am|revert)\b|Merge made by/.test(line));
export const lockReason = (item: Pick<Item, "id" | "name" | "purpose">) => `vh-adlc item ${item.name}: ${item.purpose} [${item.id}]`;
/** Whether this program put the lock there for this item. */
export const ownLock = (item: Pick<Item, "name">, lock: string | undefined) => lock?.startsWith(`vh-adlc item ${item.name}: `) === true;
/** One word of a shell command. */
export const quote = (word: string) => /^[A-Za-z0-9_.\/:@%+=-]+$/.test(word) ? word : `'${word.replaceAll("'", `'\\''`)}'`;
export const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException).code === "EPERM"; } };
/** Runs `work` while no other process does so for this item. A lock whose process is gone does not count. */
export function alone<T>(c: Context, name: string, work: () => T): T {
  mkdirSync(folder(c), { recursive: true, mode: 0o700 });
  const path = join(folder(c), `${valid(name)}.lock`), own = `${path}.${process.pid}`, me = String(process.pid);
  const busy = (holder: string) => new Error(`${name} is being changed by process ${holder || "unknown"}; run the command again${holder ? "" : `, or look at ${path}`}`);
  const read = (from: string) => { try { return readFileSync(from, "utf8"); } catch { return undefined; } };
  // A link appears with its content, so nobody sees a lock without its process.
  const take = () => { try { linkSync(own, path); return true; } catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; return false; } };
  writeFileSync(own, me, { mode: 0o600 });
  try {
    if (!take()) {
      const holder = read(path) ?? "";
      if (!/^\d+$/.test(holder) || alive(Number(holder))) throw busy(holder);
      // Two can find the same dead lock. Only the one that holds this second lock may remove it, after another look.
      const turn = `${path}.turn`;
      try { linkSync(own, turn); } catch { throw new Error(`${busy(holder).message}, or look at ${turn}`); }
      try { if (read(path) === holder) rmSync(path, { force: true }); } finally { rmSync(turn, { force: true }); }
      if (!take()) throw busy(read(path) ?? "");
    }
  } finally { rmSync(own, { force: true }); }
  try { return work(); } finally { if (read(path) === me) rmSync(path, { force: true }); }
}
/** Something the run needs could not be read, and nothing was done. */
export class Unread extends Error {}
/**
 * Gives `work` a function that runs a repository's own command in a copy of its scripts at the settings' revision.
 * No checkout supplies the script, neither the item's branch nor what the main checkout happens to hold.
 */
export function withScripts<T>(c: Context, item: Item, work: (run: (command: string) => Result) => T): T {
  const copy = mkdtempSync(join(tmpdir(), "vh-adlc-items-"));
  try {
    if (c.settings.scripts.length) {
      const tar = join(copy, ".scripts.tar");
      for (const argv of [["git", "-C", item.repo, "archive", "--format=tar", "-o", tar, c.settings.revision, "--", ...c.settings.scripts], ["tar", "-xf", tar, "-C", copy]]) {
        const made = c.run(argv);
        if (made.code !== 0) throw new Unread(`reading its scripts at ${c.settings.revision} failed: ${made.stderr.trim()}`);
      }
    }
    return work(command => c.run(["sh", "-c", 'cd "$1" && VH_ADLC_REPO="$2" VH_ADLC_ITEM="$3" VH_ADLC_WORKTREE="$4" VH_ADLC_ITEM_ID="$5" exec sh -c "$6"', "sh", copy, item.repo, item.name, item.worktree ?? "", item.id, command]));
  } finally { rmSync(copy, { recursive: true, force: true }); }
}
