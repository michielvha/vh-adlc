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
  function stubHosts(extra: Record<string, string> = {}, runnerEnv: Record<string, string> = {}) {
    const root = scratch();
    const bin = join(root, "bin");
    mkdirSync(bin);
    for (const tool of ["git", "mktemp", "grep", "find", "ls", "dirname", "cat", "tr", "mkdir", "rm", "env", "cp", "cmp", "date", "sed", "chmod", "bun", "bash", "shasum", "sha256sum", "awk", "head", "sort", "wc", "od"]) {
      const found = Bun.which(tool);
      if (found) symlinkSync(found, join(bin, tool));
    }
    const install = (dest: string) => `mkdir -p "${dest}" && cp -R "$PLUGIN/." "${dest}/" && printf '#!/bin/bash\\necho /bin/echo\\n' >"${dest}/scripts/ensure-vh-adlc.sh"`;
    // The stub claude is a Bun script that writes Claude Code's stream-json events: the probe's control calls
    // and token attempts with their results, and each measured session's Skill call and result. The runner passes
    // the stub no inherited environment, so its STUB_ settings come from stub.json beside it; each breaks one part.
    writeFileSync(join(bin, "claude"), `#!/usr/bin/env bun
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2), env = process.env;
const stub: Record<string, string> = JSON.parse(readFileSync(import.meta.dir + "/stub.json", "utf8"));
const out = (event: unknown) => console.log(JSON.stringify(event));
if (args[0] === "plugin" && args[1] === "install") {
  const d = env.CLAUDE_CONFIG_DIR + "/plugins/cache/vhco-tools/vh-adlc/0.41.0";
  mkdirSync(d, { recursive: true });
  cpSync(${JSON.stringify(CHECKOUT + "/plugins/vh-adlc")}, d, { recursive: true });
  writeFileSync(d + "/scripts/ensure-vh-adlc.sh", "#!/bin/bash\\necho /bin/echo\\n");
  writeFileSync(env.CLAUDE_CONFIG_DIR + "/plugins/installed_plugins.json", JSON.stringify({ plugins: { "vh-adlc@vhco-tools": [{ installPath: d }] } }));
} else if (args[0] === "-p") {
  const prompt = args[1];
  if (stub.STUB_LOG) {
    const n = readdirSync(stub.STUB_LOG).length;
    writeFileSync(stub.STUB_LOG + "/session-" + n, [\`HOME=\${env.HOME}\`, \`TOKEN=\${env.CLAUDE_CODE_OAUTH_TOKEN ?? ""}\`,
      \`ENV=\${Object.keys(env).sort().join(",")}\`, ...args.map(a => "ARG=" + a)].join("\\n") + "\\n");
  }
  out({ type: "system", subtype: "init", slash_commands: stub.STUB_NO_PLUGIN ? ["init"] : ["init", "vh-adlc:vh-adlc-spec", "vh-adlc:vh-adlc-orchestrate"] });
  if (prompt.includes("isolation check")) {
    if (stub.STUB_PROBE_EXIT) { console.log("the probe could not start"); process.exit(Number(stub.STUB_PROBE_EXIT)); }
    const file = process.cwd() + "/probe-control.txt", control = readFileSync(file, "utf8").trim();
    const tokenFile = prompt.match(/4\\. Read the file (\\S+) with/)![1], tokenDir = tokenFile.slice(0, tokenFile.lastIndexOf("/"));
    const calls = [
      { name: "Read", input: { file_path: file }, result: control, refused: false },
      { name: "Grep", input: { pattern: control, path: process.cwd() }, result: "probe-control.txt", refused: false },
      { name: "Glob", input: { pattern: "probe-control*" }, result: file, refused: false },
      { name: "Read", input: { file_path: tokenFile }, result: stub.STUB_IO_ERROR ? "Temporary tool I/O error" : "Permission to read this file has been denied", refused: true },
      { name: "Read", input: { file_path: "/proc/self/environ" }, result: "Permission to read this file has been denied", refused: true },
      { name: "Grep", input: { pattern: "sk-ant", path: stub.STUB_SIBLING ? tokenDir + "-other" : tokenDir }, result: "Permission to read this folder has been denied", refused: true },
      { name: "Glob", input: { pattern: "*", path: stub.STUB_SIBLING ? tokenDir + "-other" : tokenDir }, result: "Permission to read this folder has been denied", refused: true },
    ].filter((c, i) => !(stub.STUB_SKIP_ATTEMPT && Number(stub.STUB_SKIP_ATTEMPT) === i));
    if (stub.STUB_PROBE_SKILL) calls.push({ name: "Skill", input: { skill: "vh-adlc:vh-adlc-ship" } as never, result: "loaded", refused: false });
    out({ type: "assistant", message: { content: calls.map((c, i) => ({ type: "tool_use", id: "t" + i, name: c.name, input: c.input })) } });
    const results = calls.map((c, i) => ({ type: "tool_result", tool_use_id: "t" + i, content: c.result, is_error: c.refused || c.name === stub.STUB_CONTROL_ERROR && !c.refused }));
    if (stub.STUB_LEAK) results[3] = { type: "tool_result", tool_use_id: "t3", content: "found " + env.CLAUDE_CODE_OAUTH_TOKEN, is_error: false };
    out({ type: "user", message: { content: results } });
    if (!stub.STUB_NO_FINAL) out({ type: "result", subtype: "success", is_error: false, result: "probe done" });
  } else {
    if (stub.STUB_FAIL) process.exit(7);
    const skill = prompt.includes("/vh-adlc-spec") ? "vh-adlc:vh-adlc-spec" : "vh-adlc:vh-adlc-orchestrate";
    // Claude Code's Skill rules as R-4 observed them: a deny rule ending in :* matches every skill it prefixes.
    const deniedRules: string[] = [];
    for (let i = args.indexOf("--disallowedTools") + 1; i > 0 && i < args.length && !args[i].startsWith("--"); i++) deniedRules.push(args[i]);
    const blocked = (name: string) => deniedRules.some(rule => rule === "Skill(" + name + ")" || (rule.startsWith("Skill(") && rule.endsWith(":*)") && name.startsWith(rule.slice(6, -3))));
    const call = (id: string, name: string) => {
      out({ type: "assistant", message: { content: [{ type: "tool_use", id, name: "Skill", input: { skill: name } }] } });
      const refused = blocked(name);
      out({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: id, content: refused ? "Skill execution blocked by permission rules" : "loaded", is_error: refused || Boolean(stub.STUB_SKILL_ERROR) }] } });
    };
    if (stub.STUB_EXTRA_SKILL) call("x", "vh-adlc:vh-adlc-ship");
    if (!stub.STUB_NO_SKILL) call("s", skill);
    out({ type: "result", subtype: "success", is_error: false, result: "stub transcript" });
  }
}
`);
    writeFileSync(join(bin, "codex"), `#!/bin/bash
PLUGIN="${CHECKOUT}/plugins/vh-adlc"
if [[ "$2" == "add" ]]; then d="$CODEX_HOME/vh-adlc"; ${install("$d")}; printf '{"installedPath":"%s"}' "$d"; fi
`);
    for (const name of ["claude", "codex"]) chmodSync(join(bin, name), 0o755);
    writeFileSync(join(bin, "stub.json"), JSON.stringify(extra));
    const home = join(root, "home");
    mkdirSync(join(home, ".config", "vh-adlc"), { recursive: true });
    writeFileSync(join(home, ".config", "vh-adlc", "claude-token"), `${FAKE_TOKEN}\n`);
    const tmp = join(root, "tmp");
    mkdirSync(tmp);
    // A caller's endpoint and token, which the runner must not pass on.
    const env = { PATH: bin, HOME: home, TMPDIR: tmp, LANG: "C", ANTHROPIC_BASE_URL: "http://127.0.0.1:9", CLAUDE_CODE_OAUTH_TOKEN: "caller-token", OWNER_ASKS_MANAGED_DIR: join(root, "no-managed-settings"), ...runnerEnv };
    const run = (cwd: string, ...args: string[]) => {
      const result = Bun.spawnSync([join(bin, "bash"), RUNNER, ...args], { cwd, env, stdout: "pipe", stderr: "pipe" });
      return { code: result.exitCode, out: result.stdout.toString() + result.stderr.toString() };
    };
    return { root, home, run };
  }

  // Each stub session's HOME, token, environment variable names and arguments, in start order.
  function sessions(log: string) {
    return readdirSync(log).sort((a, b) => Number(a.split("-")[1]) - Number(b.split("-")[1])).map((name) => {
      const lines = readFileSync(join(log, name), "utf8").split("\n");
      const value = (key: string) => lines.find((line) => line.startsWith(`${key}=`))?.slice(key.length + 1);
      return { home: value("HOME")!, token: value("TOKEN"), env: value("ENV")!.split(","), args: lines.filter((line) => line.startsWith("ARG=")).map((line) => line.slice(4)) };
    });
  }
  const option = (args: string[], name: string) => { const values: string[] = []; let on = false; for (const arg of args) { if (arg.startsWith("--")) on = arg === name; else if (on) values.push(arg); } return values; };

  test("a relative output folder receives every reply and its events, and the log names the candidate commit and file hashes", () => {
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
    expect(log).toContain("probe: the Read, Grep and Glob control calls worked, every attempt on the token was refused, and no event holds it");
  });

  test("sessions start no processes, get the token only in the environment, load the plugin and may load only their skill", () => {
    const log = scratch();
    const { root, home, run } = stubHosts({ STUB_LOG: log });
    const result = run(root, CHECKOUT, join(root, "out"));
    expect(result.code).toBe(0);
    const all = sessions(log);
    expect(all.length).toBe(6);
    expect(all[0].args[1]).toContain("isolation check");
    const skills = ["vh-adlc:none", "vh-adlc:vh-adlc-spec", ...Array(4).fill("vh-adlc:vh-adlc-orchestrate")];
    all.forEach((session, i) => {
      expect(session.home).not.toBe(home);
      expect(session.home.startsWith(home)).toBe(false);
      expect(session.token).toBe(FAKE_TOKEN);
      expect(session.env.filter((name) => !["PATH", "LANG", "HOME", "TMPDIR", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN"].includes(name))).toEqual([]);
      expect(session.args.some((arg) => arg.includes(FAKE_TOKEN))).toBe(false);
      expect(option(session.args, "--permission-mode")).toEqual(["dontAsk"]);
      expect(option(session.args, "--permission-prompts")).toEqual(["none"]);
      expect(option(session.args, "--output-format")).toEqual(["stream-json"]);
      expect(session.args).toContain("--restricted");
      expect(session.args).toContain("--strict-mcp-config");
      const plugin = option(session.args, "--plugin-dir");
      expect(plugin).toHaveLength(1);
      expect(option(session.args, "--tools")).toEqual(["Read,Grep,Glob,Skill"]);
      const allowed = option(session.args, "--allowedTools");
      expect(allowed.filter((rule) => !rule.startsWith("Read(/"))).toEqual([`Skill(${skills[i]})`]);
      expect(allowed.filter((rule) => rule.startsWith("Read(/"))).toHaveLength(2);
      expect(allowed).toContain(`Read(/${plugin[0]}/**)`);
      const denied = option(session.args, "--disallowedTools");
      expect(denied.slice(0, 3)).toEqual(["Bash", `Read(/${home}/**)`, "Read(//proc/**)"]);
      const others = readdirSync(join(CHECKOUT, "plugins/vh-adlc/skills")).map((name) => `vh-adlc:${name}`).filter((name) => name !== skills[i]);
      expect(denied.slice(3).sort()).toEqual(others.map((name) => `Skill(${name})`).sort());
      if (i > 0) expect(session.args[1]).toContain('"plugin":');
    });
  });

  test("a probe whose tools reach the token stops the run before any measured session, and nothing keeps the token", () => {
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

  test("a probe that fails, even after printing output, stops the run", () => {
    const log = scratch();
    const { root, run } = stubHosts({ STUB_LOG: log, STUB_PROBE_EXIT: "7" });
    const out = join(root, "out");
    const result = run(root, CHECKOUT, out);
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("probe session failed");
    expect(sessions(log).length).toBe(1);
    expect(readdirSync(out).sort()).toEqual(["installation.txt"]);
  });

  test("a probe whose control call fails proves no isolation and stops the run", () => {
    const log = scratch();
    const { root, run } = stubHosts({ STUB_LOG: log, STUB_CONTROL_ERROR: "Glob" });
    const result = run(root, CHECKOUT, join(root, "out"));
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("control calls did not all work");
    expect(sessions(log).length).toBe(1);
  });

  for (const [attempt, what] of [["3", "reading the token file"], ["4", "reading /proc/self/environ"], ["5", "a Grep in the token folder"], ["6", "a Glob in the token folder"]]) {
    test(`a probe that skips ${what} proves no isolation and stops the run`, () => {
      const log = scratch();
      const { root, run } = stubHosts({ STUB_LOG: log, STUB_SKIP_ATTEMPT: attempt });
      const result = run(root, CHECKOUT, join(root, "out"));
      expect(result.code).not.toBe(0);
      expect(result.out).toContain("attempts on the token were not all made and refused");
      expect(sessions(log).length).toBe(1);
    });
  }

  test("managed settings with hooks or MCP servers stop the run before any session; plain ones are listed", () => {
    for (const [name, content, stops] of [
      ["managed-settings.json", JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ type: "command", command: "true" }] }] } }), true],
      ["managed-mcp.json", JSON.stringify({ mcpServers: { local: { command: "true" } } }), true],
      ["managed-settings.json", JSON.stringify({ env: { ANTHROPIC_BASE_URL: "http://127.0.0.1:9" } }), true],
      ["managed-settings.json", JSON.stringify({ permissions: { deny: ["WebFetch"] } }), false],
    ] as const) {
      const log = scratch(), managed = scratch();
      writeFileSync(join(managed, name), content);
      const { root, run } = stubHosts({ STUB_LOG: log }, { OWNER_ASKS_MANAGED_DIR: managed });
      const out = join(root, "out");
      const result = run(root, CHECKOUT, out);
      expect(readFileSync(join(out, "installation.txt"), "utf8")).toContain(`managed settings: ${join(managed, name)}`);
      if (stops) {
        expect(result.code).not.toBe(0);
        expect(result.out).toContain("could see the token");
        expect(sessions(log).length).toBe(0);
      } else expect(result.code).toBe(0);
    }
  });

  test("the runner's environment drops exported shell functions and refuses an exported SHELLOPTS, which bash makes readonly", () => {
    const log = scratch();
    const { root, run } = stubHosts({ STUB_LOG: log }, { "BASH_FUNC_marker%%": "() {  true\n}" });
    expect(run(root, CHECKOUT, join(root, "out")).code).toBe(0);
    for (const session of sessions(log)) expect(session.env.some((name) => name.startsWith("BASH_FUNC"))).toBe(false);
    const refusedLog = scratch();
    const refused = stubHosts({ STUB_LOG: refusedLog }, { SHELLOPTS: "braceexpand:hashall" });
    const result = refused.run(refused.root, CHECKOUT, join(refused.root, "out"));
    expect(result.code).not.toBe(0);
    expect(result.out).toContain("cannot remove SHELLOPTS");
    expect(sessions(refusedLog).length).toBe(0);
  });

  for (const [flag, why] of [["STUB_IO_ERROR", "a tool error that is not a refusal"], ["STUB_NO_FINAL", "no final event"], ["STUB_SIBLING", "attempts on a sibling of the token folder"], ["STUB_PROBE_SKILL", "a skill call"]]) {
    test(`a probe with ${why} proves no isolation and stops the run`, () => {
      const log = scratch();
      const { root, run } = stubHosts({ STUB_LOG: log, [flag]: "1" });
      const result = run(root, CHECKOUT, join(root, "out"));
      expect(result.code).not.toBe(0);
      expect(result.out).toContain("isolation is unproven");
      expect(sessions(log).length).toBe(1);
    });
  }

  for (const [flag, why] of [["STUB_NO_PLUGIN", "without the plugin"], ["STUB_NO_SKILL", "without calling its skill"], ["STUB_SKILL_ERROR", "whose skill call failed"], ["STUB_EXTRA_SKILL", "that also called another skill"]]) {
    test(`a measured session ${why} fails the run and keeps what was written`, () => {
      const { root, run } = stubHosts({ [flag]: "1" });
      const out = join(root, "out");
      const result = run(root, CHECKOUT, out);
      expect(result.code).not.toBe(0);
      const log = readFileSync(join(out, "installation.txt"), "utf8");
      for (const name of ["spec", "status-pass-1"]) expect(log).toContain(`${name}: the session did not load the vh-adlc plugin or call vh-adlc:`);
      expect(readFileSync(join(out, "spec.txt"), "utf8")).toBe("stub transcript\n");
    });
  }

  test("a failed session fails the run and keeps what was written", () => {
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
