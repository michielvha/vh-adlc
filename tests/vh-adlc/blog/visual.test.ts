// Regressions for the five R-64 findings of docs/specs/blog-visual-reading.md (issue #232).
// They call the checks run.ts uses; run.ts itself starts native trials when it is imported.
import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git } from "../lifecycle/fixtures";
import * as visual from "./visual";
import { changedPaths, imagesAreSupplied, setUpScratch, tree } from "./workspace";

const figure = (images: string, caption = "The plan screen") => `<figure>\n${images}\n<figcaption>${caption}</figcaption>\n</figure>`;
const image = figure('<img src="asset-1.png" alt="A screen">');
const words = (count: number) => Array(count).fill("word").join(" ");

describe("F-01: body words and treatment placement", () => {
  test("a Setext heading and its underline are not body prose", () => {
    expect(visual.bodyWords("Two words\n=========\n\nBody words.\n")).toBe(2);
    expect(visual.bodyWords("Two words\n---\n\nBody words.\n")).toBe(2);
    expect(visual.bodyWords("A heading\nover two lines  \r\n---\r\n\r\nBody words.\r\n")).toBe(2);
    expect(visual.bodyWords(`Two words\n===\n\n${words(798)}\n`)).toBe(798);
    expect(visual.bodyWords(`${words(800)}\n`)).toBe(800);
  });

  test("a thematic break and a bare list marker are not words", () => {
    for (const rule of ["---", "***", "* * *"]) expect(visual.bodyWords(`${words(799)}\n\n${rule}\n`)).toBe(799);
    expect(visual.bodyWords("-\n  one two\n")).toBe(2);
    expect(visual.bodyWords("- one\n\n    ---\n\n  two\n")).toBe(2);
  });

  test("a Setext heading inside a list item is not body prose", () => {
    expect(visual.bodyWords("1. Item.\n\n   Second list paragraph.\n   ---\n")).toBe(1);
    expect(visual.bodyWords("- One.\n- Item title\n  ===\n\n  Body.\n")).toBe(2);
    expect(visual.bodyWords(`${words(799)}\n\n- Item.\n  ***\n  Heading words\n  ---\n`)).toBe(800);
    expect(visual.bodyWords("- Two words\n  ***\n  ---\n")).toBe(2);
    expect(visual.bodyWords(`${words(797)}\n\n- Outer.\n  - Middle.\n    - Nested heading\n      ---\n`)).toBe(799);
    expect(visual.bodyWords("- One.\n  - Nested.\n  ---\n")).toBe(2);
  });

  test("an indented heading and one inside a list item are not body prose", () => {
    expect(visual.bodyWords(`  ## Heading only\n\n${words(797)}\n`)).toBe(797);
    expect(visual.bodyWords("- One.\n\n  ## In the item\n- # As the item\n")).toBe(1);
    expect(visual.skeleton("  ## Title\n\nBody.\n")).toBe(visual.skeleton("## Title\n\nBody.\n"));
  });

  test("list text still counts, and a rule under a list item is no heading", () => {
    expect(visual.bodyWords("- one two\n1. three")).toBe(3);
    expect(visual.bodyWords("It was in\n2024. A good year.")).toBe(7);
    expect(visual.blocks("- one two\n---\n").some((b) => b.kind === "heading")).toBe(false);
  });

  test("the skeleton and heading helpers read a Setext heading by its level", () => {
    const setext = (line: string) => `Title\n${line}\n\nBody words.\n`;
    expect(visual.skeleton(setext("==="))).toBe(visual.skeleton("# Title\n\nBody words.\n"));
    expect(visual.skeleton(setext("---"))).toBe(visual.skeleton("## Title\n\nBody words.\n"));
    expect(visual.withoutTreatments(setext("==="))).toBe(setext("==="));
  });

  test("a treatment needs a paragraph before and after it", () => {
    const between = (before: string, after: string) => `${before}\n\n${image}\n\n${after}\n`;
    const placed = (before: string, after: string) => [
      visual.hasBodyTreatment(between(before, after)),
      visual.addedTreatmentsBetweenParagraphs(`${before}\n\n${after}\n`, between(before, after)),
    ];
    expect(placed("Before text.", "After text.")).toEqual([true, true]);
    expect(placed("Before text\n2024. was the year.", "After text.")).toEqual([true, true]);
    expect(placed("- Before item.\n\nBefore text.", "After text.")).toEqual([true, true]);
    expect(placed("1. Before item.\n\n  Before text, indented less than the item's.", "After text.")).toEqual([true, true]);
    expect(placed("1. Before item.\n   - Nested item.\n\n   Its second paragraph.", "After text.")).toEqual([false, false]);
    expect(placed("1.\tBefore item.\n\n    Its second paragraph.", "After text.")).toEqual([false, false]);
    expect(placed("- Before item.\n\n  ---\n\n  Its second paragraph.", "After text.")).toEqual([false, false]);
    expect(placed("- Before item.\n\n  ---\nBefore text.", "After text.")).toEqual([true, true]);
    expect(placed("  ## Heading only", "After text.")).toEqual([false, false]);
    expect(placed("- Before item.", "1. After item.")).toEqual([false, false]);
    expect(placed("- Before item\non a second line.", "After text.")).toEqual([false, false]);
    expect(placed("- Before item.\n\n  Its second paragraph.", "After text.")).toEqual([false, false]);
    expect(placed("-\n  Before item.", "-\n  After item.")).toEqual([false, false]);
    expect(placed("Before text.", "Title\n---")).toEqual([false, false]);
    expect(visual.hasBodyTreatment(`Before text.\n\n${image}\n`)).toBe(false);
  });
});

