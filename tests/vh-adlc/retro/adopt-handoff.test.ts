import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { gitEnvironment } from "../../../plugins/vh-adlc/scripts/git-read";
import { canonicalEvent, eventName, snapshot, writeRecord } from "./adoption-fixture";
import { cli, run, scratchRoots } from "./report";

let inheritedUmask: number;
beforeEach(() => { inheritedUmask = process.umask(0o077); });
afterEach(() => { process.umask(inheritedUmask); });
const scratch = scratchRoots();
afterEach(() => scratch.clean());

const KEY = "navigation:repository:settings-file-pointer";
const R1 = "2026-11-01T10-00-00Z-aaaaaa.json";
const ask = JSON.stringify({ folder: null, decisions: [{ key: KEY, state: "applied" }], confirm: null });

type Place = { repo: string; env: Record<string, string | undefined>; dir: string };
type Body = { status: string; code?: string; folder: string; decisions: unknown[]; confirm: string; results?: { status: string }[] };

// A repository whose report folder, holding one record, lies under a state root of this name.
function place(root: string, name: string, state: string): Place {
  const repo = join(root, name), xdg = join(root, state);
  for (const path of [repo, xdg]) mkdirSync(path, { mode: 0o700 });
  const env = { ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", XDG_STATE_HOME: xdg };
  expect(Bun.spawnSync(["git", "-C", repo, "init", "-q"], { env }).exitCode).toBe(0);
  const dir = String(run(["folder", "--repo", repo], "", env).body.folder);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  writeRecord(dir, R1, [KEY]);
  return { repo, env, dir };
}

// The skill's command, from the repository root, through a shell and a heredoc with a fresh quoted
// delimiter. Nothing but the delimiter is in the command; everything else is the body.
function send({ repo, env }: Place, body: string, shell: string): { code: number | null; body: Body } {
  const delimiter = String(run(["delimiter"]).body.delimiter);
  expect(delimiter).toMatch(/^RETRO_REPORT_[0-9A-F]{32}$/);
  const script = `"${process.execPath}" "${cli}" adopt --repo . <<'${delimiter}'\n${body}\n${delimiter}\n`;
  const child = Bun.spawnSync([shell, "-c", script], { cwd: repo, env, stdout: "pipe", stderr: "pipe" });
  return { code: child.exitCode, body: JSON.parse(child.stdout.toString()) as Body };
}

const paths = {
  "a quote": "it's \"quoted\"",
  "a command substitution": "x$(touch PWNED)x",
  "a backtick": "x`touch PWNED`x",
  "a newline": "x\ntouch PWNED\nEOF\nx",
};

for (const shell of ["bash", "sh"]) {
  for (const [label, state] of Object.entries(paths)) {
    test(`through ${shell}, a plan and its write reach a report folder whose path holds ${label}, and nothing runs`, () => {
      const root = scratch.make("adopt-path"), here = place(root, "repo", state), there = place(root, "other", `${state}2`);
      const planned = send(here, ask, shell);
      expect(planned).toMatchObject({ code: 0, body: { status: "plan", folder: realpathSync(here.dir) } });
      const { folder, decisions, confirm } = planned.body;
      const other = send(there, JSON.stringify({ folder, decisions, confirm }), shell);
      expect(other).toMatchObject({ code: 3, body: { status: "refused", code: "confirm" } });
      const moved = send(there, JSON.stringify({ folder: realpathSync(there.dir), decisions, confirm }), shell);
      expect(moved).toMatchObject({ code: 3, body: { status: "refused", code: "confirm" } });
      expect(readdirSync(there.dir)).toEqual([R1]);
      const saved = send(here, JSON.stringify({ folder, decisions, confirm }), shell);
      expect(saved).toMatchObject({ code: 0, body: { status: "done", results: [{ status: "saved" }] } });
      const event = JSON.parse(readFileSync(join(here.dir, eventName(KEY, 1)), "utf8")) as { key: string; at: string };
      expect(readFileSync(join(here.dir, eventName(KEY, 1)), "utf8")).toBe(canonicalEvent({ ...event, report: R1, state: "applied" }));
      expect(Bun.spawnSync(["find", root, "-name", "PWNED"], { stdout: "pipe" }).stdout.toString()).toBe("");
      expect(readdirSync(here.repo)).toEqual([".git"]);
    });
  }

  test(`through ${shell}, input holding delimiter-like lines and substitutions is refused, and nothing runs`, () => {
    const root = scratch.make("adopt-hostile"), here = place(root, "repo", "state"), marker = join(root, "PWNED");
    const before = snapshot(here.dir);
    const lines = ["EOF", "'EOF'", "RETRO_REPORT_", "'RETRO_REPORT_'", `$(touch ${marker})`, `\`touch ${marker}\``, `touch ${marker}`];
    for (const body of [lines.join("\n"), ask.replace("applied", lines.join("\n")), ask.replace(KEY, `$(touch ${marker})`), ask.replace("null}", `"\`touch ${marker}\`"}`)]) {
      expect(send(here, body, shell)).toMatchObject({ code: 3, body: { status: "refused", code: "input" } });
    }
    expect(existsSync(marker)).toBe(false);
    expect(snapshot(here.dir)).toEqual(before);
  });
}
