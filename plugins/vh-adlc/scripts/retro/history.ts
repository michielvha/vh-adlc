import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkRecord, REPORT_NAME, type MachineCandidate } from "./record";
import { legacyCandidates } from "./report";
import { ownerOnly } from "./save";

export type History = {
  status: "ok";
  first_run: boolean;
  excluded: string[];
  skipped: { name: string; reason: string }[];
  candidates: (MachineCandidate & { report: string })[];
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Earlier reports are the folder's records (`.json`) and the legacy Markdown reports earlier versions saved
// (`.md`), named as save names them; dot files, other names and directories are ignored. Only regular files
// are read: a symbolic link or other special entry is listed as skipped, as is a file that cannot be read,
// so one bad entry never hides the others. Reports saved earlier in this conversation are listed and
// contribute no candidates, so a rerun never makes its own findings look recurring. Only machine fields
// from fixed alphabets are returned, so no saved text reaches the session (owner decision "101 b").
export function readHistory(folder: string, exclude: readonly string[] = []): History {
  const result: History = { status: "ok", first_run: true, excluded: [], skipped: [], candidates: [] };
  // An absent folder, or one that vanishes now, is a first run; any other failure to list it is an error,
  // so an unreadable folder never passes for a first run (R-10 F-15).
  let entries: string[];
  try {
    entries = readdirSync(folder);
  } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: unknown }).code === "ENOENT") return result;
    throw error;
  }
  // A folder or report an earlier version saved without stripping inherited access is made owner-only
  // before it is read (R-21 F-08).
  ownerOnly(folder);
  const status = (name: string) => { try { return lstatSync(join(folder, name)); } catch (error) { return message(error); } };
  const names = entries
    .filter((name) => { if (!REPORT_NAME.test(name)) return false; const entry = status(name); return typeof entry === "string" || !entry.isDirectory(); })
    .sort();
  result.first_run = names.length === 0;
  for (const name of names) {
    if (exclude.includes(name)) { result.excluded.push(name); continue; }
    const path = join(folder, name);
    const entry = status(name);
    if (typeof entry === "string") { result.skipped.push({ name, reason: `cannot be read: ${entry}` }); continue; }
    if (!entry.isFile()) { result.skipped.push({ name, reason: "not a regular file" }); continue; }
    let text: string;
    try { ownerOnly(path); text = readFileSync(path, "utf8"); } catch (error) { result.skipped.push({ name, reason: `cannot be read: ${message(error)}` }); continue; }
    const checked = name.endsWith(".json") ? checkRecord(text) : legacyCandidates(text);
    if (!checked.ok) { result.skipped.push({ name, reason: checked.reason }); continue; }
    for (const candidate of checked.candidates) result.candidates.push({ ...candidate, report: name });
  }
  return result;
}
