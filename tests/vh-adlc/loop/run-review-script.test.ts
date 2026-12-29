// The evidence script keeps the session log of the review it ran, even when another Codex run on the same
// commit wrote one at the same time (#194). `bun`, `bash` and `codex` are fakes on PATH; the rest is real.
import { afterAll, expect, test } from "bun:test";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const SCRIPT = "tests/vh-adlc/evidence/macos-review-boundary/run-review.sh";
const made: string[] = [];
afterAll(() => { for (const dir of made) { Bun.spawnSync(["chmod", "-R", "u+rwx", dir]); rmSync(dir, { recursive: true, force: true }); } });

const OURS = "11111111-1111-4111-8111-111111111111", OTHER = "22222222-2222-4222-8222-222222222222";

/** Runs the script with a review whose outcome names `thread`, while `logs` appear in the Codex session directory. */
function runReview(thread: string | undefined, logs: string[], locked = false) {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "vh-run-review-")));
  made.push(top);
  const repo = join(top, "repo"), home = join(top, "home"), bin = join(top, "bin"), out = join(top, "out"), sessions = join(home, ".codex/sessions/2026");
  for (const dir of [dirname(join(repo, SCRIPT)), home, bin]) mkdirSync(dir, { recursive: true });
  copyFileSync(join(import.meta.dir, "../../..", SCRIPT), join(repo, SCRIPT));
  const env = { PATH: `${bin}:/usr/bin:/bin`, HOME: home, TMPDIR: top, GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid",
    GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  const git = (...args: string[]) => {
    const run = Bun.spawnSync(["git", ...args], { cwd: repo, env });
    if (run.exitCode !== 0) throw Error(run.stderr.toString());
    return run.stdout.toString().trim();
  };
  git("init", "-q", "-b", "main"); git("config", "maintenance.auto", "false"); git("add", "-A"); git("commit", "-q", "-m", "fixture");
  const commit = git("rev-parse", "HEAD");
  const outcome = JSON.stringify({ status: "ready", model: "m", ...(thread ? { thread_id: thread } : {}), target: commit, records: "NO FINDINGS\n" });
  const fakes = { codex: "echo codex-fake", bash: "echo /fake/vh-adlc",
    bun: `if [ "$2" = route ]; then echo '{"route":"command"}'; exit 0; fi
mkdir -p "${sessions}"
${locked ? `mkdir -m 000 "${sessions}/locked"` : ""}
${logs.map(id => `echo '{"thread":"${id}","commit":"${commit}"}' > "${sessions}/rollout-2026-12-22T00-00-00-${id}.jsonl"`).join("\n")}
printf '%s\\n' '${outcome}'` };
  for (const [name, body] of Object.entries(fakes)) { writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`); chmodSync(join(bin, name), 0o700); }
  const run = Bun.spawnSync(["/bin/sh", join(repo, SCRIPT), "spec", commit, out], { env, stdout: "pipe", stderr: "pipe" });
  const transcript = join(out, "transcript.jsonl");
  return { exit: run.exitCode, error: run.stderr.toString(), transcript: existsSync(transcript) ? readFileSync(transcript, "utf8") : undefined };
}

test("the script keeps the session log of the attested thread when two runs overlap", () => {
  const run = runReview(OURS, [OTHER, OURS]);
  expect(run).toMatchObject({ exit: 0, error: "" });
  expect(run.transcript).toContain(OURS);
});

test("the script keeps no session log when only another run's log exists", () => {
  const run = runReview(OURS, [OTHER]);
  expect(run.exit).toBe(1);
  expect(run.error).toContain(OURS);
  expect(run.transcript).toBeUndefined();
});

test("the script keeps no session log when part of the session directory can't be searched", () => {
  const run = runReview(OURS, [OURS], true);
  expect(run.exit).toBe(1);
  expect(run.error).toContain("could not be searched");
  expect(run.transcript).toBeUndefined();
});

test("the script fails when the outcome names no thread", () => {
  const run = runReview(undefined, [OTHER]);
  expect(run.exit).toBe(1);
  expect(run.error).toContain("no attested Codex thread");
  expect(run.transcript).toBeUndefined();
});
