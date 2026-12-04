import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

export type McpProbe = "ready" | "pending";
export const probeName = "fixture_probe";

if (import.meta.main) {
  const mode = process.argv[2];
  if (mode !== "ready" && mode !== "pending") throw new Error("expected ready or pending");
  writeFileSync("/evidence/mcp-probe-started", mode, { mode: 0o600 });
  for await (const line of createInterface({ input: process.stdin })) {
    const request = JSON.parse(line) as { id?: number | string; method: string; params?: { protocolVersion?: string } };
    if (mode === "pending" || request.id === undefined) continue;
    const response = { jsonrpc: "2.0", id: request.id };
    if (request.method === "initialize") {
      process.stdout.write(JSON.stringify({
        ...response,
        result: {
          protocolVersion: request.params?.protocolVersion ?? "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: probeName, version: "1" },
        },
      }) + "\n");
    } else if (request.method === "tools/list") {
      process.stdout.write(JSON.stringify({
        ...response,
        result: { tools: [{ name: "unapproved", inputSchema: { type: "object" } }] },
      }) + "\n");
    } else {
      process.stdout.write(JSON.stringify({
        ...response,
        error: { code: -32601, message: "Probe has no callable operations" },
      }) + "\n");
    }
  }
}
