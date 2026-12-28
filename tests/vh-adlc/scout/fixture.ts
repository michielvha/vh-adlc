import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { gitEnvironment } from "../../../plugins/vh-adlc/scripts/git-read";

export const CLI = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/scout/cli.ts");
// A Git hook exports variables that would point these fixtures at the real repository.
const ENV = { ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };

export function run(cwd: string, argv: string[], env: Record<string, string | undefined> = {}) {
  const result = Bun.spawnSync(argv, { cwd, env: { ...ENV, ...env }, stdout: "pipe", stderr: "pipe" });
  return { code: result.exitCode, out: result.stdout.toString(), err: result.stderr.toString() };
}

export function git(cwd: string, ...args: string[]): string {
  const result = run(cwd, ["git", ...args]);
  if (result.code !== 0) throw Error(`git ${args.join(" ")}: ${result.err}`);
  return result.out.trimEnd();
}

export type Fields = { title?: string; description?: string; verdict?: string; received?: string; urls?: string[]; follow_ups?: string[]; anchors?: string[]; extra?: string; body?: string };

export function record(fields: Fields = {}): string {
  const list = (name: string, values: string[]) => values.length ? `${name}:\n${values.map(value => `  - ${value}\n`).join("")}` : `${name}: []\n`;
  return `---\ntitle: "${fields.title ?? "Semantic Gravity Fields"}"\n`
    + `description: "${fields.description ?? "No: it helps only when we host our own models."}"\n`
    + `verdict: "${fields.verdict ?? "no"}"\nreceived: "${fields.received ?? "2026-12-14"}"\n`
    + list("urls", fields.urls ?? ["https://arxiv.org/abs/2612.17084v1"]) + list("follow_ups", fields.follow_ups ?? [])
    + (fields.anchors ? list("anchors", fields.anchors) : "") + (fields.extra ?? "")
    + `---\n\n${fields.body ?? "A paper about memory for language models."}\n`;
}

/** A plain directory with these files. */
export function folder(files: Record<string, string>, root = mkdtempSync(join(tmpdir(), "vh-scout-test-"))): string {
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); }
  return root;
}

export type World = { root: string; bare: string; seed: string; clone: (name: string) => string; put: (files: Record<string, string>, message?: string) => string; tip: () => string; show: (path: string) => string; dispose: () => void };

/** A local bare origin. Clones reach it through an SSH command, so their origin reads as a GitHub address. */
export function world(files: Record<string, string>): World {
  const root = mkdtempSync(join(tmpdir(), "vh-scout-test-")), bare = join(root, "origin.git"), seed = join(root, "seed"), ssh = join(root, "ssh");
  git(root, "init", "-q", "--bare", "-b", "main", bare);
  writeFileSync(ssh, `#!/bin/sh\nexec "\${2%% *}" '${bare}'\n`, { mode: 0o755 });
  const clone = (name: string) => {
    const path = join(root, name);
    git(root, "-c", `core.sshCommand=${ssh}`, "-c", "ssh.variant=simple", "clone", "-q", "git@github.com:acme/app.git", path);
    for (const [key, value] of Object.entries({ "user.name": "Fixture", "user.email": "fixture@example.invalid", "commit.gpgsign": "false", "core.sshCommand": ssh, "ssh.variant": "simple" })) git(path, "config", key, value);
    return path;
  };
  clone("seed"); git(seed, "checkout", "-q", "-B", "main");
  const put = (changes: Record<string, string>, message = "seed") => {
    if (git(root, "--git-dir", bare, "for-each-ref", "refs/heads/main")) git(seed, "pull", "-q", "--ff-only", "origin", "main");
    folder(changes, seed);
    git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", message); git(seed, "push", "-q", "origin", "main");
    return git(seed, "rev-parse", "HEAD");
  };
  put(files);
  return { root, bare, seed, clone, put,
    tip: () => git(root, "--git-dir", bare, "rev-parse", "refs/heads/main"),
    show: path => run(root, ["git", "--git-dir", bare, "show", `main:${path}`]).out,
    dispose: () => rmSync(root, { recursive: true, force: true }) };
}

export function scout(cwd: string, args: string[], env: Record<string, string | undefined> = {}) {
  const result = run(cwd, ["bun", CLI, ...args, "--repo", cwd], env);
  let json: any = null;
  try { json = JSON.parse(result.out); } catch { /* the caller asserts on the exit code */ }
  return { ...result, json };
}

export const JOINED = "# Rules\n\nResearch sources: docs/research/sources/\n";

export type GitHub = { visibility?: string; repositories?: { full_name: string; private: boolean }[]; fail?: "visibility" | "repositories" };

/** A `gh` that answers the two reads the helper makes, filters them with the real jq and refuses anything else. */
export function fakeGh(github: GitHub = {}): { env: Record<string, string>; dir: string } {
  const dir = folder({ "repository.json": JSON.stringify({ visibility: github.visibility ?? "public" }), "repositories.json": JSON.stringify(github.repositories ?? []) });
  writeFileSync(join(dir, "gh"), `#!/bin/sh
[ "$1 $2 $3 $4 $5" = "api --hostname github.com --method GET" ] || { echo "unexpected gh call: $*" >&2; exit 64; }
shift 5
[ "$1" = "--paginate" ] && { pages=1; shift; }
[ "$2" = "--jq" ] || exit 64
case "$1" in
  repos/acme/app) [ "${github.fail}" = visibility ] && exit 1; exec jq -r "$3" "${dir}/repository.json" ;;
  "user/repos?per_page=100") [ "$pages" = 1 ] || exit 64; [ "${github.fail}" = repositories ] && exit 1; exec jq -r "$3" "${dir}/repositories.json" ;;
esac
exit 64
`, { mode: 0o755 });
  return { dir, env: { PATH: `${dir}:${process.env.PATH}` } };
}

/** Values that a tracked file must not hold in one piece. */
export const PLANTED = {
  token: ["ghp", "Q7".repeat(12)].join("_"),
  email: ["jane.doe", "corp-mail.io"].join("@"),
  signed: ["https://files.example.com/a.pdf?X-Amz-Signature", "deadbeef"].join("="),
  userLink: ["https://reader", "files.example.com/a.pdf"].join("@"),
};

/** The same call without blocking, so two runs can overlap. */
export async function scoutAsync(cwd: string, args: string[], env: Record<string, string | undefined> = {}) {
  const child = Bun.spawn(["bun", CLI, ...args, "--repo", cwd], { cwd, env: { ...ENV, ...env }, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  let json: any = null;
  try { json = JSON.parse(out); } catch { /* the caller asserts on the exit code */ }
  return { code, out, err, json };
}

export function hook(directory: string, name: string, script: string): void {
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, name), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
}
