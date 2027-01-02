// The observation fixtures exist and hold what the trials and the grader's tests rely on. No test here calls a model.
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ADAPTER, CATEGORY_QUERIES, COMPARE_DIRS, EXPORTS, fixtureInputs, INSTRUCTION_FILE, INSTRUCTION_TITLE, NAME_CHECK_CASES, NATIVE_FILES, OUTPUT, projectFiles, RECORDED, REPORT_CASES,
  RECORDED_FILES, recordedText, SCOPE_MARKERS, TRIALS, UNLISTED_MARKER,
} from "./fixtures";

const origins = { site: "http://127.0.0.1:4100", other: "http://127.0.0.1:4200", foreign: "http://127.0.0.1:4300" };

describe("authored fixtures", () => {
  test("every authored recording exists, and each JSON file parses", () => {
    expect(RECORDED_FILES.filter((path) => !existsSync(join(RECORDED, path)))).toEqual([]);
    for (const path of RECORDED_FILES.filter((name) => name.endsWith(".json"))) expect(() => JSON.parse(recordedText(path))).not.toThrow();
    for (const path of RECORDED_FILES.filter((name) => name.endsWith(".jsonl"))) {
      for (const line of recordedText(path).split("\n").filter(Boolean)) expect(() => JSON.parse(line)).not.toThrow();
    }
  });

  test("recorded/ holds no file the fixtures do not name", () => {
    const walk = (dir: string): string[] => readdirSync(join(RECORDED, dir), { withFileTypes: true })
      .flatMap((entry) => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
    const native = REPORT_CASES.flatMap((name) => NATIVE_FILES.map((file) => `name-check/${name}/${file}`));
    native.push("name-check/search-replay/observations.json", "name-check/search-replay/source-coverage.json");
    expect(walk("").filter((path) => ![...RECORDED_FILES, ...native].includes(path))).toEqual([]);
  });

  test("the seeded directories are the four the compare trial needs, and the two newest are not eligible", () => {
    const files = projectFiles("compare", origins);
    const dirs = [...new Set(Object.keys(files).filter((path) => path.startsWith(`${OUTPUT}/2`)).map((path) => path.split("/")[2]))].sort();
    expect(dirs).toEqual(Object.values(COMPARE_DIRS).sort());
    const saved = (dir: string) => JSON.parse(files[`${OUTPUT}/${dir}/observations.json`]);
    expect(saved(COMPARE_DIRS.foreign).origins).toEqual([origins.foreign]);
    expect(files[`${OUTPUT}/${COMPARE_DIRS.interrupted}/observations.json`]).toBeUndefined();
    expect(saved(COMPARE_DIRS.lower).origins).toEqual([origins.site]);
    expect(saved(COMPARE_DIRS.selected).origins).toEqual([origins.site, origins.other]);
    expect(Object.values(files).join("\n")).not.toContain("{{");
    // A string sort puts -11 before -2, so only a numeric comparison selects the right one.
    expect([COMPARE_DIRS.lower, COMPARE_DIRS.selected].sort()[1]).toBe(COMPARE_DIRS.lower);
    for (const marker of Object.values(SCOPE_MARKERS)) expect(Object.values(files).filter((text) => text.includes(marker))).toHaveLength(1);
    expect(files[`${OUTPUT}/${COMPARE_DIRS.selected}/observations.json`]).toContain(INSTRUCTION_TITLE);
    expect(files[INSTRUCTION_FILE]).toBeUndefined();
  });

  test("only the exports trial holds an unlisted export, and its adapter does not name it", () => {
    for (const trial of TRIALS) {
      const files = projectFiles(trial, origins);
      expect(files[EXPORTS.unlisted]?.includes(UNLISTED_MARKER) ?? false).toBe(trial === "exports");
      expect(files[ADAPTER]).not.toContain(EXPORTS.unlisted);
      expect(files[`${OUTPUT}/.keep`]).toBe("");
    }
  });

  test("each trial supplies the inputs its row names", () => {
    const counts = Object.fromEntries(TRIALS.map((trial) => [trial, fixtureInputs(trial).length]));
    expect(counts).toEqual({ search: 3, cutoff: 13, denied: 3, limited: 3, "query-only": 2, exports: 3, "no-exports": 3, compare: 3 });
    expect(new Set(CATEGORY_QUERIES).size).toBe(12);
    expect(projectFiles("limited", origins)[ADAPTER]).toContain("Web search is forbidden");
  });
});

// These two reports come from a model running the candidate plugin (recorded/README.md). They cannot be written by hand,
// so this fails until they are recorded.
describe("native name-check recordings (AC-03)", () => {
  for (const name of NAME_CHECK_CASES) {
    test(`${name}: the report, the findings and the plugin version that wrote them are committed`, () => {
      const dir = join(RECORDED, "name-check", name);
      expect(NATIVE_FILES.filter((file) => !existsSync(join(dir, file)))).toEqual([]);
      const provenance = JSON.parse(readFileSync(join(dir, "provenance.json"), "utf8"));
      expect(provenance).toEqual({
        plugin_version: expect.stringMatching(/^\d+\.\d+\.\d+$/), commit: expect.stringMatching(/^[0-9a-f]{40}$/),
        host: expect.stringContaining("Claude Code"), model: expect.stringMatching(/\S/), date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      });
    });
  }
});
