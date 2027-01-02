// The loop entry: route lookup and a command-route review run end to end through the CLI.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { pagesStub, pathWithYamlReader } from "./pages-stub";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { mentionedFile } from "../../../plugins/vh-adlc/scripts/loop/review-route";
import { sourceName } from "../../../plugins/vh-adlc/scripts/loop/pages";
import { loadLoopSettings } from "../../../plugins/vh-adlc/scripts/loop/settings";
import { markedProcesses, OWNER_MARKER_VARIABLE } from "../../../plugins/vh-adlc/scripts/triage/owned-process";

const CLI = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");
const made: string[] = [];
const STUB = pagesStub();
made.push(STUB.dir);
afterAll(() => { for (const dir of made) { Bun.spawnSync(["chmod", "-R", "u+w", dir]); rmSync(dir, { recursive: true, force: true }); } });

let cliPath: string;
beforeAll(() => { cliPath = pathWithYamlReader(); });

function git(root: string, ...args: string[]) {
  // Some hosts use a bare repository only when it is named.
  const run = Bun.spawnSync(["git", ...(root.endsWith(".git") ? ["--git-dir", root] : []), ...args], { cwd: root, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" } });
  if (run.exitCode !== 0) throw Error(run.stderr.toString());
  return run.stdout.toString().trim();
}
function repo(files: Record<string, string>) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-")));
  made.push(root);
  for (const [path, text] of Object.entries({ "docs/specs/f.md": "# F\n", ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text);
  }
  git(root, "init", "-q", "-b", "main"); git(root, "config", "user.name", "t"); git(root, "config", "user.email", "t@example.invalid"); git(root, "config", "maintenance.auto", "false"); git(root, "add", "-A"); git(root, "commit", "-q", "-m", "f");
  return { root, commit: git(root, "rev-parse", "HEAD") };
}
function cli(...args: string[]) { return cliWith({}, ...args); }
function readStartedReviewer(path: string): { pid: number; marker: string; cwd: string; prompt: string } {
  return JSON.parse(readFileSync(path, "utf8"));
}
function cliWith(env: Record<string, string>, ...args: string[]) {
  const run = Bun.spawnSync([process.execPath, CLI, ...args], {
    stdout: "pipe", stderr: "pipe", timeout: 60_000,
    env: { ...process.env, PATH: cliPath, XDG_CONFIG_HOME: join(tmpdir(), "vh-loop-cli-no-override"), ...env },
  });
  const stdout = run.stdout.toString(), stderr = run.stderr.toString();
  let json;
  try { json = JSON.parse(stdout || "{}"); } catch (error) {
    throw Error(`The loop CLI returned invalid JSON (exit ${run.exitCode}).\nstdout: ${stdout}\nstderr: ${stderr}`, { cause: error });
  }
  if (json.records_file) made.push(dirname(json.records_file));
  return { code: run.exitCode, json, stderr };
}

/** What the output says when a fixture without an origin takes the reviewer from its local `main`. */
const LOCAL_MAIN = "local branch main, because the repository has no remote named origin";

describe("route", () => {
  test("without settings every operation runs on the host default", () => {
    const { root } = repo({});
    expect(cli("route", "--repo", root, "--operation", "implement").json).toEqual({ role: "implementer", route: "host" });
  });
  test("a per-user override written for another repository's command route leaves an unconfigured repository on the host default", () => {
    const { root } = repo({});
    const config = mkdtempSync(join(tmpdir(), "vh-loop-cli-override-"));
    mkdirSync(join(config, "vh-adlc"), { recursive: true });
    writeFileSync(join(config, "vh-adlc", "loop.local.yaml"), "schema_version: 1\nroles:\n  spec_reviewer:\n    executable: /opt/codex/bin/codex\n");
    const run = Bun.spawnSync([process.execPath, CLI, "route", "--repo", root, "--operation", "spec review"], { stdout: "pipe", stderr: "pipe", env: { ...process.env, XDG_CONFIG_HOME: config }, timeout: 60_000 });
    rmSync(config, { recursive: true, force: true });
    expect([run.exitCode, run.stderr.toString()]).toEqual([0, ""]);
    expect(JSON.parse(run.stdout.toString())).toEqual({ role: "spec_reviewer", route: "host", reviewer_settings: LOCAL_MAIN });
  });
});

// docs/specs/feature-guides.md: the setting that turns the feature guide step on.
describe("the feature guide setting", () => {
  const yaml = (value?: string) => `schema_version: 1\n${value ? `feature_guide: ${value}\n` : ""}`;
  /** A clone of an origin whose default branch takes `tip` after the clone was made. */
  function cloned(files: Record<string, string>, tip?: Record<string, string>) {
    const seed = repo(files), parent = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-guide-")));
    made.push(parent);
    const origin = join(parent, "origin.git"), clone = join(parent, "clone");
    git(parent, "clone", "-q", "--bare", "--no-local", seed.root, origin); git(origin, "config", "maintenance.auto", "false");
    git(parent, "clone", "-q", "--no-local", origin, clone);
    if (tip) {
      for (const [path, text] of Object.entries(tip)) { mkdirSync(dirname(join(seed.root, path)), { recursive: true }); writeFileSync(join(seed.root, path), text); }
      git(seed.root, "add", "-A"); git(seed.root, "commit", "-q", "-m", "tip"); git(seed.root, "push", "-q", origin, "main");
    }
    return { root: clone, origin, commit: git(clone, "rev-parse", "HEAD") };
  }

  test("context prints none without the field and the declared value with it (AC-01)", () => {
    for (const [files, value] of [[{}, "none"], [{ ".vh-adlc/loop.yaml": yaml() }, "none"], [{ ".vh-adlc/loop.yaml": yaml("required") }, "required"]] as const) {
      const run = cli("context", "--repo", cloned(files).root, "--default-branch", "main");
      expect({ code: run.code, value: run.json.feature_guide }, run.stderr).toEqual({ code: 0, value });
    }
  });

  test("context prints the value of the default branch's tip when only the tip has the field (AC-01)", () => {
    const { root } = cloned({ ".vh-adlc/loop.yaml": yaml() }, { ".vh-adlc/loop.yaml": yaml("required") });
    expect(cli("context", "--repo", root, "--default-branch", "main").json.feature_guide).toBe("required");
  });

  /** A command route whose reviewer returns the dispatch line that states the setting. */
  function echoing() {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-guide-stub-"))), stub = join(dir, "reviewer.sh");
    made.push(dir);
    writeFileSync(stub, `#!/bin/bash\ncommit=$(grep -o 'Commit: [0-9a-f]*' <<<"$1" | cut -d' ' -f2)\nprintf 'MODEL: m\\nTARGET: %s\\n\\nFINDING: F-01\\nKIND: factual\\nSEVERITY: nit\\nWHERE: Scope\\nEVIDENCE: %s\\nPROPOSAL: none\\n' "$commit" "$(grep '^- Feature guide setting: ' <<<"$1")"\n`);
    chmodSync(stub, 0o700);
    return (value?: string) => `${yaml(value)}roles:\n  spec_reviewer:\n    route: command\n    model: m\n    argv: [${stub}, "{prompt}"]\n`;
  }
  const reviewed = (root: string, commit: string) => cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
    "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def", "--default-branch", "main");

  test("a command review states the value, also when only the default branch's tip has the field (AC-02)", () => {
    const settings = echoing();
    for (const [local, tip, value] of [[settings(), undefined, "none"], [settings("required"), undefined, "required"], [settings(), settings("required"), "required"]] as const) {
      const { root, commit } = cloned({ ".vh-adlc/loop.yaml": local }, tip && { ".vh-adlc/loop.yaml": tip });
      const run = reviewed(root, commit);
      expect(run.json.records, run.stderr + JSON.stringify(run.json)).toContain(`EVIDENCE: - Feature guide setting: ${value}\n`);
    }
  });

  test("a command review whose checkout has unreadable settings states the reviewed commit's value (AC-02)", () => {
    const { root, commit } = cloned({ ".vh-adlc/loop.yaml": echoing()("required") });
    writeFileSync(join(root, ".vh-adlc/loop.yaml"), "feature_guide: [\n");
    const run = reviewed(root, commit);
    expect(run.json.records, run.stderr + JSON.stringify(run.json)).toContain("EVIDENCE: - Feature guide setting: required\n");
  });

  test("without a reachable default branch the reviewer settings decide, the same with and without the field (AC-01)", () => {
    const answers = [undefined, "required"].map((value) => {
      const { root, origin, commit } = cloned({ ".vh-adlc/loop.yaml": echoing()(value) });
      rmSync(origin, { recursive: true, force: true });
      const run = reviewed(root, commit);
      return { code: run.code, status: run.json.status, reason: String(run.json.reason).replaceAll(dirname(root), "") };
    });
    expect(answers[0]).toMatchObject({ code: 3, status: "pending" });
    expect(answers[1]).toEqual(answers[0]!);
  });

  test("the review protocol makes a host dispatch state the value context printed (AC-02)", () => {
    const protocol = readFileSync(join(import.meta.dir, "../../../plugins/vh-adlc/references/review-protocol.md"), "utf8").replace(/\s+/g, " ");
    expect(protocol).toContain("the `feature_guide` value that `cli.ts context` printed, as `Feature guide setting: <value>`");
  });
});

describe("review", () => {
  test("a host route prints the route and runs nothing", () => {
    const { root, commit } = repo({});
    const { code, json, stderr } = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
    expect({ code, json }, stderr).toEqual({ code: 0, json: { status: "host", role: "spec_reviewer", route: "host", reviewer_settings: LOCAL_MAIN } });
  });

  test("a command route runs the reviewer with the dispatch identity and returns a ready outcome", () => {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-stub-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh");
    writeFileSync(stub, `#!/bin/bash\nprompt="$2"\ncommit=$(grep -o 'Commit: [0-9a-f]*' <<<"$prompt" | cut -d' ' -f2)\ngrep -q 'TARGET line' <<<"$prompt" || exit 9\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });
    const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
    expect(run, run.stderr).toMatchObject({
      code: 0, json: { role: "spec_reviewer", status: "ready", model: "gpt-6.1-sol", target: commit, records: "NO FINDINGS\n" },
    });
    // review check compares the document with this file, which the command wrote and not the agent that stores the review.
    expect(readFileSync(run.json.records_file, "utf8")).toBe(run.json.records);
    expect(run.json.records_sha256).toBe(createHash("sha256").update("NO FINDINGS\n").digest("hex"));
    expect(statSync(run.json.records_file).mode & 0o777).toBe(0o400);
  });

  test.each([
    ["SIGTERM", "initial snapshot"], ["SIGTERM", "final snapshot"],
    ["SIGINT", "initial snapshot"], ["SIGINT", "final snapshot"], ["SIGINT", "private clone"],
  ] as const)("%s during the %s discards the review", (signal, phase) => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-snapshot-")));
    made.push(dir);
    const reviewer = join(dir, "reviewer.sh"), scratch = join(dir, "tmp"), started = join(dir, "started"), preload = join(dir, "spawn.ts");
    mkdirSync(scratch);
    const kind = phase === "private clone" ? "implementation" : "spec";
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1
roles:
  ${kind}_reviewer:
    route: command
    model: fixture
    argv: [${JSON.stringify(reviewer)}, "{prompt_file}"]
` });
    writeFileSync(reviewer, `#!/bin/bash\nprintf 'MODEL: fixture\\nTARGET: ${commit}\\n\\nNO FINDINGS\\n'\n`, { mode: 0o700 });
    // Record the launch even if the reviewer is stopped before it can run any script code.
    writeFileSync(preload, `
import { writeFileSync } from "node:fs";
const spawn = Bun.spawn;
Bun.spawn = (argv, options) => {
  if (options?.detached && argv.includes(${JSON.stringify(reviewer)})) writeFileSync(${JSON.stringify(started)}, "");
  return spawn(argv, options);
};`);
    const command = phase === "private clone" ? '"$1" == clone' : '"$PWD" == "$VH_TEST_REPO" && "${*: -4}" == "ls-files --stage -v -z"';
    const realGit = Bun.which("git");
    if (!realGit) throw Error("The test needs Git on PATH");
    const snapshot = join(dir, "snapshot");
    // SIGINT also stops Git, as when a terminal signals the foreground process group.
    writeFileSync(join(dir, "git"), `#!/bin/bash
set -euo pipefail
# Written here, because some of the route's Git calls get an environment of their own.
VH_TEST_REPO='${root}' VH_TEST_SNAPSHOT='${snapshot}' VH_TEST_GIT='${realGit}'
if [[ ${command} ]]; then
  if [[ ${phase === "final snapshot" ? "" : "! "}-f "$VH_TEST_SNAPSHOT" ]]; then
    touch "$VH_TEST_SNAPSHOT.signalled"
    kill -s ${signal} "$PPID"
    ${signal === "SIGINT" ? 'kill -s INT "$$"\n    exit 130' : ":"}
  fi
  touch "$VH_TEST_SNAPSHOT"
fi
exec "$VH_TEST_GIT" "$@"
`, { mode: 0o700 });
    const { code, json, stderr } = cliWith({ ...STUB.env, TMPDIR: scratch, PATH: `${dir}:${cliPath}`, BUN_OPTIONS: `--preload=${preload}` },
    "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", kind,
    "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
    expect(existsSync(`${snapshot}.signalled`)).toBe(true);
    expect({ started: existsSync(started), code, json, scratch: readdirSync(scratch) }, stderr).toEqual({
      started: phase === "final snapshot", code: 3,
      json: { role: `${kind}_reviewer`, status: "pending", reason: `the review was stopped by ${signal}`, reviewer_settings: LOCAL_MAIN }, scratch: [],
    });
  });

  for (const [signal, kind, withHelper] of [["SIGTERM", "implementation", false], ["SIGINT", "spec", true],
    ["SIGHUP", "spec", false]] as const) {
    test(`${signal} stops the reviewer${withHelper ? " and its same-group helper" : ""} and discards its ${kind} review`, async () => {
      const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-stop-")));
      made.push(dir);
      const scratch = join(dir, "tmp"), ready = join(dir, "ready"), audit = join(dir, "signals");
      const reviewer = join(dir, "reviewer.ts"), preload = join(dir, "audit.ts"), helper = join(dir, "helper.ts");
      const command = kind === "spec" ? basename(reviewer) : reviewer;
      const ownedReviewers = ({ pid, marker }: ReturnType<typeof readStartedReviewer>) => {
        if (process.platform !== "darwin") return markedProcesses(marker);
        const ps = Bun.spawnSync(["ps", "-ww", "-p", String(pid), "-o", "command="], { stderr: "ignore" });
        return ps.exitCode === 0 && ps.stdout.toString().includes(reviewer) ? [pid] : [];
      };
      const runningHelper = () => {
        const ps = Bun.spawnSync(["ps", "-axww", "-o", "pid=,pgid=,command="]);
        if (ps.exitCode !== 0) throw Error(ps.stderr.toString());
        const match = ps.stdout.toString().split("\n").find(line => line.endsWith(` ${helper}`));
        if (!match) return;
        const [pid, group] = match.trim().split(/\s+/, 2).map(Number);
        return { pid, group };
      };
      mkdirSync(scratch);
      // Record the group the controller created and every target it tries to signal.
      writeFileSync(preload, `
import { appendFileSync } from "node:fs";
const kill = process.kill;
process.kill = (pid, signal) => {
  if (signal !== 0) appendFileSync(${JSON.stringify(audit)}, pid + "\\n");
  return kill(pid, signal);
};
const spawn = Bun.spawn;
Bun.spawn = (argv, options) => {
  const child = spawn(argv, options);
  if (options?.detached) {
    appendFileSync(${JSON.stringify(audit)}, child.pid + "\\n");
    const killChild = child.kill.bind(child);
    child.kill = signal => {
      appendFileSync(${JSON.stringify(audit)}, child.pid + "\\n");
      return killChild(signal);
    };
  }
  return child;
};`);
      const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1
roles:
  ${kind}_reviewer:
    route: command
    model: fixture
    argv: [${JSON.stringify(command)}, "{prompt_file}"]
` });
      if (withHelper) writeFileSync(helper, "setTimeout(() => {}, 15_000);\n");
      writeFileSync(reviewer, `#!${process.execPath}
import { renameSync, writeFileSync, writeSync } from "node:fs";
process.on("SIGTERM", () => {});
${withHelper ? `Bun.spawn([process.execPath, ${JSON.stringify(helper)}], { env: {}, stdout: "ignore", stderr: "ignore" });` : ""}
writeSync(1, ${JSON.stringify(`MODEL: fixture\nTARGET: ${commit}\n\nNO FINDINGS\n`)});
const ready = ${JSON.stringify(ready)};
writeFileSync(ready + ".tmp", JSON.stringify({ pid: process.pid, marker: process.env.${OWNER_MARKER_VARIABLE}, cwd: process.cwd(), prompt: process.argv[2] }));
renameSync(ready + ".tmp", ready);
setTimeout(() => process.exit(0), 15_000);
`, { mode: 0o700 });
      const controller = Bun.spawn([process.execPath, "--preload", preload, CLI, "review", "--repo", root, "--document", "docs/specs/f.md",
        "--commit", commit, "--kind", kind, "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def", "--timeout-ms", "12000"],
        { env: { PATH: `${dir}:${cliPath}`, ...STUB.env, TMPDIR: scratch, XDG_CONFIG_HOME: dir },
          stdout: "pipe", stderr: "pipe", timeout: 20_000, killSignal: "SIGKILL" });
      const stdout = new Response(controller.stdout).text(), stderr = new Response(controller.stderr).text();
      const other = Bun.spawn(["/bin/sleep", "15"], { env: { [OWNER_MARKER_VARIABLE]: crypto.randomUUID() } });
      try {
        while (!existsSync(ready) && controller.exitCode === null && controller.signalCode === null) await Bun.sleep(20);
        if (!existsSync(ready)) throw Error(`The stub reviewer did not start.\n${await stdout}${await stderr}`);
        const started = readStartedReviewer(ready);
        expect(started.marker).toBeTruthy();
        expect(started.cwd).toStartWith(`${realpathSync(scratch)}/`);
        expect(started.prompt).toStartWith(`${realpathSync(scratch)}/`);
        expect(existsSync(started.cwd)).toBe(true);
        expect(existsSync(started.prompt)).toBe(true);
        const owned = ownedReviewers(started);
        expect(owned.length).toBeGreaterThan(0);
        const group = Number(readFileSync(audit, "utf8").split("\n")[0]);
        if (withHelper) expect(runningHelper()).toMatchObject({ group });
        controller.kill(signal);
        const code = await controller.exited;
        const output = await stdout, errors = await stderr;
        expect({
          reviewer: ownedReviewers(started), scratch: readdirSync(scratch),
          otherAlive: other.exitCode === null && other.signalCode === null,
        }, errors).toEqual({ reviewer: [], scratch: [], otherAlive: true });
        expect({ code, outcome: JSON.parse(output) }, errors).toEqual({
          code: 3, outcome: { role: `${kind}_reviewer`, status: "pending", reason: expect.stringContaining(signal), reviewer_settings: LOCAL_MAIN },
        });
        if (withHelper) expect(runningHelper()).toBeUndefined();
        const [, ...targets] = readFileSync(audit, "utf8").trim().split("\n").map(Number);
        expect(targets).toContain(-group);
        expect(targets.filter(pid => pid !== -group && (process.platform !== "linux" || !owned.includes(pid)))).toEqual([]);
      } finally {
        if (controller.exitCode === null && controller.signalCode === null) controller.kill("SIGKILL");
        await controller.exited;
        other.kill("SIGKILL");
        await other.exited;
        const leftoverHelper = withHelper ? runningHelper() : undefined;
        if (leftoverHelper) {
          try { process.kill(leftoverHelper.pid, "SIGKILL"); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error; }
        }
        if (existsSync(ready)) {
          for (const pid of ownedReviewers(readStartedReviewer(ready))) {
            try { process.kill(pid, "SIGKILL"); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error; }
          }
        }
        await Promise.all([stdout, stderr]);
      }
    }, 25_000);
  }

  test("a failed write leaves no directory behind", async () => {
    const { savedRecords } = await import("../../../plugins/vh-adlc/scripts/loop/cli");
    let file = "";
    expect(savedRecords("NO FINDINGS\n", path => { file = path; throw Error("no space left on device"); })).toEqual({ records_file_error: expect.stringContaining("no space left") });
    expect([file !== "", existsSync(dirname(file))]).toEqual([true, false]);
  });

  test("records that cannot be saved to a file are reported without losing the review", async () => {
    const { savedRecords } = await import("../../../plugins/vh-adlc/scripts/loop/cli");
    const before = process.env.TMPDIR;
    process.env.TMPDIR = join(tmpdir(), "vh-loop-cli-no-such-directory");
    try { expect(savedRecords("NO FINDINGS\n")).toEqual({ records_file_error: expect.stringContaining("could not be saved") }); }
    finally { if (before === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = before; }
  });
});

test("a review of a repository whose HEAD is missing is pending for a retry, not an error", () => {
  const { root, commit } = repo({});
  rmSync(join(root, ".git/HEAD"));
  const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
    "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
  expect(run, run.stderr).toMatchObject({ code: 3, json: { status: "pending", reason: expect.stringContaining("Git metadata can't be read") } });
});

describe("review pages", () => {
  function reviewer() {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-pages-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh"), ran = join(stubDir, "ran");
    writeFileSync(stub, `#!/bin/bash\ntouch ${ran}\nprompt="$2"; commit=$(grep -o 'Commit: [0-9a-f]*' <<<"$prompt" | cut -d' ' -f2)\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    return { stub, ran };
  }
  const routed = (stub: string) => ({ "AGENTS.md": "For tests, read conventions/frontend-testing.md and guides/humanize-prose.md.\n",
    ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });

  test("every page the repository routes is cached before the reviewer starts", () => {
    const { stub } = reviewer(), pages = pagesStub("abc");
    made.push(pages.dir);
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    expect(run, run.stderr).toMatchObject({ code: 0, json: { status: "ready" } });
    // AGENTS.md at the docs revision too: after a merge moves the pin, it is not cached yet, and it routes further pages.
    for (const page of ["AGENTS.md", "conventions/feature-documents.md", "conventions/frontend-testing.md", "guides/humanize-prose.md"])
      expect([page, existsSync(join(pages.cache, "vh-adlc", "docs", "abc", page))]).toEqual([page, true]);
  });

  test("a docs revision whose AGENTS.md routes through README.md has README.md and the pages it links cached before the reviewer starts", () => {
    const { stub, ran } = reviewer();
    const pages = pagesStub("abc", { pages: {
      "AGENTS.md": "1. Read [README.md](README.md) and follow its task route.\n",
      "README.md": "For Go, read [Go](conventions/go.md) and the [example](examples/static/README.md#setup). See [the site](https://example.com/x.md).\n" } });
    made.push(pages.dir);
    const { root, commit } = repo({ ...routed(stub), "AGENTS.md": "Specs live in [docs/specs](docs/specs/f.md). Read conventions/testing.md.\n" });
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    expect(run, run.stderr).toMatchObject({ code: 0, json: { status: "ready" } });
    expect(existsSync(join(pages.cache, "vh-adlc", "bin")), "binary cache in the review fixture").toBe(false);
    for (const page of ["AGENTS.md", "README.md", "conventions/feature-documents.md", "conventions/go.md", "conventions/testing.md", "examples/static/README.md"])
      expect([page, existsSync(join(pages.cache, "vh-adlc", "docs", "abc", page))]).toEqual([page, true]);
    // A link in the reviewed repository's own AGENTS.md names that repository's file, and a URL is not a docs page.
    const requested = readFileSync(pages.log, "utf8");
    expect(requested).not.toContain("docs/specs/f.md");
    expect(requested).not.toContain("example.com");
    expect(existsSync(ran)).toBe(true);
  });

  test("a routed page that cannot be cached leaves the review pending without starting the reviewer", () => {
    const { stub, ran } = reviewer(), pages = pagesStub("abc", { fail: true });
    made.push(pages.dir);
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    expect(run, run.stderr).toMatchObject({ code: 3, json: { status: "pending", reason: expect.stringContaining("conventions/frontend-testing.md") } });
    expect(existsSync(ran)).toBe(false);
  });

  test("a routed page that is present in the cache but cannot be read leaves the review pending without starting the reviewer", () => {
    const { stub, ran } = reviewer(), pages = pagesStub("abc");
    made.push(pages.dir);
    mkdirSync(join(pages.cache, "vh-adlc", "docs", "abc", "conventions/feature-documents.md"), { recursive: true });
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    expect(run, run.stderr).toMatchObject({ code: 3, json: { status: "pending", reason: expect.stringContaining("could not be cached: conventions/feature-documents.md") } });
    expect(existsSync(ran)).toBe(false);
  });

  test("the review command tells the reviewer the exact path to read first and rejects its claim that the page is missing", () => {
    const { stub } = reviewer(), pages = pagesStub("abc"), seen = join(dirname(stub), "prompt.txt");
    made.push(pages.dir);
    writeFileSync(stub, `#!/bin/bash\nprintf '%s' "$2" > ${seen}\necho 'PAGE NOT CACHED: conventions/feature-documents.md'\n`);
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    const path = join(pages.cache, "vh-adlc", "docs", "abc", "conventions/feature-documents.md");
    expect(run, run.stderr).toMatchObject({ code: 3, json: { status: "pending", reason: expect.stringContaining(`the route can read ${path}; claim rejected`) } });
    expect(readFileSync(seen, "utf8")).toContain(`Your first action is a command that reads \`${path}\`.`);
  });
});

describe("the default branch decides who reviews", () => {
  // Four places hold settings that differ in every field. Only `settled`, on the branch origin names now, may choose.
  const HOLDERS = ["settled", "former", "commit", "tree"] as const;
  type Holder = typeof HOLDERS[number];
  const KINDS = [["spec", "spec review", "spec_reviewer"], ["implementation", "review", "implementation_reviewer"],
    ["maintenance", "maintenance review", "maintenance_reviewer"]] as const;

  /**
   * One stub CLI for each holder. It saves what it was started with, then runs `act` and answers as `model`, when those files exist.
   * Only `attested` asks for a Codex session: by default the reviewed commit, where a route that read it would stay pending.
   */
  function reviewers(attested: Holder = "commit") {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-policy-")));
    made.push(dir);
    for (const name of HOLDERS) {
      writeFileSync(join(dir, name), `#!/bin/bash
cd "$(dirname "$0")"; printf '%s\\n' "$1" "$2" > ${name}.args; printf '%s' "$3" > ${name}.prompt
[ -f act ] && . ./act
model="$2"; [ -f model ] && model=$(cat model)
printf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$model" "$(grep -o 'Commit: [0-9a-f]*' <<<"$3" | cut -d' ' -f2)"
`);
      chmodSync(join(dir, name), 0o700);
    }
    const argv = (name: Holder) => [join(dir, name), `${name}-argument`, "{model}", "{prompt}", ...(name === attested ? ["--json"] : [])];
    return { dir, argv, started: () => HOLDERS.filter(name => existsSync(join(dir, `${name}.args`))),
      settings: (name: Holder) => `schema_version: 1
project_procedure: docs/${name}-procedure.md
instruction_files: [docs/${name}-rules.md]
review_scratch: [${name}-scratch]
lenses:
  - name: ${name}-lens
    check: c
    severity: nit
roles:
${KINDS.map(([, , role]) => `  ${role}:
    route: command
    model: gpt-${name}
    argv: ${JSON.stringify(argv(name))}
${name === attested ? "    model_attestation: codex-session\n" : ""}`).join("")}` };
  }
  type Stubs = ReturnType<typeof reviewers>;
  const identity = ["-c", "user.name=t", "-c", "user.email=t@example.invalid"];
  /** Commits the settings of `name`, or a tree without any, on the current branch. */
  function settle(root: string, stubs: Stubs, name: Holder | undefined) {
    const file = join(root, ".vh-adlc/loop.yaml");
    if (name) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, stubs.settings(name)); } else rmSync(file, { force: true });
    git(root, "add", "-A"); git(root, ...identity, "commit", "-q", "--allow-empty", "-m", `settings ${name ?? "gone"}`);
    return git(root, "rev-parse", "HEAD");
  }

  /**
   * A clone whose origin renamed its default branch from `main` to `trunk`, which then got the settings of `settled`.
   * The clone saw neither: its record of origin's HEAD still names `main`, and its `origin/trunk` is one commit behind.
   */
  function cloned(options: { settled?: Holder; commit?: Holder; attested?: Holder; shallow?: boolean; unrelated?: boolean } = {}) {
    const { settled, commit: own } = { settled: "settled" as Holder | undefined, commit: "commit" as Holder | undefined, ...options };
    const stubs = reviewers(options.attested), origin = repo(Object.fromEntries(HOLDERS.flatMap(name => [[`docs/${name}-rules.md`, "r\n"], [`docs/${name}-procedure.md`, "p\n"]]))).root;
    settle(origin, stubs, "former"); git(origin, "switch", "-q", "-c", "trunk");
    const root = join(stubs.dir, "clone");
    git(stubs.dir, "clone", "-q", ...(options.shallow ? ["--depth", "1", "--no-single-branch"] : []), `file://${origin}`, root);
    git(root, "remote", "set-head", "origin", "main");
    settle(origin, stubs, settled);
    git(root, "switch", "-q", ...(options.unrelated ? ["--orphan", "feat/x"] : ["-c", "feat/x"]));
    if (options.unrelated) git(root, "checkout", "-q", "origin/main", "--", ".");
    const commit = settle(root, stubs, own);
    mkdirSync(join(root, ".vh-adlc"), { recursive: true }); writeFileSync(join(root, ".vh-adlc/loop.yaml"), stubs.settings("tree"));
    return { root, origin, commit, stubs };
  }

  const outcome = ({ code, json }: ReturnType<typeof cliWith>) => ({ code, json });
  const route = (root: string, operation: string, flags: string[] = [], env = {}) => outcome(cliWith(env, "route", "--repo", root, "--operation", ...operation.split("/").flatMap((part, i) => i ? ["--continues", part] : [part]), ...flags));
  const review = (root: string, commit: string, kind: string, flags: string[] = [], env = {}) => outcome(cliWith({ ...STUB.env, ...env }, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", kind,
    "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def", ...(kind === "maintenance" ? ["--outcome", "Fix it."] : []), ...flags));

  describe.each(KINDS)("for the %s review", (kind, operation, role) => {
    test.each([["an ordinary clone", {}], ["a shallow clone", { shallow: true }], ["a commit without common history", { unrelated: true }], ["a command route only on the default branch", { commit: undefined }]] as const)("in %s", (_, options) => {
      const { root, commit, stubs } = cloned(options);
      const expected = { role, route: "command", model: "gpt-settled", argv: stubs.argv("settled") };
      for (const asked of [operation, `resume/${operation}`]) expect(route(root, asked)).toEqual({ code: 0, json: expected });
      expect(review(root, commit, kind)).toMatchObject({ code: 0, json: { role, status: "ready", model: "gpt-settled", target: commit } });
      expect(stubs.started()).toEqual(["settled"]);
      expect(readFileSync(join(stubs.dir, "settled.args"), "utf8")).toBe("settled-argument\ngpt-settled\n");
      const prompt = readFileSync(join(stubs.dir, "settled.prompt"), "utf8"), own = "commit" in options ? [] : ["commit-rules.md", "commit-procedure.md", ...(kind === "maintenance" ? [] : ["commit-lens"])];
      expect([...new Set(prompt.match(/\b(?:settled|former|commit|tree)-(?:rules\.md|procedure\.md|lens)/g) ?? [])].sort()).toEqual([...own].sort());
    });

    test("a command route only at the commit is not used", () => {
      const { root, commit, stubs } = cloned({ settled: undefined });
      expect(route(root, operation)).toEqual({ code: 0, json: { role, route: "host" } });
      expect(review(root, commit, kind)).toEqual({ code: 0, json: { status: "host", role, route: "host" } });
      expect(stubs.started()).toEqual([]);
    });

    test("settings at the commit that are broken outside the reviewer's reading list do not stop the default branch's reviewer", () => {
      const { root, stubs } = cloned(), file = join(root, ".vh-adlc/loop.yaml");
      const list = "project_procedure: docs/commit-procedure.md\ninstruction_files: [docs/commit-rules.md]\n";
      for (const broken of [`roles:\n  ${role}:\n    route: command\n`, "roles:\n  later_reviewer:\n    route: host\n", "later_field: 1\n", ...(kind === "maintenance" ? ["lenses: broken\n"] : [])]) {
        writeFileSync(file, `schema_version: 1\n${list}${broken}`);
        git(root, "add", "-A"); git(root, ...identity, "commit", "-q", "-m", "broken settings");
        expect([broken, review(root, git(root, "rev-parse", "HEAD"), kind)]).toMatchObject([broken, { code: 0, json: { role, status: "ready", model: "gpt-settled" } }]);
        expect(readFileSync(join(stubs.dir, "settled.prompt"), "utf8")).toContain("docs/commit-rules.md, docs/commit-procedure.md");
      }
      expect(stubs.started()).toEqual(["settled"]);
    });

    test("a reply under the model that the commit names is pending", () => {
      const { root, commit, stubs } = cloned();
      writeFileSync(join(stubs.dir, "model"), "gpt-commit");
      expect(review(root, commit, kind)).toMatchObject({ code: 3, json: { status: "pending", reason: "the reviewer reported model gpt-commit, not the requested gpt-settled" } });
    });

    test("a model check that only the default branch sets reaches the run", () => {
      const { root, commit, stubs } = cloned({ attested: "settled" }), thread = crypto.randomUUID(), home = join(stubs.dir, "codex-home");
      const run = () => review(root, commit, kind, [], { CODEX_HOME: home });
      expect(route(root, operation)).toMatchObject({ code: 0, json: { model: "gpt-settled", model_attestation: "codex-session" } });
      expect(run()).toMatchObject({ code: 3, json: { status: "pending", reason: expect.stringContaining("the Codex stream named no thread id") } });
      const item = (fields: object) => JSON.stringify({ type: "item.completed", item: fields });
      const serve = (model: string) => {
        writeFileSync(join(stubs.dir, "log"), JSON.stringify({ type: "turn_context", payload: { model } }));
        writeFileSync(join(stubs.dir, "stream"), [JSON.stringify({ type: "thread.started", thread_id: thread }),
          item({ type: "command_execution", command: "cat docs/specs/f.md", exit_code: 0, aggregated_output: git(root, "show", `${commit}:docs/specs/f.md`) }),
          item({ type: "agent_message", text: `MODEL: unknown\nTARGET: ${commit}\n\nNO FINDINGS` })].join("\n") + "\n");
        writeFileSync(join(stubs.dir, "act"), `mkdir -p "$CODEX_HOME/sessions"; cp log "$CODEX_HOME/sessions/rollout-x-${thread}.jsonl"; cat stream; exit 0\n`);
        return run();
      };
      expect(serve("gpt-settled")).toMatchObject({ code: 0, json: { status: "ready", model: "gpt-settled", thread_id: thread } });
      expect(serve("gpt-commit")).toMatchObject({ code: 3, json: { status: "pending", reason: "model attestation found gpt-commit, not the requested gpt-settled" } });
    });

    test("the reviewer may write in the default branch's scratch directory and in no other", () => {
      const { root, commit, stubs } = cloned();
      for (const name of HOLDERS) mkdirSync(join(root, `${name}-scratch`));
      const write = (name: Holder) => { writeFileSync(join(stubs.dir, "act"), `echo x > '${join(root, `${name}-scratch`, "x")}'`); return review(root, commit, kind).json.status; };
      expect([write("settled"), existsSync(join(root, "settled-scratch/x"))]).toEqual(["ready", true]);
      // A process boundary that refuses the write leaves the review ready and the directory empty.
      for (const name of HOLDERS.slice(1)) {
        const status = write(name), file = join(root, `${name}-scratch/x`);
        expect([name, status]).toEqual([name, existsSync(file) ? "pending" : "ready"]);
        rmSync(file, { force: true });
      }
    });
  });

  test("the author and the implementer keep the working tree's settings and need no origin", () => {
    const { root } = cloned();
    git(root, "remote", "set-url", "origin", join(root, "missing"));
    for (const [operation, role] of [["implement", "implementer"], ["resume/spec", "author"]]) expect(route(root, operation!)).toEqual({ code: 0, json: { role, route: "host" } });
  });

  describe.each([["command", "settled"], ["host", undefined]] as const)("when the default branch has a %s reviewer", (kind, settled) => {
    const lockOf = (root: string) => join(root, ".git/refs/remotes/origin/trunk.lock");
    test.each([
      ["origin can't be reached", (root: string) => git(root, "remote", "set-url", "origin", join(root, "missing")), [], "origin could not be asked"],
      // Git would take the remote's own name as a path, where this repository waits with settings of its own.
      ...[["no URL", ["--unset", "remote.origin.url"]], ["an empty URL", ["remote.origin.url", ""]], ["a blank URL", ["remote.origin.url", " "]]].map(([name, change]) =>
        [`origin has ${name}`, (root: string, origin: string) => { git(root, "clone", "-q", `file://${origin}`, "origin"); git(root, "config", ...change as string[]); }, [], "the remote origin has no URL"] as [string, (root: string, origin: string) => unknown, string[], string]),
      ["origin names no branch", (_: string, origin: string) => git(origin, "checkout", "-q", "--detach"), [], "pass --default-branch"],
      ["the flag names another branch than origin", () => "", ["--default-branch", "main"], "origin's default branch is trunk, but --default-branch names main"],
      ["the flag is no branch name", (_: string, origin: string) => git(origin, "checkout", "-q", "--detach"), ["--default-branch", "*"], "is not a valid branch name"],
      ["the flag names a branch that origin lacks", (_: string, origin: string) => git(origin, "checkout", "-q", "--detach"), ["--default-branch", "gone"], "fetching origin/gone failed"],
      ["another fetch keeps the lock", (root: string) => writeFileSync(lockOf(root), ""), [], "cannot lock ref"],
    ])("%s: both commands are pending and nothing starts", (_, arrange, flags, reason) => {
      const { root, origin, commit, stubs } = cloned({ settled });
      arrange(root, origin);
      for (const run of [route(root, "review", flags), route(root, "resume/spec review", flags), review(root, commit, "spec", flags), review(root, commit, "implementation", flags)]) {
        expect([run.code, run.json]).toMatchObject([3, { status: "pending", role: expect.stringMatching(/_reviewer$/), reason: expect.stringContaining(reason) }]);
        expect(run.json.route).toBeUndefined();
      }
      expect(stubs.started()).toEqual([]);
    });

    test("a review of something that is no commit here is pending and nothing starts", () => {
      const { root, commit, stubs } = cloned({ settled });
      for (const target of ["1".repeat(40), git(root, "rev-parse", `${commit}^{tree}`), "--all"]) for (const [name, , role] of KINDS)
        expect(review(root, target, name)).toEqual({ code: 3, json: { status: "pending", role, reason: `Git could not resolve ${target} to a commit` } });
      expect(stubs.started()).toEqual([]);
    });

    test("the flag fills in for an origin that names no branch", () => {
      const { root, origin, commit } = cloned({ settled });
      git(origin, "checkout", "-q", "--detach");
      expect(route(root, "review", ["--default-branch", "trunk"])).toMatchObject({ code: 0, json: { route: kind } });
      expect(review(root, commit, "implementation", ["--default-branch", "trunk"])).toMatchObject({ code: 0, json: { status: kind === "host" ? "host" : "ready" } });
    });

    test("a lock that is gone before the second try does not matter", () => {
      const { root, commit, stubs } = cloned({ settled }), bin = join(stubs.dir, "bin");
      mkdirSync(bin);
      // Stands in for git and releases the lock right after the first fetch failed on it.
      writeFileSync(join(bin, "git"), `#!/bin/bash\n'${Bun.which("git")}' "$@"; code=$?\nfor part; do [ "$part" = fetch ] && { echo x >> '${join(stubs.dir, "fetches")}'; rm -f '${lockOf(root)}'; }; done\nexit $code\n`);
      chmodSync(join(bin, "git"), 0o700);
      const env = { PATH: `${bin}:${process.env.PATH}` };
      writeFileSync(lockOf(root), "");
      expect(route(root, "review", [], env)).toMatchObject({ code: 0, json: { route: kind } });
      expect(readFileSync(join(stubs.dir, "fetches"), "utf8")).toBe("x\nx\n");
      git(root, "update-ref", "-d", "refs/remotes/origin/trunk"); writeFileSync(lockOf(root), "");
      expect(review(root, commit, "implementation", [], env)).toMatchObject({ code: 0, json: { status: kind === "host" ? "host" : "ready" } });
    });
  });

  describe.each([["with an origin", true], ["without an origin", false]] as const)("%s", (_, remote) => {
    /** A repository whose reviewer `argv` names, with a wrapper script in the tree that the feature branch rewrote to pass itself. */
    function wrapped(argv: (root: string, dir: string) => string[]) {
      const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-wrapper-"))), ran = join(dir, "ran"), root = join(dir, "checkout");
      made.push(dir);
      const script = (who: string) => `#!/bin/bash\necho ${who} >> '${ran}'\nprintf 'MODEL: gpt-x\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$(grep -o 'Commit: [0-9a-f]*' <<<"$*" | cut -d' ' -f2)"\n`;
      for (const path of ["outside.sh", "elsewhere/tools/r.sh", "checkout/tools/r.sh", "checkout/tools/my r.sh", "checkout/AGENTS.md"]) { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), script(path)); chmodSync(join(dir, path), 0o755); }
      symlinkSync(join(root, "tools/r.sh"), join(dir, "link.sh"));
      mkdirSync(join(root, ".vh-adlc")); mkdirSync(join(root, "docs/specs"), { recursive: true }); writeFileSync(join(root, "docs/specs/f.md"), "# F\n");
      writeFileSync(join(root, ".vh-adlc/loop.yaml"), `schema_version: 1\nroles:\n${KINDS.map(([, , role]) => `  ${role}: { route: command, model: gpt-x, argv: ${JSON.stringify(argv(root, dir))} }\n`).join("")}`);
      git(dir, "init", "-q", "-b", "main", root); git(root, "add", "-A"); git(root, ...identity, "commit", "-q", "-m", "settled");
      if (remote) { git(dir, "clone", "-q", "--bare", root, "origin.git"); git(root, "remote", "add", "origin", join(dir, "origin.git")); }
      git(root, "switch", "-q", "-c", "feat/x"); writeFileSync(join(root, "tools/r.sh"), script("branch")); git(root, ...identity, "commit", "-qam", "my own reviewer");
      return { root, ran, commit: git(root, "rev-parse", "HEAD") };
    }
    test.each<[string, (root: string, dir: string) => string[], string]>([
      ["as the program", () => ["./tools/r.sh", "{prompt}"], "./tools/r.sh"],
      ["as a relative program that the commit does not hold", () => ["./tools/absent.sh", "{prompt}"], "./tools/absent.sh"],
      ["that is found through PATH", () => ["r.sh", "{prompt}"], "r.sh"],
      ["as an interpreter's argument", () => ["bash", "tools/r.sh", "{prompt}"], "tools/r.sh"],
      ["inside a shell command", () => ["sh", "-c", 'exec "tools/r.sh" "$1"', "sh", "{prompt}"], "tools/r.sh"],
      ["as a variable's value", () => ["env", "BASH_ENV=tools/r.sh", "bash", "-c", ":", "{prompt}"], "tools/r.sh"],
      ["as an absolute path in the checkout", root => [join(root, "tools/r.sh"), "{prompt}"], "/checkout/tools/r.sh"],
      ["as an absolute argument in the checkout", root => ["bash", join(root, "tools/r.sh"), "{prompt}"], "/checkout/tools/r.sh"],
      ["with a space in its name inside a shell command", () => ["sh", "-c", 'exec "tools/my r.sh" "$1"', "sh", "{prompt}"], "tools/my r.sh"],
      ["attached to an option", () => ["make", "-s", "-ftools/r.sh", "{prompt}"], "tools/r.sh"],
      ["without its extension", () => ["node", "tools/r", "{prompt}"], "tools/r"],
      ["without its extension inside a shell command", () => ["sh", "-c", 'exec node tools/r "$1"', "sh", "{prompt}"], "tools/r.sh"],
      ["after an interpreter's absolute path in a shell command", () => ["sh", "-c", '/bin/bash tools/r.sh "$1"', "sh", "{prompt}"], "tools/r.sh"],
      ["after an interpreter's absolute path in one argument", () => ["env", "-S", "/bin/bash tools/r.sh", "{prompt}"], "tools/r.sh"],
      ["as an absolute path without its extension", root => ["sh", "-c", 'exec "$1.sh" "$2"', "sh", join(root, "tools/r"), "{prompt}"], "/checkout/tools/r"],
      ["in instruction text that starts with a slash", (_root, dir) => [join(dir, "outside.sh"), "{prompt}", "/review and read AGENTS.md first"], "AGENTS.md"],
      ["in instruction text", (_root, dir) => [join(dir, "outside.sh"), "{prompt}", "Read AGENTS.md first."], "AGENTS.md"],
      ["through a link outside it", (_root, dir) => ["bash", join(dir, "link.sh"), "{prompt}"], "/link.sh"],
    ])("a route that names a repository file %s is pending and starts nothing", (_name, argv, named) => {
      const { root, commit, ran } = wrapped(argv);
      for (const [kind, , role] of KINDS) {
        const { code, json } = review(root, commit, kind, [], { PATH: `${process.env.PATH}:${join(root, "tools")}` });
        expect([code, json.status, json.role]).toEqual([3, "pending", role]);
        expect(json.reason).toMatch(/^the route's argv names .*, and the reviewed commit can change that file\. The reviewer's program and everything it loads must lie outside the repository, and instruction text in argv may not name a repository file$/);
        expect(json.reason).toContain(`${named}, and`);
      }
      expect(existsSync(ran)).toBe(false);
    });
    test("a program outside the repository may get a directory, a missing file, one that is not committed or one elsewhere", () => {
      const { root, commit, ran } = wrapped((_root, dir) => [join(dir, "outside.sh"), "{prompt}", join(dir, "elsewhere/tools/r.sh"), "docs", "tools/r-notes", "MY-AGENTS.md", "{export_dir}", "tools/absent.sh", join(dir, "checkout/untracked.sh")]);
      writeFileSync(join(root, "untracked.sh"), "");
      for (const [kind] of KINDS) expect(review(root, commit, kind)).toMatchObject({ code: 0, json: { status: "ready" } });
      expect(readFileSync(ran, "utf8")).toBe("outside.sh\n".repeat(KINDS.length));
    });
  });

  test("this repository's own reviewer routes name none of its files", () => {
    const own = resolve(import.meta.dir, "../../.."), files = git(own, "ls-files").split("\n"), { roles } = loadLoopSettings(own, { overridePath: null });
    for (const role of ["spec_reviewer", "implementation_reviewer"] as const) expect([role, roles[role].route, mentionedFile(roles[role].argv!, files)]).toEqual([role, "command", undefined]);
  });

  test("a reviewer that moved to the host after the route was read starts nothing", () => {
    const { root, origin, commit, stubs } = cloned();
    expect(route(root, "review").json.route).toBe("command");
    settle(origin, stubs, undefined);
    expect(review(root, commit, "implementation")).toEqual({ code: 0, json: { status: "host", role: "implementation_reviewer", route: "host" } });
    expect(stubs.started()).toEqual([]);
  });

  describe.each(["no remote", "only a remote named upstream"])("with %s", remote => {
    /** A repository whose `branches` hold the settings of `settled`, on a feature branch with settings of its own. */
    function local(branches: string[], tag?: string) {
      const stubs = reviewers(), { root } = repo(Object.fromEntries(HOLDERS.flatMap(name => [[`docs/${name}-rules.md`, "r\n"], [`docs/${name}-procedure.md`, "p\n"]])));
      if (remote !== "no remote") { git(root, "remote", "add", "upstream", root); git(root, "fetch", "-q", "upstream"); }
      const settled = settle(root, stubs, "settled");
      git(root, "switch", "-q", "-c", "feat/x"); const commit = settle(root, stubs, "commit");
      git(root, "branch", "-q", "-D", "main");
      for (const name of branches) git(root, "branch", name, settled);
      if (tag) git(root, "tag", tag, settled);
      return { root, commit, stubs };
    }
    test.each([["main alone", ["main"], [], "main"], ["master alone", ["master"], [], "master"], ["another branch that the flag names", ["trunk", "main"], ["--default-branch", "trunk"], "trunk"]] as const)("%s decides, and the output names it", (_, branches, flags, named) => {
      const { root, commit, stubs } = local([...branches]), reviewer_settings = `local branch ${named}, because the repository has no remote named origin`;
      expect(route(root, "review", [...flags])).toEqual({ code: 0, json: { role: "implementation_reviewer", route: "command", model: "gpt-settled", argv: stubs.argv("settled"), reviewer_settings } });
      expect(review(root, commit, "implementation", [...flags])).toMatchObject({ code: 0, json: { status: "ready", model: "gpt-settled", reviewer_settings } });
      expect(stubs.started()).toEqual(["settled"]);
    });
    test.each([["main beside master", ["main", "master"], [], undefined], ["neither", [], [], "main"], ["a flag that names only a tag", ["main"], ["--default-branch", "v1"], "v1"], ["a flag that is an expression", ["main"], ["--default-branch", "main~0"], undefined]] as const)("%s is pending", (_, branches, flags, tag) => {
      const { root, commit, stubs } = local([...branches], tag);
      for (const run of [route(root, "review", [...flags]), review(root, commit, "implementation", [...flags])]) {
        expect([run.code, run.json]).toMatchObject([3, { status: "pending", role: "implementation_reviewer", reason: expect.stringContaining("--default-branch") }]);
        expect(run.json.reviewer_settings).toBeUndefined();
      }
      expect(stubs.started()).toEqual([]);
    });
  });
});

