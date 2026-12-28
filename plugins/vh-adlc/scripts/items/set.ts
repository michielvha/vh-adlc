import { Checkout } from "../branches/branches";
import { alone, items, lockReason, readItem, writeItem, type Context, type Ending, type Item } from "./item";

export interface Changes { purpose?: string; ends?: Ending; waits?: string }

/** Changes what only a person or the creator knows about an item. */
export function set(c: Context, name: string, changes: Changes): Item {
  return alone(c, name, () => {
    const item = readItem(c, name);
    if (!item) throw new Error(`there is no item "${name}"`);
    if (item.owner !== c.chat) throw new Error(`only its responsible chat ${item.owner} can change "${name}"`);
    if (item.ended || item.into) throw new Error(`item "${name}" is ending already`);
    if (changes.purpose !== undefined && !changes.purpose.trim()) throw new Error("the purpose is empty");
    const next = { ...item, ...Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined)) };
    if (item.worktree && next.purpose !== item.purpose) {
      const checkout = new Checkout({ repo: item.repo, repository: c.repository, run: c.run });
      checkout.git(["worktree", "unlock", item.worktree], true);
      checkout.git(["worktree", "lock", "--reason", lockReason(next), item.worktree]);
    }
    return writeItem(c, next);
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
