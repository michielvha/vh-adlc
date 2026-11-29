import { AsyncLocalStorage } from "node:async_hooks";
import { realpathSync } from "node:fs";
import type { TreeBlob } from "./snapshot";

/** Committed settings as Git and the verified reader returned them. Only a value that validated is kept. */
export type CommittedSettingsRead = { blob: string; size: number; sha256: string; value: unknown };
type CommitReads = { settings?: CommittedSettingsRead; tree?: TreeBlob[]; history: Map<string, string> };

const RETAINED_BYTES = 256 * 1024 * 1024;
const reads = new AsyncLocalStorage<{ commits: Map<string, CommitReads>; bytes: number; limit: number }>();

/**
 * One operation reuses content that a full commit ID determines. Object presence, shallow and graft state,
 * refs, the index, worktrees and the verified binary are never kept here: their readers stay live.
 */
export function withImmutableReads<T>(work: () => T, limit = RETAINED_BYTES): T {
  return reads.getStore() ? work() : reads.run({ commits: new Map(), bytes: 0, limit }, work);
}

/** The caller has established that `commit` is a full object ID. Undefined outside an operation. */
export function commitReads(repo: string, commit: string): CommitReads | undefined {
  const store = reads.getStore();
  if (!store) return undefined;
  const key = realpathSync(repo) + "\0" + commit;
  let selected = store.commits.get(key);
  if (!selected) store.commits.set(key, selected = { history: new Map() });
  return selected;
}

/** Keep a tree only while the operation's retained bytes stay bounded. Trees beyond it are read from Git each time. */
export function retainTree(selected: CommitReads, tree: TreeBlob[]): void {
  const store = reads.getStore();
  const size = tree.reduce((total, blob) => total + blob.bytes.length, 0);
  if (!store || store.bytes + size > store.limit) return;
  store.bytes += size;
  selected.tree = copyTree(tree);
}

/** Every caller owns its entries and bytes, so one caller's change cannot reach another. */
export function copyTree(tree: TreeBlob[]): TreeBlob[] {
  return tree.map(blob => ({ ...blob, bytes: Buffer.from(blob.bytes) }));
}
