import { afterEach, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { hashTree } from "./runs/run";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gitEnvironment } from "../../../plugins/vh-adlc/scripts/git-read";

const cli = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/retro/cli.ts");
const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

const env = {
  ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Fixture", GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "Fixture", GIT_COMMITTER_EMAIL: "fixture@example.invalid",
};

function git(cwd: string, ...args: string[]): string {
  const result = Bun.spawnSync(["git", "-C", cwd, ...args], { env, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw Error(`fixture git ${args.join(" ")}: ${result.stderr.toString()}`);
  return result.stdout.toString().trim();
}

// Every ref, the index bytes and every working-tree file: what a remote call or fetch would change
// (R-19 F-07).
function gitState(repo: string): string {
  const files = hashTree(repo, (path) => path === ".git" || path.startsWith(".git/"));
  const index = createHash("sha256").update(readFileSync(join(repo, ".git", "index"))).digest("hex");
  return [git(repo, "for-each-ref", "--format=%(refname) %(objectname)"), git(repo, "rev-parse", "HEAD"), `index ${index}`, JSON.stringify(files)].join("\n");
}

test("retro's context reads the loop settings locally and leaves Git untouched even when origin has moved (R-18 F-01)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-"));
  roots.push(root);
  const origin = join(root, "origin.git"), seed = join(root, "seed"), repo = join(root, "repo");
  git(root, "init", "-q", "--bare", "-b", "main", origin);
  git(origin, "config", "maintenance.auto", "false");
  mkdirSync(join(seed, ".vh-adlc"), { recursive: true });
  git(seed, "init", "-q", "-b", "main");
  writeFileSync(join(seed, ".vh-adlc", "loop.yaml"), "schema_version: 1\nproject_procedure: PROC.md\ninstruction_files:\n  - AGENTS.md\n");
  writeFileSync(join(seed, "PROC.md"), "# Procedure\n");
  writeFileSync(join(seed, "AGENTS.md"), "# Agents\n");
  git(seed, "add", "-A");
  git(seed, "commit", "-q", "-m", "start");
  git(seed, "remote", "add", "origin", origin);
  git(seed, "push", "-q", "origin", "main");
  git(root, "clone", "-q", "--no-local", origin, repo);
  // Origin moves on after the clone; a fetch would move refs/remotes/origin/main.
  writeFileSync(join(seed, "AGENTS.md"), "# Agents, changed\n");
  git(seed, "commit", "-q", "-am", "later");
  git(seed, "push", "-q", "origin", "main");
  const sub = join(repo, "deep");
  mkdirSync(sub);
  const before = gitState(repo);
  const child = Bun.spawnSync(["bash", "-c", `cd "$(git rev-parse --show-toplevel)" && "${process.execPath}" "${cli}" context --repo .`], { cwd: sub, env, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  const body = JSON.parse(child.stdout.toString()) as { status: string; read: string[]; plugin: { stale: boolean } };
  expect(body.status).toBe("ok");
  expect(body.read).toEqual(["AGENTS.md", "PROC.md"]);
  expect(typeof body.plugin.stale).toBe("boolean");
  expect(body).not.toHaveProperty("freshness");
  expect(gitState(repo)).toBe(before);
});

test("retro's context makes no remote call: an unreachable origin changes nothing and costs nothing (R-18 F-01)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-offline-"));
  roots.push(root);
  const repo = join(root, "repo");
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  writeFileSync(join(repo, "AGENTS.md"), "# Agents\n");
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", "start");
  // A remote command that records any use of origin.
  const marker = join(root, "origin-was-used");
  git(repo, "remote", "add", "origin", "ext::sh -c touch% " + marker.replaceAll(" ", "% ") + "% &&% false");
  git(repo, "config", "protocol.ext.allow", "always");
  const before = gitState(repo);
  const child = Bun.spawnSync([process.execPath, cli, "context", "--repo", "."], { cwd: repo, env, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect((JSON.parse(child.stdout.toString()) as { read: string[] }).read).toEqual([]);
  expect(existsSync(marker)).toBe(false);
  expect(gitState(repo)).toBe(before);
});

