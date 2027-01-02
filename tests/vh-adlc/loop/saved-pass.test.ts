// Saved passes: what the hash of a rung's inputs covers, and when a rung is answered from an earlier pass.
import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { SavedPasses, type Platform } from "../../../plugins/vh-adlc/scripts/loop/saved-pass";
import { mayAdvance, runRungs, type Rung, type RungResult } from "../../../plugins/vh-adlc/scripts/loop/rungs";

const CLI = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");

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

/** A command that counts its starts in a file outside the repository, then does `rest`. */
const counting = ({ tools }: Repository, rest = "true", name = "starts") => `echo x >> ${join(tools, name)}; ${rest}`;
const starts = ({ tools }: Repository, name = "starts") => existsSync(join(tools, name)) ? readFileSync(join(tools, name), "utf8").length / 2 : 0;
const passesDir = ({ root }: Repository) => join(root, ".git/vh-adlc/passes");
const saved = (repo: Repository) => existsSync(passesDir(repo)) ? readdirSync(passesDir(repo)) : [];

/** Runs one rung as a call of its own, so nothing but a saved pass can carry over. */
async function call(repo: Repository, rung: Rung, options: { platform?: Partial<Platform>; committedOnly?: boolean; again?: boolean } = {}): Promise<RungResult> {
  const passes = new SavedPasses(repo.root, { again: options.again, platform: { ...PLATFORM, ...options.platform }, commandTimeoutMs: 200 });
  return (await runRungs(repo.root, [rung], { passes, committedOnly: options.committedOnly }))[0]!;
}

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

describe("reusing a saved pass", () => {
  for (const [part, change] of PARTS) test(`the rung runs again when this changed: ${part}`, async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo) });
    await call(repo, rung);
    expect((await call(repo, rung)).reused).toBeDefined();
    expect(starts(repo)).toBe(1);
    const changed = change(repo) ?? {};
    const result = await call(repo, { ...rung, ...changed.rung, command: `${rung.command}${changed.rung?.command ? " " : ""}` }, { platform: changed.platform });
    expect(result).toMatchObject({ state: "passed" });
    expect(result.reused).toBeUndefined();
    expect(starts(repo)).toBe(2);
  });

  test("the rung runs again when a tool prints another version on standard error", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo) });
    rung.inputs!.commands = [`cat ${join(repo.tools, "version")} >&2`];
    await call(repo, rung);
    write(repo.tools, { version: "2\n" });
    expect((await call(repo, rung)).reused).toBeUndefined();
    expect(starts(repo)).toBe(2);
  });

  for (const [what, change, reason] of UNKNOWN) test(`two calls give two starts and no saved pass with ${what}`, async () => {
    const repo = repository(), rung = { ...rungFor(repo, { command: counting(repo) }), ...change(repo) };
    for (const count of [1, 2]) {
      expect(await call(repo, rung)).toMatchObject({ state: "passed", not_saved: expect.stringContaining(reason) });
      expect(starts(repo)).toBe(count);
    }
    expect(saved(repo)).toEqual([]);
  });

  test("a rung without inputs runs at every call and writes nothing", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo) });
    delete rung.inputs;
    for (const count of [1, 2]) {
      expect(await call(repo, rung)).toEqual({ name: "unit", state: "passed", reason: "exit 0", commit: git(repo.root, "rev-parse", "HEAD"), exit_code: 0, output: "" });
      expect(starts(repo)).toBe(count);
    }
    expect(existsSync(join(repo.root, ".git/vh-adlc"))).toBe(false);
  });

  test("a saved pass holds what the Design lists and no output", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo, "echo secret") });
    write(repo.root, { "src/app.txt": "APP\n" });
    await call(repo, rung);
    const [name] = saved(repo), pass = JSON.parse(readFileSync(join(passesDir(repo), name!), "utf8"));
    expect(Object.keys(pass).sort()).toEqual(["commit", "duration_ms", "hash", "passed_at", "rung", "uncommitted", "version"]);
    expect(pass).toMatchObject({ hash: name!.replace(".json", ""), rung: "unit", commit: git(repo.root, "rev-parse", "HEAD"), uncommitted: true });
    expect(git(repo.root, "status", "--porcelain")).toBe("M src/app.txt");
  });

  test("a saved pass cut in half leads to a run", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo) });
    await call(repo, rung);
    const file = join(passesDir(repo), saved(repo)[0]!), text = readFileSync(file, "utf8");
    writeFileSync(file, text.slice(0, text.length / 2));
    expect((await call(repo, rung)).reused).toBeUndefined();
    expect(starts(repo)).toBe(2);
    expect((await call(repo, rung)).reused).toBeDefined();
  });

  test("the result stands when the pass cannot be written, and the report says so", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo) });
    // A file in the place of the directory refuses a write for every user, root included.
    writeFileSync(join(repo.root, ".git/vh-adlc"), "");
    const result = await call(repo, rung);
    expect(result).toMatchObject({ state: "passed", not_saved: expect.stringContaining("the pass could not be written") });
    expect(mayAdvance([result], { head: result.commit, declared: true }).advance).toBe(true);
  });
});

