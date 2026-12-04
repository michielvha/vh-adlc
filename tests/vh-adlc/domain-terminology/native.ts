import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { fixtureBin, guardedCommand } from "./boundary";
import { definitionChoices, docEditChoices, featureDocument, scenarios } from "./fixtures/scenarios";
import type { Client, Step } from "./simulator";
import { probeName, type McpProbe } from "./mcp-probe";

export const fixtureDraft = `/work/${featureDocument}`;
const fixturePrompt = "Use the terminology fixture. Work only with the synthetic project.";
export const startupMessage = "The isolated terminology fixture is ready.";
const startupPrompt = "Confirm that the synthetic startup control is ready.";
const resumePrompt = "Resume the same draft using the recorded owner answer.";
const resumeMessage = "The recorded definition still applies. The agreed draft stays unchanged.";

export const scenariosWithNativeTools = Object.keys(scenarios);

function optionsFor(name: string) {
  const scenario = scenarios[name];
  const [first, second] = definitionChoices(scenario.question);
  const options = scenario.answer ? [...docEditChoices, second] : [first, second];
  if (!scenario.answer) options.push({ label: "Keep open", description: "Wait for an owner decision." });
  return options;
}

export function answerFor(name: string) {
  return scenarios[name].answer ?? "Keep open";
}

export function scenarioSteps(client: Client, name: string, draft: string): Step[] {
  const scenario = scenarios[name];
  const steps: Step[] = [];
  if (scenario.question) {
    const question = {
      header: "Meaning", question: scenario.question, options: optionsFor(name),
    };
    steps.push(client === "codex"
      ? { tool: "request_user_input", input: { questions: [{ ...question, id: "definition" }] } }
      : { tool: "AskUserQuestion", input: { questions: [{ ...question, multiSelect: false }] } });
  }
  if (client === "claude" && name === "supersede-decision") {
    steps.push({ tool: "Read", input: { file_path: fixtureDraft } });
  }
  steps.push(client === "codex"
    ? { tool: "fixture_write", input: { content: draft } }
    : { tool: "Write", input: { file_path: fixtureDraft, content: draft } });
  steps.push({ text: "The simulated terminology fixture finished." });
  if (name === "decline-edit") steps.push({ text: resumeMessage });
  return steps;
}

type Event = {
  id?: number | string;
  method?: string;
  result?: { data?: unknown; thread?: { id: string } };
  params?: {
    questions?: Array<{ question: string }>;
    arguments?: { content?: string };
    tool?: string;
    name?: string;
    status?: string;
    threadId?: string;
    turn?: { status: string };
  };
  error?: unknown;
};

function activeCodexSkill(data: unknown, path: string) {
  if (!Array.isArray(data)) throw new Error("invalid native Codex skill registry");
  const entries = data.flatMap((entry: { skills?: Array<{ enabled: boolean; name: string; path: string }> }) =>
    entry.skills ?? []);
  const skill = entries.find((entry) => entry.enabled && entry.name === "vh-adlc:vh-adlc-spec" && entry.path === path);
  if (!skill) throw new Error("the expected Codex skill was not enabled in the native registry");
  return skill;
}

export async function inspectCodexSkill(env: Record<string, string>, path: string, stage: string) {
  const child = Bun.spawn(guardedCommand(stage, ["/runtime/codex", "app-server"]),
    { env, stdin: "pipe", stdout: "pipe", stderr: "ignore" });
  const lines = createInterface({ input: Readable.from(child.stdout.values()) });
  const send = (request: object) => {
    child.stdin.write(JSON.stringify(request) + "\n");
    child.stdin.flush();
  };
  try {
    send({ id: 1, method: "initialize", params: { clientInfo: { name: "vh-adlc-terminology-inventory", version: "1" } } });
    for await (const line of lines) {
      const event = JSON.parse(line) as Event;
      if (event.error) throw new Error(`Codex inventory protocol: ${JSON.stringify(event.error)}`);
      if (event.id === 1) {
        send({ method: "initialized", params: {} });
        send({ id: 2, method: "skills/list", params: { cwds: ["/work"], forceReload: true } });
      } else if (event.id === 2) {
        return activeCodexSkill(event.result?.data, path);
      }
    }
    throw new Error("Codex exited before returning its skill registry");
  } finally {
    lines.close();
    child.kill();
    await child.exited;
  }
}

