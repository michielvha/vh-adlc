// Adoption events (#220): one write-once file per decision the owner confirmed, beside the retro's records,
// and the one reading of a report folder that `usefulness` and `adopt` both decide from.
import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { notOwnerOnly, readReports } from "./history";
import { checkCandidate, REPORT_NAME } from "./record";

export const EVENT_FORMAT = 1;
export const EVENT_STATES = ["applied", "declined"] as const;
export const MAX_SEQUENCE = 999_999;
export const MAX_OUTPUT = 8000;
export type EventState = (typeof EVENT_STATES)[number];
export type State = EventState | "proposed";
export type AdoptionEvent = { format: number; key: string; report: string; state: EventState; at: string };

const EVENT_NAME = /^([0-9a-f]{64})-(\d{6})\.adoption\.json$/;
const AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function keyId(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

export function eventName(key: string, sequence: number): string {
  return `${keyId(key)}-${String(sequence).padStart(6, "0")}.adoption.json`;
}

export function canonicalEvent(event: AdoptionEvent): string {
  const { format, key, report, state, at } = event;
  return JSON.stringify({ format, key, report, state, at }, null, 2) + "\n";
}

export function isEventState(value: unknown): value is EventState {
  return typeof value === "string" && (EVENT_STATES as readonly string[]).includes(value);
}

// A key as a record may hold it: the record's own check, secret patterns included.
export function validKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const [category, home_class] = value.split(":");
  return checkCandidate({ key: value, category, home_class, severity: "low", status: "new", recurs: [] }, "the key").ok;
}

// A UTC time in the event's form that exists; a parser alone takes November 31 for December 1.
function realTime(text: string): boolean {
  const time = AT.test(text) ? Date.parse(text) : Number.NaN;
  return !Number.isNaN(time) && new Date(time).toISOString() === text;
}

// An event is valid only as the exact bytes an `adopt` would have written, so another format is not.
function parseEvent(text: string): AdoptionEvent | undefined {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return undefined; }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return undefined;
  const item = data as Record<string, unknown>;
  if (!validKey(item.key) || !isEventState(item.state)) return undefined;
  if (typeof item.report !== "string" || !REPORT_NAME.test(item.report)) return undefined;
  if (typeof item.at !== "string" || !realTime(item.at)) return undefined;
  const event = { format: EVENT_FORMAT, key: item.key, report: item.report, state: item.state, at: item.at };
  return canonicalEvent(event) === text ? event : undefined;
}

export type Entry = { sequence: number; name: string; event: AdoptionEvent | undefined };

// One entry with an event name; `undefined` for its event when it is not one this version can use.
function readEntry(folder: string, name: string, id: string, sequence: number): Entry {
  const unusable: Entry = { sequence, name, event: undefined };
  const path = join(folder, name);
  try {
    const status = lstatSync(path);
    if (!status.isFile() || notOwnerOnly(path, status, "report", name)) return unusable;
    const event = parseEvent(readFileSync(path, "utf8"));
    return event && keyId(event.key) === id ? { sequence, name, event } : unusable;
  } catch {
    return unusable;
  }
}

// Every event entry by key id, lowest sequence first; only those of `id` when one is given.
export function readEntries(folder: string, id?: string): Map<string, Entry[]> {
  const entries = new Map<string, Entry[]>();
  let names: string[];
  try { names = readdirSync(folder); } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: unknown }).code === "ENOENT") return entries;
    throw error;
  }
  for (const name of names.sort()) {
    const match = EVENT_NAME.exec(name);
    if (!match || Number(match[2]) === 0 || (id !== undefined && match[1] !== id)) continue;
    const list = entries.get(match[1]) ?? [];
    list.push(readEntry(folder, name, match[1], Number(match[2])));
    entries.set(match[1], list);
  }
  return entries;
}

export type Listing = { report: string; status: string };
export type Key = { key: string; state: State; listings: Listing[]; highest: Entry | undefined; latest: Entry & { event: AdoptionEvent } | undefined; latestUnreadable: boolean };
export type Folder = { valid: string[]; skippedReports: string[]; skippedEvents: string[]; keys: Map<string, Key> };

const RANK = ["fix-not-held", "recurring"];

// A key listed several times by one legacy report is one listing, with its strongest recurrence status.
function listings(candidates: { key: string; status: string; report: string }[]): Map<string, Listing[]> {
  const byKey = new Map<string, Listing[]>();
  for (const { key, status, report } of candidates) {
    const list = byKey.get(key) ?? [];
    const same = list.find((item) => item.report === report);
    if (!same) list.push({ report, status });
    else if (RANK.includes(status) && (!RANK.includes(same.status) || RANK.indexOf(status) < RANK.indexOf(same.status))) same.status = status;
    byKey.set(key, list);
  }
  return byKey;
}

export function keyState(entries: readonly Entry[]): Pick<Key, "state" | "highest" | "latest" | "latestUnreadable"> {
  const highest = entries.at(-1);
  const latest = entries.findLast((entry): entry is Entry & { event: AdoptionEvent } => entry.event !== undefined);
  return { state: latest?.event.state ?? "proposed", highest, latest, latestUnreadable: highest !== undefined && highest.event === undefined };
}

// The folder as `history` would read it, refused as `history` refuses it, with its events.
export function readFolder(folder: string): Folder {
  const { history, valid } = readReports(folder);
  const listed = listings(history.candidates);
  const entries = readEntries(folder);
  const names = new Set(listed.keys());
  for (const list of entries.values()) for (const { event } of list) if (event) names.add(event.key);
  const keys = new Map<string, Key>();
  for (const key of [...names].sort()) keys.set(key, { key, listings: listed.get(key) ?? [], ...keyState(entries.get(keyId(key)) ?? []) });
  return {
    valid, keys,
    skippedReports: history.skipped.map((item) => item.name),
    skippedEvents: [...entries.values()].flat().filter((entry) => entry.event === undefined).map((entry) => entry.name).sort(),
  };
}

export function latestReport(valid: readonly string[]): string | undefined {
  return valid.at(-1);
}