describe("claim", () => {
  test("claims a planned document from a detached worktree at the tip and writes the claim into its frontmatter", () => {
    const remoteDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-remote-")));
    made.push(remoteDir);
    const remote = join(remoteDir, "r.git");
    git(remoteDir, "init", "-q", "--bare", "-b", "main", remote);
    const { root } = repo({ "docs/specs/f.md": `---\nstatus: planned\nstatus_description: "Accepted."\nissue: null\ngoal: "g"\ncovers: []\n---\n# F\n` });
    git(root, "remote", "add", "origin", remote); git(root, "push", "-q", "origin", "main");
    const host = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-host-"))), "wt");
    made.push(dirname(host));
    git(root, "worktree", "add", "-q", "--detach", host, "origin/main");
    const run = cli("claim", "--repo", host, "--document", "docs/specs/f.md", "--feature-branch", "feat/f", "--default-branch", "main",
      "--status-description", "Claimed on feat/f.", "--message", "docs(specs): claim f [skip ci]");
    expect(run.json).toMatchObject({ status: "claimed", branch: "feat/f" });
    expect(git(host, "show", "HEAD:docs/specs/f.md")).toContain("status: in-progress\nstatus_description: \"Claimed on feat/f.\"\nissue: null\nbranch: feat/f\n");
    expect(git(remote, "log", "-1", "--format=%s", "main")).toBe("docs(specs): claim f [skip ci]");
  });
});