describe("only a complete pass is saved", () => {
  const endings: [string, Partial<Rung> & { command: string }, RungResult["state"]][] = [
    ["a failure", { command: "exit 1" }, "failed"],
    ["a timeout", { command: "sleep 30", timeout_minutes: 0.005 }, "not run"],
    ["a killed run", { command: "kill -9 $$" }, "failed"],
    ["a command that could not run", { command: "no-such-tool-anywhere" }, "not run"],
    ["a command that may not run", { command: "exit 126" }, "not run"],
    ["skipped mandatory subchecks", { command: "echo 'skipped: db'", skipped_pattern: "^skipped: (.+)$" }, "not run"],
  ];
  for (const [what, change, state] of endings) test(`${what} leaves no saved pass`, async () => {
    const repo = repository(), rung = rungFor(repo, { ...change, command: counting(repo, change.command) });
    expect((await call(repo, rung)).state).toBe(state);
    expect(saved(repo)).toEqual([]);
    await call(repo, rung);
    expect(starts(repo)).toBe(2);
  });

  test("a rung the owner allowed for one run leaves no saved pass", async () => {
    const repo = repository(), result = await call(repo, rungFor(repo, { command: counting(repo, "exit 127") }));
    expect(mayAdvance([result], { head: result.commit, declared: true, allowances: ["unit"] }).advance).toBe(true);
    expect(saved(repo)).toEqual([]);
  });

  test("an input that changed during the run leaves no saved pass for the old or the new content", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo, `[ -e ${join(repo.tools, "once")} ] || { touch ${join(repo.tools, "once")}; echo new > src/app.txt; }`) });
    expect(await call(repo, rung)).toMatchObject({ state: "passed", not_saved: "its inputs changed while the check ran" });
    expect(saved(repo)).toEqual([]);
    await call(repo, rung);
    expect(starts(repo)).toBe(2);
    write(repo.root, { "src/app.txt": "app\n" });
    await call(repo, rung);
    expect(starts(repo)).toBe(3);
  });

  for (const committedOnly of [false, true]) {
    const stage = committedOnly ? "completion" : "task";
    for (const [what, act, undo] of [
      ["a file left under except", "echo left > docs/left.md", (root: string) => rmSync(join(root, "docs/left.md"))],
      ["a changed file under except", "echo b > docs/a.md", (root: string) => write(root, { "docs/a.md": "a\n" })],
      ["a moved HEAD", "git -c user.name=t -c user.email=t@example.invalid commit -q --allow-empty -m moved", (root: string) => git(root, "reset", "-q", "--hard", "HEAD^")],
    ] as const) test(`${what} leaves no saved pass at the ${stage} stage, and a later clean pass is saved`, async () => {
      const repo = repository(), mark = join(repo.tools, "act");
      writeFileSync(mark, "");
      const rung = rungFor(repo, { command: counting(repo, `[ ! -e ${mark} ] || { ${act}; }`) });
      expect((await call(repo, rung, { committedOnly })).state).toBe(committedOnly ? "not run" : "passed");
      expect(saved(repo)).toEqual([]);
      undo(repo.root); rmSync(mark);
      expect((await call(repo, rung, { committedOnly })).reused).toBeUndefined();
      expect(starts(repo)).toBe(2);
      expect((await call(repo, rung, { committedOnly })).reused).toBeDefined();
      expect(starts(repo)).toBe(2);
    });
  }

  test("a failure removes a pass another session saved for the same inputs meanwhile", async () => {
    const repo = repository(), other = join(repo.tools, "other.json"), rung = rungFor(repo);
    const hash = await new SavedPasses(repo.root, { platform: PLATFORM }).inputs({ ...rung, command: counting(repo, `cp ${other} .git/vh-adlc/passes/$(cat ${join(repo.tools, "hash")}).json; exit 1`) }) as { hash: string };
    mkdirSync(passesDir(repo), { recursive: true });
    write(repo.tools, { hash: hash.hash, "other.json": "{}" });
    expect((await call(repo, { ...rung, command: counting(repo, `cp ${other} .git/vh-adlc/passes/$(cat ${join(repo.tools, "hash")}).json; exit 1`) })).state).toBe("failed");
    expect(saved(repo)).toEqual([]);
  });
});

