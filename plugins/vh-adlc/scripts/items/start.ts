import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { Checkout, worktrees } from "../branches/branches";
import { markBranch, markTree, ownsBranch, ownsTree } from "./mark";
import { written } from "./saved";
import { alone, items, lockReason, ownWork, readItem, valid, withScripts, writeItem, type Chat, type Context, type Ending, type Item, type Sessions } from "./item";

export interface StartOptions { name: string; /** When it differs from the name, such as docs/one for docs-one. */ branch?: string; purpose: string; base?: string; ends?: Ending; resources?: string[]; chats?: Chat[]; replaces?: string; waits?: string; /** Register the worktree at this path instead of making one. */ here?: string; /** The worktree at `here` was there before work items were, so to register it adds no work. */ adopted?: boolean }

/** Records the item first and makes everything after that, so whatever exists is on record. Running it again goes on. */
export function start(c: Context, o: StartOptions): Item {
  valid(o.name);
  if (!o.purpose.trim()) throw new Error("start needs a purpose: say what this is for");
  defined(c, o.resources ?? []);
  if (o.replaces !== undefined) {
    const old = readItem(c, o.replaces);
    if (!old) throw new Error(`there is no item "${o.replaces}" to replace`);
    if (old.ends === "word") throw new Error(`item "${o.replaces}" ends by a word, so nothing can replace it`);
  }
  return alone(c, o.name, () => {
    const checkout = new Checkout({ repo: c.repo, repository: c.repository, run: c.run });
    const there = readItem(c, o.name);
    // Of an adoption only a resource that is still to be made can fill the disk. A busy or full host is the one that needs its old worktrees registered.
    if (o.adopted && [...(there?.pending ?? []), ...(o.resources ?? [])].some(name => !there?.resources.includes(name))) {
      const full = c.full();
      if (full !== undefined) throw new Error(`this host has no room for a new resource: ${full}`);
    }
    const item = there ?? create(c, checkout, o);
    if (o.here !== undefined && item.worktree !== rootOf(c, o.here)) throw new Error(`item "${o.name}" exists already, for another worktree: ${item.worktree}`);
    if (o.ends !== undefined && item.ends !== o.ends) throw new Error(`item "${o.name}" exists already, and ends by a ${item.ends}`);
    if (item.purpose !== o.purpose.trim()) throw new Error(`item "${o.name}" exists already, for: ${item.purpose}`);
    if (item.ended || item.into) throw new Error(`item "${o.name}" is ending already`);
    if (o.here === undefined && item.branch !== (o.branch ?? o.name)) throw new Error(`item "${o.name}" exists already, with branch ${item.branch}`);
    const path = item.worktree!, tree = worktrees(checkout).find(t => t.path === path), stranger = (what: string) => new Error(`${what} is not the one this item made: look at it, and use another name`);
    let fresh = false;
    if (!tree) {
      if (existsSync(path)) throw new Error(`${path} exists and is not a worktree of this repository`);
      const made = checkout.ok(["show-ref", "--verify", "--quiet", `refs/heads/${item.branch}`]);
      // Cut off right after Git made it, it has no mark yet and is still at its first commit.
      if (made && !ownsBranch(checkout, item.id, item.branch) && checkout.git(["rev-parse", `refs/heads/${item.branch}`]).trim() !== item.start) throw stranger(`branch ${item.branch}`);
      checkout.git(["worktree", "add", "--quiet", "--lock", "--reason", lockReason(item), ...(made ? [path, item.branch] : ["--no-track", "-b", item.branch, path, item.start])]);
      fresh = true;
    } else if (o.here === undefined && !ownsTree(item.id, tree) && tree.lock !== lockReason(item)) throw stranger(path);
    // Whoever says --here has looked at this worktree and its branch. Otherwise they are marked once, when they are made.
    if (fresh || o.here !== undefined || !ownsTree(item.id, tree!)) {
      const now = tree ?? worktrees(checkout).find(t => t.path === path);
      if (!now?.admin) throw new Error(`${path} has no folder of its own in Git`);
      if (now.branch !== item.branch) throw new Error(`${path} has ${now.branch ?? "no branch"} checked out, not ${item.branch}`);
      markBranch(checkout, item.id, item.branch); markTree(item.id, now.admin);
    }
    const known = item.written === undefined && !fresh ? written(c, path) : {};
    const full = make(c, item, [...(item.pending ?? []), ...(o.resources ?? [])]);
    if (item.written !== undefined) return full;
    // What was there before this run may be a person's, also after a run that was cut off, so it is not listed and finish saves it.
    return writeItem(c, { ...full, written: Object.fromEntries(Object.entries(written(c, path)).filter(([file]) => !Object.hasOwn(known, file))) });
  });
}

export function defined(c: Context, names: string[]): void {
  for (const name of names) if (!Object.hasOwn(c.settings.resources, name)) throw new Error(`the settings have no resource "${name}"`);
}
/**
 * Makes what the item does not have yet. Each name is on record as pending before its command runs and as the item's own only after it
 * succeeded, so `finish` never removes something that another item has or that was never made.
 */
