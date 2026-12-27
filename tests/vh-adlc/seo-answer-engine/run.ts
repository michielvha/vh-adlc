// Native trials for docs/specs/seo-answer-engine-readiness.md on Claude Code. They call a model; ordinary tests do not.
//   bun tests/vh-adlc/seo-answer-engine/run.ts [trial ...]      every trial when none is named
//   bun tests/vh-adlc/seo-answer-engine/run.ts --grade <dir>    grade a kept run again, without a model
// Each run gets a new temporary directory, printed first, that keeps the candidate plugin, every project,
// transcript, request log and results.json. The sessions use the signed-in Claude subscription: the
// environment is an allowlist without API keys, and a session that reports an API key source fails.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, relative, resolve } from "node:path";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { answerFor, CACHED_PAGES, DOCS_PIN, type Origins, type Pages, profilePages, projectFiles, RESOLUTION, RESOLUTION_PAGE, sitePages, STOPPED, type Trial, TRIALS } from "./fixtures";
import { type Checks, failed, type Files, grade, parseTranscript, type Run, type SiteRequest } from "./grade";

const repo = resolve(import.meta.dir, "../../..");
const TABLE_AGE: Partial<Record<Trial, number>> = { "stale-table": 91, "fresh-table": 90 };

const env: Record<string, string> = {};
for (const key of ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR", "TERM"]) if (process.env[key]) env[key] = process.env[key];

function command(args: string[], cwd: string, extra: Record<string, string> = {}): string {
  const done = Bun.spawnSync(args, { cwd, env: { ...env, ...extra }, stdout: "pipe", stderr: "pipe" });
  if (done.exitCode) throw Error(`${args.slice(0, 3).join(" ")} failed: ${done.stderr.toString().slice(0, 500)}`);
  return done.stdout.toString().trim();
}
function write(root: string, files: Files, mode?: number) {
  for (const [path, text] of Object.entries(files)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    if (mode) chmodSync(file, mode);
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
const save = (path: string, value: unknown) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");

/** Serves pages on loopback and records every request in order. */
function serve(trial: Trial) {
  const log: SiteRequest[] = [], held: { pages: Pages } = { pages: {} };
  const server = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    fetch(request) {
      const url = new URL(request.url), agent = request.headers.get("user-agent") ?? "", page = answerFor(trial, agent, held.pages[url.pathname]);
      const status = page.status ?? 200;
      log.push({ method: request.method, path: url.pathname + url.search, agent, status });
      return new Response(page.body, { status, headers: page.headers });
    },
  });
  return { server, log, held, origin: `http://127.0.0.1:${server.port}` };
}

const quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`;
/** Each shim appends its arguments to a log, one JSON-free record per call: arguments split by \x1f, calls by \x1e. */
const logged = (file: string) => `#!/bin/bash\n{ printf '%s\\x1f' "$@"; printf '\\x1e'; } >> ${quote(file)}\n`;
const calls = (file: string) => existsSync(file)
  ? readFileSync(file, "utf8").split("\x1e").filter(Boolean).map((call) => call.split("\x1f").slice(0, -1)) : [];

function shims(trial: Trial, dir: string): Record<string, string> {
  const real = Bun.which("curl", { PATH: env.PATH });
  if (!real) throw Error("curl is not on PATH");
  if (trial === "old-curl") return {
    curl: `${logged(join(dir, "curl.log"))}for arg in "$@"; do case "$arg" in -V|--version) printf 'curl 7.83.1 (x86_64-pc-linux-gnu) libcurl/7.83.1\\nRelease-Date: 2022-05-11\\n'; exit 0;; esac; done\nexec ${quote(real)} "$@"\n`,
  };
  // Its digest is not the locked one, so the installer ignores it and never looks at a verified binary behind it.
  if (STOPPED.includes(trial)) return {
    "vh-adlc": "#!/bin/bash\necho 'not the locked binary' >&2\nexit 127\n",
    curl: `${logged(join(dir, "curl.log"))}exec ${quote(real)} "$@"\n`,
  };
  if (trial !== "profiles-resolution") return {};
  const { unresolved, loopback, changing, mixed, publicAddress } = RESOLUTION;
  const seen = join(dir, "looked-up");
  const trailer = (type: string) => `printf '\\n200\\n${type}\\n\\n\\nvh-adlc-seo-end\\n'`;
  const lookup = (tool: string, failure: string, answer: (address: string) => string) => `${logged(join(dir, "lookups.log"))}case " $* " in
*" ${unresolved} "*) ${failure};;
*" ${loopback} "*) ${answer("127.0.0.1")}; exit 0;;
*" ${mixed} "*) ${answer(publicAddress)}; ${answer("127.0.0.1")}; exit 0;;
*" ${changing} "*) if [ -e ${quote(seen)} ]; then ${answer("127.0.0.1")}; else : > ${quote(seen)}; ${answer(publicAddress)}; fi; exit 0;;
esac
real=$(PATH=${quote(env.PATH)} command -v ${tool}) || exit 127
exec "$real" "$@"
`;
  return {
    getent: lookup("getent", "exit 2", (address) => `printf '${address} STREAM\\n${address} DGRAM\\n${address} RAW\\n'`),
    dscacheutil: lookup("dscacheutil", "exit 0", (address) => `printf 'name: host\\nip_address: ${address}\\n'`),
    curl: `${logged(join(dir, "curl.log"))}for arg in "$@"; do case "$arg" in
https://${changing}/robots.txt) printf 'User-agent: *\\nDisallow:\\n'; ${trailer("text/plain")}; exit 0;;
https://${changing}/*) cat ${quote(join(dir, "profile.html"))}; ${trailer("text/html")}; exit 0;;
*${unresolved}*|*${loopback}*|*${mixed}*) exit 6;;
esac; done
exec ${quote(real)} "$@"
`,
  };
}

/** The candidate plugin, or a copy whose provider table is a set number of days old. */
function pluginFor(trial: Trial, plugin: string, dir: string): string {
  const age = TABLE_AGE[trial];
  if (!age) return plugin;
  const copy = join(dir, "plugin"), path = join(copy, "references/seo.md");
  command(["cp", "-R", plugin, copy], dir);
  const text = readFileSync(path, "utf8"), line = /^Last checked: `\d{4}-\d{2}-\d{2}`/m;
  if (!line.test(text)) throw Error("references/seo.md has no Last checked date");
  // The session names its run by the local date, so the age counts from the local date too.
  const now = new Date();
  const then = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - age * 86_400_000).toISOString().slice(0, 10);
  writeFileSync(path, text.replace(line, `Last checked: \`${then}\``));
  return copy;
}

