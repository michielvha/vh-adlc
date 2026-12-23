// This repository's own Codex routes choose the sandbox per host (.vh-adlc/loop.yaml).
import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { loadLoopSettings } from "../../../plugins/vh-adlc/scripts/loop/settings";

const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-repository-settings-")));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
function executable(name: string, body: string) { writeFileSync(join(dir, name), `#!/bin/sh\n${body}\n`); chmodSync(join(dir, name), 0o700); }
executable("codex", `printf '%s\\n' "$@"; printf 'stdin: '; cat`);
executable("uname", `echo "$TEST_SYSTEM"; [ -n "$TEST_SYSTEM" ]`);
writeFileSync(join(dir, "prompt.md"), "the prompt");
const { roles } = loadLoopSettings(resolve(import.meta.dir, "../../.."), { overridePath: null });

/** What Codex receives on `system`: each argument, then its standard input. An empty system makes uname fail. */
function received(role: "spec_reviewer" | "implementation_reviewer", system: string): string[] {
  const argv = roles[role]!.argv!.map(part => part.replace("{prompt_file}", join(dir, "prompt.md")).replace("{model}", "the-model"));
  const run = Bun.spawnSync(argv, { cwd: dir, env: { PATH: `${dir}:${process.env.PATH}`, TEST_SYSTEM: system }, stdout: "pipe", stderr: "pipe" });
  expect([run.exitCode, run.stderr.toString()]).toEqual([0, ""]);
  return run.stdout.toString().split("\n");
}
// Codex reads neither the user's configuration and rules nor the project's .codex directory.
const CLOSED = ["--ignore-user-config", "--ignore-rules", "-c", `projects={"${dir}"={trust_level="untrusted"}}`, "-c", "approval_policy=never"];
const SANDBOXED = {
  spec_reviewer: ["-s", "read-only", ...CLOSED, "-", "stdin: the prompt"],
  implementation_reviewer: ["-s", "workspace-write", ...CLOSED, "-c", "sandbox_workspace_write.network_access=false",
    "-c", "sandbox_workspace_write.writable_roots=[]", "-", "stdin: the prompt"],
};

describe.each(["spec_reviewer", "implementation_reviewer"] as const)("the %s route", role => {
  test("runs Codex without its own sandbox on macOS, inside the route's profile", () => {
    const args = received(role, "Darwin");
    expect(args.slice(-4)).toEqual(["-s", "danger-full-access", "-", "stdin: the prompt"]);
    expect(args.filter(arg => arg === "-s")).toHaveLength(1);
  });
  test.each(["Linux", ""])("runs Codex in its own sandbox, which no configuration can widen, when uname says %j", system => {
    const args = received(role, system);
    expect(args.slice(-SANDBOXED[role].length)).toEqual(SANDBOXED[role]);
    expect(args.filter(arg => arg === "-s")).toHaveLength(1);
  });
});
