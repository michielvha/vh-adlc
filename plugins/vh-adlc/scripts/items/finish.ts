import { Checkout, inspect, worktrees } from "../branches/branches";
import { alone, items, readItem, removeItem, withScripts, writeItem, type Context, type Item } from "./item";
import { defaultBranch } from "./start";

export interface Result { name: string; complete: boolean; removed: string[]; kept: string[]; also: Result[]; restore?: string }
/** `relation` marks an ending that follows from another item's, which needs no word of this item's chat. */
export interface FinishOptions { into?: string; word?: string; relation?: boolean }
type Proof = { how: string; tip: string; merged: boolean } | { reason: string };

const said = (error: unknown) => error instanceof Error ? error.message : String(error);
const tipOf = (checkout: Checkout, branch: string) => checkout.git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}^{commit}`], true).trim();

/** Ends one item: its chats, resources, worktree and branch, in that order. Each step may already be done. */
export function finish(c: Context, name: string, o: FinishOptions = {}): Result {
  return alone(c, name, () => {
    const result: Result = { name, complete: false, removed: [], kept: [], also: [] };
    let item = readItem(c, name);
    if (!item) return { ...result, complete: true };
    const checkout = new Checkout({ repo: item.repo, repository: c.repository, run: c.run });
    let ended = item.ended;
    const tip = tipOf(checkout, item.branch);
    // Commits made after the ending was written down need their own proof.
    if (!ended || (tip && tip !== ended.tip)) {
      const proof = prove(c, checkout, item, tip, o);
      if ("reason" in proof) { result.kept.push(proof.reason); return result; }
      ended = proof;
    }
    const reasons = holding(c, checkout, item);
    if (reasons.length) { result.kept.push(...reasons); return result; }
    item = writeItem(c, o.into ? { ...item, into: o.into } : { ...item, ended });
    if (!release(c, checkout, item, result)) return result;
    if (o.into) { writeItem(c, { ...item, worktree: undefined, resources: [] }); result.complete = true; return result; }
    if (!dropBranch(checkout, item, ended, result)) return result;
    if (!ended.merged) result.restore = `git branch ${item.branch} ${recovery(item, ended.tip)}`;
    for (const other of items(c)) {
      if (other.into === name) result.also.push(finish(c, other.name, ended.merged ? {} : { word: `${name}: ${ended.how}`, relation: true }));
      else if (other.name === item.replaces) result.also.push(finish(c, other.name, { word: `replaced by ${name}`, relation: true }));
    }
    result.complete = result.also.every(r => r.complete);
    if (result.complete) removeItem(c, name);
    return result;
  });
}

/** Ends every item whose work is proven merged and leaves the others out of the answer. */
export function finishReady(c: Context): Result[] {
  const results: Result[] = [];
  for (const { name } of items(c)) {
    const item = readItem(c, name);
    if (!item || item.ends !== "merge" || item.into) continue;
    try {
      const checkout = new Checkout({ repo: item.repo, repository: c.repository, run: c.run });
      if (!item.ended && "reason" in prove(c, checkout, item, tipOf(checkout, item.branch), {})) continue;
      results.push(finish(c, name));
    } catch (error) { results.push({ name, complete: false, removed: [], kept: [said(error)], also: [] }); }
  }
  return results;
}

function prove(c: Context, checkout: Checkout, item: Item, tip: string, o: FinishOptions): Proof {
  if (!tip) return { reason: `branch ${item.branch} is gone and no ending is on record` };
  if (o.into && item.ends === "word") return { reason: "ends by a word, so it cannot go into another item" };
  if (o.word !== undefined && !o.relation && c.chat !== item.owner) return { reason: `only its responsible chat ${item.owner} can end it by a word` };
  if (o.word !== undefined) return o.word.trim() ? { how: o.word.trim(), tip, merged: false } : { reason: "the word is empty" };
  if (o.into) {
    const parent = readItem(c, o.into);
    if (!parent) return { reason: `there is no item ${o.into}` };
    return checkout.ok(["merge-base", "--is-ancestor", tip, `refs/heads/${parent.branch}`]) ? { how: `in ${o.into}`, tip, merged: true } : { reason: `${tip.slice(0, 12)} is not in ${o.into}` };
  }
  if (item.ends === "word") return { reason: "ends by a word: finish it with --word" };
  // The reflog tells work done here from commits the branch only started at or was moved to.
  const log = checkout.git(["reflog", "show", "--format=%gs", `refs/heads/${item.branch}`], true).split("\n");
  const worked = log.some(line => /^(commit|cherry-pick|am|revert)\b|Merge made by/.test(line));
  try {
    checkout.git(["fetch", "--quiet", "--no-tags", "origin"]);
    const main = defaultBranch(checkout);
    if (worked && checkout.ok(["merge-base", "--is-ancestor", tip, `refs/remotes/origin/${main}`])) return { how: `on ${main}`, tip, merged: true };
    for (const pull of checkout.merged(item.branch)) if (!item.earlier.includes(pull.number) && checkout.hasCommit(pull.sha, pull.number) && checkout.ancestor(tip, pull.sha)) return { how: `in merged pull request #${pull.number}`, tip, merged: true };
    return { reason: worked ? `not proven merged into ${main}` : `branch ${item.branch} has no commit of its own` };
  } catch (error) { return { reason: said(error) }; }
}

/** Everything that keeps the worktree. Read before anything is removed, so a kept item stays whole. */
function holding(c: Context, checkout: Checkout, item: Item): string[] {
  if (!item.worktree) return [];
  const trees = worktrees(checkout), tree = trees.find(t => t.path === item.worktree);
  if (!tree) return [];
  const { reasons, ignored } = inspect(checkout, tree, trees), pids = c.busy(tree.path);
  if (tree.branch !== item.branch) reasons.push(`it has ${tree.branch ?? "no branch"} checked out, not ${item.branch}`);
  reasons.push(...tree.state);
  if (pids.length) reasons.push(`in use by process ${pids.join(", ")}`);
  const unknown = ignored.map(i => i.path).filter(path => !c.settings.disposable.includes(path));
  if (unknown.length) reasons.push(`ignored files the settings do not list as disposable: ${unknown.join(", ")}`);
  return reasons.map(reason => `${tree.path}: ${reason}`);
}

function release(c: Context, checkout: Checkout, item: Item, result: Result): boolean {
  const running = item.chats.filter(chat => c.live?.(chat));
  if (running.length) { result.kept.push(...running.map(chat => `${chat.harness} chat ${chat.id} still runs: archive it, then run finish again`)); return false; }
  const tree = item.worktree ? worktrees(checkout).find(t => t.path === item.worktree) : undefined;
  const freed = !item.resources.length || withScripts(c, item, run => item.resources.every(name => {
    const command = c.settings.resources[name]?.remove, done = command === undefined ? undefined : run(command);
    if (done?.code !== 0) { result.kept.push(`${name}: ${done ? done.stderr.trim() || `exit ${done.code}` : "the settings no longer say how to remove it"}`); return false; }
    result.removed.push(name);
    return true;
  }));
  if (!freed) return false;
  if (!tree) return true;
  if (tree.locked) checkout.git(["worktree", "unlock", tree.path]);
  const gone = checkout.call(["worktree", "remove", tree.path]);
  if (gone.code !== 0) {
    checkout.call(["worktree", "lock", "--reason", `vh-adlc item ${item.name}: ${item.purpose}`, tree.path]);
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
    return true;
  } catch (error) { result.kept.push(said(error)); return false; }
}
