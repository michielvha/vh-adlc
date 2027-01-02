import { closeSync, existsSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Checkout, inspect, worktrees, type Result as Ran, type Worktree } from "../branches/branches";
import { same as lives } from "./chats";
import { describe } from "./host";
import { alone, items, lockReason, ownLock, readItem, removeItem, Unread, withScripts, writeItem, type Context, type Item } from "./item";
import { branchKey, ownsBranch, ownsTree } from "./mark";
import { save } from "./saved";
import { defaultBranch, worked } from "./start";

export interface Result { name: string; complete: boolean; removed: string[]; kept: string[]; also: Result[]; restore?: string; /** What stays on GitHub, because nothing proves it merged. */ left?: string; /** The branch this run ended, which other hosts may still list as origin's. */ dropped?: Dropped; /** There was no record under this name here. */ absent?: true }
export interface Dropped { branch: string; tip: string }
/** `relation` marks an ending that follows from another item's, which needs no word of this item's chat. `within` is that item's proven commit. */
export interface FinishOptions { into?: string; word?: string; relation?: boolean; within?: string }
type Ended = NonNullable<Item["ended"]>;
/** `head` is the last commit of the pull request that proved the merge. GitHub's branch can be there while this host's is behind. */
type Proven = Ended & { head?: string };
/** `unread` when a read failed, so the answer says nothing about the work. */
type Proof = Proven | { reason: string; unread?: true };

export const said = (error: unknown) => error instanceof Error ? error.message : String(error);
/** Git answers some questions with exit 1 for no. Anything above that is a read that failed. */
function asked(checkout: Checkout, args: string[]): string | undefined {
  const r = checkout.call(args);
  if (r.timedOut || (r.code !== 0 && r.code !== 1)) throw new Error(`git ${args[0]} failed: ${r.stderr.trim() || `exit ${r.code}`}`);
  return r.code === 0 ? r.stdout.trim() : undefined;
}
/** The branch's commit, or nothing when there is no such branch. Git names a broken one only on stderr. */
export function tipOf(checkout: Checkout, branch: string): string {
  const r = checkout.call(["for-each-ref", "--format=%(objectname) %(refname)", `refs/heads/${branch}`]);
  if (r.code !== 0 || r.timedOut || r.stderr.trim()) throw new Error(`reading branch ${branch} failed: ${r.stderr.trim() || `exit ${r.code}`}`);
  // Without a branch of this name, Git lists the ones below it.
  return r.stdout.split("\n").find(line => line.endsWith(` refs/heads/${branch}`))?.split(" ")[0] ?? "";
}
const within = (checkout: Checkout, tip: string, ref: string) => asked(checkout, ["merge-base", "--is-ancestor", tip, ref]) !== undefined;

/** Every field a record can have. Typed, so that a new one has to be looked at here before an item with it can end. */
const fields: Record<keyof Item, true> = { id: true, name: true, purpose: true, ends: true, owner: true, repo: true, repository: true, start: true, branch: true, worktree: true, resources: true, pending: true, chats: true, replaces: true, waits: true, taken: true, archived: true, written: true, earlier: true, into: true, ended: true, emptied: true, bare: true, proven: true, reminded: true };
/** What the item owns and this program cannot end. */
function strange(c: Context, item: Item): string[] {
  const known = (name: string) => c.settings.resources[name]?.remove !== undefined;
  return [
    ...Object.keys(item).filter(key => !Object.hasOwn(fields, key)).map(key => `its record has "${key}", which this version does not know: update the plugin`),
    ...item.chats.filter(chat => chat.harness !== "claude" && chat.harness !== "codex").map(chat => `chat ${chat.id} is of the unknown kind ${String(chat.harness)}`),
    ...(item.pending ?? []).map(name => `making ${name} was cut off, so nobody knows whether it is there: run set ${item.name} --resource ${name}`),
    ...(item.resources ?? []).filter(name => !known(name)).map(name => `${name}: the settings no longer say how to remove it`),
  ];
}
const unlike = (what: string, item: Item) => `${what} is not the one this item made. If it is, run start ${item.name} --here --purpose with the same purpose in the worktree`;

