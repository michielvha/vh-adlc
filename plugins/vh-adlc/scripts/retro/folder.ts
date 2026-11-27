import { createHash } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { readGit } from "../git-read";

type Environment = Readonly<Record<string, string | undefined>>;

// The per-user root that holds every repository's reports: XDG_STATE_HOME when set, otherwise the
// platform's per-user state location.
export function stateRoot(env: Environment = process.env, platform: NodeJS.Platform = process.platform): string {
  if (env.XDG_STATE_HOME) return env.XDG_STATE_HOME;
  if (!env.HOME) throw Error("HOME is not set, so the report folder cannot be located");
  return platform === "darwin" ? join(env.HOME, "Library", "Application Support") : join(env.HOME, ".local", "state");
}

// Every worktree of a repository prints the same common Git directory, so its hash keys one folder per
// repository. The readable name is the checkout folder for a `.git` directory, otherwise the directory's
// own name without `.git` (a bare clone, a submodule or a separate Git directory).
export function reportFolder(repo: string, env: Environment = process.env, platform: NodeJS.Platform = process.platform): string {
  const common = readGit(repo, "rev-parse", "--path-format=absolute", "--git-common-dir").toString().trim();
  if (!common) throw Error(`${repo} is not inside a Git repository`);
  const name = basename(common) === ".git" ? basename(dirname(common)) : basename(common).replace(/\.git$/, "");
  const hash = createHash("sha256").update(common).digest("hex").slice(0, 12);
  return join(stateRoot(env, platform), "vh-adlc", "retro", `${name}-${hash}`);
}
