import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseReport, type Candidate } from "./report";

export type History = {
  status: "ok";
  first_run: boolean;
  excluded: string[];
  skipped: { name: string; reason: string }[];
  candidates: (Candidate & { report: string })[];
};

// Earlier reports are the folder's `.md` files whose names do not start with a dot; temporary files
// and anything else in the folder are ignored. Reports saved earlier in this conversation are listed
// and contribute no candidates, so a rerun never makes its own findings look recurring.
export function readHistory(folder: string, exclude: readonly string[] = []): History {
  const result: History = { status: "ok", first_run: true, excluded: [], skipped: [], candidates: [] };
  if (!existsSync(folder)) return result;
  const names = readdirSync(folder)
    .filter((name) => name.endsWith(".md") && !name.startsWith(".") && statSync(join(folder, name)).isFile())
    .sort();
  result.first_run = names.length === 0;
  for (const name of names) {
    if (exclude.includes(name)) { result.excluded.push(name); continue; }
    const parsed = parseReport(readFileSync(join(folder, name), "utf8"));
    if (!parsed.ok) { result.skipped.push({ name, reason: parsed.reason }); continue; }
    for (const candidate of parsed.candidates) result.candidates.push({ ...candidate, report: name });
  }
  return result;
}
