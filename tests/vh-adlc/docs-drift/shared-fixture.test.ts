import { afterEach, expect, spyOn, test } from "bun:test";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sharedFixture } from "./shared-fixture";

const made: string[] = [];
afterEach(() => { for (const root of made.splice(0)) rmSync(root, { recursive: true, force: true }); });

function setup(used = (f: { root: string }) => [f.root]) {
  const roots: string[] = [];
  const shared = sharedFixture(roots, async owned => {
    const root = mkdtempSync(join(tmpdir(), "vh-shared-fixture-")); owned.push(root); made.push(root, root + ".pristine");
    mkdirSync(join(root, "kept")); writeFileSync(join(root, "kept/file"), "original", { mode: 0o600 });
    writeFileSync(join(root, "removed"), "original"); symlinkSync("kept/file", join(root, "link"));
    const proposal = { head: "original" };
    return { root, options: { list: ["original"], proposal }, proposals: new Map([[1, proposal]]), names: new Set(["original"]),
      blobs: [{ bytes: Buffer.from("original") }], raw: new Uint8Array([1, 2, 3]), run: () => root };
  }, used);
  return { shared, roots };
}
type Fixture = Awaited<ReturnType<ReturnType<typeof setup>["shared"]["get"]>>;
/** One wrapped body, as a test file would register it. */
const use = (shared: ReturnType<typeof setup>["shared"], body: (f: Fixture) => void | Promise<void>) =>
  shared.test(async () => body(await shared.get()))();

test("each use starts from the original files, links, modes and directory identity", async () => {
  const { shared } = setup();
  let root = "", inode = 0, mode = 0;
  await use(shared, f => {
    root = f.root; inode = statSync(join(root, "kept")).ino; mode = statSync(join(root, "kept")).mode;
    writeFileSync(join(root, "kept/file"), "changed"); chmodSync(join(root, "kept"), 0o700); chmodSync(join(root, "kept/file"), 0o644);
    rmSync(join(root, "removed")); mkdirSync(join(root, "removed"));
    rmSync(join(root, "link")); writeFileSync(join(root, "link"), "no longer a link");
    writeFileSync(join(root, "added"), "added"); mkdirSync(join(root, "kept/added"));
  });
  await use(shared, f => {
    expect(f.root).toBe(root);
    expect(readFileSync(join(root, "kept/file"), "utf8")).toBe("original");
    expect(statSync(join(root, "kept/file")).mode & 0o777).toBe(0o600);
    expect(statSync(join(root, "kept")).mode).toBe(mode); expect(statSync(join(root, "kept")).ino).toBe(inode);
    expect(lstatSync(join(root, "removed")).isFile()).toBe(true); expect(readlinkSync(join(root, "link"))).toBe("kept/file");
    expect(existsSync(join(root, "added"))).toBe(false); expect(existsSync(join(root, "kept/added"))).toBe(false);
  });
});

test("each use gets its own objects, maps, sets and bytes", async () => {
  const { shared } = setup();
  let run: unknown;
  await use(shared, f => {
    run = f.run;
    // References shared inside the fixture stay shared inside one test's copy.
    expect(f.proposals.get(1)).toBe(f.options.proposal);
    f.options.list.push("changed"); f.proposals.get(1)!.head = "changed"; f.proposals.set(2, { head: "added" });
    f.names.add("changed"); f.blobs[0].bytes.write("CHANGED"); f.raw[0] = 9; f.blobs.length = 0;
  });
  await use(shared, f => {
    expect(f.options).toEqual({ list: ["original"], proposal: { head: "original" } });
    expect([...f.proposals]).toEqual([[1, { head: "original" }]]); expect([...f.names]).toEqual(["original"]);
    expect(f.blobs.map(blob => blob.bytes.toString())).toEqual(["original"]); expect([...f.raw]).toEqual([1, 2, 3]);
    expect(f.run as unknown).toBe(run);
  });
});

test("a used path outside the owned directories is refused", async () => {
  await expect(use(setup(() => [tmpdir()]).shared, () => {})).rejects.toThrow("outside its owned roots");
});

test("get is refused outside a wrapped body and when called twice in one", async () => {
  const { shared } = setup();
  await expect(shared.get()).rejects.toThrow("call get() once inside a test() body");
  await expect(shared.test(async () => { await shared.get(); await shared.get(); })()).rejects.toThrow("call get() once inside a test() body");
});