/**
 * The one place that decides. It reads everything afresh, with GitHub, and answers with the proof or with every reason to keep the item.
 * Nothing is removed before it answered, and each run asks again: an ending on record proves nothing about today.
 */
function examine(c: Context, checkout: Checkout, item: Item, o: FinishOptions): { ended: Proven } | { reasons: string[] } {
  const odd = strange(c, item);
  if (odd.length) return { reasons: odd };
  const tip = tipOf(checkout, item.branch);
  if (tip && !ownsBranch(checkout, item.id, item.branch)) return { reasons: [unlike(`branch ${item.branch}`, item)] };
  const proof = prove(c, checkout, item, tip, o);
  if ("reason" in proof) return { reasons: [proof.reason, ...(item.ended && item.resources.length ? [`its end had begun before, so ${item.resources.join(", ")} may be gone already`] : [])] };
  const reasons = holding(c, checkout, item);
  if (!reasons.length && proof.merged && o.into === undefined) onGitHub(checkout, item, proof);
  return reasons.length ? { reasons } : { ended: proof };
}

/** Ends one item: its chats, resources, worktree and branch, in that order. Each step may already be done. */
export function finish(c: Context, name: string, o: FinishOptions = {}): Result {
  return alone(c, name, () => {
    const result: Result = { name, complete: false, removed: [], kept: [], also: [] };
    let item = readItem(c, name);
    if (!item) return { ...result, complete: true, absent: true };
    const checkout = new Checkout({ repo: item.repo, repository: c.repository, run: c.run }), branch = item.branch ?? name;
    let joined = false;
    if (!item.bare && !item.emptied) {
      const parent = o.into === undefined ? undefined : readItem(c, o.into);
      let found: ReturnType<typeof examine>;
      try { found = examine(c, checkout, item, o); } catch (error) { found = { reasons: [said(error)] }; }
      if ("reasons" in found) { result.kept.push(...found.reasons); return result; }
      const { head, ...ended } = found.ended, now = item;
      const end = (run: (command: string) => Ran): Item | undefined => {
        const left = release(c, checkout, writeItem(c, parent ? { ...now, into: { name: parent.name, id: parent.id, tip: ended.tip }, ended: undefined } : { ...now, ended }), ended, run, result);
        return left && (parent || dropBranch(checkout, left, { ...ended, ...(head === undefined ? {} : { head }) }, result)) ? left : undefined;
      };
      let left: Item | undefined;
      // The scripts are read before anything goes.
      try { left = item.resources.length ? withScripts(c, item, end) : end(() => ({ code: 1, stdout: "", stderr: "no scripts" })); } catch (error) {
        if (!(error instanceof Unread)) throw error;
        result.kept.push(error.message);
      }
      if (!left) return result;
      joined = parent !== undefined;
      item = writeItem(c, joined ? left : { ...left, emptied: true });
    }
    // Another version may have written to a record that waited for its chat.
    const odd = strange(c, item);
    if (odd.length) { result.kept.push(...odd); return result; }
    // No program can archive a Claude chat, so the record waits until the agent says it did.
    result.kept.push(...item.chats.map(chat => `Claude chat ${chat.id} has stopped: archive it, then run finish --archived ${chat.id}`));
    if (joined || !item.ended) { result.complete = !result.kept.length; return result; }
    const { id, ended } = item;
    if (!ended.merged) result.restore = `git branch ${branch} ${recovery(item, ended.tip)}`;
    if (!item.bare) for (const other of items(c)) {
      if (other.into && other.into.id === id && other.into.name === name) result.also.push(finish(c, other.name, ended.merged ? { relation: true, within: ended.tip } : { word: `${name}: ${ended.how}`, relation: true }));
      // It could be made to end by a word after this one replaced it, and then it is on its own.
      else if (item.replaces && other.id === item.replaces.id && other.name === item.replaces.name && other.ends !== "word") result.also.push(finish(c, other.name, { word: `replaced by ${name}`, relation: true }));
    }
    result.complete = !result.kept.length && result.also.every(r => r.complete);
    // An item that ended with this one keeps its own record while its chat waits, so this one is not needed for it.
    if (result.also.every(r => r.complete || readItem(c, r.name)?.bare)) {
      const { purpose, owner, repo, repository, chats } = item;
      if (!result.kept.length) removeItem(c, name); else if (!item.bare) writeItem(c, { name, purpose, owner, repo, repository, ended, chats, bare: true } as Item);
    }
    return result;
  });
}

