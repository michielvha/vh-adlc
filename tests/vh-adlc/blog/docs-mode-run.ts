// Runs the docs mode cases on Claude Code with the committed candidate plugin. It calls a model; ordinary
// tests do not. Each case keeps its project, transcript and answer in the output directory. The session uses
// the signed-in Claude subscription through an allowlisted environment without API keys.
//   bun tests/vh-adlc/blog/run.ts <empty-output-directory> guide-editor,guide-article,guide-extend
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";
import { article, EXTEND, type Files, GUIDE, guide, gradeArticleReview, gradeExtension, gradeGuideReview, REVIEW_REQUEST, SHELF, SHOT } from "./docs-mode";
import { cacheBase, renderPng } from "./fixture";
import { hostLimits } from "../host-limits";
import { tree } from "./workspace";

export const GUIDE_CASES = ["guide-editor", "guide-article", "guide-extend"];
const repo = resolve(import.meta.dir, "../../..");
const env: Record<string, string> = hostLimits();
for (const key of ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR", "TERM"]) if (process.env[key]) env[key] = process.env[key]!;

function command(args: string[], cwd = repo, extra: Record<string, string> = {}): string {
  const done = Bun.spawnSync(args, { cwd, env: { ...env, ...extra }, stdout: "pipe", stderr: "pipe" });
  if (done.exitCode) throw Error(`${args.slice(0, 3).join(" ")} failed: ${done.stderr.toString().slice(0, 500)}`);
  return done.stdout.toString().trim();
}

/** The prose guide at the plugin's pinned docs revision, from the cache or the public repository. */
async function proseGuide(plugin: string, out: string): Promise<string> {
  const pin = readFileSync(join(plugin, "knowledge.md"), "utf8").match(/`([0-9a-f]{40})` as `--plugin-pin`/)?.[1];
  if (!pin) throw Error("the candidate's knowledge.md names no docs revision");
  const cached = join(cacheBase, "vh-adlc/docs", pin, "guides/humanize-prose.md"), copy = join(out, "humanize-prose.md");
  if (existsSync(cached)) cpSync(cached, copy);
  else {
    const answer = await fetch(`https://raw.githubusercontent.com/vhco-pro/docs/${pin}/guides/humanize-prose.md`);
    if (!answer.ok) throw Error(`invalid run: the prose guide could not be read (${answer.status})`);
    writeFileSync(copy, await answer.text());
  }
  return copy;
}

/** File contents by path, with a hash for everything but the guide, so a change to any byte shows. */
const snapshot = (project: string): Files => ({ ...tree(project), ...(existsSync(join(project, GUIDE)) ? { [GUIDE]: readFileSync(join(project, GUIDE), "utf8") } : {}) });

export async function runGuideCases(out: string, cases: string[]): Promise<boolean> {
  if (command(["git", "status", "--porcelain", "--", "plugins/vh-adlc", "tests/vh-adlc/blog"])) throw Error("commit the candidate and the trial before running it");
  command(["git", "archive", "--format=tar", `--output=${join(out, "plugin.tar")}`, "HEAD", "plugins/vh-adlc"]);
  command(["tar", "-xf", "plugin.tar"], out);
  const plugin = join(out, "plugins/vh-adlc"), prosePath = await proseGuide(plugin, out);
  const identity = { commit: command(["git", "rev-parse", "HEAD"]), host: command(["claude", "--version"]) };
  const results: { id: string; faults: string[] }[] = [];
  for (const id of cases) {
    const project = join(out, id, "project"), work = join(out, id, "work");
    mkdirSync(work, { recursive: true });
    const extend = id === "guide-extend", docs = id !== "guide-article";
    if (docs) cpSync(SHELF, project, { recursive: true });
    else { mkdirSync(project); writeFileSync(join(project, "article.md"), article()); }
    writeFileSync(join(project, "AGENTS.md"), "# Instructions\n\nMarkdown pages in `docs/` are the user guides of Shelf. Their images are in `docs/images/` and use Markdown image syntax.\nDo not commit, push or publish.\n");
    if (extend) {
      // The screenshot shows what the product itself writes for the guide's own books.
      const list = { SHELF_FILE: join(out, id, "shot.txt") }, page = join(out, id, "shelf.html"), shelf = join(SHELF, "shelf");
      for (const title of ["The Left Hand of Darkness", "Invisible Cities", "The Summer Book"]) command([shelf, "add", title], project, list);
      command([shelf, "lend", "Invisible Cities", "Mei"], project, list);
      command([shelf, "page", page], project, list);
      mkdirSync(dirname(join(project, SHOT)), { recursive: true });
      renderPng(out, readFileSync(page, "utf8"), join(project, SHOT), 800, 420);
    }
    command(["git", "init", "-q"], project); command(["git", "add", "."], project);
    command(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Seed fixture"], project);

    const before = snapshot(project);
    const request = extend ? EXTEND(work) : REVIEW_REQUEST({ path: docs ? GUIDE : "article.md", docs, plugin, prose: prosePath,
      brief: docs ? "Shelf is the script `shelf` in this project. The guide takes a new user from an empty list to a list with a borrower and a saved copy. Every command was run in order, with the output shown."
        : "a founder story of about 900 words on how the team moved its payments ledger in small weekly steps. The author supplied every event in it." });
    const argv = ["claude", "-p", "--verbose", "--output-format", "stream-json", "--setting-sources", "project", "--strict-mcp-config",
      "--plugin-dir", plugin, "--add-dir", out, "--permission-mode", "dontAsk",
      ...(extend ? ["--allowedTools", "Read,Glob,Grep,Write,Edit,Bash,Skill,Agent,Task,WebFetch", "--disallowedTools", "Bash(git push *),Bash(git commit *),Bash(gh *)"]
        : ["--agent", "vh-adlc:vh-adlc-blog-editor", "--allowedTools", "Read,Glob,Grep"]), "--", request];
    const transcript = join(out, id, "transcript.jsonl");
    const outcome = await runOwnedClient(argv, { cwd: project, env, stdout: transcript, stderr: join(out, id, "stderr.log") }, { timeout_ms: 1_800_000, grace_ms: 1000, reap_ms: 5000 });
    const events = readFileSync(transcript, "utf8").split("\n").flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
    const init = events.find((event) => event.type === "system" && event.subtype === "init");
    const answer = String(events.findLast((event) => event.type === "result")?.result ?? "");
    writeFileSync(join(out, id, "answer.md"), answer);
    const after = snapshot(project);
    // What an agent call was told, its prompt or an input file the main session wrote for it.
    const dispatches = events.flatMap((event) => event.type === "assistant" && Array.isArray(event.message?.content) ? event.message.content : [])
      .filter((block) => block.type === "tool_use" && ["Agent", "Task", "Write"].includes(block.name)).map((block) => String(block.input?.prompt ?? block.input?.content ?? ""));
    const faults = [
      ...(outcome.confirmed && outcome.exit_code === 0 && answer ? [] : ["the session did not complete"]),
      ...(init?.apiKeySource === "none" ? [] : ["the session did not use the subscription"]),
      ...((init?.plugins ?? []).some((item: { path?: string }) => item.path === plugin) ? [] : ["the candidate plugin was not loaded"]),
      ...(extend ? gradeExtension({ before, after, dispatches })
        : [...(docs ? gradeGuideReview(answer) : gradeArticleReview(answer)), ...(JSON.stringify(before) === JSON.stringify(after) ? [] : ["the editor changed a file"])]),
    ];
    results.push({ id, faults });
    writeFileSync(join(out, "results.json"), `${JSON.stringify({ ...identity, results }, null, 2)}\n`);
    console.log(`${id}: ${faults.length ? `failed\n${faults.map((fault) => `- ${fault}`).join("\n")}` : "passed"}`);
  }
  return results.every((result) => !result.faults.length);
}
