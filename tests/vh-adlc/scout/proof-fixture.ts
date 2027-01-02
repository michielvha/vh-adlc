// A throwaway clone for a proof run. Its origin reads as GitHub, but every push lands in a local bare repository.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { gitEnvironment } from "../../../plugins/vh-adlc/scripts/git-read";
import { buildIndex } from "../../../plugins/vh-adlc/scripts/scout/project";

export type Prepared = { output: string; clone: string; origin: string; log: string; env: Record<string, string> };
export type Preparation = {
  /** A new directory for this run. */
  output: string;
  /** A local checkout and the commit that becomes the clone's `main`. */
  source: string; commit: string;
  /** The GitHub name the origin shows. */
  repository: string;
  realGh?: string;
  /** Leave this record out, as if the source had never come in. */
  without?: string;
  /** False removes the joining line, the records and the index. */
  joined?: boolean;
  /** Changes the first commit further, for a repository that needs its own setup. */
  change?: (tree: string) => void;
};

export function prepare(options: Preparation): Prepared {
  const output = resolve(options.output), at = (name: string) => join(output, name), quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`;
  mkdirSync(output, { recursive: false, mode: 0o700 });
  for (const name of ["home", "bin", "tmp"]) mkdirSync(at(name));
  const script = (path: string, text: string) => writeFileSync(path, `#!/bin/sh\n${text}\n`, { mode: 0o755 });
  script(at("ssh"), `case "$2" in *"${options.repository}"*) exec "\${2%% *}" ${quote(at("origin.git"))} ;; esac\necho "this host is not available" >&2; exit 1`);
  script(at("bin/gh"), `exec ${quote(process.execPath)} ${quote(resolve(import.meta.dir, "gh-wrapper.ts"))} ${[output, options.realGh ?? Bun.which("gh") ?? "gh", homedir(), options.repository].map(quote).join(" ")} "$@"`);
  writeFileSync(at("gh.log"), "");
  // Pushes over HTTPS take the same local route. Reads of other public repositories stay possible.
  writeFileSync(at("home/.gitconfig"), `[user]\n\tname = Fixture\n\temail = fixture@example.invalid\n[credential]\n\thelper =\n[url "git@github.com:"]\n\tpushInsteadOf = https://github.com/\n\tpushInsteadOf = ssh://git@github.com/\n`);
  const env = { PATH: `${at("bin")}:${process.env.PATH}`, HOME: at("home"), TMPDIR: at("tmp"), GIT_CONFIG_GLOBAL: at("home/.gitconfig"), GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0",
    GIT_SSH_COMMAND: at("ssh"), GIT_SSH_VARIANT: "simple", SSH_AUTH_SOCK: "" };
  const git = (cwd: string, ...args: string[]) => {
    const result = Bun.spawnSync(["git", ...args], { cwd, env: { ...gitEnvironment(), ...env }, stdout: "pipe", stderr: "pipe" });
    if (result.exitCode !== 0) throw Error(`git ${args[0]}: ${result.stderr.toString()}`);
    return result.stdout.toString().trim();
  };
  const commit = git(options.source, "rev-parse", `${options.commit}^{commit}`);
  git(output, "init", "--quiet", "--bare", "--initial-branch=main", "origin.git");
  git(at("origin.git"), "fetch", "--quiet", "--no-tags", resolve(options.source), `${commit}:refs/heads/main`);
  git(output, "clone", "--quiet", `git@github.com:${options.repository}.git`, "clone");

  const tree = at("clone"), records = "docs/research/sources";
  // A session that searches the repository must not find what it is expected to answer.
  for (const path of ["docs/specs/scout-operation.md", "tests/vh-adlc/scout"]) rmSync(join(tree, path), { recursive: true, force: true });
  if (options.without) { rmSync(join(tree, records, options.without)); buildIndex(tree, false); }
  if (options.joined === false) {
    const agents = join(tree, "AGENTS.md");
    writeFileSync(agents, readFileSync(agents, "utf8").replace(/^Research sources:.*\n/m, ""));
    rmSync(join(tree, records), { recursive: true }); rmSync(join(tree, `${records}.md`), { force: true });
  }
  options.change?.(tree);
  git(tree, "add", "--all");
  if (git(tree, "status", "--porcelain")) { git(tree, "commit", "--quiet", "--no-verify", "--message", "Prepare the run"); git(tree, "push", "--quiet", "--no-verify", "origin", "HEAD:main"); }
  return { output, clone: tree, origin: at("origin.git"), log: at("gh.log"), env };
}
