// Recording what the owner did with proposals (#220): a plan that writes nothing, and the write that sends
// it back. No decision is written over another, and one request's decisions do not depend on each other.
import { createHash, randomBytes } from "node:crypto";
import { closeSync, fchmodSync, fstatSync, fsyncSync, linkSync, openSync, realpathSync, unlinkSync } from "node:fs";
import { basename, join } from "node:path";
import { canonicalEvent, EVENT_FORMAT, type EventState, eventName, type Folder, isEventState, keyId, keyState, latestReport, MAX_OUTPUT, MAX_SEQUENCE, readEntries, readFolder, type State, validKey } from "./adoption";
import { REPORT_NAME } from "./record";
import { checkFolder, ownerOnly, syncFolder, writeAll } from "./save";

const MAX_DECISIONS = 20, MAX_ATTEMPTS = 20;

type Planned = { key: string; state: EventState; after: number; current: State; source: string };
type Request = { plan: true; decisions: { key: string; state: EventState }[] } | { plan: false; folder: string; decisions: Planned[]; confirm: string };
type Refused = { status: "refused"; code: "input" | "folder" | "confirm" | "unlisted" | "unreadable"; reason: string };
type Outcome =
  | { status: "saved" | "unchanged"; event: string }
  | { status: "unconfirmed"; event: string; reason: string }
  | { status: "refused"; code: "unlisted" | "unreadable" | "changed" }
  | { status: "refused"; code: "conflict"; current: State }
  | { status: "unsaved"; reason: string };
export type Result = { key: string } & Outcome & { warning?: string; temporary?: string };
export type Adopted = { status: "plan"; folder: string; decisions: Planned[]; confirm: string } | { status: "done"; results: Result[] } | Refused;
export type AdoptOptions = { now?: () => Date; sync?: (folder: string) => void; link?: (from: string, to: string) => void; limit?: number };

class Refusal extends Error {
  constructor(readonly code: Refused["code"], reason: string) { super(reason); }
}

function object(value: unknown, fields: readonly string[], where: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Refusal("input", `${where} is not an object`);
  const item = value as Record<string, unknown>;
  const missing = fields.filter((field) => !Object.hasOwn(item, field));
  if (missing.length) throw new Refusal("input", `${where} misses ${missing.join(", ")}`);
  if (Object.keys(item).length !== fields.length) throw new Refusal("input", `${where} has a field it may not have`);
  return item;
}

function parse(input: string): Request {
  let data: unknown;
  try { data = JSON.parse(input); } catch { throw new Refusal("input", "the request is not JSON"); }
  const request = object(data, ["folder", "decisions", "confirm"], "the request");
  const { folder, confirm } = request;
  if (confirm !== null && (typeof confirm !== "string" || !/^[0-9a-f]{16}$/.test(confirm))) throw new Refusal("input", "confirm is neither null nor 16 hex digits");
  if (confirm === null ? folder !== null : typeof folder !== "string") throw new Refusal("input", "folder is null exactly when confirm is");
  if (!Array.isArray(request.decisions) || request.decisions.length < 1 || request.decisions.length > MAX_DECISIONS) throw new Refusal("input", `decisions is not a list of 1 to ${MAX_DECISIONS}`);
  const keys = new Set<string>();
  const decisions = request.decisions.map((value: unknown, index): Planned => {
    const where = `decision ${index + 1}`;
    const item = object(value, confirm === null ? ["key", "state"] : ["key", "state", "after", "current", "source"], where);
    if (!validKey(item.key)) throw new Refusal("input", `${where}: key is not a key a report may hold`);
    if (keys.has(item.key)) throw new Refusal("input", `${where}: key is that of an earlier decision`);
    keys.add(item.key);
    if (!isEventState(item.state)) throw new Refusal("input", `${where}: state is outside its list`);
    const base = { key: item.key, state: item.state };
    if (confirm === null) return base as Planned;
    const { after, current, source } = item;
    if (typeof after !== "number" || !Number.isInteger(after) || after < 0 || after > MAX_SEQUENCE) throw new Refusal("input", `${where}: after is not a sequence`);
    if (current !== "proposed" && !isEventState(current)) throw new Refusal("input", `${where}: current is outside its list`);
    if (typeof source !== "string" || !REPORT_NAME.test(source)) throw new Refusal("input", `${where}: source is not a report name`);
    return { ...base, after, current, source };
  });
  return confirm === null ? { plan: true, decisions } : { plan: false, folder: folder as string, decisions, confirm: confirm as string };
}

// The folder is never created here; what `history` would refuse is refused, without repeating its path.
function open(locate: () => string): { folder: string; resolved: string; reading: Folder } {
  try {
    const folder = locate();
    return { folder, resolved: realpathSync(folder), reading: readFolder(folder) };
  } catch {
    throw new Refusal("folder", "the report folder is missing or cannot be used");
  }
}

// What the owner's yes covers. It shows that a request agrees with itself and this folder, nothing more.
function confirmation(folder: string, decisions: readonly Planned[]): string {
  const bound = [folder, decisions.map(({ key, state, after, current, source }) => [key, state, after, current, source])];
  return createHash("sha256").update(JSON.stringify(bound), "utf8").digest("hex").slice(0, 16);
}

