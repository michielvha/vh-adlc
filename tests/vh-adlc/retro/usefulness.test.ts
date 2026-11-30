import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import * as fs from "node:fs";
import { chmodSync, mkdirSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { readFolder } from "../../../plugins/vh-adlc/scripts/retro/adoption";
import { bound, usefulness } from "../../../plugins/vh-adlc/scripts/retro/usefulness";
import { canonicalEvent, eventName, snapshot, writeEvent, writeRecord } from "./adoption-fixture";
import { candidate, record, report, run, scratchRoots } from "./report";

let inheritedUmask: number;
beforeEach(() => { inheritedUmask = process.umask(0o077); });
afterEach(() => { process.umask(inheritedUmask); });
const scratch = scratchRoots();
afterEach(() => scratch.clean());

const MAX = 8000;
const SETTINGS = "navigation:repository:settings-file-pointer";
const SCHEMA = "navigation:repository:schema-source-pointer";
const CSV = "tool-economy:repository:large-csv-read";
const R1 = "2026-11-01T10-00-00Z-aaaaaa.json", R2 = "2026-11-02T10-00-00Z-bbbbbb.json", R3 = "2026-11-03T10-00-00Z-cccccc.json", R4 = "2026-11-04T10-00-00Z-dddddd.json", R5 = "2026-11-05T10-00-00Z-eeeeee.json";

type Decision = { key: string; state: string; at: string; report: string; latest_unreadable: boolean; retros_since?: number; recurred?: number; recurred_in?: string[] };
type Result = {
  status: string;
  totals: Record<string, number>;
  counts: { category: string; home_class: string; proposed: number; applied: number; declined: number }[];
  eligible: number;
  proposals: { number: number; key: string; source: string }[]; proposals_left_out: number;
  unreadable: { key: string; last: string | null }[]; unreadable_left_out: number;
  decisions: Decision[]; decisions_left_out: number;
  skipped: string[]; skipped_left_out: number;
};

function read(dir: string, ...exclude: string[]): Result {
  const result = run(["usefulness", "--dir", dir, ...exclude.flatMap((name) => ["--exclude", name])]);
  expect(result.code).toBe(0);
  expect(Buffer.byteLength(result.stdout)).toBeLessThanOrEqual(MAX);
  return result.body as unknown as Result;
}

test("an empty and an absent folder give zero counts", () => {
  const root = scratch.make("useful-empty");
  for (const dir of [root, join(root, "absent")]) {
    const result = read(dir);
    expect(result.totals).toEqual({ keys: 0, proposed: 0, applied: 0, declined: 0, latest_unreadable: 0, valid_reports: 0, skipped_reports: 0, skipped_events: 0 });
    expect([result.counts, result.proposals, result.unreadable, result.decisions, result.skipped]).toEqual([[], [], [], [], []]);
  }
});

test("a key without an event is proposed, the highest sequence decides, and a key only an event names counts", () => {
  const dir = scratch.make("useful-state");
  writeRecord(dir, R1, [SETTINGS, SCHEMA, CSV]);
  writeEvent(dir, 1, { key: SCHEMA, state: "applied" });
  writeEvent(dir, 2, { key: SCHEMA, state: "declined" });
  writeEvent(dir, 1, { key: "instructions:user:commit-claims", state: "applied" });
  const result = read(dir);
  expect(result.totals).toMatchObject({ keys: 4, proposed: 2, applied: 1, declined: 1, valid_reports: 1 });
  expect(result.counts).toEqual([
    { category: "instructions", home_class: "user", proposed: 0, applied: 1, declined: 0 },
    { category: "navigation", home_class: "repository", proposed: 1, applied: 0, declined: 1 },
    { category: "tool-economy", home_class: "repository", proposed: 1, applied: 0, declined: 0 },
  ]);
  expect(result.decisions.map((item) => [item.key, item.state]).sort()).toEqual([["instructions:user:commit-claims", "applied"], [SCHEMA, "declined"]]);
  expect(result.proposals.map((item) => item.key)).toEqual([SETTINGS, CSV]);
});

test("a key two reports list counts once, and a legacy report listing it twice counts once, as recurring", () => {
  const dir = scratch.make("useful-once");
  writeRecord(dir, R1, [SETTINGS]);
  writeEvent(dir, 1, { key: SETTINGS, report: R1 });
  writeRecord(dir, R2, [SETTINGS]);
  writeFileSync(join(dir, "2026-11-03T10-00-00Z-cccccc.md"), report("Legacy", [candidate({ status: "new" }), candidate({ status: "recurring" })]));
  const result = read(dir);
  expect(result.totals.keys).toBe(1);
  expect(result.decisions[0]).toMatchObject({ key: SETTINGS, retros_since: 2, recurred: 1, recurred_in: ["2026-11-03T10-00-00Z-cccccc.md"] });
});

test("proposals are newest first, then by key, numbered, and an excluded report makes none eligible", () => {
  const dir = scratch.make("useful-order");
  writeRecord(dir, R1, [SCHEMA, CSV, SETTINGS]);
  writeRecord(dir, R2, [CSV]);
  const all = read(dir);
  expect(all.proposals).toEqual([
    { number: 1, key: CSV, source: R2 }, { number: 2, key: SCHEMA, source: R1 }, { number: 3, key: SETTINGS, source: R1 },
  ]);
  expect(read(dir, R2).proposals.map((item) => [item.key, item.source])).toEqual([[SCHEMA, R1], [SETTINGS, R1], [CSV, R1]]);
  expect(read(dir, R1).proposals).toEqual([{ number: 1, key: CSV, source: R2 }]);
  expect(read(dir, R1, R2)).toMatchObject({ eligible: 0, proposals: [] });
  const refused = run(["usefulness", "--dir", dir, "--exclude", "x.json"]);
  expect(refused.code).toBe(2);
});

test("eleven decisions recorded between two retros show the ten latest, latest first", () => {
  const dir = scratch.make("useful-latest");
  const keys = Array.from({ length: 11 }, (_, i) => `navigation:repository:slug-${String.fromCharCode(97 + i)}`);
  writeRecord(dir, R1, keys);
  // The latest recorded sorts last by key, so an order by report and key would leave it out.
  keys.forEach((key, i) => writeEvent(dir, 1, { key, at: `2026-11-10T10:00:${String(10 + i).padStart(2, "0")}.000Z`, state: "declined" }));
  const result = read(dir);
  expect(result.decisions.map((item) => item.key)).toEqual(keys.slice(1).reverse());
  expect(result.decisions_left_out).toBe(1);
});

test("retros since and recurrences start after the event's report, empty records included", () => {
  const dir = scratch.make("useful-since");
  writeRecord(dir, R1, [[SETTINGS, "recurring"]]);
  writeEvent(dir, 1, { key: SETTINGS, report: R1 });
  expect(read(dir).decisions[0]).toMatchObject({ retros_since: 0, recurred: 0, recurred_in: [] });
  writeFileSync(join(dir, R2), record([]));
  writeRecord(dir, R3, [[SETTINGS, "recurring"]]);
  writeRecord(dir, R4, [[SETTINGS, "fix-not-held"]]);
  writeRecord(dir, R5, [[SETTINGS, "new"]]);
  expect(read(dir).decisions[0]).toMatchObject({ retros_since: 4, recurred: 2, recurred_in: [R4, R3] });
});

test("unusable event entries are skipped by name while valid events count, and nothing changes", () => {
  const dir = scratch.make("useful-skip");
  const keys = ["link", "fifo", "folder", "mode", "format", "wrong-id", "json", "sequence-zero", "spaced", "no-such-day", "no-such-hour", "long-year"].map((slug) => `navigation:repository:${slug}`);
  writeRecord(dir, R1, [...keys, SETTINGS]);
  writeEvent(dir, 1, { key: SETTINGS });
  // The link leads to an event that would be valid under this name, so only the link itself is refused.
  const outside = join(scratch.make("useful-skip-target"), "event.json");
  writeFileSync(outside, canonicalEvent({ key: keys[0] }), { mode: 0o600 });
  symlinkSync(outside, join(dir, eventName(keys[0], 1)));
  expect(Bun.spawnSync(["mkfifo", "-m", "600", join(dir, eventName(keys[1], 1))]).exitCode).toBe(0);
  mkdirSync(join(dir, eventName(keys[2], 1)));
  writeEvent(dir, 1, { key: keys[3] }, 0o644);
  chmodSync(join(dir, eventName(keys[3], 1)), 0o644);
  writeEvent(dir, 1, { key: keys[4], format: 2 });
  writeFileSync(join(dir, eventName(keys[5], 1)), canonicalEvent({ key: SETTINGS }));
  writeFileSync(join(dir, eventName(keys[6], 1)), "not json");
  // Sequence 000000 is no event name, so the entry is ignored, not skipped.
  writeEvent(dir, 0, { key: keys[7] });
  // Not the canonical bytes.
  writeFileSync(join(dir, eventName(keys[8], 1)), JSON.stringify(JSON.parse(canonicalEvent({ key: keys[8] }))));
  // Dates a lenient parser would take for another day.
  writeEvent(dir, 1, { key: keys[9], at: "2026-11-31T12:00:00.000Z" });
  writeEvent(dir, 1, { key: keys[10], at: "2026-11-10T24:00:00.000Z" });
  writeEvent(dir, 1, { key: keys[11], at: "+010000-01-01T00:00:00.000Z" });
  const before = snapshot(dir);
  const result = read(dir);
  expect(result.totals).toMatchObject({ applied: 1, proposed: 12, skipped_events: 11, latest_unreadable: 11 });
  expect(result.skipped.length + result.skipped_left_out).toBe(11);
  expect(result.unreadable.every((item) => item.last === null)).toBe(true);
  expect(result.proposals.map((item) => item.key)).toEqual(["navigation:repository:sequence-zero"]);
  expect(snapshot(dir)).toEqual(before);
});

test("a skipped latest entry leaves the last readable decision, marked also where `unreadable` left the key out", () => {
  const dir = scratch.make("useful-unreadable");
  const keys = Array.from({ length: 7 }, (_, i) => `navigation:repository:slug-${i}`);
  writeRecord(dir, R1, keys);
  for (const key of keys) { writeEvent(dir, 1, { key }); writeEvent(dir, 2, { key, state: "declined" }, 0o644); chmodSync(join(dir, eventName(key, 2)), 0o644); }
  const result = read(dir);
  expect(result.unreadable).toEqual(keys.slice(0, 5).map((key) => ({ key, last: "applied" })));
  expect(result.unreadable_left_out).toBe(2);
  expect(result.decisions.map((item) => [item.key, item.state, item.latest_unreadable])).toEqual(keys.map((key) => [key, "applied", true]));
  expect(result.eligible).toBe(0);
});

test("a report that vanishes while it is read counts only as skipped, and its keys count nowhere", () => {
  const dir = scratch.make("useful-vanish");
  writeRecord(dir, R1, [SETTINGS]);
  writeRecord(dir, R2, [SCHEMA]);
  const original = fs.lstatSync;
  const spy = spyOn(fs, "lstatSync").mockImplementation(((path: fs.PathLike, options?: fs.StatSyncOptions) => {
    if (String(path).endsWith(R2)) throw Object.assign(new Error("synthetic ENOENT"), { code: "ENOENT" });
    return original(path, options);
  }) as typeof fs.lstatSync);
  try {
    const result = usefulness(dir) as unknown as Result;
    expect(result.totals).toMatchObject({ keys: 1, valid_reports: 1, skipped_reports: 1 });
    expect(result.skipped).toEqual([R2]);
  } finally {
    spy.mockRestore();
  }
});

test("a folder others can read is refused", () => {
  const dir = scratch.make("useful-open");
  writeRecord(dir, R1, [SETTINGS]);
  chmodSync(dir, 0o755);
  const result = run(["usefulness", "--dir", dir]);
  expect(result.code).toBe(2);
  expect(result.body.status).toBe("error");
});

test.if(process.platform === "darwin")("on macOS, an event with mode 0600 and an access-control entry is skipped", () => {
  const dir = scratch.make("useful-acl");
  writeRecord(dir, R1, [SETTINGS]);
  const name = writeEvent(dir, 1, { key: SETTINGS });
  expect(Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read", join(dir, name)]).exitCode).toBe(0);
  expect(read(dir)).toMatchObject({ totals: { proposed: 1, skipped_events: 1 }, skipped: [name] });
});

const CATEGORIES = ["navigation", "deterministic-checks", "review-standards", "instructions", "tool-economy", "information-access"];
const HOMES = ["vh-adlc", "repository", "user"];

// 400 keys of 120 characters in every category and home class, half decided, ten of those unreadable, twenty
// skipped entries in all. `cut` shortens retained proposals' keys by that many bytes in all, to tune the size.
function largeFolder(cut = 0): string {
  const dir = scratch.make("useful-large");
  const full = (i: number) => {
    const prefix = `${CATEGORIES[i % 6]}:${HOMES[Math.floor(i / 6) % 3]}:`, tail = `-${String(i).padStart(3, "0")}`;
    return { prefix, tail, length: 120 - prefix.length - tail.length };
  };
  const spell = (i: number, shorter: number) => { const { prefix, tail, length } = full(i); return prefix + "w".repeat(length - shorter) + tail; };
  // The proposals shown are the first twenty by key; a shorter slug sorts earlier, so they stay shown.
  const shown = Array.from({ length: 200 }, (_, i) => i + 200).sort((a, b) => (spell(a, 0) < spell(b, 0) ? -1 : 1)).slice(0, 20);
  let left = cut;
  const shorter = new Map(shown.map((i) => { const take = Math.min(left, 60); left -= take; return [i, take] as const; }));
  expect(left).toBe(0);
  const keys = Array.from({ length: 400 }, (_, i) => spell(i, shorter.get(i) ?? 0));
  writeRecord(dir, R1, keys.slice(0, 200));
  writeRecord(dir, R2, keys.slice(200));
  for (const name of [R3, R4, R5]) writeRecord(dir, name, keys.slice(0, 200).map((key) => [key, "recurring"]));
  keys.slice(0, 200).forEach((key, i) => writeEvent(dir, 1, { key, report: R2, at: `2026-11-10T10:${String(Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}.000Z` }));
  for (const key of keys.slice(0, 10)) writeEvent(dir, 2, { key, format: 2 });
  for (let i = 0; i < 10; i++) writeFileSync(join(dir, `2026-10-${String(i + 10)}T10-00-00Z-abcdef.json`), "not json");
  return dir;
}

const size = (result: unknown) => Buffer.byteLength(JSON.stringify(result)) + 1;

test("a large folder stays within the bytes, keeps parts 1 to 3 whole and counts what it left out", () => {
  const dir = largeFolder();
  const result = read(dir), whole = bound(readFolder(dir), [], Number.POSITIVE_INFINITY) as unknown as Result;
  expect(size(whole)).toBeGreaterThan(MAX);
  expect(result.totals).toEqual({ keys: 400, proposed: 200, applied: 200, declined: 0, latest_unreadable: 10, valid_reports: 5, skipped_reports: 10, skipped_events: 10 });
  expect(result.counts).toHaveLength(18);
  expect(result.proposals).toHaveLength(20);
  expect([result.eligible, result.proposals_left_out]).toEqual([200, 180]);
  for (const [part, left, total] of [[result.unreadable, result.unreadable_left_out, 10], [result.decisions, result.decisions_left_out, 200], [result.skipped, result.skipped_left_out, 20]] as const) expect(part.length + left).toBe(total);
  expect(result.unreadable).toEqual(whole.unreadable.slice(0, result.unreadable.length));
  expect(result.decisions).toEqual(whole.decisions.slice(0, result.decisions.length));
  expect(result.skipped).toEqual(whole.skipped.slice(0, result.skipped.length));
  expect(result.decisions.length).toBeLessThan(10);
});

test("an entry that passes 8,000 bytes by one is left out, and one byte fewer in a retained key admits it", () => {
  const folder = readFolder(largeFolder());
  const kept = (bound(folder, [], MAX) as unknown as Result).decisions.length;
  // The smallest limit that admits one more decision is the size with it.
  let low = MAX, high = MAX + 1000;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if ((bound(folder, [], middle) as unknown as Result).decisions.length > kept) high = middle; else low = middle;
  }
  const over = read(largeFolder(high - (MAX + 1)));
  expect([over.decisions.length, over.decisions_left_out]).toEqual([kept, 200 - kept]);
  const admitted = read(largeFolder(high - MAX));
  expect([admitted.decisions.length, admitted.decisions_left_out]).toEqual([kept + 1, 199 - kept]);
  expect(size(admitted) >= MAX).toBe(true);
}, 60_000);

const checkout = resolve(import.meta.dir, "../../..");
for (const catalog of [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"]) {
  test(`the path ${catalog} gives for vh-adlc holds one version and both commands`, () => {
    const entries = (JSON.parse(readFileSync(join(checkout, catalog), "utf8")) as { plugins: { name: string; source: string | { path: string } }[] }).plugins.filter(({ name }) => name === "vh-adlc");
    expect(entries).toHaveLength(1);
    const [{ source }] = entries;
    const plugin = resolve(checkout, typeof source === "string" ? source : source.path);
    const [one, other] = ["plugin.json", ".claude-plugin/plugin.json"].map((path) => (JSON.parse(readFileSync(join(plugin, path), "utf8")) as { version: string }).version);
    expect(one).toMatch(/^\d+\.\d+\.\d+$/);
    expect(other).toBe(one);
    const dir = scratch.make("useful-catalog");
    writeRecord(dir, R1, [SETTINGS]);
    const runs = (args: string[], input = "") => JSON.parse(Bun.spawnSync([process.execPath, join(plugin, "scripts/retro/cli.ts"), ...args, "--dir", dir], { stdin: new TextEncoder().encode(input), stdout: "pipe" }).stdout.toString()) as Record<string, unknown>;
    expect(runs(["usefulness"])).toMatchObject({ status: "ok", eligible: 1 });
    expect(runs(["adopt"], JSON.stringify({ folder: null, decisions: [{ key: SETTINGS, state: "applied" }], confirm: null }))).toMatchObject({ status: "plan" });
  });
}
