import { randomBytes } from "node:crypto";
import { closeSync, fsyncSync, linkSync, mkdirSync, openSync, unlinkSync, writeSync } from "node:fs";
import { join } from "node:path";
import { redact } from "./redact";
import { parseReport } from "./report";

export type SaveResult =
  | { status: "saved"; folder: string; name: string; text: string; warning?: string }
  | { status: "refused"; reason: string }
  | { status: "unsaved"; reason: string; text: string };

function reportName(now: Date): string {
  const stamp = now.toISOString().replace(/\.\d{3}Z$/, "Z").replaceAll(":", "-");
  return `${stamp}-${randomBytes(3).toString("hex")}.md`;
}

function errorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : undefined;
}

// Redact first, so a refused or unsaved report never shows a secret, then check the block, then write
// through an owner-only temporary file that is linked to a free name and never renamed over a report.
export function save(folder: string, draft: string, now = new Date()): SaveResult {
  const text = redact(draft);
  const parsed = parseReport(text);
  if (!parsed.ok) return { status: "refused", reason: parsed.reason };
  let temporary: string | undefined;
  let result: SaveResult;
  try {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    temporary = join(folder, `.${randomBytes(6).toString("hex")}.tmp`);
    const handle = openSync(temporary, "wx", 0o600);
    try {
      writeAll(handle, Buffer.from(text, "utf8"));
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }
    result = linkFree(temporary, folder, text, now);
  } catch (error) {
    result = { status: "unsaved", reason: message(error), text };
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
// save a truncated report that history then skips. Keep writing until every byte is down, and fail the
// save when the system takes no more (R-19 F-01).
function writeAll(handle: number, bytes: Buffer): void {
  let done = 0;
  while (done < bytes.length) {
    const written = writeSync(handle, bytes, done, bytes.length - done);
    if (written <= 0) throw Error(`the report was cut short after ${done} of ${bytes.length} bytes`);
    done += written;
  }
}

function linkFree(temporary: string, folder: string, text: string, now: Date): SaveResult {
  for (let attempt = 0; attempt < 20; attempt++) {
    const name = reportName(now);
    try {
      linkSync(temporary, join(folder, name));
      return { status: "saved", folder, name, text };
    } catch (error) {
      if (errorCode(error) !== "EEXIST") throw error;
    }
  }
  throw Error("no free report name after 20 attempts");
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
