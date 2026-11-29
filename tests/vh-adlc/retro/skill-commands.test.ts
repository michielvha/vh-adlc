import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gitEnvironment } from "../../../plugins/vh-adlc/scripts/git-read";

const skill = resolve(import.meta.dir, "../../../plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md");
// The skill loads this reference, so its commands are held to the same fixed text (R-18 F-02).
const reference = resolve(import.meta.dir, "../../../plugins/vh-adlc/references/retro.md");
const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

// The skill's shell commands carry only fixed text, so nothing from the repository, a report or the
// session can reach a shell (orchestrator decision 2026-11-28 after R-11 to R-13). The only values are the
// random delimiter `delimiter` prints, the report names `save` printed (fixed alphabet, checked by
// `history`), and the plugin pin from the plugin's own knowledge.md.
const ALLOWED = [
  /^cd "\$\(git rev-parse --show-toplevel\)"$/,
  /^cd "\$\(git rev-parse --show-toplevel\)" && bun scripts\/retro\/cli\.ts context --repo \.$/,
  /^bun scripts\/retro\/cli\.ts folder --repo \.$/,
  /^bun scripts\/retro\/cli\.ts history --repo \.( --exclude <report name>)?$/,
  /^bun scripts\/retro\/cli\.ts delimiter$/,
  /^bun scripts\/retro\/cli\.ts save --repo \. <<'<delimiter>'$/,
  /^vh-adlc knowledge --repo \. --plugin-pin <pin> --page conventions\/feature-documents\.md --page guides\/humanize-prose\.md$/,
];

function commandSpans(text: string): string[] {
  return [...text.matchAll(/`([^`\n]+)`/g)].map(([, span]) => span)
    .filter((span) => /^(bun |cd |vh-adlc |history |save |folder )/.test(span) || /cli\.ts\s/.test(span));
}

test("every command the retro reference shows is fixed text from the allowed set, with no --dir (R-18 F-02)", () => {
  const text = readFileSync(reference, "utf8");
  expect(text).not.toMatch(/--dir\b/);
  const spans = commandSpans(text);
  expect(spans).toContain("bun scripts/retro/cli.ts history --repo .");
  for (const span of spans) expect({ span, allowed: ALLOWED.some((rule) => rule.test(span)) }).toEqual({ span, allowed: true });
});

test("every command the retro skill shows is fixed text from the allowed set", () => {
  const spans = commandSpans(readFileSync(skill, "utf8"));
  expect(spans.length).toBeGreaterThan(5);
  for (const span of spans) expect({ span, allowed: ALLOWED.some((rule) => rule.test(span)) }).toEqual({ span, allowed: true });
  for (const required of ["cd \"$(git rev-parse --show-toplevel)\"", "bun scripts/retro/cli.ts delimiter", "bun scripts/retro/cli.ts save --repo . <<'<delimiter>'"]) {
    expect(spans).toContain(required);
  }
});

test("the skill's context command, run on its own from a subdirectory, still reads the loop settings at the root (R-15 F-02, R-18 F-01)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-context-"));
  roots.push(root);
  const repo = join(root, "repo"), sub = join(repo, "deep", "sub");
  mkdirSync(join(repo, ".vh-adlc"), { recursive: true });
  mkdirSync(sub, { recursive: true });
  writeFileSync(join(repo, ".vh-adlc", "loop.yaml"), "schema_version: 1\nproject_procedure: PROC.md\ninstruction_files:\n  - AGENTS.md\n");
  writeFileSync(join(repo, "PROC.md"), "# Procedure\n");
  writeFileSync(join(repo, "AGENTS.md"), "# Agents\n");
  const env = { ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  expect(Bun.spawnSync(["git", "-C", repo, "init", "-q"], { env }).exitCode).toBe(0);
  const command = commandSpans(readFileSync(skill, "utf8")).find((span) => /context --repo \.$/.test(span));
  expect(command).toBeDefined();
  const retroCli = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/retro/cli.ts");
  const runnable = command!.replace("bun scripts/retro/cli.ts", `"${process.execPath}" "${retroCli}"`);
  const child = Bun.spawnSync(["bash", "-c", runnable], { cwd: sub, env, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect((JSON.parse(child.stdout.toString()) as { read: string[] }).read).toEqual(["AGENTS.md", "PROC.md"]);
});

test("a shell read in the skill's form, run on its own from a subdirectory, reads the root's file, not a nested one (R-16 F-02)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-read-"));
  roots.push(root);
  const repo = join(root, "repo"), sub = join(repo, "pkg");
  mkdirSync(sub, { recursive: true });
  writeFileSync(join(repo, "AGENTS.md"), "root rules\n");
  writeFileSync(join(sub, "AGENTS.md"), "nested rules\n");
  const env = { ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  expect(Bun.spawnSync(["git", "-C", repo, "init", "-q"], { env }).exitCode).toBe(0);
  // The prefix comes from the skill's read step itself, so removing that instruction fails this test (R-17 F-02).
  const text = readFileSync(skill, "utf8");
  const step = text.slice(text.indexOf("4. Read the files"), text.indexOf("5. Find the candidates"));
  const prefix = /`(cd "\$\(git rev-parse --show-toplevel\)")` followed by `&&`/.exec(step)?.[1];
  expect(prefix).toBeDefined();
  const plain = Bun.spawnSync(["bash", "-c", "cat 'AGENTS.md'"], { cwd: sub, env, stdout: "pipe" }).stdout.toString();
  const anchored = Bun.spawnSync(["bash", "-c", `${prefix} && cat 'AGENTS.md'`], { cwd: sub, env, stdout: "pipe" }).stdout.toString();
  expect(plain).toBe("nested rules\n");
  expect(anchored).toBe("root rules\n");
});

test("the skill's first command reaches the repository root from a subdirectory of a hostile-named checkout and runs nothing (R-14 F-01)", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-feature-retro-root-"));
  roots.push(root);
  const repo = join(root, "repo'$(touch PWNED)'`touch PWNED`x"), sub = join(repo, "deep", "sub");
  mkdirSync(sub, { recursive: true });
  const env = { ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  expect(Bun.spawnSync(["git", "-C", repo, "init", "-q"], { env }).exitCode).toBe(0);
  const child = Bun.spawnSync(["bash", "-c", 'cd "$(git rev-parse --show-toplevel)" && pwd -P'], { cwd: sub, env, stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  expect(child.stdout.toString().trim()).toBe(Bun.spawnSync(["bash", "-c", "pwd -P"], { cwd: repo, stdout: "pipe" }).stdout.toString().trim());
  expect(existsSync(join(root, "PWNED"))).toBe(false);
  expect(existsSync(join(sub, "PWNED"))).toBe(false);
});
