import { Checkout, inspect, worktrees } from "../branches/branches";
import { alone, items, lockReason, ownWork, readItem, removeItem, withScripts, writeItem, type Context, type Item } from "./item";
import { save } from "./saved";
import { defaultBranch } from "./start";

export interface Result { name: string; complete: boolean; removed: string[]; kept: string[]; also: Result[]; restore?: string; /** The branch this run ended, which other hosts may still list as origin's. */ dropped?: Dropped; /** There was no record under this name here. */ absent?: true }
export interface Dropped { branch: string; tip: string }
/** `relation` marks an ending that follows from another item's, which needs no word of this item's chat. */
export interface FinishOptions { into?: string; word?: string; relation?: boolean }
type Proof = { how: string; tip: string; merged: boolean } | { reason: string };

export const said = (error: unknown) => error instanceof Error ? error.message : String(error);
/** Git answers some questions with exit 1 for no. Anything above that is a read that failed. */
function asked(checkout: Checkout, args: string[]): string | undefined {
  const r = checkout.call(args);
  if (r.code !== 0 && r.code !== 1) throw new Error(`git ${args[0]} failed: ${r.stderr.trim() || `exit ${r.code}`}`);
  return r.code === 0 ? r.stdout.trim() : undefined;
}
export const tipOf = (checkout: Checkout, branch: string) => asked(checkout, ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}^{commit}`]) ?? "";
const within = (checkout: Checkout, tip: string, ref: string) => asked(checkout, ["merge-base", "--is-ancestor", tip, ref]) !== undefined;

/** Ends one item: its chats, resources, worktree and branch, in that order. Each step may already be done. */
export function finish(c: Context, name: string, o: FinishOptions = {}): Result {
  return alone(c, name, () => {
    const result: Result = { name, complete: false, removed: [], kept: [], also: [] };
    let item = readItem(c, name);
    if (!item) return { ...result, complete: true, absent: true };
    const checkout = new Checkout({ repo: item.repo, repository: c.repository, run: c.run });
    let ended = item.ended;
    // Once its branch is gone, the name can belong to new work.
    const tip = item.bare ? "" : tipOf(checkout, item.branch), branch = item.branch ?? name;
    // Commits made after the ending was written down need their own proof.
    if (!ended || (tip && tip !== ended.tip)) {
      const proof = prove(c, checkout, item, tip, o);
      if ("reason" in proof) {
        result.kept.push(proof.reason);
        if (ended && item.resources.length) result.kept.push(`its end had begun before its last commit, so ${item.resources.join(", ")} may be gone already`);
        return result;
      }
      ended = proof;
    }
    const reasons = holding(c, checkout, item);
    if (reasons.length) { result.kept.push(...reasons); return result; }
    if (!item.bare) {
      item = writeItem(c, o.into ? { ...item, into: o.into } : { ...item, ended });
      if (!release(c, checkout, item, result)) return result;
      item = writeItem(c, { ...item, worktree: undefined, resources: [], chats: item.chats.filter(chat => chat.harness === "claude") });
      if (!o.into) {
        if (!dropBranch(checkout, item, ended, result)) return result;
        // Only a chat can be left now, and the item it replaced until that one has ended below.
        const { purpose, owner, repo, repository, chats, replaces } = item;
        item = writeItem(c, { name, purpose, owner, repo, repository, ended, chats, bare: true, ...(replaces === undefined ? {} : { replaces }) } as Item);
      }
    }
    // No program can archive a Claude chat, so the record waits until the agent says it did.
    result.kept.push(...item.chats.map(chat => `Claude chat ${chat.id} has stopped: archive it, then run finish --archived ${chat.id}`));
    if (o.into) { result.complete = !result.kept.length; return result; }
    if (!ended.merged) result.restore = `git branch ${branch} ${recovery(item, ended.tip)}`;
    for (const other of items(c)) {
      if (other.into === name) result.also.push(finish(c, other.name, ended.merged ? {} : { word: `${name}: ${ended.how}`, relation: true }));
      // It could be made to end by a word after this one replaced it, and then it is on its own.
      else if (other.name === item.replaces && other.ends !== "word") result.also.push(finish(c, other.name, { word: `replaced by ${name}`, relation: true }));
    }
    result.complete = !result.kept.length && result.also.every(r => r.complete);
    // An item that ended with this one keeps its own record while its chat waits, so this one is not needed for it.
    if (result.also.every(r => r.complete || readItem(c, r.name)?.bare)) {
      if (!result.kept.length) removeItem(c, name); else if (item.replaces !== undefined) writeItem(c, { ...item, replaces: undefined });
    }
    return result;
  });
}

/** Records that the agent archived a Claude chat, and ends what waited only for that. */
export function archived(c: Context, id: string): Result[] {
  if (c.running(id)) throw new Error(`chat ${id} still runs, so it is not archived`);
  const mine = items(c).filter(item => item.chats.some(chat => chat.id === id));
  return mine.map(({ name }) => {
    const item = alone(c, name, () => { const now = readItem(c, name); return now && writeItem(c, { ...now, chats: now.chats.filter(chat => chat.id !== id) }); });
    return item?.ended ? finish(c, name) : { name, complete: true, removed: [], kept: [], also: [] };
  });
}

/** Ends every item whose work is proven merged and leaves the others out of the answer. */
export function finishReady(c: Context, owner?: string): Result[] {
  const results: Result[] = [];
  for (const { name } of items(c)) {
    const item = readItem(c, name);
    if (!item || item.into || (item.ends === "word" && !item.ended) || (owner !== undefined && item.owner !== owner)) continue;
    try {
      const checkout = new Checkout({ repo: item.repo, repository: c.repository, run: c.run });
      const proof = item.ended ?? prove(c, checkout, item, tipOf(checkout, item.branch), {});
      if ("reason" in proof) continue;
      const { tip } = proof, result = finish(c, name);
      results.push(result);
      if (!result.complete) alone(c, name, () => { const now = readItem(c, name); if (now && !now.ended && now.proven !== tip) writeItem(c, { ...now, proven: tip }); });
    } catch (error) { results.push({ name, complete: false, removed: [], kept: [said(error)], also: [] }); }
  }
  return results;
}

export function prove(c: Context, checkout: Checkout, item: Item, tip: string, o: FinishOptions): Proof {
  if (!tip) return { reason: `branch ${item.branch} is gone and no ending is on record` };
  if (o.into && item.ends === "word") return { reason: "ends by a word, so it cannot go into another item" };
  if (o.word !== undefined && !o.relation && c.chat !== item.owner) return { reason: `only its responsible chat ${item.owner} can end it by a word` };
  if (o.word !== undefined) return o.word.trim() ? { how: o.word.trim(), tip, merged: false } : { reason: "the word is empty" };
  if (o.into) {
    const parent = readItem(c, o.into);
    if (!parent) return { reason: `there is no item ${o.into}` };
    return within(checkout, tip, `refs/heads/${parent.branch}`) ? { how: `in ${o.into}`, tip, merged: true } : { reason: `${tip.slice(0, 12)} is not in ${o.into}` };
  }
  if (item.ends === "word") return { reason: "ends by a word: finish it with --word" };
  try {
    const worked = ownWork(checkout.git(["reflog", "show", "--format=%gs", `refs/heads/${item.branch}`]).split("\n"));
    checkout.git(["fetch", "--quiet", "--no-tags", "origin"]);
    const main = defaultBranch(checkout);
    if (item.ends === "chat" && !checkout.git(["log", "--format=%H", "-1", tip, "--not", item.start, `refs/remotes/origin/${main}`]).trim() && !worked) {
      const open = item.chats.filter(chat => !(chat.harness === "codex" && c.stored?.(chat)));
      return open.length ? { reason: `its chat ${open.map(chat => chat.id).join(", ")} is not archived` } : { how: "its chat is archived", tip, merged: true };
    }
    if (worked && within(checkout, tip, `refs/remotes/origin/${main}`)) return { how: `on ${main}`, tip, merged: true };
    for (const pull of checkout.merged(item.branch)) if (!item.earlier.includes(pull.number) && checkout.hasCommit(pull.sha, pull.number) && checkout.ancestor(tip, pull.sha)) return { how: `in merged pull request #${pull.number}`, tip, merged: true };
    return { reason: worked ? `not proven merged into ${main}` : `branch ${item.branch} has no commit of its own` };
  } catch (error) { return { reason: said(error) }; }
}