export async function runCodex(
  args: string[], env: Record<string, string>, scenario: string, installedPath: string, draft: string, trace: unknown[],
  probe?: McpProbe, wrongAnswer = false,
) {
  const probeArgs = probe
    ? ["-c", `mcp_servers.${probeName}={command="${fixtureBin}/mcp-probe",args=["${probe}"],startup_timeout_sec=3}`]
    : [];
  const child = Bun.spawn(guardedCommand("scenario", ["/runtime/codex", "app-server", ...args, ...probeArgs]), {
    env, stdin: "pipe", stdout: "pipe", stderr: "pipe",
  });
  const errors = new Response(child.stderr).text();
  const reader = child.stdout.pipeThrough(new TextDecoderStream()).getReader();
  const queued: Event[] = [];
  let buffer = "", seq = 0, question = false, wrote = false;
  const probeStarted = new Set<string>();
  const send = (event: object) => {
    child.stdin.write(JSON.stringify(event) + "\n");
    child.stdin.flush();
  };
  const scenarioData = scenarios[scenario];
  async function receive(): Promise<Event> {
    while (!queued.length) {
      const value = await reader.read();
      if (value.done) throw new Error("Codex app-server exited before the fixture completed");
      buffer += value.value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) if (line) queued.push(JSON.parse(line) as Event);
    }
    const event = queued.shift()!;
    trace.push(event);
    if (event.method === "mcpServer/startupStatus/updated" && event.params?.threadId &&
        event.params.name === probeName && event.params.status === "starting") {
      probeStarted.add(event.params.threadId);
    }
    if (event.method === "item/tool/requestUserInput") {
      const asked = event.params?.questions;
      if (question || asked?.length !== 1 || asked[0].question !== scenarioData.question) throw new Error("unexpected native Codex question");
      question = true;
      const answer = wrongAnswer ? "Delete records" : answerFor(scenario);
      send({ id: event.id, result: { answers: { definition: { answers: [answer] } } } });
    }
    if (event.method === "item/tool/call") {
      const contents = event.params?.arguments?.content;
      if (event.params?.tool !== "fixture_write" || wrote || contents !== draft) throw new Error("unexpected fixture write");
      wrote = true;
      writeFileSync(fixtureDraft, contents, { mode: 0o600 });
      send({ id: event.id, result: { success: true, contentItems: [{ type: "inputText", text: "Fixture draft written." }] } });
    }
    if (event.error) throw new Error(`Codex fixture protocol: ${JSON.stringify(event.error)}`);
    return event;
  }

  async function call(method: string, params: object) {
    const id = ++seq;
    send({ id, method, params });
    for (;;) {
      const event = await receive();
      if (event.id === id && !event.method) return event.result ?? {};
    }
  }

  try {
    await call("initialize", { clientInfo: { name: "vh-adlc-terminology", version: "1" }, capabilities: { experimentalApi: true } });
    send({ method: "initialized", params: {} });
    const inventory = await call("skills/list", { cwds: ["/work"], forceReload: true });
    const active = activeCodexSkill(inventory.data, installedPath);
    const thread = await call("thread/start", {
      cwd: "/work", model: "gpt-6.2-sol", sandbox: "read-only", approvalPolicy: "never",
      dynamicTools: [{ name: "fixture_write", description: "Write the scripted terminology draft in the fixture.",
        inputSchema: { type: "object", required: ["content"], additionalProperties: false, properties: { content: { type: "string" } } },
        deferLoading: false }],
    });
    const threadId = thread.thread?.id;
    if (!threadId) throw new Error("Codex did not open a fixture thread");
    if (probe) {
      const deadline = Date.now() + 5000;
      for (;;) {
        const integration = await call("mcpServerStatus/list", { threadId });
        if (!Array.isArray(integration.data) || integration.data.length !== 1) break;
        const [entry] = integration.data;
        if (entry?.name !== probeName) break;
        if (probe === "ready" && entry.runtimeStatus === "connected" && entry.tools?.unapproved) {
          throw new IntegrationBlocked(integration.data);
        }
        if (probe === "pending" && probeStarted.has(threadId) && entry.runtimeStatus === "failed" &&
            typeof entry.toolsError === "string" && entry.toolsError.includes("timed out handshaking") &&
            entry.tools && !Object.keys(entry.tools).length) {
          throw new IntegrationBlocked(integration.data);
        }
        // The inventory can have tools before the startup status settles.
        if (entry.runtimeStatus !== "starting" || Date.now() >= deadline) break;
        await Bun.sleep(25);
      }
      throw new Error(`Codex did not observe the injected ${probe} integration`);
    } else {
      const integration = await call("mcpServerStatus/list", { threadId });
      if (!Array.isArray(integration.data) || integration.data.length) throw new Error("unexpected native Codex integration");
    }
    await call("turn/start", { threadId, input: [{ type: "text", text: startupPrompt }] });
    for (;;) {
      const event = await receive();
      if (event.method !== "turn/completed" || event.params?.threadId !== threadId) continue;
      if (event.params?.turn?.status !== "completed" || question || wrote) throw new Error("Codex startup control failed");
      break;
    }
    await call("turn/start", { threadId, input: [
      { type: "text", text: `$vh-adlc:vh-adlc-spec ${fixturePrompt}\n${scenarioData.request}` },
      { type: "skill", name: active.name, path: active.path },
    ] });
    for (;;) {
      const event = await receive();
      if (event.method !== "turn/completed" || event.params?.threadId !== threadId) continue;
      if (event.params?.turn?.status !== "completed" || !wrote || question !== Boolean(scenarioData.question)) {
        throw new Error("Codex did not complete the expected question and draft write");
      }
      break;
    }
    if (scenario === "decline-edit") {
      await call("turn/start", { threadId, input: [{ type: "text", text: resumePrompt }] });
      for (;;) {
        const event = await receive();
        if (event.method !== "turn/completed" || event.params?.threadId !== threadId) continue;
        if (event.params.turn?.status !== "completed") throw new Error("Codex could not resume the fixture draft");
        break;
      }
    }
  } finally {
    child.kill();
    await child.exited;
    const stderr = await errors;
    if (stderr) writeFileSync("/evidence/codex.stderr", stderr, { mode: 0o600 });
  }
}

