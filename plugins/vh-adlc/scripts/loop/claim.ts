// Claiming a planned feature from a host worktree (references/loop-settings.md, the implement skill).
// The worktree must sit at the freshly fetched default-branch tip with no tracked change; HEAD may be
// detached, on the default branch, or on a branch this session owns. Every refusal happens before any
// write; the fetch may only move remote-tracking refs. A rejected push keeps the local claim commit and
// creates no feature branch. The plugin never creates, moves or removes a worktree: with
// `implement_worktree: isolated`, it asks the host's own worktree tool for one.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LoopSettings } from "./settings";
import { enter } from "../ownership/entry";
import type { Writer } from "../ownership/identity";

export type ClaimRequest = {
  document: string; featureBranch: string; defaultBranch: string; message: string;
  client?: string; noPush?: boolean;
  /** Branches this session created or was handed over; any other non-default branch is refused. */
  ownedBranches: string[];
  /** Returns the document's text with the claim in it, or throws the reason it cannot be claimed. */
  edit: (text: string) => string;
  /** Test seams, run just before the document is written, and between the claim commit and its push. */
  beforeWrite?: () => void;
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

const CLAIM_FIELDS = ["status", "status_description", "branch"];
/** An empty, quoted or plain YAML value on one line, without a comment; anything else is left to the author. */
const SIMPLE_VALUE = /^(?:|"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s"'#[\]{},&*!|>%@`?:-](?:[^\s#:]|:(?=\S)|\s+(?=[^\s#])|#)*)$/;

/** A field whose quoted value does not end on its line, a comment after it aside. */
const UNCLOSED_QUOTE = /^[\w-]+\s*:\s+(?:"(?!(?:[^"\\]|\\.)*"\s*(?:#.*)?$)|'(?!(?:[^']|'')*'\s*(?:#.*)?$))/;

/**
 * The document with the claim in its frontmatter: `status: in-progress`, the description and the branch. It
 * edits those three fields only where each stands once, on one line, and refuses every other form of them.
 * It reads no YAML and does not judge the other fields: `vh-adlc lint` and the gate do that.
 */
export function claimedDocument(text: string, claim: { featureBranch: string; description: string }): string {
  const end = text.slice(3).search(/\n---\r?(?:\n|$)/) + 3, lines = text.slice(0, end).split("\n");
  const refuse = (index: number, why: string) => Error(`line ${index + 1} of the document: ${why}. Correct it, commit it to the default branch and claim again`);
  if (!/^---\r?\n/.test(text) || end < 3) throw Error("the document has no frontmatter between --- lines");
  for (const [i, line] of lines.entries()) {
    if (line.endsWith("\r")) throw refuse(i, "the frontmatter has CRLF line ends, and the claim writes LF");
    if (/[\x00-\x08\x0b-\x1f\x7f]/.test(line)) throw refuse(i, "the frontmatter holds a control character");
    if (UNCLOSED_QUOTE.test(line)) throw refuse(i, "a quoted value runs over several lines, and a later line could look like a field");
    // A quoted, tagged or anchored key could be a second name for a field the claim sets.
    if (i > 0 && !/^(?:$|\s|#|- |[A-Za-z_][\w-]*\s*:(?:\s|$))/.test(line)) throw refuse(i, "a top-level line that is not \"field: value\"");
  }
  const found = new Map<string, { index: number; value: string }>();
  for (const [index, line] of lines.entries()) {
    const key = CLAIM_FIELDS.find(name => new RegExp(`^${name}\\s*:(?:\\s|$)`).test(line));
    if (!key) continue;
    if (found.has(key)) throw refuse(index, `the field ${key} stands twice`);
    const value = line.slice(line.indexOf(":") + 1).trim();
    const next = lines.slice(index + 1).find(other => other.trim() && !other.startsWith("#"));
    if (!SIMPLE_VALUE.test(value) || (next !== undefined && /^(?:\s|- )/.test(next))) throw refuse(index, `${key} is not a plain or quoted value on one line without a comment on or under it`);
    found.set(key, { index, value });
  }
  const status = found.get("status"), branch = found.get("branch"), bare = (value: string) => value.replace(/^(["'])(.*)\1$/, "$2");
  if (!status || bare(status.value) !== "planned") throw Error(`the document is not a planned feature document: its status is ${status?.value || "missing"}`);
  if (branch && !["", '""', "''", "null", "~"].includes(branch.value) && bare(branch.value) !== claim.featureBranch) throw refuse(branch.index, `the document already names the branch ${branch.value}; re-enter that branch instead`);
  // Quoted unless it is plainly text: YAML reads names such as true, no or null as something else.
  const plain = /^[A-Za-z][\w./-]*\/[\w./-]+$/.test(claim.featureBranch);
  const written: Record<string, string> = { status: "in-progress", status_description: JSON.stringify(claim.description), branch: plain ? claim.featureBranch : JSON.stringify(claim.featureBranch) };
  const issue = lines.findIndex((line, i) => /^issue: \S/.test(line) && (i + 1 === lines.length || /^\w/.test(lines[i + 1]!)));
  let below = status.index;
  const added = new Map<number, string[]>();
  for (const key of CLAIM_FIELDS) {
    const own = found.get(key), line = `${key}: ${written[key]}`;
    if (own) { lines[own.index] = line; below = own.index; continue; }
    const at = key === "branch" && issue >= 0 ? issue : below;
    added.set(at, [...(added.get(at) ?? []), line]);
  }
  return lines.flatMap((line, i) => [line, ...(added.get(i) ?? [])]).join("\n") + text.slice(end);
}

/**
 * Why the feature branch could not be created here or pushed later, or undefined. A claim is public before the
 * branch exists, so this comes first. Letter case is ignored, because some hosts store refs without it.
 */
function unusableBranch(repo: string, name: string): string | undefined {
  const checked = run(repo, ["check-ref-format", "--branch", name]);
  if (!checked.ok || checked.out !== name) return `${JSON.stringify(name)} is not a valid branch name`;
  const remote = run(repo, ["ls-remote", "--heads", "origin"]);
  if (!remote.ok) return "the branches on origin could not be read";
  const heads = `${remote.out}\n${git(repo, ["for-each-ref", "--format=%(refname)", "refs/heads"])}`.split("\n").filter(Boolean).map(line => line.replace(/^.*?refs\/heads\//, ""));
  const wanted = name.toLowerCase();
  const clash = heads.find(head => { const other = head.toLowerCase(); return other === wanted || other.startsWith(`${wanted}/`) || wanted.startsWith(`${other}/`); });
  if (clash === undefined) return undefined;
  return clash === name ? `${name} already exists; re-enter it instead of claiming again` : `Git cannot hold the branch ${name} beside the existing branch ${clash}`;
}

export async function claim(repo: string, request: ClaimRequest): Promise<ClaimResult> {
  const { defaultBranch } = request;
  if (request.noPush) return { status: "refused", reason: "the feature claim needs permission to push its documentation commit" };
  const unusable = unusableBranch(repo, request.featureBranch);
  if (unusable) return { status: "refused", reason: unusable };
  if (!run(repo, ["fetch", "-q", "origin", defaultBranch]).ok) return { status: "refused", reason: `fetching origin/${defaultBranch} failed` };
  const head = git(repo, ["rev-parse", "HEAD"]), tip = git(repo, ["rev-parse", `origin/${defaultBranch}`]);
  if (head !== tip) return { status: "refused", reason: `this worktree is not at the tip of origin/${defaultBranch}; start from a worktree at ${tip.slice(0, 7)}` };
  const tracked = git(repo, ["status", "--porcelain", "--untracked-files=no"]);
  if (tracked) return { status: "refused", reason: `staged or unstaged changes that do not belong to the claim: ${tracked.split("\n").map(line => line.slice(3)).join(", ")}` };
  const branch = run(repo, ["symbolic-ref", "--quiet", "--short", "HEAD"]).out;
  if (branch && branch !== defaultBranch && !request.ownedBranches.includes(branch))
    return { status: "refused", reason: `HEAD is on ${branch}, which this session neither created nor was handed; never advance an unrelated branch` };
  const path = join(repo, request.document);
  let original: Buffer, edited: string;
  try {
    original = readFileSync(path);
    edited = request.edit(new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(original));
  } catch (error) { return { status: "refused", reason: (error as Error).message }; }
  const reservation = enter({ repo, spec: request.document, client: request.client, defaultBranch, explicitClient: true });
  if (reservation.status !== "entered" && reservation.status !== "legacy") {
    return { status: "refused", reason: reservation.reason ?? "feature writer entry was refused", writer: reservation.writer,
      localPath: reservation.localPath, item: reservation.item };
  }
  request.beforeWrite?.();
  if (!readFileSync(path).equals(original)) return { status: "refused", reason: `${request.document} changed while it was being claimed; it is left as it is. Settle that change and claim again` };
  writeFileSync(path, edited);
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
