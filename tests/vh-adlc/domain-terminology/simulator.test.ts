import { expect, test } from "bun:test";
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
