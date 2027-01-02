// What proves that a worktree or a branch is the one an item made, and not a later one with the same name.
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Checkout, Worktree } from "../branches/branches";

/**
 * Git deletes a worktree's own folder with the worktree, and a branch's settings with the branch, so a mark there goes with the thing it
 * marks. It names the place it was written for as well: a copy of a checkout, a copied branch or a renamed one holds a mark that does not fit.
 */
const digest = (...parts: string[]) => createHash("sha256").update(parts.join("\0")).digest("hex");
const real = (path: string) => { try { return realpathSync(path); } catch { return path; } };
export const branchKey = (branch: string) => `branch.${branch}.vh-adlc-item`;
export const branchMark = (id: string, branch: string, common: string) => digest("branch", id, branch, real(common));
const file = (admin: string) => join(admin, "vh-adlc-item"), treeMark = (id: string, admin: string) => digest("worktree", id, real(admin));

export const markTree = (id: string, admin: string) => writeFileSync(file(admin), `${treeMark(id, admin)}\n`, { mode: 0o600 });
export function ownsTree(id: string, tree: Worktree): boolean {
  if (!id || !tree.admin) return false;
  try { return readFileSync(file(tree.admin), "utf8").trim() === treeMark(id, tree.admin); } catch { return false; }
}
const common = (checkout: Checkout) => checkout.git(["rev-parse", "--path-format=absolute", "--git-common-dir"]).replace(/\n$/, "");
export const markBranch = (checkout: Checkout, id: string, branch: string) => { checkout.git(["config", branchKey(branch), branchMark(id, branch, common(checkout))]); };
export function ownsBranch(checkout: Checkout, id: string, branch: string): boolean {
  if (!id) return false;
  const found = checkout.call(["config", "--get-all", branchKey(branch)]);
  // Exit 1 says that there is none. Anything above is a read that failed.
  if (found.code > 1 || found.timedOut) throw new Error(`git config failed: ${found.stderr.trim() || `exit ${found.code}`}`);
  return found.code === 0 && found.stdout.trim() === branchMark(id, branch, common(checkout));
}
