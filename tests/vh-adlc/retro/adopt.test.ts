import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import * as fs from "node:fs";
import { chmodSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { adopt, type AdoptOptions, exitCode } from "../../../plugins/vh-adlc/scripts/retro/adopt";
import { canonicalEvent, eventName, snapshot, writeEvent, writeRecord } from "./adoption-fixture";
import { run, scratchRoots } from "./report";

let inheritedUmask: number;
beforeEach(() => { inheritedUmask = process.umask(0o077); });
afterEach(() => { process.umask(inheritedUmask); });
const scratch = scratchRoots();
afterEach(() => scratch.clean());

const MAX = 8000;
const SETTINGS = "navigation:repository:settings-file-pointer";
const PRODUCT = "instructions:vh-adlc:commit-claims";
const USER = "tool-economy:user:large-csv-read";
const R1 = "2026-11-01T10-00-00Z-aaaaaa.json", R2 = "2026-11-02T10-00-00Z-bbbbbb.json", R3 = "2026-11-03T10-00-00Z-cccccc.json", R4 = "2026-11-04T10-00-00Z-dddddd.json";
const FIRST = "f5e2536b609ea6bc7253f5a369d41462f3753c5b006280459f1d1ac325b825a8-000001.adoption.json";
const SECOND = "f5e2536b609ea6bc7253f5a369d41462f3753c5b006280459f1d1ac325b825a8-000002.adoption.json";
const secretKey = `navigation:repository:sk-${"a1b2c3d4e5".repeat(3)}`;

type Ask = { key: string; state: string };
type Planned = Ask & { after: number; current: string; source: string };
type Plan = { status: string; folder: string; decisions: Planned[]; confirm: string };
type Result = { key: string; status: string; event?: string; code?: string; current?: string; reason?: string; warning?: string; temporary?: string };
type Body = { status: string; code?: string; reason?: string; results?: Result[] };

const asking = (decisions: unknown, rest: Record<string, unknown> = {}) => JSON.stringify({ folder: null, decisions, confirm: null, ...rest });
const sending = ({ folder, decisions, confirm }: Plan) => JSON.stringify({ folder, decisions, confirm });
const command = (dir: string, input: string, umask?: string) => run(["adopt", "--dir", dir], input, process.env, umask);
const temporary = (dir: string) => readdirSync(dir).filter((name) => name.endsWith(".tmp"));
// Sorted, since readdir order differs between file systems (Linux CI listed them out of order).
const events = (dir: string) => readdirSync(dir).filter((name) => name.endsWith(".adoption.json")).sort();

function plan(dir: string, ...decisions: Ask[]): Plan {
  const result = command(dir, asking(decisions));
  expect({ code: result.code, body: result.body }).toMatchObject({ code: 0, body: { status: "plan" } });
  return result.body as unknown as Plan;
}

// A write in this process, with what a test injects.
function write(dir: string, planned: Plan, options: AdoptOptions = {}): { code: number; results: Result[] } {
  const result = adopt(() => dir, sending(planned), options);
  expect(result).toMatchObject({ status: "done" });
  return { code: exitCode(result), results: (result as Body).results ?? [] };
}

function refused(dir: string, input: string): { code: string; reason: string; stdout: string } {
  const before = existsSync(dir) ? snapshot(dir) : undefined;
  const result = command(dir, input);
  expect({ exit: result.code, status: result.body.status, fields: Object.keys(result.body) }).toEqual({ exit: 3, status: "refused", fields: ["status", "code", "reason"] });
  expect(existsSync(dir) ? snapshot(dir) : undefined).toEqual(before);
  expect(String(result.body.reason)).not.toBe("");
  return { code: String(result.body.code), reason: String(result.body.reason), stdout: result.stdout };
}

// Two reports listing the settings key, then an empty one.
function folder(label: string): string {
  const dir = scratch.make(label);
  writeRecord(dir, R1, [SETTINGS, PRODUCT, USER]);
  writeRecord(dir, R2, [SETTINGS, PRODUCT, USER]);
  writeRecord(dir, R3, []);
  return dir;
}

function failingRemoval<T>(work: () => T): T {
  const original = fs.unlinkSync;
  const spy = spyOn(fs, "unlinkSync").mockImplementation((path: fs.PathLike) => {
    if (String(path).endsWith(".tmp")) throw Object.assign(new Error("synthetic EACCES"), { code: "EACCES" });
    return original(path);
  });
  try { return work(); } finally { spy.mockRestore(); }
}

// AC-01

for (const umask of [0o022, 0o377]) {
  test(`under umask ${umask.toString(8)} the first two events are owner-only, canonical, and change no record or history`, () => {
    const dir = folder("adopt-saved");
    const records = snapshot(dir), history = run(["history", "--dir", dir]).stdout;
    const first = plan(dir, { key: SETTINGS, state: "applied" });
    const before = process.umask(umask);
    let saved: ReturnType<typeof write>;
    try { saved = write(dir, first, { now: () => new Date("2026-11-28T17:45:42.123Z") }); } finally { process.umask(before); }
    expect(saved).toEqual({ code: 0, results: [{ key: SETTINGS, status: "saved", event: FIRST }] });
    expect(readFileSync(join(dir, FIRST), "utf8")).toBe(canonicalEvent({ key: SETTINGS, report: R3, state: "applied", at: "2026-11-28T17:45:42.123Z" }));
    const second = plan(dir, { key: SETTINGS, state: "declined" });
    process.umask(umask);
    try { saved = write(dir, second); } finally { process.umask(before); }
    expect(saved).toEqual({ code: 0, results: [{ key: SETTINGS, status: "saved", event: SECOND }] });
    for (const name of [FIRST, SECOND]) expect((statSync(join(dir, name)).mode & 0o777).toString(8)).toBe("600");
    expect(events(dir)).toEqual([FIRST, SECOND]);
    expect(temporary(dir)).toEqual([]);
    const { [FIRST]: _first, [SECOND]: _second, ...rest } = snapshot(dir);
    expect(rest).toEqual(records);
    expect(run(["history", "--dir", dir]).stdout).toBe(history);
  });
}

test.skipIf(process.platform !== "darwin")("an access-control entry the folder gains after its check never reaches the event", () => {
  const dir = folder("adopt-acl");
  const planned = plan(dir, { key: SETTINGS, state: "applied" });
  const original = fs.openSync;
  let granted = 0;
  const spy = spyOn(fs, "openSync").mockImplementation(((path: fs.PathLike, flags: fs.OpenMode, mode?: fs.Mode) => {
    if (String(path).endsWith(".tmp")) granted = Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read,list,search,file_inherit,directory_inherit", dir]).exitCode === 0 ? 1 : -1;
    return original(path, flags, mode);
  }) as typeof fs.openSync);
  try { expect(write(dir, planned).results[0]).toMatchObject({ status: "saved" }); } finally { spy.mockRestore(); }
  expect(granted).toBe(1);
  const listed = (path: string) => Bun.spawnSync(["/bin/ls", "-lde", path], { stdout: "pipe" }).stdout.toString();
  expect(listed(dir)).toContain("everyone allow");
  expect(listed(join(dir, FIRST)).split("\n").slice(1).filter((line) => /^\s*\d+:/.test(line))).toEqual([]);
});

test("the folder is synced after the link, and a failing sync is unconfirmed until the same write finds it recorded", () => {
  const dir = folder("adopt-sync");
  const planned = plan(dir, { key: SETTINGS, state: "applied" });
  const seen: string[][] = [];
  const failing = write(dir, planned, { sync: (path) => { seen.push([path, ...events(dir)]); throw Error("synthetic"); } });
  expect(seen).toEqual([[dir, FIRST]]);
  expect(failing).toEqual({ code: 3, results: [{ key: SETTINGS, status: "unconfirmed", event: FIRST, reason: "the folder could not be synced" }] });
  expect(write(dir, planned, { sync: () => { throw Error("synthetic"); } })).toEqual(failing);
  let synced = 0;
  expect(write(dir, planned, { sync: () => { synced++; } })).toEqual({ code: 0, results: [{ key: SETTINGS, status: "unchanged", event: FIRST }] });
  expect(synced).toBe(1);
  expect(events(dir)).toEqual([FIRST]);
  expect(temporary(dir)).toEqual([]);
});

test("a temporary file that cannot be removed is named in the result and changes no status", () => {
  const dir = folder("adopt-left");
  const planned = plan(dir, { key: SETTINGS, state: "applied" });
  const result = failingRemoval(() => write(dir, planned));
  expect(result).toEqual({ code: 0, results: [{ key: SETTINGS, status: "saved", event: FIRST, warning: "temporary file left", temporary: temporary(dir)[0] }] });
  expect(temporary(dir)).toHaveLength(1);
  expect(result.results[0].temporary).toMatch(/^\.[0-9a-f]+\.tmp$/);
  expect(readFileSync(join(dir, FIRST), "utf8")).toBe(readFileSync(join(dir, temporary(dir)[0]), "utf8"));
});

test("an event's bytes are synced before it is linked", () => {
  const dir = folder("adopt-bytes");
  const planned = plan(dir, ask);
  const spy = spyOn(fs, "fsyncSync");
  let before = -1;
  try {
    write(dir, planned, { link: (from, to) => { before = spy.mock.calls.length; linkSync(from, to); } });
    expect([before, spy.mock.calls.length]).toEqual([1, 2]);
  } finally { spy.mockRestore(); }
});

test("a write the system cuts short is unsaved, with no event and no temporary file", () => {
  const dir = folder("adopt-short");
  const planned = plan(dir, { key: SETTINGS, state: "applied" });
  const spy = spyOn(fs, "writeSync").mockImplementation((() => 0) as unknown as typeof fs.writeSync);
  try { expect(write(dir, planned)).toEqual({ code: 3, results: [{ key: SETTINGS, status: "unsaved", reason: "the event could not be written" }] }); } finally { spy.mockRestore(); }
  expect(events(dir)).toEqual([]);
  expect(temporary(dir)).toEqual([]);
});

test("a temporary name already in the folder is not written, removed or reported as left", () => {
  const dir = folder("adopt-taken");
  const planned = plan(dir, { key: SETTINGS, state: "applied" });
  const original = fs.openSync;
  let taken = "";
  const spy = spyOn(fs, "openSync").mockImplementation(((path: fs.PathLike, flags: fs.OpenMode, mode?: fs.Mode) => {
    if (String(path).endsWith(".tmp")) { taken = String(path); writeFileSync(taken, "someone else's", { mode: 0o600 }); }
    return original(path, flags, mode);
  }) as typeof fs.openSync);
  try { expect(write(dir, planned).results).toEqual([{ key: SETTINGS, status: "unsaved", reason: "the event could not be written" }]); } finally { spy.mockRestore(); }
  expect(readFileSync(taken, "utf8")).toBe("someone else's");
});

test("a folder that others can read once the request was checked is not written to", () => {
  const dir = folder("adopt-opened");
  const planned = plan(dir, { key: SETTINGS, state: "applied" });
  const result = adopt(() => dir, sending(planned), { now: () => { chmodSync(dir, 0o755); return new Date(); } });
  expect(result).toEqual({ status: "done", results: [{ key: SETTINGS, status: "unsaved", reason: "the report folder is not owner-only" }] });
  expect(events(dir)).toEqual([]);
});

// AC-02: the plan

test("a plan gives the folder and each decision's slot, state and source, and writes nothing", () => {
  const dir = folder("adopt-plan");
  writeRecord(dir, R4, [USER]);
  writeEvent(dir, 1, { key: PRODUCT, state: "applied" });
  const before = snapshot(dir);
  const planned = plan(dir, { key: SETTINGS, state: "applied" }, { key: PRODUCT, state: "declined" }, { key: USER, state: "declined" });
  expect(snapshot(dir)).toEqual(before);
  expect(Object.keys(planned)).toEqual(["status", "folder", "decisions", "confirm"]);
  expect(planned.folder).toBe(realpathSync(dir));
  expect(planned.decisions).toEqual([
    { key: SETTINGS, state: "applied", after: 0, current: "proposed", source: R2 },
    { key: PRODUCT, state: "declined", after: 1, current: "applied", source: R2 },
    { key: USER, state: "declined", after: 0, current: "proposed", source: R4 },
  ]);
  const bound = JSON.stringify([planned.folder, planned.decisions.map(({ key, state, after, current, source }) => [key, state, after, current, source])]);
  expect(planned.confirm).toBe(new Bun.CryptoHasher("sha256").update(bound).digest("hex").slice(0, 16));
});

const ask: Ask = { key: SETTINGS, state: "applied" };
const many = (count: number) => Array.from({ length: count }, (_, i) => ({ key: `navigation:repository:item-${i}`, state: "applied" }));
const echoed = ["Abc", "Def", "Ghi", "Jkl"].join("");
const badInput: Record<string, string> = {
  "not JSON": `folder: ${echoed}`,
  "a list": "[]",
  "null": "null",
  "missing the folder": JSON.stringify({ decisions: [ask], confirm: null }),
  "missing the decisions": JSON.stringify({ folder: null, confirm: null }),
  "missing the confirm": JSON.stringify({ folder: null, decisions: [ask] }),
  "given an extra field": asking([ask], { note: echoed }),
  "given a decision that is text": asking([echoed]),
  "given a decision that is null": asking([null]),
  "given a decision without a state": asking([{ key: SETTINGS }]),
  "given a decision without a key": asking([{ state: "applied" }]),
  "given a decision with an extra field": asking([{ ...ask, note: echoed }]),
  "given a plan's decision with the fields of a write": asking([{ ...ask, after: 0, current: "proposed", source: R2 }]),
  "given the state proposed": asking([{ key: SETTINGS, state: "proposed" }]),
  "given an unlisted state": asking([{ key: SETTINGS, state: echoed }]),
  "given a list as a state": asking([{ key: SETTINGS, state: ["applied"] }]),
  "given a key outside the alphabet": asking([{ key: `navigation:repository:${echoed}`, state: "applied" }]),
  "given a key of 121 characters": asking([{ key: `navigation:repository:${"a".repeat(99)}`, state: "applied" }]),
  "given a number as a key": asking([{ key: 7, state: "applied" }]),
  "given a secret-shaped key": asking([{ key: secretKey, state: "applied" }]),
  "given a short confirm": asking([ask], { confirm: "0123456789abcde" }),
  "given a long confirm": asking([ask], { confirm: "0123456789abcdef0" }),
  "given an upper-case confirm": asking([ask], { confirm: "0123456789ABCDEF" }),
  "given a number as a confirm": asking([ask], { confirm: 1234567890123456 }),
  "given a false confirm": asking([ask], { confirm: false }),
  "given a folder without a confirm": asking([ask], { folder: `/${echoed}` }),
  "given a confirm without a folder": asking([{ ...ask, after: 0, current: "proposed", source: R2 }], { confirm: "0123456789abcdef" }),
  "given no decision": asking([]),
  "given 21 decisions": asking(many(21)),
  "given a decision that is not in a list": asking({ 0: ask }),
  "given a key twice": asking([ask, { key: PRODUCT, state: "applied" }, { key: SETTINGS, state: "declined" }]),
};
const values = [echoed, secretKey, "sk-a1b2", "0123456789", "proposed", "item-", SETTINGS, "settings-file-pointer"];

for (const [label, input] of Object.entries(badInput)) {
  test(`a plan ${label} is refused as input and repeats no value`, () => {
    const result = refused(folder("adopt-input"), input);
    expect(result.code).toBe("input");
    for (const value of values) expect(result.stdout).not.toContain(value);
  });
}

test("a refusal names the decision by its place and the field", () => {
  const dir = folder("adopt-place");
  expect(refused(dir, asking([ask, { key: PRODUCT, state: "gone" }])).reason).toMatch(/^decision 2\b.*state/);
  expect(refused(dir, asking([ask, { key: secretKey, state: "applied" }])).reason).toMatch(/^decision 2\b.*key/);
  expect(refused(dir, asking([ask, { key: "navigation:repository:never-listed", state: "applied" }])).reason).toMatch(/^decision 2\b.*key/);
});

test("a refusal names the missing field, also beside one that may not be there", () => {
  const dir = folder("adopt-missing");
  expect(refused(dir, asking([{ key: SETTINGS, note: echoed }])).reason).toBe("decision 1 misses state");
  expect(refused(dir, JSON.stringify({ folder: null, decisions: [ask], note: null })).reason).toBe("the request misses confirm");
});

test("a write's decision has exactly the plan's five fields, each within its set", () => {
  const dir = folder("adopt-write-input");
  const planned = plan(dir, ask);
  const [decision] = planned.decisions;
  const bad: unknown[] = [
    ask, { ...decision, note: echoed }, { ...decision, after: -1 }, { ...decision, after: 1_000_000 }, { ...decision, after: 0.5 }, { ...decision, after: "0" },
    { ...decision, current: "gone" }, { ...decision, current: null }, { ...decision, source: `${echoed}.json` }, { ...decision, source: `../${R2}` }, { ...decision, source: 1 }, { ...decision, state: "proposed" },
  ];
  for (const item of bad) {
    const result = refused(dir, JSON.stringify({ folder: planned.folder, decisions: [item], confirm: planned.confirm }));
    expect({ item, code: result.code }).toEqual({ item, code: "input" });
    expect(result.stdout).not.toContain(echoed);
  }
});

test("a write's confirm is exactly 16 hex digits", () => {
  const dir = folder("adopt-write-confirm");
  const planned = plan(dir, ask);
  for (const confirm of [`${planned.confirm}0`, `0${planned.confirm}`, `${planned.confirm}\n`]) expect(refused(dir, sending({ ...planned, confirm })).code).toBe("input");
});

test("a missing folder is refused and never created, for a plan and for a write", () => {
  const dir = join(scratch.make("adopt-absent"), "reports");
  expect(refused(dir, asking([ask])).code).toBe("folder");
  mkdirSync(dir, { mode: 0o700 });
  writeRecord(dir, R1, [SETTINGS]);
  const planned = plan(dir, ask);
  rmSync(dir, { recursive: true });
  expect(refused(dir, sending(planned)).code).toBe("folder");
  expect(existsSync(dir)).toBe(false);
});

test("a folder others can read, and a file in the folder's place, are refused", () => {
  const dir = folder("adopt-open");
  const planned = plan(dir, ask);
  chmodSync(dir, 0o755);
  expect(refused(dir, asking([ask])).code).toBe("folder");
  expect(refused(dir, sending(planned)).code).toBe("folder");
  const file = join(scratch.make("adopt-file"), "reports");
  writeFileSync(file, "", { mode: 0o600 });
  const result = command(file, asking([ask]));
  expect({ exit: result.code, code: result.body.code }).toEqual({ exit: 3, code: "folder" });
});

test.skipIf(process.platform !== "darwin")("a folder with an access-control entry is refused and keeps it", () => {
  const dir = folder("adopt-folder-acl");
  expect(Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read,list", dir]).exitCode).toBe(0);
  expect(refused(dir, asking([ask])).code).toBe("folder");
  expect(Bun.spawnSync(["/bin/ls", "-lde", dir], { stdout: "pipe" }).stdout.toString()).toContain("everyone allow");
});

test("a key only an event names is unlisted, and a highest entry that is no valid event is unreadable", () => {
  const dir = folder("adopt-unlisted");
  const only = "navigation:repository:only-an-event";
  writeEvent(dir, 1, { key: only });
  expect(refused(dir, asking([{ key: only, state: "applied" }])).code).toBe("unlisted");
  writeEvent(dir, 1, { key: SETTINGS });
  writeEvent(dir, 2, { key: SETTINGS, format: 2 });
  mkdirSync(join(dir, eventName(PRODUCT, 1)), { mode: 0o700 });
  expect(refused(dir, asking([ask])).code).toBe("unreadable");
  expect(refused(dir, asking([{ key: PRODUCT, state: "declined" }])).code).toBe("unreadable");
  writeEvent(dir, 1, { key: USER, at: "2026-11-31T12:00:00.000Z" });
  expect(refused(dir, asking([{ key: USER, state: "declined" }])).code).toBe("unreadable");
});

test("of two faults the earlier rule's is given", () => {
  const dir = folder("adopt-two-faults");
  expect(refused(join(dir, "absent"), asking([{ key: secretKey, state: "applied" }])).code).toBe("input");
  writeEvent(dir, 1, { key: SETTINGS, format: 2 });
  expect(refused(dir, asking([ask, { key: "navigation:repository:never-listed", state: "applied" }])).code).toBe("unlisted");
  chmodSync(dir, 0o755);
  expect(refused(dir, asking([ask])).code).toBe("folder");
});

test("twenty long keys in a folder with a long path stay within the output limit, as a plan and as results", () => {
  let dir = realpathSync(scratch.make("adopt-limit"));
  while (900 - Buffer.byteLength(dir) > 201) dir = join(dir, "d".repeat(Math.min(200, 900 - Buffer.byteLength(dir) - 3)));
  dir = join(dir, "e".repeat(900 - Buffer.byteLength(dir) - 1));
  expect(Buffer.byteLength(dir)).toBe(900);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const keys = Array.from({ length: 20 }, (_, i) => `information-access:repository:${"k".repeat(87)}-${String(i).padStart(2, "0")}`);
  expect(keys[0]).toHaveLength(120);
  writeRecord(dir, R1, keys);
  const decisions = keys.map((key) => ({ key, state: "declined" }));
  const result = command(dir, asking(decisions));
  expect(result.body.status).toBe("plan");
  expect(Buffer.byteLength(result.stdout)).toBeLessThanOrEqual(MAX);
  const limit = Buffer.byteLength(result.stdout);
  expect(adopt(() => dir, asking(decisions), { limit })).toMatchObject({ status: "plan" });
  expect(adopt(() => dir, asking(decisions), { limit: limit - 1 })).toMatchObject({ status: "refused", code: "input" });
  const planned = result.body as unknown as Plan;
  const written = failingRemoval(() => adopt(() => dir, sending(planned), { sync: () => { throw Error("synthetic"); } })) as Body;
  expect(new Set(written.results?.map(({ status, warning }) => `${status}, ${warning}`))).toEqual(new Set(["unconfirmed, temporary file left"]));
  expect(written.results).toHaveLength(20);
  expect(Buffer.byteLength(JSON.stringify(written)) + 1).toBeLessThanOrEqual(MAX);
});

// AC-02: the write

function three(label: string): { dir: string; planned: Plan } {
  const dir = folder(label);
  return { dir, planned: plan(dir, ask, { key: PRODUCT, state: "applied" }, { key: USER, state: "declined" }) };
}

test("the printed plan sent back saves every decision, whatever its home class, and again is unchanged for all", () => {
  const { dir, planned } = three("adopt-back");
  const first = command(dir, sending(planned));
  expect(first.code).toBe(0);
  expect(first.body).toEqual({ status: "done", results: planned.decisions.map(({ key }) => ({ key, status: "saved", event: eventName(key, 1) })) });
  const after = snapshot(dir);
  const again = command(dir, sending(planned));
  expect(again.code).toBe(0);
  expect(again.body).toEqual({ status: "done", results: planned.decisions.map(({ key }) => ({ key, status: "unchanged", event: eventName(key, 1) })) });
  expect(snapshot(dir)).toEqual(after);
});

test("a write that differs from its plan in anything is refused as a whole and writes nothing", () => {
  const { dir, planned } = three("adopt-confirm");
  const other = "navigation:repository:other-listed";
  writeRecord(dir, R4, [other]);
  const [a, b, c] = planned.decisions;
  const another = plan(dir, { key: SETTINGS, state: "declined" });
  const changed: Record<string, Plan> = {
    key: { ...planned, decisions: [{ ...a, key: other }, b, c] },
    state: { ...planned, decisions: [{ ...a, state: "declined" }, b, c] },
    after: { ...planned, decisions: [a, { ...b, after: 1 }, c] },
    current: { ...planned, decisions: [a, b, { ...c, current: "applied" }] },
    source: { ...planned, decisions: [a, b, { ...c, source: R1 }] },
    folder: { ...planned, folder: join(planned.folder, "x") },
    dropped: { ...planned, decisions: [a, b] },
    added: { ...planned, decisions: [a, b, c, ...plan(dir, { key: other, state: "applied" }).decisions] },
    swapped: { ...planned, decisions: [b, a, c] },
    "another plan's confirm": { ...planned, confirm: another.confirm },
  };
  for (const [label, request] of Object.entries(changed)) expect({ label, code: refused(dir, sending(request)).code }).toEqual({ label, code: "confirm" });
  expect(events(dir)).toEqual([]);
});

test("a plan for one folder is refused for another with identical reports, with either folder named", () => {
  const { planned } = three("adopt-one");
  const { dir: second, planned: own } = three("adopt-two");
  expect(refused(second, sending(planned)).code).toBe("confirm");
  expect(refused(second, sending({ ...planned, folder: own.folder })).code).toBe("confirm");
  expect(events(second)).toEqual([]);
});

test("a stale plan's decisions are each judged on their own", () => {
  const { dir, planned } = three("adopt-stale");
  write(dir, plan(dir, { key: SETTINGS, state: "declined" }));
  write(dir, plan(dir, { key: PRODUCT, state: "applied" }));
  const result = command(dir, sending(planned));
  expect(result.code).toBe(3);
  expect(result.body.results).toEqual([
    { key: SETTINGS, status: "refused", code: "conflict", current: "declined" },
    { key: PRODUCT, status: "unchanged", event: eventName(PRODUCT, 1) },
    { key: USER, status: "saved", event: eventName(USER, 1) },
  ]);
  expect(events(dir)).toHaveLength(3);
});

test("a recorded decision that was superseded is a conflict, even by the requested state", () => {
  const dir = folder("adopt-superseded");
  const planned = plan(dir, ask);
  writeEvent(dir, 1, { key: SETTINGS, state: "applied" });
  writeEvent(dir, 2, { key: SETTINGS, state: "applied" });
  expect(write(dir, planned).results).toEqual([{ key: SETTINGS, status: "refused", code: "conflict", current: "applied" }]);
  unlinkSync(join(dir, eventName(SETTINGS, 1)));
  unlinkSync(join(dir, eventName(SETTINGS, 2)));
  const later = { ...planned };
  writeEvent(dir, 1, { key: SETTINGS, state: "applied" });
  const second = plan(dir, { key: SETTINGS, state: "declined" });
  unlinkSync(join(dir, eventName(SETTINGS, 1)));
  expect(write(dir, second).results).toEqual([{ key: SETTINGS, status: "refused", code: "conflict", current: "proposed" }]);
  expect(write(dir, later).results).toMatchObject([{ status: "saved" }]);
});

test("a stale plan whose key, source, state or slot went is refused by the rule that names it", () => {
  const dir = scratch.make("adopt-gone");
  const [gone, source, newer, replaced, slot] = ["gone", "source", "newer", "replaced", "slot"].map((name) => `navigation:repository:${name}`);
  writeRecord(dir, R1, [source, newer, replaced, slot]);
  writeRecord(dir, R2, [gone, source]);
  writeEvent(dir, 1, { key: replaced, state: "applied" });
  const planned = plan(dir, ...[gone, source, newer, replaced, slot].map((key) => ({ key, state: "declined" })));
  unlinkSync(join(dir, R2));
  writeRecord(dir, R3, [newer]);
  unlinkSync(join(dir, eventName(replaced, 1)));
  writeEvent(dir, 1, { key: replaced, state: "declined" });
  mkdirSync(join(dir, eventName(slot, 1)), { mode: 0o700 });
  const result = write(dir, planned);
  expect(result).toEqual({ code: 3, results: [
    { key: gone, status: "refused", code: "unlisted" },
    { key: source, status: "refused", code: "changed" },
    { key: newer, status: "saved", event: eventName(newer, 1) },
    { key: replaced, status: "refused", code: "changed" },
    { key: slot, status: "refused", code: "unreadable" },
  ] });
  expect(events(dir).sort()).toEqual([eventName(newer, 1), eventName(replaced, 1), eventName(slot, 1)].sort());
});

test("an unlisted key is refused before its recorded decision is found", () => {
  const { dir, planned } = three("adopt-order");
  write(dir, planned);
  for (const name of [R1, R2]) unlinkSync(join(dir, name));
  expect(write(dir, planned).results.map(({ code }) => code)).toEqual(["unlisted", "unlisted", "unlisted"]);
});

test("a recorded decision is unchanged though its planned state and source no longer hold", () => {
  const dir = folder("adopt-recorded");
  const planned = plan(dir, ask);
  write(dir, planned);
  unlinkSync(join(dir, R2));
  expect(write(dir, planned).results).toEqual([{ key: SETTINGS, status: "unchanged", event: FIRST }]);
});

test("the same state planned again is saved as the next event", () => {
  const dir = folder("adopt-repeat");
  write(dir, plan(dir, ask));
  expect(write(dir, plan(dir, ask))).toEqual({ code: 0, results: [{ key: SETTINGS, status: "saved", event: SECOND }] });
});

test("the last sequence leaves no room for another", () => {
  const dir = folder("adopt-last");
  writeEvent(dir, 999_999, { key: SETTINGS, state: "applied" });
  const planned = plan(dir, { key: SETTINGS, state: "declined" });
  expect(planned.decisions[0].after).toBe(999_999);
  expect(write(dir, planned)).toEqual({ code: 3, results: [{ key: SETTINGS, status: "unsaved", reason: "no sequence number is left" }] });
  expect(events(dir)).toHaveLength(1);
  expect(temporary(dir)).toEqual([]);
});

for (const [state, expected] of [["declined", { status: "refused", code: "conflict", current: "declined" }], ["applied", { status: "unchanged", event: FIRST }]] as const) {
  for (const stuck of [false, true]) {
    test(`a competing ${state} event between the slot check and the link${stuck ? ", with a temporary file that stays," : ""} gives ${expected.status}`, () => {
      const dir = folder("adopt-compete");
      const planned = plan(dir, ask);
      let competing = "";
      const work = () => write(dir, planned, { link: (from, to) => { if (!competing) competing = writeEvent(dir, 1, { key: SETTINGS, state }); linkSync(from, to); } });
      const result = stuck ? failingRemoval(work) : work();
      const left = temporary(dir);
      expect(left).toHaveLength(stuck ? 1 : 0);
      expect(result.results).toEqual([{ key: SETTINGS, ...expected, ...(stuck ? { warning: "temporary file left", temporary: left[0] } : {}) }]);
      expect(events(dir)).toEqual([FIRST]);
      expect(readFileSync(join(dir, FIRST), "utf8")).toBe(canonicalEvent({ key: SETTINGS, state }));
    });
  }
}

test("a name that stays taken without a readable entry is given up on after 20 attempts", () => {
  const dir = folder("adopt-attempts");
  const planned = plan(dir, ask);
  let attempts = 0;
  const froms = new Set<string>();
  const result = write(dir, planned, { link: (from) => { attempts++; froms.add(from); throw Object.assign(new Error("synthetic"), { code: "EEXIST" }); } });
  expect(result.results).toEqual([{ key: SETTINGS, status: "unsaved", reason: "no free event name after 20 attempts" }]);
  expect([attempts, froms.size]).toEqual([20, 1]);
  expect(temporary(dir)).toEqual([]);
});

// Two processes for one or two keys, held at a gate until both are there.
async function together(dir: string, requests: Plan[], at: "start" | "link", fails: "none" | "sync" | "link" = "none"): Promise<{ result: Body; waited: boolean }[]> {
  const gate = scratch.make("adopt-gate");
  const children = requests.map((request, index) => Bun.spawn([process.execPath, resolve(import.meta.dir, "adopt-process.ts"), dir, gate, String(index), String(requests.length), at, fails], { stdin: new TextEncoder().encode(sending(request)), stdout: "pipe", stderr: "pipe" }));
  return Promise.all(children.map(async (child) => JSON.parse(await new Response(child.stdout).text()) as { result: Body; waited: boolean }));
}
const statuses = (ran: { result: Body }[]) => ran.map(({ result }) => result.results?.[0].code ?? result.results?.[0].status);

for (const [fails, winner] of [["none", "saved"], ["sync", "unconfirmed"]] as const) {
  test(`two processes at the link for one key leave one event: one ${winner}, one conflict`, async () => {
    const dir = folder("adopt-race");
    const ran = await together(dir, [plan(dir, ask), plan(dir, { key: SETTINGS, state: "declined" })], "link", fails);
    expect(ran.map(({ waited }) => waited)).toEqual([true, true]);
    expect(statuses(ran).sort()).toEqual(["conflict", winner].sort());
    expect(events(dir)).toEqual([FIRST]);
    const kept = (JSON.parse(readFileSync(join(dir, FIRST), "utf8")) as { state: string }).state;
    expect(kept).toBe(statuses(ran)[0] === winner ? "applied" : "declined");
    expect(ran.flatMap(({ result }) => result.results ?? []).find(({ code }) => code === "conflict")?.current).toBe(kept);
    expect(temporary(dir)).toEqual([]);
  });
}

test("two processes whose source report went are both refused as changed", async () => {
  const dir = folder("adopt-race-changed");
  const requests = [plan(dir, ask), plan(dir, { key: SETTINGS, state: "declined" })];
  unlinkSync(join(dir, R2));
  expect(statuses(await together(dir, requests, "start"))).toEqual(["changed", "changed"]);
  expect(events(dir)).toEqual([]);
});

test("two processes that cannot link are both unsaved", async () => {
  const dir = folder("adopt-race-unsaved");
  const ran = await together(dir, [plan(dir, ask), plan(dir, { key: SETTINGS, state: "declined" })], "link", "link");
  expect(statuses(ran)).toEqual(["unsaved", "unsaved"]);
  expect(readdirSync(dir).sort()).toEqual([R1, R2, R3]);
});

test("two processes with a stale slot find it taken: unchanged for its state, conflict for the other", async () => {
  const dir = folder("adopt-race-stale");
  const requests = [plan(dir, ask), plan(dir, { key: SETTINGS, state: "declined" })];
  writeEvent(dir, 1, { key: SETTINGS, state: "applied" });
  expect(statuses(await together(dir, requests, "start"))).toEqual(["unchanged", "conflict"]);
  expect(events(dir)).toEqual([FIRST]);
});

test("two processes for different keys are both saved", async () => {
  const dir = folder("adopt-race-keys");
  const ran = await together(dir, [plan(dir, ask), plan(dir, { key: PRODUCT, state: "declined" })], "link");
  expect(ran.map(({ waited }) => waited)).toEqual([true, true]);
  expect(statuses(ran)).toEqual(["saved", "saved"]);
  expect(events(dir).sort()).toEqual([FIRST, eventName(PRODUCT, 1)].sort());
});

test("a request for a report folder that cannot be found is refused after its input is checked", () => {
  const root = scratch.make("adopt-no-repo");
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: root };
  expect(run(["adopt", "--repo", root], "{}", env)).toMatchObject({ code: 3, body: { status: "refused", code: "input" } });
  expect(run(["adopt", "--repo", root], asking([ask]), env)).toMatchObject({ code: 3, body: { status: "refused", code: "folder" } });
  expect(run(["adopt"], asking([ask]))).toMatchObject({ code: 2, body: { status: "error" } });
});
