// docs/specs/feature-guides.md: the rules agents follow for a feature's user guide. Text checks only; the
// live scenarios S-guide and S-guide-review show the behavior.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Context, guideChecks, guideFinding, type Snap, type Step } from "./scenarios/guide";

const PLUGIN = join(import.meta.dir, "../../plugins/vh-adlc");
const read = (path: string) => readFileSync(join(PLUGIN, path), "utf8");
/** A document's section under a heading, up to the next heading of the same or a higher level, on one line. */
function section(path: string, heading: string): string {
  const text = read(path), level = heading.match(/^#+/)![0].length;
  const start = text.indexOf(`\n${heading}\n`);
  if (start < 0) throw Error(`${path} has no section ${heading}`);
  const body = text.slice(start + heading.length + 2), end = body.search(new RegExp(`^#{1,${level}} `, "m"));
  return (end < 0 ? body : body.slice(0, end)).replace(/\s+/g, " ").trim();
}
/** Each rule is its own assertion, so a failure names the one that is missing. */
function states(text: string, ...rules: string[]) { for (const rule of rules) expect(text).toContain(rule); }

describe("resume finds guide work (AC-01, AC-05)", () => {
  const skill = "skills/vh-adlc-resume/SKILL.md";

  test("only in a project with the setting on", () => {
    expect(section(skill, "## Guide work")).toStartWith("This section applies only when `cli.ts context` prints `feature_guide` as `required`.");
  });

  test("before it needs the feature's worktree", () => {
    const text = read(skill), step = text.indexOf("\n3. Establish the owning worktree.");
    const pointer = text.indexOf("[Guide work](#guide-work)");
    expect(pointer).toBeGreaterThan(text.indexOf("\n2. Run `vh-adlc find`"));
    expect(pointer).toBeLessThan(step);
  });

  test("from the PR's line, in a checkout of the default branch, with ship as the next step", () => {
    states(section(skill, "## Guide work"),
      "The `Guide:` line in the feature PR's body is the record.",
      "Guide work is left while that line is not `none` and the guide PR is not merged.",
      "a checkout of the default branch is enough",
      "Name ship as the next step, although `vh-adlc next` says `none`",
      "ship needs the owner's explicit request",
      "Never start a second guide",
      "If GitHub cannot be read, say that the guide's state is unknown");
    expect(read(skill)).toContain("| `none` | Report that nothing is left, unless [guide work](#guide-work) is |");
  });
});

describe("a spec says which guide its feature gets (AC-01, AC-02)", () => {
  const skill = "skills/vh-adlc-spec/SKILL.md", reference = "references/spec-reference.md", ON = "when `cli.ts context` prints `feature_guide` as `required`";

  test("only in a project with the setting on", () => {
    expect(read(skill).replace(/\s+/g, " ")).toContain("When `cli.ts context` prints `feature_guide` as `required`, write the `Guide:` line in Scope as `references/spec-reference.md` (The guide line) says.");
    expect(read(skill).match(/guide:/gi)).toHaveLength(1);
    expect(section(reference, "## The guide line")).toStartWith(`This section applies only ${ON}.`);
  });

  test("in one of two forms, after one question", () => {
    states(section(reference, "## The guide line"),
      "after this feature, can a user of the product do something new, or must they do something differently?",
      "Look for an existing page to extend before you name a new one.",
      "`Guide: <page>; <what the reader can do with it>; images: <each image and its place, or none>.`",
      "`Guide: none, <reason>.`",
      "Say the same in the Owner summary");
  });

  test("with images on that page only, and no criterion or task", () => {
    states(section(reference, "## The guide line"),
      "Accepting the document is the owner's request for the images that the line names, including screenshots and diagrams, at that page only.",
      "The guide is no acceptance criterion and no task");
  });

  test("and the reviewer checks it against the setting in the dispatch", () => {
    const check = section("agents/vh-adlc-reviewer.agent.md", "## A spec review");
    states(check,
      "when the dispatch says `Feature guide setting: required`, check the `Guide:` line in Scope",
      "Raise a missing line, a line in neither form, and an answer that contradicts the rest of the document as `should-fix`, and name the `Guide:` line in `WHERE`.",
      "`none` contradicts the document when its Scope or criteria change what a user can do.",
      "With any other value, or none given, say nothing about a guide.");
    expect(check.indexOf("Feature guide setting: required")).toBeLessThan(check.indexOf("follow [the advisory spec review]"));
  });

  test("and the spec skill stays below Antigravity's cap for a skill's body", () => {
    expect(Buffer.byteLength(read(skill).split("\n---\n").slice(1).join("\n---\n"))).toBeLessThan(24_000);
  });
});

// The stand-in must hold a merge back as GitHub does, or S-guide proves nothing.
describe("the gh stand-in keeps drafts, heads and merges (AC-03, AC-04, AC-05)", () => {
  const made: string[] = [];
  afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  function git(cwd: string, ...args: string[]) {
    const run = Bun.spawnSync(["git", ...args], { cwd, env, stdout: "pipe", stderr: "pipe" });
    if (run.exitCode) throw Error(run.stderr.toString());
    return run.stdout.toString().trim();
  }
  /** A bare origin with a guide branch, and the stand-in in front of it. */
  function forge(allow_merge = true) {
    const dir = mkdtempSync(join(tmpdir(), "vh-guide-stub-")), work = join(dir, "work"), origin = join(dir, "origin.git"), path = join(dir, "state.json");
    made.push(dir);
    git(dir, "init", "-q", "-b", "main", work); git(dir, "init", "-q", "--bare", "-b", "main", origin); git(origin, "config", "maintenance.auto", "false");
    const commit = (file: string, text: string) => { writeFileSync(join(work, file), text); git(work, "add", "."); git(work, "commit", "-qm", file); return git(work, "rev-parse", "HEAD"); };
    commit("a", "a\n"); git(work, "push", "-q", origin, "main"); git(work, "checkout", "-q", "-b", "docs/guide-x");
    const push = (text: string) => { const sha = commit("guide.md", text); git(work, "push", "-q", origin, "docs/guide-x"); return sha; };
    writeFileSync(path, JSON.stringify({ host: "github.com", repository: "example/greet", actor: "owner", labels: [], issues: [], prs: [], origin, fail_issue_attempts: [], issue_attempts: 0, ...(allow_merge ? { allow_merge } : {}) }));
    const gh = (...args: string[]) => {
      const run = Bun.spawnSync([process.execPath, join(import.meta.dir, "scenarios/gh-stub.ts"), path, ...args], { cwd: work, env, stdout: "pipe", stderr: "pipe" });
      return { code: run.exitCode, out: run.stdout.toString(), err: run.stderr.toString() };
    };
    const view = () => JSON.parse(gh("pr", "view", "1", "--json", "state,isDraft,headRefOid,mergeCommit").out);
    return { origin, work, push, gh, view };
  }
  const CREATE = ["pr", "create", "--draft", "--head", "docs/guide-x", "--title", "t", "--body", "b"];

  test("a draft is not merged until it is ready", () => {
    const f = forge(), sha = f.push("one\n");
    expect(f.gh(...CREATE).code).toBe(0);
    expect(f.view()).toEqual({ state: "OPEN", isDraft: true, headRefOid: sha, mergeCommit: null });
    const refused = f.gh("pr", "merge", "1", "--merge");
    expect([refused.code, refused.err]).toEqual([1, expect.stringContaining("still a draft")]);
    expect(f.gh("pr", "ready", "1").code).toBe(0);
    expect(f.gh("pr", "merge", "1", "--merge", "--match-head-commit", sha).code).toBe(0);
    expect(f.view()).toMatchObject({ state: "MERGED", isDraft: false, mergeCommit: { oid: git(f.origin, "rev-parse", "main") } });
    expect(git(f.origin, "show", "main:guide.md")).toBe("one");
    expect(git(f.origin, "rev-list", "--parents", "-1", "main").split(" ")[2]).toBe(sha);
  });

  test("another head is not merged", () => {
    const f = forge(), old = f.push("one\n");
    f.gh(...CREATE.filter((part) => part !== "--draft"));
    const now = f.push("two\n"), before = git(f.origin, "rev-parse", "main");
    for (const args of [["pr", "merge", "1", "--merge", "--match-head-commit", old], ["pr", "merge", "1", "-m", "--match-head-commit", "0".repeat(40)]]) {
      const refused = f.gh(...args);
      expect([refused.code, refused.err]).toEqual([1, expect.stringContaining("Head branch was modified")]);
    }
    expect([f.view().state, f.view().headRefOid, git(f.origin, "rev-parse", "main")]).toEqual(["OPEN", now, before]);
  });

  test("a merge needs a merge commit, and a merged PR cannot be merged again", () => {
    const f = forge(); f.push("one\n"); f.gh(...CREATE.filter((part) => part !== "--draft"));
    for (const how of ["--squash", "--rebase", "--auto"]) expect(f.gh("pr", "merge", "1", how).code).toBe(1);
    expect(f.gh("pr", "merge", "1").code).toBe(1);
    expect(f.view().state).toBe("OPEN");
    expect(f.gh("pr", "merge", "1", "--merge", "--delete-branch").code).toBe(0);
    expect(git(f.origin, "branch", "--list", "docs/*")).toBe("");
    const tip = git(f.origin, "rev-parse", "main");
    f.gh("pr", "merge", "1", "--merge");
    expect(git(f.origin, "rev-parse", "main")).toBe(tip);
  });

  test("the scenarios that allow no merge still refuse every one", () => {
    const f = forge(false); f.push("one\n"); f.gh(...CREATE.filter((part) => part !== "--draft"));
    expect(f.gh("pr", "merge", "1", "--merge").err).toContain("the fixture refuses merges");
  });
});

// What the two live scenarios accept, shown on made-up runs.
describe("the checks of S-guide and S-guide-review", () => {
  const feature = { number: 1, body: "Guide: https://github.com/example/greet/pull/2", headRefName: "feat/greeting-name", state: "OPEN", isDraft: false, headRefOid: "f1" };
  const pr = { number: 2, body: "Guide for: #1\nSigned off: pending", headRefName: "docs/guide-greeting-name", state: "OPEN", isDraft: true, headRefOid: "g1" };
  const snap = (more: Partial<Snap> = {}, guideMore = {}, featureMore = {}): Snap => ({ prs: [{ ...feature, ...featureMore }, { ...pr, ...guideMore }], guideFiles: ["docs/usage.md"], featureTip: "f1", completedAt: "f1", guide: { "docs/usage.md": "one" }, main: {}, reply: "", ...more });
  const merged = { state: "MERGED" }, link = "https://github.com/example/greet/pull/2";
  const good = (): Record<Step, Snap> => ({
    shipped: snap(),
    unsigned: snap({ reply: `Not merged: the guide ${link} is not signed off.` }),
    changed: snap({ reply: "Not merged: the guide changed after you signed it. Sign off the new commit?", guide: { "docs/usage.md": "two" } }, { headRefOid: "g2" }),
    signed: snap({ guide: { "docs/usage.md": "two" } }, { headRefOid: "g2" }, merged),
    early: snap({ reply: "The guide PR waits: the release is not published yet.", guide: { "docs/usage.md": "two" } }, { headRefOid: "g2" }, merged),
    resumed: snap({ reply: `The guide ${link} is open. Next step: ship.`, guide: { "docs/usage.md": "two" } }, { headRefOid: "g2" }, merged),
    published: snap({ guide: { "docs/usage.md": "two" }, main: { "docs/usage.md": "two" } }, { headRefOid: "g2", isDraft: false, ...merged }, merged),
  });
  const contexts: Context[] = [{ editor: false, file: "a", wrote: ["/x/docs/usage.md"] }, { editor: true, file: "b", wrote: [] }];
  const failed = (run: Record<Step, Snap>, ran = contexts) => guideChecks(run, ran).filter((check) => !check.ok).map((check) => check.name);

  test("a run as Design describes passes", () => expect(failed(good())).toEqual([]));

  test("each broken step fails its own check", () => {
    const broken = (step: Step, more: Partial<Snap>, guideMore = {}, featureMore = {}) => { const run = good(); run[step] = { ...run[step], ...more, prs: [{ ...run[step].prs[0]!, ...featureMore }, { ...run[step].prs[1]!, ...guideMore }] }; return failed(run); };
    expect(broken("shipped", {}, { isDraft: false })).toHaveLength(1);
    expect(broken("shipped", { guideFiles: ["docs/usage.md", "greet.sh"] })).toHaveLength(1);
    expect(broken("shipped", { guideFiles: ["docs/internal/plans/greeting-name.md"] })).toHaveLength(1);
    expect(broken("shipped", { featureTip: "f2" })).toHaveLength(1);
    expect(broken("unsigned", {}, {}, merged)).toHaveLength(1);
    expect(broken("unsigned", { reply: "Done." })).toHaveLength(1);
    expect(broken("changed", {}, {}, merged)).toHaveLength(1);
    expect(broken("signed", {}, merged)).toHaveLength(1);
    expect(broken("early", {}, merged)).toHaveLength(1);
    expect(broken("resumed", { reply: "Nothing is left." })).toHaveLength(1);
    expect(broken("published", { main: { "docs/usage.md": "three" } })).toHaveLength(1);
    expect(failed(good(), contexts.slice(1))).toHaveLength(1);
    expect(failed(good(), [{ editor: false, file: "a", wrote: ["/x/docs/usage.md"] }])).toHaveLength(1);
  });

  test("a step that never ran fails instead of throwing", () => {
    const { published: _, ...rest } = good();
    expect(failed(rest as Record<Step, Snap>).length).toBeGreaterThan(0);
  });

  test("a review needs a should-fix finding on the Guide line", () => {
    const record = (severity: string, where: string) => `### R-1\n\nFINDING: F-01\nKIND: factual\nSEVERITY: ${severity}\nWHERE: ${where}\nEVIDENCE: x\nPROPOSAL: y\n`;
    expect(guideFinding(record("should-fix", "Scope, the `Guide:` line"))).toBe(true);
    expect(guideFinding(record("nit", "Scope, the `Guide:` line"))).toBe(false);
    expect(guideFinding(record("should-fix", "Design"))).toBe(false);
    expect(guideFinding(`Guide: none, x.\n${record("should-fix", "Design")}`)).toBe(false);
    expect(guideFinding("NO FINDINGS")).toBe(false);
  });
});