/** Records that the agent archived a Claude chat, and ends what waited only for that. */
export function archived(c: Context, id: string): Result[] {
  if (c.running(id)) throw new Error(`chat ${id} still runs, so it is not archived`);
  const all = items(c), mine = all.filter(item => item.chats.some(chat => chat.harness === "claude" && chat.id === id));
  if (!mine.length && all.some(item => item.chats.some(chat => chat.id === id))) throw new Error(`${id} is a Codex chat: finish archives it itself`);
  return mine.map(({ name }) => {
    const item = alone(c, name, () => { const now = readItem(c, name); return now && writeItem(c, { ...now, chats: now.chats.filter(chat => chat.harness !== "claude" || chat.id !== id), ...(now.worktree ? { archived: [...new Set([...(now.archived ?? []), id])] } : {}) }); });
    // Its lock may have been all that kept merged work.
    return item?.ended ? finish(c, name) : finishReady(c, undefined, name)[0] ?? { name, complete: true, removed: [], kept: [], also: [] };
  });
}

/** Ends every item whose work is proven merged and leaves the others out of the answer. */
export function finishReady(c: Context, owner?: string, only?: string): Result[] {
  const results: Result[] = [];
  for (const { name } of items(c)) {
    const item = readItem(c, name);
    if (!item || item.into || (item.ends === "word" && !item.ended) || (owner !== undefined && item.owner !== owner) || (only !== undefined && name !== only)) continue;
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

/** `tip` is empty when the branch is gone; then the commit on record is the one to prove. */
export function prove(c: Context, checkout: Checkout, item: Item, tip: string, o: FinishOptions): Proof {
  const before = item.ended, gone = !tip, at = tip || before?.tip;
  if (!at) return { reason: `branch ${item.branch} is gone and no ending is on record` };
  if (item.ends === "word" && (o.into !== undefined || o.relation)) return { reason: "ends by a word, so nothing else can end it" };
  if (o.relation && item.into?.tip !== undefined && item.into.tip !== at) return { reason: `it has other commits since it went into ${item.into.name}` };
  if (o.word !== undefined && !o.relation && c.chat !== item.owner) return { reason: `only its responsible chat ${item.owner} can end it by a word` };
  if (o.word !== undefined) return o.word.trim() ? { how: o.word.trim(), tip: at, merged: false } : { reason: "the word is empty" };
  // A person's word holds for the commit it was said about.
  if (before && !before.merged && before.tip === at) return before;
  if (o.into !== undefined) {
    const parent = readItem(c, o.into);
    if (!parent) return { reason: `there is no item ${o.into}` };
    if (!ownsBranch(checkout, parent.id, parent.branch)) return { reason: unlike(`branch ${parent.branch}`, parent) };
    return within(checkout, at, `refs/heads/${parent.branch}`) ? { how: `in ${o.into}`, tip: at, merged: true } : { reason: `${at.slice(0, 12)} is not in ${o.into}` };
  }
  const parent = item.into && !o.relation ? readItem(c, item.into.name) : undefined;
  if (parent && parent.id === item.into!.id) return { reason: `it went into ${parent.name}, so its branch ends with that item` };
  if (o.within !== undefined && within(checkout, at, o.within)) return { how: `in ${item.into!.name}, which is merged`, tip: at, merged: true };
  if (item.ends === "word") return { reason: "ends by a word: finish it with --word" };
  try {
    checkout.git(["fetch", "--quiet", "--no-tags", "origin"]);
    // A branch that is gone was proven to have work of its own before this program removed it.
    const own = gone || worked(checkout, item.branch), main = `refs/remotes/origin/${defaultBranch(checkout)}`, there = within(checkout, at, main);
    if (own && there) return { how: `on ${main.slice("refs/remotes/origin/".length)}`, tip: at, merged: true };
    if (item.ends === "chat" && there) {
      const open = item.chats.filter(chat => !(chat.harness === "codex" && c.stored?.(chat)));
      return open.length ? { reason: `its chat ${open.map(chat => chat.id).join(", ")} is not archived` } : { how: "its chat is archived", tip: at, merged: true };
    }
    // An old pull request says nothing about a branch without work of its own, once an end began or while its chat may still use it.
    if (own || (item.ends !== "chat" && (!there || !before))) for (const pull of checkout.merged(item.branch)) if (!item.earlier.includes(pull.number) && checkout.hasCommit(pull.sha, pull.number) && within(checkout, at, pull.sha)) return { how: `in merged pull request #${pull.number}`, tip: at, merged: true, head: pull.sha };
    return { reason: own || !there ? `not proven merged into ${main.slice("refs/remotes/origin/".length)}` : `branch ${item.branch} has no commit of its own` };
  } catch (error) { return { reason: said(error), unread: true }; }
}

/** Drops this host's copy of a branch on GitHub that a finish ended, here or on another host. One with other commits stays. */
export function forget(checkout: Checkout, { branch, tip }: Dropped): void {
  const ref = `refs/remotes/origin/${branch}`, now = checkout.git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], true).trim();
  if (now && (now === tip || checkout.ok(["merge-base", "--is-ancestor", now, tip]))) checkout.git(["update-ref", "-d", ref, now]);
}
export const dropped = (results: Result[]): Dropped[] => results.flatMap(r => [...(r.dropped ? [r.dropped] : []), ...dropped(r.also)]);