/** Drops this host's copy of a branch on GitHub that a finish ended, here or on another host. One with other commits stays. */
export function forget(checkout: Checkout, { branch, tip }: Dropped): void {
  const ref = `refs/remotes/origin/${branch}`, now = checkout.git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], true).trim();
  if (now && (now === tip || checkout.ok(["merge-base", "--is-ancestor", now, tip]))) checkout.git(["update-ref", "-d", ref, now]);
}
export const dropped = (results: Result[]): Dropped[] => results.flatMap(r => [...(r.dropped ? [r.dropped] : []), ...dropped(r.also)]);

/** Everything that keeps the worktree. Read before anything is removed, so a kept item stays whole. */
export function holding(c: Context, checkout: Checkout, item: Item): string[] {
  const running = item.chats.filter(chat => c.running(chat.id)).map(chat => `${chat.harness} chat ${chat.id} still runs: archive it, then run finish again`);
  if (!item.worktree) return running;
  const trees = worktrees(checkout), tree = trees.find(t => t.path === item.worktree);
  if (!tree) return running;
  const { reasons } = inspect(checkout, tree, trees), pids = c.busy(tree.path);
  if (tree.branch !== item.branch) reasons.push(`it has ${tree.branch ?? "no branch"} checked out, not ${item.branch}`);
  reasons.push(...tree.state);
  if (pids.length) reasons.push(`in use by process ${pids.join(", ")}`);
  return [...running, ...reasons.map(reason => `${tree.path}: ${reason}`)];
}

