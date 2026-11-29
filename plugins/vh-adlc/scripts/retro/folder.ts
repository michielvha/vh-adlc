import { createHash } from "node:crypto";
import { lstatSync, readlinkSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { readGit } from "../git-read";

type Environment = Readonly<Record<string, string | undefined>>;

// The per-user root that holds every repository's reports: XDG_STATE_HOME when it is an absolute path
// (the XDG specification says to ignore a relative one), otherwise the platform's per-user state location.
export function stateRoot(env: Environment = process.env, platform: NodeJS.Platform = process.platform): string {
  if (env.XDG_STATE_HOME && isAbsolute(env.XDG_STATE_HOME)) return env.XDG_STATE_HOME;
  if (!env.HOME) throw Error("HOME is not set, so the report folder cannot be located");
  return platform === "darwin" ? join(env.HOME, "Library", "Application Support") : join(env.HOME, ".local", "state");
}

// The path a write would really reach: the nearest existing ancestor resolved through links, plus the
// part that does not exist yet.
function resolved(path: string, depth = 0): string {
  if (depth > 40) throw Error(`too many links resolving ${path}`);
  let existing = path;
  const rest: string[] = [];
  for (;;) {
    let entry;
    try { entry = lstatSync(existing); } catch { entry = undefined; }
    // A link is followed even when its target does not exist yet, because a write would create it there.
    if (entry?.isSymbolicLink()) return resolved(join(resolve(dirname(existing), readlinkSync(existing)), ...rest), depth + 1);
    if (entry) break;
    rest.unshift(basename(existing));
    const parent = dirname(existing);
    if (parent === existing) break;
    existing = parent;
  }
  return join(realpathSync(existing), ...rest);
}

function within(path: string, root: string): boolean {
  const delta = relative(root, path);
  return delta === "" || (!isAbsolute(delta) && delta !== ".." && !delta.startsWith(`..${sep}`));
}

// Every worktree of a repository prints the same common Git directory, so its hash keys one folder per
// repository. The readable name is the checkout folder for a `.git` directory, otherwise the directory's
// own name without `.git` (a bare clone, a submodule or a separate Git directory). A folder that would
// land inside the checkout or its Git directory is refused, so reports never enter the repository.
export function reportFolder(repo: string, env: Environment = process.env, platform: NodeJS.Platform = process.platform): string {
  const common = readGit(repo, "rev-parse", "--path-format=absolute", "--git-common-dir").toString().replace(/\n$/, "");
  if (!common) throw Error(`${repo} is not inside a Git repository`);
  // The name is only for reading, and the hash keeps folders distinct, so anything outside a safe set
  // becomes "-": a repository or submodule name nobody chose locally never reaches a shell command
  // (R-12 F-01).
  const raw = basename(common) === ".git" ? basename(dirname(common)) : basename(common).replace(/\.git$/, "");
  const name = raw.replace(/[^A-Za-z0-9._-]/g, "-");
  const hash = createHash("sha256").update(common).digest("hex").slice(0, 12);
  const folder = join(stateRoot(env, platform), "vh-adlc", "retro", `${name}-${hash}`);
  const target = resolved(folder);
  // Every worktree of the repository is protected, not only the one this runs in (R-9 F-06).
  const protectedRoots = [realpathSync(common)];
  // NUL-separated, so a worktree path that contains a newline is read whole (R-10 F-17).
  for (const line of readGit(repo, "worktree", "list", "--porcelain", "-z").toString().split("\0")) {
    if (!line.startsWith("worktree ")) continue;
    const path = line.slice("worktree ".length);
    try { protectedRoots.push(realpathSync(path)); } catch { protectedRoots.push(path); }
  }
  for (const root of protectedRoots) {
    if (within(target, root)) throw Error(`the report folder ${folder} would be inside ${root}; set XDG_STATE_HOME outside the repository`);
  }
  return folder;
}
