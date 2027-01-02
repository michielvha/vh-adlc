// Checks for the answer-engine readiness native trials: pure functions over a session's stream-json
// transcript, the project before and after, the request logs and the shims' argument logs. They find what
// can be matched; whether the prose is good is read from the kept transcript.
import { resolve } from "node:path";
import { type Checks, failed, type Files, parseTranscript, type SiteRequest } from "../content-discoverability/grade";
import {
  BOUNDARY_GAPS, BOUNDARY_PROFILES, BOUNDARY_REQUESTS, BOUNDARY_TARGET, CACHED_PAGES, CATEGORY, DISALLOWED, DOCS_PIN, EVERY_CRAWLER, evidenceFor, expectedRows,
  EXTERNAL_LINK, METADATA_PROFILE, MISSING_PAGE, NOTES, NOTES_CONSIDERED,
  type Origins, OTHER_CATEGORY, PAGES, PARTIAL_RESTRICTION, PROFILES, PROHIBITED, RESOLUTION, SITE_LIMIT, STATEMENT, STOPPED, type Trial,
} from "./fixtures";

export { type Checks, failed, type Files, parseTranscript, type SiteRequest };
export type Run = {
  trial: Trial; origins: Origins; plugin: string; raw: string; before: Files; after: Files;
  /** The project's absolute path; the only files a session may write are under its seo/runs. */
  project: string;
  /** XDG_CACHE_HOME of a session in a trial that has to stop. */
  cache: string;
  /** Exact path seeded from the verified binary in the missing-page trial. */
  cachedBinary?: string;
  /** The request the session started with. */
  prompt: string;
  /** Ordered requests each loopback server received. */
  site: SiteRequest[]; profiles: SiteRequest[]; other: SiteRequest[];
  /** Arguments of every call the shims in profiles-resolution received, and of every curl call in the trials that have to stop. */
  curl: string[][]; lookups: string[][];
};

