import { afterEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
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
  tooManyCandidates: record(Array.from({ length: 201 }, (_, i) => machine({ key: `navigation:repository:item-${i}` }))),
};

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
  const result = saveRecord(dir, record(), new Date(), (folder) => { seen.push(readdirSync(folder).filter((name) => !name.startsWith("."))); });
  expect(result.status).toBe("saved");
  expect(seen).toEqual([[(result as { name: string }).name]]);
});
