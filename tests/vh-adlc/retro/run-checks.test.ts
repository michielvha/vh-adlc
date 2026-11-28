import { afterEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hashTree } from "./runs/run";
import { scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

test("the before-and-after comparison sees an added empty folder, a mode change and a replaced link (R-10 F-14)", () => {
  const root = scratch.make("tree");
  writeFileSync(join(root, "a.txt"), "same");
  symlinkSync("a.txt", join(root, "link"));
  const before = hashTree(root);
  mkdirSync(join(root, "empty"));
  expect(hashTree(root)).not.toEqual(before);
  const withFolder = hashTree(root);
  chmodSync(join(root, "a.txt"), 0o755);
  expect(hashTree(root)).not.toEqual(withFolder);
  const withMode = hashTree(root);
  unlinkSync(join(root, "link"));
  symlinkSync("elsewhere", join(root, "link"));
  expect(hashTree(root)).not.toEqual(withMode);
});