test("retro's context ignores the user's reviewer override, which retro never uses (R-19 F-06)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-override-"));
  roots.push(root);
  const repo = join(root, "repo"), config = join(root, "config");
  mkdirSync(join(config, "vh-adlc"), { recursive: true });
  writeFileSync(join(config, "vh-adlc", "loop.local.yaml"), "schema_version: 7\nroles: [not, a, mapping]\n");
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  writeFileSync(join(repo, "AGENTS.md"), "# Agents\n");
  const child = Bun.spawnSync([process.execPath, cli, "context", "--repo", "."], { cwd: repo, env: { ...env, XDG_CONFIG_HOME: config }, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect(JSON.parse(child.stdout.toString())).toMatchObject({ status: "ok", read: [] });
});

test("the stale check uses the install record of the host that runs the plugin, not Claude's for every host (R-20 F-10)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-stale-"));
  roots.push(root);
  const repo = join(root, "repo"), config = join(root, "claude");
  mkdirSync(join(config, "plugins"), { recursive: true });
  writeFileSync(join(config, "plugins", "installed_plugins.json"), JSON.stringify({ plugins: { "vh-adlc@market": [{ scope: "user", version: "0.1.0", installPath: join(config, "plugins", "cache", "vh-adlc") }] } }));
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  const run = (script: string) => {
    const child = Bun.spawnSync([process.execPath, script, "context", "--repo", "."], { cwd: repo, env: { ...env, CLAUDE_CONFIG_DIR: config }, stdout: "pipe", stderr: "pipe" });
    expect(child.exitCode).toBe(0);
    return (JSON.parse(child.stdout.toString()) as { plugin: { stale: boolean; installed?: string; installed_unavailable?: string } }).plugin;
  };
  // A plugin outside Claude's folder, as Codex runs it: Claude's record says nothing about it.
  const elsewhere = run(cli);
  expect(elsewhere.stale).toBe(false);
  expect(elsewhere.installed_unavailable).toBeDefined();
  // The same plugin inside Claude's folder: Claude's record applies, and 0.1.0 is not what runs.
  const installed = join(config, "plugins", "cache", "vh-adlc");
  cpSync(resolve(import.meta.dir, "../../../plugins/vh-adlc"), installed, { recursive: true });
  // A read-only source, as in a reviewer's export, must not make the copy unremovable (R-21 F-20).
  expect(Bun.spawnSync(["chmod", "-R", "u+w", installed]).exitCode).toBe(0);
  expect(run(join(installed, "scripts", "retro", "cli.ts")).stale).toBe(true);
});

test("with two Claude registrations, the stale check uses the one whose install path is the running plugin (R-22 F-14)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-two-"));
  roots.push(root);
  const repo = join(root, "repo"), config = join(root, "claude"), installed = join(config, "plugins", "cache", "market", "vh-adlc", "current");
  cpSync(resolve(import.meta.dir, "../../../plugins/vh-adlc"), installed, { recursive: true });
  expect(Bun.spawnSync(["chmod", "-R", "u+w", installed]).exitCode).toBe(0);
  const running = (JSON.parse(readFileSync(join(installed, "plugin.json"), "utf8")) as { version: string }).version;
  writeFileSync(join(config, "plugins", "installed_plugins.json"), JSON.stringify({ plugins: {
    "vh-adlc@other": [{ scope: "user", version: "0.1.0", installPath: join(config, "plugins", "cache", "other", "vh-adlc", "0.1.0") }],
    "vh-adlc@market": [{ scope: "user", version: running, installPath: installed }],
  } }));
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  const child = Bun.spawnSync([process.execPath, join(installed, "scripts", "retro", "cli.ts"), "context", "--repo", "."], { cwd: repo, env: { ...env, CLAUDE_CONFIG_DIR: config }, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect((JSON.parse(child.stdout.toString()) as { plugin: { stale: boolean; installed?: string } }).plugin).toMatchObject({ stale: false, installed: running });
});

test("an update of the same plugin from the same marketplace, at another version path, makes the running copy stale (R-23 F-10)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-update-"));
  roots.push(root);
  const repo = join(root, "repo"), config = join(root, "claude"), current = join(config, "plugins", "cache", "market", "vh-adlc", "0.39.0");
  cpSync(resolve(import.meta.dir, "../../../plugins/vh-adlc"), current, { recursive: true });
  expect(Bun.spawnSync(["chmod", "-R", "u+w", current]).exitCode).toBe(0);
  writeFileSync(join(config, "plugins", "installed_plugins.json"), JSON.stringify({ plugins: {
    "vh-adlc@market": [{ scope: "user", version: "9.9.9", installPath: join(config, "plugins", "cache", "market", "vh-adlc", "9.9.9") }],
  } }));
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  const child = Bun.spawnSync([process.execPath, join(current, "scripts", "retro", "cli.ts"), "context", "--repo", "."], { cwd: repo, env: { ...env, CLAUDE_CONFIG_DIR: config }, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect((JSON.parse(child.stdout.toString()) as { plugin: { stale: boolean; installed?: string } }).plugin).toMatchObject({ stale: true, installed: "9.9.9" });
});

