import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { finish } from "../../../plugins/vh-adlc/scripts/items/finish";
import { saved } from "../../../plugins/vh-adlc/scripts/items/saved";
import { start } from "../../../plugins/vh-adlc/scripts/items/start";
import { render, status, verdict } from "../../../plugins/vh-adlc/scripts/items/status";
import { commit, fixture, git, merge } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

let f: ReturnType<typeof fixture>, count = 0;
afterEach(() => f.end());
const none = { open: [], closed: [], decisions: [], cleared: [], unread: [] };
function ignoring(...lines: string[]) { f = fixture(); writeFileSync(join(f.work, ".gitignore"), lines.join("\n") + "\n"); commit(f.work, "ignore"); git(f.work, "push", "-q", "origin", "main"); }
const put = (root: string, path: string, text: string) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
/** Starts and merges an item, lets `fill` add ignored files, finishes it and returns the paths that were saved. */
function run(name: string, fill: (tree: string) => void, extra = {}) {
  const tree = start(f.context, { name, purpose: "p", ...extra }).worktree!; commit(tree, `${name}-${++count}`); fill(tree); merge(f.work, name);
  const before = new Set(saved(f.context).map(s => s.folder + s.path)), result = finish(f.context, name);
  expect(result).toMatchObject({ complete: true, kept: [] }); expect(existsSync(tree)).toBe(false);
  return { result, files: saved(f.context).filter(s => !before.has(s.folder + s.path)) };
}

test("a file edited by hand is saved for its owner only, and status shows it until it is gone", () => {
  ignoring(".env", "local/");
  const { result, files } = run("one", tree => { put(tree, ".env", "KEY=mine"); put(tree, "local/deep/notes.txt", "mine too"); put(tree, "local/été \"x\".txt", "third"); });
  expect(files.map(s => s.path)).toEqual([".env", "local/deep/notes.txt", "local/été \"x\".txt"]);
  expect(readFileSync(join(files[0]!.folder, ".env"), "utf8")).toBe("KEY=mine"); expect(result.removed.join("\n")).toContain("saved .env");
  const mode = (path: string) => statSync(path).mode & 0o777;
  expect(mode(files[0]!.folder)).toBe(0o700); expect(mode(join(files[0]!.folder, "local/deep"))).toBe(0o700); expect(mode(join(files[0]!.folder, ".env"))).toBe(0o600); expect(mode(dirname(files[0]!.folder))).toBe(0o700);
  const now = status(f.context, none, "here");
  expect(verdict([now], none)).toBe("left"); expect(render([now], none)).toContain("Saved local files (1)"); expect(render([now], none)).toContain(".env"); expect(render([now], none)).not.toContain("KEY=mine");
});

test("what the repository lists as disposable goes, also inside a folder", () => {
  ignoring(".env", "local/"); f.context.settings.disposable = ["local/cache/", ".env"];
  expect(run("one", tree => { put(tree, ".env", "x"); put(tree, "local/cache/a", "x"); put(tree, "local/keep", "x"); }).files.map(s => s.path)).toEqual(["local/keep"]);
});

test("a link goes and leaves what it points to", () => {
  ignoring("link", "local/"); put(f.dir, "target/file", "precious");
  expect(run("one", tree => { symlinkSync(join(f.dir, "target"), join(tree, "link")); mkdirSync(join(tree, "local")); symlinkSync(join(f.dir, "target/file"), join(tree, "local/l")); }).files).toEqual([]);
  expect(readFileSync(join(f.dir, "target/file"), "utf8")).toBe("precious");
});

test("a copy of the main checkout's file goes; a changed one is saved", () => {
  ignoring(".env", ".env.two"); put(f.work, ".env", "same"); put(f.work, ".env.two", "same");
  expect(run("one", tree => { put(tree, ".env", "same"); put(tree, ".env.two", "diff"); }).files.map(s => s.path)).toEqual([".env.two"]);
});

test("the same content is saved once, and two versions under one name both stay", () => {
  ignoring(".env");
  expect(run("one", tree => put(tree, ".env", "first")).files).toHaveLength(1);
  expect(run("two", tree => put(tree, ".env", "first")).files).toEqual([]);
  const again = run("one", tree => put(tree, ".env", "second")).files;
  expect(again).toHaveLength(1);
  expect(saved(f.context).map(s => readFileSync(join(s.folder, s.path), "utf8")).sort()).toEqual(["first", "second"]);
});