describe("F-02: quote attribution", () => {
  test("the citation is the author's name and nothing else", () => {
    const attributed = (cite: string) => {
      const [quote] = visual.pullQuotes(`<blockquote class="pull-quote">\n<p>Keep it simple.</p>\n<cite>${cite}</cite>\n</blockquote>`);
      return visual.attributedTo(quote, "Fixture writer");
    };
    expect(attributed("Fixture writer")).toBe(true);
    expect(attributed("  Fixture\n writer ")).toBe(true);
    expect(attributed("Coauthor of Fixture writer")).toBe(false);
    expect(attributed("Fixture writers")).toBe(false);
    expect(attributed("Other person")).toBe(false);
  });
});

describe("F-03: alt text of figures with several images", () => {
  const added = (markup: string) => visual.addedImagesDescribed("Text.\n", `Text.\n\n${markup}\n\nMore text.\n`);

  test("every image needs alt text, and the figure needs a caption", () => {
    const first = '<img src="asset-1.png" alt="First">';
    expect(added(figure(first))).toBe(true);
    expect(added(figure(`${first}\n<img src="asset-2.png" alt="Second">`))).toBe(true);
    expect(added(figure(`${first}\n<img src="asset-2.png">`))).toBe(false);
    expect(added(figure(`${first}\n<img src="asset-2.png" alt=" ">`))).toBe(false);
    expect(added(figure(`${first}\n<img src="asset-2.png" data-alt="Second">`))).toBe(false);
    expect(added(figure(`${first}\n<img src="asset-2.png" title='alt="Second"'>`))).toBe(false);
    expect(added(figure(`${first}\n<img src="asset-2.png" title='"' alt="Plans > 2">`))).toBe(true);
    expect(added(figure(`${first}\n<!-- <img src="asset-2.png"> -->`))).toBe(true);
    expect(added(`<figure>\n${first}\n<figcaption title="Example: <img>">The plan screen</figcaption>\n</figure>`)).toBe(true);
    expect(added(`<figure>\n${first}\n<figcaption title="a > b"></figcaption>\n</figure>`)).toBe(false);
    expect(added(`<figure>\n${first}\n<!-- <figcaption>Screen</figcaption> -->\n</figure>`)).toBe(false);
    expect(added(`<figure>\n<img src="asset-1.png" alt="First" title="<figcaption>Screen</figcaption>">\n</figure>`)).toBe(false);
    expect(added(figure(first, "<!-- later -->"))).toBe(false);
    expect(added(figure(first, "The <em>plan</em> screen"))).toBe(true);
    expect(added(figure(first, ""))).toBe(false);
    expect(added(figure(`<picture>\n<source srcset="asset-1.webp 2x">\n${first}\n</picture>`))).toBe(true);
  });

  test("a comment, nested, unclosed or closed in an unusual way, is no caption", () => {
    const first = '<img src="asset-1.png" alt="First">';
    for (const comment of ["<!-- later", "<!-- <!-- later -->", "<!-- a --><!-- later", "<!-- later --!>", "<!-->", "<!--->"]) {
      expect(`${comment}: ${added(figure(first, comment))}`).toBe(`${comment}: false`);
    }
    for (const caption of ["<!-- note -->The screen", "The <!-- a --!>screen", "<!-->The screen", "<!-- <!-- a -->The screen"]) {
      expect(`${caption}: ${added(figure(first, caption))}`).toBe(`${caption}: true`);
    }
  });

  test("the judged excerpt shows each image's alt text", () => {
    const article = figure('<img src="asset-1.png" alt="First">\n<img src="asset-2.png" alt="Second">');
    const excerpt = visual.judgedExcerpts({ id: "x", handoff: "", article, editors: [] });
    expect(excerpt).toContain("First");
    expect(excerpt).toContain("Second");
  });
});

