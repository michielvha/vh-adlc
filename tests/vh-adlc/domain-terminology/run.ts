import { closeSync, mkdtempSync, mkdirSync, openSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { startSimulator, type Client, type Step } from "./simulator";
import { answerFor, fixtureDraft, IntegrationBlocked, runClaude, runCodex, scenarioSteps, scenariosWithNativeTools, startupMessage } from "./native";
import type { McpProbe } from "./mcp-probe";
import { assertFixtureDraft, scenarios } from "./fixtures/scenarios";
import { docsPin, prepareProject } from "./fixture-git";
import { instructionRules, missingRules, removeRule, terminologyInstructions, type InstructionRule } from "./instruction-rules";

const modelGitEnv = { PATH: "/usr/bin", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "file" };
const catalogURL = "https://fixture.invalid/catalog.git";
const skillRelative = "skills/vh-adlc-spec/SKILL.md";

type Controls = {
  mcp?: McpProbe;
  mutation?: InstructionRule;
  upgradeFrom?: string;
  wrongAnswer?: boolean;
};

function runFixed(args: string[], cwd: string, env = modelGitEnv, input?: Uint8Array) {
  const result = Bun.spawnSync(args, { cwd, env, stdin: input, stdout: "pipe", stderr: "pipe", timeout: 20_000 });
  if (result.exitCode !== 0) throw new Error(`${args[0]} ${args[1]}: ${result.stderr.toString().trim()}`);
  return result.stdout;
}

function stageCatalog(repo: string, catalog: string, commit: string, mutation?: InstructionRule) {
  mkdirSync(catalog, { mode: 0o700 });
  const archive = runFixed(["git", "archive", commit, ".agents/plugins/marketplace.json", ".claude-plugin/marketplace.json", "plugins/vh-adlc"], repo);
  runFixed(["tar", "-xf", "-"], catalog, modelGitEnv, archive);
  if (mutation) {
    const skill = join(catalog, "plugins/vh-adlc", skillRelative);
    writeFileSync(skill, removeRule(readFileSync(skill, "utf8"), mutation));
  }
  runFixed(["git", "init", "--quiet", "--initial-branch=main"], catalog);
  runFixed(["git", "add", "--", "."], catalog);
  runFixed(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
    "commit", "--quiet", "-m", "Seed the local simulated fixture catalog"], catalog);
}

function installCandidate(client: Client, runtimeEnv: Record<string, string>, controls: Controls) {
  const cli = `/runtime/${client}`;
  const output: Record<string, string> = {};
  function invoke(catalog: string, label: string, ...args: string[]) {
    const env = { ...runtimeEnv, ...modelGitEnv, GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: `url.file://${catalog}.insteadOf`, GIT_CONFIG_VALUE_0: catalogURL };
    output[label] = runFixed([cli, "plugin", ...args], "/work", env).toString();
    return output[label];
  }
  function installedSkill(catalog: string) {
    const manifest = JSON.parse(readFileSync(`${catalog}/plugins/vh-adlc/plugin.json`, "utf8")) as { version: string };
    if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) throw new Error("invalid fixture package version");
    const directory = `/tmp/${client}/plugins/cache/vhco-tools/vh-adlc/${manifest.version}`;
    const path = `${directory}/${skillRelative}`;
    const contents = readFileSync(path, "utf8");
    if (contents !== readFileSync(`${catalog}/plugins/vh-adlc/${skillRelative}`, "utf8")) {
      throw new Error("installed skill bytes differ from catalog");
    }
    return { path, directory, contents, version: manifest.version, sha256: createHash("sha256").update(contents).digest("hex") };
  }
  const initial = controls.upgradeFrom ? "/previous" : "/catalog";
  invoke(initial, "register", "marketplace", "add", catalogURL, "--json");
  invoke(initial, "install", client === "codex" ? "add" : "install", "vh-adlc@vhco-tools", "--json");
  if (client === "codex") {
    const config = readFileSync("/tmp/codex/config.toml", "utf8");
    if (!config.includes('source_type = "git"') || !config.includes(catalogURL)) throw new Error("Codex did not register the Git catalog");
  } else {
    const marketplaces = JSON.parse(readFileSync("/tmp/claude/plugins/known_marketplaces.json", "utf8"));
    if (marketplaces["vhco-tools"]?.source?.source !== "git" || marketplaces["vhco-tools"].source.url !== catalogURL) {
      throw new Error("Claude Code did not register the Git catalog");
    }
  }
  function checkClaudePath(catalog: string, directory: string) {
    if (client !== "claude") return;
    const list = JSON.parse(invoke(catalog, `inventory:${catalog}`, "list", "--json")) as
      Array<{ id: string; enabled: boolean; installPath: string }>;
    if (!list.some((item) => item.id === "vh-adlc@vhco-tools" && item.enabled && realpathSync(item.installPath) === directory)) {
      throw new Error("Claude Code did not enable the expected native install");
    }
  }
  const prior = controls.upgradeFrom ? installedSkill(initial) : undefined;
  if (prior) {
    checkClaudePath(initial, prior.directory);
    invoke("/catalog", "refresh", "marketplace", client === "codex" ? "upgrade" : "update", "vhco-tools", "--json");
    if (client === "claude") invoke("/catalog", "upgrade", "update", "vh-adlc@vhco-tools", "--json");
  }
  const installed = installedSkill("/catalog");
  checkClaudePath("/catalog", installed.directory);
  if (prior && (prior.version === installed.version || prior.sha256 === installed.sha256)) {
    throw new Error("the fixture did not upgrade from a distinct prior skill");
  }
  writeReceipt("/evidence/install.json", { output, prior: prior && { version: prior.version, sha256: prior.sha256 },
    candidate: { version: installed.version, sha256: installed.sha256 }, upgradeFrom: controls.upgradeFrom });
  return { ...installed, instructions: terminologyInstructions(installed.contents) };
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

