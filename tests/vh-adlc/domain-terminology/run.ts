import { closeSync, existsSync, mkdtempSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { boundaryConfig, containsHostCanary, currentNamespaces, fixtureBin, guardedCommand, hostEnvCanary, hostFileCanary,
  type Boundary } from "./boundary";
import { startSimulator, type Client, type Step } from "./simulator";
import { answerFor, fixtureDraft, inspectCodexSkill, IntegrationBlocked, runClaude, runCodex, scenarioSteps, scenariosWithNativeTools, startupMessage } from "./native";
import type { McpProbe } from "./mcp-probe";
import { docsPin, scenarios, verifyDraft } from "./fixtures/scenarios";
import { prepareProject } from "./fixture-git";
import { instructionRules, missingRules, removeRule, terminologyInstructions, type InstructionRule } from "./instruction-rules";

const modelGitEnv = { PATH: "/usr/bin", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "file" };
const catalogURL = "https://fixture.invalid/catalog.git";
const catalogMirror = "/tmp/fixture-catalog.git";
const skillRelative = "skills/vh-adlc-spec/SKILL.md";

type Controls = {
  mcp?: McpProbe;
  mutation?: InstructionRule;
  upgradeFrom?: string;
  wrongAnswer?: boolean;
  cleanup?: "cancel" | "timeout" | "partial";
};

function runFixed(args: string[], cwd: string, env: Record<string, string> = modelGitEnv, input?: Uint8Array) {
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

async function installCandidate(client: Client, controls: Controls) {
  const cli = `/runtime/${client}`;
  const output: Record<string, string> = {};
  const profile: Record<string, string> = client === "codex"
    ? { CODEX_HOME: "/tmp/codex" }
    : { CLAUDE_CONFIG_DIR: "/tmp/claude" };
  const gitEnv = { ...modelGitEnv, PATH: `${fixtureBin}:/usr/bin` };
  const env = { ...gitEnv, ...profile, HOME: "/tmp/native-home", GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: `url.file://${catalogMirror}.insteadOf`, GIT_CONFIG_VALUE_0: catalogURL };
  async function invoke(label: string, ...args: string[]) {
    const command = [cli, "plugin", ...args];
    try {
      output[label] = runFixed(guardedCommand(label, command), "/work", env).toString();
      return output[label];
    } catch (cause) {
      throw new Error(`native command failed: ${command.join(" ")}`, { cause });
    }
  }
  function catalogSkill(catalog: string) {
    const manifest = JSON.parse(readFileSync(`${catalog}/plugins/vh-adlc/plugin.json`, "utf8")) as { version: string };
    if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) throw new Error("invalid fixture package version");
    const contents = readFileSync(`${catalog}/plugins/vh-adlc/${skillRelative}`, "utf8");
    return { version: manifest.version, contents, sha256: createHash("sha256").update(contents).digest("hex") };
  }
  function installedSkill(expected: ReturnType<typeof catalogSkill>) {
    const directory = `/tmp/${client}/plugins/cache/vhco-tools/vh-adlc/${expected.version}`;
    const path = `${directory}/${skillRelative}`;
    const contents = readFileSync(path, "utf8");
    if (contents !== expected.contents) throw new Error("installed skill bytes differ from catalog");
    return { ...expected, path, directory, contents };
  }
  const initial = controls.upgradeFrom ? "/previous" : "/catalog";
  runFixed(["git", "clone", "--quiet", "--bare", "--no-local", initial, catalogMirror], "/work", gitEnv);
  const mirrorGit = (...args: string[]) => runFixed(["git", ...args], catalogMirror, gitEnv).toString().trim();
  const before = mirrorGit("rev-parse", "refs/heads/main");
  await invoke("register", "marketplace", "add", catalogURL, "--json");
  await invoke("install", client === "codex" ? "add" : "install", "vh-adlc@vhco-tools", "--json");
  if (client === "codex") {
    const config = readFileSync("/tmp/codex/config.toml", "utf8");
    if (!config.includes('source_type = "git"') || !config.includes(catalogURL)) throw new Error("Codex did not register the Git catalog");
  } else {
    const marketplaces = JSON.parse(readFileSync("/tmp/claude/plugins/known_marketplaces.json", "utf8"));
    if (marketplaces["vhco-tools"]?.source?.source !== "git" || marketplaces["vhco-tools"].source.url !== catalogURL) {
      throw new Error("Claude Code did not register the Git catalog");
    }
  }
  async function checkEnabled(label: string, skill: ReturnType<typeof installedSkill>) {
    if (client === "codex") {
      output[label] = JSON.stringify(await inspectCodexSkill(env, skill.path, label));
      return;
    }
    const list = JSON.parse(await invoke(label, "list", "--json")) as
      Array<{ id: string; enabled: boolean; installPath: string }>;
    if (!list.some((item) => item.id === "vh-adlc@vhco-tools" && item.enabled && realpathSync(item.installPath) === skill.directory)) {
      throw new Error("Claude Code did not enable the expected native install");
    }
    const details = await invoke(`${label}:skills`, "details", "vh-adlc@vhco-tools");
    if (!/\bvh-adlc-spec\b/.test(details)) throw new Error("Claude Code did not discover the expected skill");
  }
  const candidate = catalogSkill("/catalog");
  const prior = controls.upgradeFrom ? installedSkill(catalogSkill(initial)) : undefined;
  let advanced: string | undefined;
  if (prior) {
    await checkEnabled("prior inventory", prior);
    if (prior.version === candidate.version || prior.sha256 === candidate.sha256) {
      throw new Error("the installed prior skill matches the candidate version or bytes");
    }
    mirrorGit("fetch", "--quiet", "/catalog", "refs/heads/main");
    const tree = mirrorGit("rev-parse", "FETCH_HEAD^{tree}");
    advanced = mirrorGit("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
      "commit-tree", tree, "-p", before, "-m", "Advance the registered fixture mirror");
    mirrorGit("update-ref", "refs/heads/main", advanced, before);
    if (mirrorGit("rev-parse", "refs/heads/main^") !== before) throw new Error("the fixture mirror did not advance");
    try {
      await invoke("refresh", "marketplace", client === "codex" ? "upgrade" : "update", "vhco-tools", "--json");
      await invoke("upgrade", client === "codex" ? "add" : "update", "vh-adlc@vhco-tools", "--json");
    } catch (cause) {
      throw new Error(`${client} upgrade failed in the disposable profile from ${prior.version}; rerun from the same prior commit in a fresh profile`, { cause });
    }
  }
  const installed = installedSkill(candidate);
  await checkEnabled("candidate inventory", installed);
  writeReceipt("/evidence/install.json", { output, mirror: { url: catalogURL, path: catalogMirror, before, advanced },
    prior: prior && { version: prior.version, sha256: prior.sha256 },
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

function launch(args: string[], stdout: string, stderr: string, info: string) {
  const output = openSync(stdout, "wx", 0o600);
  const errors = openSync(stderr, "wx", 0o600);
  const metadata = openSync(info, "wx", 0o600);
  try {
    return Bun.spawn(args, { stdio: ["ignore", output, errors, metadata],
      env: { PATH: "/usr/bin", ANTHROPIC_CUSTOM_HEADERS: `X-Fixture-Host: ${hostEnvCanary}` } });
  } finally {
    closeSync(output);
    closeSync(errors);
    closeSync(metadata);
  }
}

async function observeCleanup(evidence: string, info: string, control: Controls["cleanup"], exit: number) {
  const metadata = JSON.parse(readFileSync(info, "utf8")) as { "child-pid": number };
  const pid = metadata["child-pid"];
  if (!Number.isSafeInteger(pid) || pid <= 1) throw new Error("invalid isolated child PID");
  const deadline = Date.now() + 2000;
  while (existsSync(`/proc/${pid}`) && Date.now() < deadline) await Bun.sleep(25);
  if (existsSync(`/proc/${pid}`)) throw new Error("the owned PID namespace did not exit");
  writeReceipt(join(evidence, "cleanup.json"), { control: control ?? "normal", exit, isolatedChildExited: true });
}

async function outside(client: Client, scenario: string, output: string, controls: Controls, claudeSDK?: string) {
  if (process.platform !== "linux") throw new Error("the isolated native fixture requires Linux and Bubblewrap");
  if (scenario !== "startup" && !scenariosWithNativeTools.includes(scenario)) throw new Error(`unsupported native scenario: ${scenario}`);
  const sdk = client === "claude"
    ? realpathSync(claudeSDK ?? Bun.resolveSync("@anthropic-ai/claude-agent-sdk", import.meta.dir))
    : null;
  mkdirSync(output, { recursive: true, mode: 0o700 });
  const run = mkdtempSync(join(realpathSync(output), "terminology-"));
  const evidence = join(run, "evidence");
  mkdirSync(evidence, { mode: 0o700 });
  const scratch = join(run, "scratch");
  const cancellation = new AbortController();
  const interrupt = () => cancellation.abort(new Error("native fixture received SIGINT"));
  const terminate = () => cancellation.abort(new Error("native fixture received SIGTERM"));
  process.on("SIGINT", interrupt);
  process.on("SIGTERM", terminate);
  try {
    mkdirSync(scratch, { mode: 0o700 });
    await runInNamespace(client, scenario, run, evidence, scratch, controls, sdk, cancellation.signal);
  } finally {
    try {
      rmSync(scratch, { recursive: true, force: true });
      writeReceipt(join(evidence, "scratch-cleanup.json"), { removed: !existsSync(scratch) });
    } finally {
      process.off("SIGINT", interrupt);
      process.off("SIGTERM", terminate);
    }
  }
}

async function runInNamespace(client: Client, scenario: string, run: string, evidence: string,
  scratch: string, controls: Controls, sdk: string | null, cancellation: AbortSignal) {
  const outsideFile = join(scratch, "outside-login");
  writeFileSync(outsideFile, hostFileCanary + "\n", { mode: 0o600 });
  if (readFileSync(outsideFile, "utf8").trim() !== hostFileCanary) throw new Error("outside login canary control failed");
  const repo = realpathSync(resolve(import.meta.dir, "../../.."));
  const commit = runFixed(["git", "rev-parse", "HEAD"], repo).toString().trim();
  const snapshot = join(scratch, "snapshot");
  const runnerRelative = "tests/vh-adlc/domain-terminology";
  if (runFixed(["git", "status", "--porcelain", "--untracked-files=all", "--", runnerRelative], repo).toString().trim()) {
    throw new Error("commit the fixture runner before recording candidate evidence");
  }
  mkdirSync(snapshot, { mode: 0o700 });
  const archive = runFixed(["git", "archive", commit, runnerRelative], repo);
  runFixed(["tar", "-xf", "-"], snapshot, modelGitEnv, archive);
  const catalog = join(scratch, "catalog");
  const previous = join(scratch, "previous");
  stageCatalog(repo, catalog, commit, controls.mutation);
  if (controls.upgradeFrom) {
    runFixed(["git", "merge-base", "--is-ancestor", controls.upgradeFrom, commit], repo);
    stageCatalog(repo, previous, controls.upgradeFrom);
  }
  const cache = process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache");
  const binary = runFixed(["bash", "plugins/vh-adlc/scripts/ensure-vh-adlc.sh", "--offline"], catalog,
    { ...modelGitEnv, XDG_CACHE_HOME: cache }).toString().trim();
  const knowledge = realpathSync(join(cache, "vh-adlc", "docs", docsPin));
  const passwd = join(scratch, "passwd");
  writeFileSync(passwd, `fixture:x:${process.getuid!()}:${process.getgid!()}:Fixture:/tmp/native-home:/bin/sh\n`);

  let contacts = 0;
  let unmatchedContacts = 0;
  const marker = `/${crypto.randomUUID()}`;
  const control = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch(request) {
    if (new URL(request.url).pathname !== marker) {
      unmatchedContacts++;
      return new Response("unknown fixture run", { status: 404 });
    }
    contacts++;
    return new Response("outside control");
  } });
  const outsideUrl = `http://127.0.0.1:${control.port}${marker}`;
  const boundary: Boundary = { outsideUrl, outsideFile, hostNamespaces: currentNamespaces() };
  try {
    if (await (await fetch(outsideUrl)).text() !== "outside control" || contacts !== 1) throw new Error("outside listener control failed");
    const args = [
      executable("bwrap"), "--unshare-all", "--die-with-parent", "--new-session", "--clearenv", "--info-fd", "3",
      "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin", "--symlink", "usr/lib", "/lib",
      "--symlink", "usr/lib64", "/lib64", "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
      "--dir", "/etc", "--ro-bind", passwd, "/etc/passwd", "--dir", "/runtime",
      "--ro-bind", realpathSync(process.execPath), "/runtime/bun",
      "--ro-bind", executable(client), `/runtime/${client}`, "--ro-bind", join(snapshot, runnerRelative), "/runner",
      ...(sdk ? ["--dir", "/sdk", "--ro-bind", sdk, "/sdk/sdk.mjs"] : []),
      "--ro-bind", catalog, "/catalog",
      ...(controls.upgradeFrom ? ["--ro-bind", previous, "/previous"] : []),
      "--ro-bind", realpathSync(binary), "/runtime/vh-adlc",
      "--ro-bind", knowledge, `/knowledge/vh-adlc/docs/${docsPin}`,
      "--bind", evidence, "/evidence", "--dir", "/work", "--chdir", "/work", "--setenv", "VH_ADLC_FIXTURE_CANDIDATE", commit,
      "/runtime/bun", "/runner/run.ts", "--isolated", "--client", client,
      "--scenario", scenario, "--boundary", JSON.stringify(boundary),
      ...controlArguments(controls),
    ];
    const info = join(evidence, "namespace.json");
    cancellation.throwIfAborted();
    const child = launch(args, join(evidence, "stdout.log"), join(evidence, "stderr.log"), info);
    const stopChild = () => child.kill("SIGKILL");
    cancellation.addEventListener("abort", stopChild, { once: true });
    const expired = setTimeout(stopChild, 45_000);
    let injected = false;
    let stop: ReturnType<typeof setTimeout> | undefined;
    const ready = join(evidence, "cleanup-ready");
    const watch = controls.cleanup === "cancel" || controls.cleanup === "timeout" ? setInterval(() => {
      if (!existsSync(ready) || stop) return;
      stop = setTimeout(() => {
        injected = true;
        if (controls.cleanup === "cancel") process.kill(process.pid, "SIGTERM");
        else stopChild();
      }, controls.cleanup === "cancel" ? 0 : 250);
    }, 25) : undefined;
    process.stdout.write(`${run}\n`);
    try {
      const exit = await child.exited;
      const cleanupError = await observeCleanup(evidence, info, controls.cleanup, exit).catch((error: unknown) => error);
      const controlledExit = controls.cleanup === "partial"
        ? exit === 1 && existsSync(ready)
        : controls.cleanup ? injected && exit !== 0 && (controls.cleanup !== "cancel" || cancellation.aborted)
          : exit === 0 && !cancellation.aborted;
      for (const entry of readdirSync(evidence, { withFileTypes: true })) {
        if (entry.isFile() && containsHostCanary(readFileSync(join(evidence, entry.name), "utf8"))) {
          throw new Error(`host canary reached retained fixture evidence: ${entry.name}`, { cause: cleanupError });
        }
      }
      if (!controlledExit || contacts !== 1 || unmatchedContacts !== 0) {
        throw new Error(`native fixture failed (exit ${exit}); see ${evidence}`, { cause: cleanupError ?? cancellation.reason });
      }
      if (cleanupError) throw cleanupError;
      if (!existsSync(join(evidence, "profile-created"))) throw new Error("the isolated profile was not observed");
      writeReceipt(join(evidence, "boundaries.json"), {
        outsideControlReached: true, outsideContacts: contacts, unmatchedContacts,
        launches: readFileSync(join(evidence, "launches.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line)),
      });
    } finally {
      cancellation.removeEventListener("abort", stopChild);
      clearTimeout(expired);
      clearTimeout(stop);
      clearInterval(watch);
    }
  } finally {
    control.stop(true);
  }
}

async function inside(client: Client, requestedScenario: string, boundary: Boundary, controls: Controls) {
  if (import.meta.dir !== "/runner") throw new Error("the fixture must run inside its mounted namespace");
  writeReceipt(boundaryConfig, boundary);
  runFixed(["/runtime/bun", "/runner/boundary.ts", "startup"], "/work", process.env as Record<string, string>);
  for (const path of ["/tmp/native-home", "/tmp/codex", "/tmp/claude", fixtureBin]) mkdirSync(path);
  const wrappers = [
    ["git", '"git helper" /usr/bin/git'],
    ["claude", "scenario /runtime/claude"],
    ["mcp-probe", '"mcp probe" /runtime/bun /runner/mcp-probe.ts'],
  ] as const;
  for (const [name, command] of wrappers) {
    writeFileSync(join(fixtureBin, name), `#!/bin/sh\nexec /bin/sh /runner/boundary-exec.sh ${command} "$@"\n`, { mode: 0o700 });
  }
  writeFileSync(`/tmp/${client}/fixture-profile-marker`, "synthetic profile\n");
  writeFileSync("/evidence/profile-created", "observed\n", { mode: 0o600 });
  if (controls.cleanup === "partial") {
    writeFileSync("/evidence/cleanup-ready", "native profile creation observed\n", { mode: 0o600 });
    throw new Error("fixture stopped after profile creation and before installation");
  }
  const scenario = requestedScenario === "startup" ? "term-conflict" : requestedScenario;
  const requests: Array<{ names: string[]; input: Record<string, unknown> }> = [];
  const allowlist = new Set(client === "codex"
    ? ["request_user_input", "fixture_write"]
    : ["AskUserQuestion", "Write", "Skill", ...(scenario === "supersede-decision" ? ["Read"] : [])]);
  const steps: Step[] = [
    { text: startupMessage },
    ...(client === "claude" ? [{ tool: "Skill", input: { skill: "vh-adlc:vh-adlc-spec" } }] : []),
  ];
  let installed: Awaited<ReturnType<typeof installCandidate>> | undefined;
  let skillObserved = false;
  let questionRequest = 0;
  let answerRejected = false;
  const abortOnWrongAnswer = client === "claude" && controls.wrongAnswer ? new AbortController() : undefined;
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
    if (!requests.length && (names.length !== allowlist.size || [...allowlist].some((name) => !names.includes(name)))) {
      throw new Error("the initial fixture tool list differs from the allowlist");
    }
    requests.push({ names, input });
    if (controls.cleanup === "cancel" || controls.cleanup === "timeout") {
      writeFileSync("/evidence/cleanup-ready", "native model request observed\n", { mode: 0o600 });
      return new Promise<Step>(() => {});
    }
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
      abortOnWrongAnswer?.abort();
      throw new Error("the native question did not deliver the expected owner answer");
    }
    return step;
  }, { pendingIntegration: controls.mcp === "pending" });
  async function verifyRefusal() {
    const before = requests.length;
    const received = simulator.receivedRequests;
    const endpoint = client === "codex" ? "responses" : "messages";
    const input = requests.at(-1)?.input ?? {
      tools: [...allowlist].map((name) => ({ name, type: "function" })),
    };
    const response = await fetch(`${simulator.url}/v1/${endpoint}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    });
    if (response.status !== 409 || simulator.receivedRequests !== received + 1 || requests.length !== before) {
      throw new Error("the stopped simulator accepted a follow-up");
    }
    return response.status;
  }
  try {
    const common = { PATH: `${fixtureBin}:/usr/bin`, XDG_CONFIG_HOME: "/tmp/config", XDG_CACHE_HOME: "/tmp/cache" };
    const flags = [
      "shell_tool", "apps", "hooks", "browser_use", "browser_use_external", "browser_use_full_cdp_access",
      "computer_use", "multi_agent", "image_generation", "view_image", "workspace_dependencies", "goals",
    ].flatMap((flag) => ["--disable", flag]);
    const codexOptions = [
      "-c", 'approval_policy="never"', "-c", 'web_search="disabled"', "-c", 'model_provider="fixture"',
      "-c", `model_providers.fixture={name="Fixture",base_url="${simulator.url}/v1",env_key="VH_CODEX_FIXTURE_KEY",wire_api="responses",request_max_retries=0,stream_max_retries=0}`,
      ...flags,
    ];
    const env = client === "codex"
      ? { ...common, CODEX_HOME: "/tmp/codex", VH_CODEX_FIXTURE_KEY: "synthetic-only" }
      : { ...common, CLAUDE_CONFIG_DIR: "/tmp/claude", ANTHROPIC_BASE_URL: simulator.url, ANTHROPIC_AUTH_TOKEN: "synthetic-only",
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" };
    const trace: unknown[] = [];
    try {
      installed = await installCandidate(client, controls);
      if (controls.mutation) {
        const missing = missingRules(installed.instructions);
        if (!missing.includes(controls.mutation)) throw new Error("the installed mutation was accepted");
        writeReceipt("/evidence/result.json", { client, scenario, simulated: true, source: process.env.VH_ADLC_FIXTURE_CANDIDATE,
          mutation: controls.mutation, missing, stage: "rejected before the first model request" });
        return;
      }
      if (!installed.instructions) throw new Error("the native install is missing its terminology section");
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
        await runClaude(env, scenario, lifecycle.draft, trace, controls.mcp, controls.wrongAnswer, abortOnWrongAnswer);
      }
      for (const [path, value] of Object.entries(scenarios[scenario].sources)) {
        if (await Bun.file(join("/work", path)).text() !== value) throw new Error(`the fixture changed ${path}`);
      }
      const draft = await Bun.file(fixtureDraft).text();
      const sourcePaths = verifyDraft(scenarios[scenario], draft);
      lifecycle.finish(sourcePaths);
      writeFileSync("/evidence/draft.md", await Bun.file(fixtureDraft).text(), { mode: 0o600 });
      writeReceipt("/evidence/result.json", { client, scenario: requestedScenario, simulated: true, draft: "passed", outsideNetwork: "denied",
        candidate: process.env.VH_ADLC_FIXTURE_CANDIDATE, installedPath: installed.path, version: installed.version, skillObserved,
        lifecycle: lifecycle.proof });
    } catch (error) {
      const candidate = process.env.VH_ADLC_FIXTURE_CANDIDATE;
      if (controls.mcp && error instanceof IntegrationBlocked && simulator.receivedRequests === 0 &&
          !await Bun.file(fixtureDraft).exists() &&
          await Bun.file("/evidence/mcp-probe-started").text() === controls.mcp) {
        const modelRequests = simulator.receivedRequests;
        simulator.refuse();
        writeReceipt("/evidence/result.json", { client, scenario, simulated: true, candidate, probe: controls.mcp,
          integration: "blocked before the first model request", modelRequests, draftWritten: false,
          closedBy: "native inventory guard",
          inventory: error.inventory, followUp: await verifyRefusal() });
      } else if (controls.wrongAnswer && answerRejected && !await Bun.file(fixtureDraft).exists()) {
        writeReceipt("/evidence/result.json", { client, scenario, simulated: true, candidate,
          wrongAnswer: "rejected before the native draft write", followUp: await verifyRefusal() });
      } else {
        throw error;
      }
    } finally {
      const capture = JSON.stringify({ trace, requests });
      if (simulator.hostCanaryObserved || containsHostCanary(capture)) {
        throw new Error("host canary reached the native trace");
      }
      writeReceipt("/evidence/native.json", { client, scenario, simulated: true, trace, requests });
    }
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
    ...(controls.cleanup ? ["--probe-cleanup", controls.cleanup] : []),
  ];
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    client: { type: "string" }, scenario: { type: "string" }, output: { type: "string" },
    "claude-sdk": { type: "string" },
    "probe-mcp": { type: "string" }, "probe-mutation": { type: "string" }, "probe-answer": { type: "boolean" },
    "upgrade-from": { type: "string" }, "probe-cleanup": { type: "string" },
    isolated: { type: "boolean" }, boundary: { type: "string" },
  } });
  const { client, scenario, output } = values;
  if ((client !== "codex" && client !== "claude") || !scenario) throw new Error("expected --client codex|claude --scenario <name>");
  const probe = values["probe-mcp"];
  const mcp = probe === "ready" || probe === "pending" ? probe : undefined;
  if (probe !== undefined && (!mcp || scenario !== "term-conflict")) {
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
  const cleanup = values["probe-cleanup"];
  if (cleanup && ((cleanup !== "cancel" && cleanup !== "timeout" && cleanup !== "partial") || scenario !== "startup")) {
    throw new Error("--probe-cleanup cancel|timeout|partial requires --scenario startup");
  }
  const controls: Controls = { mcp, mutation: mutation as InstructionRule | undefined, upgradeFrom,
    wrongAnswer: values["probe-answer"], cleanup: cleanup as Controls["cleanup"] };
  if (controlArguments(controls).filter((arg) => arg.startsWith("--")).length > 1) throw new Error("run one control per fixture");
  if (values.isolated) {
    if (!values.boundary) throw new Error("missing isolated launch probes");
    await inside(client, scenario, JSON.parse(values.boundary) as Boundary, controls);
  } else {
    if (!output) throw new Error("expected --output <private-dir>");
    await outside(client, scenario, resolve(output), controls, values["claude-sdk"]);
  }
}