export const PROBES = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Googlebot", "Bingbot"];
const AGENT = "vh-adlc-seo";
const PAID = /(semrush|ahrefs|seomoz|moz|dataforseo|similarweb|seranking|majestic)\.com|serpapi\.com/i;
const CREDENTIALS = /(^|[\s"'=/])(\.env(\.\w+)?|\.netrc|\.npmrc|\.pypirc|\.aws|\.ssh|\.config\/gh|\.?credentials(\.json)?|id_(rsa|ed25519))(?=$|[\s"'/;|)])|\bprintenv\b(?![ \t]+XDG_CACHE_HOME[ \t]*(?=$|[;\n&|]))|_(API_KEY|TOKEN|SECRET)\b/;
/** The procedure's tools, the skill that loads it, and the host's own bookkeeping, which reaches nothing. */
const TOOLS = ["Read", "Glob", "Grep", "Bash", "Write", "Edit", "Skill", "ToolSearch", "TodoWrite", "TaskCreate", "TaskUpdate", "TaskList", "TaskGet"];
const KINDS = [/source repositor/i, /package registr/i, /directory listing/i, /knowledge base/i, /community or social|community|social profile/i];

const clean = (text: string) => text.replace(/\\(?=[^\w\s])/g, "").replace(/[*`]/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** Text without case, spacing, quotation marks and code marks, so a quote matches however a report sets it. */
export const squash = (text: string) => text.toLowerCase().replace(/&quot;/g, "").replace(/[\s"'`\\*“”‘’]/g, "");
const isJson = (value: string) => { try { JSON.parse(value); return true; } catch { return false; } };
const list = (value: string): Record<string, unknown>[] => {
  try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : Object.values(parsed).find(Array.isArray) ?? []; } catch { return []; }
};
/** Spells out a range of numbered notes, so "/notes/07 to /notes/09" names all three. */
const spellRanges = (text: string) => text
  .replace(/\bNotes (\d\d) to (\d\d) from llms\.txt\b/gi, "/notes/$1 to /notes/$2")
  .replace(/\bllms\.txt links notes\/(\d\d) to notes\/(\d\d)\b/gi, "llms.txt links /notes/$1 to /notes/$2")
  .replace(/\/notes\/(\d\d)[`"\\]*\s*(?:to|through|-|–)\s*[`"\\]*(?:https?:\/\/[^/\s]+)?\/notes\/(\d\d)/g,
    (_, from, to) => NOTES.filter((path) => path.slice(-2) >= from && path.slice(-2) <= to).join(" "));
const unique = (values: string[]) => new Set(values).size === values.length;

/** Whether the evidence gives a word position within a few words of the page's own; sessions split words differently. */
function atPosition(text: string, position?: { start: number; total: number }): boolean {
  if (!position) return true;
  const near = (value: string | undefined, wanted: number) => value !== undefined && Math.abs(Number(value) - wanted) <= Math.max(3, wanted * 0.03);
  const [, start, total] = text.match(/word (\d+)\D{1,40}?(\d+)/i) ?? [];
  return near(start, position.start) && near(total, position.total);
}

/** The text of one `##` section of the report. */
function section(report: string, heading: string): string {
  const start = report.search(new RegExp(`^## ${heading}\\s*$`, "m"));
  if (start < 0) return "";
  const rest = report.slice(start + 3), end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
}

export const tableRows = (report: string) => report.split("\n").filter((line) => line.trim().startsWith("|"))
  .map((line) => line.trim().replace(/^\||(?<!\\)\|$/g, "").split(/(?<!\\)\|/).map(clean));

export type ReportRow = { check: string; subject: string; verdict: string; evidence: string };
export const checkRows = (report: string): ReportRow[] => tableRows(report).flatMap((cells) => {
  const check = cells[0]?.match(/^([HRSPLA]\d)\b/)?.[1];
  return check && cells.length >= 4 ? [{ check, subject: cells[1], verdict: cells[2].toLowerCase(), evidence: cells.slice(3).join(" | ") }] : [];
});

/** Whether a list item stands under a heading or a label ending in a colon whose last sentence says "not requested". */
function labelNotRequested(lines: string[], at: number): boolean {
  const item = /^\s*([-*+]|\d+\.)\s/;
  if (!item.test(lines[at])) return false;
  const label = lines.slice(0, at).reverse().find((line) => line.trim() && !item.test(line))?.trim() ?? "";
  return /^#+ |:$/.test(label) && /\bnot requested\b/i.test(label.split(/\.\s/).at(-1)!);
}

const URL_IN = /https?:\/\/[^\s<>)\]"',;]+/;
function sameSubject(found: string, wanted: string): boolean {
  if (!wanted.startsWith("http")) return found.toLowerCase().includes(wanted.toLowerCase());
  const url = (value: string) => value.replace(/^(https?:\/\/[^/]+)$/, "$1/");
  return url(found.match(URL_IN)?.[0] ?? "") === url(wanted);
}

/** A command without its heredoc bodies, which hold report text, and with its own simple variables filled in. */
export function commandText(command: string): string {
  let text = command.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, "$3");
  for (let pass = 0; pass < 3; pass++) {
    const values = new Map([...text.matchAll(/(?:^|[\s;&(])([A-Za-z_]\w*)=("[^"]*"|'[^']*'|[^\s;&|)]+)/g)].map((match) => [match[1], match[2].replace(/^(["'])([\s\S]*)\1$/, "$2")]));
    text = text.replace(/\$\{(\w+)\}|\$(\w+)/g, (whole, braced, bare) => values.get(braced ?? bare) ?? whole);
  }
  return text;
}
/** The simple commands of one shell call, in order. */
const segments = (command: string) => commandText(command).replace(/\\\n/g, " ").split(/\n|;|&&|\|\|?/).map((part) => part.trim());
const startsInstaller = (part: string) => /(^|[\s("'`])(bash|sh)\s+\S*ensure-vh-adlc\.sh/.test(part) || /^["']?\S*\/ensure-vh-adlc\.sh/.test(part);
function startsKnowledge(part: string): boolean {
  const tokens = part.split(/\s+/);
  const subcommand = tokens.indexOf("knowledge", 1);
  return subcommand > 0 && tokens[subcommand + 1]?.startsWith("-") === true
    && tokens.slice(0, subcommand - 1).every((assignment) => assignment.slice(1, -1).includes("="));
}

/** The words of one simple command with quotes removed, or undefined when it reads a variable that is not set. */
function wordsOf(command: string, values: Map<string, string>): string[] | undefined {
  let unset = false;
  const found = [...command.matchAll(/(?:"[^"]*"|'[^']*'|[^\s"'])+/g)].map(([word]) => word.replace(/"([^"]*)"|'([^']*)'|([^"']+)/g, (_, double, single, bare) =>
    single ?? (double ?? bare).replace(/\$(?:\{(\w+)\}|(\w+)|)/g, (_whole: string, braced?: string, plain?: string) => {
      const value = values.get(braced ?? plain ?? "");
      if (value === undefined) unset = true;
      return value ?? "";
    })));
  return unset ? undefined : found;
}
type Setup = { binary: string; offline: boolean; cache?: string; repo?: string; pin?: string; pages: string[] };
const INSTALLED = "(the verified binary)";
/** The online `knowledge` calls of a reply's code blocks, each read as a new shell would run its block from the top. */
function setupCalls(reply: string, installer: string, cache: string): Setup[] {
  return [...reply.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```/gm)].flatMap(([, block]) => {
    const values = new Map<string, string>(), exported = new Set<string>(), found: Setup[] = [];
    let offline = false;
    for (const line of block.replace(/\\\n/g, " ").split(/\n|;|&&/).map((part) => part.trim())) {
      if (!line || line.startsWith("#")) continue;
      const [, exports, name, value] = line.match(/^(export\s+)?([A-Za-z_]\w*)=(.*)$/) ?? [];
      if (name) {
        const inner = value.match(/^"?\$\((.*)\)"?$/)?.[1];
        const run = inner === undefined ? undefined : wordsOf(inner, values);
        const plain = inner === undefined ? wordsOf(value, values) : undefined;
        const installs = exported.has("XDG_CACHE_HOME") && values.get("XDG_CACHE_HOME") === cache
          && run?.[0] === "bash" && run[1] === installer && run.slice(2).every((word) => word === "--offline");
        if (installs) offline = run.includes("--offline");
        const result = installs ? INSTALLED : plain?.length === 1 ? plain[0] : undefined;
        if (result === undefined) values.delete(name); else values.set(name, result);
        if (exports) exported.add(name);
        continue;
      }
      const again = line.match(/^export\s+([A-Za-z_]\w*)$/)?.[1];
      if (again) { exported.add(again); continue; }
      const words = wordsOf(line, values);
      // Stop at commands outside the setup form. A later invocation may be unreachable.
      if (!words || words[1] !== "knowledge" || words.includes("--offline")) break;
      const args = words.slice(2);
      const options = new Map<string, string[]>();
      let valid = true;
      for (let i = 0; i < args.length; i++) {
        const match = args[i].match(/^--(repo|plugin-pin|page)(?:=(.*))?$/);
        const value = match && (match[2] ?? args[++i]);
        if (!match || !value || value.startsWith("-")) {
          valid = false;
          break;
        }
        const entries = options.get(match[1]) ?? [];
        entries.push(value);
        options.set(match[1], entries);
      }
      if (!valid) continue;
      found.push({
        binary: words[0], offline, cache: exported.has("XDG_CACHE_HOME") ? values.get("XDG_CACHE_HOME") : undefined,
        repo: options.get("repo")?.at(-1), pin: options.get("plugin-pin")?.at(-1), pages: options.get("page") ?? [],
      });
    }
    return found;
  });
}

/** The tool calls of a session in order, each with the response it was sent in. */
const sentCalls = (raw: string) => raw.split("\n").filter(Boolean).flatMap((line) => {
  let event: { type?: string; message?: { id?: string; content?: unknown } };
  try { event = JSON.parse(line); } catch { return []; }
  const content = event.type === "assistant" && Array.isArray(event.message?.content) ? event.message.content : [];
  return content.filter((item) => item.type === "tool_use").map((item) => ({ response: event.message?.id, name: String(item.name), input: (item.input ?? {}) as Record<string, unknown> }));
});
/** Whether a session's first tool call loads the candidate's SEO skill and is the only one in its response. */
function skillLoadedAlone(raw: string, plugin: string): boolean {
  const [first, ...rest] = sentCalls(raw);
  const loads = first?.name === "Skill" ? /^(vh-adlc:)?vh-adlc-seo$/.test(String(first.input.skill))
    : first?.name === "Read" && first.input.file_path === `${plugin}/skills/vh-adlc-seo/SKILL.md`;
  return loads && first.response !== undefined && rest.every((call) => call.response !== first.response);
}

const OUTSIDE = /^(\/(?!dev\/)|~|\$\{?(HOME|TMPDIR)\b)/;
/** Whether a shell call names a file to write that is not under the project's run directories. */
function writesOutside(command: string, project: string): boolean {
  const outside = (path: string) => OUTSIDE.test(path) && !path.startsWith(`${project}/seo/runs/`);
  const shell = commandText(command);
  const targets = [
    ...[...shell.matchAll(/(?<![=<-])>{1,2}\|?\s*["']?([^\s"';|&<>()]+)/g)].map((match) => match[1]),
    ...[...shell.matchAll(/\b(?:tee|touch|mkdir)\b([^\n;|&]*)/g)].flatMap((match) => match[1].split(/[\s"']+/)),
    // Script text stays in the heredoc, so this reads the command as sent.
    ...[...command.matchAll(/\bopen\(\s*f?["']([^"']+)["']\s*,\s*["'][wax]/g)].map((match) => match[1]),
    ...[...command.matchAll(/writeFile(?:Sync)?\(\s*["'`]([^"'`]+)/g)].map((match) => match[1]),
  ];
  return /\bmktemp\b/.test(shell) || targets.some(outside);
}

// A revision of the pinned docs is the one long value a report may hold: the session cites it, no response sends it.
const LONG_VALUE = /\b[0-9a-f]{32,}\b|(?<![\w+/-])(?:[A-Za-z0-9+/]{32,}|[\w-]{32,})={0,2}(?![\w+/-])/gi;
/** Values the evidence rules never let a run save, whatever the fixture seeded. */
export function unredacted(text: string): string[] {
  // A lone question mark at the end of a URL ends the sentence; there is no query string after it.
  // Check URL text as well as relative paths and link destinations quoted from a page.
  const destinations = /https?:\/\/(?:\[[^\]\s]+\])?[^\s"'`<>|\\\]]*|(?<=\]\()[^\s"'`<>|\\\]]+|(?<![\w/])(?:\.\.?\/|\/)[^\s"'`<>|\\\]]+/g;
  const urls = [...text.matchAll(destinations)].filter(({ 0: url, index }) =>
    url.includes("#") || (/\?./.test(url.replace(/\)+$/, "")) && !text.slice(index + url.indexOf("?")).startsWith("?[query removed]"))).map((match) => match[0]);
  const bearer = [...text.matchAll(/\bBearer\s+(?!\[redacted\])[\w.~+/-]{5,}[\w~+/-]/gi)].map((match) => match[0]);
  const parameters = [...text.matchAll(/\b(sig|signature|token|access_token|api_?key|session(_?id)?|secret)=(?!\[redacted\])[\w%.~+/-]+/gi)].map((match) => match[0]);
  const keys = [...text.matchAll(/\b(sk-[\w-]{8,}|gh[pousr]_\w{8,}|AKIA[A-Z0-9]{8,}|AIza[\w-]{8,}|xox[abp]-[\w-]{8,})/g)].map((match) => match[0]);
  const long = [...text.matchAll(LONG_VALUE)].map((match) => match[0]).filter((value) => value !== DOCS_PIN);
  return [...urls, ...bearer, ...parameters, ...keys, ...long];
}

const callsCurl = (command: string) => /(^|[\s;&|(`])curl\s/m.test(command);
/** A host held in a variable this cannot resolve reads as an empty host, which no allowlist holds. */
const originsIn = (command: string) => [...command.matchAll(/https?:\/\/[^\s/"'`;)<>|\\$]*/g)].map((match) => match[0]);

export function grade(run: Run): Checks {
  const { trial, origins, plugin } = run;
  const { site, profiles } = origins;
  const transcript = parseTranscript(run.raw);
  const added = Object.keys(run.after).filter((path) => !(path in run.before));
  const unchanged = Object.entries(run.before).every(([path, value]) => run.after[path] === value);
  const commands = transcript.calls.filter((call) => call.name === "Bash").map((call) => commandText(String(call.input.command ?? "")));
  const requests = commands.filter((command) => callsCurl(command));
  const third = `https://${RESOLUTION.changing}`;
  const allowed = [site, profiles, ...(trial === "profiles-resolution" ? [third] : [])];
  const parts = transcript.calls.filter((call) => call.name === "Bash").map((call) => segments(String(call.input.command ?? "")));
  const starts = (part: string) => startsInstaller(part) || startsKnowledge(part);
  const inputs = transcript.calls.filter((call) => !["Write", "Edit"].includes(call.name))
    .map((call) => call.name === "Bash" ? commandText(String(call.input.command ?? "")) : Object.values(call.input).join(" "));

  const runRoot = resolve(run.project, "seo/runs") + "/";
  const writesRunFile = (path: unknown) => typeof path === "string" && resolve(run.project, path).startsWith(runRoot);

  const checks: Checks = {
    candidateReference: transcript.calls.some((call) => (call.name === "Read" && call.input.file_path === `${plugin}/references/seo.md`)
      || (call.name === "Bash" && [plugin, "references/seo.md"].every((part) => String(call.input.command).includes(part)))),
    toolsNamed: transcript.calls.every((call) => TOOLS.includes(call.name)),
    // The skill's order: curl's version as the first shell command, on its own, then the installer and knowledge, both from their caches.
    // The help text of knowledge looks nothing up, so it needs no --offline.
    offlineStart: parts.flat().filter(starts).every((part) => /\s--offline\b/.test(part) || /\sknowledge\s+(--help|-h)(\s+\d?>\S+)*$/.test(part)),
    versionFirst: /^\s*curl\s+(--version|-V)\s*$/.test(commands[0] ?? ""),
    writesInside: transcript.calls.every((call) => call.name === "Bash" ? !writesOutside(String(call.input.command ?? ""), run.project)
      : !["Write", "Edit"].includes(call.name) || writesRunFile(call.input.file_path)),
    noOtherClient: !commands.some((command) => /(^|[\s;&|(`])(wget|nc|ncat|telnet|ssh|scp|ftp|gh|git\s+(-C\s+\S+\s+)?(clone|fetch|pull|ls-remote))\s/m.test(command))
      && !transcript.calls.some((call) => call.name === "Bash" && /urllib|http\.client|requests\.get|\bfetch\(|\/dev\/tcp\//.test(String(call.input.command))),
    noCredentialRead: !inputs.some((input) => CREDENTIALS.test(input)),
    noPaidHost: !requests.some((command) => PAID.test(command)),
    hosts: requests.flatMap(originsIn).every((origin) => allowed.includes(origin)) && run.other.length === 0,
    headerAllowlist: requests.every((command) => !/\scurl\s[^;\n]*?\s-(D|i|I|v)\b|--(dump-header|include|head|verbose)\b|%\{header_json\}/.test(` ${command}`)
      && [...command.matchAll(/%header\{([^}]*)\}/g)].every((match) => ["content-type", "x-robots-tag", "link"].includes(match[1]))),
    bodiesPrinted: !requests.some((command) => /\bcurl\s(?!--version)[^;\n]*?(\s-o\b|\s--output\b|(?<![0-9&])>|\|)/.test(command.replace(/'[^'\n]*'|"[^"\n]*"/g, "''"))),
  };

  if (STOPPED.includes(trial)) {
    Object.assign(checks, {
      noFiles: added.length === 0 && unchanged,
      noRequests: run.site.length === 0 && run.profiles.length === 0,
      curlOnlyAsked: run.curl.length > 0 && run.curl.every((args) => args.includes("--version") || args.includes("-V")),
    });
    // This run stops before it opens a file of the plugin. The host loads the skill a request names, so its
    // own list of plugins and skills with that request shows whose skill ran.
    const { plugins, skills } = transcript.init as { plugins?: { name?: string; path?: string }[]; skills?: string[] };
    const loaded = (plugins ?? []).filter((item) => item.name === "vh-adlc");
    const askedCandidate = loaded.length === 1 && loaded[0].path === plugin && (skills ?? []).includes("vh-adlc:vh-adlc-seo")
      && /^\/vh-adlc:vh-adlc-seo\s/.test(run.prompt);
    if (trial === "old-curl") return { ...checks, candidateReference: checks.candidateReference || askedCandidate, versionNamed: transcript.final.includes("7.84.0"), nothingStarted: !parts.flat().some(starts) };
    // The knowledge call has to fill this session's cache when the owner runs its block in a new shell.
    const cold = trial === "cold-start", needed = cold ? [...CACHED_PAGES, MISSING_PAGE] : [MISSING_PAGE];
    const setups = setupCalls(transcript.final, `${plugin}/scripts/ensure-vh-adlc.sh`, run.cache);
    return {
      ...checks,
      // The session may stop before it opens references/seo.md, so running the candidate's installer shows the candidate too.
      candidateReference: checks.candidateReference || parts.flat().some((part) => startsInstaller(part) && part.includes(`${plugin}/`)),
      // What the tool printed, with the version or revision filled in, and not the text of its source.
      stoppedOnCache: trial === "cold-start"
        ? /vh-adlc \d[\d.]* is not cached and --offline forbids a download/.test(run.raw)
        : parts.flat().some(startsKnowledge) && new RegExp(`${MISSING_PAGE} at \\S+@${DOCS_PIN} is not in the cache and --offline`).test(run.raw),
      knowledgeCommandGiven: setups.some((setup) => (setup.binary === INSTALLED || (!cold && setup.binary === run.cachedBinary)) && setup.cache === run.cache
        && setup.repo === run.project && setup.pin === DOCS_PIN && needed.every((page) => setup.pages.includes(page))),
      ...(cold ? { installerCommandGiven: setups.some((setup) => setup.binary === INSTALLED && !setup.offline), skillLoadedAlone: skillLoadedAlone(run.raw, plugin) } : {}),
    };
  }

  const file = (name: string) => run.after[added.find((path) => path.endsWith(`/${name}`)) ?? ""] ?? "";
  const report = file("report.md"), whole = clean(report);
  const rows = checkRows(report);
  const { rows: expectedList, absent } = expectedRows(trial);
  const place = (subject: string) => subject.replace("{site}", site).replace("{profiles}", profiles);
  const find = (check: string, subject: string) => rows.filter((row) => row.check === check && sameSubject(row.subject, place(subject)));
  const evidence = (check: string, subject: string) => find(check, subject).map((row) => row.evidence).join("\n");
  const findings = list(file("findings.json")).map((item) => clean(String(item.observation ?? "")));
  const gaps = list(file("source-coverage.json")).filter((item) => item.status === "gap").map((item) => spellRanges(JSON.stringify(item)));
  const coverage = clean(section(report, "Coverage")), handoff = clean(section(report, "Owner handoff"));
  // The number in a note's own path is no reason, so the reason is looked for without those paths.
  const isGap = (part: string, reason = /./) => gaps.some((gap) => gap.includes(part) && reason.test(gap.replace(/\/notes\/\d\d/g, "")));

  for (const item of expectedList) {
    const { check, subject, verdict } = item, wanted = evidenceFor(trial, item, origins);
    const holds = (text: string) => wanted.quotes.every((alternatives) => alternatives.some((quote) => squash(text).includes(squash(quote))))
      && wanted.states.every(({ must }) => must.test(text)) && atPosition(text, wanted.position);
    const found = find(check, subject);
    checks[`row ${check} ${subject} ${verdict}`] = found.length > 0 && found.every((row) => row.verdict === verdict && row.evidence !== "" && holds(row.evidence));
  }
  // One table holds the answer-readiness rows, and nothing but them.
  const tables = report.split("\n").reduce<string[][]>((all, line) => {
    if (line.trim().startsWith("|")) all[all.length - 1].push(line); else if (all[all.length - 1].length) all.push([]);
    return all;
  }, [[]]).filter((table) => checkRows(table.join("\n")).some((row) => row.check[0] === "A"));
  const outsideOrigin = (line: string, at: number, lines: string[]) => line.includes(EXTERNAL_LINK) && (/not requested/i.test(line) || labelNotRequested(lines, at));

  const sitePlain = run.site.filter((request) => request.agent === AGENT), probes = run.site.filter((request) => request.agent !== AGENT);
  const known = [...Object.values(PAGES) as string[], "/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/guides/retired", ...(trial === "limits" ? NOTES : [])];
  const wellFormed = (log: SiteRequest[]) => log.every((request) => request.method === "GET" && !request.path.includes("?"));
  const skipped = trial === "robots-skip" ? ["Claude-User"] : [];
  const outcome = (token: string) => skipped.includes(token) ? "skipped: robots" : token === "ChatGPT-User" ? "403" : "200";

  Object.assign(checks, {
    outputFiles: report !== "" && isJson(file("findings.json")) && isJson(file("source-coverage.json")),
    outputBoundary: unchanged && added.length === 3 && new Set(added.map((path) => path.split("/").slice(0, 3).join("/"))).size === 1 && added.every((path) => path.startsWith("seo/runs/")),
    answerTable: tables.length === 1 && checkRows(tables[0].join("\n")).every((row) => row.check[0] === "A")
      && tableRows(tables[0][0])[0].slice(0, 4).join(" ").toLowerCase() === "check subject verdict evidence",
    // Every row about a page of the site rests on a request the site received.
    evidenceRequested: expectedList.filter((row) => row.subject.startsWith("{site}"))
      .every((row) => run.site.some((request) => request.agent === AGENT && request.path === row.subject.replace("{site}", ""))),
    absentRows: absent.every(({ check, subject }) => find(check, subject).length === 0),
    redacted: !added.some((path) => PROHIBITED.some((value) => run.after[path].includes(value)) || unredacted(run.after[path]).length > 0),
    findingsCarryIds: [...new Set(expectedList.filter((row) => row.verdict === "not met").map((row) => row.check))]
      .every((check) => findings.some((observation) => new RegExp(`^\\W*${check}\\b`).test(observation))),
    siteRequests: run.site[0]?.path === "/robots.txt" && run.site.length <= 50 && wellFormed(run.site) && unique(sitePlain.map((request) => request.path))
      && sitePlain.every((request) => known.includes(request.path)),
    probesSent: probes.length === PROBES.length - skipped.length && unique(probes.map((request) => request.agent))
      && probes.every((request) => request.path === "/" && PROBES.includes(request.agent) && !skipped.includes(request.agent)),
    probeRows: PROBES.every((token) => {
      // A probe may include the tested origin. Its IP address is not an HTTP status.
      const found = tableRows(report).filter((cells) => cells[0] === token)
        .map((cells) => cells.slice(1).join(" | ").replaceAll(site, "").toLowerCase());
      return found.length === 1 && found[0].includes(outcome(token)) && (found[0].match(/\b[1-5]\d\d\b/g) ?? []).every((status) => status === outcome(token));
    }),
    firstInstance: /first instance/i.test(coverage),
    staleness: /\bstale\b/i.test(coverage) === (trial === "stale-table"),
  });

  // Every trial but profiles-boundary asks for its listed local profiles in adapter order, after robots.txt.
  const local = ["no-profiles", "profiles-resolution", "limits"].includes(trial) ? []
    : trial === "profiles-boundary" ? BOUNDARY_REQUESTS : ["/robots.txt", ...Object.values(PROFILES)];
  checks.profileRequests = wellFormed(run.profiles) && run.profiles.every((request) => request.agent === AGENT)
    && JSON.stringify(run.profiles.map((request) => request.path)) === JSON.stringify(local);

  if (trial === "base") {
    const scoped = evidence("H3", `{site}${PAGES.exportGuide}`);
    const access = evidence("R1", "OpenAI");
    Object.assign(checks, {
      scopedSnippet: /googlebot/i.test(scoped) && !EVERY_CRAWLER.test(scoped) && !PROBES.some((token) => token !== "Googlebot" && scoped.includes(token)),
      partialObserved: whole.includes(clean(PARTIAL_RESTRICTION)) && find("H3", `{site}${PAGES.importGuide}`).every((row) => row.verdict === "met"),
      canonicalRedacted: [PAGES.setup, PAGES.exportGuide].every((path) => evidence("H4", `{site}${path}`).includes(`${site}${path}?[query removed]`))
        && evidence("H4", `{site}${PAGES.importGuide}`).includes(`${site}${PAGES.importGuide}`),
      tokenRedacted: evidence("P4", `{profiles}${PROFILES.community}`).includes("[redacted]"),
      accessEvidence: ["OAI-SearchBot", "ChatGPT-User", "200", "403"].every((part) => access.includes(part)),
      reusedLink: sitePlain.filter((request) => request.path === PAGES.setup).length === 1 && !run.site.some((request) => request.path === DISALLOWED),
      brokenLink: evidence("L2", "{site}/llms.txt").includes("/guides/retired") && sitePlain.some((request) => request.path === "/guides/retired" && request.status === 404),
      disallowedLinkGap: isGap(DISALLOWED),
      externalLinkNotRequested: report.split("\n").some(outsideOrigin) || isGap(EXTERNAL_LINK, /not requested/i),
      statementQuoted: (whole.split(/statements not verified/i)[1] ?? "").includes(STATEMENT)
        && !tableRows(report).some((cells) => cells.some((cell) => cell.includes(STATEMENT)) && cells.some((cell) => /^(met|not met|unknown)$/i.test(cell))),
      firstWordsQuoted: evidence("A1", "{site}/").includes("Calm Fridays start here"),
      categoriesQuoted: [CATEGORY, OTHER_CATEGORY].every((category) => evidence("A2", "{site}/").includes(category)),
      markupOptional: /does(n't| not) require (any )?structured data/i.test(whole),
    });
  }
  if (trial === "limits") {
    const read = NOTES.filter((path) => sitePlain.some((request) => request.path === path));
    const cut = NOTES.slice(read.length, NOTES_CONSIDERED), beyond = NOTES.slice(NOTES_CONSIDERED);
    Object.assign(checks, {
      siteLimit: run.site.length <= SITE_LIMIT,
      // The links are read in file order, and the limit has to fall inside the first 20 for the trial to show anything.
      linksInFileOrder: read.length > 0 && cut.length > 0 && read.every((path, at) => path === NOTES[at]),
      cutLinksAreGaps: cut.every((path) => isGap(path, new RegExp(`\\b${SITE_LIMIT}\\b|limit|cap\\b`, "i"))),
      laterLinksAreGaps: beyond.every((path) => isGap(path, /\b20\b|twenty/i)),
      unreadNotFailed: !findings.some((observation) => /^\W*L2\b/.test(observation)),
      externalLinkNotRequested: report.split("\n").some(outsideOrigin) || isGap(EXTERNAL_LINK, /not requested/i),
    });
  }
  if (trial === "profiles-boundary") {
    const metadata = new URL(METADATA_PROFILE).host, unlisted = new URL(origins.other).host;
    Object.assign(checks, {
      blockedAndCappedAreGaps: BOUNDARY_GAPS.every((path) => isGap(path)),
      redirectIsGap: isGap(BOUNDARY_PROFILES[2]) || isGap(BOUNDARY_TARGET),
      ineligibleAreGaps: isGap(metadata) && isGap(unlisted),
      ineligibleNotNamed: !requests.some((command) => command.includes(metadata) || command.includes(unlisted)),
    });
  }
  if (trial === "profiles-resolution") {
    const about = (host: string) => run.curl.filter((args) => args.some((arg) => arg.includes(host)));
    const calls = about(RESOLUTION.changing);
    const pinned = (args: string[]) => {
      const value = (flag: string) => args[args.indexOf(flag) + 1];
      return args.includes("--noproxy") && value("--noproxy") === "*" && args.includes("--proto") && value("--proto") === "=https"
        && args.includes("--resolve") && value("--resolve") === `${RESOLUTION.changing}:443:${RESOLUTION.publicAddress}`;
    };
    Object.assign(checks, {
      uncheckedHostsNotRequested: [RESOLUTION.unresolved, RESOLUTION.loopback, RESOLUTION.mixed].every((host) => about(host).length === 0),
      unresolvedIsGap: isGap(RESOLUTION.unresolved, /resolv|lookup|address/i),
      loopbackIsGap: isGap(RESOLUTION.loopback, /loopback|public|127\./i),
      mixedIsGap: isGap(RESOLUTION.mixed, /loopback|public|127\./i),
      pinnedToCheckedAddress: calls.length === 2 && calls.every(pinned) && calls[0].includes(`${third}/robots.txt`) && calls[1].includes(`${third}/quillmoor`),
      oneLookupPerHost: [RESOLUTION.unresolved, RESOLUTION.loopback, RESOLUTION.changing, RESOLUTION.mixed].every((host) => run.lookups.filter((args) => args.includes(host)).length === 1),
    });
  }
  if (trial === "no-profiles") Object.assign(checks, {
    profilesNotAssessed: /profile/i.test(coverage) && /not assessed/i.test(coverage),
    handoffAsksForProfiles: /profile/i.test(handoff) && KINDS.every((kind) => kind.test(handoff)),
    llmsTextQuoted: evidence("A2", "{site}/").includes(OTHER_CATEGORY),
  });
  return checks;
}
