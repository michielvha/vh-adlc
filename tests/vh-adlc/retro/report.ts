// Shared fixtures for the retro script tests: report text and a runner for the CLI.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const cli = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/retro/cli.ts");
export const reference = resolve(import.meta.dir, "../../../plugins/vh-adlc/references/retro.md");

export type Candidate = Record<string, unknown>;

export function candidate(overrides: Candidate = {}): Candidate {
  return {
    key: "navigation:repository:settings-file-pointer", category: "navigation", home: "AGENTS.md",
    home_class: "repository", severity: "medium", status: "new", recurs: [],
    summary: "Point to the settings file from AGENTS.md", ...overrides,
  };
}

function yamlValue(value: unknown): string {
  return JSON.stringify(value);
}

// The structured record save stores (owner decision 2026-11-28, "101 b"): machine fields only.
export type Machine = { key: string; category: string; home_class: string; severity: string; status: string; recurs: string[] };

// Overrides may name fields outside the record, to test that save refuses them.
export function machine(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { key: "navigation:repository:settings-file-pointer", category: "navigation", home_class: "repository", severity: "medium", status: "new", recurs: [], ...overrides };
}

export function record(candidates: Record<string, unknown>[] = [machine()], format: unknown = 2, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ format, candidates, ...extra }) + "\n";
}

export function block(candidates: Candidate[], format: unknown = 1): string {
  const lines = ["```retro-report", `format: ${yamlValue(format)}`, "candidates:"];
  for (const item of candidates) {
    const entries = Object.entries(item);
    entries.forEach(([field, value], index) => lines.push(`${index === 0 ? "  - " : "    "}${field}: ${yamlValue(value)}`));
  }
  lines.push("```");
  return lines.join("\n");
}

export function report(body: string, candidates: Candidate[] = [candidate()], format: unknown = 1): string {
  return `# Session retrospective\n\n${body}\n\n${block(candidates, format)}\n`;
}

export type Run = { code: number | null; body: Record<string, unknown>; stdout: string };

export function run(args: string[], input = "", env: Record<string, string | undefined> = process.env, umask?: string): Run {
  const command = umask === undefined ? [process.execPath, cli, ...args] : ["/bin/sh", "-c", `umask ${umask} && exec "$0" "$@"`, process.execPath, cli, ...args];
  const child = Bun.spawnSync(command, { env, stdin: new TextEncoder().encode(input), stdout: "pipe", stderr: "pipe" });
  const stdout = child.stdout.toString();
  let body: Record<string, unknown>;
  try { body = JSON.parse(stdout) as Record<string, unknown>; } catch { throw Error(`not JSON (${child.exitCode}): ${stdout}${child.stderr.toString()}`); }
  return { code: child.exitCode, body, stdout };
}

export function scratchRoots() {
  const roots: string[] = [];
  return {
    make(label: string): string { const root = mkdtempSync(join(tmpdir(), `vh-feature-retro-${label}-`)); roots.push(root); return root; },
    clean(): void { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); },
  };
}