describe("F-04: rendered evidence stays outside the project", () => {
  let root = "";
  afterEach(() => { if (root) rmSync(root, { recursive: true, force: true }); root = ""; });

  const setUp = (rendered: boolean) => {
    root = realpathSync(mkdtempSync(join(tmpdir(), "bvr-workspace-")));
    const project = join(root, "project"), outside = join(root, "tmp");
    mkdirSync(project);
    git(project, "init", "-q");
    writeFileSync(join(project, "asset-1.png"), "supplied");
    git(project, "add", ".");
    const scratch = setUpScratch(project, rendered, outside);
    const before = tree(project);
    writeFileSync(join(project, "article.md"), "Text.\n");
    return { project, outside, scratch, supplied: () => imagesAreSupplied(project, rendered, [], before), changed: () => changedPaths(project, rendered) };
  };

  test("a rendered run's scratch is outside the project and leaves its checks alone", () => {
    const run = setUp(true);
    expect(run.scratch).toBe(run.outside);
    writeFileSync(join(run.scratch, "rendered.png"), "screenshot");
    expect(run.supplied()).toBe(true);
    expect(run.changed()).toEqual(["article.md"]);
  });

  test("a rendered run fails on a screenshot in the project, also under .scratch/ or ignored by Git", () => {
    const run = setUp(true);
    mkdirSync(join(run.project, ".scratch"), { recursive: true });
    writeFileSync(join(run.project, ".git/info/exclude"), ".scratch/\nignored.png\n");
    for (const path of ["rendered.png", ".scratch/rendered.png", "ignored.png"]) {
      writeFileSync(join(run.project, path), "screenshot");
      expect(`${path}: ${run.supplied()}`).toBe(`${path}: false`);
      expect(run.changed()).toContain(path);
      rmSync(join(run.project, path));
      expect(run.supplied()).toBe(true);
    }
  });

  test("a caller's Git variables, as a hook sets them, do not redirect the checks", () => {
    const caller = realpathSync(mkdtempSync(join(tmpdir(), "bvr-caller-")));
    const variables = {
      GIT_DIR: join(caller, ".git"), GIT_WORK_TREE: caller, GIT_INDEX_FILE: join(caller, ".git/index"),
      GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "core.hooksPath", GIT_CONFIG_VALUE_0: join(caller, "hooks"),
      GIT_CONFIG_PARAMETERS: "'user.name'='Caller'",
    };
    const saved = Object.keys(variables).map((name) => [name, process.env[name]] as const);
    try {
      git(caller, "init", "-q");
      writeFileSync(join(caller, "owned.txt"), "owned");
      git(caller, "add", ".");
      const index = readFileSync(variables.GIT_INDEX_FILE);
      Object.assign(process.env, variables);
      const run = setUp(true);
      expect(run.changed()).toEqual(["article.md"]);
      expect(git(run.project, "config", "--list")).not.toMatch(/hookspath|Caller/i);
      expect(readFileSync(variables.GIT_INDEX_FILE).equals(index)).toBe(true);
    } finally {
      for (const [name, value] of saved) if (value === undefined) delete process.env[name]; else process.env[name] = value;
      rmSync(caller, { recursive: true, force: true });
    }
  });

  test("the other scenarios keep .scratch/ inside the project and out of the checks", () => {
    const run = setUp(false);
    expect(run.scratch).toBe(join(run.project, ".scratch"));
    writeFileSync(join(run.scratch, "note.png"), "scratch");
    expect(run.supplied()).toBe(true);
    expect(run.changed()).toEqual(["article.md"]);
  });
});

describe("F-05: the Rendered checks fallback", () => {
  test("its reason holds no semicolon", () => {
    const kind = (value: string) => visual.parseRenderedChecks(value).kind;
    expect(kind("unverified, no renderer was available")).toBe("unverified");
    expect(kind("unverified, no renderer; no phone evidence")).toBe("invalid");
    expect(kind("unverified, no renderer; phone light: pass")).toBe("invalid");
    expect(kind("desktop light: pass; phone light: unverified, no phone")).toBe("entries");
  });
});
