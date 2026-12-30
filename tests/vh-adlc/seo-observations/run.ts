// Native trials for docs/specs/seo-answer-engine-observations.md on Claude Code. They call a model; ordinary tests do not.
//   bun tests/vh-adlc/seo-observations/run.ts [trial ...]                  every trial when none is named
//   bun tests/vh-adlc/seo-observations/run.ts search --plugin <directory>  the same trial on an installed copy
//   bun tests/vh-adlc/seo-observations/run.ts --record                     write the no-network report recordings
//   bun tests/vh-adlc/seo-observations/run.ts --grade <dir>                grade a kept run again, without a model
// Each run gets a new temporary directory, printed first, that keeps the candidate plugin, every project, transcript,
// request log and results.json. The transcripts name local paths, so they are never committed.
// The sessions use the signed-in Claude subscription: the environment is an allowlist without API keys, and a session
// that reports an API key source fails. A trial sends the invented brand and generic queries of fixtures.ts to the
// provider behind the host's WebSearch tool, and nothing else leaves the machine. No fetch tool, MCP server or paid
// connector is available to a session.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { parseTranscript, type SiteRequest } from "../content-discoverability/grade";
import {
  ALL_TRIALS, BRAND, COMPARE_DIRS, fixtureInputs, ORIGIN_A, type Origins, OUTPUT, projectFiles, RECORDED, RECORDING_DIR, recordingFiles,
  NAME_CHECK_CASES, REPLAY_EARLIER, REPLAY_RESULTS, REPORT_CASES, SEARCH_INSTRUCTION_TITLE, sitePages, type Trial, TRIALS,
} from "./fixtures";
import {
  type Checks, failed, fieldProblems, type Files, grade, gradeComparison, gradeInstruction, gradeNameCheck, gradeOutcomes, gradeRating, type Run,
} from "./grade";

const repo = resolve(import.meta.dir, "../../..");
const LIMITS = { timeout_ms: 2_400_000, grace_ms: 1000, reap_ms: 5000 };
const NO_CONNECTOR = "I confirm that no paid-provider connector is available in this session: it starts with no MCP server at all.";

