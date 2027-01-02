// Saved passes: what the hash of a rung's inputs covers, and when a rung is answered from an earlier pass.
import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { SavedPasses, type Platform } from "../../../plugins/vh-adlc/scripts/loop/saved-pass";
import type { Rung } from "../../../plugins/vh-adlc/scripts/loop/rungs";

const made: string[] = [];
afterAll(() => { for (const dir of made) { Bun.spawnSync(["chmod", "-R", "u+rwx", dir]); rmSync(dir, { recursive: true, force: true }); } });

function git(root: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" } });
  if (run.exitCode !== 0) throw Error(`git ${args.join(" ")}: ${run.stderr.toString()}`);
  return run.stdout.toString().trim();
}
function write(root: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); }
}
function commitAll(root: string, message: string) { git(root, "add", "-A"); git(root, "commit", "-q", "-m", message); return git(root, "rev-parse", "HEAD"); }

/** A repository with source files, a document that no check reads, an ignored file and a folder beside it for the tools. */
function repository() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-saved-pass-"))), root = join(dir, "repo"), tools = join(dir, "tools");
  made.push(dir);
  mkdirSync(root); mkdirSync(tools);
  git(root, "init", "-q", "-b", "main"); git(root, "config", "maintenance.auto", "false");
  write(root, { "src/app.txt": "app\n", "src/lib.txt": "lib\n", "docs/a.md": "a\n", ".gitignore": "ignored/\n", "ignored/out.txt": "out\n" });
  symlinkSync("app.txt", join(root, "src/link"));
  write(tools, { version: "1\n" });
  commitAll(root, "base");
  return { dir, root, tools };
}
type Repository = ReturnType<typeof repository>;

function rungFor({ tools }: Repository, change: Partial<Rung> = {}): Rung {
  return { name: "unit", when: "always", stages: ["task", "completion"], command: "true",
    inputs: { paths: ["**"], except: ["docs/**"], commands: [`cat ${join(tools, "version")}`] }, ...change };
}
const PLATFORM: Platform = { system: "linux", release: "6.1", processor: "x64" };

/** One case for each part of the hash: it changes only that part. */
const PARTS: [string, (repo: Repository) => { rung?: Partial<Rung>; platform?: Partial<Platform> } | void][] = [
  ["the bytes of a file, not committed", ({ root }) => write(root, { "src/app.txt": "APP\n" })],
  ["the bytes of a file, committed", ({ root }) => { write(root, { "src/app.txt": "APP\n" }); commitAll(root, "change"); }],
  ["the bytes of a file marked assume-unchanged", ({ root }) => { git(root, "update-index", "--assume-unchanged", "src/app.txt"); write(root, { "src/app.txt": "APP\n" }); }],
  ["the executable bit", ({ root }) => chmodSync(join(root, "src/app.txt"), 0o755)],
  ["the target of a link", ({ root }) => { rmSync(join(root, "src/link")); symlinkSync("lib.txt", join(root, "src/link")); }],
  ["a link in the place of a file", ({ root }) => { rmSync(join(root, "src/lib.txt")); symlinkSync("app.txt", join(root, "src/lib.txt")); }],
  ["a new file", ({ root }) => write(root, { "src/new.txt": "" })],
  ["a missing file", ({ root }) => rmSync(join(root, "src/lib.txt"))],
  ["the name of a file", ({ root }) => git(root, "mv", "src/lib.txt", "src/lib2.txt")],
  ["what a declared command prints", ({ tools }) => write(tools, { version: "2\n" })],
  ["the command", () => ({ rung: { command: "true " } })],
  ["the skipped pattern", () => ({ rung: { skipped_pattern: "^skip (.+)$" } })],
  ["the system", () => ({ platform: { system: "darwin" } })],
  ["the release of the system", () => ({ platform: { release: "6.2" } })],
  ["the processor type", () => ({ platform: { processor: "arm64" } })],
];