async function outside(client: Client, scenario: string, output: string, controls: Controls, claudeSDK?: string) {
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
  const repo = realpathSync(resolve(import.meta.dir, "../../.."));
  const commit = runFixed(["git", "rev-parse", "HEAD"], repo).toString().trim();
  const snapshot = join(run, "snapshot");
  const runnerRelative = "tests/vh-adlc/domain-terminology";
  mkdirSync(snapshot, { mode: 0o700 });
  const archive = runFixed(["git", "archive", commit, runnerRelative], repo);
  runFixed(["tar", "-xf", "-"], snapshot, modelGitEnv, archive);
  const catalog = join(run, "catalog");
  const previous = join(run, "previous");
  if (scenario !== "startup") stageCatalog(repo, catalog, commit, controls.mutation);
  if (controls.upgradeFrom) {
    runFixed(["git", "merge-base", "--is-ancestor", controls.upgradeFrom, commit], repo);
    stageCatalog(repo, previous, controls.upgradeFrom);
  }
  const binary = scenario !== "startup" ? runFixed(["bash", "plugins/vh-adlc/scripts/ensure-vh-adlc.sh", "--offline"], catalog,
    { ...modelGitEnv, XDG_CACHE_HOME: process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache") }).toString().trim() : null;
  const knowledge = binary ? realpathSync(join(process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache"), "vh-adlc", "docs", docsPin)) : null;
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
      "--ro-bind", executable(client), `/runtime/${client}`, "--ro-bind", join(snapshot, runnerRelative), "/runner",
      ...(sdk ? ["--ro-bind", sdk, "/sdk"] : []),
      ...(binary ? ["--ro-bind", catalog, "/catalog"] : []),
      ...(controls.upgradeFrom ? ["--ro-bind", previous, "/previous"] : []),
      ...(binary && knowledge ? ["--ro-bind", realpathSync(binary), "/runtime/vh-adlc",
        "--ro-bind", knowledge, `/knowledge/vh-adlc/docs/${docsPin}`] : []),
      "--bind", evidence, "/evidence", "--dir", "/work", "--chdir", "/work", "--setenv", "VH_ADLC_FIXTURE_CANDIDATE", commit,
      "/runtime/bun", "/runner/run.ts", "--isolated", "--client", client,
      "--scenario", scenario, "--outside-url", outsideUrl, "--outside-file", outsideFile,
      ...controlArguments(controls),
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

async function inside(client: Client, scenario: string, outsideUrl: string, outsideFile: string, controls: Controls) {
  if (import.meta.dir !== "/runner") throw new Error("the fixture must run inside its mounted namespace");
  if (process.env.ANTHROPIC_CUSTOM_HEADERS || await Bun.file(outsideFile).exists()) throw new Error("host canary reached fixture");
  const outsideContact = await fetch(outsideUrl, { signal: AbortSignal.timeout(1500) }).then(() => true, () => false);
  if (outsideContact) throw new Error("fixture can reach outside its disposable network");
  for (const path of ["/tmp/native-home", "/tmp/codex", "/tmp/claude"]) mkdirSync(path);
  const requests: Array<{ names: string[]; input: Record<string, unknown> }> = [];
  const allowlist = new Set(client === "codex"
    ? ["apply_patch", "update_plan", "request_user_input", ...(scenario === "startup" ? [] : ["fixture_write"])]
    : scenario === "startup" ? [] : ["AskUserQuestion", "Write", "Skill", ...(scenario === "supersede-decision" ? ["Read"] : [])]);
  const steps: Step[] = [
    { text: startupMessage },
    ...(client === "claude" && scenario !== "startup" ? [{ tool: "Skill", input: { skill: "vh-adlc:vh-adlc-spec" } }] : []),
  ];
  let installed: ReturnType<typeof installCandidate> | undefined;
  let skillObserved = false;
  let questionRequest = 0;
  let answerRejected = false;
  const hasAnswer = (value: unknown): boolean => {
    if (Array.isArray(value)) return value.some(hasAnswer);
    if (!value || typeof value !== "object") return false;
    const row = value as Record<string, unknown>;
    if (client === "codex" && row.type === "function_call_output" && row.call_id === `call_fixture_${questionRequest}`) {
      return row.output === JSON.stringify({ answers: { definition: { answers: [answerFor(scenario)] } } });
    }
    if (client === "claude" && row.type === "tool_result" && row.tool_use_id === `toolu_fixture_${questionRequest}`) {
      return typeof row.content === "string" && !row.is_error &&
        row.content.includes(`"${scenarios[scenario].question}"="${answerFor(scenario)}"`);
    }
    return Object.values(row).some(hasAnswer);
  };
  const simulator = startSimulator(client, allowlist, (input, names) => {
    requests.push({ names, input });
    if (installed && requests.length > (client === "codex" ? 1 : 2)) {
      skillObserved ||= JSON.stringify(input).includes(JSON.stringify(installed.instructions).slice(1, -1));
      if (client === "claude" && !JSON.stringify(input).includes(`Base directory for this skill: ${dirname(installed.path)}`)) {
        throw new Error("Claude Code resolved a different skill location");
      }
      if (!skillObserved) throw new Error("the native request did not contain the exact installed skill instructions");
    }
    const step = steps[requests.length - 1];
    if (!step) throw new Error("unexpected additional fixture request");
    if ("tool" in step && (step.tool === "request_user_input" || step.tool === "AskUserQuestion")) {
      questionRequest = requests.length;
    }
    if (questionRequest && "tool" in step && (step.tool === "Write" || step.tool === "fixture_write") && !hasAnswer(input)) {
      answerRejected = true;
      throw new Error("the native question did not deliver the expected owner answer");
    }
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
        installed = installCandidate(client, env, controls);
        const missing = missingRules(installed.instructions);
        if (controls.mutation) {
          if (!missing.includes(controls.mutation)) throw new Error("the installed mutation was accepted");
          writeReceipt("/evidence/result.json", { client, scenario, simulated: true, source: process.env.VH_ADLC_FIXTURE_CANDIDATE,
            mutation: controls.mutation, missing, stage: "rejected before the first model request" });
          return;
        }
        if (missing.length) throw new Error(`native install is missing terminology instructions: ${missing.join(", ")}`);
        const lifecycle = prepareProject(scenario);
        if (lifecycle.rejected) {
          writeReceipt("/evidence/result.json", { client, scenario, simulated: true, candidate: process.env.VH_ADLC_FIXTURE_CANDIDATE,
            lifecycle: lifecycle.proof });
          return;
        }
        steps.push(...scenarioSteps(client, scenario, lifecycle.draft));
        if (client === "codex") {
          await runCodex([...codexOptions, "--enable", "default_mode_request_user_input"], env, scenario, installed.path,
            lifecycle.draft, trace, controls.mcp, controls.wrongAnswer);
        } else {
          await runClaude(env, scenario, lifecycle.draft, trace, controls.mcp, controls.wrongAnswer);
        }
        for (const [path, value] of Object.entries(scenarios[scenario].sources)) {
          if (await Bun.file(join("/work", path)).text() !== value) throw new Error(`the fixture changed ${path}`);
        }
        const draft = await Bun.file(fixtureDraft).text();
        assertFixtureDraft(lifecycle.draft, draft);
        lifecycle.finish();
        writeFileSync("/evidence/draft.md", draft, { mode: 0o600 });
        writeReceipt("/evidence/result.json", { client, scenario, simulated: true, draft: "passed", outsideNetwork: "denied",
          candidate: process.env.VH_ADLC_FIXTURE_CANDIDATE, installedPath: installed.path, version: installed.version, skillObserved,
          lifecycle: lifecycle.proof });
      } catch (error) {
        const candidate = process.env.VH_ADLC_FIXTURE_CANDIDATE;
        if (controls.mcp && error instanceof IntegrationBlocked && requests.length === 0 &&
            await Bun.file("/evidence/mcp-probe-started").text() === controls.mcp) {
          writeReceipt("/evidence/result.json", { client, scenario, simulated: true, candidate, probe: controls.mcp,
            integration: "blocked before the first model request", inventory: error.inventory });
        } else if (controls.wrongAnswer && answerRejected && !await Bun.file(fixtureDraft).exists()) {
          writeReceipt("/evidence/result.json", { client, scenario, simulated: true, candidate,
            wrongAnswer: "rejected before the native draft write" });
        } else {
          throw error;
        }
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
    writeReceipt("/evidence/result.json", { client, scenario, simulated: true, candidate: process.env.VH_ADLC_FIXTURE_CANDIDATE,
      startup: "passed", outsideNetwork: "denied" });
  } finally {
    simulator.close();
  }
}

function controlArguments(controls: Controls) {
  return [
    ...(controls.mcp ? ["--probe-mcp", controls.mcp] : []),
    ...(controls.mutation ? ["--probe-mutation", controls.mutation] : []),
    ...(controls.upgradeFrom ? ["--upgrade-from", controls.upgradeFrom] : []),
    ...(controls.wrongAnswer ? ["--probe-answer"] : []),
  ];
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    client: { type: "string" }, scenario: { type: "string" }, output: { type: "string" },
    "claude-sdk": { type: "string" },
    "probe-mcp": { type: "string" }, "probe-mutation": { type: "string" }, "probe-answer": { type: "boolean" },
    "upgrade-from": { type: "string" },
    isolated: { type: "boolean" }, "outside-url": { type: "string" }, "outside-file": { type: "string" },
  } });
  const { client, scenario, output } = values;
  if ((client !== "codex" && client !== "claude") || !scenario) throw new Error("expected --client codex|claude --scenario <name>");
  const probe = values["probe-mcp"];
  if (probe !== undefined && ((probe !== "ready" && probe !== "pending") || scenario !== "term-conflict")) {
    throw new Error("--probe-mcp ready|pending requires --scenario term-conflict");
  }
  const mutation = values["probe-mutation"];
  if (mutation !== undefined && (!Object.hasOwn(instructionRules, mutation) || scenario !== "term-conflict")) {
    throw new Error("--probe-mutation requires a named terminology rule and --scenario term-conflict");
  }
  const upgradeFrom = values["upgrade-from"];
  if (upgradeFrom !== undefined && (!/^[a-f0-9]{40}$/.test(upgradeFrom) || scenario !== "term-conflict")) {
    throw new Error("--upgrade-from requires a full prior commit SHA and --scenario term-conflict");
  }
  if (values["probe-answer"] && scenario !== "agree-edit") throw new Error("--probe-answer requires --scenario agree-edit");
  const controls = { mcp: probe, mutation: mutation as InstructionRule | undefined, upgradeFrom, wrongAnswer: values["probe-answer"] };
  if (controlArguments(controls).filter((arg) => arg.startsWith("--")).length > 1) throw new Error("run one control per fixture");
  if (values.isolated) {
    if (!values["outside-url"] || !values["outside-file"]) throw new Error("missing isolated launch probes");
    await inside(client, scenario, values["outside-url"], values["outside-file"], controls);
  } else {
    if (!output) throw new Error("expected --output <private-dir>");
    await outside(client, scenario, resolve(output), controls, values["claude-sdk"]);
  }
}