/** Why a lock keeps the worktree, or nothing when it is the item's own or what it was for is over. */
function locked(c: Context, item: Item, lock: string | undefined): string | undefined {
  if (ownLock(item, lock)) return undefined;
  // Claude Code locks each worktree it makes. For a chat the process is the service that started it, which lives on, so only the archive tells.
  const [, name = "", pid, procStart] = /^claude agent (\S+) \(pid (\d+) start ([^()]+)\)$/.exec(lock ?? "") ?? [], chat = /^bridge-cse_(\w+)$/.exec(name)?.[1];
  if (chat) {
    const id = `session_${chat}`;
    if (item.chats.some(x => x.harness === "claude" && x.id === id)) return `its client locked it for chat ${id}: archive that chat, then run finish --archived ${id}`;
    if (item.archived?.includes(id) && !c.running(id)) return undefined;
  } else if (/^agent-\w+$/.test(name) && !lives({ pid: Number(pid), procStart })) return undefined;
  return `it is locked, and not by this item: ${lock ?? "without a reason"}`;
}

/** Everything that keeps the worktree. Read before anything is removed, so a kept item stays whole. */
export function holding(c: Context, checkout: Checkout, item: Item): string[] {
  const running = item.chats.filter(chat => c.running(chat.id)).map(chat => `${chat.harness} chat ${chat.id} still runs: archive it, then run finish again`);
  if (item.bare || item.emptied) return running;
  if (tipOf(checkout, item.branch) && !ownsBranch(checkout, item.id, item.branch)) running.push(unlike(`branch ${item.branch}`, item));
  const trees = worktrees(checkout), tree = trees.find(t => t.path === item.worktree);
  running.push(...trees.filter(t => t !== tree && ownsTree(item.id, t)).map(t => `${t.path}: its worktree was moved there from ${item.worktree ?? "its place"}`));
  running.push(...trees.filter(t => t !== tree && t.branch === item.branch).map(t => `${t.path}: it has branch ${item.branch} checked out`));
  if (!tree) return item.worktree && existsSync(item.worktree) ? [...running, `${item.worktree}: it is there, and Git does not list it as a worktree`] : running;
  if (!ownsTree(item.id, tree)) return [...running, unlike(tree.path, item)];
  const { reasons } = inspect(checkout, tree, trees), pids = c.busy(tree.path);
  if (tree.branch !== item.branch) reasons.push(`it has ${tree.branch ?? "no branch"} checked out, not ${item.branch}`);
  reasons.push(...tree.state);
  const lock = tree.locked ? locked(c, item, tree.lock) : undefined;
  if (lock) reasons.push(lock);
  if (pids.length) reasons.push(`in use by ${describe(c.run, pids).join(", ")}`);
  return [...running, ...reasons.map(reason => `${tree.path}: ${reason}`)];
}

