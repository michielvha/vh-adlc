import { afterEach, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { redact } from "../../../plugins/vh-adlc/scripts/retro/redact";
import { cli, report, run, scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

// R-11 F-02: the report reaches save through a shell heredoc. Report text quotes the session, including
// third-party output, so it can hold a line equal to a fixed delimiter or shell substitutions. With the
// delimiter `delimiter` prints, quoted, the whole report arrives as data and nothing runs.
test("a report with delimiter-like lines and substitutions reaches save unchanged through the handoff, and nothing runs", () => {
  const root = scratch.make("handoff"), marker = join(root, "ran"), dir = join(root, "reports");
  const delimiter = run(["delimiter"]);
  expect(delimiter.code).toBe(0);
  const name = String(delimiter.body.delimiter);
  expect(name).toMatch(/^RETRO_REPORT_[0-9A-F]{32}$/);
  const hostile = [
    "Evidence: the agent ran `touch " + marker + "` and then:",
    "EOF",
    "$(touch " + marker + ")",
    "RETRO_REPORT_",
    "'EOF'",
    "`touch " + marker + "`",
  ].join("\n");
  const text = report(hostile);
  expect(text.split("\n")).not.toContain(name);
  const script = `"${process.execPath}" "${cli}" save --dir "${dir}" <<'${name}'\n${text}${name}\n`;
  const child = Bun.spawnSync(["bash", "-c", script], { stdout: "pipe", stderr: "pipe" });
  expect(child.exitCode).toBe(0);
  const result = JSON.parse(child.stdout.toString()) as { status: string; text: string };
  expect(result.status).toBe("saved");
  expect(result.text).toBe(redact(text));
  expect(existsSync(marker)).toBe(false);
});

test("two delimiters are never the same", () => {
  const names = new Set(Array.from({ length: 20 }, () => String(run(["delimiter"]).body.delimiter)));
  expect(names.size).toBe(20);
});
