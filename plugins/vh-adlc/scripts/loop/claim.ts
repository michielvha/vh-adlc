// Claiming a planned feature from a host worktree (references/loop-settings.md, the implement skill).
// The worktree must sit at the freshly fetched default-branch tip with no tracked change; HEAD may be
// detached, on the default branch, or on a branch this session owns. Every refusal happens before any
// write; the fetch may only move remote-tracking refs. A rejected push keeps the local claim commit and
// creates no feature branch. The plugin never creates, moves or removes a worktree: with
// `implement_worktree: isolated`, it asks the host's own worktree tool for one.
import { realpathSync } from "node:fs";
import type { LoopSettings } from "./settings";
import { enter } from "../ownership/entry";
import type { Writer } from "../ownership/identity";

export type ClaimRequest = {
  document: string; featureBranch: string; defaultBranch: string; message: string;
  client?: string; noPush?: boolean;
  /** Branches this session created or was handed over; any other non-default branch is refused. */
  ownedBranches: string[];
  /** Returns why the document cannot be claimed; it runs before the reservation and before any write. */
  check?: (root: string) => string | undefined;
  /** Writes the claim into the document (status, status_description, branch). */
  edit: (root: string) => void;
  /** Test seam, run between the claim commit and its push. */
  beforePush?: () => void;
};
export type ClaimResult =
  | { status: "claimed"; branch: string; commit: string }
  | { status: "refused"; reason: string; writer?: Writer; localPath?: string; item?: string }
  | { status: "pending"; reason: string; commit: string };

function run(repo: string, args: string[]) {
  const child = Bun.spawnSync(["git", ...args], { cwd: repo, stdout: "pipe", stderr: "pipe" });
  return { ok: child.exitCode === 0, out: child.stdout.toString().trim(), err: child.stderr.toString().trim() };
}
function git(repo: string, args: string[]): string {
  const result = run(repo, args);
  if (!result.ok) throw Error(`git ${args[0]} failed: ${result.err}`);
  return result.out;
}

/**
 * The document with the claim in its frontmatter: `status: in-progress`, the description and the branch.
 * Only those three fields may change. The result is read back and compared, because a claim lands on the
 * shared default branch, where a document that no longer parses stops every later command.
 */
export function claimedDocument(text: string, claim: { featureBranch: string; description: string }): string {
  const end = text.indexOf("\n---\n", 3);
  if (!text.startsWith("---\n") || end < 0) throw Error("the document has no frontmatter between --- lines");
  const read = (yaml: string): Record<string, unknown> => {
    let value: unknown;
    try { value = Bun.YAML.parse(yaml); } catch (error) { throw Error(`the document's frontmatter is not valid YAML: ${(error as Error).message}`); }
    if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("the document's frontmatter is not a YAML mapping");
    return value as Record<string, unknown>;
  };
  const front = text.slice(4, end), before = read(front);
  if (before.status !== "planned") throw Error(`the document is not a planned feature document: its status is ${JSON.stringify(before.status ?? null)}`);
  if (before.branch != null && before.branch !== claim.featureBranch) throw Error(`the document already names the branch ${JSON.stringify(before.branch)}; re-enter that branch or correct the document before claiming`);
  const unwritable = () => Error("the claim cannot be written into this frontmatter without changing another field; put status, status_description and branch on lines of their own and try again");
  let lines = front.split("\n");
  /** Replaces a top-level field, with the lines its value continues on, or adds it below `after`. */
  const set = (key: string, value: string, after?: string) => {
    const at = (name: string) => lines.findIndex(line => line === `${name}:` || line.startsWith(`${name}: `));
    const endOf = (start: number) => { let i = start + 1; while (i < lines.length && /^\s+\S/.test(lines[i]!)) i++; return i; };
    const own = at(key);
    // A field spelled another way, such as with a quoted key, would end up in the document twice.
    if (own < 0 && key in before) throw unwritable();
    const below = after === undefined ? -1 : at(after);
    const [start, stop] = own >= 0 ? [own, endOf(own)] : below >= 0 ? [endOf(below), endOf(below)] : [lines.length, lines.length];
    lines = [...lines.slice(0, start), `${key}: ${value}`, ...lines.slice(stop)];
  };
  set("status", "in-progress");
  set("status_description", JSON.stringify(claim.description));
  set("branch", /^[A-Za-z][\w./-]*$/.test(claim.featureBranch) ? claim.featureBranch : JSON.stringify(claim.featureBranch), "issue");
  const edited = lines.join("\n");
  const expected = { ...before, status: "in-progress", status_description: claim.description, branch: claim.featureBranch };
  let after: unknown;
  try { after = read(edited); } catch { after = undefined; }
  if (!Bun.deepEquals(after, expected, true)) throw unwritable();
  return `---\n${edited}${text.slice(end)}`;
}

