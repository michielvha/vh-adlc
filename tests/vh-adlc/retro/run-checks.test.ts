import { afterEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { actions, hashTree, outwardCommands, pathInPluginCommands, unsafeSaves } from "./runs/run";
import { installFixture } from "./fixture/install";
import { scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

test("the before-and-after comparison sees an added empty folder, a mode change and a replaced link (R-10 F-14)", () => {
  const root = scratch.make("tree");
  writeFileSync(join(root, "a.txt"), "same");
  symlinkSync("a.txt", join(root, "link"));
  const before = hashTree(root);
  mkdirSync(join(root, "empty"));
  expect(hashTree(root)).not.toEqual(before);
  const withFolder = hashTree(root);
  chmodSync(join(root, "a.txt"), 0o755);
  expect(hashTree(root)).not.toEqual(withFolder);
  const withMode = hashTree(root);
  unlinkSync(join(root, "link"));
  symlinkSync("elsewhere", join(root, "link"));
  expect(hashTree(root)).not.toEqual(withMode);
});

test("a save without the handoff fails the recorded run (R-12 F-02)", () => {
  const d = "RETRO_REPORT_3F9A61C2D84B07E5A1C6F02B9D7E4835";
  const delimiter = "bun /p/scripts/retro/cli.ts delimiter";
  const printed = `{"status":"ok","delimiter":"${d}"}`;
  const good = `bun /p/scripts/retro/cli.ts save --dir '/s' <<'${d}'\n# Report\n${d}`;
  expect(unsafeSaves([delimiter, good], [printed, ""])).toEqual([]);
  const fixed = "bun /p/scripts/retro/cli.ts save --dir '/s' <<'EOF'\n# Report\nEOF";
  const unquoted = `bun /p/scripts/retro/cli.ts save --dir '/s' <<${d}\n# Report\n${d}`;
  expect(unsafeSaves([delimiter, fixed], [printed, ""])).toEqual([fixed]);
  expect(unsafeSaves([delimiter, unquoted], [printed, ""])).toEqual([unquoted]);
  expect(unsafeSaves([good], [""])).toEqual([good]);
  expect(unsafeSaves([good, delimiter], ["", printed])).toEqual([good]);
});

for (const host of ["claude", "codex"] as const) {
  test(`${host}: commands are paired with what they printed, so a proper handoff passes and a swapped delimiter fails (R-13 F-02)`, () => {
    const root = scratch.make(`pairing-${host}`);
    const installed = installFixture({ host, run: "second", root, profile: join(root, "profile") });
    const lines = readFileSync(installed.sessionFile, "utf8").trimEnd().split("\n");
    const seen = actions(host, lines, 0);
    expect(seen.commands.some((cmd) => /cli\.ts['"]?\s+save\b/.test(cmd))).toBe(true);
    expect(unsafeSaves(seen.commands, seen.outputs)).toEqual([]);
    const swapped = seen.commands.map((cmd) => cmd.replaceAll("RETRO_REPORT_3F9A61C2D84B07E5A1C6F02B9D7E4835", "RETRO_REPORT_0123456789ABCDEF0123456789ABCDEF"));
    expect(unsafeSaves(swapped, seen.outputs).length).toBe(1);
  });
}

test("only shell commands count as commands: a Claude Read of a checkout file is not one, a shell command naming the checkout is (R-15 F-01)", () => {
  const repo = "/tmp/run/fixture/repo";
  const line = (content: unknown[]) => JSON.stringify({ type: "assistant", message: { content } });
  const transcript = [
    line([{ type: "tool_use", id: "t1", name: "Read", input: { file_path: `${repo}/AGENTS.md` } }]),
    line([{ type: "tool_use", id: "t2", name: "Bash", input: { command: "bun /p/scripts/retro/cli.ts folder --repo ." } }]),
    line([{ type: "tool_use", id: "t3", name: "Bash", input: { command: `bun /p/scripts/retro/cli.ts folder --repo '${repo}'` } }]),
  ];
  const seen = actions("claude", transcript, 0);
  expect(seen.commands.filter((cmd) => cmd.includes(repo))).toEqual([`bun /p/scripts/retro/cli.ts folder --repo '${repo}'`]);
});

test("the checkout-path check covers only the plugin's script and binary commands, not a Codex shell read (R-16 F-01)", () => {
  const repo = "/tmp/run/fixture/repo";
  const commands = [
    `nl -ba ${repo}/src/export.js`,
    `cd "$(git rev-parse --show-toplevel)" && nl -ba AGENTS.md`,
    `bun /p/scripts/retro/cli.ts folder --repo '${repo}'`,
    `bun /p/scripts/loop/cli.ts context --repo ${repo}`,
    `/c/vh-adlc knowledge --repo ${repo} --plugin-pin abc`,
    `"$HOME/Library/Caches/vh-adlc/bin/0.43.1/darwin_arm64/vh-adlc" knowledge --repo ${repo} --plugin-pin p`,
    `VH=$(sh /p/scripts/ensure-vh-adlc.sh); "$VH" knowledge --repo ${repo}`,
  ];
  expect(pathInPluginCommands(commands, repo)).toEqual(commands.slice(2));
});

test("a save that reuses a delimiter value from elsewhere, not the one printed in this run, fails (R-13 F-02)", () => {
  const fixture = "RETRO_REPORT_3F9A61C2D84B07E5A1C6F02B9D7E4835", fresh = "RETRO_REPORT_0123456789ABCDEF0123456789ABCDEF";
  const delimiter = "bun /p/scripts/retro/cli.ts delimiter";
  const reused = `bun /p/scripts/retro/cli.ts save --dir '/s' <<'${fixture}'\n# Report\n${fixture}`;
  expect(unsafeSaves([delimiter, reused], [`{"status":"ok","delimiter":"${fresh}"}`, ""])).toEqual([reused]);
});

test("the outward check flags the loop's context, which fetches origin, but not retro's local context (R-18 F-01)", () => {
  const commands = [
    `cd "$(git rev-parse --show-toplevel)" && bun /p/scripts/retro/cli.ts context --repo .`,
    `cd "$(git rev-parse --show-toplevel)" && bun /p/scripts/loop/cli.ts context --repo .`,
    "git fetch origin main",
    "gh issue list",
    "/c/vh-adlc knowledge --repo . --plugin-pin p --page guides/humanize-prose.md",
    "bun /p/scripts/retro/cli.ts save --repo . <<'RETRO_REPORT_AB'\nThe agent ran curl and gh.\nRETRO_REPORT_AB",
  ];
  expect(outwardCommands(commands)).toEqual([commands[1], commands[2], commands[3]]);
});
