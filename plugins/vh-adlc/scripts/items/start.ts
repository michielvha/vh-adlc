import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { Checkout, worktrees } from "../branches/branches";
import { written } from "./saved";
import { alone, items, lockReason, readItem, valid, withScripts, writeItem, type Chat, type Context, type Ending, type Item } from "./item";

export interface StartOptions { name: string; /** When it differs from the name, such as docs/one for docs-one. */ branch?: string; purpose: string; base?: string; ends?: Ending; resources?: string[]; chats?: Chat[]; replaces?: string; waits?: string; /** Register the worktree at this path instead of making one. */ here?: string }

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
    const item = readItem(c, o.name) ?? create(c, checkout, o);
    if (item.purpose !== o.purpose.trim()) throw new Error(`item "${o.name}" exists already, for: ${item.purpose}`);
    if (item.ended || item.into) throw new Error(`item "${o.name}" is ending already`);
    if (o.here === undefined && item.branch !== (o.branch ?? o.name)) throw new Error(`item "${o.name}" exists already, with branch ${item.branch}`);
    const path = item.worktree!;
    let fresh = false;
    if (!worktrees(checkout).some(tree => tree.path === path)) {
      if (existsSync(path)) throw new Error(`${path} exists and is not a worktree of this repository`);
      const made = checkout.ok(["show-ref", "--verify", "--quiet", `refs/heads/${item.branch}`]);
      checkout.git(["worktree", "add", "--quiet", "--lock", "--reason", lockReason(item), ...(made ? [path, item.branch] : ["--no-track", "-b", item.branch, path, item.start])]);
      fresh = true;
    }
    const known = item.written === undefined && !fresh ? written(c, path) : {};
    make(c, item, item.resources);
    if (item.written !== undefined) return item;
    // What was there before this run may be a person's, also after a run that was cut off, so it is not listed and finish saves it.
    return writeItem(c, { ...item, written: Object.fromEntries(Object.entries(written(c, path)).filter(([file]) => !Object.hasOwn(known, file))) });
  });
}

export function defined(c: Context, names: string[]): void {
  for (const name of names) if (!Object.hasOwn(c.settings.resources, name)) throw new Error(`the settings have no resource "${name}"`);
}
export function make(c: Context, item: Item, names: string[]): void {
  if (names.length) withScripts(c, item, run => {
    for (const name of names) {
      const result = run(c.settings.resources[name]!.create);
      if (result.code !== 0) throw new Error(`making ${name} failed: ${result.stderr.trim()}`);
    }
  });
}

function create(c: Context, checkout: Checkout, o: StartOptions): Item {
  const host = c.capacity();
  if (!host.ok) throw new Error(`this host has no room for new work: ${host.detail}`);
  const running = items(c).filter(item => item.owner === c.chat && item.chats.some(chat => c.running(chat.id)));
  if (running.length >= c.settings.max_running) throw new Error(`max_running is ${c.settings.max_running} and these still run: ${running.map(item => item.name).join(", ")}`);
  const own = { id: randomBytes(4).toString("hex"), name: o.name, purpose: o.purpose.trim(), ends: o.ends ?? "merge", owner: c.chat, repo: worktrees(checkout)[0]!.path, repository: c.repository, resources: o.resources ?? [], chats: o.chats ?? [], ...(o.replaces ? { replaces: o.replaces } : {}), ...(o.waits ? { waits: o.waits } : {}) } satisfies Partial<Item>;
  if (o.here !== undefined) {
    const path = new Checkout({ repo: o.here, repository: c.repository, run: c.run }).root, all = worktrees(checkout), tree = all.find(t => t.path === path);
    if (!tree || tree === all[0]) throw new Error("the main checkout cannot be a work item: run this in a linked worktree");
    if (!tree.branch || !tree.head) throw new Error(`${path} has no branch checked out`);
    const other = items(c).find(item => item.worktree === path || item.branch === tree.branch);
    if (other) throw new Error(`${path} belongs to item "${other.name}" already`);
    if (tree.locked && tree.lock !== lockReason(own as Item)) throw new Error(`${path} is locked already${tree.lock ? `: ${tree.lock}` : ""}`);
    if (!tree.locked) checkout.git(["worktree", "lock", "--reason", lockReason(own as Item), path]);
    return writeItem(c, { ...own, start: tree.head, branch: tree.branch, worktree: path, earlier: [] });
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
export function defaultBranch(checkout: Checkout): string {
  const name = (checkout.api(`repos/${checkout.repository}`) as { default_branch?: unknown }).default_branch;
  if (typeof name !== "string") throw new Error("GitHub did not name the default branch");
  return name;
}