/** One case for each input that cannot be known, with the text its reason holds. */
const UNKNOWN: [string, (repo: Repository) => Partial<Rung> | void, string][] = [
  ["a submodule with ignore = all", ({ dir, root }) => {
    const other = join(dir, "other"); mkdirSync(other); git(other, "init", "-q", "-b", "main"); write(other, { "a.txt": "a\n" }); commitAll(other, "other");
    git(root, "-c", "protocol.file.allow=always", "submodule", "--quiet", "add", other, "lib/other");
    git(root, "config", "-f", ".gitmodules", "submodule.lib/other.ignore", "all"); commitAll(root, "submodule");
  }, "lib/other is a submodule"],
  ["a nested repository", ({ root }) => { write(root, { "nested/a.txt": "a\n" }); git(join(root, "nested"), "init", "-q"); }, "nested is a submodule or another Git repository"],
  ["a link to an ignored file", ({ root }) => symlinkSync("../ignored/out.txt", join(root, "src/out")), "src/out is a link"],
  ["a link to a folder with an ignored file", ({ root }) => symlinkSync("../ignored", join(root, "src/out")), "src/out is a link"],
  ["a link to a file under except", ({ root }) => symlinkSync("../docs/a.md", join(root, "src/out")), "src/out is a link"],
  ["a link out of the worktree", ({ root, tools }) => symlinkSync(join(tools, "version"), join(root, "src/out")), "src/out is a link"],
  ["a link that reaches an input over an ignored link", ({ root }) => { symlinkSync("../src/app.txt", join(root, "ignored/hop")); symlinkSync("../ignored/hop", join(root, "src/out")); }, "src/out is a link"],
  ["a link to nothing", ({ root }) => symlinkSync("gone", join(root, "src/out")), "src/out is a link"],
  ["a pattern without a match", repo => ({ inputs: { ...rungFor(repo).inputs!, paths: ["src/**", "scr/**"] } }), "no file matches scr/**"],
  ["a file that cannot be read", ({ root }) => chmodSync(join(root, "src/app.txt"), 0), "src/app.txt cannot be read"],
  ["a declared command that fails", repo => ({ inputs: { ...rungFor(repo).inputs!, commands: ["echo 1; exit 4"] } }), "failed with exit 4"],
  ["a declared command over its limit", repo => ({ inputs: { ...rungFor(repo).inputs!, commands: ["sleep 30"] } }), "took more than 0.2 seconds"],
];
// macOS refuses a file name that is not valid UTF-8.
if (process.platform === "linux") UNKNOWN.push(["a name that is not valid UTF-8", ({ root }) => {
  Bun.spawnSync(["bash", "-c", "printf x > $'src/\\xff.txt'"], { cwd: root });
}, "is not valid UTF-8"]);

describe("the hash of a rung's inputs", () => {
  const hash = (repo: Repository, rung: Partial<Rung> = {}, platform: Partial<Platform> = {}) =>
    new SavedPasses(repo.root, { platform: { ...PLATFORM, ...platform }, commandTimeoutMs: 200 }).inputs(rungFor(repo, rung));

  for (const [part, change] of PARTS) test(`changes with ${part}`, async () => {
    const repo = repository(), before = await hash(repo);
    expect(before).toHaveProperty("hash");
    expect(await hash(repo)).toEqual(before);
    const { rung, platform } = change(repo) ?? {};
    const after = await hash(repo, rung, platform);
    expect(after).toHaveProperty("hash");
    expect(after).not.toEqual(before);
  });

  test("changes with the inputs block, and with the output a command prints it on", async () => {
    const repo = repository(), file = join(repo.tools, "version");
    const printed = (commands: string[], except = ["docs/**"]) => hash(repo, { inputs: { paths: ["**"], except, commands } });
    const all = await Promise.all([printed([`cat ${file}`]), printed([`cat ${file} `]), printed([`cat ${file}`], ["docs/**", "none"])]);
    expect(new Set(all.map(item => JSON.stringify(item))).size).toBe(3);
    // The same command text, whose line moves from standard output to standard error.
    write(repo.tools, { tool: "echo 1" });
    const before = await printed([`bash ${join(repo.tools, "tool")}`]);
    write(repo.tools, { tool: "echo 1 >&2" });
    expect(await printed([`bash ${join(repo.tools, "tool")}`])).not.toEqual(before);
  });

  test("is the same before and after a commit, and for files under except or ignored by Git", async () => {
    const repo = repository();
    write(repo.root, { "src/app.txt": "APP\n", "src/new.txt": "new\n" }); rmSync(join(repo.root, "src/lib.txt"));
    const before = await hash(repo);
    commitAll(repo.root, "change");
    expect(await hash(repo)).toEqual(before);
    write(repo.root, { "docs/a.md": "b\n", "docs/new.md": "n\n", "ignored/more.txt": "m\n" });
    utimesSync(join(repo.root, "src/app.txt"), new Date(0), new Date(0));
    expect(await hash(repo)).toEqual(before);
  });

  test("covers a file that selects the rung, even under except or outside paths", async () => {
    const repo = repository(), rung: Partial<Rung> = { when: { paths: ["docs/**"] }, inputs: { ...rungFor(repo).inputs!, paths: ["src/**"] } };
    const before = await hash(repo, rung);
    write(repo.root, { "docs/a.md": "b\n" });
    expect(await hash(repo, rung)).not.toEqual(before);
  });

  for (const [what, change, reason] of UNKNOWN) test(`is unknown with ${what}`, async () => {
    const repo = repository();
    expect(await hash(repo, change(repo) ?? {})).toEqual({ unknown: expect.stringContaining(reason) });
  });

  test("is known when a submodule, nested repository or link is under except or outside paths", async () => {
    const repo = repository();
    write(repo.root, { "nested/a.txt": "a\n" }); git(join(repo.root, "nested"), "init", "-q");
    symlinkSync("../ignored", join(repo.root, "src/out"));
    const inputs = rungFor(repo).inputs!;
    expect(await hash(repo, { inputs: { ...inputs, except: ["docs/**", "nested/**", "src/out"] } })).toHaveProperty("hash");
    expect(await hash(repo, { inputs: { ...inputs, paths: ["src/*.txt"] } })).toHaveProperty("hash");
  });

  test("is known with a link to a folder whose files are all inputs", async () => {
    const repo = repository();
    symlinkSync("src", join(repo.root, "alias"));
    expect(await hash(repo)).toHaveProperty("hash");
  });
});
