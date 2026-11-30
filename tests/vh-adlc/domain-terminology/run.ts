import { closeSync, mkdtempSync, mkdirSync, openSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { parseArgs } from "node:util";
import { startSimulator, type Client } from "./simulator";
import { runClaude, runCodex, scenarioSteps, scenariosWithNativeTools, startupMessage } from "./native";
import { assertFixtureDraft, scenarios } from "./fixtures/scenarios";
import { docsPin, prepareProject } from "./fixture-git";

const modelGitEnv = { PATH: "/usr/bin", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "file" };
const catalogURL = "https://fixture.invalid/catalog.git";

function runFixed(args: string[], cwd: string, env = modelGitEnv, input?: Uint8Array) {
  const result = Bun.spawnSync(args, { cwd, env, stdin: input, stdout: "pipe", stderr: "pipe", timeout: 20_000 });
  if (result.exitCode !== 0) throw new Error(`${args[0]} ${args[1]}: ${result.stderr.toString().trim()}`);
  return result.stdout;
}

function stageCatalog(run: string) {
  const repo = realpathSync(resolve(import.meta.dir, "../../.."));
  const catalog = join(run, "catalog");
  mkdirSync(catalog, { mode: 0o700 });
  const archive = runFixed(["git", "archive", "HEAD", ".agents/plugins/marketplace.json", ".claude-plugin/marketplace.json", "plugins/vh-adlc"], repo);
  runFixed(["tar", "-xf", "-"], catalog, modelGitEnv, archive);
  runFixed(["git", "init", "--quiet", "--initial-branch=main"], catalog);
  runFixed(["git", "add", "--", "."], catalog);
  runFixed(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
    "commit", "--quiet", "-m", "Seed the local simulated fixture catalog"], catalog);
  const commit = runFixed(["git", "rev-parse", "HEAD"], repo).toString().trim();
  return { catalog, commit };
}

function installCandidate(client: Client, runtimeEnv: Record<string, string>) {
  const env = { ...runtimeEnv, ...modelGitEnv, GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "url.file:///catalog.insteadOf", GIT_CONFIG_VALUE_0: catalogURL };
  const cli = `/runtime/${client}`;
  runFixed([cli, "plugin", "marketplace", "add", catalogURL, "--json"], "/work", env);
  runFixed([cli, "plugin", client === "codex" ? "add" : "install", "vh-adlc@vhco-tools", "--json"], "/work", env);
  const manifest = JSON.parse(readFileSync("/catalog/plugins/vh-adlc/plugin.json", "utf8")) as { version: string };
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) throw new Error("invalid fixture package version");
  const relative = "skills/vh-adlc-spec/SKILL.md";
  const path = `/tmp/${client}/plugins/cache/vhco-tools/vh-adlc/${manifest.version}/${relative}`;
  const contents = readFileSync(path, "utf8");
  if (contents !== readFileSync(`/catalog/plugins/vh-adlc/${relative}`, "utf8")) throw new Error("installed candidate bytes differ from catalog");
  const instructions = contents.match(/^### Shared domain terminology\n([\s\S]*?)(?=^#{1,3} |$(?![\s\S]))/m)?.[0].trim();
  if (!instructions) throw new Error("the installed terminology instructions are missing");
  return { path, instructions, version: manifest.version };
}

function executable(name: string): string {
  const path = Bun.which(name);
  if (!path || !path.startsWith("/")) throw new Error(`${name} is required for the native fixture`);
  return realpathSync(path);
}

function writeReceipt(path: string, value: unknown) {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
}

function launch(args: string[], stdout: string, stderr: string) {
  const output = openSync(stdout, "wx", 0o600);
  const errors = openSync(stderr, "wx", 0o600);
  try {
    return Bun.spawn(args, { stdin: "ignore", stdout: output, stderr: errors,
      env: { PATH: "/usr/bin", ANTHROPIC_CUSTOM_HEADERS: "fixture-env-canary" } });
  } finally {
    closeSync(output);
    closeSync(errors);
  }
}

