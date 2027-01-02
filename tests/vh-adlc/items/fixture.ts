import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, type Run } from "../../../plugins/vh-adlc/scripts/branches/branches";
import type { Context } from "../../../plugins/vh-adlc/scripts/items/item";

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
  // Some tests use this folder as the home. The vh-adlc binary comes from the real one, so that no test downloads it.
  for (const cache of [".cache", "Library/Caches"]) { const real = join(homedir(), cache, "vh-adlc"); if (existsSync(real)) { mkdirSync(join(dir, cache), { recursive: true }); symlinkSync(real, join(dir, cache, "vh-adlc")); } }
  git(dir, "init", "-q", "--bare", origin); git(dir, "clone", "-q", "--no-local", origin, work);
  writeFileSync(join(work, ".gitignore"), "node_modules/\n.env\n"); commit(work, "base"); git(work, "push", "-q", "origin", "HEAD:main");
  const pulls = (list: unknown[]) => writeFileSync(github, JSON.stringify({ repository: "acme/demo", repo: { default_branch: "main", delete_branch_on_merge: true }, protected: ["main"], pulls: list }));
  pulls([]);
  const marker = join(dir, "database"), log: string[][] = [], archived: string[] = [];
  mkdirSync(marker);
  let refuse: ((argv: string[]) => boolean) | undefined, late = false;
  const run: Run = argv => {
    log.push(argv);
    const cut = refuse?.(argv);
    if (cut && !late) throw new Error("cut off");
    const done = argv[0] === "gh" ? gh(argv) : spawn(argv);
    if (cut) throw new Error("cut off");
    return done;
  };
  const gh: Run = argv => {
    const r = Bun.spawnSync(["bun", fakeGh, ...argv.slice(1)], { stdout: "pipe", stderr: "pipe", env: { ...process.env, BRANCHES_FIXTURE: github } });
    return { code: r.exitCode ?? 1, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
  };
  const context: Context = {
    repo: work, repository: "acme/demo", state: join(dir, "state"), run, chat: "owner-chat",
    settings: { worktrees: join(dir, "trees"), disposable: [], revision: "origin/main", scripts: [], resources: { database: { create: `touch "${marker}/$VH_ADLC_ITEM"`, remove: `rm -f "${marker}/$VH_ADLC_ITEM"` } } },
    capacity: () => ({ ok: true, detail: "", sessions: { count: 3, origin: "by default (4 CPUs, 8 GiB memory)", own: false } }), full: () => undefined, busy: () => [], running: () => false, archive: chat => { archived.push(chat.id); },
  };
  return {
    dir, origin, work, context, pulls, log, archived, databases: () => readdirSync(marker), /** Cuts off before the command that matches, or right after it. */
    refuse: (f?: (argv: string[]) => boolean, after = false) => { refuse = f; late = after; },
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

/** A second host: `ssh far COMMAND` runs the command with another home, memory, state folder and checkout; `ssh off` never connects. */
export function far(f: ReturnType<typeof fixture>) {
  const home = join(f.dir, "far"), work = join(home, "work"), ssh = join(f.dir, "bin/ssh"); mkdirSync(home);
  git(home, "clone", "-q", "--no-local", f.origin, work);
  writeFileSync(ssh, `#!/bin/sh\nwhile [ "$1" = -o ]; do shift 2; done\n[ "$1" = far ] || { echo "ssh: connect to host $1: timed out" >&2; exit 255; }\nshift; cd "${home}" || exit 1\nHOME="${home}" VH_ADLC_MEMINFO="${home}/meminfo" XDG_STATE_HOME="${home}/state" CLAUDE_CONFIG_DIR="${home}/claude" CODEX_HOME="${home}/codex" exec sh -c "$1"\n`); chmodSync(ssh, 0o755);
  writeFileSync(join(home, "meminfo"), `MemTotal: ${400 * 1024 * 1024} kB\n`);
  mkdirSync(join(f.dir, "config/vh-adlc"), { recursive: true }); writeFileSync(join(f.dir, "config/vh-adlc/hosts"), "# mine\nfar\noff\n");
  return work;
}
