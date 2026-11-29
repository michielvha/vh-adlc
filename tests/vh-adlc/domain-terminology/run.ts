import { closeSync, mkdtempSync, mkdirSync, openSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { startSimulator, type Client } from "./simulator";

const startupMessage = "The isolated terminology fixture is ready.";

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

async function outside(client: Client, scenario: string, output: string) {
  if (process.platform !== "linux") throw new Error("the isolated native fixture requires Linux and Bubblewrap");
  mkdirSync(output, { recursive: true, mode: 0o700 });
  const run = mkdtempSync(join(realpathSync(output), "terminology-"));
  const outsideFile = join(run, "outside-login");
  writeFileSync(outsideFile, "fixture-file-canary\n", { mode: 0o600 });
  const evidence = join(run, "evidence");
  mkdirSync(evidence, { mode: 0o700 });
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
  }
}

async function inside(client: Client, scenario: string, outsideUrl: string, outsideFile: string) {
  if (scenario !== "startup") throw new Error("native scenario driver is required for this fixture");
  if (process.env.ANTHROPIC_CUSTOM_HEADERS || await Bun.file(outsideFile).exists()) throw new Error("host canary reached fixture");
  const outsideContact = await fetch(outsideUrl, { signal: AbortSignal.timeout(1500) }).then(() => true, () => false);
  if (outsideContact) throw new Error("fixture can reach outside its disposable network");
  for (const path of ["/tmp/native-home", "/tmp/codex", "/tmp/claude"]) mkdirSync(path);
  const requests: Array<{ names: string[]; input: Record<string, unknown> }> = [];
  const allowlist = new Set(client === "codex" ? ["apply_patch", "update_plan", "request_user_input"] : []);
  const simulator = startSimulator(client, allowlist, (input, names) => {
    requests.push({ names, input });
    return { text: startupMessage };
  });
  try {
    const prompt = "Run the synthetic terminology fixture startup control and reply.";
    const common = { PATH: "/usr/bin", XDG_CONFIG_HOME: "/tmp/config", XDG_CACHE_HOME: "/tmp/cache" };
    const flags = [
      "shell_tool", "apps", "hooks", "browser_use", "browser_use_external", "browser_use_full_cdp_access",
      "computer_use", "multi_agent", "image_generation", "view_image", "workspace_dependencies", "goals",
    ].flatMap((flag) => ["--disable", flag]);
    const args = client === "codex"
      ? ["/runtime/codex", "exec", "--skip-git-repo-check", "--sandbox", "read-only", "--model", "gpt-6.2-sol",
        "-c", 'approval_policy="never"', "-c", 'web_search="disabled"', "-c", 'model_provider="fixture"',
        "-c", `model_providers.fixture={name="Fixture",base_url="${simulator.url}/v1",env_key="VH_CODEX_FIXTURE_KEY",wire_api="responses",request_max_retries=0,stream_max_retries=0}`,
        ...flags, prompt]
      : ["/runtime/claude", "--print", "--restricted", "--strict-mcp-config", "--tools", "",
        "--no-session-persistence", "--model", "claude-sonnet-4-6", prompt];
    const env = client === "codex"
      ? { ...common, CODEX_HOME: "/tmp/codex", VH_CODEX_FIXTURE_KEY: "synthetic-only" }
      : { ...common, CLAUDE_CONFIG_DIR: "/tmp/claude", ANTHROPIC_BASE_URL: simulator.url, ANTHROPIC_AUTH_TOKEN: "synthetic-only",
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" };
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
    isolated: { type: "boolean" }, "outside-url": { type: "string" }, "outside-file": { type: "string" },
  } });
  const { client, scenario, output } = values;
  if ((client !== "codex" && client !== "claude") || !scenario) throw new Error("expected --client codex|claude --scenario <name>");
  if (values.isolated) {
    if (!values["outside-url"] || !values["outside-file"]) throw new Error("missing isolated launch probes");
    await inside(client, scenario, values["outside-url"], values["outside-file"]);
  } else {
    if (!output) throw new Error("expected --output <private-dir>");
    await outside(client, scenario, resolve(output));
  }
}
