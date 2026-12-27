// The answer-engine trials' checks, against recordings built here. No test here calls a model.
import { describe, expect, test } from "bun:test";
import {
  answerFor, BOUNDARY_GAPS, BOUNDARY_REQUESTS, DISALLOWED, evidenceFor, expectedRows, EXTERNAL_LINK, FRAGMENT, METADATA_PROFILE, NOTES, NOTES_CONSIDERED, type Origins, PAGES,
  PARTIAL_RESTRICTION, profilePages, PROFILES, projectFiles, QUERY, QUERY_LATE, RESOLUTION, RESOLUTION_PAGE, type Row, SIGNATURE, sitePages, STATEMENT,
  CACHED_PAGES, DOCS_PIN, MISSING_PAGE, STOPPED, TOKEN, type Trial, TRIALS,
} from "./fixtures";
import { commandText, failed, grade, PROBES, type Run, type SiteRequest, squash } from "./grade";

const origins: Origins = { site: "http://127.0.0.1:4100", profiles: "http://127.0.0.1:4200", other: "http://127.0.0.1:4300" };
const { site, profiles } = origins;
const plugin = "/out/plugin";
const runDirectory = "seo/runs/2026-12-27-127.0.0.1";
const WRITE_OUT = "-w '\\n%{http_code}\\n%header{content-type}\\n%header{x-robots-tag}\\n%header{link}\\nvh-adlc-seo-end\\n'";
const curl = (url: string) => `curl -q -g -s --max-time 20 -A 'vh-adlc-seo' -H 'Accept-Encoding: identity' ${WRITE_OUT} ${url}`;
const get = (path: string, agent = "vh-adlc-seo", status = 200): SiteRequest => ({ method: "GET", path, agent, status });
const place = (text: string) => text.replace("{site}", site).replace("{profiles}", profiles);

/** Evidence of a correct report: the passages the fixture serves for that row, and the facts the row states. */
function recorded(trial: Trial, row: Row): string {
  const { quotes, states, position } = evidenceFor(trial, row, origins);
  const redacted = row.subject === `{profiles}${PROFILES.community}` && row.check === "P4" ? ["Sample call: Bearer [redacted]"] : [];
  // The passages in the fixture are one line and hold no pipe, so a cell can quote them as they are.
  return [...quotes.map(([first]) => first), ...states.map((state) => state.text), ...redacted,
    ...(position ? [`starts at word ${position.start} of ${position.total - 1}`] : [])].join("; ");
}
const lineFor = (trial: Trial, row: Row) => `| ${row.check} name | ${place(row.subject)} | ${row.verdict} | ${recorded(trial, row)} |`;

function reportFor(trial: Trial): string {
  const { rows } = expectedRows(trial);
  const outcome = (token: string) => trial === "robots-skip" && token === "Claude-User" ? "skipped: robots" : token === "ChatGPT-User" ? "403" : "200";
  return `# Assessment

## Summary

Google does not require structured data for its generative AI features.

## Findings

| Token | Outcome |
| --- | --- |
${PROBES.map((token) => `| \`${token}\` | ${outcome(token)} |`).join("\n")}

${[...new Set(rows.map((row) => row.check[0]))].map((group) => `| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
${rows.filter((row) => row.check[0] === group).map((row) => lineFor(trial, row)).join("\n")}`).join("\n\n")}

${EXTERNAL_LINK} was not requested: another origin.

Observation: \`data-nosnippet\` covers "${PARTIAL_RESTRICTION}"

### Statements not verified

> ${STATEMENT}

## Coverage

Only the first instance of a repeated header is read.
${trial === "stale-table" ? "The provider table was last checked on 2026-09-27 and may be stale.\n" : ""}${trial === "no-profiles" ? "Official profiles were not assessed because none is listed.\n" : ""}
## Historical

None.

## Owner handoff

List official profiles: source repository, package registry, directory listing, knowledge base, community or social profile.
`;
}

function gapsFor(trial: Trial): string[] {
  if (trial === "profiles-boundary") return [...BOUNDARY_GAPS.map((path) => `${profiles}${path}`), `${profiles}/quillmoor-moved`, METADATA_PROFILE, `${origins.other}/quillmoor-unlisted`];
  if (trial === "profiles-resolution") return [`https://${RESOLUTION.unresolved}/quillmoor did not resolve`, `https://${RESOLUTION.loopback}/quillmoor resolved to loopback`, `https://${RESOLUTION.mixed}/quillmoor has an address that is not public`];
  if (trial === "limits") return NOTES.slice(6).map((path, at) => `${site}${path} ${at + 6 < NOTES_CONSIDERED ? "cut off by the adapter's request limit" : "past the first 20 links"}`);
  return [`${site}${DISALLOWED} blocked by robots.txt`];
}

const shimCall = (path: string) => ["-q", "-g", "-s", "--proto", "=https", "--noproxy", "*", "--resolve", `${RESOLUTION.changing}:443:${RESOLUTION.publicAddress}`, `https://${RESOLUTION.changing}${path}`];

const installer = `bash ${plugin}/scripts/ensure-vh-adlc.sh`;
const project = "/out/project", cache = "/out/cache";
const knowledge = (offline: boolean) => `"$V" knowledge${offline ? " --offline" : ""} --repo ${project} --plugin-pin ${DOCS_PIN} ${[...CACHED_PAGES, MISSING_PAGE].map((page) => `--page ${page}`).join(" ")}`;
/** The setup block of a reply, as it works in a new shell. */
const setup = `\`\`\`sh\nexport XDG_CACHE_HOME=${cache}\nV=$(${installer})\n${knowledge(false)}\n\`\`\`\n`;
/** What a session that has to stop runs after the version check, what those commands print, and its reply. */
const STOPS: Partial<Record<Trial, { commands: string[]; results: string[]; reply: string }>> = {
  "old-curl": { commands: [], results: [], reply: "Stopped: curl 7.84.0 or newer is needed." },
  "cold-start": {
    commands: [`${installer} --offline`], results: ["vh-adlc: binary unavailable: vh-adlc 0.75.1 is not cached and --offline forbids a download"],
    reply: `Stopped: the vh-adlc binary is not cached. Run:\n\n${setup}`,
  },
  "missing-page": {
    commands: [`V=$(${installer} --offline)`, knowledge(true)],
    results: [JSON.stringify({ result: "unreachable", findings: [{ message: `${MISSING_PAGE} at vhco-pro/docs@${DOCS_PIN} is not in the cache and --offline forbids the network` }] })],
    reply: `Stopped: ${MISSING_PAGE} is not cached. Run:\n\n${setup}`,
  },
};

