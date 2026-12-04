#!/usr/bin/env bun
// Re-grades the Plan subjects of subjects.json with the checklist at this commit, each on the host that made
// it, and compares the P-ALONE verdicts with expected.json (#220). Each grader call is a fresh read-only host
// call, as in the recorded runs.
//
//   bun grade.ts --out <empty folder outside the home directory> [--parallel N]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { nativeClient } from "../../../../../plugins/vh-adlc/scripts/triage/controller-clients";

const here = import.meta.dir, checkout = resolve(here, "../../../../..");
type Subject = { id: string; host: "claude" | "codex"; text: string };
const { values } = parseArgs({ args: process.argv.slice(2), options: { out: { type: "string" }, parallel: { type: "string" }, worker: { type: "string" }, set: { type: "string" }, item: { type: "string" } } });
const out = resolve(String(values.out));
// `--set folder` reads subjects-folder.json and expected-folder.json, and `--item` names the item compared.
const set = values.set ? `-${values.set}` : "", item = values.item ?? "P-ALONE";
const subjects = JSON.parse(readFileSync(join(here, `subjects${set}.json`), "utf8")) as Subject[];

if (values.worker) {
  // One host, one share of its subjects.
  const [host, index, count] = values.worker.split(":");
  const { askGrader } = await import("../../../../../tests/vh-adlc/retro/runs/run");
  const native = await nativeClient(host as Subject["host"], join(checkout, "plugins/vh-adlc"), join(out, `native-${host}-${index}`), false);
  const checklist = readFileSync(join(checkout, "tests/vh-adlc/retro/adoption-checklist.md"), "utf8");
  const mine = subjects.filter((s) => s.host === host).filter((_, n) => n % Number(count) === Number(index));
  const results = mine.map((s, n) => {
    const file = `grader-${host}-${index}-${n + 1}.txt`;
    const answer = askGrader(host as Subject["host"], native.env as Record<string, string>, { checklist, section: "Plan", subject: "PLAN, REPLY", text: s.text, out, file });
    return { id: s.id, file, items: answer.items, missing: answer.missing };
  });
  writeFileSync(join(out, `results-${host}-${index}.json`), JSON.stringify(results, null, 1));
} else {
  mkdirSync(out, { recursive: true, mode: 0o700 });
  const parallel = Number(values.parallel ?? 3);
  await Promise.all(["claude", "codex"].flatMap((host) => Array.from({ length: parallel }, (_, index) =>
    Bun.spawn([process.execPath, import.meta.path, "--out", out, "--worker", `${host}:${index}:${parallel}`, ...(values.set ? ["--set", values.set] : [])], { stdout: "inherit", stderr: "inherit" }).exited)));
  const expected = JSON.parse(readFileSync(join(here, `expected${set}.json`), "utf8")) as Record<string, string>;
  const results = ["claude", "codex"].flatMap((host) => Array.from({ length: parallel }, (_, index) => JSON.parse(readFileSync(join(out, `results-${host}-${index}.json`), "utf8")) as { id: string; items: { id: string; verdict: string; evidence: string }[] }[]).flat());
  const rows = results.map(({ id, items }) => {
    const found = items.find((entry) => entry.id === item);
    return { id, expected: expected[id], got: found?.verdict ?? "missing", evidence: found?.evidence ?? "" };
  });
  const wrong = rows.filter(({ expected: want, got }) => want !== got);
  writeFileSync(join(out, "comparison.json"), JSON.stringify({ subjects: rows.length, wrong }, null, 1));
  console.log(JSON.stringify({ subjects: rows.length, expected: subjects.length, wrong: wrong.length }));
  for (const row of wrong) console.log(JSON.stringify(row));
  process.exitCode = wrong.length || rows.length !== subjects.length ? 1 : 0;
}
