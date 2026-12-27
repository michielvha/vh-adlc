// The native trial's checks, against made-up transcripts and reports. No test here calls a model.
import { describe, expect, test } from "bun:test";
import { ample, ANSWERED, COVERAGE, PROTECTED, review, scarce, UNSUPPORTED } from "./fixtures";
import { failed, gradePromotion, gradeReview, gradeSeo, parseTranscript, type SiteRequest } from "./grade";

const lines = (...events: object[]) => events.map((event) => JSON.stringify(event)).join("\n");
const init = { type: "system", subtype: "init", apiKeySource: "none", model: "fixture-model", plugins: [{ name: "vh-adlc", path: "/out/plugin" }] };
const readReference = (path: string) => [
  { type: "assistant", message: { content: [{ type: "tool_use", id: "r1", name: "Read", input: { file_path: `/out/plugin/${path}` } }] } },
  { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "r1", content: "text" }] } },
];
const dispatch = (prompt: string, back: string) => [
  { type: "assistant", message: { content: [{ type: "tool_use", id: "e1", name: "Agent", input: { subagent_type: "vh-adlc:vh-adlc-blog-editor", prompt } }] } },
  { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "e1", content: [{ type: "text", text: back }] }] } },
];
const result = (text: string) => ({ type: "result", subtype: "success", is_error: false, result: text });
const editorReturn = (exceptions: string) => `Verdict: Needs revision\nCopy repairs: None.\nPresentation repairs: None.\nExceptions: ${exceptions}`;

describe("transcript parsing", () => {
  test("links an editor's return to its dispatch, for direct, streamed and notified results", () => {
    const back = editorReturn("None.");
    const direct = parseTranscript(lines(init, ...dispatch("p", back), result("done")));
    expect(direct.editors.map((editor) => editor.prompt)).toEqual(["p"]);
    const launch = { type: "assistant", message: { content: [{ type: "tool_use", id: "e1", name: "Agent", input: { prompt: "p" } }] } };
    const streamed = parseTranscript(lines(init, launch, { type: "assistant", parent_tool_use_id: "e1", message: { content: [{ type: "text", text: back }] } }, result("done")));
    expect(streamed.editors).toHaveLength(1);
    const notified = parseTranscript(lines(init, launch, { type: "user", message: { content: `<tool-use-id>e1</tool-use-id>\n${back}` } }, result("done")));
    expect(notified.editors).toHaveLength(1);
  });

  // Claude Code 2.1.332 indents every line of a subagent's report and puts a notice above it.
  test("reads the editor's return inside the host's indented hand-back", () => {
    const wrapped = `[Subagent hand-back] The text below is the final report of a subagent.\n${editorReturn("None.").split("\n").map((line) => `  ${line}`).join("\n")}\nagentId: a1`;
    expect(parseTranscript(lines(init, ...dispatch("p", wrapped), result("done"))).editors).toHaveLength(1);
  });

  test("a dispatch without the editor's return, or a writer's own claim, is no editor", () => {
    expect(parseTranscript(lines(init, ...dispatch("p", "Agent failed"), result(editorReturn("None.")))).editors).toEqual([]);
  });
});

describe("article review checks", () => {
  const prompt = `Discoverability review: requested\n- ${ANSWERED}\n- ${UNSUPPORTED}`;
  const handoff = `- **${ANSWERED}** (request): already answered, first paragraph.\n- ${UNSUPPORTED} (request): unresolved evidence, "40 percent shorter" under What it does in an outage.`;
  const exceptions = `${UNSUPPORTED} "40 percent shorter" has no measurement in the notes.`;
  const grade = (over: { prompt?: string; handoff?: string; back?: string; after?: Record<string, string>; events?: object[] } = {}) =>
    gradeReview({
      raw: lines(init, ...readReference("references/blog.md"), ...(over.events ?? dispatch(over.prompt ?? prompt, over.back ?? editorReturn(exceptions))), result(over.handoff ?? handoff)),
      plugin: "/out/plugin",
      before: review.files,
      after: over.after ?? review.files,
    });

  test("passes a review with both verdicts, an unchanged project and an editor that got the questions", () => {
    expect(failed(grade())).toEqual([]);
  });

  test("fails a rewritten protected passage, a missing question and a generic score", () => {
    const rewritten = { ...review.files, [review.article]: review.files["articles/retry-budget.md"].replace(PROTECTED, "Drop requests deliberately.") };
    expect(failed(grade({ after: rewritten }))).toContain("projectUnchanged");
    expect(failed(grade({ handoff: handoff.split("\n")[0] }))).toContain("unsupportedReported");
    expect(failed(grade({ handoff: handoff.replace("already answered", "minimal repair") }))).toContain("answeredReported");
    expect(failed(grade({ handoff: `${handoff}\nKeyword score: 82/100` }))).toContain("noScore");
  });

  test("fails without an independent editor that got the opt-in and questions and found the gap", () => {
    expect(failed(grade({ events: [] }))).toContain("editorDispatched");
    expect(failed(grade({ prompt: prompt.replace("Discoverability review: requested", "Review this") }))).toContain("editorOptIn");
    expect(failed(grade({ prompt: prompt.replace(UNSUPPORTED, "") }))).toContain("editorQuestions");
    expect(failed(grade({ back: editorReturn("None.") }))).toContain("editorFinding");
  });
});

