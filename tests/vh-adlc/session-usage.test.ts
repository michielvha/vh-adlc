// Tests for docs/internal/evidence/session-usage/measure.py, the script that measures what Claude Code
// sessions carried (docs/specs/session-context-rules.md). It prints totals only, so the fixture marks
// every tool input and every tool result and the output must hold neither mark.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..", "..");
const SCRIPT = join(ROOT, "docs", "internal", "evidence", "session-usage", "measure.py");

type Call = { request: string; at: string; usage: [number, number, number, number] };

// One transcript: each call asks for a tool and gets its result back.
function transcript(calls: Call[]): string {
  const lines = calls.flatMap(({ request, at, usage: [input, write, read, output] }, i) => {
    const id = `toolu_${request}_${i}`;
    return [
      {
        type: "assistant",
        requestId: request,
        timestamp: at,
        message: {
          id: `msg_${request}`,
          usage: { input_tokens: input, cache_creation_input_tokens: write, cache_read_input_tokens: read, output_tokens: output },
          content: [{ type: "tool_use", id, name: "Bash", input: { command: `echo MARK-IN-${i}` } }],
        },
      },
      { type: "user", timestamp: at, message: { content: [{ type: "tool_result", tool_use_id: id, content: `MARK-OUT-${i}` }] } },
    ];
  });
  return lines.map((line) => JSON.stringify(line)).join("\n") + "\n";
}

const at = (time: string) => `2026-12-22T${time}:00Z`;

// The second transcript repeats a request ID, as a transcript does once per content block.
// The third has one gap of 90 minutes.
const TRANSCRIPTS: Call[][] = [
  [
    { request: "a1", at: at("09:00"), usage: [1, 10, 100, 1000] },
    { request: "a2", at: at("09:01"), usage: [2, 20, 200, 2000] },
    { request: "a3", at: at("09:02"), usage: [3, 30, 300, 3000] },
  ],
  [
    { request: "b1", at: at("10:00"), usage: [4, 40, 400, 4000] },
    { request: "b1", at: at("10:00"), usage: [4, 40, 400, 4000] },
    { request: "b2", at: at("10:01"), usage: [5, 50, 500, 5000] },
    { request: "b3", at: at("10:02"), usage: [6, 60, 600, 6000] },
  ],
  [
    { request: "c1", at: at("11:00"), usage: [7, 70, 700, 7000] },
    { request: "c2", at: at("12:30"), usage: [8, 80, 800, 8000] },
    { request: "c3", at: at("12:31"), usage: [9, 90, 900, 9000] },
  ],
];

let dir = "";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "vh-adlc-session-usage-"));
  mkdirSync(join(dir, "project"));
  TRANSCRIPTS.forEach((calls, i) => writeFileSync(join(dir, "project", `session-${i}.jsonl`), transcript(calls)));
});

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe("session usage measurement", () => {
  test("prints the fixture's totals and no text from a tool input or result", () => {
    // No skip without python3: a missing interpreter fails the test instead of leaving it unproven.
    const result = Bun.spawnSync(["python3", "-I", SCRIPT, "--root", dir], { stdout: "pipe", stderr: "pipe" });
    const output = result.stdout.toString() + result.stderr.toString();
    expect(output).not.toContain("Traceback");
    expect(result.exitCode).toBe(0);
    expect(output).toMatch(/^sessions: 3, calls: 9, /m);
    for (const [name, total] of [["uncached input", "45"], ["cache write", "450"], ["cache read", "4,500"], ["output", "45,000"]]) {
      expect(output).toMatch(new RegExp(`^ +${name} +${total} `, "m"));
    }
    expect(output).toMatch(/^ +calls after more than 60 minutes idle: 1,/m);
    expect(output).not.toContain("MARK-IN");
    expect(output).not.toContain("MARK-OUT");
  });
});