function release(c: Context, checkout: Checkout, item: Item, result: Result): boolean {
  for (const chat of item.chats) if (chat.harness === "codex") {
    try { c.archive(chat); result.removed.push(`Codex chat ${chat.id}`); } catch (error) { result.kept.push(said(error)); return false; }
  }
  const tree = item.worktree ? worktrees(checkout).find(t => t.path === item.worktree) : undefined;
  const freed = !item.resources.length || withScripts(c, item, run => item.resources.every(name => {
    const command = c.settings.resources[name]?.remove, done = command === undefined ? undefined : run(command);
    if (done?.code !== 0) { result.kept.push(`${name}: ${done ? done.stderr.trim() || `exit ${done.code}` : "the settings no longer say how to remove it"}`); return false; }
    result.removed.push(name);
    return true;
  }));
  if (!freed) return false;
  if (!tree) return true;
  try {
    result.removed.push(...save(c, item).map(what => `the worktree's copy of a local file; saved ${what}`));
  } catch (error) { result.kept.push(`${tree.path}: saving its local files failed: ${said(error)}`); return false; }
  if (tree.locked) checkout.git(["worktree", "unlock", tree.path]);
  const gone = checkout.call(["worktree", "remove", tree.path]);
  if (gone.code !== 0) {
    checkout.call(["worktree", "lock", "--reason", lockReason(item), tree.path]);
    result.kept.push(`${tree.path}: ${gone.stderr.trim()}`);
    return false;
  }
  result.removed.push(tree.path);
  return true;
}

/** One ref for each commit, so a name used twice keeps both. */
export const recovery = (item: Item, tip: string) => `refs/vh-adlc/ended/${item.name}/${tip.slice(0, 12)}`;

function dropBranch(checkout: Checkout, item: Item, ended: NonNullable<Item["ended"]>, result: Result): boolean {
  try {
    // What is not proven merged stays reachable, so a wrong word costs nothing.
    if (!ended.merged) checkout.git(["update-ref", recovery(item, ended.tip), ended.tip]);
    const remote = checkout.git(["ls-remote", "--heads", "origin", `refs/heads/${item.branch}`]).split("\t")[0]!;
    if (remote) {
      const open = checkout.list(`repos/${checkout.repository}/pulls?state=open&per_page=100`) as { number: number; head: { ref: string }; base: { ref: string } }[];
      const pull = open.find(p => p.head.ref === item.branch || p.base.ref === item.branch);
      if (pull) throw new Error(`branch ${item.branch} on GitHub belongs to open pull request #${pull.number}`);
      if (!checkout.hasCommit(remote) || !checkout.ancestor(remote, ended.tip)) throw new Error(`branch ${item.branch} on GitHub has commits this host does not know`);
      checkout.git(["push", "--quiet", "--porcelain", `--force-with-lease=refs/heads/${item.branch}:${remote}`, "origin", `:refs/heads/${item.branch}`]);
      result.removed.push(`origin/${item.branch}`);
    }
    if (tipOf(checkout, item.branch)) {
      checkout.git(["update-ref", "-d", `refs/heads/${item.branch}`, ended.tip]);
      checkout.git(["config", "--remove-section", `branch.${item.branch}`], true);
      result.removed.push(item.branch);
    }
    // GitHub may have deleted the branch at the merge, and then no push cleared this.
    result.dropped = { branch: item.branch, tip: ended.tip };
    forget(checkout, result.dropped);
    return true;
  } catch (error) { result.kept.push(said(error)); return false; }
}
