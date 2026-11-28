import { randomBytes } from "node:crypto";
import { closeSync, fsyncSync, linkSync, mkdirSync, openSync, realpathSync, statSync, unlinkSync, writeSync } from "node:fs";
import { dirname, join } from "node:path";
import { canonical, checkRecord, FORMAT, type MachineCandidate } from "./record";

export type SaveResult =
  | { status: "saved"; folder: string; name: string; record: { format: number; candidates: MachineCandidate[] }; warning?: string }
  | { status: "refused"; reason: string }
  | { status: "unsaved"; reason: string };

function reportName(now: Date): string {
  const stamp = now.toISOString().replace(/\.\d{3}Z$/, "Z").replaceAll(":", "-");
  return `${stamp}-${randomBytes(3).toString("hex")}.json`;
}

function errorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : undefined;
}

// Check the record against its fixed alphabets, then write its canonical form through an owner-only
// temporary file that is linked to a free name and never renamed over a report. A refusal names the
// field, never the value, and nothing saved holds prose (owner decision 2026-11-28, "101 b").
export function save(folder: string, input: string, now = new Date()): SaveResult {
  const checked = checkRecord(input);
  if (!checked.ok) return { status: "refused", reason: checked.reason };
  const text = canonical(checked.candidates);
  const record = { format: FORMAT, candidates: checked.candidates };
  let temporary: string | undefined;
  let result: SaveResult;
  try {
    const created = mkdirSync(folder, { recursive: true, mode: 0o700 });
    // An existing report folder that others can read is refused, as history refuses it, rather than
    // trusted with a new record (R-23 F-08).
    if (created === undefined && (statSync(folder).mode & 0o077) !== 0) throw Error(`the report folder ${folder} can be read by others; run chmod 700 on it`);
    // On macOS an existing folder's access-control entries are the owner's to keep or remove; save refuses
    // the folder, as history does, rather than strip them (R-24 F-11).
    if (created === undefined && process.platform === "darwin") {
      // ls -ld describes a link itself, so the entries are read from the folder the link resolves to (R-25 F-02).
      const listing = Bun.spawnSync(["/bin/ls", "-lde", realpathSync(folder)], { stdout: "pipe", stderr: "pipe" });
      if (listing.stdout.toString().split("\n").slice(1).some((line) => /^\s*\d+:/.test(line))) throw Error(`the report folder ${folder} has access-control entries that may grant others access; run chmod -N on it`);
    }
    // Every folder save made, and the report folder itself, lose any inherited access-control entries.
    if (created !== undefined) {
      for (let path = folder; path.length >= created.length; path = dirname(path)) ownerOnly(path);
    }
    if (created !== undefined) ownerOnly(folder);
    temporary = join(folder, `.${randomBytes(6).toString("hex")}.tmp`);
    const handle = openSync(temporary, "wx", 0o600);
    try {
      // Before any report text is written, the file too loses entries it inherited from the folder.
      ownerOnly(temporary);
      writeAll(handle, Buffer.from(text, "utf8"));
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }
    result = linkFree(temporary, folder, record, now);
  } catch (error) {
    result = { status: "unsaved", reason: message(error) };
  }
  // Once the report is linked it is saved, whatever happens to the temporary file: the caller needs the
  // name to exclude this run from later recurrence, and a retry would save a duplicate.
  if (temporary !== undefined) {
    try {
      unlinkSync(temporary);
    } catch (error) {
      if (errorCode(error) !== "ENOENT") {
        const note = `the temporary file ${temporary} was left behind: ${message(error)}`;
        result = result.status === "saved" ? { ...result, warning: note } : result.status === "unsaved" ? { ...result, reason: `${result.reason}; ${note}` } : result;
      }
    }
  }
  return result;
}

// A write can stop short, for example at a file-size limit, without an error; publishing that file would
// save a truncated record that history then skips. Keep writing until every byte is down, and fail the
// save when the system takes no more (R-19 F-01).
function writeAll(handle: number, bytes: Buffer): void {
  let done = 0;
  while (done < bytes.length) {
    const written = writeSync(handle, bytes, done, bytes.length - done);
    if (written <= 0) throw Error(`the report was cut short after ${done} of ${bytes.length} bytes`);
    done += written;
  }
}

// Mode bits alone do not make a path owner-only: on macOS, a folder can pass an access-control entry
// that grants others read access to everything created in it. Remove them, and refuse to save when any
// remain (R-20 F-02). Other systems keep their default ACL behaviour (a stated limit).
export function ownerOnly(path: string): void {
  if (process.platform !== "darwin") return;
  const strip = Bun.spawnSync(["/bin/chmod", "-N", path], { stdout: "pipe", stderr: "pipe" });
  if (strip.exitCode !== 0) throw Error(`could not remove access-control entries from ${path}: ${strip.stderr.toString().trim()}`);
  const listing = Bun.spawnSync(["/bin/ls", "-lde", path], { stdout: "pipe", stderr: "pipe" });
  const entries = listing.stdout.toString().split("\n").slice(1).filter((line) => /^\s*\d+:/.test(line));
  if (listing.exitCode !== 0 || entries.length) throw Error(`${path} still grants access to others: ${entries.join("; ") || listing.stderr.toString().trim()}`);
}

function linkFree(temporary: string, folder: string, record: { format: number; candidates: MachineCandidate[] }, now: Date): SaveResult {
  for (let attempt = 0; attempt < 20; attempt++) {
    const name = reportName(now);
    try {
      linkSync(temporary, join(folder, name));
      return { status: "saved", folder, name, record };
    } catch (error) {
      if (errorCode(error) !== "EEXIST") throw error;
    }
  }
  throw Error("no free report name after 20 attempts");
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