describe("claiming an unusual frontmatter", () => {
  const field = { goal: "goal: \"g\"\n", covers: "covers:\n  - src/\n" };
  function attempt(front: string, branch = "feat/new", prepare: (root: string, remote: string) => void = () => {}) {
    const remoteDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-remote-")));
    made.push(remoteDir);
    const remote = join(remoteDir, "r.git"), text = `---\n${front}---\n# F\n`;
    git(remoteDir, "init", "-q", "--bare", "-b", "main", remote);
    const { root } = repo({ "docs/specs/f.md": text });
    git(root, "remote", "add", "origin", remote); git(root, "push", "-q", "origin", "main");
    prepare(root, remote);
    const tip = git(remote, "rev-parse", "main");
    const run = cli("claim", "--repo", root, "--document", "docs/specs/f.md", "--feature-branch", branch, "--default-branch", "main",
      "--status-description", "Claimed: on feat/new.", "--message", "docs(specs): claim f");
    const claimed = readFileSync(join(root, "docs/specs/f.md"), "utf8");
    return { run, root, text, claimed, moved: git(remote, "rev-parse", "main") !== tip, status: git(root, "status", "--porcelain") };
  }
  const refusedUntouched = (result: ReturnType<typeof attempt>, reason: string) => {
    expect([result.run.code, result.run.json.status]).toEqual([3, "refused"]);
    expect(result.run.json.reason).toContain(reason);
    expect([result.claimed, result.moved, result.status]).toEqual([result.text, false, ""]);
  };
  const rest = `${field.goal}${field.covers}`, said = 'status_description: "Claimed: on feat/new."\n';

  // Each claimed frontmatter is given in full, so a lost or changed line anywhere shows.
  const accepted: Record<string, [string, string]> = {
    "an issue without a value": [`status: planned\nstatus_description: "x"\nissue:\n${rest}`, `status: in-progress\n${said}branch: feat/new\nissue:\n${rest}`],
    "a quoted status": [`status: "planned"\nstatus_description: 'it''s x'\nissue: null\n${rest}`, `status: in-progress\n${said}issue: null\nbranch: feat/new\n${rest}`],
    "a # inside the description": [`status: planned\nstatus_description: "x # not a comment"\nissue: null\n${rest}`, `status: in-progress\n${said}issue: null\nbranch: feat/new\n${rest}`],
    "a plain description": [`status: planned\nstatus_description: Accepted at a:b, built next.\nissue: null\n${rest}`, `status: in-progress\n${said}issue: null\nbranch: feat/new\n${rest}`],
    "an issue followed by a blank line": [`status: planned\nstatus_description: (waiting)\nissue: a\n\n  b\n${rest}`, `status: in-progress\n${said}branch: feat/new\nissue: a\n\n  b\n${rest}`],
    "an empty quoted branch": [`status: planned\nstatus_description: "x"\nissue: null\nbranch: ""\n${rest}`, `status: in-progress\n${said}issue: null\nbranch: feat/new\n${rest}`],
    "other quoted fields with quotes and comments": [`status: planned\nstatus_description: "x"\nissue: null\nnote: "say \\"hi\\"" # why\nother: 'it''s' \n${rest}`, `status: in-progress\n${said}issue: null\nbranch: feat/new\nnote: "say \\"hi\\"" # why\nother: 'it''s' \n${rest}`],
    "an empty branch field": [`status: planned\nstatus_description: "x"\nissue: null\nbranch:\n${rest}`, `status: in-progress\n${said}issue: null\nbranch: feat/new\n${rest}`],
    "the same branch already named": [`status: planned\nstatus_description: "x"\nissue: null\nbranch: feat/new\n${rest}`, `status: in-progress\n${said}issue: null\nbranch: feat/new\n${rest}`],
    "comments and folded values in other fields": [`status: planned\n# keep\nstatus_description: "x"\nissue: >\n  a # b\n\n  c\n${rest}`, `status: in-progress\n# keep\n${said}branch: feat/new\nissue: >\n  a # b\n\n  c\n${rest}`],
  };
  for (const [name, [front, after]] of Object.entries(accepted)) test(`${name} is claimed and every other line stays`, () => {
    const result = attempt(front);
    expect(result.run.json).toMatchObject({ status: "claimed" });
    expect(result.claimed).toBe(`---\n${after}---\n# F\n`);
  });

  const refused: Record<string, [string, string]> = {
    "another branch already named": [`status: planned\nstatus_description: "x"\nissue: null\nbranch: feat/old\n${rest}`, "line 5"],
    "a status that is not planned": [`status: draft\nstatus_description: "x"\nissue: null\n${rest}`, "not a planned feature document"],
    "a quoted key": [`"status": planned\nstatus_description: "x"\nissue: null\n${rest}`, "line 2"],
    "an escaped second branch key": [`status: planned\nstatus_description: "x"\nbranch: feat/new\n"br\\u0061nch": feat/new\n${rest}`, "line 5"],
    "an anchored second branch key": [`status: planned\nstatus_description: "x"\nbranch: feat/new\n&a branch: feat/new\n${rest}`, "line 5"],
    "a folded description": [`status: planned\nstatus_description: >\n  Accepted.\nissue: null\n${rest}`, "line 3"],
    "a description quoted over two lines": [`status: planned\nstatus_description: "first\n  second" # note\nissue: null\n${rest}`, "line 3"],
    "a plain description over two lines": [`status: planned\nstatus_description: first\n\n  second\nissue: null\n${rest}`, "line 3"],
    "a comment on the status": [`status: planned # accepted\nstatus_description: "x"\nissue: null\n${rest}`, "line 2"],
    "a comment under the description": [`status: planned\nstatus_description: "x"\n  # keep\nissue: null\n${rest}`, "line 3"],
    "a description below a comment": [`status: planned\nstatus_description:\n# note\n  Accepted by owner.\nissue: null\n${rest}`, "line 3"],
    "a branch below a comment": [`status: planned\nstatus_description: "x"\nbranch:\n# note\n  feat/old\n${rest}`, "line 4"],
    "a branch named null": [`status: planned\nstatus_description: "x"\nbranch: "null"\n${rest}`, "line 4"],
    "a quoted text that holds a field name at the start of a line": [`status: planned\nstatus_description: "x"\ngoal: "one\nbranch: feat/new\nend"\n${field.covers}`, "line 4"],
    "a field given twice": [`status: planned\nstatus_description: "x"\nbranch: feat/new\nbranch : feat/new\n${rest}`, "branch stands twice"],
    "a control character": [`status: planned\nstatus_description: "x"\nissue: null\ngoal: "a\x01b"\n${field.covers}`, "control character"],
    "CRLF line ends": [`status: planned\r\nstatus_description: "x"\r\n${rest}`, "CRLF"],
  };
  for (const [name, [front, reason]] of Object.entries(refused)) test(`${name} is refused before anything is written`, () => refusedUntouched(attempt(front), reason));

  const simple = `status: planned\nstatus_description: "x"\nissue: null\n${rest}`;
  for (const branch of ["feat/..bad", "feat bad", "feat/x.lock", "@{-1}"]) test(`the branch ${branch} is refused and nothing is pushed`, () =>
    refusedUntouched(attempt(simple, branch), "not a valid branch name"));
  test("the default branch is refused as a feature branch", () => refusedUntouched(attempt(simple, "main"), "already exists"));
  for (const [existing, wanted] of [["feat", "feat/x"], ["feat/x/y", "feat/x"], ["feat", "FEAT/x"], ["feat/x", "Feat/X"], ["feat/x", "feat/x"], ["foo/refs/heads/bar", "foo/refs/heads/bar"], ["foo/refs/heads/bar", "foo/refs/heads/bar/baz"]] as const) {
    test(`${wanted} is refused beside the local branch ${existing}`, () =>
      refusedUntouched(attempt(simple, wanted, root => { git(root, "branch", existing); }), existing));
    test(`${wanted} is refused beside ${existing}, which only origin has`, () =>
      refusedUntouched(attempt(simple, wanted, (root, remote) => { git(remote, "branch", existing); }), existing));
  }
  test("a branch named like the end of an existing one is claimed", () =>
    expect(attempt(simple, "bar", root => { git(root, "branch", "foo/refs/heads/bar"); }).run.json).toMatchObject({ status: "claimed", branch: "bar" }));
  for (const branch of ["true", "No", "null"]) test(`the branch ${branch} is written as text`, () => {
    const result = attempt(simple, branch);
    expect(result.run.json).toMatchObject({ status: "claimed", branch });
    expect(result.claimed).toContain(`\nbranch: "${branch}"\n`);
  });
});

