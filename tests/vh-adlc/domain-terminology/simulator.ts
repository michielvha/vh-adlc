import { containsHostCanary } from "./boundary";

export type Client = "codex" | "claude";
export type Step = { text: string } | { tool: string; input: Record<string, unknown> };

function responses(step: Step, id: string): [string, object][] {
  const item = "tool" in step
    ? { id: `fc_${id}`, type: "function_call", call_id: `call_${id}`, name: step.tool, arguments: JSON.stringify(step.input), status: "completed" }
    : { id: `msg_${id}`, type: "message", role: "assistant", status: "completed",
      content: [{ type: "output_text", text: step.text, annotations: [] }] };
  const response = {
    id: `resp_${id}`, object: "response", created_at: 0, status: "completed",
    model: "gpt-6.2-sol", output: [item], usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
  };
  return [
    ["response.created", { response: { ...response, status: "in_progress", output: [] } }],
    ["response.output_item.added", { output_index: 0, item: "tool" in step
      ? { ...item, arguments: "", status: "in_progress" }
      : { ...item, content: [], status: "in_progress" } }],
    "tool" in step
      ? ["response.function_call_arguments.delta", { output_index: 0, item_id: item.id, delta: JSON.stringify(step.input) }]
      : ["response.output_text.delta", { output_index: 0, content_index: 0, item_id: item.id, delta: step.text }],
    ["response.output_item.done", { output_index: 0, item }],
    ["response.completed", { response }],
  ];
}

function messages(step: Step, id: string): [string, object][] {
  const tool = "tool" in step;
  return [
    ["message_start", { message: { id: `msg_${id}`, type: "message", role: "assistant", content: [],
      model: "claude-sonnet-4-6", stop_reason: null, stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 } } }],
    ["content_block_start", { index: 0, content_block: tool
      ? { type: "tool_use", id: `toolu_${id}`, name: step.tool, input: {} }
      : { type: "text", text: "" } }],
    ["content_block_delta", { index: 0, delta: tool
      ? { type: "input_json_delta", partial_json: JSON.stringify(step.input) }
      : { type: "text_delta", text: step.text } }],
    ["content_block_stop", { index: 0 }],
    ["message_delta", { delta: { stop_reason: tool ? "tool_use" : "end_turn", stop_sequence: null },
      usage: { output_tokens: 1 } }],
    ["message_stop", {}],
  ];
}

function declaredTools(input: Record<string, unknown>): string[] {
  const tools = input.tools ?? [];
  if (!Array.isArray(tools)) throw new Error("invalid model tool declarations");
  return tools.flatMap((tool: Record<string, unknown>) => {
    if (typeof tool?.name !== "string" || tool.defer_loading || tool.type && tool.type !== "function" && tool.type !== "namespace") {
      throw new Error(`unsupported model tool declaration: ${String(tool?.type)}`);
    }
    if (tool.type === "namespace") {
      if (!Array.isArray(tool.tools)) throw new Error("invalid namespaced tools");
      return declaredTools({ tools: tool.tools }).map((name) => `${tool.name}.${name}`);
    }
    return [tool.name];
  });
}

export function startSimulator(
  client: Client,
  allowlist: ReadonlySet<string>,
  next: (input: Record<string, unknown>, names: string[]) => Step | Promise<Step>,
  { pendingIntegration = false }: { pendingIntegration?: boolean } = {},
) {
  let stopped = false;
  let busy = false;
  let requests = 0;
  let receivedRequests = 0;
  let hostCanaryObserved = false;
  const path = client === "codex" ? "/v1/responses" : "/v1/messages";
  const server = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    async fetch(request) {
      if (new URL(request.url).pathname !== path || request.method !== "POST") return new Response("Fixture endpoint only", { status: 404 });
      receivedRequests++;
      if (stopped || busy) {
        stopped = true;
        return new Response("Fixture invocation closed", { status: 409 });
      }
      busy = true;
      try {
        if ([...request.headers.values()].some(containsHostCanary)) {
          hostCanaryObserved = true;
          throw new Error("host canary reached fixture request headers");
        }
        const input = await request.json() as Record<string, unknown>;
        if (containsHostCanary(JSON.stringify(input))) {
          hostCanaryObserved = true;
          throw new Error("host canary reached fixture request body");
        }
        const names = declaredTools(input);
        const unknown = names.filter((name) => !allowlist.has(name));
        if (unknown.length) throw new Error(`unexpected model tools: ${unknown.join(", ")}`);
        if (pendingIntegration) throw new Error("pending fixture integration");
        if (request.signal.aborted || stopped) throw new Error("fixture invocation closed");
        const step = await next(input, names);
        if (stopped) return new Response("Fixture invocation closed", { status: 409 });
        const id = `fixture_${++requests}`;
        const events = client === "codex" ? responses(step, id) : messages(step, id);
        const wire = events.map(([type, data], sequence_number) =>
          `event: ${type}\ndata: ${JSON.stringify({ type, sequence_number, ...data })}\n\n`).join("");
        return new Response(wire, { headers: { "Content-Type": "text/event-stream" } });
      } catch (error) {
        stopped = true;
        const message = error instanceof Error ? error.message : "invalid fixture request";
        return Response.json({ error: { type: "invalid_request_error", message } }, { status: 422 });
      } finally {
        busy = false;
      }
    },
  });
  return {
    url: `http://127.0.0.1:${server.port}`,
    get receivedRequests() { return receivedRequests; },
    get hostCanaryObserved() { return hostCanaryObserved; },
    refuse: () => { stopped = true; },
    close: () => server.stop(true),
  };
}
