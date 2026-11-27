import { randomBytes } from "node:crypto";
import { closeSync, fsyncSync, linkSync, mkdirSync, openSync, unlinkSync, writeSync } from "node:fs";
import { join } from "node:path";
import { redact } from "./redact";
import { parseReport } from "./report";

export type SaveResult =
  | { status: "saved"; folder: string; name: string; text: string }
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
  try {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    temporary = join(folder, `.${randomBytes(6).toString("hex")}.tmp`);
    const handle = openSync(temporary, "wx", 0o600);
    try {
      writeSync(handle, text);
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }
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
  } catch (error) {
    return { status: "unsaved", reason: error instanceof Error ? error.message : String(error), text };
  } finally {
    if (temporary !== undefined) {
      try { unlinkSync(temporary); } catch (error) { if (errorCode(error) !== "ENOENT") throw error; }
    }
  }
}
