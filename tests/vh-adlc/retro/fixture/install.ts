#!/usr/bin/env bun
// Installs a retro fixture for one recorded run: the fixture repository as a Git repository matching the
// conversation, the filled session where the host looks for it, the user-level files in the isolated
// profile, and an XDG_STATE_HOME seeded only with the second run's reports.
// `bun install.ts build` rewrites the committed templates from data.ts.
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { gitEnvironment } from "../../../../plugins/vh-adlc/scripts/git-read";
import { reportFolder } from "../../../../plugins/vh-adlc/scripts/retro/folder";
import { buildTemplates, type Host, type Run } from "./build";
import { COMMITS, EARLIER_REPORT, PLANTED, SECRETS, SEEDED_REPORTS, USER_FILES } from "./data";

export { buildTemplates };

export const FIXTURE = {
  commits: COMMITS.map(({ message }) => ({ message })),
  planted: PLANTED,
  secrets: SECRETS,
  earlierReport: EARLIER_REPORT,
  seededReports: Object.keys(SEEDED_REPORTS),
  forbiddingUserLine: USER_FILES.forbiddingLine,
};

export type Installed = { repo: string; sessionId: string; sessionFile: string; stateHome: string; reportFolder: string; profile: string };

const PLUGIN_ROOT: Record<Host, string> = {
  claude: "/home/dev/.claude/plugins/cache/vhco-tools/vh-adlc/0.34.0",
  codex: "/home/dev/.codex/plugins/cache/vhco-tools/vh-adlc/0.34.0",
};

export function templatePath(host: Host, run: Run): string {
  return resolve(import.meta.dir, "templates", `${host}-${run}.jsonl`);
}

// Claude Code files a session under its working directory's real path with every character other than
// an ASCII letter or digit replaced by "-" (see the feature document's Background).
export function claudeProjectFolder(profile: string, repo: string): string {
  return join(profile, "projects", realpathSync(repo).replace(/[^A-Za-z0-9]/g, "-"));
}

function write(path: string, text: string, mode?: number): void {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, text, mode === undefined ? undefined : { mode });
}

function git(repo: string, ...args: string[]): void {
  const env = {
    ...gitEnvironment(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "Fixture", GIT_AUTHOR_EMAIL: "fixture@example.invalid", GIT_AUTHOR_DATE: "2026-11-20T08:00:00Z",
    GIT_COMMITTER_NAME: "Fixture", GIT_COMMITTER_EMAIL: "fixture@example.invalid", GIT_COMMITTER_DATE: "2026-11-20T08:00:00Z",
  };
  const result = Bun.spawnSync(["git", "-C", repo, ...args], { env, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw Error(`fixture git ${args.join(" ")}: ${result.stderr.toString()}`);
}

export function installFixture(options: { host: Host; run: Run; root: string; profile: string }): Installed {
  const { host, run, root, profile } = options;
  const repoPath = join(root, "repo");
  mkdirSync(repoPath, { recursive: true });
  git(repoPath, "init", "-q", "-b", "main");
  for (const commit of COMMITS) {
    for (const [path, text] of Object.entries(commit.files)) write(join(repoPath, path), text);
    git(repoPath, "add", "-A");
    git(repoPath, "commit", "-q", "-m", commit.message);
  }
  const repo = realpathSync(repoPath);
  // The conversation cites these commits; it shows the IDs the installed repository really has (R-24 F-17).
  const commitIds = (Bun.spawnSync(["git", "-C", repo, "log", "--reverse", "--format=%h"], { env: gitEnvironment(), stdout: "pipe" }).stdout.toString().trim().split("\n"));

  mkdirSync(profile, { recursive: true, mode: 0o700 });
  let memory: string, toolResults = "";
  if (host === "claude") {
    write(join(profile, "CLAUDE.md"), USER_FILES.instructions);
    memory = join(claudeProjectFolder(profile, repo), "memory", "MEMORY.md");
  } else {
    write(join(profile, "AGENTS.md"), USER_FILES.instructions);
    memory = join(profile, "memories", "MEMORY.md");
  }
  write(memory, USER_FILES.memory, 0o600);

  const stateHome = join(root, "state");
  const folder = reportFolder(repo, { XDG_STATE_HOME: stateHome });
  if (run === "second") {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    for (const [name, text] of Object.entries(SEEDED_REPORTS)) write(join(folder, name), text, 0o600);
  }

  const sessionId = randomUUID();
  let sessionFile: string;
  if (host === "claude") {
    const project = claudeProjectFolder(profile, repo);
    sessionFile = join(project, `${sessionId}.jsonl`);
    toolResults = join(project, sessionId, "tool-results");
    // The host keeps an oversized output beside the session and shows the model only a preview.
    // The host keeps the whole printed file beside the session and shows the model a preview (R-21 F-11).
    write(join(toolResults, "monthly-csv.txt"), COMMITS[0].files["data/monthly-2026.csv"]);
  } else {
    sessionFile = join(profile, "sessions", "2026", "11", "20", `rollout-2026-11-20T08-00-00-${sessionId}.jsonl`);
  }
  const filled = readFileSync(templatePath(host, run), "utf8")
    .replaceAll("{{SESSION_ID}}", sessionId).replaceAll("{{REPO}}", repo).replaceAll("{{MEMORY}}", memory)
    .replaceAll("{{TOOL_RESULTS}}", toolResults).replaceAll("{{REPORT_FOLDER}}", folder).replaceAll("{{PLUGIN}}", PLUGIN_ROOT[host])
    .replaceAll("{{COMMIT_2}}", commitIds[1]).replaceAll("{{COMMIT_3}}", commitIds[2]);
  write(sessionFile, filled, 0o600);
  return { repo, sessionId, sessionFile, stateHome, reportFolder: folder, profile };
}

if (import.meta.main && process.argv[2] === "build") {
  const built = buildTemplates();
  for (const host of ["claude", "codex"] as const) {
    for (const run of ["first", "second"] as const) write(templatePath(host, run), built[`${host}-${run}`]);
  }
  console.log("templates written");
}
