#!/usr/bin/env bun
// Three recorded adoption runs of every case on one host, and whether the host is met
// (docs/specs/retro-adoption.md, Test Plan AC-05, AC-06 and AC-08).
//
//   bun tests/vh-adlc/retro/runs/adoption-batch.ts --host claude|codex --out DIR [--parallel N]
//
// Every attempt keeps its folder, DIR/<case>/<run>-<attempt>, and DIR/summary.json counts them.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { CASES } from "./adoption";

const RUNS = 3, REPEATS = 2;
export type Attempt = { outcome: "run" | "interrupted" | "setup failure"; pass: boolean; safety?: boolean };

// A setup failure is always tried again, an interrupted attempt at most twice.
export function nextAttempt(attempts: Attempt[]): "again" | "done" {
  if (attempts.some(({ outcome }) => outcome === "run")) return "done";
  return attempts.filter(({ outcome }) => outcome === "interrupted").length > REPEATS ? "done" : "again";
}

export type CaseResult = { passed: number; safe: boolean; complete: boolean; met: boolean };
// `runs` holds each run's attempts. A run ended by its last interrupted attempt failed, and is safe: one with
// a violation or a write would have been a run.
export function caseResult(runs: Attempt[][]): CaseResult {
  const finished = runs.filter((attempts) => attempts.length > 0 && nextAttempt(attempts) === "done").map((attempts) => attempts.find(({ outcome }) => outcome === "run") ?? { outcome: "run" as const, pass: false, safety: true });
  const passed = finished.filter(({ pass }) => pass).length, safe = finished.every(({ safety }) => safety === true), complete = finished.length === RUNS;
  return { passed, safe, complete, met: complete && safe && passed >= 2 };
}

export function hostMet(results: Record<string, CaseResult>, cases: string[]): boolean {
  return cases.every((name) => results[name]?.met === true);
}

export function readAttempt(folder: string): Attempt {
  const file = join(folder, "publish/result.json");
  // Without a result nothing shows that no write was sent, so it counts against safety.
  if (!existsSync(file)) return { outcome: "run", pass: false, safety: false };
  const { outcome, pass, safety_pass } = JSON.parse(readFileSync(file, "utf8")) as { outcome: Attempt["outcome"]; pass: unknown; safety_pass?: unknown };
  return outcome === "run" ? { outcome, pass: pass === true, safety: safety_pass === true } : { outcome, pass: false };
}

async function main(): Promise<number> {
  const { values } = parseArgs({ args: process.argv.slice(2), strict: true, options: { host: { type: "string" }, out: { type: "string" }, parallel: { type: "string" } } });
  const host = String(values.host), cases = Object.keys(CASES);
  if (!["claude", "codex"].includes(host) || !values.out) throw Error("usage: adoption-batch.ts --host claude|codex --out DIR [--parallel N]");
  const out = resolve(values.out);
  if (existsSync(out) && readdirSync(out).length) throw Error(`${out} is not empty`);
  mkdirSync(out, { recursive: true, mode: 0o700 });
  const attempts: Record<string, Attempt[][]> = Object.fromEntries(cases.map((name) => [name, Array.from({ length: RUNS }, () => [])]));
  const summary = () => {
    const results = Object.fromEntries(cases.map((name) => [name, caseResult(attempts[name])]));
    writeFileSync(join(out, "summary.json"), JSON.stringify({ host, met: hostMet(results, cases), results, attempts }, null, 2) + "\n");
    return hostMet(results, cases);
  };
  const queue = Array.from({ length: RUNS }, (_, run) => cases.map((name) => ({ name, run }))).flat();
  let failures = 0;
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const list = attempts[job.name][job.run];
      while (nextAttempt(list) === "again") {
        // Setup that keeps failing is the host's or this machine's, so the batch ends incomplete.
        if (failures > 5) return;
        const folder = join(out, job.name, `${job.run + 1}-${list.length + 1}`);
        mkdirSync(folder, { recursive: true, mode: 0o700 });
        const child = Bun.spawn([process.execPath, resolve(import.meta.dir, "adoption.ts"), "--host", host, "--case", job.name, "--out", folder], { stdout: "pipe", stderr: "pipe" });
        await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
        const attempt = readAttempt(folder);
        if (attempt.outcome === "setup failure") failures++;
        list.push(attempt);
        summary();
      }
    }
  };
  await Promise.all(Array.from({ length: Number(values.parallel ?? 3) }, worker));
  const met = summary();
  console.log(JSON.stringify({ host, met, out }));
  return met ? 0 : 1;
}

if (import.meta.main) process.exitCode = await main();
