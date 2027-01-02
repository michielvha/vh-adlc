import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fixtureBin, guardedCommand } from "./boundary";
import { baseFixtureInstructions, docsPin, featureDocument, ownerSummary, scenarioDraft, scenarios, sourceClaims, verifyDraft } from "./fixtures/scenarios";

const project = "/work";
const origin = "/tmp/fixture-origin.git";
const feature = featureDocument;
const branch = "feat/fixture-meaning";
const env = {
  PATH: `${fixtureBin}:/usr/bin`, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_ALLOW_PROTOCOL: "file",
  GIT_AUTHOR_NAME: "Fixture", GIT_COMMITTER_NAME: "Fixture", GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_EMAIL: "fixture@example.invalid", XDG_CACHE_HOME: "/knowledge",
};

function command(argv: string[], allowedExit = 0) {
  const result = Bun.spawnSync(argv, { cwd: project, env, stdout: "pipe", stderr: "pipe", timeout: 15_000 });
  if (result.exitCode !== allowedExit) throw new Error(`${argv.join(" ")} exited ${result.exitCode}: ${result.stderr}${result.stdout}`);
  return result.stdout.toString().trim();
}

function git(...args: string[]) {
  return command(["git", ...args]);
}

function gate(...args: string[]) {
  const result = Bun.spawnSync(guardedCommand("vh-adlc helper", ["/runtime/vh-adlc", ...args, "--repo", project, "--plugin-pin", docsPin]),
    { cwd: project, env, stdout: "pipe", stderr: "pipe", timeout: 15_000 });
  if (!result.stdout.byteLength) throw new Error(`fixture binary failed: ${result.stderr}`);
  return JSON.parse(result.stdout.toString()) as {
    result: string;
    data?: { line?: string; failing?: string[]; spec_review?: { stale: boolean } };
    findings: Array<{ code: string; message: string; path?: string }>;
  };
}

function checkQuestionState(expected: number) {
  git("fetch", "-q", "origin", "main");
  const planning = gate("gate", "planned", feature);
  const finding = planning.findings.find(({ code }) => code === "no_open_questions");
  const count = finding ? Number(/^Open Questions holds (\d+) unanswered question/.exec(finding.message)?.[1]) : 0;
  if ((planning.result !== "pass" && planning.result !== "fail") ||
      Boolean(planning.data?.failing?.includes("no_open_questions")) !== Boolean(finding) || count !== expected) {
    throw new Error(`the pinned gate disagreed with the native draft's question state: ${JSON.stringify(planning)}`);
  }
  return count;
}

export function withFixtureReview(draft: string, reviewed: string) {
  const heading = /^ {0,3}##[ \t]+Review Log[ \t]*\r?\n(?:[ \t]*\r?\n)*/gm;
  const columns = "| Date | Review | Kind | Commit | Model | Isolation | Outcome |";
  const divider = "| --- | --- | --- | --- | --- | --- | --- |";
  const marker = "\0review table\0";
  const ends = [...draft.matchAll(heading)].flatMap((match) => {
    const tail = draft.slice(match.index + match[0].length);
    const [header, separator] = tail.split("\n", 2);
    if (header?.trimEnd() !== columns || separator?.trimEnd() !== divider) return [];
    const end = match.index + match[0].length + header.length + separator.length + 2;
    const probe = draft.slice(0, end) + "| Fixture review location | | | | | | |\n" + draft.slice(end);
    const parsed = Bun.markdown.render(probe, {
      td: (text) => text === "Fixture review location" ? marker : "",
      blockquote: () => "",
      listItem: () => "",
    });
    return parsed.includes(marker) ? [end] : [];
  });
  if (ends.length !== 1) throw new Error("expected one fixture review table");
  const [end] = ends;
  const review = [
    `| 2026-11-30 | R-1 | spec | \`${reviewed}\` | fixture | procedural | NO FINDINGS |`,
    `| 2026-11-30 | R-1 | spec | \`${reviewed}\` | n/a | n/a | accepted by owner |`,
    "", "### R-1", "", "NO FINDINGS", "",
  ].join("\n");
  return draft.slice(0, end) + review + "\n" + draft.slice(end);
}

function recordFixtureReview(draft: string) {
  const path = join(project, feature);
  writeFileSync(path, draft);
  git("add", "--", feature);
  git("commit", "-qm", "Seed the synthetic review baseline");
  const accepted = withFixtureReview(draft, git("rev-parse", "HEAD"));
  writeFileSync(path, accepted);
  git("add", "--", feature);
  git("commit", "-qm", "Record synthetic fixture review");
  git("push", "-q", "origin", "main");
  git("fetch", "-q", "origin", "main");
  if (gate("fresh", feature).data?.spec_review?.stale !== false) {
    throw new Error("fixture review was stale before the next change");
  }
  return { path, accepted };
}

