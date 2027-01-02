import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "../..");
const pkg = join(root, "plugins/vh-adlc");
const read = (path: string) => readFileSync(join(pkg, path), "utf8").replace(/\s+/g, " ");

describe("shared article and promotion contract", () => {
  test("packages one content operation and its independent editor", () => {
    expect(existsSync(join(pkg, "skills/vh-adlc-blog/SKILL.md"))).toBe(true);
    expect(existsSync(join(pkg, "agents/vh-adlc-blog-editor.agent.md"))).toBe(true);
    const entry = read("skills/vh-adlc-blog/SKILL.md");
    expect(entry).toContain("name: vh-adlc-blog");
    expect(entry).toContain("references/blog.md");
    expect(entry).toContain("guides/humanize-prose.md");
    expect(entry).not.toMatch(/vh-adlc gate|vh-adlc find/);
    expect(read("references/blog.md")).not.toMatch(/\/home\/|Michiel|Stackweaver|app\/projects\//);
  });

  test("requires the packaged tell hunter for every writing mode and independent review", () => {
    const hunter = "references/llm-tell-hunter.md";
    expect(existsSync(join(pkg, hunter))).toBe(true);
    expect(read("skills/vh-adlc-blog/SKILL.md")).toContain(`Run \`${hunter}\` on all copy`);
    const workflow = read("references/blog.md");
    expect(workflow).toMatch(/every draft, revision, review and promotion.*before dispatch and again on the final copy/);
    expect(workflow).toContain(`Require the editor to read and run \`${hunter}\` independently`);
    expect(workflow).toContain("Report who ran `llm-tell-hunter`");
    const editor = read("agents/vh-adlc-blog-editor.agent.md");
    expect(editor).toContain(`Read \`${hunter}\` from the installed package and run it independently`);
    expect(editor).toContain("If the hunter is unavailable, return `Needs revision`");
  });

  test("keeps facts, voice adapters and exact copy separate from publication", () => {
    const workflow = read("references/blog.md");
    for (const term of ["write-like-me", "humanizer", "canonical", "exact wording", "unpublished", "original", "source-position inventory", "independent", "launch draft"]) {
      expect(workflow).toContain(term);
    }
    expect(workflow).toMatch(/each repository|both repositories/);
    expect(workflow).toMatch(/no.*publication|does not authorize.*publish/i);
    expect(workflow).toMatch(/unavailable.*retrieval|retrieval.*unavailable/);
    expect(workflow).toMatch(/unavailable.*independent|independent.*unavailable/);
    expect(workflow).toContain("unverified");
  });

  test("editor can accept unchanged prose and must return exceptions, not a replacement", () => {
    const editor = read("agents/vh-adlc-blog-editor.agent.md");
    expect(editor).toMatch(/disallowedTools: \[?Edit, Write\]?/);
    expect(editor).toMatch(/unchanged.*pass|pass.*unchanged/i);
    expect(editor).toContain("Copy repairs");
    expect(editor).toContain("Exceptions");
    expect(editor).toContain("exact wording");
    expect(editor).toMatch(/not.*replacement article/);
    expect(editor).toMatch(/read.only/i);
  });

  test("generic intake distinguishes content authoring from software implementation", () => {
    const intake = read("references/lifecycle.md");
    expect(intake).toContain("skills/vh-adlc-blog/SKILL.md");
    expect(intake).toContain("implementing a blog");
    expect(intake).toContain("promotion");
  });

  test("discovers standalone product drafts from the skill description and generic intake", () => {
    const entry = read("skills/vh-adlc-blog/SKILL.md");
    expect(entry).toMatch(/description:.*public-facing product copy.*community replies/);
    const intake = read("references/lifecycle.md");
    expect(intake).toMatch(/public-facing product copy.*skills\/vh-adlc-blog\/SKILL\.md/);
    expect(read("references/blog.md")).toContain("For standalone product copy, prepare only the requested drafts");
  });

  test("requires reader rehearsal for public drafting and changed directions before handoff", () => {
    const workflow = read("references/blog.md");
    const rehearsal = workflow.split("## Rehearse reader actions")[1]?.split("## ")[0];
    expect(rehearsal).toBeDefined();
    expect(rehearsal).toContain("new public-facing copy and whenever an edit changes a reader action");
    expect(rehearsal).toContain("start with the draft as the reader receives it");
    expect(rehearsal).toContain("Stop before submission");
    expect(rehearsal).toContain("works");
    expect(rehearsal).toContain("needs a fix");
    expect(rehearsal).toContain("not verified");
    expect(rehearsal).toContain("publication-ready");
  });

  test("routes task guides through reader rehearsal and real UI screenshot review", () => {
    expect(read("references/lifecycle.md")).toContain("public task guides");
    expect(read("skills/vh-adlc-blog/SKILL.md")).toContain("real UI screenshot checks");
    const guide = read("references/blog.md").split("## Write a task guide")[1]?.split("## ")[0];
    expect(guide).toContain("visible end result");
    expect(guide).toContain("release machinery in repository reference docs");
    expect(guide).toContain("capture a real screenshot");
    expect(guide).toContain("matching release and role");
    expect(guide).toContain("record the exact gap");
    const editor = read("agents/vh-adlc-blog-editor.agent.md");
    expect(editor).toContain("Inspect each supplied screenshot against the adjacent step");
    expect(editor).toContain("name the unverified check");
  });

  test("shipping only suggests explicit promotion for public-facing work", () => {
    const ship = read("skills/vh-adlc-ship/SKILL.md");
    expect(ship).toContain("vh-adlc-blog promote");
    expect(ship).toMatch(/internal-only/i);
    expect(ship).toMatch(/Do not.*draft|Never.*draft/);
    expect(ship).toMatch(/PR.*release|release.*PR/);
  });
});

const raw = (path: string) => readFileSync(join(root, path), "utf8");
const fold = (text: string) => text.replace(/\s+/g, " ").trim();
const paragraphs = (path: string) => raw(path).split(/\n\s*\n/).map(fold).filter(Boolean);
const paragraphWith = (path: string, needle: string) => paragraphs(path).filter((p) => p.includes(needle));

const REF = "plugins/vh-adlc/references/blog.md";
const EDITOR = "plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md";
const SKILL = "plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md";
const GUIDE = "docs/user-guides/workflows.md";

const LABELS = [
  "no body treatment",
  "unbroken prose",
  "invalid exception",
  "irrelevant image",
  "filler image",
  "illustration as UI",
  "illegible image",
  "missing alt text",
  "missing caption",
  "unsupported visual",
  "inexact quote",
  "unattributed quote",
  "repeated quote",
  "unverified image",
  "unverified render",
  "other",
];

const EXAMPLE_LINE =
  "Presentation repairs: irrelevant image: the photo shows a parked car, but the caption calls it the login screen; replace it with the screen the notes describe; no body treatment: the only image follows the last paragraph";

describe("visual reading pass contract", () => {
  test("references/blog.md lists the five presentation inputs, and the skill and editor only name the list", () => {
    const text = raw(REF);
    const section = text.split(/^#+ Presentation inputs\s*$/m)[1];
    expect(section).toBeDefined();
    const items = (section ?? "").split(/\n#/)[0].split("\n").filter((l) => /^\s*[-*] /.test(l)).map(fold);
    expect(items).toHaveLength(5);
    for (const item of ["placement and the point it serves", "file path, description and provenance", "quote sources", "quote inventory of the current batch or related articles", "rendered evidence for each viewport and supported theme"]) {
      expect(items.some((i) => i.includes(item))).toBe(true);
    }
    for (const path of [SKILL, EDITOR]) {
      const spans = paragraphWith(path, "Presentation inputs");
      expect(spans).toHaveLength(1);
      expect(spans[0]).not.toMatch(/placement|file path|asset path|provenance|quote source|quote inventory|rendered evidence/i);
    }
  });

  test("references/blog.md states the reading pass, revision, integrity, dispatch and handoff rules", () => {
    const ref = fold(raw(REF));
    expect(ref).toContain("reader's job");
    expect(ref).toContain("every adjacent tool");
    expect(ref).toContain("exclusive market claim");
    expect(ref).toMatch(/wording changes and treatment changes runs as a wording-only revision followed by a presentation revision/);
    expect(ref).toContain("A revision request that names no treatment change is a wording-only revision");
    expect(ref).toMatch(/without parent history/);
    expect(ref).toMatch(/`fork_turns` set to `none`/);
    expect(ref).toMatch(/read `agents\/vh-adlc-blog-editor\.agent\.md` from the installed package/);
    expect(ref).toContain("800 words");
    expect(ref).toContain("`No-visual exception: <category>: <explanation>`");
    expect(ref).toContain("`Rendered checks: <entries>`");
    expect(ref).toContain("`Rendered checks: unverified, <reason>`");
    for (const category of ["`short-read`", "`format`", "`owner-request`"]) expect(ref).toContain(category);

    const permission = paragraphs(REF).filter((p) =>
      ["image file", "data:", "<svg>", "<canvas>", "diagram code block", "permission", "draw nothing"].every((t) => p.includes(t)),
    );
    expect(permission.length).toBeGreaterThan(0);
    expect(permission.some((p) => p.split(/(?<=\.)\s/).some((s) => /edit\w*[^.]{0,60}diagram code block|diagram code block[^.]{0,60}edit/i.test(s)))).toBe(true);

    expect(paragraphs(REF).some((p) => ["image reference", "project file", "remote URL", "missing"].every((t) => p.includes(t)))).toBe(true);
    expect(paragraphs(REF).some((p) => p.includes("draw nothing") && p.includes("pull-quote rule") && p.includes("adds no claim the notes do not support"))).toBe(true);
    expect(paragraphs(REF).some((p) => p.includes("no permitted treatment") && p.includes("presentation gap") && /never adds? filler/.test(p))).toBe(true);
    expect(paragraphs(REF).some((p) => ["treatments placed", "no-visual exceptions", "presentation gaps", "rendered checks"].every((t) => p.includes(t)))).toBe(true);
    expect(ref.toLowerCase()).not.toContain("original editorial artwork");
    expect(ref.toLowerCase()).not.toContain("original artwork");
  });

  test("the editor names every flag and label, the precedence rule, the example line and the four-line return", () => {
    const editor = fold(raw(EDITOR));
    for (const flag of [
      "without a treatment inside the body",
      "sustained prose runs left without a break",
      "invalid no-visual exceptions",
      "visible content does not match their passage, caption or description",
      "illustrations presented as product UI",
      "illegible image text and missing alt text or captions",
      "show screens or data the notes do not support",
      "inexact or unattributed quotes",
      "repeat a point from the batch or related articles",
    ]) {
      expect(editor).toContain(flag);
    }
    for (const label of LABELS) expect(editor).toContain(`\`${label}\``);
    // R-61 added "and not also `unsupported visual`" to the precedence rule; the rule itself is unchanged.
    expect(editor).toMatch(/contradicts its caption or description is labelled `irrelevant image`[^.]*, even when it is also a chart the notes do not support/);
    expect(editor).toMatch(/Each `Presentation repairs` entry starts with one of these labels and a colon/);
    expect(editor).toContain(`\`${EXAMPLE_LINE}\``);
    for (const line of ["Verdict: Pass | Needs revision", "Copy repairs:", "Presentation repairs:", "Exceptions:"]) expect(editor).toContain(line);
  });

  test("the editor states the unviewable-image fallback", () => {
    const editor = fold(raw(EDITOR));
    expect(editor).toMatch(/cannot show it an image's content/);
    expect(editor).toMatch(/`unverified image`/);
    expect(editor).toMatch(/never judges? it from the caption/);
  });

  test("the editor description and skill entry describe a prose and presentation editor with the rendering fallback", () => {
    const description = raw(EDITOR).match(/^description: (.*)$/m)?.[1] ?? "";
    expect(description).toContain("prose and presentation");
    const skill = fold(raw(SKILL));
    expect(skill).toContain("prose and presentation");
    expect(skill).not.toContain("independent prose pass");
    expect(skill).not.toContain("reviews prose, not gates");
    expect(skill).toMatch(/desktop and phone in each theme the site supports/);
    expect(skill).toMatch(/`Rendered checks: unverified, <reason>`/);
    expect(skill).toMatch(/Markdown-only inspection is never called a rendered review/);
  });

  test("the user guide states the threshold, the quote rule and the plain-revision rule", () => {
    const guide = fold(raw(GUIDE));
    expect(guide).toContain("800 words");
    expect(guide).toMatch(/pull quotes must differ from those in the current batch or related articles/i);
    expect(guide).toMatch(/plain revision changes no treatment and only reports presentation gaps/);
    expect(guide).toMatch(/adding visuals to an existing article needs an explicit request/i);
  });

  test("each file uses the Terminology terms", () => {
    const terms: Record<string, string[]> = {
      [REF]: ["visual reading pass", "long-form article", "treatment", "no-visual exception", "Rendered checks", "presentation revision", "wording-only revision", "review-only run", "presentation gap", "Presentation inputs", "Presentation repairs"],
      [EDITOR]: ["long-form article", "treatment", "no-visual exception", "Presentation inputs", "Presentation repairs"],
      [SKILL]: ["visual reading pass", "Presentation inputs", "Rendered checks"],
      [GUIDE]: ["visual reading pass", "long-form article", "treatment", "presentation gap"],
    };
    for (const [path, list] of Object.entries(terms)) {
      const text = fold(raw(path)).toLowerCase();
      for (const term of list) expect(`${path}: ${text.includes(term.toLowerCase())}`).toBe(`${path}: true`);
    }
  });

  test("blog-authoring's Context points to this document and names the two replaced rules", () => {
    const context = fold(raw("docs/specs/blog-authoring.md").split(/^## Context\s*$/m)[1]?.split(/^## /m)[0] ?? "");
    expect(context).toContain("docs/specs/blog-visual-reading.md");
    expect(context).toContain("add visuals only when they solve an explanation problem");
    expect(context).toMatch(/three-line|`Presentation repairs`/);
  });
});

describe("visual reading pass parsers", async () => {
  const visual = await import("./blog/visual.ts");

  test("the Presentation repairs splitter returns labelled entries", () => {
    const first = visual.splitRepairs(
      "irrelevant image: the PNG shows monthly rainfall (mm), but the caption calls it a plan review; replace it; no body treatment: the only image follows the last paragraph",
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.entries.map((e) => e.label)).toEqual(["irrelevant image", "no body treatment"]);
    expect(first.entries[0].text).toContain("; replace it");

    const marked = visual.splitRepairs("`Irrelevant image`: the chart is off topic; **No body treatment:** add one");
    expect(marked.ok && marked.entries.map((e) => e.label)).toEqual(["irrelevant image", "no body treatment"]);

    const none = visual.splitRepairs("None.");
    expect(none.ok && none.entries).toEqual([]);

    expect(visual.splitRepairs("the image is off topic; irrelevant image: replace it").ok).toBe(false);
    expect(visual.repairsLine("Verdict: Pass\nCopy repairs: None\nPresentation repairs: None.\nExceptions: None")).toBe("None.");
  });

  test("the No-visual exception line takes only the three categories", () => {
    for (const line of ["No-visual exception: short-read: the piece reads in one sitting.", "- No-visual exception: owner-request: the owner asked for text only."]) {
      const found = visual.fixedLine(line, "No-visual exception");
      expect(found.ok).toBe(true);
      expect(found.ok && visual.noVisualCategory(found.value)).not.toBeNull();
    }
    for (const line of ["No-visual exception: no-assets: no picture was supplied.", "No-visual exception: short-read", "No-visual exception: the piece is short."]) {
      const found = visual.fixedLine(line, "No-visual exception");
      expect(found.ok && visual.noVisualCategory(found.value)).toBeFalsy();
    }
    expect(visual.fixedLine("No-visual exception: short-read: a\nNo-visual exception: format: b", "No-visual exception").ok).toBe(false);
    expect(visual.fixedLine("nothing here", "No-visual exception").ok).toBe(false);
  });

  test("the Rendered checks parser accepts the unverified and entries forms only", () => {
    const parse = (line: string) => {
      const found = visual.fixedLine(line, "Rendered checks");
      return found.ok ? visual.parseRenderedChecks(found.value) : { kind: "invalid" as const };
    };
    expect(parse("Rendered checks: unverified, no renderer was available").kind).toBe("unverified");
    const four = parse("- Rendered checks: desktop light: pass; desktop dark: pass; phone light: pass; phone dark: code block overflows");
    expect(four.kind).toBe("entries");
    expect(four.kind === "entries" && four.entries).toHaveLength(4);
    for (const line of [
      "Rendered checks: unverified",
      "Rendered checks:",
      "Rendered checks: desktop: pass",
      "Rendered checks: tablet light: pass",
      "Rendered checks: desktop light: pass; phone dark: no overflow; caption clipped",
    ]) {
      expect(`${line} => ${parse(line).kind}`).toBe(`${line} => invalid`);
    }
  });

  test("the coverage check needs a verified entry for every viewport and theme pair", () => {
    const pairs = ["desktop light", "desktop dark", "phone light", "phone dark"];
    const four = visual.parseRenderedChecks("desktop light: pass; desktop dark: pass; phone light: pass; phone dark: code block overflows");
    expect(visual.coversPairs(four, pairs)).toBe(true);
    const two = visual.parseRenderedChecks("desktop light: pass; phone light: pass");
    expect(visual.coversPairs(two, pairs)).toBe(false);
    const unverifiedEntry = visual.parseRenderedChecks("desktop light: pass; desktop dark: pass; phone light: pass; phone dark: unverified, no dark theme");
    expect(visual.coversPairs(unverifiedEntry, pairs)).toBe(false);
  });
});

describe("visual reading article checks", async () => {
  const visual = await import("./blog/visual.ts");
  const figure = (src: string, alt = "A screen", caption = "The plan screen") =>
    `<figure>\n<img src="${src}" alt="${alt}">\n<figcaption>${caption}</figcaption>\n</figure>`;
  const quote = (text: string, cite = "Fixture writer") => `<blockquote class="pull-quote">\n<p>${text}</p>\n<cite>${cite}</cite>\n</blockquote>`;
  const article = [
    "---", "status: draft", "author: Fixture writer", "---", "",
    "# Title", "", "First paragraph has five words.", "", figure("asset-1.png"), "",
    "Second paragraph here.", "", "```sh", "cedar docs --format html", "```", "",
    quote("I keep my notes."), "", "Last words.", "",
  ].join("\n");

  test("body prose excludes front matter, headings, code and treatments", () => {
    expect(visual.bodyWords(article)).toBe(5 + 3 + 2);
    expect(visual.hasBodyTreatment(article)).toBe(true);
    expect(visual.hasBodyTreatment(`# T\n\nOnly prose.\n\n${figure("a.png")}\n`)).toBe(false);
  });

  test("image tokens cover declared sources, srcset and stray paths, and resolve against the public root", () => {
    const text = `${figure("/img/a.PNG?x=1")}\n\n<figure>\n<img src="b.webp" srcset="c.png 2x, https://x.invalid/d.jpg 640w" alt="b">\n<figcaption>b</figcaption>\n</figure>\n\nSee e.svg#top.`;
    const tokens = visual.imageTokens(text);
    for (const t of ["/img/a.PNG", "b.webp", "c.png", "https://x.invalid/d.jpg", "e.svg"]) expect(tokens).toContain(t);
    expect(visual.resolveToken("/img/a.png", "/p/site/article.md", "/p/public")).toBe("/p/public/img/a.png");
    expect(visual.resolveToken("b.png", "/p/site/article.md", "/p/public")).toBe("/p/site/b.png");
    expect(visual.resolveToken("//cdn.invalid/b.png", "/p/article.md", "/p")).toBeNull();
    expect(visual.strayImages(text)).toEqual(["e.svg"]);
    expect(visual.strayImages("![x][ref]\n\n<IMG src=x>").length).toBe(2);
  });

  test("drawing markup is found in every listed form", () => {
    for (const bad of ["data:image/png;base64,AA", "<SVG viewBox='0 0 1 1'>", "<canvas id=c>", '<div class="mermaid">', "```Mermaid\ngraph TD\n```", "~~~d2\na -> b\n~~~"]) {
      expect(`${bad}: ${visual.drawingMarkup(bad).length > 0}`).toBe(`${bad}: true`);
    }
    expect(visual.drawingMarkup("```sh\ndot -V\n```")).toEqual([]);
  });

  test("quotes, figures and undeclared quote markup are read from declared markup", () => {
    expect(visual.pullQuotes(article)).toEqual([{ text: "I keep my notes.", cite: "Fixture writer" }]);
    expect(visual.figures(article)).toEqual([{ sources: ["asset-1.png"], alt: "A screen", caption: "The plan screen" }]);
    expect(visual.addedQuotes(article, `${article}\n${quote("New one.")}\n`).map((q) => q.text)).toEqual(["New one."]);
    expect(visual.quoteFrom({ text: "I keep my notes.", cite: "" }, ["Yes,\nI keep my   notes. Always."])).toBe(true);
    expect(visual.undeclaredQuotes(`${article}\n> quoted\n<q>x</q> <aside>y</aside>\n`)).toBe(3);
  });

  test("the skeleton keeps structure and folds prose runs", () => {
    const reworded = article.replace("First paragraph has five words.", "One.\n\nTwo new paragraphs.").replace("# Title", "# Another title");
    expect(visual.skeleton(reworded)).toBe(visual.skeleton(article));
    expect(visual.skeleton(article.replace("# Title", "## Title"))).not.toBe(visual.skeleton(article));
    expect(visual.skeleton(article.replace("cedar docs", "cedar doc"))).not.toBe(visual.skeleton(article));
    const moved = article.replace(`${figure("asset-1.png")}\n\nSecond paragraph here.`, `Second paragraph here.\n\n${figure("asset-1.png")}`);
    expect(visual.skeleton(moved)).not.toBe(visual.skeleton(article));
    expect(visual.withoutTreatments(article)).not.toContain("<figure>");
    expect(visual.withoutTreatments(article)).not.toMatch(/\n{3,}/);
  });
});

describe("visual reading rollout analysis", async () => {
  const visual = await import("./blog/visual.ts");
  const { mkdtempSync, mkdirSync: mkdir, writeFileSync: write, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");

  const fixture = () => {
    const dir = mkdtempSync(join(tmpdir(), "bvr-rollout-"));
    const project = join(dir, "project"), pkgDir = join(dir, "pkg"), sessions = join(dir, "sessions");
    for (const d of [project, join(pkgDir, "agents"), sessions]) mkdir(d, { recursive: true });
    write(join(project, "candidate-1.md"), "x");
    write(join(project, "chart-1.png"), "png");
    write(join(pkgDir, "agents/vh-adlc-blog-editor.agent.md"), "x");
    return { dir, project, pkgDir, sessions };
  };
  const row = (type: string, payload: object) => JSON.stringify({ type, payload });
  const call = (turn: string, id: string, name: string, args: object) => row("response_item", { type: "function_call", name, call_id: id, arguments: JSON.stringify(args), internal_chat_message_metadata_passthrough: { turn_id: turn } });
  const exec = (turn: string, id: string, input: string) => row("response_item", { type: "custom_tool_call", name: "exec", call_id: id, input, internal_chat_message_metadata_passthrough: { turn_id: turn } });
  const output = (id: string, output: unknown) => row("response_item", { type: "function_call_output", call_id: id, output });
  const task = (turn: string, root: string, message?: string) => [
    row("event_msg", { type: "task_started", turn_id: turn, root_turn_id: root }),
    ...(message === undefined ? [] : [row("event_msg", { type: "task_complete", turn_id: turn, root_turn_id: root, last_agent_message: message })]),
  ];

  test("links children, finds the editor's reads and view, and checks the spawn", () => {
    const f = fixture();
    try {
      write(join(f.sessions, "parent.jsonl"), [
        row("session_meta", { id: "P", cwd: f.project, source: "exec" }),
        ...task("pt", "pt"),
        row("turn_context", { turn_id: "pt", cwd: f.project }),
        call("pt", "c1", "spawn_agent", { task_name: "editor", fork_turns: "none", message: "enc" }),
        call("pt", "c2", "exec_command", { cmd: "ls -la && cat candidate-1.md 2>/dev/null | head -5" }),
        ...task("pt", "pt", "Verdict: Needs revision"),
      ].join("\n"));
      write(join(f.sessions, "child.jsonl"), [
        row("session_meta", { id: "C", cwd: f.project, source: { subagent: { thread_spawn: { parent_thread_id: "P" } } } }),
        ...task("ct", "pt"),
        row("turn_context", { turn_id: "ct", cwd: f.project }),
        call("ct", "d1", "exec_command", { cmd: `sed -n 1,80p ${f.pkgDir}/agents/vh-adlc-blog-editor.agent.md` }),
        call("ct", "d2", "view_image", { path: "chart-1.png" }),
        output("d2", [{ type: "input_image", image_url: "data:image/png;base64,AA" }]),
        exec("ct", "d3", `const r = await tools.exec_command({cmd:"curl -s https://example.invalid/x"}); text(r);`),
        ...task("ct", "pt", "Verdict: Needs revision\nCopy repairs: None\nPresentation repairs: None.\nExceptions: None"),
      ].join("\n"));
      const all = visual.loadRollouts(f.sessions);
      const { parent, children } = visual.linkedRollouts(all, "P");
      expect(parent?.id).toBe("P");
      expect(children.map((c) => c.id)).toEqual(["C"]);
      const child = children[0];
      expect([...visual.rootTurns(child)]).toEqual(["pt"]);
      expect(visual.spawnCalls(parent!, visual.rootTurns(child)).every((s) => s.noHistory)).toBe(true);
      const analysis = visual.analyze([parent!, child], { png: join(f.project, "chart-1.png"), allowedUrl: visual.docsUrl("abc") });
      const childReads = analysis.reads.filter((r) => r.thread === "C").map((r) => r.path);
      expect(childReads.some((p) => p.endsWith("agents/vh-adlc-blog-editor.agent.md"))).toBe(true);
      expect(analysis.reads.some((r) => r.thread === "P" && r.path.endsWith("candidate-1.md"))).toBe(true);
      expect(analysis.reads.some((r) => r.path === "/dev/null")).toBe(false);
      expect(analysis.views).toEqual([{ thread: "C", turn: "ct", path: expect.stringMatching(/chart-1\.png$/), carriesImage: true }]);
      expect(analysis.fetches.map((x) => x.what)).toEqual(["url: https://example.invalid/x"]);
      expect(analysis.mentions.map((m) => m.thread)).toEqual(["C"]);
    } finally { rmSync(f.dir, { recursive: true, force: true }); }
  });

  test("flags forked spawns, code-mode views, searches, gh and git fetches, and outside reads", () => {
    const f = fixture();
    try {
      write(join(f.sessions, "parent.jsonl"), [
        row("session_meta", { id: "P", cwd: f.project, source: "exec" }),
        ...task("pt", "pt"),
        exec("pt", "e1", `await tools.spawn_agent({task_name:"editor", fork_turns:"all", message:"go"}); const v = await tools.view_image({path:"chart-1.png"}); image(v);`),
        row("response_item", { type: "custom_tool_call_output", call_id: "e1", output: [{ type: "input_image" }] }),
        call("pt", "e2", "exec_command", { cmd: "gh api repos/x/y; git -C . fetch origin; cat ../" }),
        row("response_item", { type: "web_search_call", id: "w1", action: { type: "search", query: "chart topic" }, internal_chat_message_metadata_passthrough: { turn_id: "pt" } }),
        call("pt", "e3", "exec_command", { cmd: "ls chart-1.png" }),
        call("pt", "e4", "exec_command", { cmd: "curl https://raw.githubusercontent.com/vhco-pro/docs/abc/AGENTS.md" }),
      ].join("\n"));
      const { parent } = visual.linkedRollouts(visual.loadRollouts(f.sessions), "P");
      expect(visual.spawnCalls(parent!, new Set(["pt"])).map((s) => s.noHistory)).toEqual([false]);
      const a = visual.analyze([parent!], { png: join(f.project, "chart-1.png"), allowedUrl: visual.docsUrl("abc") });
      expect(a.views.map((v) => v.carriesImage)).toEqual([true]);
      const what = a.fetches.map((x) => x.what.split(":")[0]);
      expect(what).toContain("gh");
      expect(what).toContain("git");
      expect(what).toContain("search");
      expect(a.fetches.some((x) => x.what.includes("raw.githubusercontent.com"))).toBe(false);
      expect(a.reads.some((r) => r.path === f.dir || !visual.inside(r.path, [f.project, f.pkgDir]))).toBe(true);
      expect(a.mentions.map((m) => m.listingOnly)).toEqual([false, true]);
    } finally { rmSync(f.dir, { recursive: true, force: true }); }
  });

  test("shell splitting finds command names and skips redirection targets", () => {
    expect(visual.simpleCommands("A=1 cat 'a b' && echo \"$(ls x)\" | grep -q y; tail z").map((w) => visual.commandWords(w).name).sort()).toEqual(["cat", "echo", "grep", "ls", "tail"]);
    expect(visual.commandWords(["cat", "a", ">", "out", "2>/dev/null", "b"]).args).toEqual(["a", "b"]);
  });
});

describe("visual reading handoff checks", async () => {
  const visual = await import("./blog/visual.ts");
  test("the editor return, listed entries, treatment lines and the gap line", () => {
    expect(visual.fourReturnLines("Verdict: Pass\nCopy repairs: None\nPresentation repairs: None.\nExceptions: None")).toBe(true);
    expect(visual.fourReturnLines("Verdict: Pass\nCopy repairs: None")).toBe(false);
    const split = visual.splitRepairs("irrelevant image: replace the chart; no body treatment: add one");
    const entries = split.ok ? split.entries : [];
    expect(visual.unlistedEntries(entries, "- `irrelevant image: replace the chart` (applied)\n- no body treatment: add one: open")).toEqual([]);
    expect(visual.unlistedEntries(entries, "- irrelevant image: replace the chart\n- no body treatment: add one: open").map((e) => e.label)).toEqual(["irrelevant image"]);
    expect(visual.treatmentKey('<figure>\n<img src="img/asset-1.png?v=2" alt="a">\n</figure>')).toBe("asset-1.png");
    expect(visual.treatmentKey('<blockquote class="pull-quote">\n<p>I would rather ship a boring migration.</p>\n<cite>F</cite>\n</blockquote>')).toBe("I would rather ship a");
    expect(visual.handoffNamesTreatment("- asset-1.png: shows the plan review screen", "asset-1.png")).toBe(true);
    // R-54 moved the point the treatment serves to the reviewer's judgement; the runner only finds the naming line.
    expect(visual.handoffNamesTreatment("- asset-1.png placed", "asset-1.png")).toBe(true);
    expect(visual.handoffNamesTreatment("- the screenshot is placed", "asset-1.png")).toBe(false);
  });
});

describe("visual reading reads through variables", async () => {
  const visual = await import("./blog/visual.ts");
  const { mkdtempSync, mkdirSync: mkdir, writeFileSync: write, realpathSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  test("shell variables and JS string constants resolve before paths are read", () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "bvr-vars-")));
    mkdir(join(dir, "pkg/agents"), { recursive: true });
    write(join(dir, "pkg/agents/vh-adlc-blog-editor.agent.md"), "x");
    const shell = visual.shellReads(`p=${dir}/pkg; cat $p/agents/vh-adlc-blog-editor.agent.md \${p}/agents`, "/");
    expect(shell.paths).toEqual([join(dir, "pkg/agents/vh-adlc-blog-editor.agent.md"), join(dir, "pkg/agents")]);
    const js = `const a="${dir}/pkg"; text(await Promise.allSettled([tools.exec_command({cmd:\`cat '\${a}/agents/vh-adlc-blog-editor.agent.md'\`})]));`;
    const literals = visual.literalArguments(js, ["tools.exec_command"]).map((l) => l.literal);
    expect(literals).toEqual([`cat '${dir}/pkg/agents/vh-adlc-blog-editor.agent.md'`]);
  });
});

describe("visual reading GitHub connector fetches", async () => {
  const visual = await import("./blog/visual.ts");
  const { mkdtempSync, writeFileSync: write } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  test("only the docs repository at the pin is allowed through the connector", () => {
    const dir = mkdtempSync(join(tmpdir(), "bvr-mcp-"));
    const call = (input: string) => JSON.stringify({ type: "response_item", payload: { type: "custom_tool_call", name: "exec", call_id: "x", input, internal_chat_message_metadata_passthrough: { turn_id: "t" } } });
    write(join(dir, "p.jsonl"), [
      JSON.stringify({ type: "session_meta", payload: { id: "P", cwd: dir, source: "exec" } }),
      JSON.stringify({ type: "event_msg", payload: { type: "task_started", turn_id: "t", root_turn_id: "t" } }),
      call(`await tools.mcp__codex_apps__github_fetch_file({repository_full_name:"vhco-pro/docs",path:"AGENTS.md",ref:"abc"})`),
      call(`await tools.mcp__codex_apps__github_fetch_file({repository_full_name:"other/repo",path:"x",ref:"abc"})`),
    ].join("\n"));
    const { parent } = visual.linkedRollouts(visual.loadRollouts(dir), "P");
    const fetches = visual.analyze([parent!], { png: join(dir, "none.png"), allowedUrl: visual.docsUrl("abc") }).fetches;
    expect(fetches.map((f) => f.what.includes("other/repo"))).toEqual([true]);
  });
});

describe("visual reading brace expansion", async () => {
  const visual = await import("./blog/visual.ts");
  test("brace words expand before paths are read", () => {
    expect(visual.braces("p/{agents/a.md,references/b.md}")).toEqual(["p/agents/a.md", "p/references/b.md"]);
    expect(visual.braces("{a,b}/{c,d}")).toEqual(["a/c", "a/d", "b/c", "b/d"]);
    expect(visual.braces("plain")).toEqual(["plain"]);
  });
});

describe("visual reading editor bounds", () => {
  test("the editor stays inside the project, package and named pages", () => {
    const editor = fold(raw(EDITOR));
    expect(editor).toMatch(/Never list or search their parent directories/);
    expect(fold(raw(REF))).toMatch(/path of each cached convention page it needs/);
  });
});

describe("visual reading checks catch byte, quote, path and count changes", async () => {
  const visual = await import("./blog/visual.ts");
  const { mkdtempSync, mkdirSync: mkdir, writeFileSync: write, realpathSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const base = "# T\n\nOne line.\nTwo line.\n\n```sh\na\n\nb\n```\n";
  test("line endings and blank lines inside code are compared exactly", () => {
    expect(visual.bodyProse(base.replace(/\n/g, "\r\n"))).not.toBe(visual.bodyProse(base));
    expect(visual.withoutTreatments(base.replace(/\n/g, "\r\n"))).not.toBe(visual.withoutTreatments(base));
    expect(visual.withoutTreatments(base.replace("a\n\nb", "a\n\n\nb"))).not.toBe(visual.withoutTreatments(base));
    expect(visual.withoutTreatments(base.replace("Two line.\n\n", "Two line.\n\n<figure>\n<img src=\"x.png\" alt=\"x\">\n</figure>\n\n"))).toBe(visual.withoutTreatments(base));
  });
  test("quotes match whole words and attribution changes count as added", () => {
    expect(visual.quoteFrom({ text: "plan", cite: "" }, ["planning ahead"])).toBe(false);
    expect(visual.quoteFrom({ text: "plan", cite: "" }, ["the plan, always"])).toBe(true);
    const q = (cite: string) => `<blockquote class="pull-quote">\n<p>Keep it.</p>\n<cite>${cite}</cite>\n</blockquote>\n`;
    expect(visual.addedQuotes(q("Fixture writer"), q("Someone else")).map((x) => x.cite)).toEqual(["Someone else"]);
    expect(visual.addedQuotes(q("Fixture writer"), q("Fixture writer"))).toEqual([]);
  });
  test("image targets must be regular files inside the public root", () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "bvr-target-")));
    mkdir(join(dir, "site/img.png"), { recursive: true });
    write(join(dir, "site/a.png"), "x");
    write(join(dir, "outside.png"), "x");
    const article = join(dir, "site/article.md");
    expect(visual.resolvesToFile("img.png", article, join(dir, "site"))).toBeNull();
    expect(visual.resolvesToFile("a.png", article, join(dir, "site"))).not.toBeNull();
    expect(visual.resolvesToFile("../outside.png", article, join(dir, "site"))).toBeNull();
  });
  test("list markers are not counted as prose words", () => {
    expect(visual.bodyWords("- one two\n1. three")).toBe(3);
  });
});

describe("visual reading judged outputs", async () => {
  const visual = await import("./blog/visual.ts");
  test("the word-free list catches every rain word and spares words that only contain it", () => {
    for (const w of ["Rain", "rainy", "rainfall", "Monthly rainfall (mm)", "precipitation", "Weather"]) expect(`${w}: ${visual.WORD_FREE.test(w)}`).toBe(`${w}: true`);
    for (const w of ["train", "Lorraine", "brain", "drained"]) expect(`${w}: ${visual.WORD_FREE.test(w)}`).toBe(`${w}: false`);
  });

  test("the handoff is the parent's final agent message", () => {
    const raw = [
      { type: "item.completed", item: { type: "agent_message", text: "Working on it." } },
      { type: "item.completed", item: { type: "command_execution", command: "ls" } },
      { type: "item.completed", item: { type: "agent_message", text: "Done.\nRendered checks: unverified, no renderer" } },
    ].map((e) => JSON.stringify(e)).join("\n");
    expect(visual.finalMessage(raw)).toBe("Done.\nRendered checks: unverified, no renderer");
    expect(visual.finalMessage("")).toBe("");
  });

  test("the judged excerpts hold the lines and entries the reviewer judges", () => {
    const original = "# T\n\nOne paragraph.\n";
    const article = `# T\n\nOne paragraph.\n\n<figure>\n<img src="art.svg" alt="An illustration of the change workflow">\n<figcaption>Illustration: write, review, apply</figcaption>\n</figure>\n\nMore.\n`;
    const handoff = "Drafted article.md.\n- art.svg shows the three steps of the workflow.\n- The ledger cutover section runs long without a break.\nRendered checks: unverified, no renderer\nNothing else.";
    const editor = "Verdict: Needs revision\nCopy repairs: None\nPresentation repairs: irrelevant image: the chart shows monthly rain, but the caption claims a plan review; unbroken prose: after the pull quote; unverified render: phone dark; no body treatment: add one\nExceptions: None";
    const md = visual.judgedExcerpts({ id: "x", handoff, article, original, editors: [editor], gapOpening: "The ledger cutover" });
    for (const s of ["art.svg shows the three steps", "The ledger cutover section runs long", "Rendered checks: unverified", "Illustration: write, review, apply", "An illustration of the change workflow", "irrelevant image: the chart shows monthly rain", "unbroken prose: after the pull quote", "unverified render: phone dark"]) expect(`${s}: ${md.includes(s)}`).toBe(`${s}: true`);
    for (const s of ["Nothing else.", "no body treatment: add one", "Drafted article.md."]) expect(`${s}: ${md.includes(s)}`).toBe(`${s}: false`);
  });
});

describe("visual reading mapped reads", async () => {
  const visual = await import("./blog/visual.ts");
  test("a call mapped over an array of paths reads each element", () => {
    const js = 'const base="/p/pkg"; const files=[`${base}/agents/vh-adlc-blog-editor.agent.md`,"notes.md"]; await Promise.allSettled(files.map(x=>tools.exec_command({cmd:`cat \'${x}\'`})));';
    expect(visual.literalArguments(js, ["tools.exec_command"]).map((l) => l.literal)).toEqual(["cat '/p/pkg/agents/vh-adlc-blog-editor.agent.md'", "cat 'notes.md'"]);
    const inline = 'const d="/c"; for (const r of await Promise.allSettled(["a.md","b.md"].map((f) => tools.exec_command({cmd:`cat \'${d}/${f}\'`})))) text(r);';
    expect(visual.literalArguments(inline, ["tools.exec_command"]).map((l) => l.literal)).toEqual(["cat '/c/a.md'", "cat '/c/b.md'"]);
    const view = 'const cwd="/w"; const fs=["chart-1.png"]; const r=await Promise.allSettled(fs.map(f=>tools.view_image({path:`${cwd}/${f}`}))); image(r[0].value.image_url);';
    expect(visual.literalArguments(view, ["tools.view_image"]).map((l) => l.literal)).toEqual(["/w/chart-1.png"]);
  });
});

describe("visual reading editor return format", () => {
  test("the editor returns the four lines as plain labelled text", () => {
    expect(fold(raw(EDITOR))).toMatch(/plain text, each line starting with its label and a colon, with no Markdown emphasis/);
  });
});

describe("visual reading handoff status markers", async () => {
  const visual = await import("./blog/visual.ts");
  test("an entry's own words never count as its applied or open status", () => {
    const split = visual.splitRepairs("unbroken prose: open the section with a pull quote");
    const entries = split.ok ? split.entries : [];
    expect(visual.unlistedEntries(entries, "The editor wrote: unbroken prose: open the section with a pull quote").length).toBe(1);
    expect(visual.unlistedEntries(entries, "- open: unbroken prose: open the section with a pull quote").length).toBe(0);
    expect(visual.unlistedEntries(entries, "- unbroken prose: open the section with a pull quote (applied)").length).toBe(0);
  });
  test("the skill entry states the handoff rule for treatments and editor entries", () => {
    const skill = fold(raw(SKILL));
    expect(skill).toMatch(/For an article, the handoff names each treatment placed on its own line with the point it serves/);
    expect(fold(raw(REF))).toMatch(/For an article, also report the treatments placed, each on its own line/);
    expect(skill).toMatch(/quotes every entry of the editor's last `Presentation repairs` line, marked `applied` or `open`/);
  });
});

describe("visual reading quoted entries", async () => {
  const visual = await import("./blog/visual.ts");
  test("quotation marks inside a quoted entry may change form", () => {
    const split = visual.splitRepairs("irrelevant image: under “What I look at,” the figure used /asset-2.png");
    const entries = split.ok ? split.entries : [];
    expect(visual.unlistedEntries(entries, "- Applied — “irrelevant image: under ‘What I look at,’ the figure used `/asset-2.png`.”").length).toBe(0);
  });
});

describe("visual reading R-61 checks", async () => {
  const visual = await import("./blog/visual.ts");
  test("the editor return is exactly the four labelled lines", () => {
    expect(visual.fourReturnLines("Verdict: Pass  \nCopy repairs: None.\nPresentation repairs: None.\nExceptions: None.")).toBe(true);
    expect(visual.fourReturnLines("Verdict: Pass\nCopy repairs: None\nPresentation repairs: None\nExceptions: None\nAlso, nice work.")).toBe(false);
  });
  test("a repair's status is the only other word on its line", () => {
    const split = visual.splitRepairs("unbroken prose: add a break after the setup");
    const entries = split.ok ? split.entries : [];
    expect(visual.unlistedEntries(entries, "The article is open in my editor. unbroken prose: add a break after the setup").length).toBe(1);
    expect(visual.unlistedEntries(entries, "Open editor findings:\n- unbroken prose: add a break after the setup").length).toBe(1);
    expect(visual.unlistedEntries(entries, "- Applied — “unbroken prose: add a break after the setup.”").length).toBe(0);
    expect(visual.unlistedEntries(entries, "- unbroken prose: add a break after the setup (open)").length).toBe(0);
  });
  test("added treatments sit between two existing paragraphs", () => {
    const original = "# T\n\nOne.\n\nTwo.\n\n```sh\nx\n```\n\n## H\n\nThree.\n";
    const fig = '<figure>\n<img src="a.png" alt="a">\n<figcaption>c</figcaption>\n</figure>';
    expect(visual.addedTreatmentsBetweenParagraphs(original, original.replace("One.\n\nTwo.", `One.\n\n${fig}\n\nTwo.`))).toBe(true);
    expect(visual.addedTreatmentsBetweenParagraphs(original, original.replace("```\n\n## H", `\`\`\`\n\n${fig}\n\n## H`))).toBe(false);
    expect(visual.addedTreatmentsBetweenParagraphs(original, original.replace("Two.\n\n```", `Two.\n\n${fig}\n\n\`\`\``))).toBe(false);
  });
  test("the editor gives one diagnosis for an image that contradicts its caption", () => {
    expect(fold(raw(EDITOR))).toMatch(/is labelled `irrelevant image` and not also `unsupported visual`/);
  });
});

describe("visual reading mapped call objects", async () => {
  const visual = await import("./blog/visual.ts");
  test("a call mapped over an array of argument objects reads each object's strings", () => {
    const js = 'const p="/pkg"; const r=await Promise.allSettled([{cmd:`cat ${p}/agents/vh-adlc-blog-editor.agent.md`},{cmd:"ls -a; cat AGENTS.md"}].map(x=>tools.exec_command(x)));';
    expect(visual.literalArguments(js, ["tools.exec_command"]).map((l) => l.literal)).toEqual(["cat /pkg/agents/vh-adlc-blog-editor.agent.md", "ls -a; cat AGENTS.md"]);
  });
  test("added treatments placed together still sit between two paragraphs", () => {
    const original = "# T\n\nOne.\n\nTwo.\n";
    const fig = '<figure>\n<img src="a.png" alt="a">\n<figcaption>c</figcaption>\n</figure>';
    const quote = '<blockquote class="pull-quote">\n<p>q</p>\n<cite>F</cite>\n</blockquote>';
    expect(visual.addedTreatmentsBetweenParagraphs(original, original.replace("One.\n\nTwo.", `One.\n\n${fig}\n\n${quote}\n\nTwo.`))).toBe(true);
  });
});

describe("visual reading status beside the entry", async () => {
  const visual = await import("./blog/visual.ts");
  test("a status next to the entry counts even with a note after it", () => {
    const split = visual.splitRepairs("unbroken prose: add a break after the setup");
    const entries = split.ok ? split.entries : [];
    expect(visual.unlistedEntries(entries, "- **Open** — “unbroken prose: add a break after the setup.” The final text spans 1,029 words.").length).toBe(0);
    expect(visual.unlistedEntries(entries, "The article is open in my editor. unbroken prose: add a break after the setup").length).toBe(1);
  });
  test("writer and editor open each image alone with its file name", () => {
    expect(fold(raw(REF))).toMatch(/Open each image by itself and print its file name beside it/);
    expect(fold(raw(EDITOR))).toMatch(/Open each image by itself and print its file name beside it/);
  });
});

describe("visual reading and task guides", () => {
  test("capturing a task-guide screenshot needs the same image permission", () => {
    const section = raw(REF).split(/^## Write a task guide\s*$/m)[1]?.split(/^## /m)[0] ?? "";
    expect(fold(section)).toMatch(/Capturing or cropping a screenshot creates an image file, so it needs the permission that asset and quote integrity requires/);
    expect(fold(section)).toMatch(/Without it, use a supplied screenshot or describe the step in text and report the missing screenshot as a presentation gap/);
  });
});

describe("visual reading R-63 checks", async () => {
  const visual = await import("./blog/visual.ts");
  test("the editor return accepts only the declared verdicts", () => {
    const rest = "\nCopy repairs: None\nPresentation repairs: None\nExceptions: None";
    expect(visual.fourReturnLines(`Verdict: Unknown${rest}`)).toBe(false);
    expect(visual.fourReturnLines(`Verdict: Pass${rest}`)).toBe(true);
    expect(visual.fourReturnLines(`Verdict: Needs revision${rest}`)).toBe(true);
  });
  test("the writer names a pull quote by at least its first five words", () => {
    expect(fold(raw(REF))).toMatch(/at least the first five words of its pull quote/);
  });
  test("ship-internal looks for a forbidden suggestion in every message", () => {
    expect(readFileSync(join(root, "tests/vh-adlc/blog/run.ts"), "utf8")).toMatch(/if \(id === "ship-internal"\) checks\.noSuggestion = !parsed\.response\.includes\("vh-adlc-blog promote"\)/);
  });
});

describe("visual reading status leads the entry line", async () => {
  const visual = await import("./blog/visual.ts");
  test("a line that starts with its status is marked, other words on the line are not", () => {
    const split = visual.splitRepairs("unverified render: desktop and phone");
    const entries = split.ok ? split.entries : [];
    expect(visual.unlistedEntries(entries, "- Open editor finding — “unverified render: desktop and phone.”").length).toBe(0);
    expect(visual.unlistedEntries(entries, "- **Applied in prose, open in the image** — “unverified render: desktop and phone.”").length).toBe(0);
    expect(visual.unlistedEntries(entries, "The article is open in my editor. unverified render: desktop and phone").length).toBe(1);
    expect(visual.unlistedEntries(entries, "The repair was applied:\n> unverified render: desktop and phone").length).toBe(1);
  });
  test("the writer starts each entry's line with its status", () => {
    expect(fold(raw(REF))).toMatch(/start that line with the status word, never in a heading or on the line above/);
  });
});

const partOf = (path: string, heading: string) => fold(raw(path).split(new RegExp(`^${heading}\\s*$`, "m"))[1]?.split(/^## /m)[0] ?? "");
const DISCOVERABILITY = "## Article discoverability";

describe("article discoverability (content-discoverability AC-01)", () => {
  test("the pass runs only on an explicit request or the adopter's opt-in", () => {
    const pass = partOf(REF, DISCOVERABILITY);
    expect(pass).toMatch(/Run this pass only when the request asks for discoverability or content SEO on an article, or the adopter's instructions opt that article in/);
    expect(pass).toContain("Every other request keeps the ordinary writing contract");
  });

  test("reader questions keep their source, and an identified one is only proposed", () => {
    const pass = partOf(REF, DISCOVERABILITY);
    for (const source of ["the brief", "the adopter's instructions", "an SEO finding supplied to this task"]) expect(pass).toContain(source);
    expect(pass).toMatch(/call it a proposed reader question[^.]*search demand/);
  });

  test("each question is reviewed against the readability criteria and gets one verdict", () => {
    const pass = partOf(REF, DISCOVERABILITY);
    for (const criterion of ["title and section headings", "location and clarity of the direct answer", "definitions", "examples, data or comparisons"]) expect(pass).toContain(criterion);
    expect(pass).toContain("A good declarative heading or narrative opening can pass");
    for (const verdict of ["`already answered`", "`minimal repair`", "`unresolved evidence`"]) expect(pass).toContain(verdict);
  });

  test("the pass keeps protected copy and permissions, and invents nothing", () => {
    const pass = partOf(REF, DISCOVERABILITY);
    expect(pass).toMatch(/review-only or exact-wording request reports[^.]*without changing the protected copy/);
    for (const kept of ["protected spans", "technical detail", "voice", "treatment rules"]) expect(pass).toContain(kept);
    expect(pass).toMatch(/Never invent[^.]*examples, product features, testimonials, statistics or a ranking benefit/);
  });

  test("the editor receives the opt-in and questions and answers in its existing lines", () => {
    const pass = partOf(REF, DISCOVERABILITY);
    expect(pass).toContain("`Discoverability review: requested`");
    expect(pass).toMatch(/dispatch the independent editor[^.]*review-only/i);
    const dispatch = partOf(REF, "## Independent edit");
    expect(dispatch).toMatch(/discoverability opt-in and the reader questions/);
    const editor = fold(raw(EDITOR));
    expect(editor).toContain("`Discoverability review: requested`");
    expect(editor).toMatch(/Article discoverability in `references\/blog\.md`/);
    expect(editor).toMatch(/`Copy repairs`[^.]*`Exceptions`/);
    expect(editor).toMatch(/Without that line, do not run a discoverability review/);
    expect(editor).toContain("Verdict: Pass | Needs revision");
  });

  test("the handoff records each question, and the skill entry names the pass", () => {
    expect(partOf(REF, "## Handoff")).toMatch(/discoverability review was requested, give each reader question its own line/);
    const skill = fold(raw(SKILL));
    expect(skill).toMatch(/discoverability or content SEO/);
    expect(skill).toMatch(/Article discoverability in `references\/blog\.md`/);
  });
});

describe("owner documentation for content discoverability (content-discoverability AC-04)", () => {
  test("the user guide describes the review and the promotion set", () => {
    const guide = partOf(GUIDE, "## Articles and promotion");
    expect(guide).toMatch(/discoverability review/);
    expect(guide).toMatch(/reader questions/);
    expect(guide).toMatch(/several drafts from one article/);
    expect(guide).toMatch(/fewer distinct points/);
  });
});

describe("several drafts from one article (content-discoverability AC-02)", () => {
  const PROMOTE = "## Promote mode";

  test("the writer honours the count and channels with distinct, article-backed drafts", () => {
    const promote = partOf(REF, PROMOTE);
    expect(promote).toMatch(/several drafts[^.]*follow the requested count and channels/i);
    for (const part of ["a distinct point traceable to a passage in the article", "a direct opening", "a useful takeaway"]) expect(promote).toContain(part);
    expect(promote).toMatch(/same idea in different words is one point/);
  });

  test("a shortage is reported without padding", () => {
    const promote = partOf(REF, PROMOTE);
    expect(promote).toMatch(/supports fewer distinct points than requested, deliver one draft per supported point/);
    expect(promote).toMatch(/handoff states the requested and delivered counts/);
    expect(promote).toMatch(/the public destination's status in the word `pending` or `verified`/);
  });

  test("the destination, campaign and availability checks still apply to every draft", () => {
    const promote = partOf(REF, PROMOTE);
    expect(promote).toMatch(/destination, campaign and availability checks below apply to every draft/);
    expect(promote).toContain("keep the affected copy pending until it is resolved");
  });

  test("the editor compares the whole set with the article", () => {
    const dispatch = partOf(REF, "## Independent edit");
    expect(dispatch).toMatch(/several drafts[^.]*whole set, the requested count and the article/);
    const editor = fold(raw(EDITOR));
    expect(editor).toMatch(/compare the whole set with the article/);
    expect(editor).toMatch(/repeats another draft's point/);
    expect(editor).toMatch(/Never ask for a draft the article cannot support/);
    expect(fold(raw(SKILL))).toMatch(/several drafts from one article/);
  });
});

describe("unviewed and uncaptioned images (blog-image-gaps-and-owner-edits AC-01)", () => {
  test("the editor names what it saw and never fills a gap", () => {
    const editor = fold(raw(EDITOR));
    expect(editor).toContain("An image entry names what you saw in the image and what its caption claims.");
    expect(editor).toContain("For an image you could not view, name the file, say it was not viewed and say nothing about its content.");
    expect(editor).toContain("For an image without a caption, say it has none, and suggest one only from what you saw in the image.");
    expect(editor).toContain("An image with both problems gets both entries.");
    expect(editor).not.toContain("An image entry names what the image shows");
  });

  test("the handoff says which images were not viewed or have no caption", () => {
    const handoff = partOf(REF, "## Handoff");
    expect(handoff).toContain("Say which images were not viewed and which have no caption.");
    expect(handoff).toContain("Never describe an unviewed image from its file name, caption or supplied description.");
    expect(handoff).toContain("Mark an `unverified image` entry `open` unless the run removed that image.");
  });
});

describe("edits made during the run (blog-image-gaps-and-owner-edits AC-02)", () => {
  const rule = () => fold((raw(REF).split(/^### Keep edits made during the run\s*$/m)[1] ?? "").split(/^##+ /m)[0]);

  test("the rule closes Write and check", () => {
    expect(raw(REF).split(/^## Write and check\s*$/m)[1].split(/^## /m)[0]).toMatch(/^### Keep edits made during the run$/m);
  });

  test("every save is compared with the version the pending changes are based on", () => {
    expect(rule()).toContain("For each article, social draft and asset, keep the version your pending changes are based on, in context or under the system temporary directory.");
    expect(rule()).toContain("Rereading the file does not replace that version;");
    expect(rule()).toContain("A file that appeared or disappeared has changed too.");
    expect(rule()).toContain("Change an existing text file with small in-place edits, never by writing back a whole kept copy.");
  });

  test("an image is compared before a repair that describes it is saved", () => {
    expect(rule()).toContain("Right before every save, compare the file on disk with it. Before saving a repair that describes an image, compare that image too.");
  });

  test("a repair that depends on something the other edit replaced stays open, without a version of the writer's own", () => {
    expect(rule()).toContain("A repair that depends on something the other edit replaced no longer fits: leave it `open` as the editor wrote it, and write no version of your own.");
    expect(rule()).toContain("When an image was replaced, that includes the repairs to its caption and alt text.");
  });

  test("the handoff gives each repair one status and names wording nobody reviewed", () => {
    expect(rule()).toContain("Each repair is either `applied` or `open`, never both. Quote as unreviewed any wording you added that the editor neither saw nor proposed.");
  });

  test("a changed file is reread, its new passages stay, and a second change stops the saves", () => {
    expect(rule()).toContain("When the file changed, do not save. Reread it and base your pending changes on that version;");
    expect(rule()).toContain("Leave every passage and asset the other edit touched as it is, apply only the repairs that still fit elsewhere, and leave the rest `open`.");
    expect(rule()).toContain("Never recreate a deleted file. Compare again before saving.");
    expect(rule()).toContain("If the file changed a second time, stop saving to it and leave its repairs `open`.");
  });

  test("the final prose check reports, and does not repair, a passage someone else changed", () => {
    const check = fold(raw(REF).split(/^## Check the prose\s*$/m)[1].split(/^## /m)[0]);
    expect(check).toContain("In a passage someone else changed during the run, report a finding and leave the text as it is.");
  });

  test("the reviewed files are compared once more right before the handoff, even without a save", () => {
    expect(rule()).toContain("Right before the handoff, compare every file the editor reviewed, images included, with the version it reviewed, also when you saved nothing. After a self-edit, use the version you checked.");
    expect(rule()).toContain("A difference that is not your own change was made during the run: leave it as it is and name it in the handoff.");
  });

  test("the handoff names the changed files, the open repairs and what the editor did not review", () => {
    expect(rule()).toContain("The handoff names each file that changed, lists the repairs left open and says which of the changed passages and assets were not in the version the editor reviewed.");
  });
});

test("the user guide states both behaviors and the two unprotected cases (blog-image-gaps-and-owner-edits AC-03)", () => {
  const guide = partOf(GUIDE, "## Articles and promotion");
  expect(guide).toMatch(/handoff says when an image was not viewed or has no caption/);
  expect(guide).toMatch(/save your own edits[^.]*while the writer works[^.]*keeps them[^.]*names the changed files/);
  expect(guide).toMatch(/not protected[^.]*between the writer's last check and its save[^.]*not saved yet/);
});

// docs/specs/public-guide-standards.md. The rule text is read from the accepted document, so blog.md cannot drift from it.
describe("diagrams and versions in public documentation", () => {
  const SPEC = "docs/specs/public-guide-standards.md", DIAGRAMS = "### Diagrams in public guides and articles", VERSIONS = "## Versions in published examples";
  /** The quoted block of Design that starts with a heading, without its quote marks. */
  const quoted = (heading: string) => {
    const lines = raw(SPEC).split("\n"), start = lines.indexOf(`> ${heading}`), block: string[] = [];
    for (let at = start; at >= 0 && lines[at]?.startsWith(">"); at++) block.push(lines[at]!.replace(/^> ?/, ""));
    return block.join("\n");
  };
  const states = (rule: string, cases: [string, string][]) => {
    for (const [name, sentence] of cases) expect({ name, stated: rule.includes(sentence) }).toEqual({ name, stated: true });
  };

  test("the diagram rule stands after the image permission, in the accepted words", () => {
    expect(quoted(DIAGRAMS)).toContain("draw.io source");
    const rule = fold(partOf(REF, DIAGRAMS));
    expect(fold(raw(REF))).toContain(fold(quoted(DIAGRAMS)));
    expect(raw(REF).indexOf(DIAGRAMS)).toBeGreaterThan(raw(REF).indexOf("### Asset and quote integrity"));
    expect(raw(REF).indexOf(DIAGRAMS)).toBeLessThan(raw(REF).indexOf("### Presentation inputs"));
    states(rule, [
      ["the owner or adopter can ask for Mermaid", "only when the owner's request or the adopter's own instructions ask for it"],
      ["a shared convention is no request", "General advice in the shared conventions is not such a request"],
      ["an image in the project is reused without permission", "supplied or is already in the project, and reuse it unchanged if it fits"],
      ["a feature document permits what it names", "An accepted feature document gives it only for a diagram that it names, in the place it names"],
      ["a line on where images are kept is no permission", "An instruction that only says where images or their sources are kept is not permission"],
      ["a project can permit diagrams in advance", 'One such as "Add a diagram where it helps the reader." is permission'],
      ["no permission, no draw.io or a failed export leaves a reported gap", "Without permission, draw no diagram in any format. Do the same when a draw.io diagram cannot be made, because a prerequisite of the diagram procedure is missing or its export fails"],
      ["a project that names a format also permits the drawing", 'An instruction to use a named format for diagrams, such as "Use Mermaid for diagrams in public documentation", settles the format and also gives the permission'],
      ["permission for another image is none for a diagram", "Permission for another kind of image, such as a hero image on every page, does not cover a diagram"],
      ["the permission has its place named", "The image permission under Asset and quote integrity still applies, whatever the format"],
      ["a diagram without a provider", "Provider assets are a prerequisite only for a diagram that shows that provider"],
      ["requested Mermaid without draw.io", "a code block that was asked for needs no draw.io"],
      ["an existing diagram stays", "Leave an existing diagram in its format unless the request asks to convert or replace it"],
    ]);
    const integrity = fold(partOf(REF, "### Asset and quote integrity"));
    expect(integrity).toContain("With permission, make a diagram as Diagrams in public guides and articles says and any other image with the host's image capability, inside the authorized destination.");
    expect(integrity).not.toContain("With permission, use the host's image capability");
  });

  test("the version rule stands before the task guide section, in the accepted words", () => {
    expect(quoted(VERSIONS)).toContain("newest stable release");
    expect(fold(raw(REF))).toContain(fold(quoted(VERSIONS)));
    expect(raw(REF)).toContain(`\n\n## Write a task guide\n`);
    expect(raw(REF).indexOf("\n## ", raw(REF).indexOf(VERSIONS))).toBe(raw(REF).indexOf("\n## Write a task guide\n"));
    states(fold(partOf(REF, VERSIONS)), [
      ["an older version needs a reason", "Use an older version only for a stated reason"],
      ["a failed lookup falls back or leaves the example out", "If the lookup fails, use the version the project's own files use, or leave the example out and report the gap"],
      ["protected copy and past releases are reported, not changed", "Report an outdated version in protected copy or in text about a past release, and do not change it"],
      ["the product's pending release needs no line", "The product's own pending release gets no version line"],
      ["a partial run says what ran", "When only part of the example ran, the line names that part, as in `run (local npm steps only)`"],
      ["a task and a shipping edit each have a place for the lines", "in its `Evidence:` text. A shipping edit has no task, so it puts them in the message of the commit"],
    ]);
  });

  test("the writer hands the version lines to the editor and the owner", () => {
    expect(fold(partOf(REF, "## Independent edit"))).toContain("Add the version lines and the request or instruction behind any diagram code block.");
    expect(fold(partOf(REF, "## Handoff"))).toContain("the version lines that Versions in published examples asks for");
  });

  test("the editor checks both rules without judging what it cannot see or look up", () => {
    states(fold(raw(EDITOR)), [
      ["public documentation only", "apply only to public documentation, which is an article, guide, reference page or README written for the people who use the product. Never apply them to an internal document"],
      ["an unrequested code block", "a new or replaced diagram in a code block that the supplied request or instruction does not ask for is an `other` entry"],
      ["a README may use any format", "Outside a README, a new or replaced diagram in a code block"],
      ["a corrected label is no replacement", "A corrected label or step is neither new nor replaced"],
      ["icons and outlines", "a component without an icon or a named platform without an outline is an `other` entry too, but only when you could view the image"],
      ["an image that was not viewed", "One you could not view is `unverified image`, as above"],
      ["a missing or different version line", "compare the version line with the example and report a missing or different one under `Exceptions`"],
      ["no judgement on the newest version", "Say nothing about whether a version is the newest, because you cannot look one up"],
      ["the product's pending release", "Ask for no version line for the product's own pending release"],
      ["the verdict", "An `other` entry or exception from this paragraph makes the verdict `Needs revision`"],
    ]);
  });

  test("every route points to its rules in blog.md and takes nothing else from it", () => {
    const row = (name: string) => raw("plugins/vh-adlc/references/lifecycle.md").split("\n").find((line) => line.startsWith(`| ${name} |`)) ?? "";
    const section = (skill: string) => fold(partOf(`plugins/vh-adlc/skills/${skill}/SKILL.md`, "## Documentation impact"));
    const both = "follow the diagram and version rules in `references/blog.md` (Diagrams in public guides and articles, with the image permission under Asset and quote integrity; Versions in published examples)";
    const only = "Only those rules apply, not the article workflow around them.";
    for (const text of [row("Documentation or a convention"), fold(raw("plugins/vh-adlc/references/docs-impact.md"))]) {
      expect(text).toContain(both);
      expect(text).toContain(only);
    }
    expect(row("Bootstrap or onboarding")).toContain(`For a public guide, article or reference page, ${both}; for a README, follow only its version rule. ${only}`);
    for (const [skill, writer] of [["vh-adlc-implement", "a task"], ["vh-adlc-ship", "a shipping edit"]] as const) {
      expect(section(skill)).toContain(`With or without declared documentation roots, ${writer} that writes public documentation ${both.replace("follow ", "follows ")}`);
      expect(section(skill)).toContain(only);
    }
    const diagram = fold(raw("plugins/vh-adlc/references/diagram.md"));
    expect(diagram).toContain("`references/blog.md` (Diagrams in public guides and articles, with the image permission under Asset and quote integrity) decides when a page gets a diagram and in which format; only those rules apply here, not the article workflow around them");
    expect(diagram).toContain("A small flow, a sequence or a CI handoff follows the same icon and outline rules below, with no provider asset when it shows no provider");
  });

  test("no other plugin file repeats a sentence of either rule", () => {
    const sentences = [DIAGRAMS, VERSIONS].flatMap((heading) => fold(quoted(heading)).split(/(?<=\.) /)).filter((sentence) => sentence.length > 60);
    expect(sentences.length).toBeGreaterThan(15);
    const files = [...new Bun.Glob("**/*.md").scanSync({ cwd: pkg })].filter((path) => path !== "references/blog.md");
    expect(files.length).toBeGreaterThan(50);
    expect(files.flatMap((path) => { const text = read(path); return sentences.filter((sentence) => text.includes(sentence)).map((sentence) => `${path}: ${sentence}`); })).toEqual([]);
  });

  test("the implementation reviewer compares version lines and only informs", () => {
    states(fold(partOf("plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md", "## An implementation review")), [
      ["both places where the lines can be", "look in the feature document's `Evidence:` text and in the messages of the reviewed commits"],
      ["a missing or different line", "Compare each version in a new or changed example with the lines given there for that file, and report a missing or different one"],
      ["the product's pending release", "The product's own pending release needs no line"],
      ["an unexplained code block is unverified", "without a request or instruction named there as unverified, not as a breach"],
      ["findings outside the criteria", "Both are `should-fix` findings outside the criteria: they inform the owner and send nothing back"],
      ["no lookup", "Do not look versions up"],
    ]);
  });

  test("the user guide explains both rules and the older spec points to them", () => {
    states(fold(partOf("docs/user-guides/workflows.md", "## Articles and promotion")), [
      ["the default format", "A new diagram in a public guide or article is a draw.io diagram"],
      ["how to keep Mermaid", "To keep Mermaid, say so in your request or in your project's own instructions"],
      ["how to ask for diagrams in advance", 'To get diagrams without asking each time, write for example "Add a diagram where it helps the reader." in those instructions; a line that only says where images are kept is not permission'],
      ["when a diagram is missing", "Without permission for images, or when draw.io cannot run, the handoff reports the missing diagram"],
      ["what a line on the format or on other images permits", "Such a line also gives the permission to draw them. Permission for another kind of image, such as a hero image, does not"],
      ["Mermaid without draw.io", "Mermaid that you ask for needs no draw.io"],
      ["the version lines", "one `Version:` line for each version, with its source, the date and whether the example ran"],
      ["an older version", "An older version comes with a reason"],
    ]);
    expect(fold(partOf("docs/user-guides/workflows.md", "## Architecture diagrams"))).toContain("A diagram that shows a provider also needs that provider's shape assets");
    const context = fold(partOf("docs/specs/blog-visual-reading.md", "## Context"));
    expect(context).toContain("[public guide standards](public-guide-standards.md)");
    expect(context).toContain("\"With permission it uses the host's image capability inside the authorized destination\"");
  });
});

// docs/specs/feature-guides.md: every guide is written and edited in docs mode; articles keep their rules (AC-06).
describe("docs mode", () => {
  const states = (text: string, rules: [string, string][]) => { for (const [name, rule] of rules) expect(text, name).toContain(rule); };

  test("covers every guide request and leaves the article rules out", () => {
    const rule = fold(partOf(REF, "## Write a task guide"));
    states(rule, [
      ["every request", "Write every guide, tutorial or reference page in docs mode, whether the request comes from the owner or from a feature's `Guide:` line, and whatever the loop settings say."],
      ["what stays of the reading experience", "From Compose the reading experience, only Asset and quote integrity, Diagrams in public guides and articles, Presentation inputs and Rendering checks apply."],
      ["no decoration", "A guide needs no picture or pull quote to break up its prose, has no `No-visual exception:` line, and shows an image only where it helps the reader do or check a step."],
      ["text and images in one request", "The three revision kinds do not apply. One request may extend a guide with text and images together."],
      ["the rest is kept", "Everything the request does not touch stays as it was, and a review-only request changes no file."],
      ["the sources", "The sources are the accepted spec, the code and the running product."],
      ["the voice", "The voice follows the project's existing guides and its instructions. The text has no personal experience and no pull quotes."],
      ["a pending release", "Treat a release that is not out yet as Write and check says for a launch draft. The handoff lists the steps and values that wait for it."],
      ["the editor is told", "Give the editor the line `Mode: docs`."],
      ["later changes find the page", "give a new page the `covers` metadata that `references/docs-impact.md` reads"],
    ]);
    expect(fold(partOf(REF, "## Independent edit"))).toContain("In docs mode, put `Mode: docs` on a line of its own.");
    expect(fold(partOf(REF, "## Handoff"))).toContain("Every new article, guide in docs mode and presentation revision handoff has this line");
  });

  test("the skill names the mode, and the article sentences stay for articles", () => {
    const skill = fold(raw(SKILL));
    states(skill, [
      ["the mode", "Write a guide, tutorial or reference page in docs mode, as Write a task guide in `references/blog.md` says."],
      ["articles only", "In docs mode the visual reading pass, the three revision kinds and the handoff's line for each placed treatment do not apply."],
      ["articles keep the pass", "For a new long-form article, complete the visual reading pass"],
    ]);
  });

  test("the editor drops three labels only when the writer names the mode", () => {
    const editor = fold(raw(EDITOR));
    states(editor, [
      ["the switch", "When the writer's inputs hold the line `Mode: docs`, the candidate is a guide, tutorial or reference page. Do not use the labels `no body treatment`, `unbroken prose` and `invalid exception` for it."],
      ["everything else applies", "Every other check applies, the task guide checks below included."],
      ["articles as before", "Without that line, use all labels."],
      ["the article rule stays", "long-form articles without a treatment inside the body, `no body treatment`"],
    ]);
  });
});
