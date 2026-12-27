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

/** A local bare origin that the clones reach under a GitHub address. */
export function world(files: Record<string, string>): World {
  const root = mkdtempSync(join(tmpdir(), "vh-scout-test-")), bare = join(root, "origin.git"), seed = join(root, "seed");
  git(root, "init", "-q", "--bare", "-b", "main", bare);
  const clone = (name: string) => {
    const path = join(root, name);
    git(root, "clone", "-q", bare, path);
    git(path, "config", "user.name", "Fixture"); git(path, "config", "user.email", "fixture@example.invalid");
    git(path, "config", "commit.gpgsign", "false");
    git(path, "remote", "set-url", "origin", "https://github.com/acme/app.git");
    git(path, "config", `url.${bare}.insteadOf`, "https://github.com/acme/app.git");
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