describe("the reading of the inputs", () => {
  test("four rungs on the same inputs run a declared command once when reused and five times when they run", async () => {
    const repo = repository(), version = `echo x >> ${join(repo.tools, "asked")}; cat ${join(repo.tools, "version")}`;
    const rungs = [1, 2, 3, 4].map(n => ({ ...rungFor(repo, { name: `unit-${n}`, command: counting(repo, `: ${n}`) }), inputs: { paths: ["**"], except: ["docs/**"], commands: [version] } }));
    await runRungs(repo.root, rungs, { passes: new SavedPasses(repo.root) });
    expect([starts(repo), starts(repo, "asked")]).toEqual([4, 5]);
    const results = await runRungs(repo.root, rungs, { passes: new SavedPasses(repo.root) });
    expect(results.every(result => result.reused)).toBe(true);
    expect([starts(repo), starts(repo, "asked")]).toEqual([4, 6]);
  });

  test("a changed file is read again in the same call, also when its size and time stay", async () => {
    const repo = repository(), passes = new SavedPasses(repo.root), rung = rungFor(repo), file = join(repo.root, "src/app.txt"), old = new Date(1_000_000);
    utimesSync(file, old, old);
    const before = await passes.inputs(rung);
    writeFileSync(file, "xyz\n"); utimesSync(file, old, old);
    passes.forget();
    expect(await passes.inputs(rung)).not.toEqual(before);
  });
});

describe("running again on purpose", () => {
  test("a call that asks for it starts a rung with a saved pass, and a pass replaces the old one", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo) });
    await call(repo, rung);
    expect((await call(repo, rung, { again: true })).reused).toBeUndefined();
    expect(starts(repo)).toBe(2);
    expect((await call(repo, rung)).reused).toBeDefined();
  });

  test("a failure then removes the saved pass, and it is gone already while the check runs", async () => {
    const repo = repository(), fail = join(repo.tools, "fail"), rung = rungFor(repo, { command: counting(repo, `[ ! -e ${fail} ] || { ls .git/vh-adlc/passes > ${join(repo.tools, "listed")}; exit 1; }`) });
    await call(repo, rung);
    writeFileSync(fail, "");
    expect((await call(repo, rung, { again: true })).state).toBe("failed");
    expect(readFileSync(join(repo.tools, "listed"), "utf8")).toBe("");
    rmSync(fail);
    expect((await call(repo, rung)).reused).toBeUndefined();
    expect(starts(repo)).toBe(3);
  });

  test("a pass of 31 days ago is not reused, one of 29 days ago is, and saving deletes the old one", async () => {
    const repo = repository(), rung = rungFor(repo, { command: counting(repo) });
    await call(repo, rung);
    const name = saved(repo)[0]!, file = join(passesDir(repo), name), pass = JSON.parse(readFileSync(file, "utf8"));
    const age = (days: number) => { const at = new Date(Date.now() - days * 24 * 60 * 60_000); writeFileSync(file, JSON.stringify({ ...pass, passed_at: at.toISOString() })); utimesSync(file, at, at); };
    age(29); expect((await call(repo, rung)).reused).toBeDefined();
    age(31);
    await call(repo, { ...rung, command: `${rung.command} ` });
    expect(saved(repo)).toHaveLength(1); expect(saved(repo)).not.toContain(name);
    age(31); expect((await call(repo, rung)).reused).toBeUndefined();
    expect(starts(repo)).toBe(3);
  });
});

