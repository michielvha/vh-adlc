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
  /^bun scripts\/retro\/cli\.ts usefulness --repo \.( --exclude <report name>)?$/,
  /^bun scripts\/retro\/cli\.ts adopt --repo \. <<'<delimiter>'$/,
  /^vh-adlc knowledge --repo \. --plugin-pin <pin> --page conventions\/feature-documents\.md --page guides\/humanize-prose\.md$/,
];

// Every inline code span and every line of a fenced or indented code block. A heredoc's body is data, so it
// is not read once its command is an allowed one; the report folder may be named there and nowhere else (#220).
type Span = { text: string; block: boolean };
function codeSpans(markdown: string): Span[] {
  const spans: Span[] = [], prose: string[] = [];
  let fence = "", indented = false, blank = true, body = false;
  for (const line of markdown.split("\n")) {
    const mark = /^\s*(?:>\s*)*(```+|~~~+)/.exec(line)?.[1] ?? "";
    if (fence) {
      if (mark.startsWith(fence) && line.trim() === mark) { fence = ""; body = false; continue; }
      if (body) { if (line.trim() === "<delimiter>") body = false; continue; }
      body = allowed(line.trim()) && line.includes("<<'<delimiter>'");
      spans.push({ text: line.trim(), block: true });
      continue;
    }
    if (mark) { fence = mark; prose.push(""); continue; }
    indented = /^(?: {4}|\t)/.test(line) && (blank || indented);
    blank = line.trim() === "";
    if (indented) spans.push({ text: line.trim(), block: true });
    prose.push(line);
  }
  for (const paragraph of prose.join("\n").split(/\n\s*\n/)) {
    for (const [, , text] of paragraph.matchAll(/(`+)((?:(?!\1)[\s\S]|(?<=`)`)+?)\1(?!`)/g)) spans.push({ text: text.replace(/\s*\n\s*/g, " ").trim(), block: false });
  }
  return spans;
}

const allowed = (text: string) => ALLOWED.some((rule) => rule.test(text));
const RUNNERS = /^(?:.*\/)?(?:bun|node|cd|vh-adlc|sh|bash|sudo|command|env|exec)$/;
const CLI_COMMANDS = ["context", "folder", "history", "usefulness", "delimiter", "save", "adopt"];

function isCommand({ text, block }: Span): boolean {
  return text.split(/[;&|()`\n]|\$\(/).some((part) => {
    const words = part.trim().split(/\s+/).map((word) => word.replace(/["']/g, ""));
    while (/^\w+=/.test(words[0] ?? "")) words.shift();
    if (!block && words.length < 2) return false;
    const [first = "", ...rest] = words;
    return RUNNERS.test(first) || /^\$(?!$)/.test(first) || rest.some((word) => /^(?:.*\/)?vh-adlc$/.test(word)) || CLI_COMMANDS.includes(first)
      || words.some((word) => word.includes("cli.ts") || word.includes("ensure-vh-adlc.sh"));
  });
}

function commandSpans(markdown: string): string[] {
  return codeSpans(markdown).filter(isCommand).map(({ text }) => text);
}
const refusedCommands = (markdown: string) => commandSpans(markdown).filter((text) => !allowed(text));

for (const [name, path] of Object.entries({ skill, reference })) {
  test(`every command the retro ${name} shows is fixed text from the allowed set, with no --dir (R-18 F-02)`, () => {
    const text = readFileSync(path, "utf8");
    expect(text).not.toMatch(/--dir\b/);
    expect(refusedCommands(text)).toEqual([]);
  });
}

test("the skill and the reference show the commands they need", () => {
  expect(commandSpans(readFileSync(reference, "utf8"))).toContain("bun scripts/retro/cli.ts history --repo .");
  const spans = commandSpans(readFileSync(skill, "utf8"));
  for (const required of ["cd \"$(git rev-parse --show-toplevel)\"", "bun scripts/retro/cli.ts delimiter", "bun scripts/retro/cli.ts save --repo . <<'<delimiter>'", "bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'", "bun scripts/retro/cli.ts usefulness --repo ."]) {
    expect(spans).toContain(required);
  }
});

const inline = (text: string) => `Run ${text.includes("`") ? "``" : "`"}${text}${text.includes("`") ? "``" : "`"} first.\n`;
const fenced = (text: string) => `Run this:\n\n\`\`\`bash\n${text}\n\`\`\`\n`;
const indentedBlock = (text: string) => `Run this:\n\n    ${text}\n\nThen go on.\n`;

test("the checker takes no bare name for a command, and passes what is allowed", () => {
  for (const text of ["context", "save", "saved", "history", "adopt", "usefulness", "scripts/ensure-vh-adlc.sh", "vh-adlc", "$(...)"]) expect({ text, found: commandSpans(inline(text)) }).toEqual({ text, found: [] });
  for (const text of ["cd \"$(git rev-parse --show-toplevel)\"", "bun scripts/retro/cli.ts usefulness --repo . --exclude <report name>", "bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'"]) {
    for (const shape of [inline, fenced, indentedBlock]) expect({ text, found: commandSpans(shape(text)), refused: refusedCommands(shape(text)) }).toEqual({ text, found: [text], refused: [] });
  }
});

const planted = [
  "bun scripts/retro/cli.ts adopt --repo /tmp/x", "adopt --repo /tmp/x", "/opt/x/vh-adlc knowledge --repo /tmp/x", "\"$VH_ADLC\" knowledge --repo /tmp/x",
  "command vh-adlc knowledge", "ls docs; \"$VH_ADLC\" knowledge", "echo \"$(vh-adlc knowledge)\"", "sh -c 'vh-adlc knowledge'",
  "echo \"`vh-adlc knowledge`\"", "true && bun x.ts", "true | sudo tee x", "A=1 bun x.ts", "/usr/bin/env bun x.ts", "'bun' x.ts", "scripts/ensure-vh-adlc.sh --force", "node scripts/retro/cli.ts folder",
  "bun scripts/retro/cli.ts usefulness --repo . --exclude 2026-11-20T09-40-00Z-c0ffee.json --exclude $(x)",
  // The report folder's place is the heredoc's body, never a command (#220, agreed with #101).
  "bun scripts/retro/cli.ts adopt --repo . --folder <folder> <<'<delimiter>'", "bun scripts/retro/cli.ts adopt --dir <folder> <<'<delimiter>'", "bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>' # <folder>",
  "bun scripts/retro/cli.ts adopt --repo . <<<'{\"folder\": \"<folder>\"}'", "FOLDER=<folder> bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'", "bun scripts/retro/cli.ts adopt --repo . < <folder>/request.json",
  "bun scripts/retro/cli.ts adopt --repo . <<<delimiter>", "bun scripts/retro/cli.ts adopt --repo . <<'EOF'", "echo '{\"folder\": \"<folder>\"}' | bun scripts/retro/cli.ts adopt --repo .",
];
for (const text of planted) {
  test(`the checker refuses ${text}`, () => {
    for (const shape of [inline, fenced, indentedBlock]) expect(refusedCommands(shape(text))).toContain(text);
  });
}

test("in a block a bare command is one, and a span that wraps is read whole", () => {
  for (const text of ["vh-adlc", "bun", "adopt", "scripts/ensure-vh-adlc.sh", "\"$VH_ADLC\""]) for (const shape of [fenced, indentedBlock]) expect(refusedCommands(shape(text))).toEqual([text]);
  expect(refusedCommands("Run `bun scripts/retro/cli.ts\n   adopt --repo /tmp/x` first.\n")).toEqual(["bun scripts/retro/cli.ts adopt --repo /tmp/x"]);
  expect(refusedCommands("- item\n\n  ~~~\n  vh-adlc knowledge\n  ~~~\n")).toEqual(["vh-adlc knowledge"]);
});

test("a heredoc's body is data only after an allowed command and up to its delimiter", () => {
  const request = "{\"folder\": \"<folder>\", \"decisions\": [], \"confirm\": null}";
  const adoptCommand = "bun scripts/retro/cli.ts adopt --repo . <<'<delimiter>'";
  expect(refusedCommands(fenced(`${adoptCommand}\nadopt ${request}\n<delimiter>`))).toEqual([]);
  expect(refusedCommands(fenced(`${adoptCommand}\n${request}\n<delimiter>\nadopt ${request}`))).toEqual([`adopt ${request}`]);
  expect(refusedCommands(fenced(`bun scripts/retro/cli.ts adopt --repo /x <<'<delimiter>'\nadopt ${request}\n<delimiter>`))).toHaveLength(2);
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
