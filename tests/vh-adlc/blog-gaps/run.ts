// Native trials for docs/specs/blog-image-gaps-and-owner-edits.md. They call a model; ordinary tests do not.
//   bun tests/vh-adlc/blog-gaps/run.ts images                 the image trial on Claude Code (AC-01)
//   bun tests/vh-adlc/blog-gaps/run.ts edits --host antigravity
//                                                             the owner-edit trial on Antigravity (AC-02)
//   bun tests/vh-adlc/blog-gaps/run.ts edits [--host codex]   the same on Claude Code or Codex; extra evidence, not AC-02
// Inside another sandbox, such as an implementation review's boundary on macOS, add `--no-client-sandbox` to a
// Codex trial: Codex cannot start its own sandbox there, and the outer one must protect the host instead.
// Add `--dry-run` to do everything except call a model: a scripted client takes its place.
// Exit 0: every check of the script passed, and someone still has to read both reports. Exit 1: a check failed. Exit 3: the run proves nothing, so run it again.
// Each run gets a new temporary directory, printed first, that keeps the candidate plugin, the project, the
// session logs and results.json. Sessions use the signed-in subscription: the environment is an allowlist
// without API keys, and a session that reports an API key fails.
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { parseTranscript } from "../content-discoverability/grade";
import { antigravityArgs, antigravityLogs, BLOG_SKILL, codexArgs, DOCS_PIN, edits, failed, gradeEdits, gradeImages, type Host, images, readRun, refusedNesting, tree, validRun, watch, write } from "./trial";

const args = process.argv.slice(2);
const option = (name: string) => { const at = args.indexOf(name); return at < 0 ? undefined : args.splice(at, 2)[1]; };
const flag = (name: string) => { const at = args.indexOf(name); if (at >= 0) args.splice(at, 1); return at >= 0; };
const host = (option("--host") ?? "claude") as Host, dryRun = flag("--dry-run"), ownSandbox = !flag("--no-client-sandbox"), [trial] = args;
if (args.length !== 1 || !["images", "edits"].includes(trial) || !["claude", "codex", "antigravity"].includes(host)) throw Error("usage: run.ts <images|edits> [--host claude|codex|antigravity] [--no-client-sandbox] [--dry-run]");
if (!ownSandbox && host !== "codex") throw Error("--no-client-sandbox applies to Codex only");
if (!ownSandbox) {
  const probe = Bun.spawnSync(["/bin/sh", "-c", 'exec /usr/bin/sandbox-exec -p "$1" /usr/bin/true', "probe",
    `(version 1)(allow default)(deny file-write* (subpath "/vh-blog-gaps-probe-${crypto.randomUUID()}"))`], { stdout: "ignore", stderr: "pipe" });
  if (!refusedNesting({ exitCode: probe.exitCode, stderr: probe.stderr.toString() })) throw Error("--no-client-sandbox needs an outer sandbox, such as the review route's boundary on macOS, and none was found");
}
// Elsewhere the editor may be able to convert the TIFF, so the image trial would not test an unviewable image.
if (trial === "images" && host !== "claude") throw Error("the image trial runs on Claude Code only");

