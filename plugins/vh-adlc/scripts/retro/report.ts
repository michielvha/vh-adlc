// Legacy reports: the Markdown files earlier versions saved, each ending in a `retro-report` YAML block.
// They are read only for the machine fields of that block, checked against the same fixed alphabets as a
// new record; their prose, homes and summaries are never returned (owner decision 2026-11-28, "101 b").
// A reason names what failed, never the value (R-21 F-06).
import { checkCandidate, REPORT_NAME, type Checked, type MachineCandidate } from "./record";

const LEGACY_FORMAT = 1;

export function legacyCandidates(original: string): Checked {
  const text = original.replaceAll("\r\n", "\n");
  const last = [...text.matchAll(/^```retro-report[ \t]*\n([\s\S]*?)^```[ \t]*$/gm)].at(-1);
  if (!last) return { ok: false, reason: "the legacy report has no retro-report block", newer: false };
  let data: unknown;
  try { data = Bun.YAML.parse(last[1]); } catch { return { ok: false, reason: "the legacy report's block does not parse", newer: false }; }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return { ok: false, reason: "the legacy report's block is not a mapping", newer: false };
  const block = data as Record<string, unknown>;
  if (block.format !== LEGACY_FORMAT) return { ok: false, reason: "the legacy report's block has an unknown format", newer: false };
  if (!Array.isArray(block.candidates)) return { ok: false, reason: "the legacy report's block has no candidates list", newer: false };
  const candidates: MachineCandidate[] = [];
  for (const [index, entry] of block.candidates.entries()) {
    // A legacy reference that is not a report name save could print is dropped, not repeated (R-21 F-07).
    const item = typeof entry === "object" && entry !== null && !Array.isArray(entry) ? { ...(entry as Record<string, unknown>) } : entry;
    if (typeof item === "object" && item !== null && Array.isArray((item as Record<string, unknown>).recurs)) {
      (item as Record<string, unknown>).recurs = ((item as Record<string, unknown>).recurs as unknown[]).filter((name) => typeof name === "string" && REPORT_NAME.test(name));
    }
    const checked = checkCandidate(item, `legacy candidate ${index + 1}`, { extraFields: true });
    if (!checked.ok) return { ok: false, reason: checked.reason, newer: false };
    candidates.push(checked.candidate);
  }
  return { ok: true, candidates };
}
