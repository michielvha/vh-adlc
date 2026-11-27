#!/usr/bin/env bun
// Session retrospective helper: locate the report folder, read report history, save a redacted report.
import { parseArgs } from "node:util";
import { reportFolder } from "./folder";

const USAGE = "usage: cli.ts folder --repo PATH";

function main(argv: string[]): number {
  const parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
    repo: { type: "string" },
  } });
  const [command] = parsed.positionals;
  if (parsed.positionals.length !== 1) throw Error(USAGE);
  if (command === "folder") {
    if (!parsed.values.repo) throw Error(USAGE);
    console.log(JSON.stringify({ status: "ok", folder: reportFolder(parsed.values.repo) }));
    return 0;
  }
  throw Error(USAGE);
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.log(JSON.stringify({ status: "error", reason: error instanceof Error ? error.message : String(error) }));
  process.exitCode = 2;
}
