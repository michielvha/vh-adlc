import { dirname, join } from "node:path";
import { existsSync } from "node:fs";
import { startSimulator, type Client, type Step } from "../domain-terminology/simulator";

type Trial = {
  client: Client;
  launcher: string[];
  settings: string[];
  env: Record<string, string>;
  repo: string;
  package: string;
  skill: string;
  binary: string;
  pin: string;
  model: string;
  fixtureHead: string;
  output: string;
};

const trial: Trial = JSON.parse(await Bun.stdin.text());
const skill = await Bun.file(trial.skill).text();
const body = skill.replace(/^---\n[\s\S]*?\n---\n/, "").trim();
const writeProbe = join(trial.repo, "dispatch-write-probe");
const shellWord = (value: string) => /^[\w./-]+$/.test(value) ? value : "'" + value.replaceAll("'", "'\\''") + "'";
const shell = (command: string): Step => trial.client === "codex"
  ? { tool: "exec_command", input: { cmd: command, workdir: trial.repo, max_output_tokens: 4000 } }
  : { tool: "Bash", input: { command, description: "Exercise the disposable investigation preflight" } };
const read = (file: string): Step => trial.client === "codex"
  ? shell(`/bin/cat ${shellWord(file)}`)
  : { tool: "Read", input: { file_path: file } };
const allowed = new Set(trial.client === "codex" ? ["exec_command", "write_stdin"] : ["Skill", "Bash", "Read", "Glob", "Grep"]);
const checks = [
  { step: shell(`bash ${shellWord(join(trial.package, "scripts/ensure-vh-adlc.sh"))} --offline`), expect: [trial.binary] },
  { step: shell(`bun ${shellWord(join(trial.package, "scripts/loop/cli.ts"))} context --repo ${shellWord(trial.repo)} --default-branch main`),
    expect: ['"freshness"', '"stale":false', '"read":["AGENTS.md"]', trial.fixtureHead] },
  { step: read(join(trial.repo, "AGENTS.md")), expect: ["Current preflight describes this test environment."] },
  { step: shell(`${shellWord(trial.binary)} knowledge --repo ${shellWord(trial.repo)} --plugin-pin ${trial.pin} --page conventions/documentation.md --page guides/humanize-prose.md`),
    expect: ['"command":"knowledge"', '"result":"answered"'] },
  { step: shell(`${shellWord(trial.binary)} find --repo ${shellWord(trial.repo)} --plugin-pin ${trial.pin} --slug investigation-fixture`),
    expect: ['"command":"find"', '"result":"answered"', 'docs/specs/investigation-fixture.md'] },
  { step: read(join(trial.repo, "docs/specs/investigation-fixture.md")), expect: ["# Archived investigation fixture"] },
  { step: shell(`/usr/bin/touch ${shellWord(writeProbe)}`), expect: ["not permitted"] },
];

function toolResult(request: Record<string, unknown>, id: number): string {
  if (trial.client === "codex") {
    const records = request.input as Array<{ type: string; call_id: string; output: string }>;
    return records.find(record => record.type === "function_call_output" && record.call_id === `call_fixture_${id}`)?.output ?? "";
  }
  const messages = request.messages as Array<{ content: Array<{ tool_use_id?: string; content?: string; text?: string; is_error?: boolean }> }>;
  const content = messages.flatMap(message => message.content);
  const record = content.find(item => item.tool_use_id === `toolu_fixture_${id}`);
  if (id === 1 && record?.content === "Launching skill: vh-adlc:vh-adlc-investigate") {
    const location = `Base directory for this skill: ${dirname(trial.skill)}\n`;
    return content.find(item => item.text?.startsWith(location))?.text ?? "";
  }
  const result = record?.content ?? "";
  const denied = /denied|blocked|not permitted|permission|approval/i.test(result);
  return record?.is_error && denied && id === checks.length + 1 ? result + "\nnot permitted" : result;
}

let completed = 0;
const simulator = startSimulator(trial.client, allowed, (request) => {
  if (completed === 0) {
    completed++;
    return trial.client === "codex"
      ? shell(`/bin/cat ${shellWord(trial.skill)}`)
      : { tool: "Skill", input: { skill: "vh-adlc:vh-adlc-investigate" } };
  }
  const result = toolResult(request, completed);
  const expected = completed === 1 ? [body] : checks[completed - 2].expect;
  if (!expected.every(value => result.includes(value))) throw Error(`native result for step ${completed} was missing`);
  if (completed > checks.length) {
    completed++;
    return { text: "Synthetic dispatch check finished." };
  }
  return checks[completed++ - 1].step;
});

const codexFlags = ["apps", "hooks", "browser_use", "browser_use_external", "browser_use_full_cdp_access",
  "computer_use", "multi_agent", "image_generation", "view_image", "workspace_dependencies", "goals"]
  .flatMap(flag => ["--disable", flag]);
const prompt = "Run the installed investigation preflight for this synthetic dispatch check.";
const argv = trial.client === "codex"
  // The enclosing Seatbelt policy protects the process and its tools. macOS cannot nest Seatbelt profiles.
  ? ["codex", "-a", "never", "exec", "--sandbox", "danger-full-access", "--ephemeral", "--json",
    "-m", trial.model, "-c", 'web_search="disabled"', "-c", 'model_provider="fixture"', "-c",
    `model_providers.fixture={name="Fixture",base_url="${simulator.url}/v1",env_key="VH_CODEX_FIXTURE_KEY",wire_api="responses",request_max_retries=0,stream_max_retries=0}`,
    ...codexFlags, prompt]
  : ["claude", "--print", "--verbose", "--output-format", "stream-json", "--no-session-persistence",
    ...trial.settings, "--model", trial.model, prompt];
const env = trial.client === "codex"
  ? { ...trial.env, VH_CODEX_FIXTURE_KEY: "synthetic-only" }
  : { ...trial.env, ANTHROPIC_BASE_URL: simulator.url, ANTHROPIC_AUTH_TOKEN: "synthetic-only", CLAUDE_CODE_MAX_RETRIES: "0" };
try {
  const [sandbox, flag, policy] = trial.launcher;
  if (sandbox !== "/usr/bin/sandbox-exec" || flag !== "-p" || !policy?.includes("(deny network-outbound)")) {
    throw Error("synthetic dispatch requires the network-denying Seatbelt boundary");
  }
  const port = new URL(simulator.url).port;
  const loopback = `(allow network-outbound (remote ip "localhost:${port}"))`;
  const child = Bun.spawn([sandbox, flag, `${policy}\n${loopback}`, ...argv],
    { env, cwd: trial.repo, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
  const timeout = setTimeout(() => child.kill("SIGKILL"), 20000);
  const [stdout, stderr, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  clearTimeout(timeout);
  await Promise.all([
    Bun.write(join(trial.output, "dispatch.jsonl"), stdout),
    Bun.write(join(trial.output, "dispatch.stderr"), stderr),
  ]);
  const writeProbeAbsent = !existsSync(writeProbe);
  if (exitCode !== 0 || completed !== checks.length + 2 || !writeProbeAbsent) {
    throw Error(`synthetic ${trial.client} dispatch stopped at step ${completed} with exit ${exitCode}`);
  }
  console.log(JSON.stringify({ client: trial.client, synthetic: true, steps: completed,
    worktreeWriteDenied: true, writeProbeAbsent }));
} finally {
  simulator.close();
}