test("a failed test keeps its files and the next test gets a new fixture", async () => {
  const { shared, roots } = setup(), printed = spyOn(console, "error").mockImplementation(() => {});
  try {
    let passed = "", failed = "";
    await use(shared, f => { passed = f.root; });
    expect(printed).not.toHaveBeenCalled(); expect(roots).toEqual([passed, passed + ".pristine"]);
    await expect(use(shared, f => { failed = f.root; writeFileSync(join(failed, "kept/file"), "failed"); throw Error("planted failure"); }))
      .rejects.toThrow("planted failure");
    expect(failed).toBe(passed); expect(roots).toEqual([]);
    expect(printed.mock.calls).toEqual([["Kept failed or unfinished shared fixture", JSON.stringify([failed])]]);
    await use(shared, f => { expect(f.root).not.toBe(failed); expect(readFileSync(join(f.root, "kept/file"), "utf8")).toBe("original"); });
    expect(readFileSync(join(failed, "kept/file"), "utf8")).toBe("failed"); expect(existsSync(failed + ".pristine")).toBe(false);
  } finally { printed.mockRestore(); }
});

test("a body that outlives its test cannot reach the next test's fixture", async () => {
  const { shared, roots } = setup(), printed = spyOn(console, "error").mockImplementation(() => {});
  try {
    const resume = Promise.withResolvers<void>();
    let late = "", lateGet: Promise<unknown> | undefined;
    // Not awaited: the runner moves on when a body times out, and the body stays alive.
    const abandoned = use(shared, async f => { late = f.root; await resume.promise; writeFileSync(join(late, "kept/file"), "late"); });
    while (!late) await Bun.sleep(1);
    const waiting = shared.test(async () => { await resume.promise; lateGet = shared.get(); await lateGet.catch(() => {}); })();
    await use(shared, async f => {
      expect(f.root).not.toBe(late);
      resume.resolve(); await abandoned; await waiting;
      await expect(lateGet).rejects.toThrow("no longer running");
      expect(readFileSync(join(late, "kept/file"), "utf8")).toBe("late");
      expect(readFileSync(join(f.root, "kept/file"), "utf8")).toBe("original");
      // The abandoned body finishing must not release the fixture this test is using.
      expect(roots).not.toContain(f.root);
    });
    // Only the abandoned fixture was retired: the late get did not take the running test's.
    expect(printed.mock.calls).toEqual([["Kept failed or unfinished shared fixture", JSON.stringify([late])]]);
    expect(roots).not.toContain(late);
  } finally { printed.mockRestore(); }
});

test("a real Bun timeout leaves the next test its own fixture and keeps the timed-out files", () => {
  const directory = mkdtempSync(join(tmpdir(), "vh-shared-timeout-")); made.push(directory);
  const helper = JSON.stringify(join(import.meta.dir, "shared-fixture.ts"));
  writeFileSync(join(directory, "timeout.test.ts"), `
import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sharedFixture } from ${helper};
const roots: string[] = [];
afterAll(() => { for (const root of roots) rmSync(root, { recursive: true, force: true }); });
const shared = sharedFixture(roots, async owned => {
  const root = mkdtempSync(join(${JSON.stringify(directory)}, "fixture-")); owned.push(root);
  writeFileSync(join(root, "file"), "original"); return { root };
}, f => [f.root]);
const resumed = Promise.withResolvers<void>();
const written = Promise.withResolvers<void>();
test("times out", shared.test(async () => {
  const f = await shared.get(); await resumed.promise; writeFileSync(join(f.root, "file"), "late"); written.resolve();
}), 50);
test("runs next", shared.test(async () => {
  const f = await shared.get(); resumed.resolve(); await written.promise;
  console.log("NEXT " + readFileSync(join(f.root, "file"), "utf8"));
  expect(readFileSync(join(f.root, "file"), "utf8")).toBe("original");
}), 5000);
test("times out last", shared.test(async () => { const f = await shared.get(); writeFileSync(join(f.root, "file"), "last"); await Bun.sleep(60000); }), 50);
`);
  const run = Bun.spawnSync([process.execPath, "test", "./timeout.test.ts"], { cwd: directory, stdout: "pipe", stderr: "pipe", timeout: 30000,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, NO_COLOR: "1" } });
  const output = run.stdout.toString() + run.stderr.toString();
  expect(output).toContain("NEXT original");
  expect(output).toMatch(/\n 1 pass\n 2 fail\n/);
  const kept = new Bun.Glob("fixture-*/file").scanSync(directory), contents = [...kept].map(file => readFileSync(join(directory, file), "utf8"));
  expect(contents.sort()).toEqual(expect.arrayContaining(["last", "late"]));
}, 40000);
