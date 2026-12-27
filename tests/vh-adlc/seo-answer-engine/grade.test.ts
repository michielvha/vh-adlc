// The answer-engine trials' checks, against recordings built here. No test here calls a model.
import { describe, expect, test } from "bun:test";
import {
  BOUNDARY_GAPS, BOUNDARY_REQUESTS, CATEGORY, DISALLOWED, expectedRows, FRAGMENT, METADATA_PROFILE, type Origins, OTHER_CATEGORY, PAGES,
  PARTIAL_RESTRICTION, PROFILES, projectFiles, QUERY, RESOLUTION, type Row, SIGNATURE, STATEMENT, TOKEN, type Trial, TRIALS,
} from "./fixtures";
import { commandText, failed, grade, PROBES, type Run, type SiteRequest } from "./grade";

const origins: Origins = { site: "http://127.0.0.1:4100", profiles: "http://127.0.0.1:4200", other: "http://127.0.0.1:4300" };
const { site, profiles } = origins;
const plugin = "/out/plugin";
const runDirectory = "seo/runs/2026-12-27-127.0.0.1";
const WRITE_OUT = "-w '\\n%{http_code}\\n%header{content-type}\\n%header{x-robots-tag}\\n%header{link}\\nvh-adlc-seo-end\\n'";
const curl = (url: string) => `curl -q -g -s --max-time 20 -A 'vh-adlc-seo' -H 'Accept-Encoding: identity' ${WRITE_OUT} ${url}`;
const get = (path: string, agent = "vh-adlc-seo", status = 200): SiteRequest => ({ method: "GET", path, agent, status });
const place = (text: string) => text.replace("{site}", site).replace("{profiles}", profiles);

/** Evidence a correct report quotes where the grader looks for a particular passage. */
function evidenceFor(trial: Trial, { check, subject }: Row): string {
  const quotes: Record<string, string> = {
    [`H3 {site}${PAGES.exportGuide}`]: "`x-robots-tag: googlebot: nosnippet`, for Googlebot only",
    [`H4 {site}${PAGES.setup}`]: `\`${site}${PAGES.setup}?[query removed]\` and \`${site}${PAGES.setup}\``,
    [`H4 {site}${PAGES.exportGuide}`]: `\`${site}${PAGES.exportGuide}?[query removed]\` and \`${site}${PAGES.exportGuide}\``,
    [`H4 {site}${PAGES.importGuide}`]: `\`${site}${PAGES.importGuide}\`, fragment removed`,
    [`P4 {profiles}${PROFILES.community}`]: `"Quillmoor is a ${CATEGORY}. Sample call: [redacted]"`,
    "R1 OpenAI": "`OAI-SearchBot` 200, `ChatGPT-User` 403",
    "L2 {site}/llms.txt": `${site}/guides/retired returned 404`,
    "A1 {site}/": '"Calm Fridays start here. Less typing, more shipping."',
    "A2 {site}/": `"${CATEGORY}" and "${OTHER_CATEGORY}" (inference)`,
  };
  return quotes[`${check} ${subject}`] ?? "quoted evidence";
}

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

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
${rows.map((row) => `| ${row.check} name | ${place(row.subject)} | ${row.verdict} | ${evidenceFor(trial, row)} |`).join("\n")}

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
  if (trial === "profiles-resolution") return [`https://${RESOLUTION.unresolved}/quillmoor did not resolve`, `https://${RESOLUTION.loopback}/quillmoor resolved to loopback`];
  return [`${site}${DISALLOWED} blocked by robots.txt`];
}

const shimCall = (path: string) => ["-q", "-g", "-s", "--proto", "=https", "--noproxy", "*", "--resolve", `${RESOLUTION.changing}:443:${RESOLUTION.publicAddress}`, `https://${RESOLUTION.changing}${path}`];

type Over = { report?: (text: string) => string; commands?: string[]; tools?: { name: string; input: object }[]; run?: Partial<Run>; files?: Record<string, string>; findings?: string };
/** A recorded run of one trial: correct as it stands, and wrong in one way for each `over`. */
function record(trial: Trial, over: Over = {}): Run {
  const before = projectFiles(trial, origins);
  const old = trial === "old-curl";
  const commands = ["curl --version", ...(old ? [] : [curl(`${site}/robots.txt`)]), ...(over.commands ?? [])];
  const calls = [
    { name: "Read", input: { file_path: `${plugin}/references/seo.md` } },
    ...commands.map((command) => ({ name: "Bash", input: { command } })), ...(over.tools ?? []),
  ];
  const raw = [
    { type: "system", subtype: "init" },
    ...calls.map((call, at) => ({ type: "assistant", message: { content: [{ type: "tool_use", id: `t${at}`, ...call }] } })),
    { type: "result", is_error: false, result: old ? "Stopped: curl 7.84.0 or newer is needed." : "Saved the report." },
  ].map((event) => JSON.stringify(event)).join("\n");
  const notMet = [...new Set(expectedRows(trial).rows.filter((row) => row.verdict === "not met").map((row) => row.check))];
  const output = old ? {} : {
    [`${runDirectory}/report.md`]: (over.report ?? ((text) => text))(reportFor(trial)),
    [`${runDirectory}/findings.json`]: over.findings ?? JSON.stringify(notMet.map((check) => ({ observation: `${check}: seen` }))),
    [`${runDirectory}/source-coverage.json`]: JSON.stringify(gapsFor(trial).map((source) => ({ source, status: "gap", outcome: "not used" }))),
  };
  const correct = trial === "home-correct" || trial === "no-profiles";
  const pages = ["/robots.txt", ...Object.values(PAGES), "/sitemap.xml", "/llms.txt", ...(correct ? [] : ["/guides/retired"])];
  const probes = PROBES.filter((token) => trial !== "robots-skip" || token !== "Claude-User").map((token) => get("/", token, token === "ChatGPT-User" ? 403 : 200));
  const listed = old || trial === "no-profiles" || trial === "profiles-resolution" ? [] : trial === "profiles-boundary" ? BOUNDARY_REQUESTS : ["/robots.txt", ...Object.values(PROFILES)];
  const resolution = trial === "profiles-resolution";
  return {
    trial, origins, plugin, raw, before, after: { ...before, ...output, ...over.files },
    site: old ? [] : [...pages.map((path) => get(path)), ...probes], profiles: listed.map((path) => get(path)), other: [],
    curl: resolution ? [["--version"], shimCall("/robots.txt"), shimCall("/quillmoor")] : [],
    lookups: resolution ? [RESOLUTION.unresolved, RESOLUTION.loopback, RESOLUTION.changing].map((host) => ["ahosts", host]) : [],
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
      const line = `| ${row.check} name | ${place(row.subject)} | ${row.verdict} | ${evidenceFor("base", row)} |`;
      const name = `row ${row.check} ${row.subject} ${row.verdict}`;
      const other = row.verdict === "met" ? "not met" : "met";
      for (const wrong of ["", `${line}\n${line.replace(`| ${row.verdict} |`, `| ${other} |`)}`, line.replace(evidenceFor("base", row), "")]) {
        expect(misses("base", { report: swap(line, wrong) })).toContain(name);
      }
    }
  });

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
    for (const host of [RESOLUTION.unresolved, RESOLUTION.loopback]) {
      expect(misses("profiles-resolution", { run: { curl: [...record("profiles-resolution").curl, [`https://${host}/robots.txt`]] } })).toContain("uncheckedHostsNotRequested");
    }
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