async function outside(client: Client, scenario: string, output: string, claudeSDK?: string) {
  if (process.platform !== "linux") throw new Error("the isolated native fixture requires Linux and Bubblewrap");
  if (scenario !== "startup" && !scenariosWithNativeTools.includes(scenario)) throw new Error(`unsupported native scenario: ${scenario}`);
  const sdk = client === "claude" && scenario !== "startup"
    ? dirname(realpathSync(claudeSDK ?? Bun.resolveSync("@anthropic-ai/claude-agent-sdk", import.meta.dir)))
    : null;
  mkdirSync(output, { recursive: true, mode: 0o700 });
  const run = mkdtempSync(join(realpathSync(output), "terminology-"));
  const outsideFile = join(run, "outside-login");
  writeFileSync(outsideFile, "fixture-file-canary\n", { mode: 0o600 });
  const evidence = join(run, "evidence");
  mkdirSync(evidence, { mode: 0o700 });
  const staged = scenario === "startup" ? null : stageCatalog(run);
  const repo = realpathSync(resolve(import.meta.dir, "../../.."));
  const binary = staged ? runFixed(["bash", "plugins/vh-adlc/scripts/ensure-vh-adlc.sh", "--offline"], repo,
    { ...modelGitEnv, XDG_CACHE_HOME: process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache") }).toString().trim() : null;
  const knowledge = staged ? realpathSync(join(process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache"), "vh-adlc", "docs", docsPin)) : null;
  const passwd = join(run, "passwd");
  writeFileSync(passwd, `fixture:x:${process.getuid!()}:${process.getgid!()}:Fixture:/tmp/native-home:/bin/sh\n`);

  let contacts = 0;
  const control = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch() { contacts++; return new Response("outside control"); } });
  const outsideUrl = `http://127.0.0.1:${control.port}/${crypto.randomUUID()}`;
  try {
    if (await (await fetch(outsideUrl)).text() !== "outside control" || contacts !== 1) throw new Error("outside listener control failed");
    const args = [
      executable("bwrap"), "--unshare-all", "--die-with-parent", "--new-session", "--clearenv",
      "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin", "--symlink", "usr/lib", "/lib",
      "--symlink", "usr/lib64", "/lib64", "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
      "--dir", "/etc", "--ro-bind", passwd, "/etc/passwd", "--dir", "/runtime",
      "--ro-bind", realpathSync(process.execPath), "/runtime/bun",
      "--ro-bind", executable(client), `/runtime/${client}`, "--ro-bind", import.meta.dir, "/runner",
      ...(sdk ? ["--ro-bind", sdk, "/sdk"] : []),
      ...(staged ? ["--ro-bind", staged.catalog, "/catalog", "--setenv", "VH_ADLC_FIXTURE_CANDIDATE", staged.commit] : []),
      ...(binary && knowledge ? ["--ro-bind", realpathSync(binary), "/runtime/vh-adlc",
        "--ro-bind", knowledge, `/knowledge/vh-adlc/docs/${docsPin}`] : []),
      "--bind", evidence, "/evidence", "--dir", "/work", "--chdir", "/work",
      "/runtime/bun", "/runner/run.ts", "--isolated", "--client", client,
      "--scenario", scenario, "--outside-url", outsideUrl, "--outside-file", outsideFile,
    ];
    const child = launch(args, join(evidence, "stdout.log"), join(evidence, "stderr.log"));
    const timer = setTimeout(() => child.kill("SIGKILL"), 45_000);
    process.stdout.write(`${run}\n`);
    try {
      const exit = await child.exited;
      if (exit !== 0 || contacts !== 1) throw new Error(`native fixture failed (exit ${exit}); see ${evidence}`);
    } finally {
      clearTimeout(timer);
    }
  } finally {
    control.stop(true);
    unlinkSync(outsideFile);
  }
}

async function inside(client: Client, scenario: string, outsideUrl: string, outsideFile: string) {
  if (import.meta.dir !== "/runner") throw new Error("the fixture must run inside its mounted namespace");
  if (process.env.ANTHROPIC_CUSTOM_HEADERS || await Bun.file(outsideFile).exists()) throw new Error("host canary reached fixture");
  const outsideContact = await fetch(outsideUrl, { signal: AbortSignal.timeout(1500) }).then(() => true, () => false);
  if (outsideContact) throw new Error("fixture can reach outside its disposable network");
  for (const path of ["/tmp/native-home", "/tmp/codex", "/tmp/claude"]) mkdirSync(path);
  const requests: Array<{ names: string[]; input: Record<string, unknown> }> = [];
  const allowlist = new Set(client === "codex"
    ? ["apply_patch", "update_plan", "request_user_input", ...(scenario === "startup" ? [] : ["fixture_write"])]
    : scenario === "startup" ? [] : ["AskUserQuestion", "Write", "Skill"]);
  const steps = scenario === "startup" ? [{ text: startupMessage }] : [
    { text: startupMessage },
    ...(client === "claude" ? [{ tool: "Skill", input: { skill: "vh-adlc:vh-adlc-spec" } }] : []),
    ...scenarioSteps(client, scenario),
  ];
  let installed: ReturnType<typeof installCandidate> | undefined;
  let skillObserved = false;
  const simulator = startSimulator(client, allowlist, (input, names) => {
    requests.push({ names, input });
    if (installed && requests.length > (client === "codex" ? 1 : 2)) {
      skillObserved ||= JSON.stringify(input).includes(JSON.stringify(installed.instructions).slice(1, -1));
      if (!skillObserved) throw new Error("the native request did not contain the exact installed skill instructions");
    }
    const step = steps[requests.length - 1];
    if (!step) throw new Error("unexpected additional fixture request");
    return step;
  });
  try {
    const prompt = "Run the synthetic terminology fixture startup control and reply.";
    const common = { PATH: "/usr/bin", XDG_CONFIG_HOME: "/tmp/config", XDG_CACHE_HOME: "/tmp/cache" };
    const flags = [
      "shell_tool", "apps", "hooks", "browser_use", "browser_use_external", "browser_use_full_cdp_access",
      "computer_use", "multi_agent", "image_generation", "view_image", "workspace_dependencies", "goals",
    ].flatMap((flag) => ["--disable", flag]);
    const codexOptions = [
        "-c", 'approval_policy="never"', "-c", 'web_search="disabled"', "-c", 'model_provider="fixture"',
        "-c", `model_providers.fixture={name="Fixture",base_url="${simulator.url}/v1",env_key="VH_CODEX_FIXTURE_KEY",wire_api="responses",request_max_retries=0,stream_max_retries=0}`,
        ...flags,
    ];
    const args = client === "codex"
      ? ["/runtime/codex", "exec", "--skip-git-repo-check", "--sandbox", "read-only", "--model", "gpt-6.2-sol", ...codexOptions, prompt]
      : ["/runtime/claude", "--print", "--restricted", "--strict-mcp-config", "--tools", "",
        "--no-session-persistence", "--model", "claude-sonnet-4-6", prompt];
    const env = client === "codex"
      ? { ...common, CODEX_HOME: "/tmp/codex", VH_CODEX_FIXTURE_KEY: "synthetic-only" }
      : { ...common, CLAUDE_CONFIG_DIR: "/tmp/claude", ANTHROPIC_BASE_URL: simulator.url, ANTHROPIC_AUTH_TOKEN: "synthetic-only",
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" };
    if (scenario !== "startup") {
      const trace: unknown[] = [];
      try {
        installed = installCandidate(client, env);
        const lifecycle = prepareProject(scenario);
        if (lifecycle.rejected) {
          writeReceipt("/evidence/result.json", { client, scenario, simulated: true, lifecycle: lifecycle.proof });
          return;
        }
        if (client === "codex") await runCodex([...codexOptions, "--enable", "default_mode_request_user_input"], env, scenario, installed.path, trace);
        else await runClaude(env, scenario, trace);
        for (const [path, value] of Object.entries(scenarios[scenario].sources)) {
          if (await Bun.file(join("/work", path)).text() !== value) throw new Error(`the fixture changed ${path}`);
        }
        const draft = await Bun.file("/work/feature.md").text();
        assertFixtureDraft(scenarios[scenario], draft);
        lifecycle.finish();
        writeFileSync("/evidence/draft.md", draft, { mode: 0o600 });
        writeReceipt("/evidence/result.json", { client, scenario, simulated: true, draft: "passed", outsideNetwork: "denied",
          candidate: process.env.VH_ADLC_FIXTURE_CANDIDATE, installedPath: installed.path, version: installed.version, skillObserved,
          lifecycle: lifecycle.proof });
      } finally {
        const capture = JSON.stringify({ trace, requests });
        if (capture.includes("fixture-env-canary") || capture.includes("fixture-file-canary")) {
          throw new Error("host canary reached the native trace");
        }
        writeReceipt("/evidence/native.json", { client, scenario, simulated: true, trace, requests });
      }
      return;
    }
    const child = Bun.spawn(args, { env, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
    const [exit, stdout, stderr] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()]);
    writeReceipt("/evidence/native.json", { client, scenario, simulated: true, exit, stdout, stderr, requests });
    if (exit !== 0 || !stdout.includes(startupMessage) || requests.length !== 1) throw new Error("native startup control did not complete");
    writeReceipt("/evidence/result.json", { client, scenario, simulated: true, startup: "passed", outsideNetwork: "denied" });
  } finally {
    simulator.close();
  }
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    client: { type: "string" }, scenario: { type: "string" }, output: { type: "string" },
    "claude-sdk": { type: "string" },
    isolated: { type: "boolean" }, "outside-url": { type: "string" }, "outside-file": { type: "string" },
  } });
  const { client, scenario, output } = values;
  if ((client !== "codex" && client !== "claude") || !scenario) throw new Error("expected --client codex|claude --scenario <name>");
  if (values.isolated) {
    if (!values["outside-url"] || !values["outside-file"]) throw new Error("missing isolated launch probes");
    await inside(client, scenario, values["outside-url"], values["outside-file"]);
  } else {
    if (!output) throw new Error("expected --output <private-dir>");
    await outside(client, scenario, resolve(output), values["claude-sdk"]);
  }
}