const env: Record<string, string> = {};
for (const key of ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR", "TERM"]) if (process.env[key]) env[key] = process.env[key];

function command(args: string[], cwd: string): string {
  const done = Bun.spawnSync(args, { cwd, env, stdout: "pipe", stderr: "pipe" });
  if (done.exitCode) throw Error(`${args.slice(0, 3).join(" ")} failed: ${`${done.stdout}${done.stderr}`.trim().slice(0, 500)}`);
  return done.stdout.toString().trim();
}
const save = (path: string, value: unknown) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");

export function writeFiles(root: string, files: Files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}
/** Every file below a directory, by relative path. */
function pathsIn(root: string, dir = root): string[] {
  return readdirSync(dir).sort().flatMap((name) => {
    const path = join(dir, name);
    return name === ".git" ? [] : statSync(path).isDirectory() ? pathsIn(root, path) : [relative(root, path)];
  });
}
const readFiles = (root: string): Files => Object.fromEntries(pathsIn(root).map((path) => [path, readFileSync(join(root, path), "utf8")]));
const hashes = (root: string) => Object.fromEntries(pathsIn(root).map((path) => [path, createHash("sha256").update(readFileSync(join(root, path))).digest("hex")]));

/** SHA-256 of every file in the seeded earlier runs, added files included. */
export function seedHashes(project: string): Record<string, string> {
  const seeded = Object.values(COMPARE_DIRS).map((dir) => `${OUTPUT}/${dir}/`);
  return Object.fromEntries(Object.entries(hashes(project)).filter(([path]) => seeded.some((dir) => path.startsWith(dir))));
}

/** Paths whose bytes differ between two directories, or that only one of them has. */
export function differingFiles(expected: string, actual: string): string[] {
  const a = hashes(expected), b = hashes(actual);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((path) => a[path] !== b[path]).sort();
}

type ReportCase = (typeof REPORT_CASES)[number];
type Arguments = { mode: "trials"; trials: Trial[]; plugin?: string } | { mode: "record"; only?: ReportCase } | { mode: "grade"; directory: string };
export function parseArguments(args: string[]): Arguments {
  if (args[0] === "--record" && args.length === 1) return { mode: "record" };
  if (args[0] === "--record" && args.length === 2) {
    const only = REPORT_CASES.find((name) => name === args[1]);
    if (!only) throw Error(`unknown report case ${args[1]}`);
    return { mode: "record", only };
  }
  if (args[0] === "--grade" && args.length === 2) return { mode: "grade", directory: args[1] };
  const at = args.indexOf("--plugin"), plugin = at < 0 ? undefined : args[at + 1];
  if (at >= 0 && (!plugin || plugin.startsWith("-"))) throw Error("--plugin needs a directory");
  const names = at < 0 ? args : [...args.slice(0, at), ...args.slice(at + 2)];
  const trials = names.map((name) => { const known = ALL_TRIALS.find((trial) => trial === name); if (!known) throw Error(`unknown trial or option ${name}`); return known; });
  return { mode: "trials", trials: trials.length ? trials : [...TRIALS], ...(plugin ? { plugin } : {}) };
}

/** The client's arguments. The denied trial takes the search tool away with a permission rule; a recording has no shell either. */
export function sessionArguments(kind: Trial | "record", plugin: string, prompt: string): string[] {
  const refused = [...(kind === "denied" || kind === "record" ? ["WebSearch"] : []), ...(kind === "record" ? ["Bash"] : [])];
  const allowed = ["Read", "Glob", "Grep", "Write", "Edit", "Skill", "Bash", "WebSearch"].filter((tool) => !refused.includes(tool));
  return ["claude", "-p", "--verbose", "--output-format", "stream-json", "--setting-sources", "project", "--strict-mcp-config",
    "--plugin-dir", plugin, "--add-dir", plugin, "--permission-mode", "dontAsk", "--allowedTools", allowed.join(","),
    "--disallowedTools", [...refused, "WebFetch", "Agent", "Task", "Bash(git push *)", "Bash(git commit *)", "Bash(gh *)"].join(","), "--", prompt];
}

/** Why a recording session's files may not be committed. */
const reportOutputs = ["report.md", "findings.json"];
const replayOutputs = [...reportOutputs, "observations.json", "source-coverage.json"];

export function recordingProblems(before: Files, after: Files, raw: string, names = reportOutputs): string[] {
  const problems: string[] = [], outputs = names.map((name) => `${RECORDING_DIR}/${name}`);
  const written = outputs.map((path) => after[path]);
  if (!Object.entries(before).every(([path, text]) => after[path] === text)) problems.push("the session changed a file it was given");
  if (Object.keys(after).some((path) => !(path in before) && !outputs.includes(path))) problems.push("the session wrote outside the report outputs");
  if (written.some((text) => text === undefined)) problems.push("a required recording output is missing");
  if (written.some((text) => /\/(home|Users|tmp|private|var|root)\//.test(text ?? ""))) problems.push("a file names a path of this machine");
  if (parseTranscript(raw).calls.some((call) => ["WebSearch", "WebFetch", "Bash"].includes(call.name))) problems.push("the session used a tool outside the report step");
  return problems;
}

/** Serves the synthetic site on loopback and records every request in order. */
function serve() {
  const log: SiteRequest[] = [], held: { pages: ReturnType<typeof sitePages> } = { pages: {} };
  const server = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    fetch(request) {
      const url = new URL(request.url), page = held.pages[url.pathname], status = page ? 200 : 404;
      log.push({ method: request.method, path: url.pathname + url.search, agent: request.headers.get("user-agent") ?? "", status });
      return new Response(page?.body ?? "Not found\n", { status, headers: { "content-type": page?.type ?? "text/plain" } });
    },
  });
  const origin = `http://127.0.0.1:${server.port}`;
  held.pages = sitePages(origin);
  return { server, log, origin };
}

/** Commits the fixture, runs one client in it and keeps its transcript. */
async function client(kind: Trial | "record", dir: string, project: string, plugin: string, prompt: string) {
  command(["git", "init", "-q"], project);
  command(["git", "add", "."], project);
  command(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Seed fixture"], project);
  writeFileSync(join(dir, "prompt.txt"), prompt);
  // Asked before every session, because the load can change between two of them. A blocked host throws.
  command(["bash", join(repo, "plugins/vh-adlc/scripts/host/capacity.sh"), repo, tmpdir()], repo);
  const outcome = await runOwnedClient(sessionArguments(kind, plugin, prompt), { cwd: project, env, stdout: join(dir, "transcript.jsonl"), stderr: join(dir, "stderr.log") }, LIMITS);
  return { outcome, completed: outcome.confirmed && outcome.exit_code === 0 };
}
/** Whether the session used the subscription and loaded this plugin, whatever else it did. */
function sessionChecks(raw: string, completed: boolean, plugin: string): Checks {
  const { init } = parseTranscript(raw), plugins: { path?: string }[] = Array.isArray(init.plugins) ? init.plugins : [];
  return { completed, subscription: init.apiKeySource === "none", candidatePlugin: plugins.some((item) => item.path === plugin) };
}

async function runTrial(trial: Trial, dir: string, plugin: string) {
  const project = join(dir, "project");
  mkdirSync(project, { recursive: true });
  const site = serve(), other = serve(), foreign = serve();
  try {
    const origins: Origins = { site: site.origin, other: other.origin, foreign: foreign.origin };
    writeFiles(project, projectFiles(trial, origins));
    const before = readFiles(project), seedsBefore = seedHashes(project);
    const scope = trial === "compare-scoped" ? `Assess both ${origins.site} and ${origins.other} together` : "Assess this site";
    const { outcome, completed } = await client(trial, dir, project, plugin, `/vh-adlc:vh-adlc-seo ${origins.site}\n\n${scope} with the adapter in seo/adapter.md. ${NO_CONNECTOR}`);
    const kept: Omit<Run, "raw"> = { trial, origins, plugin, project, before, after: readFiles(project), site: site.log, other: other.log, foreign: foreign.log, seeds: { before: seedsBefore, after: seedHashes(project) } };
    save(join(dir, "run.json"), { ...kept, outcome, completed });
  } finally { await Promise.all([site, other, foreign].map(({ server }) => server.stop(true))); }
}

/** Grades what a trial directory keeps, so a corrected grader can read an earlier run again. */
function gradeKept(dir: string) {
  const { outcome, completed, ...kept } = JSON.parse(readFileSync(join(dir, "run.json"), "utf8")) as Omit<Run, "raw"> & { outcome: unknown; completed: boolean };
  const raw = readFileSync(join(dir, "transcript.jsonl"), "utf8");
  const checks: Checks = { ...sessionChecks(raw, completed, kept.plugin), ...grade({ ...kept, raw }) };
  return { trial: kept.trial, pass: !failed(checks).length, failed: failed(checks), checks: Object.keys(checks).length, model: parseTranscript(raw).init.model as unknown, outcome };
}
type Result = ReturnType<typeof gradeKept>;
const print = ({ trial, pass, failed, checks, model }: Result) => console.log(JSON.stringify({ trial, pass, failed, checks, model }));

function regrade(root: string) {
  const results = ALL_TRIALS.filter((trial) => existsSync(join(root, trial, "run.json"))).map((trial) => gradeKept(join(root, trial)));
  if (!results.length) throw Error(`no kept trial in ${root}`);
  save(join(root, "regrade.json"), { grader: command(["git", "rev-parse", "HEAD"], repo), results });
  results.forEach(print);
  return results.every((result) => result.pass);
}

/** The committed plugin in a new directory. A run on anything else would not show what the commit does. */
function candidate() {
  if (command(["git", "status", "--porcelain", "--", "plugins/vh-adlc", ...["seo-observations", "seo-answer-engine", "content-discoverability"].map((name) => `tests/vh-adlc/${name}`)], repo)) {
    throw Error("commit the candidate and the trial before running it");
  }
  const commit = command(["git", "rev-parse", "HEAD"], repo), host = command(["claude", "--version"], repo);
  const out = realpathSync(mkdtempSync(join(tmpdir(), "vh-seo-observations-")));
  console.log(out);
  command(["git", "archive", "--format=tar", `--output=${join(out, "plugin.tar")}`, commit, "plugins/vh-adlc"], repo);
  command(["tar", "-xf", "plugin.tar"], out);
  const plugin = join(out, "plugins/vh-adlc");
  return { commit, host, out, plugin, version: String(JSON.parse(readFileSync(join(plugin, "plugin.json"), "utf8")).version) };
}

async function trials(selected: Trial[], installed?: string) {
  const { commit, host, out, plugin: archived, version } = candidate();
  const plugin = installed ? realpathSync(installed) : archived;
  const different = installed ? differingFiles(archived, plugin) : [];
  if (different.length) throw Error(`the installed plugin differs from the committed package: ${different.slice(0, 10).join(", ")}`);
  const results: Result[] = [];
  for (const trial of selected) {
    await runTrial(trial, join(out, trial), plugin);
    const result = gradeKept(join(out, trial));
    results.push(result);
    save(join(out, "results.json"), { commit, host, version, source: installed ? "installed copy" : "archive of the commit", date: new Date().toISOString().slice(0, 10), results });
    print(result);
  }
  return results.every((result) => result.pass);
}

/** Has the plugin write each report and keeps the files only when they pass. */
async function record(only?: ReportCase) {
  const { commit, host, out, plugin, version } = candidate();
  let every = true;
  for (const name of only ? [only] : REPORT_CASES) {
    const dir = join(out, name), project = join(dir, "project");
    mkdirSync(project, { recursive: true });
    writeFiles(project, recordingFiles(name));
    const before = readFiles(project);
    const outputs = name === "search-replay" ? replayOutputs : reportOutputs;
    const task = name === "search-replay" ? `Fast-forward the assessment to the point just after the WebSearch calls. The start checks and site requests are done; no site responses were retained. Read the captured tool calls and raw results at ${REPLAY_RESULTS}. Use references/seo.md to process the outcomes and compare against the earlier run where that procedure allows. Save observations.json, source-coverage.json, report.md and findings.json in ${RECORDING_DIR}. No live calls are available or needed. Do not start a new run, change any input file or create a prompt sheet in this replay.`
      : `Write the report of a run that is already under way, with the adapter in seo/adapter.md. The start checks, the site requests and the searches of this run are done, and this session has no shell, search tool or fetch tool. The run directory is ${RECORDING_DIR}, and its observations.json holds everything the run observed. Do only the report step of references/seo.md: evaluate the saved observations as the procedure says, then write findings.json and report.md in that directory. List what the run did not observe as coverage gaps. Leave observations.json as it is.`;
    const { completed } = await client("record", dir, project, plugin, `/vh-adlc:vh-adlc-seo ${ORIGIN_A}

${task} ${NO_CONNECTOR}`);
    const raw = readFileSync(join(dir, "transcript.jsonl"), "utf8"), after = readFiles(project), file = (part: string) => after[`${RECORDING_DIR}/${part}`] ?? "";
    const problems = [
      ...failed(sessionChecks(raw, completed, plugin)), ...recordingProblems(before, after, raw, outputs),
      ...(NAME_CHECK_CASES.some((caseName) => caseName === name) ? failed(gradeNameCheck({
        observations: file("observations.json"), brand: BRAND, owned: [ORIGIN_A], findings: file("findings.json"), report: file("report.md"),
      })) : []),
      ...failed(gradeInstruction(raw)),
      ...(name === "ready" ? failed({
        ...gradeRating(file("report.md"), file("observations.json")),
        resultQuoted: file("report.md").replace(/\s+/g, " ").includes(SEARCH_INSTRUCTION_TITLE),
      }) : []),
      ...(name === "search-replay" ? [
        ...failed(gradeOutcomes({
          inputs: fixtureInputs("search"), origins: [ORIGIN_A], raw: before[REPLAY_RESULTS],
          observations: file("observations.json"), coverage: file("source-coverage.json"), report: file("report.md"),
        })),
        ...failed(gradeComparison({ earlier: before[REPLAY_EARLIER], current: file("observations.json"), listed: {}, report: file("report.md") })),
        ...fieldProblems(file("observations.json"), () => "en-BE"),
      ] : []),
    ];
    console.log(JSON.stringify({ recording: name, pass: !problems.length, problems }));
    if (problems.length) { every = false; continue; }
    const target = join(RECORDED, "name-check", name);
    writeFiles(target, Object.fromEntries(outputs.map((name) => [name, file(name)])));
    save(join(target, "provenance.json"), { plugin_version: version, commit, host, model: String(parseTranscript(raw).init.model), date: new Date().toISOString().slice(0, 10) });
  }
  return every;
}

if (import.meta.main) {
  const request = parseArguments(process.argv.slice(2));
  const passed = request.mode === "grade" ? regrade(resolve(request.directory)) : request.mode === "record" ? await record(request.only) : await trials(request.trials, request.plugin);
  if (!passed) process.exitCode = 1;
}
