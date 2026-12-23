// scripts/release/pull-request-run.sh picks the CI run on which lock.yml merges its own pull request.
import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const script = resolve(import.meta.dir, "../../scripts/release/pull-request-run.sh");
const dir = mkdtempSync(join(tmpdir(), "pull-request-run-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const HEAD = "a".repeat(40), REPOSITORY = "owner/repo";
// The stub knows only the two paths the script needs.
writeFileSync(join(dir, "gh"), `#!/usr/bin/env bash
case "$2" in
  repos/${REPOSITORY}/pulls/7) echo '{"number":7,"created_at":"2026-01-02T00:00:00Z"}' ;;
  "repos/${REPOSITORY}/actions/workflows/ci.yml/runs?event=pull_request&head_sha=${HEAD}&per_page=100") cat "$RUNS" ;;
  *) exit 1 ;;
esac
`, { mode: 0o755 });

const own = { id: 1, event: "pull_request", head_sha: HEAD, head_repository: { full_name: REPOSITORY }, created_at: "2026-01-02T00:00:04Z", pull_requests: [{ number: 7 }] };
function chosen(runs: unknown[]) {
  const file = join(dir, "runs.json");
  writeFileSync(file, JSON.stringify({ workflow_runs: runs }));
  const run = Bun.spawnSync(["bash", script, `https://github.com/${REPOSITORY}/pull/7`, HEAD],
    { env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, GITHUB_REPOSITORY: REPOSITORY, RUNS: file }, stdout: "pipe", stderr: "pipe" });
  expect(run.stderr.toString()).toBe("");
  expect(run.exitCode).toBe(0);
  return run.stdout.toString().trim();
}

test.each([
  ["older than the pull request", { created_at: "2026-01-01T23:59:59Z" }],
  ["of another pull request", { pull_requests: [{ number: 6 }] }],
  ["of no pull request", { pull_requests: [] }],
  ["of another repository", { head_repository: { full_name: "fork/repo" } }],
  ["of a deleted repository", { head_repository: null }],
  ["at another commit", { head_sha: "b".repeat(40) }],
  ["of another event", { event: "push" }],
])("ignores a run %s, alone and beside its own", (_, change) => {
  const other = { ...own, id: 2, ...change };
  expect(chosen([other])).toBe("");
  expect(chosen([other, own])).toBe("1");
});

test("takes the newest of its own runs, and prints nothing before there is one", () => {
  expect(chosen([])).toBe("");
  expect(chosen([own, { ...own, id: 3, created_at: "2026-01-02T00:05:00Z" }])).toBe("3");
});
