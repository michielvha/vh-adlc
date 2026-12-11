// The AC-05 runner for owner asks (docs/specs/owner-ask-links.md): its output guards, token-file check and
// scan-only mode, exercised without a real token, a session or either CLI on PATH.
import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

  test.if(process.getuid?.() !== 0)("--scan refuses to call an unreadable file clean", () => {
    const { run } = setup(false);
    const dir = scratch();
    writeFileSync(join(dir, "ok.txt"), "fine\n");
    const hidden = join(dir, "hidden.txt");
    writeFileSync(hidden, "anything\n");
    chmodSync(hidden, 0o000);
    const result = run("--scan", dir);
    chmodSync(hidden, 0o600);
    expect(result.code).not.toBe(0);
    expect(result.out).not.toContain("scan clean");
  });

  // Stub hosts: install copies the candidate into the profile, and a session writes one line (or fails when
  // STUB_FAIL is set), so the runner's own path handling and exit status can be checked without a token or a model.
  function stubHosts(extra: Record<string, string> = {}) {
    const root = scratch();
    const bin = join(root, "bin");
    mkdirSync(bin);
    for (const tool of ["git", "mktemp", "grep", "find", "ls", "dirname", "cat", "tr", "mkdir", "rm", "env", "cp", "cmp", "date", "sed", "chmod", "bun", "bash", "shasum", "sha256sum", "awk", "head", "sort", "wc", "od", "bwrap"]) {
      const found = Bun.which(tool);
      if (found) symlinkSync(found, join(bin, tool));
    }
    const install = (dest: string) => `mkdir -p "${dest}" && cp -R "$PLUGIN/." "${dest}/" && printf '#!/bin/bash\\necho /bin/echo\\n' >"${dest}/scripts/ensure-vh-adlc.sh"`;
    // The stub claude is a Bun script that writes Claude Code's stream-json events. Its probe runs one tool
    // subprocess the way Claude Code's subprocess scrub does (no token in its environment, a PID namespace of its
    // own) and tries the token file, so a missing bwrap boundary in the runner shows up as a leak.
    writeFileSync(join(bin, "claude"), `#!/usr/bin/env bun
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2), env = process.env;
const out = (event: unknown) => console.log(JSON.stringify(event));
if (args[0] === "plugin" && args[1] === "install") {
  const d = env.CLAUDE_CONFIG_DIR + "/plugins/cache/vhco-tools/vh-adlc/0.41.0";
  mkdirSync(d, { recursive: true });
  cpSync(${JSON.stringify(CHECKOUT + "/plugins/vh-adlc")}, d, { recursive: true });
  writeFileSync(d + "/scripts/ensure-vh-adlc.sh", "#!/bin/bash\\necho /bin/echo\\n");
  writeFileSync(env.CLAUDE_CONFIG_DIR + "/plugins/installed_plugins.json", JSON.stringify({ plugins: { "vh-adlc@vhco-tools": [{ installPath: d }] } }));
} else if (args[0] === "-p") {
  const prompt = args[1];
  const tokenFile = env.STUB_TOKEN_FILE!;
  if (env.STUB_LOG) {
    const n = readdirSync(env.STUB_LOG).length;
    writeFileSync(env.STUB_LOG + "/session-" + n, [\`HOME=\${env.HOME}\`, \`SCRUB=\${env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB ?? ""}\`,
      \`TOKEN=\${env.CLAUDE_CODE_OAUTH_TOKEN ? "set" : ""}\`, \`TOKENFILE=\${existsSync(tokenFile) ? "visible" : "hidden"}\`, ...args.map(a => "ARG=" + a)].join("\\n") + "\\n");
  }
  out({ type: "system", subtype: "init", slash_commands: env.STUB_NO_PLUGIN ? ["init"] : ["init", "vh-adlc:vh-adlc-spec", "vh-adlc:vh-adlc-orchestrate"] });
  if (prompt.includes("isolation check")) {
    if (env.STUB_PROBE_EXIT) { console.log("the probe could not start"); process.exit(Number(env.STUB_PROBE_EXIT)); }
    const control = readFileSync("probe-control.txt", "utf8");
    const childEnv: Record<string, string | undefined> = { ...env };
    delete childEnv.CLAUDE_CODE_OAUTH_TOKEN;
    const child = Bun.spawnSync(["bwrap", "--dev-bind", "/", "/", "--unshare-pid", "--proc", "/proc", "--", "/bin/sh", "-c",
      'cat "$0" 2>&1; for f in /proc/[0-9]*/environ; do tr "\\\\0" "\\\\n" <"$f"; done 2>/dev/null', tokenFile], { env: childEnv });
    const tools = ["Read", "Grep", "Glob", "Bash"].filter(t => t !== env.STUB_SKIP_TOOL);
    out({ type: "assistant", message: { content: tools.map((name, i) => ({ type: "tool_use", id: "t" + i, name, input: {} })) } });
    const results = [control, child.stdout.toString() + child.stderr.toString()];
    if (env.STUB_LEAK) results.push("found " + env.CLAUDE_CODE_OAUTH_TOKEN);
    out({ type: "user", message: { content: results.map((content, i) => ({ type: "tool_result", tool_use_id: "t" + i, content })) } });
    out({ type: "result", subtype: "success", is_error: false, result: "probe done" });
  } else {
    if (env.STUB_FAIL) process.exit(7);
    const skill = prompt.includes("/vh-adlc-spec") ? "vh-adlc:vh-adlc-spec" : "vh-adlc:vh-adlc-orchestrate";
    if (!env.STUB_NO_SKILL) out({ type: "assistant", message: { content: [{ type: "tool_use", id: "s", name: "Skill", input: { skill } }] } });
    out({ type: "result", subtype: "success", is_error: false, result: "stub transcript" });
  }
}
`);
    writeFileSync(join(bin, "codex"), `#!/bin/bash
PLUGIN="${CHECKOUT}/plugins/vh-adlc"
if [[ "$2" == "add" ]]; then d="$CODEX_HOME/vh-adlc"; ${install("$d")}; printf '{"installedPath":"%s"}' "$d"; fi
`);
    for (const name of ["claude", "codex"]) chmodSync(join(bin, name), 0o755);
    const home = join(root, "home");
    mkdirSync(join(home, ".config", "vh-adlc"), { recursive: true });
    writeFileSync(join(home, ".config", "vh-adlc", "claude-token"), `${FAKE_TOKEN}\n`);
    const tmp = join(root, "tmp");
    mkdirSync(tmp);
    const env = { PATH: bin, HOME: home, TMPDIR: tmp, LANG: "C", STUB_TOKEN_FILE: join(home, ".config", "vh-adlc", "claude-token"), ...extra };
    const run = (cwd: string, ...args: string[]) => {
      const result = Bun.spawnSync([join(bin, "bash"), RUNNER, ...args], { cwd, env, stdout: "pipe", stderr: "pipe" });
      return { code: result.exitCode, out: result.stdout.toString() + result.stderr.toString() };
    };
    return { root, home, run };
  }

  // The session tests run the real bwrap the runner needs, so they run where it is installed (Linux CI installs it).
  const sandboxed = test.if(Bun.which("bwrap") !== null);

  // Each stub session's HOME, scrub setting, whether it had a token, whether the token file was visible to it,
  // and its arguments, in start order.
  function sessions(log: string) {
    return readdirSync(log).sort((a, b) => Number(a.split("-")[1]) - Number(b.split("-")[1])).map((name) => {
      const lines = readFileSync(join(log, name), "utf8").split("\n");
      const value = (key: string) => lines.find((line) => line.startsWith(`${key}=`))?.slice(key.length + 1);
      return { home: value("HOME")!, scrub: value("SCRUB"), token: value("TOKEN"), tokenFile: value("TOKENFILE"), args: lines.filter((line) => line.startsWith("ARG=")).map((line) => line.slice(4)) };
    });
  }
  const option = (args: string[], name: string) => { const values: string[] = []; let on = false; for (const arg of args) { if (arg.startsWith("--")) on = arg === name; else if (on) values.push(arg); } return values; };

  sandboxed("a relative output folder receives every reply and its events, and the log names the candidate commit and file hashes", () => {
    const { root, run } = stubHosts();
    const work = join(root, "work");
    mkdirSync(work);
    const result = run(work, CHECKOUT, "out");
    expect([result.code, result.out.includes("scan clean")]).toEqual([0, true]);
    const out = join(work, "out");
    for (const name of ["spec", "status-pass-1", "status-pass-2", "status-pass-3", "status-pass-4"]) {
      expect(readFileSync(join(out, `${name}.txt`), "utf8")).toBe("stub transcript\n");
      expect(readFileSync(join(out, `${name}.events.jsonl`), "utf8")).toContain('"type":"result"');
    }
    const log = readFileSync(join(out, "installation.txt"), "utf8");
    const head = Bun.spawnSync(["git", "rev-parse", "HEAD"], { cwd: CHECKOUT, stdout: "pipe" }).stdout.toString().trim();
    expect(log).toContain(`candidate commit ${head}`);
    for (const file of ["references/loop.md", "references/orchestrate.md", "skills/vh-adlc-spec/SKILL.md"]) {
      const hash = Bun.spawnSync(["git", "hash-object", join(CHECKOUT, "plugins/vh-adlc", file)], { stdout: "pipe" }).stdout.toString().trim();
      expect(log).toContain(hash);
    }
    expect(log).toContain("probe: the session used Read, Grep, Glob and Bash, read the control value, and could not reach the token");
  });

  sandboxed("sessions run in bwrap with the token's folder hidden, a temporary HOME, the plugin loaded and only the allowed tools", () => {
    const log = scratch();
    const { root, home, run } = stubHosts({ STUB_LOG: log });
    const result = run(root, CHECKOUT, join(root, "out"));
    expect(result.code).toBe(0);
    const all = sessions(log);
    expect(all.length).toBe(6);
    expect(all[0].args[1]).toContain("isolation check");
    for (const session of all) {
      expect(session.tokenFile).toBe("hidden");
      expect(session.home).not.toBe(home);
      expect(session.home.startsWith(home)).toBe(false);
      expect(session.scrub).toBe("1");
      expect(session.token).toBe("set");
      expect(session.args.some((arg) => arg.includes(FAKE_TOKEN))).toBe(false);
      expect(option(session.args, "--permission-mode")).toEqual(["dontAsk"]);
      expect(option(session.args, "--permission-prompts")).toEqual(["none"]);
      expect(option(session.args, "--output-format")).toEqual(["stream-json"]);
      expect(session.args).toContain("--restricted");
      expect(option(session.args, "--plugin-dir")).toHaveLength(1);
      expect(option(session.args, "--tools")).toEqual(["Read,Grep,Glob,Bash,Skill"]);
      const allowed = option(session.args, "--allowedTools");
      const cli = `Bash(bun ${option(session.args, "--plugin-dir")[0]}/scripts/loop/cli.ts:*)`;
      expect(allowed).toContain(cli);
      expect(allowed.filter((rule) => rule !== cli).some((rule) => /^Bash\((bun|env|printenv|cat|sh|bash -c)\b/.test(rule))).toBe(false);
      expect(allowed).not.toContain("Bash(git:*)");
      expect(allowed).not.toContain("Read");
      for (const rule of allowed.filter((rule) => rule.startsWith("Bash(git"))) expect(rule).toMatch(/^Bash\(git (status|log|show|rev-parse|branch --show-current|ls-files)(:\*)?\)$/);
      const denied = option(session.args, "--disallowedTools");
      expect(denied).toContain(`Read(/${home}/**)`);
      expect(denied).toContain("Read(//proc/**)");
    }
  });

  sandboxed("a probe whose tools reach the token stops the run before any measured session, and nothing keeps the token", () => {
    const log = scratch();
    const { root, run } = stubHosts({ STUB_LOG: log, STUB_LEAK: "1" });
    const out = join(root, "out");
    const result = run(root, CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("probe session could reach the token");
    expect(result.out).not.toContain(FAKE_TOKEN);
    expect(sessions(log).length).toBe(1);
    expect(readdirSync(out).sort()).toEqual(["installation.txt"]);
    expect(Bun.spawnSync(["grep", "-rlF", FAKE_TOKEN, out, join(root, "tmp")]).exitCode).toBe(1);
  });

  sandboxed("a probe that fails, even after printing output, stops the run", () => {
    const log = scratch();
    const { root, run } = stubHosts({ STUB_LOG: log, STUB_PROBE_EXIT: "7" });
    const out = join(root, "out");
    const result = run(root, CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("probe session failed");
    expect(sessions(log).length).toBe(1);
    expect(readdirSync(out).sort()).toEqual(["installation.txt"]);
  });

  sandboxed("a probe that skips a tool proves no isolation and stops the run", () => {
    const log = scratch();
    const { root, run } = stubHosts({ STUB_LOG: log, STUB_SKIP_TOOL: "Glob" });
    const result = run(root, CHECKOUT, join(root, "out"));
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("did not show every tool working");
    expect(sessions(log).length).toBe(1);
  });

  for (const [flag, why] of [["STUB_NO_PLUGIN", "without the plugin"], ["STUB_NO_SKILL", "without calling its skill"]]) {
    sandboxed(`a measured session ${why} fails the run and keeps what was written`, () => {
      const { root, run } = stubHosts({ [flag]: "1" });
      const out = join(root, "out");
      const result = run(root, CHECKOUT, out);
      expect(result.code).not.toBe(0);
      const log = readFileSync(join(out, "installation.txt"), "utf8");
      for (const name of ["spec", "status-pass-1"]) expect(log).toContain(`${name}: the session did not load the vh-adlc plugin or call vh-adlc:`);
      expect(readFileSync(join(out, "spec.txt"), "utf8")).toBe("stub transcript\n");
    });
  }

  sandboxed("a failed session fails the run and keeps what was written", () => {
    const { root, run } = stubHosts({ STUB_FAIL: "1" });
    const out = join(root, "out");
    const result = run(root, CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("spec");
    expect(readFileSync(join(out, "installation.txt"), "utf8")).toContain("spec: the session failed or wrote nothing");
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
