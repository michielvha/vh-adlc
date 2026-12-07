import { lstatSync, readdirSync, readFileSync, realpathSync, statSync, type Stats } from "node:fs";
import { join } from "node:path";
import { checkRecord, REPORT_NAME, type MachineCandidate } from "./record";
import { legacyCandidates } from "./report";

export type History = {
  status: "ok";
  first_run: boolean;
  excluded: string[];
  skipped: { name: string; reason: string }[];
  candidates: (MachineCandidate & { report: string })[];
};

// history only reads. A folder or report that others can read, by its mode or, on macOS, an
// access-control entry, is not used: the folder is refused and a report skipped, each with the command
// that fixes it, and nothing is changed (R-22 F-05, F-06).
export function notOwnerOnly(path: string, entry: Stats, kind: "folder" | "report", label = path): string | undefined {
  if ((entry.mode & 0o077) !== 0) return `${label} can be read by others; run chmod ${kind === "folder" ? "700" : "600"} on it`;
  if (process.platform !== "darwin") return undefined;
  const listing = Bun.spawnSync(["/bin/ls", "-lde", path], { stdout: "pipe", stderr: "pipe" });
  const entries = listing.stdout.toString().split("\n").slice(1).filter((line) => /^\s*\d+:/.test(line));
  if (listing.exitCode !== 0) return `${label}: its access could not be checked`;
  return entries.length ? `${label} has access-control entries that may grant others access; run chmod -N on it` : undefined;
}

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
  return readReports(folder, exclude).history;
}

// The same reading, with the names of the reports that passed every check, those without candidates included.
// Adoption counts only these (#220); history's own output does not change.
export function readReports(folder: string, exclude: readonly string[] = []): { history: History; valid: string[] } {
  const valid: string[] = [];
  const result: History = { status: "ok", first_run: true, excluded: [], skipped: [], candidates: [] };
  // An absent folder, or one that vanishes now, is a first run; any other failure to list it is an error,
  // so an unreadable folder never passes for a first run (R-10 F-15).
  let entries: string[];
  try {
    entries = readdirSync(folder);
  } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: unknown }).code === "ENOENT") return { history: result, valid };
    throw error;
  }
  // The folder is checked through any link to it, as save checks it (R-24 F-07).
  // ls -ld describes a link itself, so the folder's entries are read where the link resolves (R-25 F-02).
  const folderProblem = notOwnerOnly(realpathSync(folder), statSync(folder), "folder", folder);
  if (folderProblem) throw Error(`the report folder is not owner-only: ${folderProblem}`);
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
    const problem = notOwnerOnly(path, entry, "report", name);
    if (problem) { result.skipped.push({ name, reason: `not owner-only: ${problem}` }); continue; }
    try { text = readFileSync(path, "utf8"); } catch (error) { result.skipped.push({ name, reason: `cannot be read: ${message(error)}` }); continue; }
    const checked = name.endsWith(".json") ? checkRecord(text) : legacyCandidates(text);
    if (!checked.ok) { result.skipped.push({ name, reason: checked.reason }); continue; }
    valid.push(name);
    for (const candidate of checked.candidates) result.candidates.push({ ...candidate, report: name });
  }
  return { history: result, valid };
}
