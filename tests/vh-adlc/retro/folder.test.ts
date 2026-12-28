import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gitEnvironment } from "../../../plugins/vh-adlc/scripts/git-read";

const cli = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/retro/cli.ts");
const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function scratch(): string {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-folder-"));
  roots.push(root);
  return root;
}

const baseEnv = {
  ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Fixture", GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "Fixture", GIT_COMMITTER_EMAIL: "fixture@example.invalid",
};

function git(cwd: string, ...args: string[]): void {
  const result = Bun.spawnSync(["git", "-C", cwd, ...args], { env: baseEnv, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw Error(`fixture git ${args.join(" ")}: ${result.stderr.toString()}`);
}

function repository(path: string): string {
  mkdirSync(path, { recursive: true });
  git(path, "init", "-q", "-b", "main");
  git(path, "config", "maintenance.auto", "false");
  git(path, "commit", "-q", "--allow-empty", "-m", "start");
  return path;
}

function folder(repo: string, env: Record<string, string | undefined>): string {
  const child = Bun.spawnSync([process.execPath, cli, "folder", "--repo", repo], { env, stdout: "pipe", stderr: "pipe" });
  if (child.exitCode !== 0) throw Error(`folder failed (${child.exitCode}): ${child.stderr.toString()}${child.stdout.toString()}`);
  return (JSON.parse(child.stdout.toString()) as { folder: string }).folder;
}

test("every worktree of one repository resolves to the same report folder under XDG_STATE_HOME", () => {
  const root = scratch(), state = join(root, "state");
  const main = repository(join(root, "project"));
  git(main, "worktree", "add", "-q", "-b", "side", join(root, "side-worktree"));
  const env = { ...baseEnv, XDG_STATE_HOME: state };
  const fromMain = folder(main, env), fromWorktree = folder(join(root, "side-worktree"), env);
  expect(fromWorktree).toBe(fromMain);
  expect(fromMain).toMatch(new RegExp(`^${state.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/vh-adlc/retro/project-[0-9a-f]{12}/?$`));
});

test("worktrees of a bare clone share one folder named after the bare repository", () => {
  const root = scratch(), env = { ...baseEnv, XDG_STATE_HOME: join(root, "state") };
  const source = repository(join(root, "source"));
  git(root, "clone", "-q", "--bare", "--no-local", source, join(root, "tools.git"));
  git(join(root, "tools.git"), "worktree", "add", "-q", join(root, "first"), "main");
  git(join(root, "tools.git"), "worktree", "add", "-q", "-b", "other", join(root, "second"));
  const first = folder(join(root, "first"), env), second = folder(join(root, "second"), env);
  expect(second).toBe(first);
  expect(first).toMatch(/\/vh-adlc\/retro\/tools-[0-9a-f]{12}\/?$/);
});

test("two repositories whose main folders share a name get different folders", () => {
  const root = scratch(), env = { ...baseEnv, XDG_STATE_HOME: join(root, "state") };
  const one = folder(repository(join(root, "owner-a", "homebrew-tap")), env);
  const two = folder(repository(join(root, "owner-b", "homebrew-tap")), env);
  expect(one).not.toBe(two);
  expect(one).toMatch(/\/homebrew-tap-[0-9a-f]{12}\/?$/);
  expect(two).toMatch(/\/homebrew-tap-[0-9a-f]{12}\/?$/);
});

test("without XDG_STATE_HOME the folder sits under the platform's per-user state root", () => {
  const root = scratch(), home = join(root, "home");
  mkdirSync(home);
  const env: Record<string, string | undefined> = { ...baseEnv, HOME: home };
  delete env.XDG_STATE_HOME;
  const expected = process.platform === "darwin" ? join(home, "Library", "Application Support") : join(home, ".local", "state");
  expect(folder(repository(join(root, "plain")), env).startsWith(join(expected, "vh-adlc", "retro", "plain-"))).toBe(true);
});

test("a directory outside any repository is refused", () => {
  const root = scratch();
  const child = Bun.spawnSync([process.execPath, cli, "folder", "--repo", root], { env: { ...baseEnv, XDG_STATE_HOME: join(root, "state") }, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).not.toBe(0);
  expect(JSON.parse(child.stdout.toString())).toMatchObject({ status: "error" });
});

test("a state root inside a sibling worktree is refused from every worktree (R-9 F-06)", () => {
  const root = scratch(), main = repository(join(root, "project")), sibling = join(root, "sibling");
  git(main, "worktree", "add", "-q", "-b", "side", sibling);
  const env = { ...baseEnv, XDG_STATE_HOME: join(sibling, "state") };
  for (const from of [main, sibling]) {
    const child = Bun.spawnSync([process.execPath, cli, "folder", "--repo", from], { env, stdout: "pipe", stderr: "pipe" });
    expect({ from, refused: child.exitCode !== 0 }).toEqual({ from, refused: true });
  }
});

test("a sibling worktree whose path contains a newline is still protected (R-10 F-17)", () => {
  const root = scratch(), main = repository(join(root, "project")), sibling = join(root, "odd\nname");
  git(main, "worktree", "add", "-q", "-b", "odd", sibling);
  const child = Bun.spawnSync([process.execPath, cli, "folder", "--repo", main], { env: { ...baseEnv, XDG_STATE_HOME: join(sibling, "state") }, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).not.toBe(0);
  expect(JSON.parse(child.stdout.toString())).toMatchObject({ status: "error" });
});

test("a repository name holding shell syntax or spaces reaches the folder only as safe characters (R-12 F-01)", () => {
  const root = scratch(), env = { ...baseEnv, XDG_STATE_HOME: join(root, "state") };
  const source = repository(join(root, "source"));
  const hostile = "x$(touch PWNED) `id` y.git";
  git(root, "clone", "-q", "--bare", "--no-local", source, join(root, hostile));
  const result = folder(join(root, hostile), env);
  const name = result.slice(join(root, "state", "vh-adlc", "retro").length + 1);
  expect(name).toMatch(/^[A-Za-z0-9._-]+-[0-9a-f]{12}\/?$/);
  expect(name.startsWith("x--touch-PWNED---id--y-")).toBe(true);
});

test("run from a checkout whose path holds a quote and substitutions, folder --repo . resolves and nothing runs (R-13 F-01)", () => {
  const root = scratch(), marker = join(root, "PWNED");
  const repo = repository(join(root, "repo'$(touch PWNED)'`touch PWNED`x"));
  const script = `cd -- "$1" && "${process.execPath}" "${cli}" folder --repo .`;
  const child = Bun.spawnSync(["bash", "-c", script, "bash", repo], { cwd: root, env: { ...baseEnv, XDG_STATE_HOME: join(root, "state") }, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect((JSON.parse(child.stdout.toString()) as { folder: string }).folder).toMatch(/\/vh-adlc\/retro\/repo---touch-PWNED---touch-PWNED-x-[0-9a-f]{12}\/?$/);
  expect(existsSync(marker)).toBe(false);
});

test("a relative XDG_STATE_HOME is ignored, as the XDG specification requires (R-8 F-01)", () => {
  const root = scratch(), home = join(root, "home");
  mkdirSync(home);
  const repo = repository(join(root, "relative"));
  const expected = process.platform === "darwin" ? join(home, "Library", "Application Support") : join(home, ".local", "state");
  const child = Bun.spawnSync([process.execPath, cli, "folder", "--repo", repo], { cwd: repo, env: { ...baseEnv, HOME: home, XDG_STATE_HOME: ".state" }, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect((JSON.parse(child.stdout.toString()) as { folder: string }).folder.startsWith(join(expected, "vh-adlc", "retro", "relative-"))).toBe(true);
});

test("a report folder inside the checkout or its Git directory, directly or through a link, is refused (R-8 F-01)", () => {
  const root = scratch(), repo = repository(join(root, "inside"));
  symlinkSync(join(repo, "state"), join(root, "linked-state"));
  for (const state of [join(repo, "state"), join(root, "linked-state"), join(repo, ".git", "state")]) {
    const child = Bun.spawnSync([process.execPath, cli, "folder", "--repo", repo], { env: { ...baseEnv, XDG_STATE_HOME: state }, stdout: "pipe", stderr: "pipe" });
    expect({ state, refused: child.exitCode !== 0 }).toEqual({ state, refused: true });
    expect(JSON.parse(child.stdout.toString())).toMatchObject({ status: "error" });
  }
});

test("worktrees of a bare repository whose name ends in a space share one folder (R-29 F-15)", () => {
  const root = scratch(), source = repository(join(root, "source"));
  git(root, "clone", "-q", "--bare", "--no-local", source, join(root, "demo.git "));
  git(join(root, "demo.git "), "worktree", "add", "-q", "-b", "one", join(root, "one"));
  git(join(root, "demo.git "), "worktree", "add", "-q", "-b", "two", join(root, "two"));
  const env = { ...baseEnv, XDG_STATE_HOME: join(root, "state") };
  expect(folder(join(root, "one"), env)).toBe(folder(join(root, "two"), env));
});
