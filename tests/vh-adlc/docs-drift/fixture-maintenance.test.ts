import "../prepare-binary";
import { afterAll, afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readGit } from "../../../plugins/vh-adlc/scripts/docs-drift/git";
import { closureRuntimeFixture } from "./closure-runtime-fixture";
import { closureOrigin } from "./original-closure-fixture";

// Git's automatic maintenance runs in the background and creates and removes files under .git, such as
// objects/maintenance.lock, while a test walks or copies the fixture.
const roots: string[] = [], PATH = process.env.PATH;
let trace = "";
/** A git that writes a trace and reads none of the host's configuration, whatever environment its caller builds. */
beforeEach(() => {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), "vh-fixture-trace-"))), bin = join(directory, "bin");
  roots.push(directory); mkdirSync(bin); trace = join(directory, "trace");
  writeFileSync(join(bin, "git"), `#!/bin/sh\nunset GIT_CONFIG_COUNT GIT_CONFIG_PARAMETERS\nGIT_TRACE='${trace}' GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 exec '${Bun.which("git")}' "$@"\n`);
  chmodSync(join(bin, "git"), 0o700);
  process.env.PATH = `${bin}:${PATH}`;
});
afterEach(() => { process.env.PATH = PATH; });
afterAll(() => { for (const root of roots) rmSync(root, { recursive: true, force: true }); });

/** The trace must hold `seen`, so that an empty result is not an empty trace. */
function maintenance(...seen: RegExp[]): string[] {
  const lines = readFileSync(trace, "utf8").split("\n");
  for (const command of seen) expect(lines.some(line => command.test(line)), String(command)).toBe(true);
  return lines.filter(line => /\bmaintenance run\b|\bgc --auto\b/u.test(line));
}

test("building, revising and pushing the trial fixture starts no automatic Git maintenance", () => {
  // A process of its own, because the fixture's git helper starts children with the environment this one began with.
  const script = `const { reviseTrialManifest, syntheticTrialFixture } = await import(${JSON.stringify(join(import.meta.dir, "trial-fixture.ts"))});
const { git } = await import(${JSON.stringify(join(import.meta.dir, "repository-fixture.ts"))});
const f = syntheticTrialFixture([], { legacy: true, temporary_parent: ${JSON.stringify(roots.at(-1))} });
reviseTrialManifest(f, () => {});
git(f.source, "push", "origin", "main:refs/heads/later");`;
  const run = Bun.spawnSync([process.execPath, "-e", script], { env: { ...process.env }, stdout: "pipe", stderr: "pipe" });
  expect([run.exitCode, run.stderr.toString()]).toEqual([0, ""]);
  expect(maintenance(/\bcommit --amend\b/u, /\bpush origin\b/u, /receive-pack/u, /\bfetch\b.*--no-auto-maintenance/u)).toEqual([]);
});

test("creating the closure fixture's repositories and pushing to its origin starts none either", async () => {
  const f = await closureRuntimeFixture(roots), origin = closureOrigin(f);
  readGit(f.repo, "push", origin, "HEAD:refs/heads/later");
  expect(maintenance(/\bcommit -m\b/u, /receive-pack/u)).toEqual([]);
});
