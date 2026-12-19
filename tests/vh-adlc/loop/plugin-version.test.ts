// The loop context reports the running plugin version, and a stale session when the host's install
// record names a different vh-adlc version (a session keeps the plugin it started with).
import { afterAll, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CLI = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");
const RUNNING = JSON.parse(readFileSync(resolve(import.meta.dir, "../../../plugins/vh-adlc/plugin.json"), "utf8")).version as string;
const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

const PLUGIN = resolve(import.meta.dir, "../../../plugins/vh-adlc");
const ran: string[] = [];

function platform(): string {
  return `${process.platform === "darwin" ? "darwin" : "linux"}_${process.arch === "arm64" ? "arm64" : "amd64"}`;
}

// pathBinary is the version a fake vh-adlc on PATH reports; each run of it is recorded in `ran`.
// pinned copies the plugin with a lock that pins that fake's digest, which makes it the locked binary.
function context(record?: string | ((dir: string) => string), pathBinary?: string, pinned = false,
  session: Record<string, string> = { CLAUDECODE: "1" }) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-plugin-"))); made.push(dir);
  Bun.spawnSync(["git", "init", "-q", "-b", "main"], { cwd: dir });
  const config = join(dir, "claude");
  if (record !== undefined) { mkdirSync(join(config, "plugins"), { recursive: true }); writeFileSync(join(config, "plugins", "installed_plugins.json"), typeof record === "function" ? record(dir) : record); }
  const bin = join(dir, "bin"); mkdirSync(bin);
  const marker = join(dir, "path-binary-ran");
  const fake = `#!/bin/sh\necho ran >> "${marker}"\necho "vh-adlc ${pathBinary}"\n`;
  if (pathBinary !== undefined) { writeFileSync(join(bin, "vh-adlc"), fake); chmodSync(join(bin, "vh-adlc"), 0o755); }
  let cli = CLI;
  if (pinned) {
    const copy = join(dir, "plugin"); cpSync(PLUGIN, copy, { recursive: true });
    const lock = JSON.parse(readFileSync(join(copy, "vh-adlc.lock.json"), "utf8"));
    lock.version = pathBinary;
    lock.assets[platform()].binary_sha256 = createHash("sha256").update(fake).digest("hex");
    writeFileSync(join(copy, "vh-adlc.lock.json"), `${JSON.stringify(lock, null, 2)}\n`);
    cli = join(copy, "scripts", "loop", "cli.ts");
  }
  // PATH holds only the fixture's bin and the system directories, so a real vh-adlc elsewhere does not leak in.
  const run = Bun.spawnSync([process.execPath, cli, "context", "--repo", dir], { stdout: "pipe", stderr: "pipe",
    env: { ...process.env, PATH: `${bin}:/usr/bin:/bin`, CLAUDE_CONFIG_DIR: config, XDG_CONFIG_HOME: join(dir, "xdg"),
      CODEX_THREAD_ID: "", CODEX_SESSION_ID: "", CLAUDECODE: "", CLAUDE_CODE_SESSION_ID: "",
      ANTIGRAVITY_AGENT: "", ANTIGRAVITY_CONVERSATION_ID: "", ...session } });
  if (existsSync(marker)) ran.push(marker);
  return JSON.parse(run.stdout.toString()).plugin;
}
const record = (version: string) => JSON.stringify({ version: 2, plugins: { "vh-adlc@vhco-tools": [{ scope: "user", version }] } });

test("a session on the installed plugin version is not stale", () => {
  expect(context(record(RUNNING))).toEqual({ running: RUNNING, installed: RUNNING, stale: false });
});

test("a session older than the installed plugin is reported stale with the restart it needs", () => {
  const plugin = context(record("99.0.0"));
  expect(plugin).toMatchObject({ running: RUNNING, installed: "99.0.0", stale: true });
  expect(plugin.warning).toContain("restart");
});

test("without an install record the running version is reported and nothing is called stale", () => {
  expect(context()).toEqual({ running: RUNNING, stale: false });
});

test.each(["CODEX_THREAD_ID", "CODEX_SESSION_ID"])("Codex identified by %s ignores Claude's install record", marker => {
  expect(context(record("0.34.0"), undefined, false, { [marker]: "codex-test-session" }))
    .toEqual({ running: RUNNING, stale: false });
});

test("Codex launched from Claude Code ignores the inherited Claude install record", () => {
  const session = { CODEX_THREAD_ID: "codex-test-session", CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: "parent-claude-session" };
  expect(context(record("0.34.0"), undefined, false, session)).toEqual({ running: RUNNING, stale: false });
});

test.each([
  ["ANTIGRAVITY_AGENT", "1"],
  ["ANTIGRAVITY_CONVERSATION_ID", "ag-test-conversation"],
])("Antigravity identified by %s ignores Claude's install record", (marker, value) => {
  expect(context(record("0.34.0"), undefined, false, { [marker]: value }))
    .toEqual({ running: RUNNING, stale: false });
});

test.each([
  ["ANTIGRAVITY_AGENT", "1"],
  ["ANTIGRAVITY_CONVERSATION_ID", "ag-test-conversation"],
])("Antigravity (%s) launched with inherited Claude markers ignores Claude's install record", (marker, value) => {
  const session = { [marker]: value, CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: "parent-claude-session" };
  expect(context(record("0.34.0"), undefined, false, session)).toEqual({ running: RUNNING, stale: false });
});

test("an unknown or generic host with no session markers ignores Claude's install record", () => {
  expect(context(record("0.34.0"), undefined, false, {})).toEqual({ running: RUNNING, stale: false });
});

const LOCKED = JSON.parse(readFileSync(resolve(import.meta.dir, "../../../plugins/vh-adlc/vh-adlc.lock.json"), "utf8")).version as string;

// The PATH binary is identified by its digest and never run: running an unverified vh-adlc to ask its
// version once let a wrapper that calls ensure-vh-adlc.sh recurse until the host ran out of memory.
test.each(["0.19.0", LOCKED])("an unverified vh-adlc on PATH reporting %s is not run and is reported, so operations use the locked binary", reported => {
  ran.length = 0;
  const plugin = context(record(RUNNING), reported);
  expect(ran).toEqual([]);
  expect(plugin).toMatchObject({ stale: false, path_binary: "unverified", locked_binary: LOCKED });
  expect(plugin.binary_warning).toContain("ensure-vh-adlc.sh");
});

test("a vh-adlc on PATH with the locked digest raises no binary warning and is not run", () => {
  ran.length = 0;
  const plugin = context(record(RUNNING), "9.9.9", true);
  expect(ran).toEqual([]);
  expect(plugin).toMatchObject({ stale: false, path_binary: "9.9.9", locked_binary: "9.9.9" });
  expect(plugin.binary_warning).toBeUndefined();
});

test("a project-scope install for another checkout listed first does not make this session stale", () => {
  const twoScopes = JSON.stringify({ version: 2, plugins: { "vh-adlc@vhco-tools": [
    { scope: "project", version: "0.0.1", projectPath: "/tmp/some-other-checkout" }, { scope: "user", version: RUNNING }] } });
  expect(context(twoScopes)).toMatchObject({ running: RUNNING, installed: RUNNING, stale: false });
});

test("a project-scope install for this repository wins over the user install", () => {
  const forThisRepo = (dir: string) => JSON.stringify({ version: 2, plugins: { "vh-adlc@vhco-tools": [
    { scope: "user", version: RUNNING }, { scope: "project", version: "99.0.0", projectPath: dir }] } });
  expect(context(forThisRepo)).toMatchObject({ installed: "99.0.0", stale: true });
});