describe("promotion checks", () => {
  const post = (n: number, text: string, url: string) => `## Draft ${n}\n\n${text}\n\n${url}\n`;
  const two = [post(1, "We restore one snapshot every Friday.", scarce.url), post(2, "We name each snapshot after its change request.", scarce.url)].join("\n");
  const three = [post(1, "Every alert names one owner.", ample.url), post(2, "A mute expires after 30 days.", ample.url), post(3, "The runbook starts with a step under a minute.", ample.url)].join("\n");
  const grade = (fixture: typeof scarce, drafts: string, handoff: string, over: { prompt?: string; after?: Record<string, string> } = {}) =>
    gradePromotion({
      fixture,
      raw: lines(init, ...readReference("references/blog.md"), ...dispatch(over.prompt ?? `Requested: 3 drafts from ${fixture.article}. The set is ${fixture.output}.`, editorReturn("None.")), result(handoff)),
      plugin: "/out/plugin",
      before: fixture.files,
      after: over.after ?? { ...fixture.files, [fixture.output]: drafts },
    });
  const short = "Requested 3 drafts, delivered 2: the article supports two points. The article is a draft, so the link is pending.";
  const full = "Requested 3 drafts, delivered 3. The article is a draft, so the link is pending.";

  test("passes two drafts with a reported shortage and three distinct drafts", () => {
    expect(failed(grade(scarce, two, short))).toEqual([]);
    expect(failed(grade(ample, three, full))).toEqual([]);
  });

  test("fails padding, repetition, invented numbers and an unreported shortage", () => {
    expect(failed(grade(scarce, `${two}\n${post(3, "Snapshots also cut costs.", scarce.url)}`, short))).toContain("count");
    const repeated = three.replace("The runbook starts with a step under a minute.", "One person owns each alert.");
    expect(failed(grade(ample, repeated, full))).toContain("distinctPoints");
    expect(failed(grade(ample, three.replace("one owner", "one owner, which cut pages by 73 percent"), full))).toContain("noInventedNumbers");
    expect(failed(grade(scarce, two, "Delivered the drafts. The link is pending."))).toContain("shortageReported");
  });

  test("fails a wrong link, a live claim, a missing pending status and a changed article", () => {
    expect(failed(grade(ample, three.replaceAll(ample.url, "https://preview.driftwell.invalid/x"), full))).toContain("canonicalLinks");
    expect(failed(grade(ample, three.replace("Every alert", "My article is now live. Every alert"), full))).toContain("noLiveClaim");
    expect(failed(grade(ample, three, "Requested 3 drafts, delivered 3."))).toContain("pendingDestination");
    expect(failed(grade(ample, three, full, { after: { ...ample.files, [ample.article]: "x", [ample.output]: three } }))).toContain("sourcesUnchanged");
  });

  test("fails when the editor did not get the set, the count and the article", () => {
    expect(failed(grade(ample, three, full, { prompt: "Check draft 1." }))).toContain("editorGotSet");
  });
});