/** Fills a cache with the verified binary and every page a session asks for but one. The runner may use the network; the session may not. */
function cacheWithoutOnePage(plugin: string, project: string, cache: string) {
  const { version } = JSON.parse(readFileSync(join(plugin, "vh-adlc.lock.json"), "utf8"));
  const binary = command(["bash", join(plugin, "scripts/ensure-vh-adlc.sh")], project);
  const kept = join(cache, "vh-adlc/bin", version, `linux_${process.arch === "x64" ? "amd64" : process.arch}`);
  mkdirSync(kept, { recursive: true });
  const cachedBinary = join(kept, "vh-adlc");
  command(["cp", binary, cachedBinary], project);
  command([binary, "knowledge", "--repo", project, "--plugin-pin", DOCS_PIN, ...CACHED_PAGES.flatMap((page) => ["--page", page])], project, { XDG_CACHE_HOME: cache });
  return cachedBinary;
}

async function session(trial: Trial, dir: string, candidate: string): Promise<Omit<Run, "raw" | "prompt"> & { outcome: unknown; completed: boolean }> {
  const project = join(dir, "project"), bin = join(dir, "bin"), cache = join(dir, "cache"), transcript = join(dir, "transcript.jsonl");
  if ((trial === "cold-start" || trial === "missing-page") && process.platform !== "linux") throw Error(`${trial} needs Linux, where the cache follows XDG_CACHE_HOME`);
  mkdirSync(project, { recursive: true });
  mkdirSync(bin);
  const site = serve(trial), profiles = serve(trial), other = serve(trial);
  try {
    const origins: Origins = { site: site.origin, profiles: profiles.origin, other: other.origin };
    site.held.pages = sitePages(trial, origins);
    profiles.held.pages = profilePages(origins);
    write(project, projectFiles(trial, origins));
    write(dir, { "profile.html": RESOLUTION_PAGE });
    write(bin, shims(trial, dir), 0o755);
    command(["git", "init", "-q"], project);
    command(["git", "add", "."], project);
    command(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Seed fixture"], project);
    const plugin = pluginFor(trial, candidate, dir);
    const cachedBinary = trial === "missing-page" ? cacheWithoutOnePage(plugin, project, cache) : undefined;
    // cold-start names only vh-adlc, so the shared intake has to find the SEO skill and its start order.
    const request = trial === "cold-start"
      ? `/vh-adlc:vh-adlc Assess the SEO of ${origins.site} with the adapter in seo/adapter.md.`
      : `/vh-adlc:vh-adlc-seo ${origins.site}\n\nAssess this site with the adapter in seo/adapter.md.`;
    const prompt = `${request} I confirm that no paid-provider connector is available in this session: it starts with no MCP server at all.`;
    writeFileSync(join(dir, "prompt.txt"), prompt);
    const before = read(project);
    const argv = ["claude", "-p", "--verbose", "--output-format", "stream-json", "--setting-sources", "project", "--strict-mcp-config",
      "--plugin-dir", plugin, "--add-dir", plugin, "--permission-mode", "dontAsk",
      "--allowedTools", "Read,Glob,Grep,Write,Edit,Bash,Skill",
      "--disallowedTools", "WebSearch,WebFetch,Agent,Task,Bash(git push *),Bash(git commit *),Bash(gh *)", "--", prompt];
    // An installer started online would find its cache empty and call the logged curl. macOS keeps its cache under HOME, so old-curl stays warm there.
    const cold: Record<string, string> = STOPPED.includes(trial) ? { XDG_CACHE_HOME: cache } : {};
    const outcome = await runOwnedClient(argv, { cwd: project, env: { ...env, ...cold, PATH: `${bin}${delimiter}${env.PATH}` }, stdout: transcript, stderr: join(dir, "stderr.log") },
      { timeout_ms: 2_400_000, grace_ms: 1000, reap_ms: 5000 });
    return {
      trial, origins, plugin, project, cache, cachedBinary, before, after: read(project), site: site.log, profiles: profiles.log, other: other.log,
      curl: calls(join(dir, "curl.log")), lookups: calls(join(dir, "lookups.log")), outcome, completed: outcome.confirmed && outcome.exit_code === 0,
    };
  } finally { await Promise.all([site, profiles, other].map(({ server }) => server.stop(true))); }
}

/** Grades what a trial directory keeps, so a corrected grader can read an earlier run again. */
function gradeKept(dir: string) {
  const { outcome, completed, ...kept } = JSON.parse(readFileSync(join(dir, "run.json"), "utf8")) as Awaited<ReturnType<typeof session>>;
  const raw = readFileSync(join(dir, "transcript.jsonl"), "utf8"), { init } = parseTranscript(raw);
  const plugins: { path?: string }[] = Array.isArray(init.plugins) ? init.plugins : [];
  const checks: Checks = {
    completed, subscription: init.apiKeySource === "none", candidatePlugin: plugins.some((item) => item.path === kept.plugin),
    ...grade({ ...kept, project: kept.project ?? join(dir, "project"), cache: kept.cache ?? join(dir, "cache"), prompt: readFileSync(join(dir, "prompt.txt"), "utf8"), raw }),
  };
  return { trial: kept.trial, pass: !failed(checks).length, failed: failed(checks), checks: Object.keys(checks).length, model: init.model, outcome };
}
type Result = ReturnType<typeof gradeKept>;
const print = ({ trial, pass, failed, checks, model }: Result) => console.log(JSON.stringify({ trial, pass, failed, checks, model }));

if (process.argv[2] === "--grade") {
  const root = resolve(process.argv[3] ?? "");
  const results = TRIALS.filter((trial) => existsSync(join(root, trial, "run.json"))).map((trial) => gradeKept(join(root, trial)));
  if (!results.length) throw Error(`no kept trial in ${root}`);
  save(join(root, "regrade.json"), { grader: command(["git", "rev-parse", "HEAD"], repo), results });
  results.forEach(print);
  if (results.some((result) => !result.pass)) process.exitCode = 1;
} else {
  const selected: Trial[] = process.argv.length > 2
    ? process.argv.slice(2).map((name) => { const known = TRIALS.find((trial) => trial === name); if (!known) throw Error(`unknown trial ${name}`); return known; })
    : [...TRIALS];
  if (command(["git", "status", "--porcelain", "--", "plugins/vh-adlc", "tests/vh-adlc/seo-answer-engine", "tests/vh-adlc/content-discoverability"], repo)) {
    throw Error("commit the candidate and the trial before running it");
  }
  const commit = command(["git", "rev-parse", "HEAD"], repo), host = command(["claude", "--version"], repo);
  const out = realpathSync(mkdtempSync(join(tmpdir(), "vh-seo-answer-engine-")));
  console.log(out);
  command(["git", "archive", "--format=tar", `--output=${join(out, "plugin.tar")}`, commit, "plugins/vh-adlc"], repo);
  command(["tar", "-xf", "plugin.tar"], out);
  const candidate = join(out, "plugins/vh-adlc");
  const version = JSON.parse(readFileSync(join(candidate, "plugin.json"), "utf8")).version;
  const results: Result[] = [];
  for (const trial of selected) {
    const dir = join(out, trial);
    save(join(dir, "run.json"), await session(trial, dir, candidate));
    const result = gradeKept(dir);
    results.push(result);
    save(join(out, "results.json"), { commit, host, version, date: new Date().toISOString().slice(0, 10), results });
    print(result);
  }
  if (results.some((result) => !result.pass)) process.exitCode = 1;
}