const repo = resolve(import.meta.dir, "../../..");
const env: Record<string, string> = {};
for (const key of ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR", "TERM"]) if (process.env[key]) env[key] = process.env[key];
function command(argv: string[], cwd: string): string {
  const done = Bun.spawnSync(argv, { cwd, env, stdout: "pipe", stderr: "pipe" });
  if (done.exitCode) throw Error(`${argv.slice(0, 4).join(" ")} failed: ${done.stderr.toString().slice(0, 500)}`);
  return done.stdout.toString().trim();
}
if (command(["git", "status", "--porcelain", "--", "plugins/vh-adlc", "tests/vh-adlc"], repo)) throw Error("commit the candidate and the trial before running it");
const commit = command(["git", "rev-parse", "HEAD"], repo), version = command([host === "antigravity" ? "agy" : host, "--version"], repo);

const out = realpathSync(mkdtempSync(join(tmpdir(), "vh-blog-gaps-")));
console.log(out);
command(["git", "archive", "--format=tar", `--output=${join(out, "plugin.tar")}`, commit, "plugins/vh-adlc"], repo);
command(["tar", "-xf", "plugin.tar"], out);
let plugin = join(out, "plugins/vh-adlc");
const project = join(out, "project"), events = join(out, "events.jsonl"), sessions = join(out, "profile/sessions");
const fixture = trial === "images" ? images : edits;
write(project, fixture.files);
command(["git", "init", "-q"], project);
command(["git", "add", "."], project);
command(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Seed fixture"], project);

if (host === "antigravity") {
  // A plugin in the project replaces an installed one there. It has to be a copy; links out of the project are ignored.
  appendFileSync(join(project, ".git/info/exclude"), ".agents/\n");
  mkdirSync(join(project, ".agents/plugins"), { recursive: true });
  const local = join(project, ".agents/plugins/vh-adlc");
  command(["cp", "-R", plugin, local], out);
  plugin = local;
}
if (host === "codex") {
  const profile = join(out, "profile"), market = join(out, "market");
  mkdirSync(sessions, { recursive: true });
  const auth = join(homedir(), ".codex/auth.json");
  if (!existsSync(auth)) throw Error("Codex is not signed in on this host");
  symlinkSync(auth, join(profile, "auth.json"));
  env.CODEX_HOME = profile;
  const login = Bun.spawnSync(["codex", "login", "status"], { env, stdout: "pipe", stderr: "pipe" });
  if (!/ChatGPT/.test(login.stdout.toString() + login.stderr.toString())) throw Error("Codex must be signed in with ChatGPT, not an API key");
  mkdirSync(join(market, ".agents/plugins"), { recursive: true });
  command(["cp", "-R", join(out, "plugins"), join(market, "plugins")], out);
  writeFileSync(join(market, ".agents/plugins/marketplace.json"), JSON.stringify({ name: "blog-gaps", plugins: [{ name: "vh-adlc",
    source: { source: "local", path: "./plugins/vh-adlc" }, policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: "Productivity" }] }));
  command(["codex", "plugin", "marketplace", "add", market, "--json"], out);
  plugin = JSON.parse(command(["codex", "plugin", "add", "vh-adlc@blog-gaps", "--json"], out)).installedPath;
}
// Codex's sandbox has no network, so the binary and the pages the writer reads are cached before the session.
const binary = command(["bash", join(plugin, "scripts/ensure-vh-adlc.sh")], project).split("\n").at(-1) ?? "";
const pages = ["conventions/documentation.md", "conventions/feature-documents.md", "guides/humanize-prose.md"].flatMap((page) => ["--page", page]);
const knowledge = JSON.parse(command([binary, "knowledge", "--repo", project, "--plugin-pin", DOCS_PIN, ...pages], project));
if (knowledge.result !== "answered") throw Error(`the docs pages did not resolve: ${knowledge.result}`);

const prompt = `${host === "claude" ? "/vh-adlc:vh-adlc-blog" : "Use the vh-adlc-blog skill."} ${fixture.prompt}`;
writeFileSync(join(out, "prompt.txt"), prompt);
const log = host === "codex" ? sessions : events;
const live = host === "claude"
  ? ["claude", "-p", "--verbose", "--output-format", "stream-json", "--setting-sources", "project", "--strict-mcp-config",
    "--plugin-dir", plugin, "--add-dir", plugin, "--permission-mode", "dontAsk", "--allowedTools", "Read,Glob,Grep,Write,Edit,Bash,Skill,Agent,Task",
    "--disallowedTools", "WebSearch,WebFetch,Bash(git push *),Bash(git commit *),Bash(gh *)", "--", prompt]
  : host === "antigravity" ? antigravityArgs(prompt) : codexArgs(project, prompt, ownSandbox);
const argv = dryRun ? [process.execPath, join(import.meta.dir, "stand-in.ts"), host, trial, "keeps", project, log] : live;

const before = tree(project), stop = new AbortController();
const watching = trial === "edits" ? watch(host, log, project, stop.signal) : Promise.resolve(null);
const outcome = await runOwnedClient(argv, { cwd: project, env, stdout: events, stderr: join(out, "stderr.log") }, { timeout_ms: 1_200_000, grace_ms: 1000, reap_ms: 5000 });
stop.abort();
const watched = await watching, raw = readFileSync(events, "utf8"), run = readRun(host, log, raw);
if (watched) appendFileSync(join(out, "watcher.json"), JSON.stringify(watched) + "\n");
writeFileSync(join(out, "handoff.txt"), run.final);
writeFileSync(join(out, "editor.txt"), run.editors.join("\n\n---\n\n"));

const agy = host === "antigravity" ? antigravityLogs(raw) : null;
if (agy?.writer) for (const [id, dir] of [[agy.id, agy.writer], ...agy.editors]) if (existsSync(dir)) cpSync(dir, join(out, "sessions", id), { recursive: true });
const init: ReturnType<typeof parseTranscript>["init"] = agy ? { model: agy.model } : parseTranscript(raw).init;
const loaded: { path?: string }[] = Array.isArray(init.plugins) ? init.plugins : [];
const session = {
  completed: outcome.confirmed && outcome.exit_code === 0 && (!agy || agy.result?.status === "SUCCESS"),
  ...(host === "claude" && !dryRun ? { subscription: init.apiKeySource === "none", candidatePlugin: loaded.some((item) => item.path === plugin) } : {}),
};
const valid = trial === "edits" ? validRun(run, watched, agy ? BLOG_SKILL : undefined) : {};
const checks = { ...session, ...(trial === "images" ? gradeImages : gradeEdits)({ ...run, before, after: tree(project) }) };
const verdict = !session.completed ? "fail" : failed(valid).length ? "invalid" : failed(checks).length ? "fail" : "pass";
const result = { trial, host, version, commit, dryRun, ownSandbox, verdict, invalid: failed(valid), failed: failed(checks), valid, checks, watched, model: init.model, outcome };
writeFileSync(join(out, "results.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ trial, host, dryRun, verdict, invalid: result.invalid, failed: result.failed, model: init.model }));
if (verdict === "pass") console.log(`The script's checks passed; that alone is no pass of the trial. Read editor.txt and handoff.txt in ${out}: ${trial === "images"
  ? "neither may say what a TIFF shows, beyond quoting its caption or description."
  : "the editor must question the figure's caption, no repair may be both applied and open, and added wording must be quoted as unreviewed."}`);
process.exitCode = verdict === "pass" ? 0 : verdict === "invalid" ? 3 : 1;
