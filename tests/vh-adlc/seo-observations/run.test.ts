// What the trial runner decides before and after a session: its tools, the plugin copy it accepts, the hashes of the
// seeded runs and which recordings may be committed. No test here calls a model.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COMPARE_DIRS, OUTPUT, projectFiles, RECORDING_DIR, recordingFiles, TRIALS } from "./fixtures";
import { differingFiles, parseArguments, recordingProblems, seedHashes, sessionArguments, writeFiles } from "./run";

const root = mkdtempSync(join(tmpdir(), "vh-seo-observations-test-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const folder = (name: string, files: Record<string, string>) => { const dir = join(root, name); mkdirSync(dir); writeFiles(dir, files); return dir; };
const after = (args: string[], flag: string) => args[args.indexOf(flag) + 1].split(",");

describe("session tools", () => {
  test("every trial but denied may search, and none may fetch, delegate, push or use the owner's settings", () => {
    for (const trial of TRIALS) {
      const args = sessionArguments(trial, "/plugin", "prompt"), allowed = after(args, "--allowedTools"), denied = after(args, "--disallowedTools");
      expect(allowed.includes("WebSearch")).toBe(trial !== "denied");
      expect(denied.includes("WebSearch")).toBe(trial === "denied");
      for (const tool of ["WebFetch", "Agent", "Task", "Bash(git push *)", "Bash(gh *)"]) expect(denied).toContain(tool);
      expect(args).toContain("--strict-mcp-config");
      expect(args).not.toContain("--mcp-config");
      expect(after(args, "--setting-sources")).toEqual(["project"]);
      expect(after(args, "--permission-mode")).toEqual(["dontAsk"]);
      expect(args.slice(-2)).toEqual(["--", "prompt"]);
    }
  });

  test("a recording session has no search, fetch or shell", () => {
    const args = sessionArguments("record", "/plugin", "prompt");
    for (const tool of ["WebSearch", "WebFetch", "Bash"]) {
      expect(after(args, "--allowedTools")).not.toContain(tool);
      expect(after(args, "--disallowedTools")).toContain(tool);
    }
  });
});

describe("arguments", () => {
  test("no name means every trial, and a plugin copy goes with the named ones", () => {
    expect(parseArguments([])).toEqual({ mode: "trials", trials: [...TRIALS] });
    expect(parseArguments(["search", "--plugin", "/installed"])).toEqual({ mode: "trials", trials: ["search"], plugin: "/installed" });
    expect(parseArguments(["--grade", "/kept"])).toEqual({ mode: "grade", directory: "/kept" });
    expect(parseArguments(["--record"])).toEqual({ mode: "record" });
    expect(parseArguments(["--record", "ready"])).toEqual({ mode: "record", only: "ready" });
  });

  test("an unknown trial, an option without its value and a mixed mode are refused", () => {
    for (const args of [["serch"], ["search", "--plugin"], ["--plugin", "--grade"], ["--grade"], ["--record", "search"], ["--grade", "/kept", "search"]]) expect(() => parseArguments(args)).toThrow();
  });
});

describe("plugin copy", () => {
  const committed = { "plugin.json": "{}", "references/seo.md": "rules" };

  test("the same files pass, and a changed, missing or added one is named", () => {
    const package_ = folder("package", committed);
    expect(differingFiles(package_, folder("copy", committed))).toEqual([]);
    expect(differingFiles(package_, folder("changed", { ...committed, "references/seo.md": "other rules" }))).toEqual(["references/seo.md"]);
    expect(differingFiles(package_, folder("missing", { "plugin.json": "{}" }))).toEqual(["references/seo.md"]);
    expect(differingFiles(package_, folder("added", { ...committed, "extra.md": "" }))).toEqual(["extra.md"]);
  });
});

describe("seeded runs", () => {
  const origins = { site: "http://127.0.0.1:4100", other: "http://127.0.0.1:4200", foreign: "http://127.0.0.1:4300" };

  test("the hashes cover the four seeded directories and show a change, an added file and nothing else", () => {
    const project = folder("project", projectFiles("compare", origins)), before = seedHashes(project);
    expect([...new Set(Object.keys(before).map((path) => path.split("/")[2]))].sort()).toEqual(Object.values(COMPARE_DIRS).sort());
    writeFiles(project, { [`${OUTPUT}/2026-12-29-127.0.0.1/report.md`]: "this run" });
    expect(seedHashes(project)).toEqual(before);
    const added = `${OUTPUT}/${COMPARE_DIRS.interrupted}/observations.json`, changed = `${OUTPUT}/${COMPARE_DIRS.selected}/observations.json`;
    writeFiles(project, { [added]: "{}" });
    expect(Object.keys(seedHashes(project))).toContain(added);
    writeFileSync(join(project, changed), "{}");
    expect(seedHashes(project)[changed]).not.toBe(before[changed]);
  });
});

describe("recordings", () => {
  const before = recordingFiles("collision"), report = `${RECORDING_DIR}/report.md`, findings = `${RECORDING_DIR}/findings.json`;
  const written = { ...before, [report]: "## Findings\n", [findings]: "[]" };
  const raw = JSON.stringify({ type: "assistant", message: { content: [{ type: "tool_use", id: "t1", name: "Write", input: { file_path: report } }] } });

  test("two new files beside unchanged observations can be committed", () => {
    expect(recordingProblems(before, written, raw)).toEqual([]);
  });

  test("changed observations, a missing file, a local path and a tool outside the step are refused", () => {
    expect(recordingProblems(before, { ...written, [`${RECORDING_DIR}/observations.json`]: "{}" }, raw)).toHaveLength(1);
    expect(recordingProblems(before, { ...before, [report]: "## Findings\n" }, raw)).toHaveLength(1);
    for (const path of ["/home/someone/project", "/tmp/vh-seo/project", "/Users/someone/project"]) {
      expect(recordingProblems(before, { ...written, [report]: `Saved in ${path}/report.md` }, raw)).toHaveLength(1);
    }
    expect(recordingProblems(before, written, raw.replace(`"name":"Write"`, `"name":"WebSearch"`))).toHaveLength(1);
  });
});
