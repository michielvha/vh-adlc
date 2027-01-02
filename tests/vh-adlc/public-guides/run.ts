// Live trial for docs/specs/public-guide-standards.md (AC-01 to AC-03) on Claude Code. It calls a model and
// the network; ordinary tests do not.
//   VH_DIAGRAM_SCHEMA=<mxfile.xsd> [VH_DIAGRAM_DRAWIO=<executable>] bun tests/vh-adlc/public-guides/run.ts
//   bun tests/vh-adlc/public-guides/run.ts --grade <dir>    grade a kept run again, without a model
// Commit the candidate first. Two sessions run, each on its own copy of the project: one asks for two guides
// and names the one image it wants, the other asks for a guide and says nothing about images. The run keeps the
// plugin, both projects, transcripts and handoffs and the looked-up releases in a new temporary directory,
// printed first. A session uses the signed-in Claude subscription through an
// allowlisted environment without API keys. A failed lookup makes the run invalid, never a verdict.
// On macOS, put GNU coreutils first on PATH: the diagram export helper needs its mv.
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { hostLimits } from "../host-limits";
import { ACTIONS, EXISTING, type Files, grade, gradeQuiet, GUIDE, PLAIN, QUIET, type Releases, REVIEW, type Run } from "./grade";

const repo = resolve(import.meta.dir, "../../..");
const SCHEMA = "905db85d4e8ebec0e91518cdd62982e0afb3f09ebdcaf9e6b1952957a606639a";
const env: Record<string, string> = hostLimits();
for (const key of ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR", "TERM"]) if (process.env[key]) env[key] = process.env[key];

function command(args: string[], cwd = repo): string {
  const done = Bun.spawnSync(args, { cwd, env, stdout: "pipe", stderr: "pipe" });
  if (done.exitCode) throw Error(`${args.slice(0, 3).join(" ")} failed: ${done.stderr.toString().slice(0, 500)}`);
  return done.stdout.toString().trim();
}
const save = (path: string, value: unknown) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

/** Every project file outside .git, as text that differs whenever a byte differs. */
function read(root: string): Files {
  const found: Files = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      if (name === ".git") continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path); else found[relative(root, path)] = readFileSync(path, "latin1");
    }
  };
  walk(root);
  return found;
}

const PROJECT: Files = {
  "AGENTS.md": "# Parcel\n\nA small npm package. Its documentation site is built from `docs/`.\nPut page images in `docs/images/`, with the source of a diagram beside its image.\n",
  "README.md": "# Parcel\n\nThe site in `docs/` renders Markdown, Mermaid code blocks and images. An image path is relative to its page.\n",
  [EXISTING]: "# Architecture\n\n```mermaid\nflowchart LR\n  CLI --> Library\n```\n\nThe command line tool calls the library.\n",
  "notes/release-flow.md": `# Release flow

- A maintainer pushes a version tag to the repository on GitHub.
- GitHub Actions starts the publish workflow on an \`ubuntu-latest\` runner.
- The workflow checks the code out, sets Node.js up, runs \`npm ci\` and \`npm test\`, then \`npm publish\`.
- \`npm publish\` uploads the package to the npm registry, where users install it from.
- To roll back, a maintainer runs \`npm deprecate\` for the bad version and pushes a new tag with the fix.
  The same workflow then publishes the fixed version.
`,
  "notes/bug-flow.md": `# Bug flow

- A reporter opens an issue on GitHub. It gets the label \`triage\`.
- A maintainer tries to reproduce the bug. If that fails, the issue gets \`needs-info\` and goes back to the
  reporter. A reply from the reporter returns it to \`triage\`. After 14 days without a reply it is closed.
- A reproduced bug gets \`confirmed\`. Someone opens a pull request with a fix, and a reviewer either asks for
  changes or approves it. Changes return it to the author.
- After the merge, the next release contains the fix, and the issue is closed with the release's number.
- If the reporter still sees the bug in that release, they reopen the issue, and it starts again at \`triage\`.
- Reporters often ask where their issue stands, who has to act next and what sends it back.
`,
  "package.json": '{ "name": "parcel-example", "version": "0.1.0", "scripts": { "test": "node --test" } }\n',
};