function plan(resolved: string, reading: Folder, asked: readonly { key: string; state: EventState }[], limit: number): Adopted {
  const listed = asked.map(({ key, state }, index) => {
    const found = reading.keys.get(key);
    const source = found?.listings.map(({ report }) => report).sort().at(-1);
    if (!found || source === undefined) throw new Refusal("unlisted", `decision ${index + 1}: key is listed by no valid report`);
    return { found, planned: { key, state, after: found.highest?.sequence ?? 0, current: found.state, source } };
  });
  for (const [index, { found }] of listed.entries()) {
    if (found.latestUnreadable) throw new Refusal("unreadable", `decision ${index + 1}: the entry ${found.highest?.name} is not a valid event`);
  }
  const decisions = listed.map(({ planned }) => planned);
  const result: Adopted = { status: "plan", folder: resolved, decisions, confirm: confirmation(resolved, decisions) };
  if (Buffer.byteLength(JSON.stringify(result)) + 1 > limit) throw new Refusal("input", "the plan would be longer than a host shows whole; ask for fewer decisions");
  return result;
}

// Owner-only whatever the umask and whatever the folder passes on, checked before any text is written.
function fill(path: string, handle: number, text: string): void {
  try {
    fchmodSync(handle, 0o600);
    if ((fstatSync(handle).mode & 0o777) !== 0o600) throw Error("the event could not be made owner-only");
    ownerOnly(path);
    writeAll(handle, Buffer.from(text, "utf8"));
    fsyncSync(handle);
  } finally {
    closeSync(handle);
  }
}

function taken(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "EEXIST";
}

function record(folder: string, reading: Folder, decision: Planned, { now = () => new Date(), sync = syncFolder, link = linkSync }: AdoptOptions): Result {
  const { key, state, after } = decision;
  const event = eventName(key, after + 1);
  let temporary: string | undefined;
  const synced = (status: "saved" | "unchanged"): Outcome => {
    try { sync(folder); return { status, event }; } catch { return { status: "unconfirmed", event, reason: "the folder could not be synced" }; }
  };
  // The folder's reports were read once; the key's own entries are read again before every attempt.
  const attempt = (): Outcome | undefined => {
    const listings = reading.keys.get(key)?.listings ?? [];
    if (!listings.length) return { status: "refused", code: "unlisted" };
    const known = keyState(readEntries(folder, keyId(key)).get(keyId(key)) ?? []);
    if (known.latestUnreadable) return { status: "refused", code: "unreadable" };
    const highest = known.highest?.sequence ?? 0;
    if (highest === after + 1 && known.state === state) return synced("unchanged");
    if (highest !== after) return { status: "refused", code: "conflict", current: known.state };
    if (known.state !== decision.current || !listings.some(({ report }) => report === decision.source)) return { status: "refused", code: "changed" };
    if (after >= MAX_SEQUENCE) return { status: "unsaved", reason: "no sequence number is left" };
    if (temporary === undefined) {
      const text = canonicalEvent({ format: EVENT_FORMAT, key, report: latestReport(reading.valid) ?? decision.source, state, at: now().toISOString() });
      try { checkFolder(folder); } catch { return { status: "unsaved", reason: "the report folder is not owner-only" }; }
      const path = join(folder, `.${randomBytes(6).toString("hex")}.tmp`);
      try {
        const handle = openSync(path, "wx", 0o600);
        temporary = path;
        fill(path, handle, text);
      } catch { return { status: "unsaved", reason: "the event could not be written" }; }
    }
    try { link(temporary, join(folder, event)); } catch (error) {
      return taken(error) ? undefined : { status: "unsaved", reason: "the event could not be linked" };
    }
    return synced("saved");
  };
  let outcome: Outcome | undefined;
  try {
    for (let count = 0; outcome === undefined && count < MAX_ATTEMPTS; count++) outcome = attempt();
  } catch {
    outcome = { status: "unsaved", reason: "the report folder could not be read" };
  }
  const result: Result = { key, ...(outcome ?? { status: "unsaved", reason: "no free event name after 20 attempts" }) };
  if (temporary === undefined) return result;
  try {
    unlinkSync(temporary);
  } catch (error) {
    if ((error as { code?: unknown }).code !== "ENOENT") return { ...result, warning: "temporary file left", temporary: basename(temporary) };
  }
  return result;
}

export function adopt(locate: () => string, input: string, options: AdoptOptions = {}): Adopted {
  try {
    const request = parse(input);
    const { folder, resolved, reading } = open(locate);
    if (request.plan) return plan(resolved, reading, request.decisions, options.limit ?? MAX_OUTPUT);
    if (request.folder !== resolved || request.confirm !== confirmation(resolved, request.decisions)) throw new Refusal("confirm", "the request is not one plan of this folder, whole and as printed");
    return { status: "done", results: request.decisions.map((decision) => record(folder, reading, decision, options)) };
  } catch (error) {
    if (error instanceof Refusal) return { status: "refused", code: error.code, reason: error.message };
    throw error;
  }
}

export function exitCode(result: Adopted): number {
  if (result.status === "plan") return 0;
  return result.status === "done" && result.results.every(({ status }) => status === "saved" || status === "unchanged") ? 0 : 3;
}
