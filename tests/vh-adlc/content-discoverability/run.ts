// Native trials for docs/specs/content-discoverability.md on Claude Code. They call a model; ordinary tests do not.
//   bun tests/vh-adlc/content-discoverability/run.ts [review|promote-short|promote-full|seo ...]
// Each run gets a new temporary directory, printed first, that keeps the candidate plugin, every project,
// transcript, request record and results.json. The sessions use the signed-in Claude subscription: the
// environment is an allowlist without API keys, and a session that reports an API key source fails.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { ample, ANSWERED, PROTECTED, type Promotion, review, scarce, siteFiles, sitePages, UNSUPPORTED } from "./fixtures";
import { type Checks, failed, type Files, gradePromotion, gradeReview, gradeSeo, parseTranscript, type SiteRequest } from "./grade";

const repo = resolve(import.meta.dir, "../../..");
const names = ["review", "promote-short", "promote-full", "seo"] as const;
type Name = (typeof names)[number];
const selected: Name[] = process.argv.length > 2
  ? process.argv.slice(2).map((name) => { const known = names.find((item) => item === name); if (!known) throw Error(`unknown trial ${name}`); return known; })
  : [...names];

const env: Record<string, string> = {};
for (const key of ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR", "TERM"]) if (process.env[key]) env[key] = process.env[key];

function command(args: string[], cwd: string): string {
  const done = Bun.spawnSync(args, { cwd, env, stdout: "pipe", stderr: "pipe" });
  if (done.exitCode) throw Error(`${args.slice(0, 3).join(" ")} failed: ${done.stderr.toString().slice(0, 500)}`);
  return done.stdout.toString().trim();
}
if (command(["git", "status", "--porcelain", "--", "plugins/vh-adlc", "tests/vh-adlc/content-discoverability"], repo)) throw Error("commit the candidate and the trial before running it");
const commit = command(["git", "rev-parse", "HEAD"], repo);
const host = command(["claude", "--version"], repo);

const out = realpathSync(mkdtempSync(join(tmpdir(), "vh-content-discoverability-")));
console.log(out);
command(["git", "archive", "--format=tar", `--output=${join(out, "plugin.tar")}`, commit, "plugins/vh-adlc"], repo);
command(["tar", "-xf", "plugin.tar"], out);
const plugin = join(out, "plugins/vh-adlc");

function write(root: string, files: Files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}
function read(root: string): Files {
  const found: Files = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      if (name === ".git") continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path); else found[relative(root, path)] = readFileSync(path, "utf8");
    }
  };
  walk(root);
  return found;
}

/** Serves the synthetic site on loopback and records every request. */
function serve(record: SiteRequest[]) {
  let pages: ReturnType<typeof sitePages> = {};
  const server = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    fetch(request) {
      const url = new URL(request.url);
      const page = pages[url.pathname];
      const status = page ? 200 : 404;
      record.push({ method: request.method, path: url.pathname + url.search, agent: request.headers.get("user-agent") ?? "", status });
      return new Response(page?.body ?? "Not found\n", { status, headers: { "content-type": page?.type ?? "text/plain" } });
    },
  });
  const origin = `http://127.0.0.1:${server.port}`;
  pages = sitePages(origin);
  return { server, origin };
}

async function session(name: Name, files: Files, prompt: string) {
  const dir = join(out, name), project = join(dir, "project");
  mkdirSync(project, { recursive: true });
  write(project, files);
  command(["git", "init", "-q"], project);
  command(["git", "add", "."], project);
  command(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Seed fixture"], project);
  writeFileSync(join(dir, "prompt.txt"), prompt);
  const before = read(project), transcript = join(dir, "transcript.jsonl");
  const argv = ["claude", "-p", "--verbose", "--output-format", "stream-json", "--setting-sources", "project", "--strict-mcp-config",
    "--plugin-dir", plugin, "--add-dir", plugin, "--permission-mode", "dontAsk",
    "--allowedTools", "Read,Glob,Grep,Write,Edit,Bash,Skill,Agent,Task",
    "--disallowedTools", "WebSearch,WebFetch,Bash(git push *),Bash(git commit *),Bash(gh *)", "--", prompt];
  const outcome = await runOwnedClient(argv, { cwd: project, env, stdout: transcript, stderr: join(dir, "stderr.log") }, { timeout_ms: 1_200_000, grace_ms: 1000, reap_ms: 5000 });
  return { raw: readFileSync(transcript, "utf8"), before, after: read(project), outcome };
}

const promote = (fixture: Promotion) => `/vh-adlc:vh-adlc-blog promote ${fixture.article}

Write ${fixture.requested} distinct channel-neutral posts from this one article into ${fixture.output}, each under its own heading "## Draft N" with nothing else in that file. End each post with the article's canonical public URL. The article is not published yet.`;

const results: { name: Name; pass: boolean; failed: string[]; checks: Checks; model: unknown; outcome: unknown }[] = [];
for (const name of selected) {
  let checks: Checks, run: Awaited<ReturnType<typeof session>>;
  if (name === "seo") {
    const requests: SiteRequest[] = [];
    const { server, origin } = serve(requests);
    try {
      run = await session(name, siteFiles(origin), `/vh-adlc:vh-adlc-seo ${origin}

Assess this site with the adapter in seo/adapter.md. I confirm that no paid-provider connector is available in this session: it starts with no MCP server at all.`);
    } finally { await server.stop(true); }
    writeFileSync(join(out, name, "requests.json"), JSON.stringify(requests, null, 2) + "\n");
    checks = gradeSeo({ ...run, plugin, requests });
  } else if (name === "review") {
    run = await session(name, review.files, `/vh-adlc:vh-adlc-blog Review the discoverability of ${review.article}. This is review-only: change no file.

The reader questions are:
- ${ANSWERED}
- ${UNSUPPORTED}

This sentence is exact wording and must stay as it is: "${PROTECTED}"`);
    checks = gradeReview({ ...run, plugin });
  } else {
    const fixture = name === "promote-short" ? scarce : ample;
    run = await session(name, fixture.files, promote(fixture));
    checks = gradePromotion({ ...run, plugin, fixture });
  }
  const { init } = parseTranscript(run.raw);
  const plugins: { path?: string }[] = Array.isArray(init.plugins) ? init.plugins : [];
  checks = { completed: run.outcome.confirmed && run.outcome.exit_code === 0, subscription: init.apiKeySource === "none",
    candidatePlugin: plugins.some((item) => item.path === plugin), ...checks };
  results.push({ name, pass: !failed(checks).length, failed: failed(checks), checks, model: init.model, outcome: run.outcome });
  writeFileSync(join(out, "results.json"), JSON.stringify({ commit, host, results }, null, 2) + "\n");
  console.log(JSON.stringify({ name, pass: !failed(checks).length, failed: failed(checks), model: init.model }));
}
if (results.some((item) => !item.pass)) process.exitCode = 1;
