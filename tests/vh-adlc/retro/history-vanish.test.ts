import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import * as fs from "node:fs";
import { join } from "node:path";
import { readHistory } from "../../../plugins/vh-adlc/scripts/retro/history";
import { record, scratchRoots } from "./report";

// Reports are owner-only, as save writes them; history skips any others (R-22 F-05).
// Set per test and restored: a umask left behind changes file modes in every later test of this worker.
let inheritedUmask: number;
beforeEach(() => { inheritedUmask = process.umask(0o077); });
afterEach(() => { process.umask(inheritedUmask); });
const scratch = scratchRoots();
afterEach(() => scratch.clean());

test("a report that vanishes during the scan is listed as skipped and the others still count (R-9 F-07)", () => {
  const dir = scratch.make("vanish");
  fs.writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.json"), record());
  fs.writeFileSync(join(dir, "2026-11-02T10-00-00Z-bbbbbb.json"), record());
  const original = fs.lstatSync;
  const spy = spyOn(fs, "lstatSync").mockImplementation(((path: fs.PathLike, options?: fs.StatSyncOptions) => {
    if (String(path).endsWith("bbbbbb.json")) throw Object.assign(new Error("synthetic ENOENT"), { code: "ENOENT" });
    return original(path, options);
  }) as typeof fs.lstatSync);
  try {
    const result = readHistory(dir);
    expect(result.candidates.map((item) => item.report)).toEqual(["2026-11-01T10-00-00Z-aaaaaa.json"]);
    expect(result.skipped).toEqual([{ name: "2026-11-02T10-00-00Z-bbbbbb.json", reason: expect.stringContaining("synthetic ENOENT") }]);
  } finally {
    spy.mockRestore();
  }
});
