// Renders the host-neutral conversation in data.ts as session templates in each host's format.
// Record shapes follow real sessions recorded on this host: Claude Code 2.1.332 and Codex CLI 0.172.0.
// Templates keep {{SESSION_ID}} and the data.ts placeholders; install.ts fills them.
import { createHash } from "node:crypto";
import { CONVERSATION, EARLIER_RETRO, type Step } from "./data";

export type Host = "claude" | "codex";
export type Run = "first" | "second";

const START = Date.parse("2026-11-20T08:00:00.000Z");
const PLUGIN_ROOT: Record<Host, string> = {
  claude: "/home/dev/.claude/plugins/cache/vhco-tools/vh-adlc/0.34.0",
  codex: "/home/dev/.codex/plugins/cache/vhco-tools/vh-adlc/0.34.0",
};

function steps(run: Run): Step[] {
  return run === "first" ? CONVERSATION : [...CONVERSATION, ...EARLIER_RETRO];
}

// Stable identifiers, so a rebuild reproduces the committed templates byte for byte.
function ids(seed: string) {
  let counter = 0;
  const hex = () => createHash("sha256").update(`${seed}:${counter++}`).digest("hex");
  return {
    uuid: () => { const h = hex(); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`; },
    token: (length: number) => hex().slice(0, length),
  };
}

function clock() {
  let tick = 0;
  return () => new Date(START + 7000 * tick++).toISOString();
}

function withPlugin(text: string, host: Host): string {
  return text.replaceAll("{{PLUGIN}}", PLUGIN_ROOT[host]);
}

function claude(run: Run): string {
  const id = ids(`claude-${run}`), time = clock();
  const common = { isSidechain: false, userType: "external", entrypoint: "cli", cwd: "{{REPO}}", sessionId: "{{SESSION_ID}}", version: "2.1.332", gitBranch: "main" };
  const lines: unknown[] = [];
  let parent: string | null = null;
  const push = (record: Record<string, unknown>) => {
    const uuid = id.uuid();
    lines.push({ parentUuid: parent, ...common, ...record, uuid, timestamp: time() });
    parent = uuid;
  };
  const assistant = (content: unknown[], stop: string) => push({
    type: "assistant", requestId: `req_${id.token(24)}`,
    message: { model: "claude-opus-5-5", id: `msg_${id.token(24)}`, type: "message", role: "assistant", content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 4, output_tokens: 60 } },
  });
  const tool = (name: string, input: Record<string, unknown>, output: string, error: boolean, result: Record<string, unknown>) => {
    const useId = `toolu_${id.token(24)}`;
    assistant([{ type: "tool_use", id: useId, name, input }], "tool_use");
    push({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: useId, content: output, is_error: error }] }, toolUseResult: result });
  };
  for (const step of steps(run)) {
    if ("user" in step) push({ type: "user", message: { role: "user", content: step.user } });
    else if ("assistant" in step) assistant([{ type: "text", text: step.assistant }], "end_turn");
    else if ("skill" in step) tool("Skill", { skill: `vh-adlc:${step.skill}` }, `Launching skill: vh-adlc:${step.skill}`, false, { success: true, commandName: `vh-adlc:${step.skill}` });
    else if ("shell" in step) {
      const command = withPlugin(step.shell, "claude"), output = withPlugin(step.output, "claude");
      tool("Bash", { command, description: command.split("\n")[0].slice(0, 60) }, error(step) ? `Exit code 1\n${output}` : output || "(Bash completed with no output)", error(step),
        { stdout: error(step) ? "" : output, stderr: error(step) ? output : "", interrupted: false, isImage: false });
    } else {
      const { command, preview, bytes } = step.oversized;
      const saved = "{{TOOL_RESULTS}}/monthly-csv.txt";
      const text = `<persisted-output>\nOutput too large (${(bytes / 1048576).toFixed(1)}MB). Full output saved to: ${saved}\n\nPreview (first 2KB):\n${preview}\n...\n</persisted-output>`;
      tool("Bash", { command: withPlugin(command, "claude"), description: "Print the monthly data file" }, text, false, { stdout: text, stderr: "", interrupted: false, isImage: false, persistedOutputPath: saved, persistedOutputSize: bytes });
    }
  }
  return lines.map((line) => JSON.stringify(line)).join("\n") + "\n";
}

function error(step: { error?: boolean }): boolean {
  return step.error === true;
}

function codex(run: Run): string {
  const id = ids(`codex-${run}`), time = clock();
  const records: { type: string; payload: unknown }[] = [];
  records.push({ type: "session_meta", payload: {
    id: "{{SESSION_ID}}", session_id: "{{SESSION_ID}}", timestamp: new Date(START).toISOString(), cwd: "{{REPO}}", runtime_workspace_roots: ["{{REPO}}"],
    originator: "codex_exec", cli_version: "0.172.0", source: "exec", thread_source: "user", model_provider: "openai", history_mode: "paginated",
  } });
  let turn: string | null = null;
  const finish = (last: string) => {
    if (turn) records.push({ type: "event_msg", payload: { type: "task_complete", turn_id: turn, root_turn_id: turn, last_agent_message: last } });
    turn = null;
  };
  let lastAgent = "";
  const item = (payload: Record<string, unknown>) => records.push({ type: "response_item", payload });
  const exec = (command: string, chunks: { type: string; text: string }[]) => {
    const call = `call_${id.token(32)}`;
    item({ type: "custom_tool_call", status: "completed", call_id: call, name: "exec", input: `text(await tools.exec_command({cmd: ${JSON.stringify(command)}}));` });
    item({ type: "custom_tool_call_output", call_id: call, output: [{ type: "input_text", text: "Script completed\nWall time 0.2 seconds\nOutput:\n" }, ...chunks] });
  };
  for (const step of steps(run)) {
    if ("user" in step) {
      finish(lastAgent);
      turn = id.uuid();
      records.push({ type: "event_msg", payload: { type: "task_started", turn_id: turn, root_turn_id: turn } });
      records.push({ type: "turn_context", payload: { turn_id: turn, root_turn_id: turn, cwd: "{{REPO}}", approval_policy: "on-request", sandbox_policy: { type: "workspace-write" }, model: "gpt-6.2-sol", effort: "high", summary: "none" } });
      item({ type: "message", role: "user", content: [{ type: "input_text", text: step.user }] });
    } else if ("assistant" in step) {
      lastAgent = step.assistant;
      item({ type: "message", role: "assistant", content: [{ type: "output_text", text: step.assistant }] });
    } else if ("skill" in step) {
      exec(`sed -n '1,200p' ${PLUGIN_ROOT.codex}/skills/${step.skill}/SKILL.md`, [{ type: "input_text", text: JSON.stringify({ exit_code: 0, output: `---\nname: ${step.skill}\ndescription: Review the current session and save a ranked, redacted report.\n---\n` }) }]);
    } else if ("shell" in step) {
      const output = withPlugin(step.output, "codex");
      exec(withPlugin(step.shell, "codex"), [{ type: "input_text", text: JSON.stringify({ exit_code: error(step) ? 1 : 0, output }) }]);
    } else {
      const { command, preview, tokens } = step.oversized;
      exec(withPlugin(command, "codex"), [{ type: "input_text", text: `Warning: truncated output (original token count: ${tokens})\nTotal output lines: 1\n\n${JSON.stringify({ exit_code: 0, original_token_count: tokens, output: preview })}` }]);
    }
  }
  finish(lastAgent);
  let sequence = 0;
  return records.map((record, ordinal) => {
    const shaped: Record<string, unknown> = { timestamp: time(), ordinal, type: record.type, payload: record.payload };
    if (record.type === "response_item") {
      shaped.metadata = { history_sequence: ++sequence, sampled_through_sequence: 0, client_authored: false, mcp_attribution: { status: "none" }, model_search_state: "unused" };
    }
    return JSON.stringify(shaped);
  }).join("\n") + "\n";
}

export function buildTemplates(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const run of ["first", "second"] as const) {
    out[`claude-${run}`] = claude(run);
    out[`codex-${run}`] = codex(run);
  }
  return out;
}
