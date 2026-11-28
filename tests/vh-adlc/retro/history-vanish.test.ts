import { afterEach, expect, spyOn, test } from "bun:test";
import * as fs from "node:fs";
import { join } from "node:path";
import { readHistory } from "../../../plugins/vh-adlc/scripts/retro/history";
import { report, scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

test("a report that vanishes during the scan is listed as skipped and the others still count (R-9 F-07)", () => {
  const dir = scratch.make("vanish");
  fs.writeFileSync(join(dir, "2026-11-01T10-00-00Z-aaaaaa.md"), report("Kept."));
  fs.writeFileSync(join(dir, "2026-11-02T10-00-00Z-bbbbbb.md"), report("Vanishes."));
  const original = fs.lstatSync;
  const spy = spyOn(fs, "lstatSync").mockImplementation(((path: fs.PathLike, options?: fs.StatSyncOptions) => {
    if (String(path).endsWith("bbbbbb.md")) throw Object.assign(new Error("synthetic ENOENT"), { code: "ENOENT" });
    return original(path, options);
  }) as typeof fs.lstatSync);
  try {
    const result = readHistory(dir);
    expect(result.candidates.map((item) => item.report)).toEqual(["2026-11-01T10-00-00Z-aaaaaa.md"]);
    expect(result.skipped).toEqual([{ name: "2026-11-02T10-00-00Z-bbbbbb.md", reason: expect.stringContaining("synthetic ENOENT") }]);
  } finally {
    spy.mockRestore();
  }
});
