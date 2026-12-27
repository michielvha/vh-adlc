import { setDefaultTimeout } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, type Run } from "../../../plugins/vh-adlc/scripts/branches/branches";
import type { Context } from "../../../plugins/vh-adlc/scripts/items/item";

// These tests run hundreds of Git processes, which take longer when other suites share the host.
setDefaultTimeout(120_000);
const fakeGh = resolve(import.meta.dir, "../branches/fake-gh.ts");
const identity = { GIT_AUTHOR_NAME: "Fixture", GIT_AUTHOR_EMAIL: "fixture@example.invalid", GIT_COMMITTER_NAME: "Fixture", GIT_COMMITTER_EMAIL: "fixture@example.invalid" };
const inherited = ["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_PREFIX"];

export function git(cwd: string, ...args: string[]): string {
  const env: Record<string, string | undefined> = { ...process.env, ...identity };
  for (const name of inherited) delete env[name];
  const r = Bun.spawnSync(["git", "-C", cwd, "-c", "commit.gpgsign=false", "-c", "init.defaultBranch=main", ...args], { stdout: "pipe", stderr: "pipe", env });
  if (r.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.toString().trim();
}
export function commit(cwd: string, name: string): string {
  writeFileSync(join(cwd, `${name}.txt`), `${name}\n`);
  git(cwd, "add", "-A"); git(cwd, "commit", "-q", "-m", name);
  return git(cwd, "rev-parse", "HEAD");
}

/** A clone with a bare origin, a GitHub stand-in, a state directory and a resource that is a marker file. */
export function fixture() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-items-"))), origin = join(dir, "origin.git"), work = join(dir, "work"), github = join(dir, "github.json");
  git(dir, "init", "-q", "--bare", origin); git(dir, "clone", "-q", "--no-local", origin, work);
  writeFileSync(join(work, ".gitignore"), "node_modules/\n.env\n"); commit(work, "base"); git(work, "push", "-q", "origin", "HEAD:main");
  const pulls = (list: unknown[]) => writeFileSync(github, JSON.stringify({ repository: "acme/demo", repo: { default_branch: "main", delete_branch_on_merge: true }, protected: ["main"], pulls: list }));
  pulls([]);
  const marker = join(dir, "database"), log: string[][] = [], archived: string[] = [];
  mkdirSync(marker);
  let refuse: ((argv: string[]) => boolean) | undefined;
  const run: Run = argv => {
    log.push(argv);
    if (refuse?.(argv)) throw new Error("cut off");
    if (argv[0] !== "gh") return spawn(argv);
    const r = Bun.spawnSync(["bun", fakeGh, ...argv.slice(1)], { stdout: "pipe", stderr: "pipe", env: { ...process.env, BRANCHES_FIXTURE: github } });
    return { code: r.exitCode ?? 1, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
  };
  const context: Context = {
    repo: work, repository: "acme/demo", state: join(dir, "state"), run, chat: "owner-chat",
    settings: { worktrees: join(dir, "trees"), max_running: 3, disposable: [], revision: "origin/main", scripts: [], resources: { database: { create: `touch "${marker}/$VH_ADLC_ITEM"`, remove: `rm -f "${marker}/$VH_ADLC_ITEM"` } } },
    capacity: () => ({ ok: true, detail: "" }), busy: () => [], running: () => false, archive: chat => { archived.push(chat.id); },
  };
  return {
    dir, origin, work, context, pulls, log, archived, databases: () => readdirSync(marker), refuse: (f?: (argv: string[]) => boolean) => { refuse = f; },
    trees: () => git(work, "worktree", "list", "--porcelain").split("\n").filter(l => l.startsWith("worktree ")).map(l => l.slice(9)),
    branches: () => git(work, "for-each-ref", "--format=%(refname:short)", "refs/heads").split("\n").filter(Boolean).sort(),
    remote: () => git(origin, `--git-dir=${origin}`, "for-each-ref", "--format=%(refname:short)", "refs/heads").split("\n").filter(Boolean).sort(),
    end: () => rmSync(dir, { recursive: true, force: true }),
  };
}
/** Merges a branch into main on the origin with a merge commit, as a batch or a pull request does. */
export function merge(work: string, branch: string) {
  git(work, "switch", "-q", "main"); git(work, "merge", "-q", "--no-ff", "-m", `Merge ${branch}`, branch); git(work, "push", "-q", "origin", "main");
}
