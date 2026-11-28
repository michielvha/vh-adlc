import { afterEach, expect, spyOn, test } from "bun:test";
import * as fs from "node:fs";
import { join } from "node:path";
import { save } from "../../../plugins/vh-adlc/scripts/retro/save";
import { record, scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

test("a cleanup error after the record is linked still reports it saved, with its name and record (R-8 F-13)", () => {
  const dir = join(scratch.make("cleanup"), "reports");
  const original = fs.unlinkSync;
  const spy = spyOn(fs, "unlinkSync").mockImplementation((path: fs.PathLike) => {
    if (String(path).endsWith(".tmp")) throw Object.assign(new Error("synthetic EACCES"), { code: "EACCES" });
    return original(path);
  });
  try {
    const result = save(dir, record());
    expect(result.status).toBe("saved");
    if (result.status !== "saved") return;
    expect(JSON.parse(fs.readFileSync(join(dir, result.name), "utf8"))).toEqual(result.record);
    expect(result.warning).toContain("synthetic EACCES");
  } finally {
    spy.mockRestore();
  }
});