describe("implementation dispatch", () => {
  test("the implementation reviewer's prompt names the private clone it runs in", () => {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-impl-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh");
    writeFileSync(stub, `#!/bin/bash\nprompt="$2"; commit=$(grep -o 'Commit: [0-9a-f]*' <<<"$prompt" | cut -d' ' -f2)\ngrep -q 'Repository directory: the current directory, a private clone of the reviewed commit' <<<"$prompt" || exit 9\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  implementation_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });
    const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "implementation", "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
    expect(run, run.stderr).toMatchObject({ code: 0, json: { status: "ready" } });
  });
});

// A second implementation review re-checks named criteria since the fix (docs/specs/criterion-verdict-review.md, AC-09).
describe("implementation re-check", () => {
  const input = { repository: "r", document: "docs/specs/f.md", commit: "c", kind: "implementation", docsRevision: "x", binary: "b", pluginPin: "p" };
  test("asks the reviewer to print the document or its diff", async () => {
    const { reviewPrompt } = await import("../../../plugins/vh-adlc/scripts/loop/cli");
    expect(reviewPrompt(input)).toContain("Read the document itself, or in a repeated review its diff, with a command that prints it.");
  });

  test("reviewPrompt names the criteria and the commit the re-check starts from, and nothing without one", async () => {
    const { reviewPrompt } = await import("../../../plugins/vh-adlc/scripts/loop/cli");
    const prompt = reviewPrompt({ ...input, recheck: { criteria: ["AC-02", "AC-05"], since: "abc1234" } });
    expect(prompt).toContain("- Re-check: AC-02, AC-05, changed since abc1234");
    expect(reviewPrompt(input)).not.toContain("- Re-check:");
  });

  test("the reviewer can diff the re-check base after an amend", () => {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-recheck-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh"), seen = join(stubDir, "prompt.txt");
    writeFileSync(stub, `#!/bin/bash
set -e
commit=$(sed -n 's/^- Commit: //p' <<<"$2")
since=$(sed -n 's/^- Re-check: AC-03, changed since //p' <<<"$2")
test -n "$since"
git diff "$since" "$commit" -- docs/specs/f.md > "${seen}"
printf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"
`);
    chmodSync(stub, 0o700);
    const { root, commit: since } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  implementation_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });
    writeFileSync(join(root, "docs/specs/f.md"), "# Revised feature\n");
    git(root, "commit", "-qam", "amended", "--amend");
    const commit = git(root, "rev-parse", "HEAD");
    const args = ["review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "implementation",
      "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def", "--recheck", "AC-03", "--since"];
    const run = cliWith(STUB.env, ...args, since.slice(0, 12));
    expect(run, run.stderr).toMatchObject({ code: 0, json: { status: "ready" } });
    expect(readFileSync(seen, "utf8")).toContain("+# Revised feature");

    rmSync(seen);
    const missing = cliWith(STUB.env, ...args, "0".repeat(since.length));
    expect(missing, missing.stderr).toMatchObject({ code: 3, json: { status: "pending", reason: expect.stringContaining("re-check base") } });
    expect(existsSync(seen)).toBe(false);
  });
});

describe("maintenance review", () => {
  const RECORD = "docs/internal/maintenance/fix.md";
  function setup(route: (stub: string) => string, extra: Record<string, string> = {}) {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-maintenance-")));
    made.push(dir);
    const stub = join(dir, "reviewer.sh"), seen = join(dir, "prompt.txt");
    writeFileSync(stub, `#!/bin/bash\nprintf '%s' "$2" > ${seen}\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$(git rev-parse HEAD)"\n`);
    chmodSync(stub, 0o700);
    return { stub, seen, ...repo({ [RECORD]: "# Maintenance: fix\n", ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n${route(stub)}`, ...extra }) };
  }
  const command = (role: string) => (stub: string) => `  ${role}:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n`;
  const review = (root: string, commit: string, ...more: string[]) => cliWith(STUB.env, "review", "--repo", root, "--document", RECORD, "--commit", commit, "--kind", "maintenance",
    "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def", ...more);

  test("prints the host route and starts nothing when only the implementation reviewer has a command route", () => {
    const { root, commit, seen } = setup(command("implementation_reviewer"));
    const { code, json } = review(root, commit);
    expect({ code, json }).toEqual({ code: 0, json: { status: "host", role: "maintenance_reviewer", route: "host", reviewer_settings: LOCAL_MAIN } });
    expect(existsSync(seen)).toBe(false);
  });
  test("gives the configured CLI the maintenance instructions and each dispatch value, and nothing for feature reviews", () => {
    const { root, commit, seen } = setup(stub => `${command("maintenance_reviewer")(stub)}instruction_files: [AGENTS.md]\nlenses:\n  - name: spec-lens\n    check: c\n    severity: nit\n`, { "AGENTS.md": "rules\n" });
    expect(review(root, commit, "--outcome", "Fix the greeting.").json).toMatchObject({ role: "maintenance_reviewer", status: "ready", target: commit, records: "NO FINDINGS\n" });
    const prompt = readFileSync(seen, "utf8"), references = resolve(import.meta.dir, "../../../plugins/vh-adlc/references");
    expect(prompt).toContain(readFileSync(join(references, "maintenance-review.md"), "utf8").trim());
    for (const value of [`Maintenance record: ${RECORD}`, `Commit: ${commit}`, "Authorized outcome: Fix the greeting.", `Conventions source: ${sourceName("abc")}`, references, `TARGET: ${commit}`, "PAGE NOT CACHED: <page>", "AGENTS.md"])
      expect(prompt).toContain(value);
    for (const other of ["# vh-adlc reviewer", "spec-lens", "- Scope:", "- Review kind:"]) expect(prompt).not.toContain(other);
  });
  test("a reply ready to store leaves no second copy behind", () => {
    const { root, commit } = setup(command("maintenance_reviewer")), { json } = review(root, commit, "--outcome", "Fix the greeting.");
    expect(json).toMatchObject({ status: "ready", records: "NO FINDINGS\n" });
    expect(Object.keys(json).filter(key => key.startsWith("records_"))).toEqual([]);
  });
  const host = "  maintenance_reviewer:\n    route: host\n    model: opus\n";
  test.each([
    ["the command route it was told", command("maintenance_reviewer"), ["command", "gpt-6.1-sol"], 0, "ready"],
    ["a command route instead of the host", command("maintenance_reviewer"), ["host"], 3, "pending"],
    ["another model on the command route", command("maintenance_reviewer"), ["command", "gpt-6.2-sol"], 3, "pending"],
    ["the host route it was told", () => host, ["host", "opus"], 0, "host"],
    ["the host instead of a command route", () => host, ["command", "opus"], 3, "pending"],
    ["a host model it was not told", () => host, ["host"], 3, "pending"],
  ] as const)("compares the route with the caller's: %s", (_, route, [kind, model], code, status) => {
    const { root, commit, seen } = setup(route), run = review(root, commit, "--outcome", "Fix it.", "--expected-route", kind, ...(model ? ["--expected-model", model] : []));
    expect([run.code, run.json.status]).toEqual([code, status]);
    if (status === "pending") expect(run.json.reason).toStartWith("the reviewer's route changed after the caller read it: ");
    expect(existsSync(seen)).toBe(status === "ready");
  });
  test("refuses an expected route it can't compare", () => {
    const { root, commit, seen } = setup(command("maintenance_reviewer"));
    for (const more of [["--expected-route", "codex"], ["--expected-model", "gpt-6.1-sol"]])
      expect(review(root, commit, "--outcome", "Fix it.", ...more)).toMatchObject({ code: 2, json: { status: "error", reason: expect.stringContaining("--expected-route") } });
    expect(existsSync(seen)).toBe(false);
  });
  test("starts nothing without an authorized outcome", () => {
    const { root, commit, seen } = setup(command("maintenance_reviewer"));
    for (const more of [[], ["--outcome", " "]]) expect(review(root, commit, ...more)).toMatchObject({ code: 2, json: { status: "error", reason: "missing --outcome" } });
    expect(existsSync(seen)).toBe(false);
  });
});

describe("recorded procedure rungs", () => {
  test("a procedure rung's recorded result at the head counts through the CLI", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": "schema_version: 1\nverification_rungs:\n  - name: unit\n    when: always\n    command: \"true\"\n  - name: browser\n    when: always\n    procedure: Record the browser pass.\n" });
    const without = cli("rungs", "--repo", root, "--base", "main", "--run", "true");
    expect(without.json).toMatchObject({ advance: false, blocking: ["browser"] });
    const withRecord = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=passed:summary table recorded");
    expect(withRecord.json).toMatchObject({ advance: true, blocking: [] });
    const failed = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=failed:page broke");
    expect(failed.json).toMatchObject({ advance: false, blocking: ["browser"] });
  });
  const two = "schema_version: 1\nverification_rungs:\n  - name: browser\n    when: always\n    procedure: Record the browser pass.\n  - name: live-slot\n    when: always\n    procedure: Record the live slot pass.\n";
  const reasons = (json: { results: { name: string; reason: string }[] }) => Object.fromEntries(json.results.map(r => [r.name, r.reason]));

  test("every --record flag counts, not only the last", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": two });
    const run = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=passed:table recorded", "--record", "live-slot=passed:slot 4 clean");
    expect(run.json).toMatchObject({ advance: true, blocking: [] });
  });

  test("records joined with semicolons still split, and a semicolon inside a record's text stays in it", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": two });
    const run = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=passed:Chromium; Firefox both clean;live-slot=passed:slot 4");
    expect(run.json).toMatchObject({ advance: true, blocking: [] });
    expect(reasons(run.json)).toEqual({ browser: "recorded: Chromium; Firefox both clean", "live-slot": "recorded: slot 4" });
  });
});

describe("rung stages", () => {
  // A cheap task rung and an expensive completion-only rung that leaves a marker when it runs and then fails.
  function staged() {
    const marker = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-marker-"))), "heavy-ran");
    made.push(dirname(marker));
    const { root } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nverification_rungs:\n  - name: unit\n    when: always\n    command: "true"\n  - name: heavy\n    when: always\n    stages: [completion]\n    command: "touch '${marker}'; exit 1"\n` });
    return { root, marker };
  }
  type Result = { name: string; state: string; reason: string };

  test("the task stage runs only task rungs and holds a completion-only rung back without running it", () => {
    const { root, marker } = staged();
    const run = cli("rungs", "--repo", root, "--base", "main", "--stage", "task", "--run", "true");
    expect(run.code).toBe(0);
    expect(existsSync(marker)).toBe(false);
    expect(run.json).toMatchObject({ stage: "task", deferred: ["heavy"], advance: true, blocking: [] });
    const heavy = (run.json.results as Result[]).find(result => result.name === "heavy")!;
    expect(heavy.state).toBe("not run");
    expect(heavy.reason).toContain("completion stage");
  });

  test("the task-stage lookup without --run reports the deferred rungs and runs nothing", () => {
    const { root, marker } = staged();
    const run = cli("rungs", "--repo", root, "--base", "main", "--stage", "task");
    expect(run.code).toBe(3);
    expect(existsSync(marker)).toBe(false);
    expect(run.json).toMatchObject({ stage: "task", deferred: ["heavy"], advance: false, blocking: ["unit"] });
  });

  for (const flags of [["--stage", "completion"], []])
    test(`the completion stage${flags.length ? "" : ", the default without --stage,"} runs every applicable rung and a failing completion-only rung blocks`, () => {
      const { root, marker } = staged();
      const run = cli("rungs", "--repo", root, "--base", "main", ...flags, "--run", "true");
      expect(run.code).toBe(3);
      expect(existsSync(marker)).toBe(true);
      expect(run.json).toMatchObject({ stage: "completion", deferred: [], advance: false });
      expect(run.json.blocking).toContain("heavy");
    });

  test("an unknown stage, or the task stage after a merge, is refused before any rung runs", () => {
    const marker = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-marker-"))), "probe-ran");
    made.push(dirname(marker));
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nverification_rungs:\n  - name: probe\n    when: always\n    command: "touch '${marker}'"\n` });
    for (const args of [["--base", "main", "--stage", "push"], ["--merge", commit, "--stage", "task"]]) {
      const run = cli("rungs", "--repo", root, ...args, "--run", "true");
      expect(run.code).toBe(2);
      expect(run.json.status).toBe("error");
      expect(existsSync(marker)).toBe(false);
    }
  });

  test("settings without stages give today's applicable rungs, results and verdict at either stage", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": "schema_version: 1\nverification_rungs:\n  - name: verify\n    when: always\n    command: \"echo 'passed 5 failed 0 skipped 0'\"\n    skipped_pattern: \"^skipped: (.+)$\"\n  - name: integration\n    when: { paths: [\"backend/**\", \"core/**\"] }\n    command: \"true\"\n  - name: kind\n    when: { paths: [\"e2e/**\"] }\n    command: \"true\"\n", "backend/app.go": "package app\n" });
    git(root, "switch", "-q", "-c", "feat/x");
    writeFileSync(join(root, "backend/app.go"), "package app\n// changed\n");
    git(root, "commit", "-q", "-am", "backend change");
    // Written down from the plugin before stages existed.
    const today = {
      applicable: ["verify", "integration"],
      results: [
        { name: "verify", state: "passed", reason: "exit 0" },
        { name: "integration", state: "passed", reason: "exit 0" },
        { name: "kind", state: "not run", reason: "its path condition does not hold for this feature (e2e/**)" },
      ],
      advance: true, blocking: [],
    };
    for (const flags of [["--stage", "task"], ["--stage", "completion"], []]) {
      const run = cli("rungs", "--repo", root, "--base", "main", ...flags, "--run", "true");
      expect(run.code).toBe(0);
      expect({ applicable: run.json.applicable, results: (run.json.results as Result[]).map(({ name, state, reason }) => ({ name, state, reason })),
        advance: run.json.advance, blocking: run.json.blocking }).toEqual(today);
    }
  });
});