/** Removes everything but the branch, and looks again right before each thing goes. Gives the item with what is left, or nothing when it stopped. */
function release(c: Context, checkout: Checkout, start: Item, ended: Ended, run: (command: string) => Ran, result: Result): Item | undefined {
  let item = start;
  const keep = (...why: string[]): undefined => { result.kept.push(...why); };
  for (const chat of item.chats) if (chat.harness === "codex") {
    if (c.running(chat.id)) return keep(`codex chat ${chat.id} runs again`);
    try { c.archive(chat); result.removed.push(`Codex chat ${chat.id}`); } catch (error) { return keep(said(error)); }
  }
  const find = () => item.worktree ? worktrees(checkout).find(t => t.path === item.worktree) : undefined;
  const store = (tree: Worktree): boolean => {
    try { result.removed.push(...save(c, item).map(what => `the worktree's copy of a local file; saved ${what}`)); return true; } catch (error) { keep(`${tree.path}: saving its local files failed: ${said(error)}`); return false; }
  };
  const same = (tree: Worktree | undefined) => (!tree || ownsTree(item.id, tree)) && [ended.tip, ""].includes(tipOf(checkout, item.branch));
  for (const name of start.resources) {
    const tree = find();
    if (!same(tree)) return keep(`${name}: the worktree or branch changed while the item ended`);
    // The remover may take a file in the worktree that a person changed.
    if (tree && !store(tree)) return undefined;
    const done = run(c.settings.resources[name]!.remove);
    if (done.code !== 0) return keep(`${name}: ${done.stderr.trim() || `exit ${done.code}`}`);
    result.removed.push(name);
    item = writeItem(c, { ...item, resources: item.resources.filter(n => n !== name) });
  }
  const tree = find();
  if (tree) {
    const reasons = same(tree) ? holding(c, checkout, item) : [`${tree.path}: it or its branch changed while the item ended`];
    if (reasons.length) return keep(...reasons);
    if (!store(tree)) return undefined;
    const log = follow(tree);
    try {
      if (tree.locked) checkout.git(["worktree", "unlock", tree.path]);
      const gone = checkout.call(["worktree", "remove", tree.path]);
      if (gone.code !== 0) {
        checkout.call(["worktree", "lock", "--reason", lockReason(item), tree.path]);
        return keep(`${tree.path}: ${gone.stderr.trim()}`);
      }
      result.removed.push(tree.path);
      const last = log.last();
      // Made in the moment between the look and the removal, on no branch.
      if (last && last !== ended.tip && !within(checkout, last, ended.tip)) { checkout.git(["update-ref", recovery(item, last), last]); result.removed.push(`a commit on no branch, ${last.slice(0, 12)}; it stays under ${recovery(item, last)}`); }
    } finally { log.close(); }
  }
  const { worktree: _, ...left } = item;
  return { ...left, resources: [], chats: item.chats.filter(chat => chat.harness === "claude") };
}

