// Claiming a planned feature from a host worktree (references/loop-settings.md, the implement skill).
// The worktree must sit at the freshly fetched default-branch tip with no tracked change; HEAD may be
// detached, on the default branch, or on a branch this session owns. Every refusal happens before any
// write; the fetch may only move remote-tracking refs. A rejected push keeps the local claim commit and
// creates no feature branch. The plugin never creates, moves or removes a worktree: with
// `implement_worktree: isolated`, it asks the host's own worktree tool for one.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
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
 * Only those three fields may change, comments included. The result is read back and compared, because a
 * claim lands on the shared default branch, where a document that no longer parses stops every later command.
 * A form the edit does not handle is refused with its cause, never edited in part.
 */
export function claimedDocument(text: string, claim: { featureBranch: string; description: string }): string {
  if (/^---\r\n/.test(text)) throw Error("the document uses CRLF line ends, which the claim does not edit; convert it to LF first");
  const end = text.indexOf("\n---\n", 3);
  if (!text.startsWith("---\n") || end < 0) throw Error("the document has no frontmatter between --- lines");
  const read = (yaml: string): Record<string, unknown> => {
    let value: unknown;
    try { value = Bun.YAML.parse(yaml); } catch (error) { throw Error(`the claim cannot read the document's frontmatter as YAML: ${(error as Error).message}`); }
    if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("the document's frontmatter is not a YAML mapping");
    return value as Record<string, unknown>;
  };
  const front = text.slice(4, end), before = read(front);
  let lines = front.split("\n");
  // YAML readers disagree on a repeated key, and the binary accepts one.
  const keys = lines.flatMap(line => /^(["']?)([\w-]+)\1\s*:(?:\s|$)/.exec(line)?.[2] ?? []);
  const repeated = keys.find((key, i) => keys.indexOf(key) !== i);
  if (repeated) throw Error(`the frontmatter holds the field ${repeated} more than once`);
  if (before.status !== "planned") throw Error(`the document is not a planned feature document: its status is ${JSON.stringify(before.status ?? null)}`);
  if (before.branch != null && before.branch !== claim.featureBranch) throw Error(`the document already names the branch ${JSON.stringify(before.branch)}; re-enter that branch or correct the document before claiming`);
  /** The comment at the end of a one-line field, with the space before it, or "". */
  const comment = (line: string) => {
    for (const match of line.matchAll(/\s+#/g)) {
      try { if (Bun.deepEquals(read(line), read(line.slice(0, match.index)), true)) return line.slice(match.index); } catch { /* the # is inside the value */ }
    }
    return "";
  };
  /** Replaces a top-level field, with the lines its value continues on, or adds it below `after`. */
  const set = (key: string, value: string, after?: string) => {
    const at = (name: string) => lines.findIndex(line => line === `${name}:` || line.startsWith(`${name}: `));
    const endOf = (start: number) => { let i = start + 1; while (i < lines.length && /^\s+[^\s#]/.test(lines[i]!)) i++; return i; };
    const own = at(key);
    // A field spelled another way, such as with a quoted key, would end up in the document twice.
    if (own < 0 && key in before) throw Error(`the claim cannot replace the field ${key}, because it is not written as "${key}: <value>" at the start of a line`);
    const below = after === undefined ? -1 : at(after);
    const from = own >= 0 ? own : below;
    const stop = from >= 0 ? endOf(from) : lines.length;
    // What follows a field and is still indented belongs to it: a paragraph after a blank line, or a comment.
    if (from >= 0) for (let i = stop; i < lines.length && /^(\s|$)/.test(lines[i]!); i++)
      if (lines[i]!.trim() && !/^\s+#/.test(lines[i]!)) throw Error(`the field ${own >= 0 ? key : after} holds a blank line or a comment inside its value; write the value without one and claim again`);
    if (own >= 0 && stop > own + 1 && /\s#/.test(lines[own]!)) throw Error(`the field ${key} has a comment on the first line of a longer value; move the comment and claim again`);
    const kept = own >= 0 && stop === own + 1 ? comment(lines[own]!) : "";
    lines = [...lines.slice(0, own >= 0 ? own : stop), `${key}: ${value}${kept}`, ...lines.slice(stop)];
  };
  // Older YAML readers take yes, no, on and off for booleans as well.
  const plain = /^[A-Za-z][\w./-]*$/.test(claim.featureBranch) && !/^(?:true|false|null|yes|no|on|off|y|n)$/i.test(claim.featureBranch);
  set("status", "in-progress");
  set("status_description", JSON.stringify(claim.description));
  set("branch", plain ? claim.featureBranch : JSON.stringify(claim.featureBranch), "issue");
  const edited = lines.join("\n");
  const expected = { ...before, status: "in-progress", status_description: claim.description, branch: claim.featureBranch };
  let after: unknown;
  try { after = read(edited); } catch { after = undefined; }
  if (!Bun.deepEquals(after, expected, true)) throw Error("the claim cannot be written into this frontmatter without changing another field; put status, status_description and branch on lines of their own and try again");
  return `---\n${edited}${text.slice(end)}`;
}

/**
 * Why the document with the claim in it may not be committed, judged by the locked binary's `lint`, or
 * undefined when it passes. The binary reads the document in its repository, so the edited text is put in
 * place for the check and the original is put back. Without the binary nothing can be claimed.
 */
export function claimLint(root: string, document: string, edited: string): string | undefined {
  const plugin = resolve(import.meta.dir, "../.."), path = join(root, document);
  const pin = /\b[0-9a-f]{40}\b/.exec(readFileSync(join(plugin, "knowledge.md"), "utf8"))?.[0];
  const ensured = Bun.spawnSync(["bash", join(plugin, "scripts/ensure-vh-adlc.sh")], { stdout: "pipe", stderr: "pipe" });
  const binary = ensured.stdout.toString().trim();
  if (!pin || ensured.exitCode !== 0 || !binary) return `the locked vh-adlc binary is not available, so the claim could not be checked: ${ensured.stderr.toString().trim()}`;
  const original = readFileSync(path);
  let stdout: string;
  try {
    writeFileSync(path, edited);
    stdout = Bun.spawnSync([binary, "lint", document, "--repo", root, "--plugin-pin", pin], { cwd: root, stdout: "pipe", stderr: "pipe" }).stdout.toString();
  } finally { writeFileSync(path, original); }
  let report: { result?: string; findings?: { message: string; line: number }[] };
  try { report = JSON.parse(stdout); } catch { return "vh-adlc lint gave no report on the document with the claim in it"; }
  // A repository with its own document format is not judged by the binary (references/loop.md).
  if (report.result === "pass" || report.result === "local-format") return undefined;
  const found = (report.findings ?? []).slice(0, 3).map(finding => finding.line ? `line ${finding.line}: ${finding.message}` : finding.message);
  return `vh-adlc lint answers ${report.result} on the document with the claim in it: ${found.join("; ")}`;
}

/** Why Git could not create the feature branch after the claim is pushed, or undefined. */
function unusableBranch(repo: string, name: string, defaultBranch: string): string | undefined {
  const checked = run(repo, ["check-ref-format", "--branch", name]);
  if (!checked.ok || checked.out !== name) return `${JSON.stringify(name)} is not a valid branch name`;
  if (name === defaultBranch) return `the feature branch cannot be the default branch ${defaultBranch}`;
  const heads = git(repo, ["for-each-ref", "--format=%(refname:lstrip=2)", "refs/heads"]).split("\n");
  const clash = heads.find(head => head && (head.startsWith(`${name}/`) || name.startsWith(`${head}/`)));
  return clash ? `Git cannot hold the branch ${name} beside the existing branch ${clash}` : undefined;
}

export async function claim(repo: string, request: ClaimRequest): Promise<ClaimResult> {
  const { defaultBranch } = request;
  const unusable = unusableBranch(repo, request.featureBranch, defaultBranch);
  if (unusable) return { status: "refused", reason: unusable };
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
