// Scratch prototype of option B (not repository code): one bounded result, and a key accepted only with its
// own number, its place among all keys sorted.
const MAX = 8000;
const CATS = ["navigation", "deterministic-checks", "review-standards", "instructions", "tool-economy", "information-access"];
const HOMES = ["vh-adlc", "repository", "user"];
type K = { key: string; state: string; sequence: number; source: string };
export function bounded(keys: K[]) {
  const sorted = [...keys].sort((a, b) => (a.key < b.key ? -1 : 1));
  const number = new Map(sorted.map((k, i) => [k.key, i + 1]));
  const counts: Record<string, number[]> = {};
  for (const k of keys) {
    const [c, h] = k.key.split(":");
    const cell = (counts[`${c}:${h}`] ??= [0, 0, 0]);
    cell[k.state === "proposed" ? 0 : k.state === "applied" ? 1 : 2]++;
  }
  const eligible = keys.filter((k) => k.state === "proposed").sort((a, b) => (a.source < b.source ? 1 : a.source > b.source ? -1 : a.key < b.key ? -1 : 1));
  const decided = keys.filter((k) => k.state !== "proposed").sort((a, b) => (a.source < b.source ? 1 : a.source > b.source ? -1 : a.key < b.key ? -1 : 1));
  const out: Record<string, unknown> = { status: "ok", folder: "/Users/" + "x".repeat(80) + "/vh-adlc/retro/repository-0123456789ab", keys: keys.length, counts, eligible: eligible.length, proposals: eligible.slice(0, 20).map((k) => ({ number: number.get(k.key), key: k.key, sequence: k.sequence, source: k.source })), decided: decided.length, decisions: [] as unknown[] };
  for (const k of decided.slice(0, 10)) {
    const row = { number: number.get(k.key), key: k.key, state: k.state, sequence: k.sequence, report: k.source, retros_since: 12, recurred: 3, recurred_in: [k.source, k.source, k.source] };
    (out.decisions as unknown[]).push(row);
    if (Buffer.byteLength(JSON.stringify(out)) > MAX) { (out.decisions as unknown[]).pop(); break; }
  }
  return { out, number, sorted };
}
const long = (i: number) => `${CATS[i % 6]}:${HOMES[i % 3]}:${"w".repeat(120)}`.slice(0, 114) + `-${String(i).padStart(4, "0")}`;
for (const [name, n, make] of [["short slugs", 24, (i: number) => `${CATS[i % 6]}:repository:problem-${i}`], ["120-character keys", 400, long]] as const) {
  const keys = Array.from({ length: n }, (_, i) => ({ key: make(i), state: i % 2 ? "proposed" : "applied", sequence: i % 2 ? 0 : 123456, source: `2026-11-${String((i % 28) + 1).padStart(2, "0")}T15-00-00Z-a1a1a1.json` }));
  const { out } = bounded(keys);
  console.log({ name, keys: n, bytes: Buffer.byteLength(JSON.stringify(out)) + 1, proposals: (out.proposals as unknown[]).length, decisions: (out.decisions as unknown[]).length, longest_key: Math.max(...keys.map((k) => k.key.length)) });
}
// Every contiguous cut of a list of confusable keys: is any number-and-key pair that appears accepted and wrong?
const slugs = ["settings-file-pointer", "settings-pointer", "file-pointer", "pointer", "schema-source-pointer", "source-pointer", "a", "a-a", "a-a-a", "b", "c", "d"];
const keys = slugs.map((slug) => ({ key: `navigation:repository:${slug}`, state: "proposed", sequence: 0, source: "2026-11-21T15-00-00Z-a1a1a1.md" }));
const { out, number, sorted } = bounded(keys);
const text = JSON.stringify(out.proposals);
const truth = new Set(sorted.map((k, i) => `${i + 1}|${k.key}`));
let cuts = 0, pairs = 0, wrong = 0, refused = 0;
for (let a = 1; a < text.length; a++) for (let b = a + 1; b <= text.length; b++) {
  cuts++;
  const rest = text.slice(0, a) + text.slice(b);
  for (const m of rest.matchAll(/"number":(\d+),"key":"([^"]*)"/g)) {
    pairs++;
    const n = Number(m[1]);
    if (number.get(m[2]) === n) { if (!truth.has(`${n}|${m[2]}`)) wrong++; } else refused++;
  }
}
console.log({ list_bytes: text.length, cuts, pairs_shown: pairs, accepted_but_wrong: wrong, refused_mismatch: refused });
