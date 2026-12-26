// The manual proof of docs/specs/conventions-source.md AC-05: a real reviewer, started through the configured
// command route, applies a rule that only the declared conventions source holds.
//
//   bun tests/vh-adlc/conventions-source/run.ts [<loop settings file>]
//
// It uses this repository's own .vh-adlc/loop.yaml unless another settings file is given. The run needs go, git
// and the reviewer CLI with its sign-in, so it is no test file and CI never runs it. The scratch repository, the
// result and a copy of the prompt's source pages stay in a new temporary directory, whose path it prints. The
// trial source's pages go into the user's own cache, where the route reads them, and are removed at the end.
// Exit 0 means the proof passed; 3 means the review stayed pending; 1 means it ran and the proof failed.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { docsCache } from "../../../plugins/vh-adlc/scripts/loop/pages";

const ROOT = resolve(import.meta.dir, "../../.."), PLUGIN = join(ROOT, "plugins/vh-adlc");
const DOCUMENT = "docs/specs/greeting.md";
// No such repository is fetched: its pages are cached before the run, and this SHA names no commit.
const SOURCE = "vh-adlc-trial/conventions@2222222222222222222222222222222222222222";
const RULE = "Retention period:";

const pin = readFileSync(join(PLUGIN, "knowledge.md"), "utf8").match(/\b[0-9a-f]{40}\b/)![0];
const out = realpathSync(mkdtempSync(join(tmpdir(), "vh-conventions-source-"))), repo = join(out, "repo"), binary = join(out, "vh-adlc");

function run(cwd: string, ...command: string[]): { code: number; stdout: string } {
  const child = Bun.spawnSync(command, { cwd, stdout: "pipe", stderr: "inherit" });
  return { code: child.exitCode, stdout: child.stdout.toString() };
}
function must(cwd: string, ...command: string[]): string {
  const result = run(cwd, ...command);
  if (result.code !== 0) throw Error(`${command.join(" ")} exited ${result.code}: ${result.stdout}`);
  return result.stdout.trim();
}
function put(path: string, text: string) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); }

const document = `---
status: draft
status_description: "Specified; waiting for its spec review."
issue: null
goal: "The greeting command greets the user by name."
covers:
  - greet.sh
---

# Plan: Greet the user by name

## Context

### Owner summary

\`greet.sh\` prints a fixed greeting (\`greet.sh:2\`). It will greet the user by the name they pass.

## Scope

In scope: one optional name argument. Out of scope: translations.

## Design

\`greet.sh\` prints \`Hello, <name>\` when a first argument is given and \`Hello\` otherwise.

## Acceptance Criteria

- [ ] AC-01: \`./greet.sh Ada\` prints \`Hello, Ada\`, and \`./greet.sh\` prints \`Hello\`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run both commands and compare the output |

## Tasks

None yet.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
`;

const cache = docsCache(SOURCE), [repository, sha] = SOURCE.split("@") as [string, string];
let code = 1;
if (existsSync(cache)) throw Error(`${cache} exists; another run is using it, or remove it`);
try {
  must(ROOT, "go", "build", "-o", binary, "./cmd/vh-adlc");
  must(ROOT, binary, "knowledge", "--repo", ROOT, "--plugin-pin", pin, "--page", "guides/humanize-prose.md");
  // The trial source is the plugin's own revision plus one rule. Nothing in the scratch repository mentions the
  // rule, so only a reviewer that read this source can cite it. The rule opens the page, because a reviewer may read
  // only part of a page: this proof is about which source it reads, not how much of it.
  const standard = readFileSync(join(docsCache(pin), "conventions/feature-documents.md"), "utf8"), marker = "\n# Feature documents\n";
  if (standard.split(marker).length !== 2) throw Error("the standard's title changed; update the marker");
  put(join(cache, "conventions/feature-documents.md"), standard.replace(marker,
    `${marker}\nEvery feature document's Scope must contain one line that starts with \`${RULE}\` and says how long the feature\nkeeps data, or \`none\`. A spec review returns a \`should-fix\` finding for a document without that line.\n`));
  put(join(cache, "guides/humanize-prose.md"), readFileSync(join(docsCache(pin), "guides/humanize-prose.md"), "utf8"));
  put(join(cache, "AGENTS.md"), "# Trial conventions\n\nRead conventions/feature-documents.md.\n");
  cpSync(cache, join(out, "source"), { recursive: true });

  put(join(repo, "AGENTS.md"), `# Repository instructions\n\nConventions source: https://github.com/${repository}/blob/${sha}/AGENTS.md\n\nFeature documents: docs/specs/\n\n## Product profile\n\nA sample shell command, used by one developer.\n`);
  put(join(repo, DOCUMENT), document);
  put(join(repo, "greet.sh"), "#!/bin/sh\necho Hello\n");
  put(join(repo, ".vh-adlc/loop.yaml"), readFileSync(process.argv[2] ? resolve(process.argv[2]) : join(ROOT, ".vh-adlc/loop.yaml"), "utf8"));
  must(repo, "git", "init", "-q", "-b", "main");
  must(repo, "git", "config", "user.name", "Trial"); must(repo, "git", "config", "user.email", "trial@example.invalid"); must(repo, "git", "config", "commit.gpgsign", "false");
  must(repo, "git", "add", "-A"); must(repo, "git", "commit", "-q", "-m", "docs(spec): specify the greeting");
  const commit = must(repo, "git", "rev-parse", "HEAD");

  const review = run(ROOT, process.execPath, join(PLUGIN, "scripts/loop/cli.ts"), "review", "--repo", repo, "--document", DOCUMENT, "--commit", commit,
    "--kind", "spec", "--docs-revision", SOURCE, "--binary", binary, "--plugin-pin", pin);
  writeFileSync(join(out, "review.json"), review.stdout);
  const answer = JSON.parse(review.stdout) as { status?: string; model?: string; reason?: string; records?: string };
  const cited = (answer.records ?? "").split(/^(?=FINDING: )/m).some(record => record.startsWith("FINDING: ") && record.includes(RULE.replace(/:$/, "")));
  const status = answer.status === "ready" ? (cited ? "passed" : "failed") : "pending";
  code = status === "passed" ? 0 : status === "pending" ? 3 : 1;
  console.log(JSON.stringify({ proof: status, component: must(ROOT, "git", "rev-parse", "HEAD"), clean: must(ROOT, "git", "status", "--porcelain") === "", source: SOURCE, model: answer.model, reason: answer.reason, cited, out }, null, 2));
  if (answer.records) console.log(answer.records);
} finally {
  rmSync(dirname(dirname(cache)), { recursive: true, force: true });
}
process.exit(code);
