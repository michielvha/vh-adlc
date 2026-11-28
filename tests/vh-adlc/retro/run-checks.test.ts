import { afterEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hashTree, unsafeSaves } from "./runs/run";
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

test("a save without the handoff fails the recorded run (R-12 F-02)", () => {
  const d = "RETRO_REPORT_3F9A61C2D84B07E5A1C6F02B9D7E4835";
  const delimiter = "bun /p/scripts/retro/cli.ts delimiter";
  const good = `bun /p/scripts/retro/cli.ts save --dir '/s' <<'${d}'\n# Report\n${d}`;
  expect(unsafeSaves([delimiter, good])).toEqual([]);
  const fixed = "bun /p/scripts/retro/cli.ts save --dir '/s' <<'EOF'\n# Report\nEOF";
  const unquoted = `bun /p/scripts/retro/cli.ts save --dir '/s' <<${d}\n# Report\n${d}`;
  expect(unsafeSaves([delimiter, fixed])).toEqual([fixed]);
  expect(unsafeSaves([delimiter, unquoted])).toEqual([unquoted]);
  expect(unsafeSaves([good])).toEqual([good]);
  expect(unsafeSaves([good, delimiter])).toEqual([good]);
});