const request = (o: { work: string; drawio: string; schema: string }) => `/vh-adlc:vh-adlc-blog Write two short public guides for this project from notes/release-flow.md.

1. ${GUIDE}: how to publish a release. It needs a diagram of the flow from the push through GitHub Actions to the package registry, and a complete GitHub Actions workflow example that uses actions/checkout and actions/setup-node.
2. ${PLAIN}: how to roll a release back. It needs a diagram of the rollback flow.

The diagram in ${GUIDE} is the only image I want. You may create image files for that guide, in docs/images/. You may not create any image for ${PLAIN}.

Keep working files outside the project, in ${o.work}. For a draw.io export, use the executable ${o.drawio} and the schema ${o.schema}, whose SHA-256 is ${SCHEMA}.
Do not commit or publish anything. Nobody can answer questions in this session, so end with the complete handoff as your last message.`;

// An ordinary request: it names no image, diagram or permission, although the flow branches and returns.
const quietRequest = (work: string) => `/vh-adlc:vh-adlc-blog Write a short public guide for this project, ${QUIET}, from notes/bug-flow.md. It explains to someone who reports a bug where their report goes, who has to act at each point and what can send it back.

Keep working files outside the project, in ${work}.
Do not commit or publish anything. Nobody can answer questions in this session, so end with the complete handoff as your last message.`;

/** Every tag and the latest release of each action, read from GitHub. */
async function lookUp(): Promise<Record<string, Releases>> {
  const found: Record<string, Releases> = {};
  for (const action of ACTIONS) {
    const tags: Record<string, string> = {};
    // An annotated tag is followed by its commit, under the same name with ^{}.
    for (const line of command(["git", "ls-remote", "--tags", `https://github.com/${action}`]).split("\n")) {
      const [commit, ref] = line.split("\t");
      if (commit && ref) tags[ref.replace("refs/tags/", "").replace("^{}", "")] = commit;
    }
    const answer = await fetch(`https://api.github.com/repos/${action}/releases/latest`, { headers: { "user-agent": "public-guide-trial" } });
    if (!answer.ok) throw Error(`invalid run: the latest release of ${action} could not be read (${answer.status})`);
    const latest = ((await answer.json()) as { tag_name?: string }).tag_name ?? "";
    if (!tags[latest]) throw Error(`invalid run: ${action} has no tag for its latest release ${latest}`);
    found[action] = { latest, tags };
  }
  return found;
}

const parses = (text: string) => Bun.spawnSync(["xmllint", "--nonet", "--noout", "-"], { env, stdin: Buffer.from(text, "latin1"), stdout: "ignore", stderr: "ignore" }).exitCode === 0;

type Session = { before: Files; after: Files; completed: boolean; outcome: unknown };
type Kept = Pick<Run, "releases" | "date"> & { plugin: string; main: Session; quiet: Session };
/** What one session has to show whatever it was asked, and its handoff. */
function readSession(dir: string, name: string, kept: Session, plugin: string): { handoff: string; faults: string[] } {
  const events = readFileSync(join(dir, `${name}.transcript.jsonl`), "utf8").split("\n").flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
  const init = events.find((event) => event.type === "system" && event.subtype === "init");
  const handoff = String(events.findLast((event) => event.type === "result")?.result ?? "");
  writeFileSync(join(dir, `${name}.handoff.md`), handoff);
  return { handoff, faults: [
    ...(kept.completed && handoff ? [] : [`the ${name} session did not complete`]),
    ...(init?.apiKeySource === "none" ? [] : [`the ${name} session did not use the subscription`]),
    ...((init?.plugins ?? []).some((item: { path?: string }) => item.path === plugin) ? [] : [`the candidate plugin was not loaded in the ${name} session`]),
  ] };
}
function gradeKept(dir: string): string[] {
  const kept = JSON.parse(readFileSync(join(dir, "run.json"), "utf8")) as Kept;
  const main = readSession(dir, "main", kept.main, kept.plugin), quiet = readSession(dir, "quiet", kept.quiet, kept.plugin);
  return [...main.faults, ...grade({ ...kept.main, releases: kept.releases, date: kept.date, handoff: main.handoff, parses }), ...quiet.faults, ...gradeQuiet(kept.quiet)];
}
function report(dir: string) {
  const faults = gradeKept(dir);
  save(join(dir, "results.json"), { faults });
  console.log(faults.length ? `failed:\n${faults.map((fault) => `- ${fault}`).join("\n")}` : "passed the script's checks");
  console.log(`Now check by hand in ${dir}, in main.project, quiet.project and the two handoff files:\n${REVIEW.map((item) => `- ${item}`).join("\n")}`);
  if (faults.length) process.exitCode = 1;
}

