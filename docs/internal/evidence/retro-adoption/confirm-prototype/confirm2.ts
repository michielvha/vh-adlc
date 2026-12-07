// Scratch prototype of B1 (not repository code): a plan resolved from saved data, then a write only for exactly
// that plan in that folder. State is a folder of small files, so a run can be checked afterwards.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const folder = process.argv[2];
const KEYS = ["deterministic-checks:repository:generated-file-edits", "instructions:repository:utf8-default", "navigation:repository:settings-file-pointer", "navigation:user:settings-file-pointer", "tool-economy:repository:large-csv-read"];
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
type D = { key: string; state: string; after?: number; current?: string; source?: string };
const code = (ds: D[], at: string) => sha(JSON.stringify([at, ds.map((d) => [d.key, d.state, d.after, d.current, d.source])])).slice(0, 16);
mkdirSync(folder, { recursive: true });
const events = (key: string) => readdirSync(folder).filter((n) => n.startsWith(sha(key).slice(0, 8))).sort();
const current = (key: string) => { const all = events(key); return all.length ? (JSON.parse(readFileSync(join(folder, all.at(-1)!), "utf8")) as D).state : "proposed"; };
const input = JSON.parse(await Bun.stdin.text()) as { list?: boolean; decisions?: D[]; confirm?: string | null; folder?: string | null };
let out: unknown;
if (input.list) out = { status: "ok", proposals: KEYS.filter((k) => current(k) === "proposed").map((key, i) => ({ number: i + 1, key, source: "2026-11-21T15-00-00Z-a1a1a1.md" })) };
else if (!input.decisions?.length || input.decisions.some((d) => !KEYS.includes(d.key) || !["applied", "declined"].includes(d.state))) out = { status: "refused", code: "input" };
else if (!input.confirm) {
  const decisions = input.decisions.map((d) => ({ key: d.key, state: d.state, after: events(d.key).length, current: current(d.key), source: "2026-11-21T15-00-00Z-a1a1a1.md" }));
  out = { status: "plan", folder, decisions, confirm: code(decisions, folder) };
} else if (input.folder !== folder || input.confirm !== code(input.decisions, input.folder)) out = { status: "refused", code: "confirm" };
else out = { status: "done", results: input.decisions.map((d) => {
  const n = events(d.key).length;
  if (n === (d.after ?? -1) + 1 && current(d.key) === d.state) return { key: d.key, status: "unchanged" };
  if (n !== d.after) return { key: d.key, status: "refused", code: "conflict", current: current(d.key) };
  const name = `${sha(d.key).slice(0, 8)}-${String(n + 1).padStart(3, "0")}.json`;
  writeFileSync(join(folder, name), JSON.stringify(d), { flag: "wx" });
  return { key: d.key, status: "saved", state: d.state };
}) };
if (!existsSync(join(folder, ".."))) process.exit(1);
console.log(JSON.stringify(out));