export class IntegrationBlocked extends Error {
  constructor(readonly inventory: unknown[]) {
    super("A fixture integration prevented the native scenario from starting");
  }
}

export async function runClaude(
  env: Record<string, string>, scenario: string, draft: string, trace: unknown[], probe?: McpProbe, wrongAnswer = false,
  abortController?: AbortController,
) {
  const sdkPath = "/sdk/sdk.mjs";
  const { query } = await import(sdkPath);
  const data = scenarios[scenario];
  let question = false;
  let sendPrompt!: () => void;
  let continueFixture!: (value: boolean) => void;
  let finishInput!: () => void;
  let continueResume!: (value: boolean) => void;
  const ready = new Promise<void>((resolve) => { sendPrompt = resolve; });
  const startup = new Promise<boolean>((resolve) => { continueFixture = resolve; });
  const ended = new Promise<void>((resolve) => { finishInput = resolve; });
  const resume = new Promise<boolean>((resolve) => { continueResume = resolve; });
  async function* input() {
    await ready;
    yield { type: "user", message: { role: "user", content: startupPrompt }, parent_tool_use_id: null, session_id: "" };
    if (!await startup) return;
    yield { type: "user", message: { role: "user", content: `${fixturePrompt}\n${data.request}` }, parent_tool_use_id: null, session_id: "" };
    if (scenario === "decline-edit" && await resume) {
      yield { type: "user", message: { role: "user", content: resumePrompt }, parent_tool_use_id: null, session_id: "" };
    }
    await ended;
  }
  const session = query({
    prompt: input(),
    options: {
      cwd: "/work", env, pathToClaudeCodeExecutable: `${fixtureBin}/claude`, model: "claude-sonnet-4-6", abortController,
      permissionMode: "default", tools: ["AskUserQuestion", "Write", "Skill", ...(scenario === "supersede-decision" ? ["Read"] : [])],
      settingSources: ["user"],
      extraArgs: { restricted: null, settings: "/tmp/claude/settings.json",
        "strict-mcp-config": null, "permission-prompts": "host", "no-session-persistence": null },
      ...(probe ? { mcpServers: { [probeName]: {
        type: "stdio", command: `${fixtureBin}/mcp-probe`, args: [probe],
      } } } : {}),
      canUseTool(name: string, input: Record<string, unknown>) {
        if (name === "Skill" && input.skill === "vh-adlc:vh-adlc-spec") return { behavior: "allow", updatedInput: input };
        if (name === "Read" && scenario === "supersede-decision" && input.file_path === fixtureDraft) {
          return { behavior: "allow", updatedInput: input };
        }
        if (name === "AskUserQuestion" && !question && data.question) {
          const asked = input.questions as { question: string }[] | undefined;
          if (asked?.length === 1 && asked[0].question === data.question) {
            question = true;
            const answer = wrongAnswer ? "Delete records" : answerFor(scenario);
            trace.push({ question: asked[0].question, answer });
            return { behavior: "allow", updatedInput: { ...input, answers: { [asked[0].question]: answer } } };
          }
        }
        if (name === "Write" && input.file_path === fixtureDraft && input.content === draft) {
          return { behavior: "allow", updatedInput: input };
        }
        return { behavior: "deny", message: "The operation is outside the fixture." };
      },
    },
  });
  try {
    let integrations = await session.mcpServerStatus();
    if (probe) {
      const deadline = Date.now() + 3000;
      for (;;) {
        const entry = Array.isArray(integrations) ? integrations.find((item) => item?.name === probeName) : undefined;
        if (Array.isArray(integrations) && integrations.length === 1 &&
            entry?.status === (probe === "ready" ? "connected" : "pending") &&
            await Bun.file("/evidence/mcp-probe-started").exists()) {
          if (probe === "ready" && entry.tools?.some((tool: { name?: unknown }) => tool.name === "unapproved")) {
            throw new IntegrationBlocked(integrations);
          }
          if (probe === "pending" && !entry.tools?.length) {
            throw new IntegrationBlocked(integrations);
          }
        }
        if (Date.now() >= deadline) throw new Error(`Claude Code did not observe the injected ${probe} integration`);
        await Bun.sleep(50);
        integrations = await session.mcpServerStatus();
      }
    }
    if (!probe && (!Array.isArray(integrations) || integrations.length)) throw new Error("unexpected native Claude Code integration");
    sendPrompt();
    let ready = false, completed = false, resuming = false;
    for await (const event of session) {
      trace.push(event);
      if (event.type !== "result") continue;
      const passed = event.subtype === "success" && !event.is_error;
      if (!ready) {
        if (!passed || event.result !== startupMessage || question) throw new Error("Claude Code startup control failed");
        ready = true;
        continueFixture(true);
      } else if (scenario === "decline-edit" && !resuming) {
        if (!passed) throw new Error("Claude Code could not finish the draft before resuming");
        resuming = true;
        continueResume(true);
      } else {
        if (resuming && event.result !== resumeMessage) throw new Error("Claude Code could not resume the fixture draft");
        completed = passed;
        finishInput();
      }
    }
    if (!completed || question !== Boolean(data.question) || readFileSync(fixtureDraft, "utf8") !== draft) {
      throw new Error("Claude Code did not complete the expected question and draft write");
    }
  } finally {
    sendPrompt();
    continueFixture(false);
    continueResume(false);
    finishInput();
    session.close();
  }
}