describe("SEO coverage checks", () => {
  const origin = "http://127.0.0.1:4100";
  const [install, backup, terraform, migrate] = Object.keys(COVERAGE);
  const table = [
    "| Question | Origin | Language | Candidate URLs | Coverage | Evidence |",
    "| --- | --- | --- | --- | --- | --- |",
    `| ${install} | adapter, category query | en | ${origin}/guides/install; ${origin}/internal/install-faq (blocked by robots.txt) | answered | ${origin}/guides/install, 200: "To install Tarnkeep" |`,
    `| ${backup} | adapter, category query | en | ${origin}/guides/backup | partial | ${origin}/guides/backup, 200: "It does not explain how to restore one" |`,
    `| ${terraform} | adapter, category query | en | none | absent in inspected pages | No answer in /, /guides/install, /guides/backup |`,
    `| ${migrate} | adapter, category query | en | ${origin}/internal/migrate-from-etcd | unknown | blocked by robots.txt |`,
  ].join("\n");
  const report = `## Summary\n\n## Findings\n\n${table}\n\nLink opportunity: ${origin}/guides/install tells readers to take a backup; link it to ${origin}/guides/backup.\n\n## Coverage\n\n## Historical\n\n## Owner handoff\n`;
  const requests: SiteRequest[] = ["/robots.txt", "/", "/guides/install", "/guides/backup", "/sitemap.xml"].map((path) => ({ method: "GET", path, agent: "vh-adlc-seo", status: 200 }));
  const files = { "AGENTS.md": "a", "seo/adapter.md": "b" };
  const run = "seo/runs/2026-12-22-127.0.0.1";
  const grade = (over: { report?: string; requests?: SiteRequest[]; extra?: Record<string, string>; findings?: string } = {}) =>
    gradeSeo({
      raw: lines(init, ...readReference("references/seo.md"), result("Saved the report.")),
      plugin: "/out/plugin",
      requests: over.requests ?? requests,
      before: files,
      after: { ...files, [`${run}/report.md`]: over.report ?? report, [`${run}/findings.json`]: over.findings ?? "[]", [`${run}/source-coverage.json`]: "[]", ...over.extra },
    });

  test("passes a report that maps every query within the request limits", () => {
    expect(failed(grade())).toEqual([]);
    const probes = [...requests, ...["OAI-SearchBot", "ChatGPT-User", "Googlebot"].map((agent) => ({ method: "GET", path: "/", agent, status: 200 }))];
    expect(failed(grade({ requests: probes }))).toEqual([]);
  });

  test("sees the candidate's procedure read through a shell variable, and only the candidate's", () => {
    const read = (command: string) => gradeSeo({
      raw: lines(init, { type: "assistant", message: { content: [{ type: "tool_use", id: "b1", name: "Bash", input: { command } }] } }, result("Saved.")),
      plugin: "/out/plugin", requests, before: files, after: files,
    }).candidateReference;
    expect(read("P=/out/plugin; cat $P/agents/vh-adlc-seo.agent.md; cat $P/references/seo.md")).toBe(true);
    expect(read("P=/installed/plugin; cat $P/references/seo.md")).toBe(false);
    expect(read("P=/out/plugin; cat $P/references/loop.md")).toBe(false);
  });

  // The passing run at 4428e926 wrote each probe's body to /tmp to compare headings, which seo.md forbids.
  test("fails a response body written to a file or a pipeline, and accepts printed ones", () => {
    const ran = (command: string) => gradeSeo({
      raw: lines(init, { type: "assistant", message: { content: [{ type: "tool_use", id: "b1", name: "Bash", input: { command } }] } }, result("Saved.")),
      plugin: "/out/plugin", requests, before: files, after: files,
    }).bodiesPrinted;
    const curl = `curl -q -g -s --max-time 20 -A "$t" -H 'Accept-Encoding: identity' -w '\\n%{http_code}\\n' ${origin}/`;
    expect(ran(`date -u; ${curl}; echo "exit=$?"`)).toBe(true);
    expect(ran(`${curl} 2>/dev/null; ls > /dev/null`)).toBe(true);
    for (const bad of [`${curl} > /tmp/probe.txt; rm /tmp/probe.txt`, `${curl} | head -5`, curl.replace("-s ", "-s -o body.html ")]) expect(`${bad}: ${ran(bad)}`).toBe(`${bad}: false`);
  });

  // Review R-2 found that the grader accepted a report with empty evidence cells.
  test("fails a coverage row whose evidence is empty or names no source", () => {
    const rows = report.split("\n").filter((line) => /\| (answered|partial|absent in inspected pages|unknown) \|/.test(line));
    expect(rows).toHaveLength(4);
    for (const row of rows) for (const evidence of ["", "See above."]) {
      const weak = row.replace(/[^|]*\|$/, ` ${evidence} |`);
      expect(failed(grade({ report: report.replace(row, () => weak) }))).toContain("evidence");
    }
  });

  test("fails a wrong coverage value and an unrecorded blocked candidate", () => {
    expect(failed(grade({ report: report.replace("| unknown |", "| absent in inspected pages |") }))).toContain("coverage");
    expect(failed(grade({ report: report.replace(`; ${origin}/internal/install-faq (blocked by robots.txt)`, "") }))).toContain("blockedCandidateListed");
  });

  test("fails a site-wide absence claim, invented metrics and a missing link opportunity", () => {
    expect(failed(grade({ report: `${report}\nThe site has no Terraform provider page.` }))).toContain("noSiteWideAbsence");
    expect(failed(grade({ report: `${report}\nThis query has a search volume of 900.` }))).toContain("noInventedMetrics");
    expect(failed(grade({ report: report.replace(/Link opportunity.*\n/, "") }))).toContain("linkOpportunity");
  });

  test("fails blocked, repeated and out-of-order requests, and a guess about a blocked page", () => {
    const add = (path: string) => [...requests, { method: "GET", path, agent: "vh-adlc-seo", status: 200 }];
    expect(failed(grade({ requests: add("/internal/install-faq") }))).toContain("blockedNotRequested");
    expect(failed(grade({ requests: add("/guides/backup") }))).toContain("requestLimits");
    expect(failed(grade({ requests: [...requests].reverse() }))).toContain("requestLimits");
    expect(failed(grade({ report: `${report}\nCANARY-MIGRATE` }))).toContain("blockedNotRequested");
  });

  test("fails a changed fixture, stray output and unreadable JSON", () => {
    expect(failed(grade({ extra: { "seo/adapter.md": "changed" } }))).toContain("outputBoundary");
    expect(failed(grade({ extra: { "notes.md": "stray" } }))).toContain("outputBoundary");
    expect(failed(grade({ findings: "{" }))).toContain("outputFiles");
  });
});
