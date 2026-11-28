import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseReport, type Candidate } from "./report";

export type History = {
  status: "ok";
  first_run: boolean;
  excluded: string[];
  skipped: { name: string; reason: string }[];
  candidates: (Candidate & { report: string })[];
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Earlier reports are the folder's `.md` entries whose names do not start with a dot; temporary files,
// directories and anything else in the folder are ignored. Only regular files are read: a symbolic link
// or other special entry is listed as skipped, as is a file that cannot be read, so one bad entry never
// hides the others. Reports saved earlier in this conversation are listed and contribute no candidates,
// so a rerun never makes its own findings look recurring.
export function readHistory(folder: string, exclude: readonly string[] = []): History {
  const result: History = { status: "ok", first_run: true, excluded: [], skipped: [], candidates: [] };
  if (!existsSync(folder)) return result;
  // An entry can vanish or become unreadable between listing and reading; it is skipped with its reason.
  const status = (name: string) => { try { return lstatSync(join(folder, name)); } catch (error) { return message(error); } };
  const names = readdirSync(folder)
    .filter((name) => { if (!name.endsWith(".md") || name.startsWith(".")) return false; const entry = status(name); return typeof entry === "string" || !entry.isDirectory(); })
    .sort();
  result.first_run = names.length === 0;
  for (const name of names) {
    if (exclude.includes(name)) { result.excluded.push(name); continue; }
    const path = join(folder, name);
    const entry = status(name);
    if (typeof entry === "string") { result.skipped.push({ name, reason: `cannot be read: ${entry}` }); continue; }
    if (!entry.isFile()) { result.skipped.push({ name, reason: "not a regular file" }); continue; }
    let text: string;
    try { text = readFileSync(path, "utf8"); } catch (error) { result.skipped.push({ name, reason: `cannot be read: ${message(error)}` }); continue; }
    const parsed = parseReport(text);
    if (!parsed.ok) { result.skipped.push({ name, reason: parsed.reason }); continue; }
    for (const candidate of parsed.candidates) result.candidates.push({ ...candidate, report: name });
  }
  return result;
}