test("what the item's own resource command wrote goes unless somebody changed it", () => {
  ignoring(".env", ".env.db");
  f.context.settings.resources.env = { create: 'echo made > "$VH_ADLC_WORKTREE/.env"; echo made > "$VH_ADLC_WORKTREE/.env.db"', remove: "true" };
  expect(run("one", tree => writeFileSync(join(tree, ".env"), "edited"), { resources: ["env"] }).files.map(s => s.path)).toEqual([".env"]);
});

test("dependency folders, caches and build results go, wherever they are", () => {
  ignoring("node_modules/", "dist/", "local/", "odd/", "*.tsbuildinfo", "build");
  const { files } = run("one", tree => {
    put(tree, "node_modules/a/index.js", "x"); put(tree, "dist/a.js", "x"); put(tree, "local/__pycache__/a.pyc", "x"); put(tree, "a.tsbuildinfo", "x"); put(tree, "odd/data", "x");
    put(tree, "odd/CACHEDIR.TAG", "Signature: 8a477f597d28d172789f06886806bc55\n"); put(tree, "build", "a file, not a folder");
  });
  expect(files.map(s => s.path)).toEqual(["build"]);
});

test("a finish cut off around the save loses nothing and saves nothing twice", () => {
  ignoring(".env");
  const tree = start(f.context, { name: "one", purpose: "p" }).worktree!; commit(tree, "one"); put(tree, ".env", "first"); merge(f.work, "one");
  f.refuse(argv => argv.includes("worktree") && argv.includes("remove"));
  expect(() => finish(f.context, "one")).toThrow("cut off"); expect(saved(f.context)).toHaveLength(1); expect(readFileSync(join(tree, ".env"), "utf8")).toBe("first");
  writeFileSync(join(tree, ".env"), "second"); f.refuse();
  expect(finish(f.context, "one").complete).toBe(true);
  expect(saved(f.context).map(s => readFileSync(join(s.folder, s.path), "utf8")).sort()).toEqual(["first", "second"]);
  expect(readdirSync(saved(f.context)[0]!.folder).some(name => name.includes("tmp"))).toBe(false);
});

test("a start that was cut off leaves the same record and nothing more to save, unless a file may be a person's", () => {
  ignoring(".env");
  const settings = { resources: { env: { create: `printf made > "$VH_ADLC_WORKTREE/.env"`, remove: "true" } } }, env = { purpose: "p", resources: ["env"] };
  const prepare = () => { f.context.settings = { ...f.context.settings, ...settings }; };
  prepare(); const whole = start(f.context, { name: "whole", ...env }); expect(Object.keys(whole.written!)).toEqual([".env"]);
  const steps = f.log.length;
  const reached = new Set<string>();
  let same = 0;
  for (const after of [false, true]) for (let cut = 1; cut <= steps; cut++) for (const edited of [false, true]) {
    if (edited && !reached.has(`${after} ${cut}`)) continue; // nothing to edit yet, so the same case again
    f.end(); ignoring(".env"); prepare();
    let n = 0, made = false; f.refuse(argv => { const hit = ++n === cut; if (argv[0] === "sh" && (!hit || after)) made = true; return hit; }, after);
    try { start(f.context, { name: "one", ...env }); } catch (error) { expect((error as Error).message).toBe("cut off"); }
    f.refuse();
    const tree = join(f.context.settings.worktrees, "one"), there = existsSync(tree), person = edited && there; if (there) reached.add(`${after} ${cut}`); if (person) put(tree, ".env", "KEY=mine");
    const again = start(f.context, { name: "one", ...env });
    // The create command here overwrites the file, so this only checks what the record claims about it.
    if (person || made) expect(again.written).toEqual({}); else { expect(again.written).toEqual(whole.written); same++; }
    if (person) put(tree, ".env", "KEY=mine");
    commit(tree, "one"); merge(f.work, "one"); expect(finish(f.context, "one").complete).toBe(true);
    expect(saved(f.context).map(s => s.path)).toEqual(person || made ? [".env"] : []);
  }
  expect(same).toBeGreaterThan(steps);
});
