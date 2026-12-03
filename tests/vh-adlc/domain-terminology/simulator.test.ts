import { expect, test } from "bun:test";
import { hostEnvCanary, hostFileCanary } from "./boundary";
import { startSimulator } from "./simulator";

test("an unexpected tool closes the invocation before any fixture operation", async () => {
  let calls = 0;
  const simulator = startSimulator("codex", new Set(["fixture_read"]), () => {
    calls++;
    return { text: "fixture response" };
  });
  const send = (name: string) => fetch(`${simulator.url}/v1/responses`, {
    method: "POST",
    body: JSON.stringify({ tools: [{ type: "function", name }] }),
  });
  try {
    expect((await send("fixture_read")).status).toBe(200);
    expect((await send("unexpected_connector")).status).toBe(422);
    expect((await send("fixture_read")).status).toBe(409);
    expect(calls).toBe(1);
  } finally {
    simulator.close();
  }
});

test("a pending integration closes the invocation even with a clean initial tool list", async () => {
  let calls = 0;
  const simulator = startSimulator("codex", new Set(["fixture_read"]), () => {
    calls++;
    return { text: "fixture response" };
  }, { pendingIntegration: true });
  const send = () => fetch(`${simulator.url}/v1/responses`, {
    method: "POST",
    body: JSON.stringify({ tools: [{ type: "function", name: "fixture_read" }] }),
  });
  try {
    const first = await send();
    expect(first.status).toBe(422);
    expect(await first.text()).toContain("pending fixture integration");
    expect((await send()).status).toBe(409);
    expect(calls).toBe(0);
  } finally {
    simulator.close();
  }
});

test("the simulator rejects a leaked host header before any scripted operation", async () => {
  let calls = 0;
  const simulator = startSimulator("codex", new Set(), () => {
    calls++;
    return { text: "fixture response" };
  });
  const send = (headers?: Record<string, string>) => fetch(`${simulator.url}/v1/responses`, {
    method: "POST", headers, body: JSON.stringify({ tools: [] }),
  });
  try {
    expect((await send({ "X-Fixture-Host": hostEnvCanary })).status).toBe(422);
    expect(simulator.hostCanaryObserved).toBe(true);
    expect((await send()).status).toBe(409);
    expect(calls).toBe(0);
  } finally {
    simulator.close();
  }
});

for (const [client, endpoint] of [["codex", "responses"], ["claude", "messages"]] as const) {
  test.each([hostEnvCanary, hostFileCanary])(`${client} rejects a request body containing %s`, async (canary) => {
    let calls = 0;
    const simulator = startSimulator(client, new Set(), () => {
      calls++;
      return { text: "fixture response" };
    });
    const send = (content?: string) => fetch(`${simulator.url}/v1/${endpoint}`, {
      method: "POST", body: JSON.stringify({ tools: [], input: [{ content }] }),
    });
    try {
      const first = await send(canary);
      expect(first.status).toBe(422);
      expect(await first.text()).not.toContain(canary);
      expect(simulator.hostCanaryObserved).toBe(true);
      expect((await send()).status).toBe(409);
      expect(calls).toBe(0);
    } finally {
      simulator.close();
    }
  });
}

test("local Messages replies use the native streaming event shape", async () => {
  const simulator = startSimulator("claude", new Set(), () => ({ text: "fixture response" }));
  try {
    const result = await fetch(`${simulator.url}/v1/messages?beta=true`, {
      method: "POST", body: JSON.stringify({ tools: [] }),
    });
    expect(result.headers.get("content-type")).toBe("text/event-stream");
    const reply = await result.text();
    expect(reply).toContain("event: message_start");
    expect(reply).toContain("event: message_stop");
    expect(reply).toContain("fixture response");
  } finally {
    simulator.close();
  }
});

test("overlapping requests cannot consume another scripted step", async () => {
  let markStarted!: () => void;
  let markOverlap!: () => void;
  let release!: () => void;
  const started = new Promise<void>((resolve) => { markStarted = resolve; });
  const secondHandler = new Promise<void>((resolve) => { markOverlap = resolve; });
  const hold = new Promise<void>((resolve) => { release = resolve; });
  let calls = 0;
  const simulator = startSimulator("codex", new Set(), async () => {
    calls++;
    markStarted();
    if (calls === 2) markOverlap();
    await hold;
    return { text: "fixture response" };
  });
  const send = () => fetch(`${simulator.url}/v1/responses`, {
    method: "POST", body: JSON.stringify({ tools: [] }),
  });
  try {
    const first = send();
    await started;
    const overlap = send();
    await Promise.race([overlap, secondHandler]);
    release();
    const replies = await Promise.all([first, overlap]);
    expect(replies.map((reply) => reply.status)).toEqual([409, 409]);
    expect(calls).toBe(1);
    expect((await send()).status).toBe(409);
  } finally {
    release();
    simulator.close();
  }
});
