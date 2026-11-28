// The AC-05 runner for owner asks (docs/specs/owner-ask-links.md): its output guards, token-file check and
// scan-only mode, exercised without a real token, a session or either CLI on PATH.
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const RUNNER = resolve(import.meta.dir, "owner-asks-live.sh");
const CHECKOUT = resolve(import.meta.dir, "../../..");
const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), "owner-asks-live-test-"));
  made.push(dir);
  return dir;
}

// A PATH holding only the tools the runner's refusal paths and scan use, so neither `claude` nor `codex` is found.
function toolPath(): string {
  const bin = join(scratch(), "bin");
  mkdirSync(bin);
  for (const tool of ["git", "mktemp", "grep", "find", "ls", "dirname", "cat", "tr", "mkdir", "rm", "env"]) {
    const found = Bun.which(tool);
    if (found) symlinkSync(found, join(bin, tool));
  }
  return bin;
}

const FAKE_TOKEN = "fake-test-token-0123456789abcdef";

function setup(token: boolean) {
  const home = join(scratch(), "home");
  const tmp = join(scratch(), "tmp");
  mkdirSync(tmp, { recursive: true });
  if (token) {
    mkdirSync(join(home, ".config", "vh-adlc"), { recursive: true });
    writeFileSync(join(home, ".config", "vh-adlc", "claude-token"), `${FAKE_TOKEN}\n`);
  } else mkdirSync(home, { recursive: true });
  const env = { PATH: toolPath(), HOME: home, TMPDIR: tmp, LANG: "C" };
  const run = (...args: string[]) => {
    const result = Bun.spawnSync([Bun.which("bash")!, RUNNER, ...args], { env, stdout: "pipe", stderr: "pipe" });
    return { code: result.exitCode, out: result.stdout.toString() + result.stderr.toString() };
  };
  return { home, tmp, run };
}

describe("owner-asks live runner", () => {
  test("refuses a non-empty output folder and leaves its file untouched, before the token check", () => {
    const { run, tmp } = setup(true);
    const out = join(scratch(), "out");
    mkdirSync(out);
    writeFileSync(join(out, "keep.txt"), "mine\n");
    const result = run(CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("not empty");
    expect(result.out).not.toContain("claude-token");
    expect(readFileSync(join(out, "keep.txt"), "utf8")).toBe("mine\n");
    expect(readdirSync(out)).toEqual(["keep.txt"]);
    expect(readdirSync(tmp)).toEqual([]);
  });

  test("refuses an empty output folder inside a Git work tree and leaves it untouched", () => {
    const { run, tmp } = setup(true);
    const repo = scratch();
    expect(Bun.spawnSync(["git", "init", "-q", repo]).exitCode).toBe(0);
    const out = join(repo, "evidence");
    mkdirSync(out);
    const result = run(CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("Git work tree");
    expect(result.out).not.toContain("claude-token");
    expect(readdirSync(out)).toEqual([]);
    expect(readdirSync(tmp)).toEqual([]);
  });

  test("refuses an output path inside the candidate checkout even when it does not exist yet", () => {
    const { run } = setup(true);
    const out = join(CHECKOUT, "docs", "internal", "evidence", "owner-asks-live-test-never");
    const result = run(CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("Git work tree");
    expect(existsSync(out)).toBe(false);
  });

  test("stops before any profile when the token file is missing, naming the file", () => {
    const { run, tmp, home } = setup(false);
    const out = join(scratch(), "out");
    const result = run(CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain(join(home, ".config", "vh-adlc", "claude-token"));
    expect(readdirSync(tmp)).toEqual([]);
  });

  test("--scan names a file holding an sk-ant- string without printing it, and leaves the files in place", () => {
    const { run } = setup(false);
    const dir = scratch();
    const planted = "sk-ant-plantedvalue0123456789";
    writeFileSync(join(dir, "transcript.txt"), `before ${planted} after\n`);
    writeFileSync(join(dir, "clean.txt"), "nothing here\n");
    const result = run("--scan", dir);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("transcript.txt");
    expect(result.out).not.toContain(planted);
    expect(readdirSync(dir).sort()).toEqual(["clean.txt", "transcript.txt"]);
    expect(readFileSync(join(dir, "transcript.txt"), "utf8")).toContain(planted);
  });

  test("--scan finds the token file's own value, and passes a clean folder", () => {
    const { run } = setup(true);
    const dir = scratch();
    writeFileSync(join(dir, "log.txt"), `x ${FAKE_TOKEN} y\n`);
    const hit = run("--scan", dir);
    expect(hit.code).not.toBe(0);
    expect(hit.out).toContain("log.txt");
    expect(hit.out).not.toContain(FAKE_TOKEN);
    expect(existsSync(join(dir, "log.txt"))).toBe(true);
    const clean = scratch();
    writeFileSync(join(clean, "ok.txt"), "fine\n");
    expect(run("--scan", clean).code).toBe(0);
  });

  test("the fixture holds an AGENTS.md with the feature root and docs pin, and a feature document", () => {
    const fixtures = resolve(import.meta.dir, "fixtures", "owner-asks");
    const agents = readFileSync(join(fixtures, "AGENTS.md"), "utf8");
    expect(agents).toContain("Feature documents: docs/specs/");
    const pin = readFileSync(join(CHECKOUT, "AGENTS.md"), "utf8").match(/https:\/\/github\.com\/vhco-pro\/docs\/blob\/[0-9a-f]{40}\/AGENTS\.md/)![0];
    expect(agents).toContain(pin);
    expect(existsSync(join(fixtures, "docs", "specs", "owner-asks-fixture.md"))).toBe(true);
    expect(dirname(RUNNER)).toBe(resolve(import.meta.dir));
  });
});