/** Holds a worktree's own list of commits open, so that it can still be read after Git removed it. */
function follow(tree: Worktree): { last: () => string | undefined; close: () => void } {
  let fd: number | undefined;
  try { fd = openSync(join(tree.admin!, "logs/HEAD"), "r"); } catch { /* a repository without them */ }
  return { last: () => fd === undefined ? undefined : /^[0-9a-f]+ ([0-9a-f]{40,64}) /.exec(readFileSync(fd, "utf8").trim().split("\n").at(-1) ?? "")?.[1], close: () => { if (fd !== undefined) closeSync(fd); } };
}

/** One ref for each commit, so a name used twice keeps both. */
export const recovery = (item: Item, tip: string) => `refs/vh-adlc/ended/${item.name}/${tip.slice(0, 12)}`;

/** Where GitHub's branch is, or nothing when there is none. */
function remoteTip(checkout: Checkout, branch: string): string | undefined {
  const all = checkout.git(["ls-remote", "--heads", "origin"]);
  // GitHub has at least the default branch.
  if (!all.endsWith("\n")) throw new Error("GitHub's list of branches is incomplete");
  return all.split("\n").map(line => line.split("\t")).find(([, name]) => name === `refs/heads/${branch}`)?.[0];
}
/** The same for merged work. Throws when the branch is not proven merged and this item's, or is still needed. */
function onGitHub(checkout: Checkout, item: Item, ended: Proven): string | undefined {
  const remote = remoteTip(checkout, item.branch);
  if (!remote) return undefined;
  const open = checkout.list(`repos/${checkout.repository}/pulls?state=open&per_page=100`) as { number: number; head: { ref: string }; base: { ref: string } }[];
  const pull = open.find(p => p.head.ref === item.branch || p.base.ref === item.branch);
  if (pull) throw new Error(`branch ${item.branch} on GitHub belongs to open pull request #${pull.number}`);
  if (remote === ended.tip || remote === ended.head) return remote;
  // Pushed from here before the last commits, which were then merged without a push of the branch.
  const log = checkout.call(["reflog", "show", "--format=%H %gs", `refs/remotes/origin/${item.branch}`]);
  if (log.code === 0 && log.stdout.split("\n").includes(`${remote} update by push`) && within(checkout, remote, ended.tip)) return remote;
  throw new Error(`branch ${item.branch} on GitHub is at ${remote.slice(0, 12)}, which is not the merged commit and was not pushed from this host. If nobody needs it, run git push origin --delete ${item.branch}`);
}

function dropBranch(checkout: Checkout, item: Item, ended: Proven, result: Result): boolean {
  const ref = `refs/heads/${item.branch}`;
  try {
    // What is not proven merged stays reachable, so a wrong word costs nothing.
    if (!ended.merged) checkout.git(["update-ref", recovery(item, ended.tip), ended.tip]);
    const remote = ended.merged ? onGitHub(checkout, item, ended) : undefined, stays = !ended.merged && remoteTip(checkout, item.branch);
    if (stays) result.left = `origin/${item.branch} stays on GitHub, because nothing proves it merged. If nobody needs it, run git push origin --delete ${item.branch}`;
    if (remote) {
      checkout.git(["push", "--quiet", "--porcelain", `--force-with-lease=${ref}:${remote}`, "origin", `:${ref}`]);
      result.removed.push(`origin/${item.branch}`);
    }
    const mine = ownsBranch(checkout, item.id, item.branch);
    if (tipOf(checkout, item.branch)) {
      if (!mine) throw new Error(unlike(`branch ${item.branch}`, item));
      const user = worktrees(checkout).find(t => t.branch === item.branch);
      if (user) throw new Error(`${user.path}: it has branch ${item.branch} checked out`);
      checkout.git(["update-ref", "-d", ref, ended.tip]);
      result.removed.push(item.branch);
    }
    if (mine) checkout.git(["config", "--remove-section", branchKey(item.branch).replace(/\.vh-adlc-item$/, "")], true);
    if (stays) return true;
    // GitHub may have deleted the branch at the merge, and then no push cleared this.
    result.dropped = { branch: item.branch, tip: ended.tip };
    forget(checkout, result.dropped);
    return true;
  } catch (error) { result.kept.push(said(error)); return false; }
}