export function make(c: Context, item: Item, names: string[]): Item {
  const missing = [...new Set(names)].filter(name => !item.resources.includes(name));
  if (!missing.length) return item;
  return withScripts(c, item, run => {
    let now = item;
    for (const name of missing) {
      const others = (now.pending ?? []).filter(n => n !== name), { pending: _, ...rest } = now, settled = { ...rest, ...(others.length ? { pending: others } : {}) };
      now = writeItem(c, { ...rest, pending: [...others, name] });
      const result = run(c.settings.resources[name]!.create);
      if (result.timedOut) throw new Error(`making ${name} took too long, so it may be there: run the command again`);
      if (result.code !== 0) { writeItem(c, settled); throw new Error(`making ${name} failed, so it is not on record; look whether it left something behind: ${result.stderr.trim()}`); }
      now = writeItem(c, { ...settled, resources: [...now.resources, name] });
    }
    return now;
  });
}
const rootOf = (c: Context, here: string) => new Checkout({ repo: here, repository: c.repository, run: c.run }).root;

/** A number that somebody chose wins over the default for the size of the host, and the smaller of two such numbers counts. */
function limit(repository: number | undefined, host: Sessions): Pick<Sessions, "count" | "origin"> {
  return repository === undefined || (host.own && host.count < repository) ? host : { count: repository, origin: "from max_running in .vh-adlc/items.yaml" };
}

/** Refuses new work on a host without room, and above the limit of running items. */
function room(c: Context): void {
  const host = c.capacity();
  if (!host.ok) throw new Error(`this host has no room for new work: ${host.detail}`);
  const running = items(c).filter(item => item.owner === c.chat && item.chats.some(chat => c.running(chat.id)));
  const { count, origin } = limit(c.settings.max_running, host.sessions);
  if (running.length >= count) throw new Error(`at most ${count} items run at once, ${origin}, and these still run: ${running.map(item => item.name).join(", ")}`);
}

function create(c: Context, checkout: Checkout, o: StartOptions): Item {
  if (!o.adopted) room(c);
  const replaces = o.replaces === undefined ? undefined : readItem(c, o.replaces);
  if (o.replaces !== undefined && !replaces) throw new Error(`there is no item "${o.replaces}" to replace`);
  const own = { id: randomBytes(4).toString("hex"), name: o.name, purpose: o.purpose.trim(), ends: o.ends ?? "merge", owner: c.chat, repo: worktrees(checkout)[0]!.path, repository: c.repository, resources: [], chats: o.chats ?? [], ...(replaces ? { replaces: { name: replaces.name, id: replaces.id } } : {}), ...(o.waits ? { waits: o.waits } : {}) } satisfies Partial<Item>;
  if (o.here !== undefined) {
    const path = rootOf(c, o.here), all = worktrees(checkout), tree = all.find(t => t.path === path);
    if (!tree || tree === all[0]) throw new Error("the main checkout cannot be a work item: run this in a linked worktree");
    if (!tree.branch || !tree.head) throw new Error(`${path} has no branch checked out`);
    const other = items(c).find(item => item.worktree === path || item.branch === tree.branch);
    if (other) throw new Error(`${path} belongs to item "${other.name}" already`);
    // A run that was cut off left its lock and no record.
    const mine = tree.lock?.startsWith(lockReason({ ...own, id: "" }).slice(0, -1));
    if (tree.locked && !mine) throw new Error(`${path} is locked already${tree.lock ? `: ${tree.lock}` : ""}`);
    if (tree.locked) checkout.git(["worktree", "unlock", path]);
    checkout.git(["worktree", "lock", "--reason", lockReason(own), path]);
    return writeItem(c, { ...own, start: tree.head, branch: tree.branch, worktree: path, earlier: before(checkout, tree.branch) });
  }
  const branch = o.branch ?? o.name;
  if (!checkout.ok(["check-ref-format", "--branch", branch])) throw new Error(`"${branch}" is not a usable branch name`);
  // Git cannot hold both docs and docs/one.
  const taken = checkout.git(["for-each-ref", "--format=%(refname:lstrip=2)", "refs/heads"]).split("\n").find(b => b && (b === branch || branch.startsWith(`${b}/`) || b.startsWith(`${branch}/`)));
  if (taken) throw new Error(`branch ${taken} exists already${taken === branch ? "" : `, so Git cannot make ${branch}`}`);
  // The item's end deletes the branch on GitHub too, so it must not be somebody else's.
  if (checkout.git(["ls-remote", "--heads", "origin", `refs/heads/${branch}`]).trim()) throw new Error(`branch ${branch} exists already on GitHub`);
  checkout.git(["fetch", "--quiet", "--no-tags", "origin"]);
  const base = o.base ?? `origin/${defaultBranch(checkout)}`;
  return writeItem(c, { ...own, start: checkout.git(["rev-parse", "--verify", `${base}^{commit}`]).trim(), branch, worktree: join(c.settings.worktrees, o.name), earlier: checkout.merged(branch).map(pull => pull.number) });
}
/** Whether the branch has a commit that was made on this host. */
export const worked = (checkout: Checkout, branch: string) => ownWork(checkout.git(["reflog", "show", "--format=%gs", `refs/heads/${branch}`]).split("\n"));
/** What was merged under the name of a branch that has no commit made here says nothing about its next work. */
export const before = (checkout: Checkout, branch: string) => worked(checkout, branch) ? [] : checkout.merged(branch).map(pull => pull.number);
export function defaultBranch(checkout: Checkout): string {
  const name = (checkout.api(`repos/${checkout.repository}`) as { default_branch?: unknown }).default_branch;
  if (typeof name !== "string") throw new Error("GitHub did not name the default branch");
  return name;
}
