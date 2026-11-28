import { afterEach, expect, spyOn, test } from "bun:test";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sharedFixture } from "./shared-fixture";

const owned: string[] = [];
afterEach(() => { for (const root of owned.splice(0)) rmSync(root, { recursive: true, force: true }); });

function setup(used = (f: { root: string }) => [f.root]) {
  const roots: string[] = [];
  const shared = sharedFixture(roots, async live => {
    const root = mkdtempSync(join(tmpdir(), "vh-shared-fixture-")); live.push(root);
    mkdirSync(join(root, "kept")); writeFileSync(join(root, "kept/file"), "original", { mode: 0o600 });
    writeFileSync(join(root, "removed"), "original"); symlinkSync("kept/file", join(root, "link"));
    owned.push(root, root + ".pristine", root + ".failed-1", root + ".failed-2");
    return { root, options: { list: ["original"] }, proposals: new Map([[1, { head: "original" }]]) };
  }, used);
  return shared;
}

test("each use starts from the original files, links, modes and directory identity", async () => {
  const shared = setup(), { root } = await shared.get();
  const inode = statSync(join(root, "kept")).ino;
  writeFileSync(join(root, "kept/file"), "changed"); chmodSync(join(root, "kept"), 0o700); chmodSync(join(root, "kept/file"), 0o644);
  rmSync(join(root, "removed")); mkdirSync(join(root, "removed"));
  rmSync(join(root, "link")); writeFileSync(join(root, "link"), "no longer a link");
  writeFileSync(join(root, "added"), "added"); mkdirSync(join(root, "kept/added"));
  const pristineMode = statSync(join(root + ".pristine", "kept")).mode;
  expect((await shared.get()).root).toBe(root);
  expect(readFileSync(join(root, "kept/file"), "utf8")).toBe("original");
  expect(statSync(join(root, "kept/file")).mode & 0o777).toBe(0o600);
  expect(statSync(join(root, "kept")).mode).toBe(pristineMode); expect(statSync(join(root, "kept")).ino).toBe(inode);
  expect(lstatSync(join(root, "removed")).isFile()).toBe(true); expect(readlinkSync(join(root, "link"))).toBe("kept/file");
  expect(existsSync(join(root, "added"))).toBe(false); expect(existsSync(join(root, "kept/added"))).toBe(false);
});

test("a test cannot change the shared objects", async () => {
  const f = await setup().get();
  expect(() => f.options.list.push("changed")).toThrow();
  expect(() => { f.proposals.get(1)!.head = "changed"; }).toThrow();
});

test("a used path outside the owned directories is refused", async () => {
  await expect(setup(() => [tmpdir()]).get()).rejects.toThrow("outside its owned roots");
});

test("a failed or unfinished test keeps its files before the next restore, and a passing one keeps none", async () => {
  const shared = setup(), printed = spyOn(console, "error").mockImplementation(() => {});
  try {
    let root = "";
    const change = async (value: string) => { root = (await shared.get()).root; writeFileSync(join(root, "kept/file"), value); };
    await shared.test(async () => change("passed"))();
    await change("unfinished, as after a timeout");
    expect(printed).not.toHaveBeenCalled();
    const failing = shared.test(async (value: string) => { await change(value); throw Error("planted failure"); });
    await expect(failing("failed")).rejects.toThrow("planted failure");
    await shared.get();
    expect(readFileSync(join(root, "kept/file"), "utf8")).toBe("original");
    expect(readFileSync(join(root + ".failed-1", "kept/file"), "utf8")).toBe("unfinished, as after a timeout");
    expect(readFileSync(join(root + ".failed-2", "kept/file"), "utf8")).toBe("failed");
    expect(printed.mock.calls.map(call => call[1])).toEqual([JSON.stringify([root + ".failed-1"]), JSON.stringify([root + ".failed-2"])]);
  } finally { printed.mockRestore(); }
});
