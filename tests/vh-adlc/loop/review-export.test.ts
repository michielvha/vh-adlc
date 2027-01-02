// A spec review reads exactly the commit: every path of its tree, nothing else, each file with the blob's own bytes.
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exportCommit, removeExport } from "../../../plugins/vh-adlc/scripts/loop/review-route";
import { loadLoopSettingsAt } from "../../../plugins/vh-adlc/scripts/loop/settings";
import { treeDifference } from "../../../plugins/vh-adlc/scripts/loop/tree-export";

const made: string[] = [], exported: string[] = [];
afterAll(() => { for (const dir of exported) removeExport(dir); for (const dir of made) rmSync(dir, { recursive: true, force: true }); });
function scratch() { const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-review-export-test-"))); made.push(dir); return dir; }
function git(root: string, args: string[], input?: string | Buffer) {
  const env: Record<string, string | undefined> = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  for (const name of ["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_PREFIX"]) delete env[name];
  const run = Bun.spawnSync(["git", ...args], { cwd: root, env, stdin: input === undefined ? "ignore" : Buffer.from(input), stdout: "pipe", stderr: "pipe" });
  if (run.exitCode !== 0) throw Error(`git ${args.join(" ")}: ${run.stderr.toString()}`);
  return run.stdout.toString().trim();
}
function repository() { const root = scratch(); git(root, ["init", "-q", "-b", "main"]); return root; }
/** Commits a tree built from raw entries, so no attribute, file system or working-tree check has a say. */
function commitOf(root: string, entries: { mode?: string; path: string; text?: string; oid?: string }[]) {
  type Tree = Map<string, { mode: string; oid: string } | Tree>;
  const top: Tree = new Map();
  for (const { mode = "100644", path, text = "", oid } of entries) {
    const parts = path.split("/"), name = parts.pop()!;
    let at = top;
    for (const part of parts) { if (!(at.get(part) instanceof Map)) at.set(part, new Map()); at = at.get(part) as Tree; }
    at.set(name, { mode, oid: oid ?? git(root, ["hash-object", "-w", "--no-filters", "--stdin"], text) });
  }
  const write = (tree: Tree): string => git(root, ["mktree", "--missing", "-z"], [...tree].map(([name, item]) => item instanceof Map ? `040000 tree ${write(item)}\t${name}\0`
    : `${item.mode} ${item.mode === "160000" ? "commit" : "blob"} ${item.oid}\t${name}\0`).join(""));
  return git(root, ["commit-tree", "-m", "message", write(top)]);
}
function exportOf(root: string, commit: string) { const dir = exportCommit(root, commit); exported.push(dir); return dir; }
const TEXT = "$Format:%s$ $Id$ text\n";

describe("the export a spec review reads", () => {
  test.each([
    ["export-ignore", (_: string) => {}], ["export-subst", () => {}], ["text eol=crlf", () => {}], ["ident", () => {}], ["text working-tree-encoding=UTF-16", () => {}],
    ["filter=up", (root: string) => { git(root, ["config", "filter.up.smudge", "tr a-z A-Z"]); }],
  ] as const)("holds a file's own bytes when the commit's attributes say %s", (attribute, prepare) => {
    const root = repository(), commit = commitOf(root, [{ path: ".gitattributes", text: `src/* ${attribute}\n` }, { path: "src/a.txt", text: TEXT }]);
    prepare(root);
    expect(readFileSync(join(exportOf(root, commit), "src/a.txt"), "utf8")).toBe(TEXT);
  });

  test.each(["the repository's info/attributes", "the user's attributes file"])("holds a file's own bytes whatever %s says", source => {
    const root = repository(), commit = commitOf(root, [{ path: "a.txt", text: TEXT }]);
    const file = source.startsWith("the user") ? join(scratch(), "attributes") : join(root, ".git/info/attributes");
    mkdirSync(join(file, ".."), { recursive: true }); writeFileSync(file, "a.txt text eol=crlf ident\n");
    if (source.startsWith("the user")) git(root, ["config", "core.attributesFile", file]);
    expect(readFileSync(join(exportOf(root, commit), "a.txt"), "utf8")).toBe(TEXT);
  });

  test("ignores a replacement object for a file", () => {
    const root = repository(), commit = commitOf(root, [{ path: "a.txt", text: "real\n" }]);
    git(root, ["replace", git(root, ["rev-parse", `${commit}:a.txt`]), git(root, ["hash-object", "-w", "--stdin"], "other\n")]);
    expect(readFileSync(join(exportOf(root, commit), "a.txt"), "utf8")).toBe("real\n");
  });

  test("holds exactly the tree's paths, with modes, links and unusual names, and a submodule as an empty directory", () => {
    const root = repository(), commit = commitOf(root, [{ path: "run.sh", mode: "100755", text: "#!/bin/sh\n" }, { path: "d/plain file\nname", text: "" }, { path: "link", mode: "120000", text: "run.sh" },
      { path: "sub", mode: "160000", oid: "1".repeat(40) }]);
    const dir = exportOf(root, commit);
    expect(readdirSync(dir).sort()).toEqual(["d", "link", "run.sh", "sub"]);
    expect([lstatSync(join(dir, "run.sh")).mode & 0o777, lstatSync(join(dir, "d/plain file\nname")).mode & 0o777]).toEqual([0o555, 0o444]);
    expect(readlinkSync(join(dir, "link"))).toBe("run.sh");
    expect(readdirSync(join(dir, "sub"))).toEqual([]);
  });

  test("is refused when a link takes a file for a directory", () => {
    for (const target of ["f.txt/", "f.txt///", "f.txt/x"]) {
      const root = repository(), commit = commitOf(root, [{ path: "f.txt", text: "f" }, { path: "s", mode: "120000", text: target }]);
      expect(() => exportCommit(root, commit)).toThrow("symlink that escapes it: s");
    }
  });

  test("is refused, naming the path, when the commit can't be written as it is", () => {
    const outside = scratch(), root = repository();
    const refused = (entries: Parameters<typeof commitOf>[1]) => { const commit = commitOf(root, entries); let dir: string | undefined; try { dir = exportCommit(root, commit); } catch (error) { return (error as Error).message; } exported.push(dir); return "exported"; };
    expect(refused([{ path: ".GIT/config", text: "x" }])).toContain(".GIT/config");
    expect(refused([{ path: "gone.txt", oid: "2".repeat(40) }])).toContain("gone.txt");
    // Where the file system folds case these two are one file; elsewhere both are exported.
    if (existsSync(join(outside, "..", outside.split("/").at(-1)!.toUpperCase()))) {
      expect(refused([{ path: "Same.txt", text: "1" }, { path: "same.txt", text: "2" }])).toMatch(/same\.txt/i);
      expect(refused([{ path: "Out", mode: "120000", text: outside }, { path: "out/x.txt", text: "x" }])).toMatch(/out/i);
      expect(readdirSync(outside)).toEqual([]);
    }
  });

  // Bytes that are no valid UTF-8 read back as U+FFFD, so as text the link and the file beside it have one name.
  test.each(["a link beside a file that looks the same", "a link in a directory with such a name"])("refuses a link out of the export under a name that is not valid UTF-8: %s, and leaves nothing behind", name => {
    const root = repository(), odd = Buffer.from([0x61, 0xff]), alike = Buffer.from("a\ufffd"), temporary = scratch(), before = process.env.TMPDIR;
    const entry = (mode: string, type: string, oid: string, path: Buffer) => Buffer.concat([Buffer.from(`${mode} ${type} ${oid}\t`), path, Buffer.from([0])]);
    const link = git(root, ["hash-object", "-w", "--stdin"], "/etc"), file = git(root, ["hash-object", "-w", "--stdin"], "text\n");
    const inner = git(root, ["mktree", "-z"], entry("120000", "blob", link, Buffer.from("out")));
    const tree = git(root, ["mktree", "-z"], name.startsWith("a link beside") ? Buffer.concat([entry("120000", "blob", link, odd), entry("100644", "blob", file, alike)]) : entry("040000", "tree", inner, odd));
    process.env.TMPDIR = temporary;
    try { expect(() => exportCommit(root, git(root, ["commit-tree", "-m", "m", tree]))).toThrow("symlink that escapes"); }
    finally { if (before === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = before; }
    expect(readdirSync(temporary)).toEqual([]);
  });
  test("holds a file whose name is not valid UTF-8 where the file system allows it", () => {
    if (process.platform !== "linux") return;
    const root = repository(), file = git(root, ["hash-object", "-w", "--stdin"], "text\n");
    const tree = git(root, ["mktree", "-z"], Buffer.concat([Buffer.from(`100644 blob ${file}\t`), Buffer.from([0x61, 0xff, 0])]));
    expect(readdirSync(exportOf(root, git(root, ["commit-tree", "-m", "m", tree])), { encoding: "buffer" })).toEqual([Buffer.from([0x61, 0xff])]);
  });

  test("the comparison with the tree names a changed, missing, extra, retyped or re-moded path", () => {
    const root = repository(), commit = commitOf(root, [{ path: "a.txt", text: "a" }, { path: "d/b.txt", text: "b" }]);
    const changed = (change: (dir: string) => void) => { const dir = exportOf(root, commit); Bun.spawnSync(["chmod", "-R", "u+w", dir]); change(dir); return treeDifference(root, commit, dir); };
    expect(changed(() => {})).toBeUndefined();
    expect(changed(dir => writeFileSync(join(dir, "a.txt"), "x"))).toBe("a.txt");
    expect(changed(dir => rmSync(join(dir, "d/b.txt")))).toBe("d/b.txt");
    expect(changed(dir => writeFileSync(join(dir, "d/extra"), ""))).toBe("d/extra");
    expect(changed(dir => mkdirSync(join(dir, "empty")))).toBe("empty");
    expect(changed(dir => { rmSync(join(dir, "a.txt")); mkdirSync(join(dir, "a.txt")); })).toBe("a.txt");
    expect(changed(dir => { Bun.spawnSync(["chmod", "+x", join(dir, "a.txt")]); })).toBe("a.txt");
  });
});

describe("settings read at a commit", () => {
  const settings = (check: string) => `schema_version: 1\nlenses:\n  - name: a\n    check: "${check}"\n    severity: nit\n`;
  test.each([["export-subst", "$Format:%s$"], ["ident", "$Id$"]])("are the committed text when the attributes say %s", (attribute, check) => {
    const root = repository(), commit = commitOf(root, [{ path: ".gitattributes", text: `.vh-adlc/loop.yaml ${attribute}\n` }, { path: ".vh-adlc/loop.yaml", text: settings(check) }]);
    expect(loadLoopSettingsAt(root, commit, { overridePath: null }).lenses[0]!.check).toBe(check);
  });
  const at = (root: string, entries: Parameters<typeof commitOf>[1]) => loadLoopSettingsAt(root, commitOf(root, entries), { overridePath: null });
  const named = `schema_version: 1\nproject_procedure: agents/procedure.md\ninstruction_files: [AGENTS.md, rules/a.md]\nanalysis_dir: notes\n`;
  const files = [{ path: ".vh-adlc/loop.yaml", text: named }, { path: "AGENTS.md", mode: "120000", text: "docs/real.md" }, { path: "docs/real.md", text: "r" }, { path: "rules", mode: "120000", text: "docs/rules" },
    { path: "docs/rules/a.md", text: "a" }, { path: "agents/procedure.md", text: "p" }];
  test("follow links inside the commit to the files they name", () => {
    expect(at(repository(), files)).toMatchObject({ configured: true, instruction_files: ["AGENTS.md", "rules/a.md"], project_procedure: "agents/procedure.md", analysis_dir: "notes" });
    const climbing = [{ path: ".vh-adlc/loop.yaml", text: "schema_version: 1\ninstruction_files: [guide/a.md]\n" }, { path: "guide", mode: "120000", text: "deep/er/../../docs" }, { path: "deep/er/x", text: "" }, { path: "docs/a.md", text: "a" }];
    expect(at(repository(), climbing).instruction_files).toEqual(["guide/a.md"]);
    const linked = [{ path: ".vh-adlc/loop.yaml", mode: "120000", text: "../config/loop.yaml" }, { path: "config/loop.yaml", text: settings("c") }];
    expect(at(repository(), linked).lenses[0]!.check).toBe("c");
    // The mark counts on the settings path only; the target's text is read as committed.
    const marked = [...linked.slice(0, 1), { path: "config/loop.yaml", text: settings("$Id$") }, { path: ".gitattributes", text: "config/* export-ignore ident\n" }];
    expect(at(repository(), marked).lenses[0]!.check).toBe("$Id$");
  });
  test.each([["an instruction file is missing", "docs/real.md", undefined], ["an instruction file's link leaves the commit", "AGENTS.md", "../outside.md"], ["the analysis directory's link leaves the commit", "notes", "/etc"]] as const)("are refused when %s", (_, path, target) => {
    const entries = files.filter(file => file.path !== path);
    expect(() => at(repository(), target === undefined ? entries : [...entries, { path, mode: "120000", text: target }])).toThrow(/invalid loop settings: (instruction_files\[0\]|analysis_dir)/);
  });
  test("do not depend on files they do not name", () => {
    const unrelated = [{ path: "x/Same.txt", text: "1" }, { path: "x/same.txt", text: "2" }, { path: "gone.txt", oid: "2".repeat(40) }];
    expect(at(repository(), [...files, ...unrelated]).instruction_files).toEqual(["AGENTS.md", "rules/a.md"]);
  });
  // Where the file system folds case these are one file, and elsewhere two; a commit's settings must not depend on that.
  test.each([
    ["the settings file", [{ path: ".vh-adlc/LOOP.YAML", text: "schema_version: 1\n" }], ".vh-adlc/loop.yaml", ".vh-adlc/LOOP.YAML"],
    ["the settings directory", [{ path: ".VH-ADLC/loop.yaml", text: "schema_version: 1\n" }], ".vh-adlc/loop.yaml", ".VH-ADLC"],
    ["an instruction file", [...files.filter(file => file.path !== "AGENTS.md"), { path: "agents.md", text: "r" }], "AGENTS.md", "agents.md"],
    ["a directory on the way", [...files.filter(file => file.path !== "agents/procedure.md"), { path: "Agents/procedure.md", text: "p" }], "agents/procedure.md", "Agents"],
    ["a link's target", [...files.filter(file => file.path !== "docs/real.md"), { path: "docs/Real.md", text: "r" }], "AGENTS.md", "docs/Real.md"],
    ["the analysis directory, a link out of the commit", [...files, { path: "NOTES", mode: "120000", text: "/etc" }], "notes", "NOTES"],
  ])("are refused, naming both spellings, when the commit spells %s in another letter case", (_, entries, looked, spelled) => {
    let message = "loaded";
    try { at(repository(), entries); } catch (error) { message = (error as Error).message; }
    expect(message).toContain(`${looked} is not in the commit, which spells it ${spelled}`);
  });
  test("read the exact spelling when the commit holds others beside it", () => {
    expect(at(repository(), [...files, { path: "agents.MD", text: "x" }, { path: ".vh-adlc/Loop.yaml", text: "x" }]).instruction_files).toEqual(["AGENTS.md", "rules/a.md"]);
  });
  test("name the path of a file that is missing", () => {
    expect(() => at(repository(), files.filter(file => file.path !== "docs/real.md"))).toThrow("instruction_files[0]: AGENTS.md");
    expect(() => at(repository(), files.filter(file => file.path !== "agents/procedure.md"))).toThrow("project_procedure must reference a file: agents/procedure.md");
  });
  test("say so when the settings path is a directory", () => {
    expect(() => at(repository(), [{ path: ".vh-adlc/loop.yaml/x", text: "x" }])).toThrow("is not a file");
  });
  test("ignore a replacement object, for the text and for the export-ignore mark", () => {
    const root = repository(), commit = commitOf(root, [{ path: ".gitattributes", text: "x -text\n" }, { path: ".vh-adlc/loop.yaml", text: settings("real") }]);
    for (const [path, text] of [[".vh-adlc/loop.yaml", settings("other")], [".gitattributes", ".vh-adlc/loop.yaml export-ignore\n"]] as const)
      git(root, ["replace", git(root, ["rev-parse", `${commit}:${path}`]), git(root, ["hash-object", "-w", "--stdin"], text)]);
    expect(loadLoopSettingsAt(root, commit, { overridePath: null }).lenses[0]!.check).toBe("real");
  });
  test("are the committed text or refused, whatever the user's own attributes say", () => {
    for (const attribute of ["export-subst ident", "text eol=crlf", "export-ignore"]) {
      const root = repository(), commit = commitOf(root, [{ path: ".vh-adlc/loop.yaml", text: settings("$Id$") }]);
      mkdirSync(join(root, ".git/info"), { recursive: true }); writeFileSync(join(root, ".git/info/attributes"), `.vh-adlc/loop.yaml ${attribute}\n`);
      let check: string;
      try { check = loadLoopSettingsAt(root, commit, { overridePath: null }).lenses[0]!.check; } catch (error) { check = (error as Error).message; }
      expect(check).toContain(attribute === "export-ignore" ? "excluded from git archive (export-ignore)" : "$Id$");
    }
  });
  test("still refuse a settings file marked export-ignore", () => {
    const root = repository(), commit = commitOf(root, [{ path: ".gitattributes", text: ".vh-adlc/loop.yaml export-ignore\n" }, { path: ".vh-adlc/loop.yaml", text: settings("c") }]);
    expect(() => loadLoopSettingsAt(root, commit, { overridePath: null })).toThrow("excluded from git archive (export-ignore)");
  });
});
