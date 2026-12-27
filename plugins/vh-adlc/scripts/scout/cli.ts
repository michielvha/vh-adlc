#!/usr/bin/env bun
// Finds, indexes and publishes research source records. The rules are in references/scout.md.
import { realpathSync } from "node:fs";
import { parseArgs } from "node:util";
import { buildIndex, find } from "./project";
import { publish } from "./publish";

const USAGE = `usage: cli.ts <command> --repo <checkout>
  find --url <link> | --words <text>
  index [--check]
  publish --record <file> [--replaces <blob>] [--join] [--confirm-names] [--skip-ci]`;

function usage(): never { console.error(USAGE); process.exit(2); }

function print(result: { status: string }): void {
  console.log(JSON.stringify(result, null, 2));
  if (!["answered", "current", "written", "published", "side-branch"].includes(result.status)) process.exitCode = 1;
}

function options() {
  try {
    return parseArgs({ args: Bun.argv.slice(2), allowPositionals: true, options: {
      repo: { type: "string", default: "." }, url: { type: "string" }, words: { type: "string" }, check: { type: "boolean" },
      record: { type: "string" }, replaces: { type: "string" }, join: { type: "boolean" }, "confirm-names": { type: "boolean" }, "skip-ci": { type: "boolean" } } });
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
    case "publish":
      only("record", "replaces", "join", "confirm-names", "skip-ci");
      if (!values.record) usage();
      print(publish(realpathSync(values.repo), { record: values.record, replaces: values.replaces, join: values.join ?? false, confirmNames: values["confirm-names"] ?? false, skipCI: values["skip-ci"] ?? false }));
      break;
    default: usage();
  }
} catch (error) {
  print({ status: "failed", reason: (error as Error).message } as { status: string });
}