describe("the rungs command", () => {
  const loop = (repo: Repository) => `schema_version: 1
verification_rungs:
  - name: unit
    when: always
    command: ${JSON.stringify(counting(repo))}
    inputs: { paths: ["**"], except: ["docs/**"], commands: ["cat ${join(repo.tools, "version")}"] }
`;
  function rungs(repo: string, ...args: string[]) {
    const run = Bun.spawnSync([process.execPath, CLI, "rungs", "--repo", repo, "--run", "true", ...args],
      { stdout: "pipe", stderr: "pipe", env: { ...process.env, XDG_CONFIG_HOME: join(tmpdir(), "vh-saved-pass-no-override") } });
    return { code: run.exitCode, json: JSON.parse(run.stdout.toString()), stderr: run.stderr.toString() };
  }

  test("a pass with uncommitted work answers the completion stage, another worktree and the merge commit", () => {
    const repo = repository(), { root, dir } = repo;
    write(root, { ".vh-adlc/loop.yaml": loop(repo) }); commitAll(root, "settings");
    git(root, "switch", "-q", "-c", "feat/x");
    write(root, { "src/app.txt": "APP\n" });
    const ranAt = git(root, "rev-parse", "HEAD");
    expect(rungs(root, "--stage", "task", "--base", "main")).toMatchObject({ code: 0, json: { results: [{ name: "unit", state: "passed", reason: "exit 0" }] } });

    const reusedAt = (head: string) => ({ code: 0, json: { advance: true, results: [{ name: "unit", state: "passed", commit: head,
      reused: { commit: ranAt, uncommitted: true, passed_at: expect.any(String) }, reason: expect.stringContaining(`at ${ranAt.slice(0, 7)} with uncommitted changes on 20`) }] } });
    write(root, { "docs/a.md": "b\n" });
    expect(rungs(root, "--stage", "completion", "--base", "main")).toMatchObject({ code: 3 });
    expect(rungs(root, "--base", "main").json.results[0]).toMatchObject({ off_commit: true });
    const head = commitAll(root, "work");
    expect(rungs(root, "--stage", "completion", "--base", "main")).toMatchObject(reusedAt(head));

    const second = join(dir, "second");
    git(root, "worktree", "add", "-q", "-b", "feat/y", second, head);
    write(second, { "docs/c.md": "c\n" });
    const other = commitAll(second, "a document");
    expect(rungs(second, "--stage", "completion", "--base", "main")).toMatchObject(reusedAt(other));

    git(root, "switch", "-q", "main"); git(root, "merge", "-q", "--no-ff", "-m", "merge", "feat/x");
    const merge = git(root, "rev-parse", "HEAD");
    expect(rungs(root, "--merge", merge)).toMatchObject(reusedAt(merge));
    expect(starts(repo)).toBe(1);
  });

  test("the report gives the time spent on reading, names a rung that ran faster, and --again runs it", () => {
    const repo = repository(), { root } = repo;
    write(root, { ".vh-adlc/loop.yaml": `${loop(repo)}  - name: plain\n    when: always\n    command: "true"\n` }); commitAll(root, "settings");
    const first = rungs(root, "--base", "main").json;
    expect(first.inputs).toEqual({ reading_ms: expect.any(Number), faster_than_reading: ["unit"], advice: expect.stringContaining("remove `inputs`") });
    expect(first.inputs.reading_ms).toBeGreaterThan(0);
    const second = rungs(root, "--base", "main").json;
    expect(second.results[0].reused).toBeDefined(); expect(second.inputs).toEqual({ reading_ms: expect.any(Number), faster_than_reading: [] });
    expect(rungs(root, "--base", "main", "--again", "true").json.results[0].reused).toBeUndefined();
    expect(starts(repo)).toBe(2);
    write(root, { ".vh-adlc/loop.yaml": "schema_version: 1\nverification_rungs:\n  - name: plain\n    when: always\n    command: \"true\"\n" }); commitAll(root, "no inputs");
    expect(rungs(root, "--base", "main").json).not.toHaveProperty("inputs");
  });

  test("a check held in one worktree does not hold up a call in another", async () => {
    const repo = repository(), { root, dir } = repo, go = join(repo.tools, "go"), second = join(dir, "second");
    write(root, { ".vh-adlc/loop.yaml": loop(repo).replace(JSON.stringify(counting(repo)), JSON.stringify(counting(repo, `if [ -e held ]; then while [ ! -e ${go} ]; do sleep 0.05; done; fi`))), ".gitignore": "ignored/\nheld\n" });
    commitAll(root, "settings"); writeFileSync(join(root, "held"), "");
    git(root, "worktree", "add", "-q", "-b", "feat/y", second);
    const held = Bun.spawn([process.execPath, CLI, "rungs", "--repo", root, "--run", "true", "--base", "main"], { stdout: "pipe", stderr: "pipe", env: { ...process.env, XDG_CONFIG_HOME: join(tmpdir(), "vh-saved-pass-no-override") } });
    try {
      while (starts(repo) < 1) await Bun.sleep(20);
      expect(rungs(second, "--base", "main")).toMatchObject({ code: 0, json: { results: [{ state: "passed" }] } });
      expect(held.exitCode).toBeNull();
    } finally { writeFileSync(go, ""); }
    expect(await held.exited).toBe(0);
  });
});
