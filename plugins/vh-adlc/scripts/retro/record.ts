// The structured record a retro run saves (owner decision 2026-11-28, "101 b"): machine fields only, each
// from a fixed alphabet, so a saved file holds no prose, quote or path to redact. The full report is shown
// in chat and never saved. Every check names the field, never the value it refused.
import { secretShaped } from "./redact";

export const FORMAT = 2;
export const CATEGORIES = ["navigation", "deterministic-checks", "review-standards", "instructions", "tool-economy", "information-access"] as const;
export const HOME_CLASSES = ["vh-adlc", "repository", "user"] as const;
export const SEVERITIES = ["high", "medium", "low"] as const;
export const STATUSES = ["new", "recurring", "fix-not-held", "covered"] as const;
const FIELDS = ["key", "category", "home_class", "severity", "status", "recurs"] as const;
const MAX_CANDIDATES = 200, MAX_KEY = 120, MAX_RECURS = 50;
// The names save prints, and the legacy Markdown reports earlier versions saved.
export const REPORT_NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{6}\.(?:json|md)$/;

export type MachineCandidate = { key: string; category: string; home_class: string; severity: string; status: string; recurs: string[] };
export type Checked = { ok: true; candidates: MachineCandidate[] } | { ok: false; reason: string; newer: boolean };

function refuse(reason: string, newer = false): Checked {
  return { ok: false, reason, newer };
}

function oneOf(value: unknown, allowed: readonly string[]): value is string {
  return typeof value === "string" && allowed.includes(value);
}

// One candidate's machine fields; `where` names it in a reason. Used for new records and for the machine
// block of a legacy report alike.
export function checkCandidate(entry: unknown, where: string, options: { extraFields?: boolean } = {}): { ok: true; candidate: MachineCandidate } | { ok: false; reason: string } {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return { ok: false, reason: `${where} is not an object` };
  const item = entry as Record<string, unknown>;
  const missing = FIELDS.filter((field) => !(field in item));
  if (missing.length) return { ok: false, reason: `${where} misses ${missing.join(", ")}` };
  if (!options.extraFields && Object.keys(item).some((field) => !(FIELDS as readonly string[]).includes(field))) return { ok: false, reason: `${where} has a field outside the record format` };
  if (!oneOf(item.category, CATEGORIES)) return { ok: false, reason: `${where} has a category outside the list` };
  if (!oneOf(item.home_class, HOME_CLASSES)) return { ok: false, reason: `${where} has a home_class outside the list` };
  if (!oneOf(item.severity, SEVERITIES)) return { ok: false, reason: `${where} has a severity outside the list` };
  if (!oneOf(item.status, STATUSES)) return { ok: false, reason: `${where} has a status outside the list` };
  const key = item.key;
  if (typeof key !== "string" || key.length > MAX_KEY || !new RegExp(`^${item.category}:${item.home_class}:[a-z0-9]+(?:-[a-z0-9]+)*$`).test(key)) {
    return { ok: false, reason: `${where} key must be <category>:<home_class>:<kebab-case slug> of at most ${MAX_KEY} characters` };
  }
  if (secretShaped(key)) return { ok: false, reason: `${where} key has the shape of a secret` };
  if (!Array.isArray(item.recurs) || item.recurs.length > MAX_RECURS || !item.recurs.every((name) => typeof name === "string" && REPORT_NAME.test(name))) {
    return { ok: false, reason: `${where} recurs must list at most ${MAX_RECURS} report names save printed` };
  }
  return { ok: true, candidate: { key, category: item.category, home_class: item.home_class, severity: item.severity, status: item.status, recurs: item.recurs as string[] } };
}

// A new record, as JSON text: an object with exactly `format` and `candidates`.
// The first repeated member name in any object of a JSON text, or undefined. JSON.parse keeps the last of
// repeated members, so a value the checks would refuse could hide behind a valid one (R-32 F-01).
export function repeatedMember(text: string): string | undefined {
  const stack: { object: boolean; keys: Set<string>; expectKey: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
      const top = stack.at(-1);
      if (top?.object && top.expectKey) {
        let name: string;
        try { name = JSON.parse(text.slice(i, j + 1)) as string; } catch { return undefined; }
        if (top.keys.has(name)) return name;
        top.keys.add(name);
        top.expectKey = false;
      }
      i = j;
    } else if (c === "{") stack.push({ object: true, keys: new Set(), expectKey: true });
    else if (c === "[") stack.push({ object: false, keys: new Set(), expectKey: false });
    else if (c === "}" || c === "]") stack.pop();
    else if (c === ",") { const top = stack.at(-1); if (top?.object) top.expectKey = true; }
  }
  return undefined;
}

export function checkRecord(text: string): Checked {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return refuse("the record is not JSON"); }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return refuse("the record is not a JSON object");
  // A member named twice is refused, never resolved to its last value (R-32 F-01).
  if (repeatedMember(text) !== undefined) return refuse("the record names a field twice");
  const top = data as Record<string, unknown>;
  if (Object.keys(top).some((field) => field !== "format" && field !== "candidates")) return refuse("the record has a field outside format and candidates");
  if (typeof top.format === "number" && top.format > FORMAT) return refuse(`the record's format is newer than ${FORMAT}`, true);
  if (top.format !== FORMAT) return refuse(`the record must have format ${FORMAT}`);
  if (!Array.isArray(top.candidates)) return refuse("the record needs a candidates list");
  if (top.candidates.length > MAX_CANDIDATES) return refuse(`the record lists more than ${MAX_CANDIDATES} candidates`);
  const candidates: MachineCandidate[] = [];
  for (const [index, entry] of top.candidates.entries()) {
    const checked = checkCandidate(entry, `candidate ${index + 1}`);
    if (!checked.ok) return refuse(checked.reason);
    // A key identifies one proposal, for history and for recording its adoption (R-28 F-10).
    if (candidates.some((earlier) => earlier.key === checked.candidate.key)) return refuse(`candidate ${index + 1} repeats the key of an earlier candidate`);
    candidates.push(checked.candidate);
  }
  return { ok: true, candidates };
}

// The bytes save writes: canonical, so a stored record never carries anything the checks did not see.
export function canonical(candidates: MachineCandidate[]): string {
  return JSON.stringify({ format: FORMAT, candidates: candidates.map((item) => Object.fromEntries(FIELDS.map((field) => [field, item[field]]))) }, null, 2) + "\n";
}
