import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readHistory, readReports } from "../../../plugins/vh-adlc/scripts/retro/history";
import { candidate, machine, record, report, run, scratchRoots } from "./report";

// Reports are owner-only, as save writes them; history skips any others (R-22 F-05).
let inheritedUmask: number;
beforeEach(() => { inheritedUmask = process.umask(0o077); });
afterEach(() => { process.umask(inheritedUmask); });
const scratch = scratchRoots();
afterEach(() => scratch.clean());

// One folder with every way a report is read or skipped.
function mixedFolder(): string {
  const dir = scratch.make("reader");
  writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.json"), record());
  writeFileSync(join(dir, "2026-11-02T10-00-00Z-bbbbbb.json"), record([]));
  writeFileSync(join(dir, "2026-11-03T10-00-00Z-cccccc.md"), report("Legacy", [candidate(), candidate({ status: "recurring" })]));
  writeFileSync(join(dir, "2026-11-04T10-00-00Z-dddddd.json"), "not json");
  writeFileSync(join(dir, "2026-11-05T10-00-00Z-eeeeee.json"), record([machine()], 3));
  writeFileSync(join(dir, "2026-11-06T10-00-00Z-ffffff.json"), record());
  chmodSync(join(dir, "2026-11-06T10-00-00Z-ffffff.json"), 0o644);
  symlinkSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.json"), join(dir, "2026-11-07T10-00-00Z-010101.json"));
  mkdirSync(join(dir, "2026-11-08T10-00-00Z-020202.json"));
  writeFileSync(join(dir, "2026-11-09T10-00-00Z-030303.json"), record([machine(), machine()]));
  writeFileSync(join(dir, "notes.txt"), "ignored");
  return dir;
}

// Printed by `history` at 3de0c0c5, before its loop moved into the exported reader.
const BEFORE = "{\"status\":\"ok\",\"first_run\":false,\"excluded\":[],\"skipped\":[{\"name\":\"2026-11-04T10-00-00Z-dddddd.json\",\"reason\":\"the record is not JSON\"},{\"name\":\"2026-11-05T10-00-00Z-eeeeee.json\",\"reason\":\"the record's format is newer than 2\"},{\"name\":\"2026-11-06T10-00-00Z-ffffff.json\",\"reason\":\"not owner-only: 2026-11-06T10-00-00Z-ffffff.json can be read by others; run chmod 600 on it\"},{\"name\":\"2026-11-07T10-00-00Z-010101.json\",\"reason\":\"not a regular file\"},{\"name\":\"2026-11-09T10-00-00Z-030303.json\",\"reason\":\"candidate 2 repeats the key of an earlier candidate\"}],\"candidates\":[{\"key\":\"navigation:repository:settings-file-pointer\",\"category\":\"navigation\",\"home_class\":\"repository\",\"severity\":\"medium\",\"status\":\"new\",\"recurs\":[],\"report\":\"2026-11-01T10-00-00Z-aaaaaa.json\"},{\"key\":\"navigation:repository:settings-file-pointer\",\"category\":\"navigation\",\"home_class\":\"repository\",\"severity\":\"medium\",\"status\":\"new\",\"recurs\":[],\"report\":\"2026-11-03T10-00-00Z-cccccc.md\"},{\"key\":\"navigation:repository:settings-file-pointer\",\"category\":\"navigation\",\"home_class\":\"repository\",\"severity\":\"medium\",\"status\":\"recurring\",\"recurs\":[],\"report\":\"2026-11-03T10-00-00Z-cccccc.md\"}]}";

test("history prints the same bytes as before its loop moved", () => {
  expect(run(["history", "--dir", mixedFolder()]).stdout).toBe(`${BEFORE}\n`);
});

test("the reader returns the names it validated, empty reports included, and none it skipped or excluded", () => {
  const dir = mixedFolder();
  const read = readReports(dir);
  expect(read.valid).toEqual(["2026-11-01T10-00-00Z-aaaaaa.json", "2026-11-02T10-00-00Z-bbbbbb.json", "2026-11-03T10-00-00Z-cccccc.md"]);
  expect(read.history).toEqual(readHistory(dir));
  expect(read.history.skipped.map((item) => item.name).filter((name) => read.valid.includes(name))).toEqual([]);
  expect(readReports(dir, ["2026-11-01T10-00-00Z-aaaaaa.json"]).valid).toEqual(["2026-11-02T10-00-00Z-bbbbbb.json", "2026-11-03T10-00-00Z-cccccc.md"]);
});

test("an absent folder has no valid report", () => {
  expect(readReports(join(scratch.make("reader-absent"), "absent")).valid).toEqual([]);
});
