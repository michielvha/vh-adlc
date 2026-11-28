// The retro-report block: the machine-readable end of every saved report, as references/retro.md defines it.

export const FORMAT = 1;
export const CATEGORIES = ["navigation", "deterministic-checks", "review-standards", "instructions", "tool-economy", "information-access"] as const;
export const HOME_CLASSES = ["vh-adlc", "repository", "user"] as const;
export const SEVERITIES = ["high", "medium", "low"] as const;
export const STATUSES = ["new", "recurring", "fix-not-held", "covered"] as const;
const FIELDS = ["key", "category", "home", "home_class", "severity", "status", "recurs", "summary"] as const;

export type Candidate = {
  key: string; category: string; home: string; home_class: string;
  severity: string; status: string; recurs: string[]; summary: string;
};

export type Parsed = { ok: true; candidates: Candidate[] } | { ok: false; reason: string; newer: boolean };

function refuse(reason: string, newer = false): Parsed {
  return { ok: false, reason, newer };
}

function oneOf(value: unknown, allowed: readonly string[]): value is string {
  return typeof value === "string" && allowed.includes(value);
}

// Takes the last retro-report block in the text and checks it field by field. Anything it cannot
// confirm is refused, so a report history can always read what save wrote.
// A YAML parser keeps the last of two equal keys, so a repeated key is refused before parsing (R-10 F-16).
// Only block style is accepted, so the line check below sees every key: a flow mapping, an anchor, an
// alias or a merge key could repeat or replace a key in a form it cannot see (R-18 F-04).
function unsupportedForm(block: string): string | undefined {
  for (const line of block.split("\n")) {
    // A key written with an escape, or as a "?" complex key, can decode to a key spelled differently on
    // the line, so the line check could not see it repeat (R-19 F-03).
    if (/^\s*(?:-\s+)?"(?:[^"\\]|\\.)*\\(?:[^"\\]|\\.)*"\s*:/.test(line)) return "an escaped key";
    if (/^\s*(?:-\s+)?\?(\s|$)/.test(line)) return "a complex key";
    const bare = line.replace(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'/g, "\"\"");
    // A tag can change how a key or value decodes, so none is accepted (R-20 F-07).
    if (/(^|[\s:,[-])!/.test(bare)) return "a YAML tag";
    // A flow mapping can start only where a value or item starts, or inside a flow sequence; braces and
    // commas inside a plain value are text (R-20 F-07).
    const value = /^\s*(?:-\s+)?(?:(?:[A-Za-z_][\w-]*|"")\s*:\s*)?(.*)$/.exec(bare)?.[1] ?? "";
    if (/^\{/.test(value) || (/^\[/.test(value) && /[[,]\s*\{/.test(value))) return "a flow mapping";
    if (/<<\s*:/.test(bare)) return "a merge key";
    if (/(^|[\s:,[-])[&*][^\s]/.test(bare)) return "an anchor or alias";
  }
  return undefined;
}

function repeatedKey(block: string): string | undefined {
  const top = new Set<string>();
  let fields = new Set<string>();
  // A key may be quoted; "format" and format are the same key.
  const key = String.raw`["']?([A-Za-z_][\w-]*)["']?\s*:`;
  for (const line of block.split("\n")) {
    const topKey = new RegExp(`^${key}`).exec(line)?.[1];
    if (topKey) { if (top.has(topKey)) return topKey; top.add(topKey); continue; }
    const item = new RegExp(`^\\s*-\\s+${key}`).exec(line);
    if (item) { fields = new Set([item[1]]); continue; }
    const field = new RegExp(`^\\s+${key}`).exec(line)?.[1];
    if (field) { if (fields.has(field)) return field; fields.add(field); }
  }
  return undefined;
}

export function parseReport(original: string): Parsed {
  const text = original.replaceAll("\r\n", "\n");
  const blocks = [...text.matchAll(/^```retro-report[ \t]*\n([\s\S]*?)^```[ \t]*$/gm)];
  const last = blocks.at(-1);
  if (!last) return refuse("the report has no retro-report block");
  // Exactly one block, and it ends the report (R-9 F-09).
  if (blocks.length > 1) return refuse(`the report has ${blocks.length} retro-report blocks; keep one, at the end`);
  if (text.slice((last.index ?? 0) + last[0].length).trim() !== "") return refuse("the retro-report block must end the report");
  let data: unknown;
  try {
    const form = unsupportedForm(last[1]);
    if (form) return refuse(`the retro-report block uses ${form}; write it in block style as references/retro.md shows`);
    const repeated = repeatedKey(last[1]);
    if (repeated) return refuse(`the retro-report block repeats the key ${repeated}`);
    data = Bun.YAML.parse(last[1]);
  } catch (error) {
    return refuse(`the retro-report block does not parse: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return refuse("the retro-report block is not a mapping");
  const block = data as Record<string, unknown>;
  if (typeof block.format === "number" && block.format > FORMAT) return refuse(`the retro-report block has format ${block.format}, newer than ${FORMAT}`, true);
  if (block.format !== FORMAT) return refuse(`the retro-report block must have format: ${FORMAT}`);
  const extra = Object.keys(block).filter((field) => field !== "format" && field !== "candidates");
  if (extra.length) return refuse(`the retro-report block has unknown fields: ${extra.join(", ")}`);
  if (!Array.isArray(block.candidates)) return refuse("the retro-report block needs a candidates list");
  const candidates: Candidate[] = [];
  for (const [index, entry] of block.candidates.entries()) {
    const where = `candidate ${index + 1}`;
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return refuse(`${where} is not a mapping`);
    const item = entry as Record<string, unknown>;
    const missing = FIELDS.filter((field) => !(field in item));
    if (missing.length) return refuse(`${where} misses ${missing.join(", ")}`);
    const unknown = Object.keys(item).filter((field) => !(FIELDS as readonly string[]).includes(field));
    if (unknown.length) return refuse(`${where} has unknown fields: ${unknown.join(", ")}`);
    if (!oneOf(item.category, CATEGORIES)) return refuse(`${where} has category ${JSON.stringify(item.category)}, not one of ${CATEGORIES.join(", ")}`);
    if (!oneOf(item.home_class, HOME_CLASSES)) return refuse(`${where} has home_class ${JSON.stringify(item.home_class)}, not one of ${HOME_CLASSES.join(", ")}`);
    if (!oneOf(item.severity, SEVERITIES)) return refuse(`${where} has severity ${JSON.stringify(item.severity)}, not one of ${SEVERITIES.join(", ")}`);
    if (!oneOf(item.status, STATUSES)) return refuse(`${where} has status ${JSON.stringify(item.status)}, not one of ${STATUSES.join(", ")}`);
    const key = new RegExp(`^${item.category}:${item.home_class}:[a-z0-9]+(?:-[a-z0-9]+)*$`);
    if (typeof item.key !== "string" || !key.test(item.key)) return refuse(`${where} key must be ${item.category}:${item.home_class}:<kebab-case slug>`);
    if (typeof item.home !== "string" || item.home.trim() === "") return refuse(`${where} needs a home`);
    if (typeof item.summary !== "string" || item.summary.trim() === "" || item.summary.includes("\n")) return refuse(`${where} needs a one-line summary`);
    if (!Array.isArray(item.recurs) || !item.recurs.every((name) => typeof name === "string" && /^[^/\\]+\.md$/.test(name))) {
      return refuse(`${where} recurs must list earlier report file names`);
    }
    candidates.push({
      key: item.key, category: item.category, home: item.home, home_class: item.home_class,
      severity: item.severity, status: item.status, recurs: item.recurs as string[], summary: item.summary,
    });
  }
  return { ok: true, candidates };
}
