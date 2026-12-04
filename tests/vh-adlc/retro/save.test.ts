import { afterEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { aclProblem, save as saveRecord } from "../../../plugins/vh-adlc/scripts/retro/save";
import { cli, machine, record, run, scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

// save stores one structured record per run: machine fields from fixed alphabets, never prose
// (owner decision 2026-11-28, "101 b"). The full report is shown in chat only.
function save(dir: string, text: string, umask?: string) {
  return run(["save", "--dir", dir], text, process.env, umask);
}

const REPORT_NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{6}\.json$/;

test("save writes the validated record as canonical JSON, and history reads it back", () => {
  const dir = join(scratch.make("save"), "reports");
  const candidates = [
    machine(),
    machine({ key: "review-standards:repository:reuse-existing-helpers", category: "review-standards", severity: "high", status: "recurring", recurs: ["2026-11-01T10-00-00Z-aaaaaa.json", "2026-10-01T10-00-00Z-bbbbbb.md"] }),
  ];
  const result = save(dir, record(candidates));
  expect(result.code).toBe(0);
  expect(result.body.status).toBe("saved");
  const name = String(result.body.name);
  expect(name).toMatch(REPORT_NAME);
  const stored = JSON.parse(readFileSync(join(dir, name), "utf8")) as { format: number; candidates: unknown[] };
  expect(stored).toEqual({ format: 2, candidates });
  expect(result.body.record).toEqual(stored);
  const history = run(["history", "--dir", dir]);
  expect(history.body.candidates).toEqual(candidates.map((item) => ({ ...item, report: name })));
});

// Every rejected record is refused, nothing is written, and the reason never repeats the value it refused.
const echoed = ["ghp", "Abc", "Def", "Ghi", "Jkl", "Mno", "Pqr", "Stu", "Vwx"].join("");
const refusals: Record<string, string> = {
  notJson: "# A prose report is no longer accepted\n",
  notObject: "[1, 2]\n",
  extraTop: record([machine()], 2, { note: echoed }),
  missingCandidates: JSON.stringify({ format: 2 }),
  newerFormat: record([machine()], 3),
  olderFormat: record([machine()], 1),
  extraField: record([machine({ summary: echoed })]),
  missingField: record([(({ status: _status, ...rest }) => rest)(machine())]),
  unlistedCategory: record([machine({ category: echoed })]),
  unlistedHomeClass: record([machine({ home_class: echoed })]),
  unlistedSeverity: record([machine({ severity: echoed })]),
  unlistedStatus: record([machine({ status: echoed })]),
  keyMismatch: record([machine({ key: "tool-economy:repository:settings-file-pointer" })]),
  keyNotSlug: record([machine({ key: `navigation:repository:${echoed}` })]),
  keyTooLong: record([machine({ key: `navigation:repository:${"a".repeat(120)}` })]),
  // A slug from the fixed alphabet can still spell a secret shape; it is refused, not saved.
  secretShapedKey: record([machine({ key: `navigation:repository:sk-${"a1b2c3d4e5".repeat(3)}` })]),
  recursNotList: record([machine({ recurs: "2026-11-01T10-00-00Z-aaaaaa.json" })]),
  recursBadName: record([machine({ recurs: [`../${echoed}.json`] })]),
  duplicateKey: record([machine(), machine({ severity: "high" })]),
  // JSON.parse keeps the last of repeated members, so a refused value could hide behind a valid one (R-32 F-01).
  repeatedField: record([machine()]).replace('"severity":"medium"', `"severity":"${echoed}","severity":"medium"`),
  repeatedTop: record([machine()]).replace('"format":2', '"format":3,"format":2'),
  tooManyCandidates: record(Array.from({ length: 201 }, (_, i) => machine({ key: `navigation:repository:item-${i}` }))),
};

test("the repeated-field inputs really repeat a field", () => {
  expect((refusals.repeatedField.match(/"severity"/g) ?? []).length).toBe(2);
  expect((refusals.repeatedTop.match(/"format"/g) ?? []).length).toBe(2);
});

for (const [label, text] of Object.entries(refusals)) {
  test(`save refuses a record that is ${label}, writes nothing and does not echo the value`, () => {
    const root = scratch.make("refuse"), dir = join(root, "reports");
    mkdirSync(dir, { mode: 0o700 });
    const result = save(dir, text);
    expect(result.code).not.toBe(0);
    expect(result.body.status).toBe("refused");
    expect(String(result.body.reason)).not.toBe("");
    expect(result.stdout).not.toContain(echoed);
    expect(readdirSync(dir)).toEqual([]);
  });
}

test("under umask 022 the folders save creates are owner-only and so is the record, with no temporary file left", () => {
  const root = scratch.make("modes");
  const dir = join(root, "state", "vh-adlc", "retro", "project-0123456789ab");
  const result = save(dir, record(), "022");
  expect(result.body.status).toBe("saved");
  for (const folder of [join(root, "state"), join(root, "state", "vh-adlc"), join(root, "state", "vh-adlc", "retro"), dir]) {
    expect({ folder, mode: (statSync(folder).mode & 0o777).toString(8) }).toEqual({ folder, mode: "700" });
  }
  expect((statSync(join(dir, String(result.body.name))).mode & 0o777).toString(8)).toBe("600");
  expect(readdirSync(dir)).toEqual([String(result.body.name)]);
});

test("concurrent saves never share a name", async () => {
  const dir = join(scratch.make("concurrent"), "reports");
  const children = Array.from({ length: 6 }, () => Bun.spawn([process.execPath, cli, "save", "--dir", dir], { stdin: new TextEncoder().encode(record()), stdout: "pipe" }));
  const names = await Promise.all(children.map(async (child) => (JSON.parse(await new Response(child.stdout).text()) as { name: string }).name));
  expect(new Set(names).size).toBe(6);
  expect(readdirSync(dir).sort()).toEqual([...names].sort());
});

test("when the folder cannot be written, save reports unsaved with a reason and writes nothing", () => {
  const root = scratch.make("readonly"), parent = join(root, "locked");
  mkdirSync(parent, { mode: 0o500 });
  try {
    const result = save(join(parent, "reports"), record());
    expect(result.code).not.toBe(0);
    expect(result.body.status).toBe("unsaved");
    expect(String(result.body.reason)).not.toBe("");
    expect(existsSync(join(parent, "reports"))).toBe(false);
  } finally {
    chmodSync(parent, 0o700);
  }
});

test("a write the system cuts short is unsaved, publishes no record and leaves history unchanged (R-19 F-01)", () => {
  const dir = join(scratch.make("short-write"), "reports");
  const text = record(Array.from({ length: 40 }, (_, i) => machine({ key: `navigation:repository:a-long-enough-slug-${i}` })));
  expect(text.length).toBeGreaterThan(2048);
  const child = Bun.spawnSync(["/bin/sh", "-c", `ulimit -f 1 && exec "$0" "$@"`, process.execPath, cli, "save", "--dir", dir], { stdin: new TextEncoder().encode(text), stdout: "pipe", stderr: "pipe" });
  const body = JSON.parse(child.stdout.toString()) as { status: string; reason?: string };
  expect(body.status).toBe("unsaved");
  expect(child.exitCode).not.toBe(0);
  expect(existsSync(dir) ? readdirSync(dir).filter((name) => !name.startsWith(".")) : []).toEqual([]);
  expect(run(["history", "--dir", dir]).body).toMatchObject({ first_run: true, skipped: [], candidates: [] });
});

test("a destination that fails after save starts is reported unsaved, not as an error (R-21 F-18)", () => {
  const root = scratch.make("no-repo");
  const child = Bun.spawnSync([process.execPath, cli, "save", "--repo", root], { cwd: root, stdin: new TextEncoder().encode(record()), stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_CEILING_DIRECTORIES: root } });
  const body = JSON.parse(child.stdout.toString()) as { status: string; reason?: string };
  expect(child.exitCode).not.toBe(0);
  expect(body.status).toBe("unsaved");
  expect(String(body.reason)).not.toBe("");
});

test.skipIf(process.platform !== "darwin")("an inherited macOS ACL never reaches the record or the folders save creates (R-20 F-02)", () => {
  const root = scratch.make("acl"), parent = join(root, "shared");
  mkdirSync(parent, { mode: 0o700 });
  const grant = Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read,list,search,readattr,readextattr,readsecurity,file_inherit,directory_inherit", parent], { stderr: "pipe" });
  expect(grant.exitCode).toBe(0);
  const dir = join(parent, "vh-adlc", "retro", "repo-0123456789ab");
  const result = save(dir, record());
  expect(result.body.status).toBe("saved");
  const acl = (path: string) => Bun.spawnSync(["/bin/ls", "-lde", path], { stdout: "pipe" }).stdout.toString().split("\n").slice(1).filter((line) => /^\s*\d+:/.test(line));
  for (const path of [join(parent, "vh-adlc"), join(parent, "vh-adlc", "retro"), dir, join(dir, String(result.body.name))]) {
    expect({ path, acl: acl(path) }).toEqual({ path, acl: [] });
  }
});

test("save refuses an existing report folder that others can read, with the command that fixes it, as history does (R-23 F-08)", () => {
  const dir = join(scratch.make("open-folder"), "reports");
  mkdirSync(dir, { mode: 0o755 });
  chmodSync(dir, 0o755);
  const result = save(dir, record());
  expect(result.code).not.toBe(0);
  expect(result.body.status).toBe("unsaved");
  expect(String(result.body.reason)).toContain("chmod 700");
  expect(readdirSync(dir)).toEqual([]);
  expect((statSync(dir).mode & 0o777).toString(8)).toBe("755");
});

test.skipIf(process.platform !== "darwin")("save refuses an existing report folder with an access-control entry, as history does, and leaves it in place (R-24 F-11)", () => {
  const dir = join(scratch.make("acl-existing"), "reports");
  mkdirSync(dir, { mode: 0o700 });
  expect(Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read,list", dir]).exitCode).toBe(0);
  const result = save(dir, record());
  expect(result.body.status).toBe("unsaved");
  expect(String(result.body.reason)).toContain("chmod -N");
  expect(Bun.spawnSync(["/bin/ls", "-led", dir], { stdout: "pipe" }).stdout.toString()).toContain("everyone allow");
  expect(readdirSync(dir)).toEqual([]);
});

test("a folder whose access-control entries cannot be listed is refused, not trusted (R-28 F-02)", () => {
  expect(aclProblem("/r", { exitCode: 1, stdout: "" })).toContain("could not be checked");
  expect(aclProblem("/r", { exitCode: 0, stdout: "drwx------+ 2 me staff 64 /r\n 0: group:everyone allow list\n" })).toContain("chmod -N");
  expect(aclProblem("/r", { exitCode: 0, stdout: "drwx------ 2 me staff 64 /r\n" })).toBeUndefined();
});

test("a record whose folder sync fails is unconfirmed under its own name, with one record on disk (R-28 F-13)", () => {
  const dir = join(scratch.make("unconfirmed"), "reports");
  const result = saveRecord(dir, record(), new Date(), () => { throw Error("sync failed"); });
  expect(result.status).toBe("unconfirmed");
  if (result.status !== "unconfirmed") throw Error("unreachable");
  expect(result.name).toMatch(REPORT_NAME);
  expect(result.reason).toContain("sync failed");
  expect(readdirSync(dir)).toEqual([result.name]);
  expect(run(["history", "--dir", dir]).body.candidates).toHaveLength(1);
});

test("a save syncs the folder after the record is linked (R-28 F-13)", () => {
  const dir = join(scratch.make("synced"), "reports");
  const seen: string[][] = [];
  const result = saveRecord(dir, record(), new Date(), (folder) => { if (folder === dir) seen.push(readdirSync(folder).filter((name) => !name.startsWith("."))); });
  expect(result.status).toBe("saved");
  expect(seen).toEqual([[(result as { name: string }).name]]);
});

test("a first save makes every folder it created durable, and a parent that cannot be synced leaves it unconfirmed (R-29 F-08)", () => {
  const root = scratch.make("parents"), dir = join(root, "a", "b");
  const synced: string[] = [];
  expect(saveRecord(dir, record(), new Date(), (folder) => { synced.push(folder); }).status).toBe("saved");
  expect([...synced].sort()).toEqual([root, join(root, "a"), dir].sort());
  // A later save creates no folder, so only the report folder needs it.
  synced.length = 0;
  expect(saveRecord(dir, record(), new Date(), (folder) => { synced.push(folder); }).status).toBe("saved");
  expect(synced).toEqual([dir]);
  const other = join(root, "c", "d");
  const result = saveRecord(other, record(), new Date(), (folder) => { if (folder === root) throw Error("parent sync failed"); });
  expect(result.status).toBe("unconfirmed");
  expect(readdirSync(other)).toHaveLength(1);
});

test("under a restrictive umask the folders are 0700, the record 0600, and history reads it back (R-29 F-07)", () => {
  const root = scratch.make("tight-umask"), dir = join(root, "reports");
  try {
    const result = save(dir, record(), "0400");
    expect(result.body.status).toBe("saved");
    expect((statSync(dir).mode & 0o777).toString(8)).toBe("700");
    expect((statSync(join(dir, String(result.body.name))).mode & 0o777).toString(8)).toBe("600");
    expect(run(["history", "--dir", dir]).body.candidates).toHaveLength(1);
  } finally {
    if (existsSync(dir)) chmodSync(dir, 0o700);
  }
});

test("a record with no candidates is saved and read back; a missing list is refused (R-29 F-14)", () => {
  const dir = join(scratch.make("empty-record"), "reports");
  const result = save(dir, record([]));
  expect(result.body.status).toBe("saved");
  const history = run(["history", "--dir", dir]).body;
  expect(history).toMatchObject({ first_run: false, skipped: [], candidates: [] });
});

test("recurs takes 50 report names and refuses 51 (R-29 F-14)", () => {
  const names = (count: number) => Array.from({ length: count }, (_, i) => `2026-11-01T10-00-00Z-${(0xa00000 + i).toString(16)}.json`);
  const dir = join(scratch.make("recurs-limit"), "reports");
  expect(save(dir, record([machine({ status: "recurring", recurs: names(50) })])).body.status).toBe("saved");
  expect(save(dir, record([machine({ status: "recurring", recurs: names(51) })])).body.status).toBe("refused");
});

test("under a umask that blocks nested creation, each level is made owner-only before the next (R-31 F-15)", () => {
  const root = scratch.make("nested-umask"), dir = join(root, "a", "b", "reports");
  try {
    const result = save(dir, record(), "0300");
    expect(result.body.status).toBe("saved");
    for (const folder of [join(root, "a"), join(root, "a", "b"), dir]) expect((statSync(folder).mode & 0o777).toString(8)).toBe("700");
  } finally {
    for (const folder of [join(root, "a"), join(root, "a", "b"), dir]) if (existsSync(folder)) chmodSync(folder, 0o700);
  }
});

test("a temporary name that already exists is left in place, not removed by the cleanup (R-31 F-16)", () => {
  const dir = join(scratch.make("tmp-collision"), "reports");
  mkdirSync(dir, { mode: 0o700 });
  const taken = join(dir, ".000000000000.tmp");
  writeFileSync(taken, "not ours", { mode: 0o600 });
  const result = saveRecord(dir, record(), new Date(), undefined, () => "000000000000");
  expect(result.status).toBe("unsaved");
  expect(readFileSync(taken, "utf8")).toBe("not ours");
});

test("concurrent first saves into one fresh nested folder all save (R-32 F-02)", async () => {
  const root = scratch.make("first-race");
  for (let batch = 0; batch < 6; batch++) {
    const dir = join(root, `b${batch}`, "state", "reports");
    const children = Array.from({ length: 12 }, () => Bun.spawn([process.execPath, cli, "save", "--dir", dir], { stdin: new TextEncoder().encode(record()), stdout: "pipe" }));
    const statuses = await Promise.all(children.map(async (child) => (JSON.parse(await new Response(child.stdout).text()) as { status: string }).status));
    expect(statuses.filter((status) => status !== "saved")).toEqual([]);
  }
}, 60_000);

test("a repeated member is found at any depth, and same names in sibling objects or inside strings are not repeats (R-32 F-01)", async () => {
  const { repeatedMember } = await import("../../../plugins/vh-adlc/scripts/retro/record");
  expect(repeatedMember('{"a":1,"b":{"a":2}}')).toBeUndefined();
  expect(repeatedMember('{"a":[{"x":1},{"x":2}]}')).toBeUndefined();
  expect(repeatedMember('{"a":"x,\\"a\\":","b":1}')).toBeUndefined();
  expect(repeatedMember('{"a":1,"a":2}')).toBe("a");
  expect(repeatedMember('{"c":[{"k":1,"k":1}]}')).toBe("k");
});

test("a one-character relative folder saves and leaves the working folder as it was (R-33 F-01)", () => {
  const cwd = scratch.make("relative-cwd");
  chmodSync(cwd, 0o755);
  const child = Bun.spawnSync([process.execPath, cli, "save", "--dir", "q"], { cwd, stdin: new TextEncoder().encode(record()), stdout: "pipe", stderr: "pipe", timeout: 15_000 });
  expect(child.exitCode).toBe(0);
  expect((JSON.parse(child.stdout.toString()) as { status: string }).status).toBe("saved");
  expect((statSync(cwd).mode & 0o777).toString(8)).toBe("755");
  expect(readdirSync(join(cwd, "q"))).toHaveLength(1);
}, 30_000);
