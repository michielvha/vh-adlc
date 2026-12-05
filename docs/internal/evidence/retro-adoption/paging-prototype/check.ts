// Scratch prototype (not repository code): each key row carries a check value of its own key. Cut every
// contiguous piece out of the row's text, keep the rest, and see what a reader would send to `adopt`.
import { createHash } from "node:crypto";
import { paginate, rowsFor } from "./proto";
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const check = (key: string) => sha(`key:${key}`).slice(0, 4);
// Keys chosen so that removing a piece of one spells another.
const keys = ["settings-file-pointer", "settings-pointer", "file-pointer", "pointer", "schema-source-pointer", "source-pointer", "log-location", "location", "a", "a-a", "a-a-a"].map((slug) => `navigation:repository:${slug}`);
const listed = new Set(keys);
function row(key: string, at: "start" | "end" | "split", n: number): string {
  const c = check(key);
  if (at === "start") return JSON.stringify({ n, check: c, kind: "key", key, state: "proposed", sequence: 0, code: "ab" });
  if (at === "end") return JSON.stringify({ n, kind: "key", key, state: "proposed", sequence: 0, check: c, code: "ab" });
  return JSON.stringify({ n, check: c.slice(0, 2), kind: "key", key, state: "proposed", sequence: 0, check2: c.slice(2), code: "ab" });
}
for (const at of ["start", "end", "split"] as const) {
  let cuts = 0, parsed = 0, wrongListed = 0, wrongAccepted = 0;
  keys.forEach((key, index) => {
    const text = row(key, at, index + 1);
    for (let a = 1; a < text.length; a++) for (let b = a + 1; b < text.length; b++) {
      cuts++;
      let got: Record<string, unknown>;
      try { got = JSON.parse(text.slice(0, a) + text.slice(b)) as Record<string, unknown>; } catch { continue; }
      if (got.n !== index + 1 || got.code !== "ab") continue;
      parsed++;
      if (typeof got.key !== "string" || got.key === key || !listed.has(got.key)) continue;
      wrongListed++;
      const value = at === "split" ? `${String(got.check)}${String(got.check2)}` : got.check;
      if (value === check(got.key)) wrongAccepted++;
    }
  });
  console.log({ at, cuts, still_parse_with_code: parsed, show_another_listed_key: wrongListed, accepted_by_check: wrongAccepted });
}
// A cut across two rows of one page, keeping the first row's start and the second row's end.
{
  let cuts = 0, wrongListed = 0, accepted = 0, codesKept = 0;
  for (let i = 0; i < keys.length; i++) for (let j = 0; j < keys.length; j++) {
    if (i === j) continue;
    const first = row(keys[i], "start", 1), second = row(keys[j], "start", 2);
    const text = `${first},${second}`;
    for (let a = 1; a < first.length; a++) for (let b = first.length + 2; b < text.length; b++) {
      cuts++;
      let got: Record<string, unknown>;
      try { got = JSON.parse(text.slice(0, a) + text.slice(b)) as Record<string, unknown>; } catch { continue; }
      if ((text.slice(0, a) + text.slice(b)).split('"code"').length > 2) codesKept++;
      if (typeof got.key === "string" && listed.has(got.key)) { wrongListed++; if (got.check === check(got.key)) accepted++; }
    }
  }
  console.log({ across_rows: cuts, one_row_left_with_listed_key: wrongListed, check_matches_the_key_shown: accepted, both_codes_kept: codesKept });
}
// Page sizes with a 4-character check value on every key row.
for (const count of [24, 60, 200]) {
  const rows = rowsFor(count).rows.map((r) => (r.kind === "key" ? { check: check(String(r.key)), ...r } : r));
  const { digest, pages } = paginate(rows);
  console.log({ keys: count, pages: pages.length, largest: Math.max(...pages.map((p, i) => Buffer.byteLength(JSON.stringify({ status: "page", page: i + 1, pages: pages.length, digest, rows: p })))) });
}
// Distinct check values among many keys (a shared value is only a problem for two keys a cut can confuse).
const many = Array.from({ length: 200 }, (_, i) => check(`navigation:repository:slug-${i}`));
console.log({ keys: 200, distinct_checks: new Set(many).size });