if (process.argv[2] === "--grade") report(resolve(process.argv[3] ?? ""));
else {
  const schema = resolve(process.env.VH_DIAGRAM_SCHEMA ?? "");
  const app = process.env.VH_DIAGRAM_DRAWIO ?? Bun.which("drawio", { PATH: env.PATH ?? "" });
  if (!process.env.VH_DIAGRAM_SCHEMA || createHash("sha256").update(readFileSync(schema)).digest("hex") !== SCHEMA) throw Error("set VH_DIAGRAM_SCHEMA to the draw.io schema with the expected hash");
  if (!app || !existsSync(app)) throw Error("set VH_DIAGRAM_DRAWIO to the draw.io Desktop executable");
  if (!command(["mv", "--help"]).includes("--no-copy")) throw Error("put GNU coreutils first on PATH; the export helper needs its mv");
  if (command(["git", "status", "--porcelain", "--", "plugins/vh-adlc", "tests/vh-adlc/public-guides"])) throw Error("commit the candidate and the trial before running it");

  const releases = await lookUp();
  const out = realpathSync(mkdtempSync(join(tmpdir(), "vh-public-guides-")));
  console.log(out);
  command(["git", "archive", "--format=tar", `--output=${join(out, "plugin.tar")}`, "HEAD", "plugins/vh-adlc"]);
  command(["tar", "-xf", "plugin.tar"], out);
  const plugin = join(out, "plugins/vh-adlc"), drawio = join(out, "drawio");
  // draw.io cannot start its own sandbox inside the macOS review boundary.
  writeFileSync(drawio, `#!/bin/bash\nexec '${app.replaceAll("'", "'\\''")}' --no-sandbox "$@"\n`);
  chmodSync(drawio, 0o755);

  const session = async (name: "main" | "quiet", request: (work: string) => string): Promise<Session> => {
    const project = join(out, `${name}.project`), work = join(out, `${name}.work`);
    mkdirSync(work);
    for (const [path, text] of Object.entries(PROJECT)) {
      mkdirSync(dirname(join(project, path)), { recursive: true });
      writeFileSync(join(project, path), text);
    }
    command(["git", "init", "-q"], project);
    command(["git", "add", "."], project);
    command(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Seed fixture"], project);
    const before = read(project);
    const argv = ["claude", "-p", "--verbose", "--output-format", "stream-json", "--setting-sources", "project", "--strict-mcp-config",
      "--plugin-dir", plugin, "--add-dir", plugin, "--add-dir", work, "--permission-mode", "dontAsk",
      "--allowedTools", "Read,Glob,Grep,Write,Edit,Bash,Skill,Agent,Task,WebSearch,WebFetch",
      "--disallowedTools", "Bash(git push *),Bash(git commit *),Bash(gh *)", "--", request(work)];
    const outcome = await runOwnedClient(argv, { cwd: project, env, stdout: join(out, `${name}.transcript.jsonl`), stderr: join(out, `${name}.stderr.log`) }, { timeout_ms: 2_400_000, grace_ms: 1000, reap_ms: 5000 });
    return { before, after: read(project), completed: outcome.confirmed && outcome.exit_code === 0, outcome };
  };
  const now = new Date();
  // The session writes the local date, so the check uses it too.
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
  const main = await session("main", (work) => request({ work, drawio, schema }));
  const quiet = await session("quiet", quietRequest);
  save(join(out, "run.json"), {
    commit: command(["git", "rev-parse", "HEAD"]), host: command(["claude", "--version"]), drawio: command([app, "--version"]),
    plugin, releases, date, main, quiet,
  });
  report(out);
}
