import { Checkout, worktrees } from "../branches/branches";
import { written } from "./saved";
import { before, defined, make } from "./start";
import { alone, items, lockReason, ownLock, readItem, writeItem, type Context, type Ending, type Item } from "./item";

export interface Changes { purpose?: string; ends?: Ending; waits?: string; /** Made now and added to the ones it has. */ resources?: string[] }

/** Changes what only a person or the creator knows about an item. */
export function set(c: Context, name: string, changes: Changes): Item {
  return alone(c, name, () => {
    const item = readItem(c, name);
    if (!item) throw new Error(`there is no item "${name}"`);
    if (item.owner !== c.chat) throw new Error(`only its responsible chat ${item.owner} can change "${name}"`);
    if (item.ended || item.into) throw new Error(`item "${name}" is ending already`);
    if (changes.purpose !== undefined && !changes.purpose.trim()) throw new Error("the purpose is empty");
    const { resources = [], ...rest } = changes;
    defined(c, resources);
    if (resources.length && !item.worktree) throw new Error(`item "${name}" has no worktree for a resource`);
    const next: Item = { ...item, ...Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined)) };
    // The hook that registered it could not ask GitHub what was merged under this name before.
    if (next.ends === "merge" && item.ends !== "merge") next.earlier = [...new Set([...item.earlier, ...before(new Checkout({ repo: item.repo, repository: c.repository, run: c.run }), item.branch)])];
    if (item.worktree && next.purpose !== item.purpose) {
      const checkout = new Checkout({ repo: item.repo, repository: c.repository, run: c.run });
      const tree = worktrees(checkout).find(t => t.path === item.worktree);
      // The purpose is in the item's own lock. One that a client or a person put there stays theirs.
      if (tree && (!tree.locked || ownLock(item, tree.lock))) {
        if (tree.locked) checkout.git(["worktree", "unlock", tree.path]);
        checkout.git(["worktree", "lock", "--reason", lockReason(next), tree.path]);
      }
    }
    writeItem(c, next);
    if (!resources.some(name => !item.resources.includes(name))) return next;
    const known = written(c, item.worktree!), full = make(c, next, resources);
    // Only what the commands wrote may go with the worktree; a file that was there can be a person's.
    const made = Object.entries(written(c, item.worktree!)).filter(([file]) => !Object.hasOwn(known, file));
    return writeItem(c, { ...full, written: { ...item.written, ...Object.fromEntries(made) } });
  });
}

/** Makes this chat responsible for the items of a former one, on the project owner's word. */
export function take(c: Context, from: string, word: string): string[] {
  if (!word.trim()) throw new Error("taking over needs the project owner's word: quote it");
  if (from === c.chat) throw new Error("this chat is already responsible for them");
  if (c.running(from)) throw new Error(`chat ${from} still runs, so its items stay with it`);
  return items(c).filter(item => item.owner === from).map(({ name }) => alone(c, name, () => {
    const item = readItem(c, name);
    if (item?.owner === from) writeItem(c, { ...item, owner: c.chat, taken: [...(item.taken ?? []), { from, word: word.trim() }] });
    return name;
  }));
}
