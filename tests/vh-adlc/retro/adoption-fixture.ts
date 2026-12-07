// Shared fixtures for the adoption tests: report folders, records and adoption events (#220).
import { createHash } from "node:crypto";
import { chmodSync, lstatSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { machine, record } from "./report";

export const keyId = (key: string): string => createHash("sha256").update(key).digest("hex");
export const eventName = (key: string, sequence: number): string => `${keyId(key)}-${String(sequence).padStart(6, "0")}.adoption.json`;

export type Event = { format: unknown; key: string; report: string; state: string; at: string };

// The fields in the order the event format gives.
function order(event: Partial<Event> & { key: string }): Event {
  return { format: event.format ?? 1, key: event.key, report: event.report ?? "2026-11-01T10-00-00Z-aaaaaa.json", state: event.state ?? "applied", at: event.at ?? "2026-11-10T10:00:00.000Z" };
}

export function canonicalEvent(event: Partial<Event> & { key: string }): string {
  return JSON.stringify(order(event), null, 2) + "\n";
}

export function writeEvent(dir: string, sequence: number, event: Partial<Event> & { key: string }, mode = 0o600): string {
  const name = eventName(event.key, sequence);
  writeFileSync(join(dir, name), canonicalEvent(event), { mode: 0o600 });
  // Set again, because the umask takes bits away at creation.
  chmodSync(join(dir, name), mode);
  return name;
}

export function listing(key: string, status = "new"): Record<string, unknown> {
  const [category, home_class] = key.split(":");
  return machine({ key, category, home_class, status });
}

export function writeRecord(dir: string, name: string, keys: (string | [string, string])[]): void {
  writeFileSync(join(dir, name), record(keys.map((item) => typeof item === "string" ? listing(item) : listing(item[0], item[1]))), { mode: 0o600 });
}

// Every entry's kind, mode and bytes, to show that a read changed nothing.
export function snapshot(dir: string): Record<string, string> {
  return Object.fromEntries(readdirSync(dir).sort().map((name) => {
    const path = join(dir, name), entry = lstatSync(path), mode = (entry.mode & 0o7777).toString(8);
    return [name, entry.isFile() ? `${mode} ${createHash("sha256").update(readFileSync(path)).digest("hex")}` : `${mode} other`];
  }));
}
