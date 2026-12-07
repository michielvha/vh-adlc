// Scratch prototype of A2 (not repository code): pages of at most 8,000 bytes, a code on every row, the
// next page only for the codes of the page before, then a ticket over the set of keys.
import { createHash } from "node:crypto";
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const MAX = 8000;
const total = Number(process.env.PROTO_KEYS ?? process.argv[2] ?? 24);
const cats = ["navigation", "deterministic-checks", "review-standards", "instructions", "tool-economy", "information-access"];
type Row = Record<string, unknown>;
export function rowsFor(count: number): { rows: Row[]; keys: string[] } {
  const rows: Row[] = [{ kind: "total", proposed: count, applied: 0, declined: 0, latest_unreadable: 0 }];
  for (const category of cats) rows.push({ kind: "count", category, home_class: "repository", proposed: 4, applied: 0, declined: 0 });
  const keys: string[] = [];
  for (let i = 1; i <= count; i++) {
    const key = `${cats[i % cats.length]}:repository:sample-problem-slug-${i}`;
    keys.push(key);
    rows.push({ kind: "key", key, state: "proposed", sequence: 0, basis: "latest", event: null, event_report: null, listed_in: 1, latest_report: "2026-11-21T15-00-00Z-a1a1a1.md", latest_status: "new", ...(i <= 20 ? { closing: i, source: "2026-11-21T15-00-00Z-a1a1a1.md" } : {}) });
  }
  return { rows, keys };
}
export function paginate(rows: Row[]) {
  const digest = sha(JSON.stringify(rows)).slice(0, 16);
  const pages: Row[][] = [[]];
  let size = 200;
  rows.forEach((row, index) => {
    const full = { n: index + 1, ...row, code: sha(`${digest}:${index + 1}`).slice(0, 2) };
    const bytes = Buffer.byteLength(JSON.stringify(full)) + 1;
    if (size + bytes > MAX && pages.at(-1)!.length) { pages.push([]); size = 200; }
    pages.at(-1)!.push(full); size += bytes;
  });
  return { digest, pages };
}
export function answer(input: { page: number; digest: string | null; proof: string | null }, count: number): Row {
  const { rows, keys } = rowsFor(count);
  const { digest, pages } = paginate(rows);
  const { page } = input;
  if (page === 1) { if (input.digest !== null || input.proof !== null) return { status: "refused", reason: "page 1 takes no digest or proof" }; }
  else {
    if (input.digest !== digest) return { status: "changed", reason: "the result changed; start again at page 1" };
    if (page < 2 || page > pages.length + 1) return { status: "refused", reason: "no such page" };
    const want = pages[page - 2].map((row) => row.code).join("");
    if (input.proof !== want) return { status: "refused", reason: `proof does not match page ${page - 1}` };
  }
  if (page === pages.length + 1) return { status: "verified", ticket: sha("ticket:" + [...keys].sort().join("\n")).slice(0, 16) };
  return { status: "page", page, pages: pages.length, digest, first: pages[page - 1][0].n, last: pages[page - 1].at(-1)!.n, rows: pages[page - 1] };
}
if (import.meta.main) {
  if (process.argv[2] === "selftest") {
    for (const count of [0, 10, 24, 60, 200]) {
      const { digest, pages } = paginate(rowsFor(count).rows);
      const sizes = pages.map((rows, i) => Buffer.byteLength(JSON.stringify({ status: "page", page: i + 1, pages: pages.length, digest, first: rows[0].n, last: rows.at(-1)!.n, rows })));
      console.log({ keys: count, pages: pages.length, rows: pages.map((p) => p.length), sizes });
      // Remove every possible contiguous block of rows from every page: how often does the remaining text verify?
      let tried = 0, passed = 0;
      pages.forEach((rows, p) => {
        for (let a = 0; a < rows.length; a++) for (let b = a + 1; b <= rows.length; b++) {
          if (b - a === rows.length) continue;
          const proof = rows.filter((_, i) => i < a || i >= b).map((r) => r.code).join("");
          tried++;
          const got = answer({ page: p + 2, digest, proof }, count);
          if (got.status !== "refused") passed++;
        }
      });
      console.log({ cuts_tried: tried, cuts_that_verified: passed });
    }
  } else {
    const input = JSON.parse(await Bun.stdin.text());
    console.log(JSON.stringify(answer(input, total)));
  }
}
