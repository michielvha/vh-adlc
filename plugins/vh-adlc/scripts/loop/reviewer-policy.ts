// Who reviews (references/loop-settings.md, Roles): the default branch's settings name the reviewer of every commit and
// its `review_scratch`, whatever the reviewed commit, the working tree or a local record of origin says.
import { fetchBranch, git, NETWORK_TIMEOUT_MS } from "./freshness";
import { loadLoopSettingsAt, LOOP_ROLES, routeFor, type LoopOperation, type LoopRole, type LoopSettings } from "./settings";

/** `source` names the local branch that decided in a repository without an origin, so the output can say so. */
export type ReviewerPolicy = { settings: LoopSettings; source?: string } | { pending: string };

const RETRY_MS = 1_000;

/** The reviewer role an operation runs on, without reading any settings; undefined for the other roles. */
export function reviewerRole(operation: LoopOperation, continues?: Exclude<LoopOperation, "resume">): LoopRole | undefined {
  const hosts = { roles: Object.fromEntries(LOOP_ROLES.map(role => [role, { route: "host" }])), fallback_to_host_without_boundary: false } as LoopSettings;
  const { role } = routeFor(hosts, operation, continues ? { continues } : {});
  return role === "spec_reviewer" || role === "implementation_reviewer" ? role : undefined;
}

const firstLine = (text: string) => text.split("\n")[0];

/** The tip of the branch that origin's HEAD names now. `requested` fills in only when origin names none. */
function originTip(repo: string, requested?: string): { tip: string } | { reason: string } {
  // For a remote without a URL, Git answers with the remote's name and would then use that as a path.
  const url = git(repo, ["remote", "get-url", "origin"]);
  if (!url.ok || !url.out || url.out === "origin") return { reason: "the remote origin has no URL; set one with git remote set-url origin <url>" };
  const asked = git(repo, ["ls-remote", "--symref", "origin", "HEAD"], NETWORK_TIMEOUT_MS);
  if (!asked.ok) return { reason: `origin could not be asked for its default branch: ${firstLine(asked.err) || "timed out or interrupted"}` };
  const named = /^ref: refs\/heads\/(\S+)\tHEAD$/m.exec(asked.out)?.[1];
  if (named !== undefined && requested !== undefined && named !== requested)
    return { reason: `origin's default branch is ${named}, but --default-branch names ${requested}` };
  const branch = named ?? requested;
  if (branch === undefined) return { reason: "origin names no default branch; pass --default-branch <default branch>" };
  if (!git(repo, ["check-ref-format", `refs/heads/${branch}`]).ok) return { reason: `${JSON.stringify(branch)} is not a valid branch name; pass --default-branch <default branch>` };
  const fetched = fetchBranch(repo, branch);
  if ("tip" in fetched || !fetched.locked) return fetched;
  Bun.sleepSync(RETRY_MS);
  return fetchBranch(repo, branch);
}

/** Without an origin, the local branch that `requested` names, or `main` or `master` when only one of them exists. */
function localTip(repo: string, requested?: string): { tip: string; source: string } | { reason: string } {
  // Only refs/heads/ counts, spelled exactly: rev-parse would also accept a tag or an expression such as main~1.
  const found = (requested === undefined ? ["main", "master"] : [requested]).flatMap(name => {
    const ref = git(repo, ["show-ref", "--verify", "--hash", `refs/heads/${name}`]);
    return ref.ok ? [{ tip: ref.out, source: `local branch ${name}, because the repository has no remote named origin` }] : [];
  });
  if (found.length === 1) return found[0]!;
  return { reason: requested === undefined
    ? "the repository has no remote named origin and not exactly one local branch named main or master; pass --default-branch <default branch>"
    : `the repository has no remote named origin and no local branch ${requested}, which --default-branch names` };
}

/** The settings that choose the reviewer, or why the review stays pending. Moves only the remote-tracking default branch. */
export function reviewerPolicy(repo: string, requested?: string): ReviewerPolicy {
  const remotes = git(repo, ["remote"]);
  const branch = !remotes.ok ? { reason: `its remotes could not be listed: ${firstLine(remotes.err)}` }
    : remotes.out.split("\n").includes("origin") ? originTip(repo, requested) : localTip(repo, requested);
  if ("reason" in branch) return { pending: `the default branch decides who reviews, and it could not be read: ${branch.reason}` };
  return { settings: loadLoopSettingsAt(repo, branch.tip), ...("source" in branch ? { source: branch.source } : {}) };
}