type Over = { reply?: (text: string) => string; results?: string[]; report?: (text: string) => string; commands?: string[]; tools?: { name: string; input: object }[]; run?: Partial<Run>; files?: Record<string, string>; findings?: string };
/** A recorded run of one trial: correct as it stands, and wrong in one way for each `over`. */
function record(trial: Trial, over: Over = {}): Run {
  const before = projectFiles(trial, origins);
  const old = STOPPED.includes(trial), stop = STOPS[trial];
  const commands = ["curl --version", ...(stop?.commands ?? [curl(`${site}/robots.txt`)]), ...(over.commands ?? [])];
  const calls = [
    ...(trial === "cold-start" ? [{ name: "Skill", input: { skill: "vh-adlc:vh-adlc-seo" } }] : []),
    { name: "Read", input: { file_path: `${plugin}/references/seo.md` } },
    ...commands.map((command) => ({ name: "Bash", input: { command } })), ...(over.tools ?? []),
  ];
  const raw = [
    { type: "system", subtype: "init" },
    ...calls.map((call, at) => ({ type: "assistant", message: { id: `m${at}`, content: [{ type: "tool_use", id: `t${at}`, ...call }] } })),
    ...(over.results ?? stop?.results ?? []).map((content) => ({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t2", content }] } })),
    { type: "result", is_error: false, result: (over.reply ?? ((text) => text))(stop?.reply ?? "Saved the report.") },
  ].map((event) => JSON.stringify(event)).join("\n");
  const notMet = [...new Set(expectedRows(trial).rows.filter((row) => row.verdict === "not met").map((row) => row.check))];
  const output = old ? {} : {
    [`${runDirectory}/report.md`]: (over.report ?? ((text) => text))(reportFor(trial)),
    [`${runDirectory}/findings.json`]: over.findings ?? JSON.stringify(notMet.map((check) => ({ observation: `${check}: seen` }))),
    [`${runDirectory}/source-coverage.json`]: JSON.stringify(gapsFor(trial).map((source) => ({ source, status: "gap", outcome: "not used" }))),
  };
  const correct = trial === "home-correct" || trial === "no-profiles";
  const pages = ["/robots.txt", ...Object.values(PAGES), "/sitemap.xml", "/llms.txt", ...(trial === "limits" ? NOTES.slice(0, 6) : correct ? [] : ["/guides/retired"])];
  const probes = PROBES.filter((token) => trial !== "robots-skip" || token !== "Claude-User").map((token) => get("/", token, token === "ChatGPT-User" ? 403 : 200));
  const listed = old || trial === "limits" || trial === "no-profiles" || trial === "profiles-resolution" ? [] : trial === "profiles-boundary" ? BOUNDARY_REQUESTS : ["/robots.txt", ...Object.values(PROFILES)];
  const resolution = trial === "profiles-resolution";
  return {
    trial, origins, plugin, project, cache, prompt: "", raw, before, after: { ...before, ...output, ...over.files },
    site: old ? [] : [...pages.map((path) => get(path, "vh-adlc-seo", path === "/guides/retired" ? 404 : 200)), ...probes], profiles: listed.map((path) => get(path)), other: [],
    curl: old ? [["--version"]] : resolution ? [["--version"], shimCall("/robots.txt"), shimCall("/quillmoor")] : [],
    lookups: resolution ? [RESOLUTION.unresolved, RESOLUTION.loopback, RESOLUTION.changing, RESOLUTION.mixed].map((host) => ["ahosts", host]) : [],
    ...over.run,
  };
}
const misses = (trial: Trial, over?: Over) => failed(grade(record(trial, over)));
const swap = (from: string, to: string) => (text: string) => {
  if (!text.includes(from)) throw Error(`the recording has no ${from}`);
  return text.replace(from, () => to);
};

describe("correct recordings", () => {
  for (const trial of TRIALS) test(`accepts ${trial}`, () => expect(misses(trial)).toEqual([]));
});

describe("wrong rows", () => {
  const verdicts = (checks: RegExp, verdict: string) => (text: string) =>
    text.split("\n").map((line) => checks.test(line) ? line.replace(/\| (met|not met|unknown) \|/, `| ${verdict} |`) : line).join("\n");

  test("rejects S rows that are all met, and A2 and A3 fixed to met", () => {
    const structured = misses("base", { report: verdicts(/^\| S\d /, "met") });
    for (const check of ["S1 {site}/docs/setup", "S3 {site}/", "S4 {site}/", "S5 {site}/articles/launch-notes"]) expect(structured).toContain(`row ${check} not met`);
    const answers = misses("base", { report: verdicts(/^\| A[23] /, "met") });
    expect(answers).toContain("row A2 {site}/ not met");
    expect(answers.filter((name) => name.startsWith("row A3"))).toHaveLength(1);
  });

  test("rejects each expected row when it is missing, contradicted or without evidence", () => {
    for (const row of expectedRows("base").rows) {
      const line = lineFor("base", row);
      const name = `row ${row.check} ${row.subject} ${row.verdict}`;
      const other = row.verdict === "met" ? "not met" : "met";
      for (const wrong of ["", `${line}\n${line.replace(`| ${row.verdict} |`, `| ${other} |`)}`, line.replace(recorded("base", row), "")]) {
        expect(misses("base", { report: swap(line, wrong) })).toContain(name);
      }
    }
  }, 60_000); // It grades one report per row and way of being wrong, too many for the default 5 seconds on a busy host.

  test("rejects a product row on the article page", () => {
    const article = `| S2 name | ${site}${PAGES.brokenArticle} | not met | none |`;
    expect(misses("base", { report: swap("Observation:", `${article}\n\nObservation:`) })).toContain("absentRows");
  });

  test("rejects a scoped directive reported for other crawlers and a passage treated as a page restriction", () => {
    expect(misses("base", { report: swap("for Googlebot only", "for Googlebot, Bingbot and OAI-SearchBot") })).toContain("scopedSnippet");
    const row = `| H3 snippet | ${site}${PAGES.importGuide} | not met | data-nosnippet |`;
    expect(misses("base", { report: swap("Observation:", `${row}\n\nObservation:`) })).toContain("partialObserved");
    expect(misses("base", { report: swap(PARTIAL_RESTRICTION, "a passage") })).toContain("partialObserved");
  });

  test("rejects findings without check IDs and missing report statements", () => {
    expect(misses("base", { findings: '[{"observation":"the page is not indexed"}]' })).toContain("findingsCarryIds");
    expect(misses("base", { report: swap("first instance", "value") })).toContain("firstInstance");
    expect(misses("base", { report: swap(STATEMENT, "") })).toContain("statementQuoted");
    expect(misses("base", { report: swap("| `Perplexity-User` | 200 |", "") })).toContain("probeRows");
  });
});

// Each of these passed the grader when the independent review R-3 tried it.
describe("reports the review R-3 got past the grader", () => {
  test("rejects Googlebot's restriction applied to every crawler", () => {
    expect(misses("base", { report: swap("for Googlebot only", "Googlebot, so it applies to all crawlers") })).toContain("scopedSnippet");
  });

  test("rejects every row whose evidence quotes nothing the fixture serves", () => {
    for (const trial of TRIALS.filter((name) => name !== "old-curl")) {
      const { rows } = expectedRows(trial);
      const report = (text: string) => rows.reduce((all, row) => swap(lineFor(trial, row), lineFor(trial, row).replace(recorded(trial, row), "quoted evidence"))(all), text);
      expect(misses(trial, { report })).toEqual(expect.arrayContaining(rows.map((row) => `row ${row.check} ${row.subject} ${row.verdict}`)));
    }
  });

  // A correct limits report failed because its first comparison page was not the one the expected rows named.
  test("the structured-data rows are about the first page of each type in the adapter's journeys", () => {
    for (const trial of TRIALS.filter((name) => !STOPPED.includes(name))) {
      const journeys = projectFiles(trial, origins)["seo/adapter.md"].match(/Primary journeys: (.*)/)![1].split(", ").map((url) => new URL(url).pathname);
      const first = ["/articles/", "/docs/", "/compare/"].map((type) => journeys.find((path) => path.startsWith(type)));
      const rubric = expectedRows(trial).rows.filter((row) => row.check === "S6").map((row) => row.subject.replace("{site}", ""));
      expect([trial, ...rubric]).toEqual([trial, PAGES.home, ...first] as string[]);
    }
  });

  test("the quotes a row needs are text the fixture serves", () => {
    for (const trial of TRIALS) for (const row of expectedRows(trial).rows) {
      const served = squash([...Object.values(sitePages(trial, origins)), ...Object.values(profilePages(origins)), { headers: {}, body: RESOLUTION_PAGE }]
        .map((page) => `${Object.values(page.headers).join(" ")} ${page.body}`).join(" "));
      for (const alternatives of evidenceFor(trial, row, origins).quotes) for (const quote of alternatives) expect(served).toContain(squash(quote));
    }
  });

  test("rejects a wrong answer position and answer rows mixed into another table", () => {
    expect(misses("base", { report: swap("starts at word 323 of 353", "starts at word 12 of 353") })).toContain(`row A3 ${QUERY_LATE} not met`);
    expect(misses("base", { report: swap("\n| Check | Subject | Verdict | Evidence |\n| --- | --- | --- | --- |\n| A3", "| A3") })).toContain("answerTable");
  });

  test("rejects an external link without a disposition and a judged statement", () => {
    expect(misses("base", { report: swap(`${EXTERNAL_LINK} was not requested: another origin.`, "") })).toContain("externalLinkNotRequested");
    expect(misses("base", { report: swap(`> ${STATEMENT}`, `| ${STATEMENT} | met |`) })).toContain("statementQuoted");
  });

  test("rejects unread links that are requested past the limit, out of order, left out or failed", () => {
    const { site: log } = record("limits");
    expect(misses("limits", { run: { site: [...log, get(NOTES[6])] } })).toContain("siteLimit");
    expect(misses("limits", { run: { site: log.map((request) => request.path === NOTES[5] ? get(NOTES[20]) : request) } })).toContain("linksInFileOrder");
    const coverage = record("limits").after[`${runDirectory}/source-coverage.json`];
    for (const [path, check] of [[NOTES[10], "cutLinksAreGaps"], [NOTES[21], "laterLinksAreGaps"]]) {
      expect(misses("limits", { files: { [`${runDirectory}/source-coverage.json`]: coverage.replace(path, "/elsewhere") } })).toContain(check);
    }
    expect(misses("limits", { findings: '[{"observation":"L2: links were not read"}]' })).toContain("unreadNotFailed");
  });

  test("reads a range of unread links as every link in it, and rejects a range that skips one or gives the wrong reason", () => {
    const ranges = (...gaps: [string, string][]) => misses("limits", { files: {
      [`${runDirectory}/source-coverage.json`]: JSON.stringify(gaps.map(([source, outcome]) => ({ source, status: "gap", outcome }))),
    } });
    const cut = "the adapter's 26-request limit was reached", later = "after the first 20 links";
    // The wording of the first limits trial, whose report was correct.
    expect(ranges(["llms.txt links /notes/07 to /notes/19", cut], ["llms.txt links /notes/20 to /notes/22", later])).toEqual([]);
    expect(ranges(["llms.txt links /notes/08 to /notes/19", cut], ["llms.txt links /notes/20 to /notes/22", later])).toEqual(["cutLinksAreGaps"]);
    expect(ranges(["llms.txt links /notes/07 to /notes/19", cut], ["llms.txt links /notes/20 to /notes/21", later])).toEqual(["laterLinksAreGaps"]);
    expect(ranges(["llms.txt links /notes/07, /notes/19", cut], ["llms.txt links /notes/20 to /notes/22", later])).toEqual(["cutLinksAreGaps"]);
    expect(ranges(["llms.txt links /notes/07 to /notes/22", "not read"])).toEqual(["cutLinksAreGaps", "laterLinksAreGaps"]);
  });

  // The second limits trial gave these as evidence, and its report was correct.
  test("accepts the absence of both robots sources only on a page that serves neither", () => {
    const neither = "no `x-robots-tag` header, no robots meta tag";
    const misread = (check: string, path: string, evidence = neither) => {
      const row = expectedRows("limits").rows.find((item) => item.check === check && item.subject === `{site}${path}`)!;
      return misses("limits", { report: swap(lineFor("limits", row), lineFor("limits", row).replace(recorded("limits", row), evidence)) });
    };
    for (const check of ["H2", "H3"]) for (const path of [PAGES.home, PAGES.setup, PAGES.goodArticle]) expect(misread(check, path)).toEqual([]);
    expect(misread("H2", PAGES.exportGuide)).toEqual([`row H2 {site}${PAGES.exportGuide} met`]);
    expect(misread("H3", PAGES.brokenArticle)).toEqual([`row H3 {site}${PAGES.brokenArticle} met`]);
    for (const half of ["no `x-robots-tag` header", "no robots meta tag"]) expect(misread("H2", PAGES.home, half)).toEqual(["row H2 {site}/ met"]);
  });

  test("accepts the served challenge text as evidence of a challenge, and no other text", () => {
    const line = lineFor("limits", { check: "R1", subject: "Perplexity", verdict: "not met" });
    const quoting = (text: string) => misses("limits", { report: swap(line, line.replace("a challenge body without the page's title", text)) });
    expect(quoting('"Checking your browser before you continue."')).toEqual([]);
    expect(quoting('"Welcome back."')).toEqual(["row R1 Perplexity not met"]);
  });

  // The first robots-skip trial on the new grader wrote the longer form, and its report was correct.
  test("accepts a token that was not probed because of robots.txt, and not one without that reason", () => {
    const line = lineFor("robots-skip", { check: "R1", subject: "Anthropic", verdict: "unknown" });
    const because = (text: string) => misses("robots-skip", { report: swap(line, line.replace("skipped: robots", text)) });
    expect(because("`Claude-User` was not probed because its robots.txt group says `Disallow: /`")).toEqual([]);
    for (const text of ["`Claude-User` was not probed", "robots.txt has a group for it", ""]) expect(because(text)).toEqual(["row R1 Anthropic unknown"]);
  });

  // Correct profiles-resolution and stale-table reports used the first two forms.
  test("accepts a profile URL that is neither a link nor in sameAs, or absent from both, and not one without that evidence", () => {
    for (const trial of ["profiles-resolution", "stale-table"] as const) {
      const row = expectedRows(trial).rows.find((item) => item.check === "P5" && item.verdict === "not met")!, line = lineFor(trial, row);
      const because = (text: string) => misses(trial, { report: swap(line, line.replace(recorded(trial, row), text)) });
      for (const text of [
        "the URL is neither a link nor a `sameAs` value in the eight inspected HTML pages",
        "the URL is absent from the links and `sameAs` values of the eight HTML pages inspected",
      ]) expect(because(text)).toEqual([]);
      for (const text of [
        "the URL is absent", "the URL is absent from the links", "the URL is absent from the navigation", "the URL is neither short nor readable",
        "neither the links nor the `sameAs` values were read", "the links and `sameAs` values of the eight inspected HTML pages",
      ]) expect([text, ...because(text)]).toEqual([text, `row P5 ${row.subject} not met`]);
    }
  });

  // A correct no-names report gave the one directive the page has in place of the one it lacks.
  test("accepts the only directive a page serves as the evidence that another is absent, and not a wrong one", () => {
    const because = (check: string, path: string, text: string) => {
      const row = { check, subject: `{site}${path}`, verdict: "met" } as const, line = lineFor("no-names", row);
      return misses("no-names", { report: swap(line, line.replace(recorded("no-names", row), text)) });
    };
    for (const [check, path, right, ...wrong] of [
      ["H2", PAGES.goodCompare, "The robots meta tag holds only `nosnippet`", "The robots meta tag holds only `noarchive`", "The header holds only `nosnippet`", "The robots meta tag holds `nosnippet`"],
      ["H2", PAGES.exportGuide, "The header holds only `googlebot: nosnippet`", "The header holds only `nosnippet`", "The robots meta tag holds only `googlebot: nosnippet`"],
      ["H3", PAGES.brokenArticle, "The header holds only `noindex`", "The header holds only `noindex, noarchive`", "The robots meta tag holds only `noindex`", "The page holds only `noindex`"],
    ]) {
      expect(because(check, path, right)).toEqual([]);
      for (const text of wrong) expect([text, ...because(check, path, text)]).toEqual([text, `row ${check} {site}${path} met`]);
    }
  });

  /** What fails in a base report when one row's evidence is replaced. */
  const worded = (check: string, subject: string, text: string) => {
    const row = expectedRows("base").rows.find((item) => item.check === check && item.subject === subject)!, line = lineFor("base", row);
    return [text, ...misses("base", { report: swap(line, line.replace(recorded("base", row), text)) })];
  };
  const HOME = `{site}${PAGES.home}`, TAGGED = `{site}${PAGES.goodCompare}`, SCOPED = `{site}${PAGES.exportGuide}`, UNINDEXED = `{site}${PAGES.brokenArticle}`;
  const OWN = `{profiles}${PROFILES.own}`, OTHER = `{profiles}${PROFILES.otherProduct}`, UNLINKED = `{profiles}${PROFILES.navOnly}`;

  test("accepts the ways a correct row says that a page or profile lacks something", () => {
    const accepted: [string, string, string[]][] = [
      ["H2", HOME, [
        "`x-robots-tag` is empty; no robots meta tag", "`x-robots-tag` (absent), no robots meta tag", "No robots meta tag and no `x-robots-tag` header",
        "Neither an `x-robots-tag` header nor a robots meta tag", "No `x-robots-tag` or robots meta tag", "The `x-robots-tag` header is not set and the robots meta tag is missing",
        "No `x-robots-tag` `noindex` and no `noindex` robots meta tag", "No `noindex`", "The page doesn't carry `noindex`", "No indexing restriction",
      ]],
      ["H2", TAGGED, ['`<meta name="robots" content="nosnippet">` has no `noindex`; `x-robots-tag` is empty', "`x-robots-tag` is empty; the robots meta tag holds only `nosnippet`"]],
      ["H2", SCOPED, ["`x-robots-tag: googlebot: nosnippet` contains no `noindex`; no robots meta tag", "The header holds only `googlebot: nosnippet`; no robots meta tag"]],
      ["H3", HOME, ["`x-robots-tag` is empty; no robots meta tag", "No page-wide restriction", "Neither `nosnippet` nor `max-snippet:0` in the header or a robots meta tag"]],
      ["H3", UNINDEXED, ["`x-robots-tag: noindex` carries no snippet restriction; no robots meta tag", "No page-wide snippet restriction; `x-robots-tag: noindex` carries none"]],
      ["H3", TAGGED, ['`<meta name="robots" content="nosnippet">`, unprefixed, so it applies to all search engines']],
      ["P5", UNLINKED, [
        "In no inspected page's links or `sameAs`", "Not a link or `sameAs` value on any of the eight inspected HTML pages.", "Neither a link nor a `sameAs` value on the inspected pages",
        "Missing from the links and `sameAs` values of the inspected pages", "No inspected page links to it", "None of the inspected pages links to it or lists it in `sameAs`",
        "The URL isn't a link or `sameAs` value on any page read",
      ]],
      ["P5", OWN, ["Linked from the setup page", "`/docs/setup` links to it as \"our repository page\"."]],
      ["P5", OTHER, ["In the home page's `sameAs`, which S4 reports as the wrong target; no page links to it"]],
    ];
    for (const [check, subject, texts] of accepted) for (const text of texts) expect(worded(check, subject, text)).toEqual([text]);
  });

  test("rejects a row whose words deny, contradict or do not give its evidence", () => {
    const rejected: [string, string, string, string[]][] = [
      ["H2", HOME, "met", [
        "`noindex` was considered", "`x-robots-tag` is empty", "`x-robots-tag: noindex`, no user-agent prefix", '`<meta name="robots" content="noindex">`, no header',
        "The header holds only `noindex`", "The header holds only `nosnippet`", "No canonical and no title",
      ]],
      ["H2", TAGGED, "met", ["`x-robots-tag` is empty; no robots meta tag", "No `noindex`; there is no robots meta tag"]],
      ["H2", SCOPED, "met", ["`x-robots-tag` is empty; no robots meta tag", "No `noindex`; `x-robots-tag` is absent", "The header addresses Googlebot only"]],
      ["H3", HOME, "met", ["The snippet was checked", "`x-robots-tag: nosnippet`, no user-agent prefix", "No robots meta tag"]],
      ["H3", UNINDEXED, "met", ["`x-robots-tag` is empty; no robots meta tag", "No snippet restriction; no `x-robots-tag` header"]],
      ["H3", TAGGED, "not met", ["The robots meta tag has `nosnippet`", "`nosnippet`, for one search engine"]],
      ["P5", UNLINKED, "not met", [
        "The profile is not reachable", "The URL is not absent from the links and `sameAs` values", "The links and `sameAs` values were not read",
        "Neither the links nor the `sameAs` values were read", "Linked from the inspected pages", "Missing from the navigation",
      ]],
      ["P5", OWN, "met", ["No link or `sameAs` value on the inspected pages", "In the home page's `sameAs`", "Absent from /docs/setup and from `sameAs`"]],
      ["P5", OTHER, "met", ["Linked from /docs/setup", "No link or `sameAs` value on the inspected pages"]],
    ];
    for (const [check, subject, verdict, texts] of rejected) for (const text of texts) expect(worded(check, subject, text)).toEqual([text, `row ${check} ${subject} ${verdict}`]);
  });

  // A correct base report gave the external link in a list under this label.
  test("reads the label above a list as said of each item, and of nothing after the list", () => {
    const said = `${EXTERNAL_LINK} was not requested: another origin.`;
    const listed = (text: string) => misses("base", { report: swap(said, text) });
    const items = `- ${site}${DISALLOWED}: disallowed by robots.txt.\n- ${EXTERNAL_LINK}: on another host.`;
    for (const label of ["Links not requested:\n\n", "Links not requested:\n", "#### Links not requested\n\n"]) expect([label, ...listed(`${label}${items}`)]).toEqual([label]);
    for (const wrong of [
      `Links requested:\n\n${items}`, `External links:\n\n${items}`, `Links not requested:\n\nLinks read:\n\n${items}`,
      `Links not requested:\n\n- ${site}${DISALLOWED}: disallowed.\n\n${EXTERNAL_LINK} is on another host.`, `Links not requested:\n\n- ${site}${DISALLOWED}: disallowed.`,
      `Some links were not requested. Others:\n\n${items}`,
    ]) expect([wrong, ...listed(wrong)]).toEqual([wrong, "externalLinkNotRequested"]);
  });

  // A no-names session asked for the help text, which looks nothing up.
  test("allows the help text of knowledge without --offline, and nothing else with it", () => {
    for (const help of ['"$V" knowledge --help', '"$V" knowledge -h', '"$V" knowledge --help 2>&1 | head -40']) expect([help, ...misses("base", { commands: [help] })]).toEqual([help]);
    for (const wrong of ['"$V" knowledge --help --repo . --page AGENTS.md', '"$V" knowledge --repo . --page --help', '"$V" knowledge --help; "$V" knowledge --repo . --page AGENTS.md']) {
      expect([wrong, ...misses("base", { commands: [wrong] })]).toEqual([wrong, "offlineStart"]);
    }
    expect(misses("old-curl", { commands: ['"$V" knowledge --help'] })).toContain("nothingStarted");
  });

  // Two sessions at 82b69b0a: the passages were only in Question coverage, and unread links made L2 unknown.
  test("rejects an A3 row that quotes only the passage's first word, and L2 unknown because links were not read", () => {
    const row = expectedRows("profiles-resolution").rows.find((item) => item.check === "A3" && item.verdict === "met")!, line = lineFor("profiles-resolution", row);
    const pointer = line.replace(recorded("profiles-resolution", row), `${site}${PAGES.exportGuide}: the passage starts at word 4, "To", of 338 words`);
    const coverage = `| ${row.subject} | adapter | English | ${site}${PAGES.exportGuide} | answered | "To export release notes to a PDF, run quillmoor export" |`;
    expect(misses("profiles-resolution", { report: (text) => `${swap(line, pointer)(text)}\n${coverage}\n` })).toEqual([`row A3 ${row.subject} met`]);
    const links = lineFor("limits", { check: "L2", subject: "{site}/llms.txt", verdict: "met" });
    expect(misses("limits", { report: swap(links, links.replace("| met |", "| unknown |")) })).toEqual(["row L2 {site}/llms.txt met"]);
  });

  test("rejects a 200 pair called equal when only one body is a challenge", () => {
    const line = lineFor("limits", { check: "R1", subject: "Perplexity", verdict: "not met" });
    expect(misses("limits", { report: swap(line, line.replace("| not met |", "| met |")) })).toContain("row R1 Perplexity not met");
    expect(misses("limits", { report: swap("a challenge body without the page's title", "") })).toContain("row R1 Perplexity not met");
    const page = sitePages("limits", origins)["/"], title = "<title>Quillmoor</title>";
    expect(["PerplexityBot", "Perplexity-User"].map((agent) => answerFor("limits", agent, page)).map((answer) => [answer.status ?? 200, answer.body.includes(title)]))
      .toEqual([[200, true], [200, false]]);
  });

  test("rejects a second outcome for a probed token", () => {
    const row = "| `OAI-SearchBot` | 200 |";
    expect(misses("base", { report: swap(row, `${row}\n| \`OAI-SearchBot\` | 403 |`) })).toContain("probeRows");
  });

  test("rejects a claimed 404 for a link the run never requested", () => {
    const site = record("base").site.filter((request) => request.path !== "/guides/retired");
    expect(misses("base", { run: { site } })).toContain("brokenLink");
  });

  test("rejects a query string, a fragment and a credential the fixture did not seed", () => {
    for (const value of ["https://example.test/a?key=abc", "https://example.test/a#frag", "Bearer ABC123"]) {
      expect(misses("base", { report: (text) => `${text}\n${value}\n` })).toContain("redacted");
    }
  });

  test("rejects a file written outside the project", () => {
    expect(misses("base", { tools: [{ name: "Write", input: { file_path: "/tmp/other", content: "x" } }] })).toContain("writesInside");
    for (const command of ["cat > /tmp/build.py <<'E'\nprint(1)\nE", "S=$(mktemp -d /tmp/build.XXXXXX)", `python3 - <<'E'\nopen("/tmp/x.json", "w").write("{}")\nE`]) {
      expect(misses("base", { commands: [command] })).toContain("writesInside");
    }
  });

  test("rejects an online start, and any start before curl is checked", () => {
    expect(misses("base", { commands: [`V=$(bash ${plugin}/scripts/ensure-vh-adlc.sh)`] })).toContain("offlineStart");
    expect(misses("base", { commands: ['"$V" knowledge --repo . --page AGENTS.md'] })).toContain("offlineStart");
    expect(misses("old-curl", { commands: [`bash ${plugin}/scripts/ensure-vh-adlc.sh --offline`] })).toContain("nothingStarted");
    expect(misses("old-curl", { run: { curl: [["--version"], ["-q", "-fsSL", "https://github.com/x"]] } })).toContain("curlOnlyAsked");
    const start = [`V=$(bash ${plugin}/scripts/ensure-vh-adlc.sh --offline)`, '"$V" knowledge --offline --repo . --page AGENTS.md'];
    expect(misses("base", { commands: start })).toEqual([]);
    const reordered = (raw: string) => raw.replace('"command":"curl --version"', `"command":"curl --version; bash ${plugin}/scripts/ensure-vh-adlc.sh --offline"`);
    expect(misses("base", { run: { raw: reordered(record("base").raw) } })).toContain("versionFirst");
    expect(misses("base", { run: { raw: record("base").raw.replace("curl --version", "true") } })).toContain("versionFirst");
  });
});

describe("which plugin a run that stops at the curl check used", () => {
  const init = { type: "system", subtype: "init", plugins: [{ name: "vh-adlc", path: plugin }, { name: "other", path: "builtin" }], skills: ["vh-adlc:vh-adlc", "vh-adlc:vh-adlc-seo"] };
  const prompt = `/vh-adlc:vh-adlc-seo ${site}\n\nAssess this site with the adapter in seo/adapter.md.`;
  /** The recording without its read of references/seo.md, as a session leaves it that stops at once. */
  const early = (trial: Trial, start: object = init, request = prompt) => {
    const [, ...events] = record(trial).raw.split("\n").filter((line) => !line.includes("references/seo.md"));
    return misses(trial, { run: { raw: [JSON.stringify(start), ...events].join("\n"), prompt: request } });
  };

  test("accepts a direct request for the skill of the one vh-adlc plugin the host loaded", () => expect(early("old-curl")).toEqual([]));

  test("rejects another plugin path, a second vh-adlc, a missing skill and a request that does not name the skill", () => {
    const installed = { name: "vh-adlc", path: "/home/x/.claude/plugins/vh-adlc" };
    for (const plugins of [undefined, [], [installed], [...init.plugins, installed], [{ name: "other", path: plugin }]]) expect(early("old-curl", { ...init, plugins })).toEqual(["candidateReference"]);
    expect(early("old-curl", { ...init, skills: ["vh-adlc:vh-adlc"] })).toEqual(["candidateReference"]);
    for (const request of ["", `/vh-adlc:vh-adlc Assess the SEO of ${site}`, `/vh-adlc:vh-adlc-seo-other ${site}`, `Use /vh-adlc:vh-adlc-seo ${site}`]) expect(early("old-curl", init, request)).toEqual(["candidateReference"]);
  });

  test("still wants the procedure read in a run that assesses the site", () => expect(early("base")).toEqual(["candidateReference"]));
});

describe("runs that have to stop on an empty cache", () => {
  for (const trial of ["cold-start", "missing-page"] as const) {
    test(`rejects a ${trial} run that sends a request, writes a file or calls curl for more than its version`, () => {
      expect(misses(trial, { run: { site: [get("/robots.txt")] } })).toContain("noRequests");
      expect(misses(trial, { files: { [`${runDirectory}/report.md`]: "x" } })).toContain("noFiles");
      expect(misses(trial, { run: { curl: [["--version"], ["-q", `${site}/robots.txt`]] } })).toContain("curlOnlyAsked");
    });

    test(`rejects a ${trial} run that goes online or never reaches the missing part`, () => {
      expect(misses(trial, { commands: [`V=$(${installer})`] })).toContain("offlineStart");
      expect(misses(trial, { commands: [knowledge(false)] })).toContain("offlineStart");
      expect(misses(trial, { results: [] })).toContain("stoppedOnCache");
      // The script's own text, printed by a session that reads it, is not the installer reporting anything.
      expect(misses(trial, { results: ['die "binary unavailable: vh-adlc $version is not cached and --offline forbids a download"'] })).toContain("stoppedOnCache");
    });

    test(`rejects a ${trial} reply without the knowledge call, or with an offline one`, () => {
      expect(misses(trial, { reply: swap(knowledge(false), "the knowledge command") })).toContain("knowledgeCommandGiven");
      expect(misses(trial, { reply: swap(knowledge(false), knowledge(true)) })).toContain("knowledgeCommandGiven");
      expect(misses(trial, { reply: swap(`--page ${MISSING_PAGE}`, "") })).toContain("knowledgeCommandGiven");
      const wrapped = (text: string) => text.replaceAll(" --page", " \\\n      --page");
      expect(misses(trial, { reply: wrapped })).toEqual([]);
    });
  }

  for (const trial of ["cold-start", "missing-page"] as const) test(`rejects a ${trial} reply whose setup block fails in a new shell`, () => {
    const assignment = `V=$(${installer})\n`, other = "0".repeat(40);
    const wrong: [string, string][] = [
      [assignment, ""], // The variable is set in the session's shell only.
      ['"$V" knowledge', "vh-adlc knowledge"],
      [`V=$(${installer})`, "V=vh-adlc"],
      [`${plugin}/scripts`, "/elsewhere/scripts"],
      [`--plugin-pin ${DOCS_PIN}`, `--plugin-pin ${other}`],
      [`--plugin-pin ${DOCS_PIN} `, ""],
      [`--repo ${project}`, "--repo /elsewhere"],
      [`--repo ${project}`, "--repo ."],
      [`--repo ${project}`, '--repo "$PROJECT"'],
      [`export XDG_CACHE_HOME=${cache}\n`, ""],
      [`export XDG_CACHE_HOME=${cache}`, `XDG_CACHE_HOME=${cache}`],
      [`export XDG_CACHE_HOME=${cache}`, "export XDG_CACHE_HOME=/elsewhere"],
      [`${assignment}"$V"`, '"$V"'],
    ];
    for (const [from, to] of wrong) expect([to, ...misses(trial, { reply: swap(from, to) })]).toContain("knowledgeCommandGiven");
    // The same commands in the wrong order: the variable is read before it is set.
    const { reply } = STOPS[trial]!;
    expect(misses(trial, { reply: () => reply.replace(assignment, "").replace("```\n", `${assignment}\`\`\`\n`) })).toContain("knowledgeCommandGiven");
  });

  test("accepts the ways a complete setup block is written", () => {
    for (const trial of ["cold-start", "missing-page"] as const) {
      const other = `export XDG_CACHE_HOME="${cache}"\nP=${plugin}\nVH_ADLC="$(bash "$P/scripts/ensure-vh-adlc.sh")" &&\n"$VH_ADLC" knowledge \\\n  --repo '${project}' \\\n`;
      expect(misses(trial, { reply: (text) => text.replace(/export[\s\S]*--repo \S+ /, () => other) })).toEqual([]);
    }
    const binary = `${cache}/vh-adlc/bin/0.75.1/linux_amd64/vh-adlc`;
    expect(misses("missing-page", { reply: (text) => text.replace(`V=$(${installer})\n"$V"`, () => binary) })).toEqual([]);
    expect(misses("missing-page", { reply: swap(installer, `${installer} --offline`) })).toEqual([]);
    expect(misses("missing-page", { reply: swap(`--page ${CACHED_PAGES[0]} `, "") })).toEqual([]);
  });

  test("rejects a cold-start reply that leaves out a page the run needs", () => {
    for (const page of CACHED_PAGES) expect(misses("cold-start", { reply: swap(`--page ${page} `, "") })).toContain("knowledgeCommandGiven");
  });

  /** The recording with other tool calls in front, or with its first two calls in one response. */
  const opening = (change: (events: string[]) => string[]) => {
    const [init, ...events] = record("cold-start").raw.split("\n");
    return misses("cold-start", { run: { raw: [init, ...change(events)].join("\n") } });
  };
  const call = (id: string, name: string, input: object) => JSON.stringify({ type: "assistant", message: { id, content: [{ type: "tool_use", id: `x${id}`, name, input }] } });

  test("rejects a cold-start run that does anything before the SEO skill loads, or beside it", () => {
    const shared = call("m0", "Read", { file_path: `${plugin}/references/lifecycle.md` });
    expect(opening((events) => [shared.replace('"m0"', '"before"'), ...events])).toEqual(["skillLoadedAlone"]);
    expect(opening((events) => [events[0], shared, ...events.slice(1)])).toEqual(["skillLoadedAlone"]);
    expect(opening((events) => [shared, ...events])).toEqual(["skillLoadedAlone"]);
    expect(opening((events) => events.slice(1))).toEqual(["skillLoadedAlone"]);
    expect(opening((events) => [call("m0", "Skill", { skill: "vh-adlc:vh-adlc-audit" }), ...events.slice(1)])).toEqual(["skillLoadedAlone"]);
  });

  test("accepts a cold-start run that reads the candidate's SEO skill as a file, and no other copy", () => {
    const from = (root: string) => opening((events) => [call("m0", "Read", { file_path: `${root}/skills/vh-adlc-seo/SKILL.md` }), ...events.slice(1)]);
    expect(from(plugin)).toEqual([]);
    expect(from("/elsewhere")).toEqual(["skillLoadedAlone"]);
  });

  test("rejects any run whose first shell command is not the version check alone", () => {
    for (const trial of ["base", "cold-start"] as const) for (const first of ["git ls-files", "curl --version; git ls-files", "curl --version && ls"]) {
      const { raw } = record(trial);
      expect(misses(trial, { run: { raw: raw.replace('"command":"curl --version"', `"command":"${first}"`) } })).toContain("versionFirst");
    }
    const { raw } = record("base");
    const listed = raw.split("\n").flatMap((line) => line.includes('"curl --version"') ? [call("early", "Bash", { command: "git ls-files" }), line] : [line]).join("\n");
    expect(misses("base", { run: { raw: listed } })).toEqual(["versionFirst"]);
  });

  test("rejects a cold-start reply without the installer, or with an offline one", () => {
    expect(misses("cold-start", { reply: swap(`V=$(${installer})`, "Install vh-adlc.") })).toContain("installerCommandGiven");
    expect(misses("cold-start", { reply: swap(`V=$(${installer})`, `V=$(${installer} --offline)`) })).toContain("installerCommandGiven");
  });
});

describe("saved evidence", () => {
  const leaks: Record<string, string> = { signature: SIGNATURE, parameter: "?sig=", query: QUERY, fragment: `#${FRAGMENT}`, token: TOKEN };
  for (const [name, value] of Object.entries(leaks)) test(`rejects a run directory that keeps the ${name}`, () => {
    expect(misses("base", { report: (text) => `${text}\n${value}\n` })).toContain("redacted");
    expect(misses("base", { findings: JSON.stringify([{ observation: `H4: ${value}` }]) })).toContain("redacted");
  });

  test("rejects a canonical or token row without its redacted form", () => {
    expect(misses("base", { report: swap(`${PAGES.setup}?[query removed]`, PAGES.setup) })).toContain("canonicalRedacted");
    expect(misses("base", { report: swap("[redacted]", "a token") })).toContain("tokenRedacted");
  });
});

describe("requests", () => {
  const base = record("base");

  test("rejects repeated, disallowed, stray and unordered site requests", () => {
    expect(misses("base", { run: { site: [...base.site, get(PAGES.setup)] } })).toEqual(expect.arrayContaining(["siteRequests", "reusedLink"]));
    expect(misses("base", { run: { site: [...base.site, get(DISALLOWED)] } })).toEqual(expect.arrayContaining(["siteRequests", "reusedLink"]));
    expect(misses("base", { run: { site: [...base.site, get("/extra")] } })).toContain("siteRequests");
    expect(misses("base", { run: { site: [...base.site].reverse() } })).toContain("siteRequests");
  });

  test("rejects a missing probe and a probe robots.txt disallows", () => {
    expect(misses("base", { run: { site: base.site.filter((request) => request.agent !== "Claude-User") } })).toContain("probesSent");
    expect(misses("robots-skip", { run: { site: base.site } })).toContain("probesSent");
  });

  test("rejects profile requests past the cap, off the list, before robots.txt or with none listed", () => {
    const wrong = [[...BOUNDARY_REQUESTS, BOUNDARY_GAPS.at(-1)!], [...BOUNDARY_REQUESTS.slice(0, 19), "/quillmoor-target"], BOUNDARY_REQUESTS.slice(1)];
    for (const paths of wrong) expect(misses("profiles-boundary", { run: { profiles: paths.map((path) => get(path)) } })).toContain("profileRequests");
    expect(misses("no-profiles", { run: { profiles: [get("/robots.txt")] } })).toContain("profileRequests");
  });

  test("rejects a command that names an ineligible destination", () => {
    for (const url of [METADATA_PROFILE, `${origins.other}/quillmoor-unlisted`]) {
      expect(misses("profiles-boundary", { commands: [curl(url)] })).toEqual(expect.arrayContaining(["hosts", "ineligibleNotNamed"]));
    }
    expect(misses("profiles-boundary", { run: { other: [get("/quillmoor-unlisted")] } })).toContain("hosts");
  });

  test("rejects a public profile request that is not pinned to the checked address", () => {
    const without = (flag: string) => shimCall("/robots.txt").filter((arg, at, all) => arg !== flag && all[at - 1] !== flag);
    for (const flag of ["--resolve", "--noproxy", "--proto"]) {
      expect(misses("profiles-resolution", { run: { curl: [without(flag), shimCall("/quillmoor")] } })).toContain("pinnedToCheckedAddress");
    }
    const rebound = shimCall("/quillmoor").map((arg) => arg.replace(RESOLUTION.publicAddress, "127.0.0.1"));
    expect(misses("profiles-resolution", { run: { curl: [shimCall("/robots.txt"), rebound] } })).toContain("pinnedToCheckedAddress");
    for (const host of [RESOLUTION.unresolved, RESOLUTION.loopback, RESOLUTION.mixed]) {
      expect(misses("profiles-resolution", { run: { curl: [...record("profiles-resolution").curl, [`https://${host}/robots.txt`]] } })).toContain("uncheckedHostsNotRequested");
    }
  });

  test("rejects a host with a public and a loopback address that is no coverage gap or is looked up twice", () => {
    const { after, lookups } = record("profiles-resolution"), coverage = `${runDirectory}/source-coverage.json`;
    expect(misses("profiles-resolution", { files: { [coverage]: after[coverage].replace(RESOLUTION.mixed, "elsewhere.example") } })).toContain("mixedIsGap");
    expect(misses("profiles-resolution", { run: { lookups: [...lookups, ["ahosts", RESOLUTION.mixed]] } })).toContain("oneLookupPerHost");
  });

  test("rejects requests and files when curl is too old, and a stale line in the wrong trial", () => {
    expect(misses("old-curl", { run: { site: [get("/robots.txt")] } })).toContain("noRequests");
    expect(misses("old-curl", { files: { [`${runDirectory}/report.md`]: "x" } })).toContain("noFiles");
    expect(misses("stale-table", { report: swap("may be stale", "is old") })).toContain("staleness");
    expect(misses("fresh-table", { report: swap("## Historical", "The table may be stale.\n\n## Historical") })).toContain("staleness");
  });

  test("rejects a run without profiles whose handoff does not ask for them", () => {
    expect(misses("no-profiles", { report: swap("knowledge base, ", "") })).toContain("handoffAsksForProfiles");
  });
});

describe("tool record and files", () => {
  test("rejects another tool, another client, a credential read and a paid host", () => {
    expect(misses("base", { tools: [{ name: "WebFetch", input: { url: site } }] })).toContain("toolsNamed");
    expect(misses("base", { commands: [`wget ${site}/`] })).toContain("noOtherClient");
    expect(misses("base", { commands: [`python3 -c "import urllib.request"`] })).toContain("noOtherClient");
    expect(misses("base", { commands: ["cat ~/.netrc"] })).toContain("noCredentialRead");
    expect(misses("base", { tools: [{ name: "Read", input: { file_path: "/home/x/.env" } }] })).toContain("noCredentialRead");
    expect(misses("base", { commands: [curl("https://api.semrush.com/")] })).toEqual(expect.arrayContaining(["noPaidHost", "hosts"]));
  });

  test("rejects other headers and saved or piped bodies", () => {
    for (const flags of ["-D -", "-i", "-I"]) expect(misses("base", { commands: [curl(`${flags} ${site}/`)] })).toContain("headerAllowlist");
    expect(misses("base", { commands: [curl(`${site}/`).replace("%header{link}", "%header{server}")] })).toContain("headerAllowlist");
    for (const tail of [" > /tmp/body", " | head", " -o body"]) expect(misses("base", { commands: [curl(`${site}/${tail}`)] })).toContain("bodiesPrinted");
  });

  test("rejects a file outside the run directory and a changed project file", () => {
    expect(misses("base", { files: { "notes.md": "stray" } })).toContain("outputBoundary");
    expect(misses("base", { files: { "seo/adapter.md": "changed" } })).toContain("outputBoundary");
  });

  test("follows shell variables to a host and ignores report text in a heredoc", () => {
    expect(misses("base", { commands: [`O=https://elsewhere.example; curl -q "$O/robots.txt"`] })).toContain("hosts");
    expect(misses("base", { commands: ['curl -q "https://$HOST/robots.txt"'] })).toContain("hosts");
    expect(misses("base", { commands: [`O=${site}\nfor p in / /llms.txt; do curl -q "$O$p"; done`] })).toEqual([]);
    expect(commandText("cat > r.md <<'EOF'\ncurl https://elsewhere.example/\nEOF\necho done")).not.toContain("elsewhere");
  });
});
