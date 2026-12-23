import "../prepare-binary";
import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const directory = realpathSync(mkdtempSync(join(tmpdir(), "vh-trial-trace-")));
afterAll(() => rmSync(directory, { recursive: true, force: true }));

// Git's automatic maintenance runs in the background and creates and removes files under .git, such as
// objects/maintenance.lock, while a test walks or copies the fixture.
test("building and revising the fixture starts no automatic Git maintenance", () => {
  const trace = join(directory, "trace");
  // A process of its own, so that every Git command inherits the trace.
  const script = `const { reviseTrialManifest, syntheticTrialFixture } = await import(${JSON.stringify(join(import.meta.dir, "trial-fixture.ts"))});
const { git } = await import(${JSON.stringify(join(import.meta.dir, "repository-fixture.ts"))});
const f = syntheticTrialFixture([], { legacy: true, temporary_parent: ${JSON.stringify(directory)} });
reviseTrialManifest(f, () => {});
git(f.source, "push", "origin", "main:refs/heads/later");`;
  const run = Bun.spawnSync([process.execPath, "-e", script], { env: { ...process.env, GIT_TRACE: trace }, stdout: "pipe", stderr: "pipe" });
  expect([run.exitCode, run.stderr.toString()]).toEqual([0, ""]);
  const started = readFileSync(trace, "utf8").split("\n");
  // The trace holds the commits and both ends of each push, so an empty result below is not an empty trace.
  for (const command of [/built-in: git commit\b|built-in: git .*\bcommit\b/u, /\bpush origin\b/u, /receive-pack/u]) expect(started.some(line => command.test(line))).toBe(true);
  expect(started.filter(line => /\bmaintenance run\b|\bgc --auto\b/u.test(line))).toEqual([]);
});
