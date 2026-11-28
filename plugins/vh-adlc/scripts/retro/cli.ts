#!/usr/bin/env bun
// Session retrospective helper: locate the report folder, read report history, save a redacted report.
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { reportFolder } from "./folder";
import { readHistory } from "./history";
import { save } from "./save";

const USAGE = "usage: cli.ts folder --repo PATH | history --dir PATH [--exclude NAME]... | delimiter | save --dir PATH < report.md";

async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
    repo: { type: "string" }, dir: { type: "string" }, exclude: { type: "string", multiple: true },
  } });
  const [command] = parsed.positionals;
  if (parsed.positionals.length !== 1) throw Error(USAGE);
  if (command === "folder") {
    if (!parsed.values.repo) throw Error(USAGE);
    console.log(JSON.stringify({ status: "ok", folder: reportFolder(parsed.values.repo) }));
    return 0;
  }
  if (command === "history") {
    if (!parsed.values.dir) throw Error(USAGE);
    console.log(JSON.stringify(readHistory(parsed.values.dir, parsed.values.exclude ?? [])));
    return 0;
  }
  // A fresh heredoc delimiter for piping the report to save: quoted, it keeps report text from running as
  // shell, and its random suffix keeps a quoted line from ending the heredoc early (R-11 F-02).
  if (command === "delimiter") {
    console.log(JSON.stringify({ status: "ok", delimiter: `RETRO_REPORT_${randomBytes(16).toString("hex").toUpperCase()}` }));
    return 0;
  }
  if (command === "save") {
    if (!parsed.values.dir) throw Error(USAGE);
    const result = save(parsed.values.dir, await Bun.stdin.text());
    console.log(JSON.stringify(result));
    return result.status === "saved" ? 0 : 3;
  }
  throw Error(USAGE);
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.log(JSON.stringify({ status: "error", reason: error instanceof Error ? error.message : String(error) }));
  process.exitCode = 2;
}