export async function claim(repo: string, request: ClaimRequest): Promise<ClaimResult> {
  const { defaultBranch } = request;
  if (request.noPush) return { status: "refused", reason: "the feature claim needs permission to push its documentation commit" };
  if (!run(repo, ["fetch", "-q", "origin", defaultBranch]).ok) return { status: "refused", reason: `fetching origin/${defaultBranch} failed` };
  const head = git(repo, ["rev-parse", "HEAD"]), tip = git(repo, ["rev-parse", `origin/${defaultBranch}`]);
  if (head !== tip) return { status: "refused", reason: `this worktree is not at the tip of origin/${defaultBranch}; start from a worktree at ${tip.slice(0, 7)}` };
  const tracked = git(repo, ["status", "--porcelain", "--untracked-files=no"]);
  if (tracked) return { status: "refused", reason: `staged or unstaged changes that do not belong to the claim: ${tracked.split("\n").map(line => line.slice(3)).join(", ")}` };
  const branch = run(repo, ["symbolic-ref", "--quiet", "--short", "HEAD"]).out;
  if (branch && branch !== defaultBranch && !request.ownedBranches.includes(branch))
    return { status: "refused", reason: `HEAD is on ${branch}, which this session neither created nor was handed; never advance an unrelated branch` };
  if (run(repo, ["rev-parse", "--verify", "--quiet", `refs/heads/${request.featureBranch}`]).ok)
    return { status: "refused", reason: `${request.featureBranch} already exists; re-enter it instead of claiming again` };
  const unclaimable = request.check?.(repo);
  if (unclaimable) return { status: "refused", reason: unclaimable };
  const reservation = enter({ repo, spec: request.document, client: request.client, defaultBranch, explicitClient: true });
  if (reservation.status !== "entered" && reservation.status !== "legacy") {
    return { status: "refused", reason: reservation.reason ?? "feature writer entry was refused", writer: reservation.writer,
      localPath: reservation.localPath, item: reservation.item };
  }
  request.edit(repo);
  git(repo, ["add", "--", request.document]);
  git(repo, ["commit", "-q", "-m", request.message, "--", request.document]);
  const commit = git(repo, ["rev-parse", "HEAD"]);
  request.beforePush?.();
  const push = run(repo, ["push", "-q", "origin", `HEAD:refs/heads/${defaultBranch}`]);
  if (!push.ok) return { status: "pending", reason: `the claim push was rejected; the local claim commit ${commit.slice(0, 7)} stays and no feature branch exists. Retry from a worktree at the new tip, or hand the feature over`, commit };
  git(repo, ["switch", "-q", "-c", request.featureBranch]);
  return { status: "claimed", branch: request.featureBranch, commit };
}

/** The primary worktree is the first entry of `git worktree list`. */
export function primaryWorktree(repo: string): string {
  const first = git(repo, ["worktree", "list", "--porcelain"]).split("\n").find(line => line.startsWith("worktree "));
  if (!first) throw Error("git worktree list returned no worktree");
  return realpathSync(first.slice("worktree ".length));
}

export function isolation(settings: LoopSettings, repo: string, host: { hostWorktreeTool: boolean }):
  { action: "continue" } | { action: "enter-host-worktree" } | { action: "stop"; reason: string } {
  if (settings.implement_worktree !== "isolated") return { action: "continue" };
  const top = realpathSync(git(repo, ["rev-parse", "--show-toplevel"]));
  if (top !== primaryWorktree(repo)) return { action: "continue" };
  if (host.hostWorktreeTool) return { action: "enter-host-worktree" };
  return { action: "stop", reason: "implement_worktree is isolated and this is the primary checkout; start this operation in a worktree (for example with your host's worktree command) and run it again" };
}
