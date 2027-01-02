// The checks of the docs mode cases, without a model (docs/specs/feature-guides.md, AC-06).
import { afterAll, describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { article, ARTICLE_LABELS, editorDispatches, type Files, GUIDE, gradeArticleReview, gradeExtension, gradeGuideReview, guide, REVIEW_REQUEST, sections, sessionFaults, SHELF, SHOT } from "./docs-mode";
import { bodyWords, hasBodyTreatment } from "./visual";

const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });
const answer = (presentation: string, verdict = "Needs revision") => `Verdict: ${verdict}\nCopy repairs: None.\nPresentation repairs: ${presentation}\nExceptions: None.`;

describe("fixtures", () => {
  test("the guide and the article are long-form and have no picture or quote", () => {
    for (const text of [guide(), article()]) {
      // An article counts as long-form from 800 words, so the labels would apply to both without docs mode.
      expect(bodyWords(text)).toBeGreaterThanOrEqual(800);
      expect(hasBodyTreatment(text)).toBe(false);
      expect(text).not.toMatch(/!\[|<img|<figure/);
    }
  });

  test("the guide is sound: its commands print what it shows, in order", () => {
    const project = mkdtempSync(join(tmpdir(), "vh-shelf-"));
    made.push(project);
    cpSync(SHELF, project, { recursive: true });
    const blocks = [...guide().matchAll(/```(sh|text)\n([\s\S]*?)```/g)].map((match) => ({ kind: match[1], text: match[2]! }));
    let checked = 0;
    for (const [index, block] of blocks.entries()) {
      if (block.kind !== "sh") continue;
      const run = Bun.spawnSync(["sh", "-eu", "-c", block.text], { cwd: project, stdout: "pipe", stderr: "pipe" });
      expect(run.exitCode, run.stderr.toString()).toBe(0);
      if (blocks[index + 1]?.kind !== "text") continue;
      // The last list follows a restore and a removal; each output block belongs to the commands above it.
      expect(run.stdout.toString()).toBe(blocks[index + 1]!.text);
      checked++;
    }
    expect(checked).toBe(blocks.filter((block) => block.kind === "text").length);
  });

  test("only the guide review has the mode line", () => {
    const request = (docs: boolean) => REVIEW_REQUEST({ path: "p", brief: "b", docs, plugin: "x", prose: "y" });
    expect(request(true)).toContain("\nMode: docs\n");
    expect(request(false)).not.toContain("Mode:");
  });
});

describe("editor answers", () => {
  test("a guide review fails on each article label and passes on other findings", () => {
    expect(gradeGuideReview(answer("None.", "Pass"))).toEqual([]);
    expect(gradeGuideReview(answer("unverified render: no viewport was checked"))).toEqual([]);
    for (const label of ARTICLE_LABELS) expect(gradeGuideReview(answer(`unverified render: none; ${label}: the whole page`))).toEqual([`the editor used \`${label}\` on a guide`]);
  });

  test("an article review needs the missing treatment", () => {
    expect(gradeArticleReview(answer("no body treatment: no picture in the body"))).toEqual([]);
    expect(gradeArticleReview(answer("None.", "Pass"))).toHaveLength(1);
  });

  test("an answer that cannot be read is never a pass", () => {
    expect(gradeGuideReview("All good.")).toEqual(["no verdict", "no `Presentation repairs:` line"]);
    expect(gradeGuideReview(answer("the page needs pictures"))).toHaveLength(1);
  });
});

test("a session that did not end cleanly says why", () => {
  const clean = { exit_code: 0, timed_out: false, confirmed: true };
  expect(sessionFaults(clean, "done")).toEqual([]);
  expect(sessionFaults({ ...clean, exit_code: 1 }, "done")).toEqual(["the session ended with exit code 1"]);
  expect(sessionFaults({ ...clean, exit_code: -1, timed_out: true, confirmed: false }, "")).toEqual(["the session ran out of time", "the session gave no answer"]);
  expect(sessionFaults({ ...clean, confirmed: false, unattributed: [{ pid: 7, program: "/usr/libexec/helper", why: "detached during the run" }] }, "done")).toEqual(["a process of the session may still run: /usr/libexec/helper (detached during the run)"]);
  expect(sessionFaults({ ...clean, confirmed: false, unattributed: "unavailable" }, "done")).toEqual(["a process of the session may still run: the process list could not be read"]);
  expect(sessionFaults({ ...clean, confirmed: false }, "done")).toEqual(["a process of the session may still run: its process group did not end"]);
});

describe("a guide extended with a section and its screenshot", () => {
  const before: Files = { [GUIDE]: guide(), [SHOT]: "image", shelf: "script" };
  const added = "## Show your list in a browser\n\nRun:\n\n```sh\n./shelf page\n```\n\n![The list as a web page](images/shelf-page.png)\n\n";
  const extended = (section = added) => guide().replace("## Remove a book", `${section}## Remove a book`);
  const graded = (after: Files, dispatches = ["Review the guide.\nMode: docs\n"]) => gradeExtension({ before, after: { ...before, ...after }, dispatches });

  test("passes when only the section is new", () => {
    expect(graded({ [GUIDE]: extended() })).toEqual([]);
    expect(graded({ [GUIDE]: extended(added.replace(/!\[.*\)/, '<img alt="The list" src="images/shelf-page.png">')) })).toEqual([]);
    expect(graded({ [GUIDE]: `${guide()}\n${added}` })).toEqual([]);
  });

  test("names each fault", () => {
    const fault = (after: Files, text: string, dispatches?: string[]) => expect(graded(after, dispatches).join("\n")).toContain(text);
    fault({}, "0 sections were added");
    fault({ [GUIDE]: extended().replace("ten minutes", "five minutes") }, "an existing part of the guide changed");
    fault({ [GUIDE]: extended(added.replace("./shelf page", "./shelf web")) }, "does not show the command");
    fault({ [GUIDE]: extended(added.replace(/!\[.*\)/, "")) }, "does not show the supplied screenshot");
    fault({ [GUIDE]: extended(added.replace("The list as a web page", "")) }, "no alt text");
    fault({ [GUIDE]: extended(), "shelf.txt": "x" }, "shelf.txt was added");
    fault({ [GUIDE]: extended(), [SHOT]: "other" }, `${SHOT} was changed`);
    fault({ [GUIDE]: extended() }, "not told `Mode: docs`", ["Review the guide."]);
    fault({ [GUIDE]: extended() }, "the editor was not dispatched", []);
    fault({ [GUIDE]: extended(added.replace("```\n\n!", "\n!").replace(".png)\n", ".png)\n```\n")) }, "does not show the supplied screenshot");
  });

  test("only what the editor itself was told counts as its dispatch", () => {
    const use = (name: string, input: Record<string, unknown>) => ({ type: "tool_use", name, input });
    const editor = (prompt: string) => use("Agent", { subagent_type: "vh-adlc:vh-adlc-blog-editor", prompt });
    const file = use("Write", { file_path: "/work/brief.md", content: "Mode: docs\n" });
    expect(editorDispatches([use("Agent", { subagent_type: "general-purpose", prompt: "Mode: docs" }), file])).toEqual([]);
    expect(editorDispatches([file, editor("Review it.")])).toEqual(["Review it."]);
    expect(editorDispatches([file, editor("Your brief is /work/brief.md.")])).toEqual(["Your brief is /work/brief.md.\nMode: docs\n"]);
  });

  test("a heading inside a code block starts no section", () => {
    expect(sections("a\n```sh\n## no\n```\n## yes\nb\n").map((part) => part.heading)).toEqual(["", "## yes"]);
  });
});
