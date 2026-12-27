import { existsSync } from "node:fs";
import { join } from "node:path";
import { Checkout, worktrees } from "../branches/branches";
import { alone, items, readItem, valid, withScripts, writeItem, type Chat, type Context, type Ending, type Item } from "./item";

export interface StartOptions { name: string; purpose: string; base?: string; ends?: Ending; resources?: string[]; chats?: Chat[]; replaces?: string; waits?: string }

/** Records the item first and makes everything after that, so whatever exists is on record. Running it again goes on. */
export function start(c: Context, o: StartOptions): Item {
  valid(o.name);
  if (!o.purpose.trim()) throw new Error("start needs a purpose: say what this is for");
  for (const name of o.resources ?? []) if (!Object.hasOwn(c.settings.resources, name)) throw new Error(`the settings have no resource "${name}"`);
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
    const path = item.worktree!;
    if (!worktrees(checkout).some(tree => tree.path === path)) {
      if (existsSync(path)) throw new Error(`${path} exists and is not a worktree of this repository`);
      const made = checkout.ok(["show-ref", "--verify", "--quiet", `refs/heads/${item.branch}`]);
      checkout.git(["worktree", "add", "--quiet", "--lock", "--reason", `vh-adlc item ${item.name}: ${item.purpose}`, ...(made ? [path, item.branch] : ["--no-track", "-b", item.branch, path, item.start])]);
    }
    if (item.resources.length) withScripts(c, item, run => {
      for (const name of item.resources) {
        const result = run(c.settings.resources[name]!.create);
        if (result.code !== 0) throw new Error(`making ${name} failed: ${result.stderr.trim()}`);
      }
    });
    return item;
  });
}

function create(c: Context, checkout: Checkout, o: StartOptions): Item {
  const host = c.capacity();
  if (!host.ok) throw new Error(`this host has no room for new work: ${host.detail}`);
  const running = items(c).filter(item => item.owner === c.chat && item.chats.some(chat => c.live?.(chat)));
  if (running.length >= c.settings.max_running) throw new Error(`max_running is ${c.settings.max_running} and these still run: ${running.map(item => item.name).join(", ")}`);
  if (checkout.ok(["show-ref", "--verify", "--quiet", `refs/heads/${o.name}`])) throw new Error(`branch ${o.name} exists already`);
  // The item's end deletes the branch on GitHub too, so it must not be somebody else's.
  if (checkout.git(["ls-remote", "--heads", "origin", `refs/heads/${o.name}`]).trim()) throw new Error(`branch ${o.name} exists already on GitHub`);
  checkout.git(["fetch", "--quiet", "--no-tags", "origin"]);
  const base = o.base ?? `origin/${defaultBranch(checkout)}`;
  return writeItem(c, {
    name: o.name, purpose: o.purpose.trim(), ends: o.ends ?? "merge", owner: c.chat, repo: worktrees(checkout)[0]!.path, start: checkout.git(["rev-parse", "--verify", `${base}^{commit}`]).trim(), branch: o.name,
    worktree: join(c.settings.worktrees, o.name), resources: o.resources ?? [], chats: o.chats ?? [], earlier: checkout.merged(o.name).map(pull => pull.number), ...(o.replaces ? { replaces: o.replaces } : {}), ...(o.waits ? { waits: o.waits } : {}),
  });
}
export function defaultBranch(checkout: Checkout): string {
  const name = (checkout.api(`repos/${checkout.repository}`) as { default_branch?: unknown }).default_branch;
  if (typeof name !== "string") throw new Error("GitHub did not name the default branch");
  return name;
}
