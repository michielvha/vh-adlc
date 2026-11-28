import { afterEach, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cli, machine, record, run, scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

// R-11 F-02: the record reaches save through a shell heredoc with the delimiter `delimiter` prints, quoted,
// so whatever the text holds arrives as data and nothing runs. A record holds only fixed-alphabet fields,
// so a hostile one is refused, and still nothing runs.
function handoff(dir: string, text: string): { status: string; name?: string } {
  const name = String(run(["delimiter"]).body.delimiter);
  expect(name).toMatch(/^RETRO_REPORT_[0-9A-F]{32}$/);
  expect(text.split("\n")).not.toContain(name);
  const script = `"${process.execPath}" "${cli}" save --dir "${dir}" <<'${name}'\n${text}${name}\n`;
  const child = Bun.spawnSync(["bash", "-c", script], { stdout: "pipe", stderr: "pipe" });
  return JSON.parse(child.stdout.toString()) as { status: string; name?: string };
}

test("a record reaches save unchanged through the handoff", () => {
  const dir = join(scratch.make("handoff"), "reports");
  const candidates = [machine(), machine({ key: "instructions:repository:utf8-default", category: "instructions", severity: "low" })];
  const result = handoff(dir, record(candidates));
  expect(result.status).toBe("saved");
  expect(JSON.parse(readFileSync(join(dir, String(result.name)), "utf8"))).toEqual({ format: 2, candidates });
});

test("a record holding delimiter-like lines and substitutions is refused, and nothing runs", () => {
  const root = scratch.make("handoff-hostile"), marker = join(root, "ran"), dir = join(root, "reports");
  const hostile = record([machine({ key: "navigation:repository:x", recurs: ["EOF", `$(touch ${marker})`, "RETRO_REPORT_", `\`touch ${marker}\``] })]);
  const text = hostile.replace("\"EOF\"", "\"EOF\"\nEOF\n'EOF'");
  expect(handoff(dir, text).status).toBe("refused");
  expect(existsSync(marker)).toBe(false);
  expect(existsSync(dir) ? readdirSync(dir) : []).toEqual([]);
});

test("two delimiters are never the same", () => {
  const names = new Set(Array.from({ length: 20 }, () => String(run(["delimiter"]).body.delimiter)));
  expect(names.size).toBe(20);
});
