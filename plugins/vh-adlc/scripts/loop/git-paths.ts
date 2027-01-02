// Path reads from Git without quoting or trimming: every list uses NUL-delimited output, so a path with
// spaces, quotes or a leading status space is read exactly as Git stores it.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function run(repo: string, args: string[], env: Record<string, string> = {}): string {
  const child = Bun.spawnSync(["git", ...args], { cwd: repo, stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_OPTIONAL_LOCKS: "0", ...env } });
  if (child.exitCode !== 0) throw Error(`git ${args.find(arg => !arg.startsWith("-"))} failed: ${child.stderr.toString().trim()}`);
  return child.stdout.toString();
}

/** Runs a Git command whose output is NUL-delimited (the caller passes -z) and returns its records. */
export function nulRecords(repo: string, args: string[]): string[] {
  return run(repo, args).split("\0").filter(record => record !== "");
}

export type StatusEntry = { xy: string; path: string; from?: string };

/** `git status --porcelain=v1 -z` entries; a rename or copy carries its source path in `from`. */
export function statusEntries(repo: string, extra: string[] = []): StatusEntry[] {
  const records = nulRecords(repo, ["status", "--porcelain=v1", "-z", ...extra]);
  const entries: StatusEntry[] = [];
  for (let i = 0; i < records.length; i++) {
    const record = records[i]!, xy = record.slice(0, 2), path = record.slice(3);
    if (xy[0] === "R" || xy[0] === "C") entries.push({ xy, path, from: records[++i] });
    else entries.push({ xy, path });
  }
  return entries;
}

/** Paths changed between two commits; a rename counts as both its source and its destination. */
export function diffPaths(repo: string, from: string, to: string): string[] {
  return nulRecords(repo, ["diff", "--no-renames", "--name-only", "-z", from, to]);
}

/**
 * The files of `commit` that are missing or different in the worktree at `root`. `git status` leaves out a file marked
 * assume-unchanged or skip-worktree and one outside a sparse checkout. An index made from the commit knows none of that,
 * so Git compares each file itself, with the line endings and filters it applies to it. Submodules are left out.
 */
export function differsFromCommit(root: string, commit: string): string[] {
  const directory = mkdtempSync(join(tmpdir(), "vh-adlc-index-")), index = { GIT_INDEX_FILE: join(directory, "index") };
  const plain = ["--no-replace-objects", ...["core.sparseCheckout=false", "core.splitIndex=false", "core.fsmonitor=false", "core.untrackedCache=false", "core.fileMode=true"].flatMap(setting => ["-c", setting])];
  try {
    run(root, [...plain, "read-tree", commit], index);
    // It exits 1 when a file differs, which the next command names.
    Bun.spawnSync(["git", ...plain, "update-index", "-q", "--really-refresh"], { cwd: root, stdout: "ignore", stderr: "ignore", env: { ...process.env, ...index } });
    return [...new Set(run(root, [...plain, "diff-files", "--name-only", "--no-relative", "--ignore-submodules=all", "-z"], index).split("\0").filter(Boolean))];
  } finally { rmSync(directory, { recursive: true, force: true }); }
}

/** A diff that names every changed path from the root, whatever the user's or the repository's Git settings leave out. */
const FULL_DIFF = ["--no-replace-objects", "diff", "--no-renames", "--ignore-submodules=none", "--no-relative", "-z"];

/**
 * Paths a merge of `head` into `base` can change, and those of them that are a symlink or a submodule before or after.
 * Two branches that merged each other have several merge bases, and a change can show against only one of them.
 */
export function mergePaths(repo: string, base: string, head: string): { paths: string[]; links: string[] } {
  const paths = new Set<string>(), links = new Set<string>();
  for (const from of run(repo, ["--no-replace-objects", "merge-base", "--all", base, head]).split("\n").filter(Boolean)) {
    const records = nulRecords(repo, [...FULL_DIFF, "--raw", from, head]);
    for (let i = 0; i + 1 < records.length; i += 2) {
      const modes = records[i]!.slice(1).split(" ", 2), path = records[i + 1]!;
      paths.add(path);
      if (modes.includes("120000") || modes.includes("160000")) links.add(path);
    }
  }
  return { paths: [...paths], links: [...links] };
}

/** Every path any commit in `range` touched, merges and rename sources included, so a change reverted later in the range still counts. */
export function rangePaths(repo: string, range: string): string[] {
  // One read per commit: `git log -z` separates commits with a newline that a filename may also start with.
  // A merge counts what it changed against its first parent, so a change made in the merge itself counts too.
  const commits = run(repo, ["rev-list", range]).split("\n").filter(Boolean);
  return [...new Set(commits.flatMap(commit => nulRecords(repo, ["diff-tree", "--root", "--diff-merges=first-parent", "--no-commit-id", "--no-renames", "--name-only", "-r", "-z", commit])))];
}

/** NUL-delimited records as bytes, for paths that are not valid UTF-8. */
export function byteRecords(bytes: Buffer): Buffer[] {
  const records: Buffer[] = [];
  for (let start = 0; start < bytes.length;) {
    const end = bytes.indexOf(0, start);
    if (end < 0) throw Error("Incomplete logical Git snapshot records");
    records.push(bytes.subarray(start, end)); start = end + 1;
  }
  return records;
}
