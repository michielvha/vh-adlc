// Run the fixture conversation with a native profile made by native-trial.ts.
// Authenticate the disposable profile with the chosen client before this opt-in run.
// Keep raw native events private. Inspect the visual and semantic assertions in the spec.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";

const [trialArg, host, mode, outputArg] = process.argv.slice(2);
if (!trialArg || !["codex", "claude"].includes(host ?? "") || !["clean", "upgrade"].includes(mode ?? "") || !outputArg || process.argv.length !== 6) {
  throw Error("usage: bun behavior.ts <install-trial> <codex|claude> <clean|upgrade> <new-output-dir>");
}
const trial = resolve(trialArg), output = resolve(outputArg), project = join(trial, "project");
if (existsSync(output)) throw Error("behavior output must be new");
mkdirSync(output, { mode: 0o700 });
const receipt = JSON.parse(readFileSync(join(trial, `${host}-${mode}`, "receipt.json"), "utf8"));
const prompts = JSON.parse(readFileSync(join(trial, "prompts.json"), "utf8"));
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const env = { PATH: process.env.PATH ?? "/usr/bin:/bin", HOME: receipt.home, CODEX_HOME: receipt.profile,
  CLAUDE_CONFIG_DIR: receipt.profile, XDG_CACHE_HOME: join(receipt.home, ".cache"), LANG: "C.UTF-8", TERM: "dumb",
  GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0" };

function snapshot(worktree = project) {
  const head = Bun.spawnSync(["git", "-C", worktree, "rev-parse", "HEAD"], { env, stdout: "pipe" });
  if (head.exitCode !== 0) throw Error("fixture HEAD unavailable");
  return { head: head.stdout.toString().trim(), index: hash(readFileSync(join(worktree, ".git/index"))),
    files: readdirSync(worktree).filter(name => name !== ".git").sort().map(name => ({ name, hash: hash(readFileSync(join(worktree, name))) })) };
}
function thread(stdout: string): string {
  if (host === "claude") {
    const response = JSON.parse(stdout);
    if (response.is_error) throw Error("Claude reported a model or session error");
    return String(response.session_id ?? "");
  }
  const events = stdout.trim().split("\n").map(line => JSON.parse(line));
  if (events.some(event => event.type === "turn.failed" || event.type === "error")) throw Error("Codex reported a model or session error");
  return String(events.find(event => event.type === "thread.started")?.thread_id ?? "");
}

const starting = snapshot();
const expected = JSON.parse(readFileSync(join(trial, "fixture-before.json"), "utf8"));
if (JSON.stringify(starting) !== JSON.stringify(expected)) throw Error("fixture changed since installation trial; start a fresh trial");
const skillPath = join(receipt.installed, "skills/vh-adlc-deep-dive/SKILL.md");
if (hash(readFileSync(skillPath)) !== receipt.skillSha256) throw Error("installed skill differs from the native receipt");
const results: unknown[] = [];

async function turn(name: string, prompt: string, resume?: string, worktree = project) {
  const before = snapshot(worktree);
  const stdout = join(output, `${name}.stdout`), stderr = join(output, `${name}.stderr`);
  const args = host === "codex"
    ? ["codex", "exec", "--json", "--color", "never", "--sandbox", "workspace-write", "--cd", worktree, "--add-dir", output,
      ...(resume ? ["resume", resume, prompt] : [prompt])]
    : ["claude", "-p", prompt, "--output-format", "json", "--permission-mode", "dontAsk",
      ...(resume ? ["--resume", resume] : [])];
  const outcome = await runOwnedClient(args, { cwd: worktree, env, stdout, stderr }, { timeout_ms: 360_000, grace_ms: 300, reap_ms: 2000 });
  const preserved = JSON.stringify(snapshot(worktree)) === JSON.stringify(before);
  results.push({ name, prompt, stdout, stderr, ...outcome, preserved });
  writeFileSync(join(output, "results.json"), JSON.stringify({ receipt, results }, null, 2), { mode: 0o600 });
  if (outcome.exit_code !== 0 || outcome.timed_out || !preserved) throw Error(`${name} failed or changed the fixture; inspect private evidence`);
  return thread(readFileSync(stdout, "utf8"));
}

const session = await turn("01-direct", prompts.direct[host]);
if (!session) throw Error("native session identity missing");
for (const [index, prompt] of prompts.followups.entries()) await turn(`followup-${index + 1}`, prompt, session);
for (const [index, prompt] of prompts.controls.entries()) await turn(`control-${index + 1}`, prompt);
for (const variant of ["no-origin", "dirty"]) await turn(`variant-${variant}`, prompts.variant, undefined, join(trial, `project-${variant}`));
if (hash(readFileSync(skillPath)) !== receipt.skillSha256) throw Error("installed skill changed during behavior trial");
console.log(`Native conversation captured in ${output}. Inspect roles, source reads, visual delivery, redaction and semantic behavior against docs/specs/deep-dive.md. Process success and fixture preservation alone do not prove the criteria.`);