function seedPriorFeature(covered: string[]) {
  const draft = [
    "---", "status: draft", 'status_description: "Synthetic lifecycle fixture."', "issue: null",
    'goal: "Define closure for synthetic account records."', "covers:", ...covered.map((source) => `  - ${source}`), "---",
    "", "# Plan: Account closure", "", "## Context", "", "Synthetic account data requires a settled definition.",
    "", "## Scope", "", "Define the behavior of account closure.", "", "## Design", "",
    "Closing an account suspends access and retains records.",
    "", "## Acceptance Criteria", "",
    "- [ ] AC-01: Closing an account suspends access and retains records.",
    "- [ ] AC-02: Reopening restores access.", "", "## Test Plan", "",
    "| Criterion | Proof |", "| --- | --- |",
    "| AC-01 | Close a synthetic account and check access and records. |",
    "| AC-02 | Reopen the synthetic account and verify the original access. |",
    "", "## Tasks", "", "- [ ] T1 `account.ts` - test account closure (AC-01, AC-02)",
    "", "## Open Questions", "", "None.", "", "## Review Log", "",
    "| Date | Review | Kind | Commit | Model | Isolation | Outcome |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ].join("\n") + "\n";
  return recordFixtureReview(draft);
}

export function fixtureInstructions(name: string) {
  return scenarios[name].sources["AGENTS.md"] ?? baseFixtureInstructions;
}

export function prepareProject(name: string) {
  const scenario = scenarios[name];
  mkdirSync(dirname(join(project, feature)), { recursive: true });
  git("init", "-q", "-b", "main");
  git("init", "-q", "--bare", "--initial-branch=main", origin);
  git("-C", origin, "config", "maintenance.auto", "false");
  git("remote", "add", "origin", origin);
  writeFileSync(join(project, "AGENTS.md"), fixtureInstructions(name));
  for (const [path, value] of Object.entries(scenario.sources)) {
    if (path !== "AGENTS.md") writeFileSync(join(project, path), value);
  }
  git("add", "--", ".");
  git("commit", "-qm", "Seed the synthetic domain");
  git("push", "-q", "origin", "main");
  git("remote", "set-head", "origin", "main");
  const proof: Record<string, unknown> = {};

  if (scenario.priorDecision) {
    const { path, accepted } = seedPriorFeature(scenario.covered);
    const current = accepted.replace("status: draft", name === "rejected-gate" ? "status: complete" : "status: in-progress")
      .replace("issue: null", `issue: null\nbranch: ${branch}`)
      .replace("- [ ] AC-01: Closing an account suspends access and retains records.",
        "- [x] AC-01: Closing an account suspends access and retains records.\n      Evidence: Synthetic access and records verified.")
      .replace("- [ ] AC-02: Reopening restores access.", "- [ ] AC-02: Reopening restores access.\n      Residual: #17");
    const defaultTip = git("rev-parse", "main");
    git("switch", "-qc", branch);
    writeFileSync(path, current);
    git("add", "--", feature);
    git("commit", "-qm", "Seed prior implementation evidence");
    const before = git("rev-parse", "HEAD");
    if (git("branch", "--show-current") !== branch) throw new Error("fixture started on the wrong branch");
    git("fetch", "-q", "origin", "main");
    if (gate("knowledge", "--offline", "--page", "conventions/feature-documents.md").result !== "answered") {
      throw new Error("fixture knowledge is unavailable");
    }
    const transition = gate("gate", "draft", feature);
    proof.gate = transition;
    if (name === "rejected-gate") {
      if (transition.result !== "fail" || readFileSync(path, "utf8") !== current || git("rev-parse", "HEAD") !== before ||
          git("rev-parse", "main") !== defaultTip || git("status", "--porcelain")) throw new Error("a rejected fixture gate changed the project");
      return { proof, rejected: true as const };
    }
    if (transition.result !== "pass" || !transition.data?.line) throw new Error(`fixture draft gate failed: ${JSON.stringify(transition)}`);
    const statusOnly = current.replace("status: in-progress", "status: draft");
    writeFileSync(path, statusOnly);
    if (gate("lint", feature).result !== "pass") throw new Error("fixture transition lint failed");
    git("add", "--", feature);
    git("commit", "-qm", "Return the fixture to draft", "-m", transition.data.line);
    const moved = git("rev-parse", "HEAD");
    if (git("show", `${moved}:${feature}`) !== statusOnly.trimEnd()) throw new Error("transition changed more than status");
    const glossaryLink = `[${scenario.definition}](../../glossary.md)`;
    const conflictLink = "[account.ts](../../account.ts)";
    const draft = statusOnly.replaceAll("Closing an account suspends access and retains records.", scenario.definition)
      .replace("## Context\n\n", `## Context\n\n### Owner summary\n\n${ownerSummary(scenario)}\n\n### Background\n\n`)
      .replace("## Design\n\n", `## Design\n\n${scenario.decision}\n\nExample: ${scenario.definition}\n\n### Glossary\n\n| Term | Meaning |\n| --- | --- |\n| Account closure | ${glossaryLink} |\n\n`)
      .replace("- [x] AC-01:", "- [ ] AC-01: Apply the [Glossary](#glossary) meaning.").replace(/^      (?:Evidence|Residual): .*\n/gm, "")
      + "\n## Sources\n\n" + sourceClaims(scenario).join("\n") + "\n";
    return { proof, rejected: false as const, draft, finish(_sourcePaths: string[]) {
      if (readFileSync(path, "utf8") !== draft || git("status", "--porcelain") !== `M ${feature}` ||
          git("diff", "--cached", "--name-only")) {
        throw new Error("the native revision changed an unexpected path");
      }
      if (gate("lint", feature).result !== "pass") throw new Error("fixture revision lint failed");
      checkQuestionState(0);
      writeFileSync("/evidence/draft.diff", git("diff", "--", feature) + "\n", { mode: 0o600 });
      git("add", "--", feature);
      git("commit", "-qm", "Record the superseding terminology decision");
      const committed = git("show", `HEAD:${feature}`);
      const sourcePaths = verifyDraft(scenario, committed);
      if (!committed.includes(glossaryLink) || !committed.includes(conflictLink) || !committed.includes(scenario.decision!)) {
        throw new Error("the committed draft missed the superseding decision or its sources");
      }
      git("ls-files", "--error-unmatch", "--", ...sourcePaths);
      if (git("rev-parse", `${branch}^`) !== moved || git("rev-parse", `${moved}^`) !== before ||
          git("rev-parse", "main") !== defaultTip || git("status", "--porcelain")) {
        throw new Error("unexpected fixture revision history");
      }
      proof.transition = moved;
      proof.revision = git("rev-parse", branch);
    } };
  }

  const driftPath = ["decline-edit", "agreeing-shared-term"].includes(name) ? "glossary.md" : null;
  const draft = scenarioDraft(scenario);
  const head = git("rev-parse", "HEAD");
  const index = git("ls-files", "--stage");
  return { proof, rejected: false as const, draft, finish(sourcePaths: string[]) {
    if (git("rev-parse", "HEAD") !== head || git("ls-files", "--stage") !== index ||
        git("status", "--porcelain", "--untracked-files=all") !== `?? ${feature}`) {
      throw new Error("the simulated author modified data outside the feature draft");
    }
    if (gate("lint", feature).result !== "pass") throw new Error("the native draft is malformed");
    const diff = command(["git", "diff", "--no-index", "--", "/dev/null", feature], 1);
    writeFileSync("/evidence/draft.diff", diff + "\n", { mode: 0o600 });
    const unanswered = scenario.question && !scenario.answer ? 1 : 0;
    proof.unansweredQuestions = checkQuestionState(unanswered);
    git("ls-files", "--error-unmatch", "--", ...sourcePaths);
    if (!driftPath) return;
    recordFixtureReview(readFileSync(join(project, feature), "utf8"));
    const peer = "/tmp/fixture-peer";
    git("clone", "-q", "--no-local", origin, peer);
    writeFileSync(join(peer, driftPath), "The shared definition changed upstream.\n");
    git("-C", peer, "add", "--", driftPath);
    git("-C", peer, "commit", "-qm", "Change only the covered definition");
    git("-C", peer, "push", "-q", "origin", "main");
    git("fetch", "-q", "origin", "main");
    const drift = gate("fresh", feature);
    if (drift.data?.spec_review?.stale !== true || !drift.findings.some((finding) =>
        finding.code === "covered-drift" && finding.path === driftPath)) {
      throw new Error(`the reviewed fixture did not report covered drift: ${JSON.stringify(drift)}`);
    }
    proof.drift = drift;
  } };
}
