#!/usr/bin/env bun
// Session retrospective helper: locate the report folder, read report history, save a redacted report.
// The skill calls it with fixed text only (`--repo .` from the repository root); the script works out
// every path itself, so nothing from the repository, a report or the session reaches a command line.
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { loopContext } from "../loop/procedure";
import { pluginStatus } from "../loop/plugin-version";
import { loadLoopSettings } from "../loop/settings";
import { reportFolder } from "./folder";
import { readHistory } from "./history";
import { save } from "./save";

const USAGE = "usage: cli.ts context --repo PATH | folder --repo PATH | history (--repo PATH | --dir PATH) [--exclude NAME]... | delimiter | save (--repo PATH | --dir PATH) < report.md";
// The only names history accepts to exclude: the names save prints.
const REPORT_NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{6}\.md$/;

function target(values: { repo?: string; dir?: string }): string {
  if (values.repo && values.dir) throw Error(USAGE);
  if (values.repo) return reportFolder(values.repo);
  if (values.dir) return values.dir;
  throw Error(USAGE);
}

async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
    repo: { type: "string" }, dir: { type: "string" }, exclude: { type: "string", multiple: true },
  } });
  const [command] = parsed.positionals;
  if (parsed.positionals.length !== 1) throw Error(USAGE);
  // The reading list and plugin status, from the local checkout only. The loop's own `context` also
  // fetches origin to check instruction freshness; retro makes no remote call and changes no Git state,
  // so it reads the same list without that step (R-18 F-01).
  if (command === "context") {
    if (!parsed.values.repo) throw Error(USAGE);
    // Retro dispatches no reviewer, so the per-user override of reviewer executables is not read (R-19 F-06).
    const settings = loadLoopSettings(parsed.values.repo, { overridePath: null });
    console.log(JSON.stringify({ status: "ok", ...loopContext(settings), plugin: pluginStatus(settings.root) }));
    return 0;
  }
  if (command === "folder") {
    if (!parsed.values.repo) throw Error(USAGE);
    console.log(JSON.stringify({ status: "ok", folder: reportFolder(parsed.values.repo) }));
    return 0;
  }
  if (command === "history") {
    const exclude = parsed.values.exclude ?? [];
    const bad = exclude.filter((name) => !REPORT_NAME.test(name));
    if (bad.length) throw Error(`--exclude takes only report names save printed, not ${JSON.stringify(bad)}`);
    console.log(JSON.stringify(readHistory(target(parsed.values), exclude)));
    return 0;
  }
  // A fresh heredoc delimiter for piping the report to save: quoted, it keeps report text from running as
  // shell, and its random suffix keeps a quoted line from ending the heredoc early (R-11 F-02).
  if (command === "delimiter") {
    console.log(JSON.stringify({ status: "ok", delimiter: `RETRO_REPORT_${randomBytes(16).toString("hex").toUpperCase()}` }));
    return 0;
  }
  if (command === "save") {
    const folder = target(parsed.values);
    const result = save(folder, await Bun.stdin.text());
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