test("the stale check takes the registration that applies to this repository, not the first sibling listed (R-24 F-15)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-scope-"));
  roots.push(root);
  const repo = join(root, "repo"), config = join(root, "claude"), current = join(config, "plugins", "cache", "market", "vh-adlc", "0.39.0");
  cpSync(resolve(import.meta.dir, "../../../plugins/vh-adlc"), current, { recursive: true });
  expect(Bun.spawnSync(["chmod", "-R", "u+w", current]).exitCode).toBe(0);
  const cache = join(config, "plugins", "cache", "market", "vh-adlc");
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  const installed = (entries: object[]) => {
    writeFileSync(join(config, "plugins", "installed_plugins.json"), JSON.stringify({ plugins: { "vh-adlc@market": entries } }));
    const child = Bun.spawnSync([process.execPath, join(current, "scripts", "retro", "cli.ts"), "context", "--repo", "."], { cwd: repo, env: { ...env, CLAUDE_CONFIG_DIR: config }, stdout: "pipe", stderr: "pipe" });
    expect(child.exitCode).toBe(0);
    return (JSON.parse(child.stdout.toString()) as { plugin: { installed?: string } }).plugin.installed;
  };
  // Another repository's project install does not decide; the user install does.
  expect(installed([
    { scope: "project", projectPath: join(root, "another-repo"), version: "0.41.0", installPath: join(cache, "0.41.0") },
    { scope: "user", version: "0.40.0", installPath: join(cache, "0.40.0") },
  ])).toBe("0.40.0");
  // Of several project installs holding this repository, the most specific decides, in either order (R-28 F-11).
  const enclosing = { scope: "project", projectPath: root, version: "0.40.0", installPath: join(cache, "0.40.0") };
  const exactProject = { scope: "project", projectPath: repo, version: "0.42.0", installPath: join(cache, "0.42.0") };
  expect(installed([enclosing, exactProject])).toBe("0.42.0");
  expect(installed([exactProject, enclosing])).toBe("0.42.0");
  // A project install for this repository decides even when a user install matches the running copy's
  // own path exactly (R-27 F-07).
  expect(installed([
    { scope: "user", version: "0.39.0", installPath: current },
    { scope: "project", projectPath: repo, version: "0.40.0", installPath: join(cache, "0.40.0") },
  ])).toBe("0.40.0");
  // A project install for this repository decides over a user install listed before it.
  expect(installed([
    { scope: "user", version: "0.40.0", installPath: join(cache, "0.40.0") },
    { scope: "project", projectPath: repo, version: "0.42.0", installPath: join(cache, "0.42.0") },
  ])).toBe("0.42.0");
});

test("a plugin outside Claude's config folder is not judged by Claude's record, even with a sibling registration (R-29 F-10)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-ctx-outside-"));
  roots.push(root);
  const repo = join(root, "repo"), config = join(root, "claude"), outside = join(root, "export", "vh-adlc");
  cpSync(resolve(import.meta.dir, "../../../plugins/vh-adlc"), outside, { recursive: true });
  expect(Bun.spawnSync(["chmod", "-R", "u+w", outside]).exitCode).toBe(0);
  mkdirSync(join(config, "plugins"), { recursive: true });
  writeFileSync(join(config, "plugins", "installed_plugins.json"), JSON.stringify({ plugins: { "vh-adlc@market": [{ scope: "user", version: "9.9.9", installPath: join(root, "export", "9.9.9") }] } }));
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  const child = Bun.spawnSync([process.execPath, join(outside, "scripts", "retro", "cli.ts"), "context", "--repo", "."], { cwd: repo, env: { ...env, CLAUDE_CONFIG_DIR: config }, stdout: "pipe", stderr: "pipe" });
  expect((JSON.parse(child.stdout.toString()) as { plugin: { stale: boolean } }).plugin.stale).toBe(false);
});
