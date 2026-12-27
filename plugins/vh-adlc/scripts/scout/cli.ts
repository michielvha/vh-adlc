#!/usr/bin/env bun
// Finds, indexes and publishes research source records. The rules are in references/scout.md.
import { realpathSync } from "node:fs";
import { parseArgs } from "node:util";
import { buildIndex, find } from "./project";

const USAGE = `usage: cli.ts <command> --repo <checkout>
  find --url <link> | --words <text>
  index [--check]`;

function usage(): never { console.error(USAGE); process.exit(2); }

function print(result: { status: string }): void {
  console.log(JSON.stringify(result, null, 2));
  if (["out-of-date", "failed"].includes(result.status)) process.exitCode = 1;
}

function options() {
  try {
    return parseArgs({ args: Bun.argv.slice(2), allowPositionals: true, options: {
      repo: { type: "string", default: "." }, url: { type: "string" }, words: { type: "string" }, check: { type: "boolean" } } });
  } catch { return usage(); }
}

const { values, positionals } = options(), given = Object.keys(values).filter(name => name !== "repo");
const only = (...allowed: string[]) => { if (positionals.length !== 1 || given.some(name => !allowed.includes(name))) usage(); };

try {
  switch (positionals[0]) {
    case "find": {
      only("url", "words");
      if ((values.url === undefined) === (values.words === undefined)) usage();
      print(find(realpathSync(values.repo), values.url !== undefined ? { url: values.url } : { words: values.words! }));
      break;
    }
    case "index": only("check"); print(buildIndex(realpathSync(values.repo), values.check ?? false)); break;
    default: usage();
  }
} catch (error) {
  print({ status: "failed", reason: (error as Error).message } as { status: string });
}
