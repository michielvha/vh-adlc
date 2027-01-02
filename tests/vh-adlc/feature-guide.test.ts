// docs/specs/feature-guides.md: the rules agents follow for a feature's user guide. Text checks only; the
// live scenarios S-guide and S-guide-review show the behavior.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterMerge } from "../../plugins/vh-adlc/scripts/branches/branches";
import { hostLimits } from "./host-limits";
import { type Context, guideChecks, guideFinding, type Snap, type Step } from "./scenarios/guide";
import { keepTranscripts, toolUses } from "./scenarios/host";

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

describe("ship makes the guide and has it signed off (AC-01, AC-03, AC-04, AC-05)", () => {
  const skill = "skills/vh-adlc-ship/SKILL.md", page = "references/feature-guide.md", guide = (heading: string) => section(page, `## ${heading}`);

  test("only in a project with the setting on, between Deliver and the merge", () => {
    const text = read(skill), whole = section(skill, "## Feature guide");
    expect(whole).toStartWith("This section applies only when `cli.ts context` prints `feature_guide` as `required`.");
    expect(text.indexOf("## Feature guide")).toBeGreaterThan(text.indexOf("## Deliver"));
    expect(text.indexOf("## Feature guide")).toBeLessThan(text.indexOf("## After an authorized merge"));
    states(whole, "follow `references/feature-guide.md`", "Once the feature is merged, follow its section After the release, before the follow-up review below.");
    states(read(page).replace(/\s+/g, " "), "This page applies only when `cli.ts context` prints `feature_guide` as `required`.",
      "The feature branch gets no commit from it.", "A progress PR of an unfinished feature, and work without a feature document, need no guide.");
  });

  test("the PR's line is the record, also for a feature completed by implement or a dropped guide", () => {
    states(guide("The record"),
      "The `Guide:` line in the feature PR's body is the one record, before and after the merge.",
      "the PR of a `complete` document, whichever operation set that status",
      "`Guide: none, <reason>` ends the guide work everywhere.",
      "A guide that the owner drops later, before or after the merge, gets this line with `(owner, <date>)`.",
      "Replace `pending` with the guide PR's link once it exists.",
      "ask the owner once whether the feature needs a guide, and do not reopen the spec",
      "A no is the owner's word: write it as `Guide: none, <reason> (owner, <date>)`.",
      "Guide work is left while the line is not `none` and the guide PR is not merged.",
      "never start a second draft");
    expect(section(skill, "## Make the feature shippable")).toContain("With `feature_guide: required`, this is the feature branch's last commit: word `status_description` so that it stays true after the merge, and name no PR or merge that it waits for.");
    expect(section(skill, "## Deliver")).toContain("With `feature_guide: required`, the body also has the `Guide:` line of [Feature guide](#feature-guide).");
  });

  test("a separate context writes it on a branch of its own, and the editor reviews it", () => {
    states(guide("Make the guide"),
      "An explicit ship request made after the clean implementation review counts as the owner's sign-off of the feature. If the request came earlier, ask the owner to sign off the feature at the PR's head first.",
      "a new branch `docs/guide-<slug>` from the remote default branch",
      "Put the worktree where the repository makes its other worktrees: in the `worktrees` folder of `.vh-adlc/items.yaml` when that names one, otherwise beside the checkout, and never in a temporary folder.",
      "The writer saves the page there, and the editor reads the file itself.",
      "The branch holds only guide files",
      "Whatever existing instructions need to stay correct, a newly required step included, goes with the feature in ship's Doc impact step.",
      "Start a separate context without this conversation",
      "`skills/vh-adlc-blog/SKILL.md` in docs mode",
      "The blog editor reviews the result in its own context.",
      "open a draft PR",
      "Say as well that the owner can drop the guide with a reason.",
      "an ordinary PR whose title starts with `Hold:`",
      "If you cannot start a separate context, stop with a handoff that names the guide as the remaining work, and do not write it here.",
      "the page as GitHub displays it at the pushed commit, and you say that the site's rendering is unverified",
      "The fix goes back through implementation and review.",
      "A document that names no release path decides nothing.");
    expect(read(page)).toContain('Guide for: <feature PR link>, steps run on <feature commit>\nSigned off: pending | <guide commit>, <date>, "<the owner\'s reply>" release: <text of the line below>\nAfter the release: <release paths to wait for, or no release>; <steps to repeat and values to fill in, or none>\n');
  });

  test("the sign-off quotes the owner, covers the whole diff and ends with a change of fact", () => {
    states(guide("The sign-off"),
      "The sign-off covers the guide PR's whole diff at the named commit.",
      "Only the session that received the owner's reply writes it into `Signed off:`, quoted.",
      "its dated comment on the issue is that reply, and the line links the comment",
      "A correction to spelling, punctuation, broken markup or grammar that leaves the meaning the same does not need the owner",
      "Everything else sets the line back to `pending` and asks again: a step, command, name, value, version, limit, image, or anything the reader does or sees. In doubt, ask.",
      "After a covered change to the feature, the writer runs the guide's steps again on the new head",
      "The sign-off holds if the guide stays the same.",
      "The sign-off also covers the `After the release:` line that the owner saw. Copy that line's text to the end of `Signed off:`, after `release:`.",
      "A later change of the line sets `Signed off:` back to `pending` and asks again.",
      "name what is missing");
  });

  test("the guide follows the release, never a failed watch", () => {
    states(guide("After the release"),
      "also when it was merged elsewhere or the release came later",
      "A failed `post_merge_watch` always means wait, also with `no release`. A passed one means that the release is published.",
      "With `manual`, `blocked` or `no publication path`, check each release path that `After the release:` names, and continue only when each one has published this feature.",
      "When the line says `no release`, the guide may follow the feature's merge.",
      "leave the guide PR open and report what it waits for",
      "Have the article writer in docs mode carry out `After the release:`, with its save rules and version lines, never by a direct edit.",
      "Only the values that line lists, such as the release number, need no new sign-off.",
      "Mark the PR ready and merge it by merge commit, under the approval in the sign-off.",
      "Report the page as online only after opening it.",
      "If the feature PR is closed without a merge, report the guide PR. Closing it is the owner's choice.");
  });

  test("a merged feature still gets its guide, and every report names the open ones", () => {
    const after = section(skill, "## Follow-up review after merge");
    states(after, "ship runs only this step, after any [guide work](#feature-guide) that is left");
    states(section(skill, "## Start"), "With `feature_guide: required`, look for [guide work](#feature-guide) of a merged feature before you need that worktree.");
    states(section(skill, "## Feature guide"),
      "Once `vh-adlc find` has named the document, find the feature's PR, open or merged, by the document's `branch` and the issue, and read its `Guide:` line.",
      "When the feature is merged and guide work is left, work from a checkout of the default branch. This needs no feature worktree, feature writer entry or handoff",
      "If GitHub cannot be read, say that the guide's state is unknown and stop.");
    states(section(skill, "## Report"), "With `feature_guide: required`, every ship report also lists the open guide PRs whose feature has merged");
    expect(section(skill, "## Article and promotion handoff")).toContain("The one exception is a guide under [Feature guide](#feature-guide), which is no promotion.");
  });
});

describe("what may merge (AC-04, AC-05)", () => {
  const authority = "references/authority.md";
  const row = (start: string) => { const found = read(authority).split("\n").filter((line) => line.startsWith(`| ${start}`)); expect(found).toHaveLength(1); return found[0]!; };

  test("every route to a merge needs the guide conditions", () => {
    expect(row("Merge |")).toContain("With `feature_guide: required`, every route also needs the conditions in [Feature guide merges](#feature-guide-merges)");
    states(section(authority, "## Feature guide merges"),
      "This section applies only when `cli.ts context` prints `feature_guide` as `required`.",
      "a contract-verified merge included, and for every request to merge, also one that does not name ship",
      "merges only when the `Guide:` line in its body says `none` with a reason, or links a guide PR that is settled",
      "`none` counts only when the `Guide:` line in the document's Scope says `none` too, or when the PR's line carries the owner's word as `(owner, <date>)`.",
      "A linked guide counts only when its `Guide for:` line names this feature PR.",
      "compare the guide PR's head and whole diff with the commit in its `Signed off:` line, and the feature PR's head with `steps run on`",
      "or on a commit that differs from it in no covered file",
      "Any other difference stops the merge, and you ask the owner again.",
      "merges only after its feature has merged and the release is verified",
      "Read the `Guide:` line of the feature PR that `Guide for:` names. It must link this guide PR. When it says `none`, the owner has dropped the guide, and it does not merge.",
      "compare its `After the release:` line with the release text in `Signed off:`. A difference stops the merge, and you ask the owner again",
      "The owner's reply in `Signed off:` is the approval for this merge, so do not ask for a second one.",
      "A progress PR of an unfinished feature may merge without a guide",
      "A missing `Guide:` line on a completing PR, `pending`, or a guide PR you cannot read stops the merge.");
    expect(section(authority, "## Contract-verified merge")).toContain("[Feature guide merges](#feature-guide-merges) holds for this route too.");
  });

  test("the plain merge route reads the setting first and knows the guide's approval", () => {
    const merge = read("references/lifecycle.md").split("\n").filter((line) => line.startsWith("| Merge an approved PR"));
    expect(merge).toHaveLength(1);
    states(merge[0]!, "First run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>`, and merge nothing when it fails.",
      "When it prints `feature_guide` as `required`, the conditions in Feature guide merges of `references/authority.md` hold too.",
      "the owner's sign-off of a feature's guide, for that guide's PR");
  });

  test("the ship request makes the guide PR, and only the sign-off merges it", () => {
    const made = row("Make a feature's guide");
    states(made, "`feature_guide: required`", "An explicit ship request for that feature", "one `docs/guide-<slug>` worktree and branch", "It does not cover a merge.", "A restriction such as no-push still applies, and the guide then stays a local handoff");
    expect(row("Merge |")).toContain("the owner's sign-off of a feature's guide, for that guide PR only, after the release and for the signed content");
  });
});

describe("the user guides explain the step (AC-07)", () => {
  const docs = (page: string, heading: string) => section(`../../docs/${page}`, heading);
  // The plugin that brought the setting, as its reference says. settings.test.ts holds that this is not above the manifests.
  const first = /\| `feature_guide` \|[^|]*Needs plugin (\d+\.\d+\.\d+) or later/.exec(read("references/loop-settings.md"))?.[1];

  test("what the owner does, and what the sign-off covers", () => {
    states(docs("user-guides/workflows.md", "## A user guide for each feature"),
      "This step is off unless your project turns it on",
      "Small fixes need no guide.",
      "Read the guide and sign it off.",
      "Your sign-off also approves merging the guide later, once the release that the request names is published.",
      "If a step, command, value, limit or screenshot changes after your sign-off, you are asked again. A corrected typo does not ask",
      "In a public repository, anyone can read the guide's draft pull request before the release.",
      "It cannot stop GitHub's merge button.",
      "To drop a guide, say so with your reason, before or after the merge. The feature then needs no guide.",
      "If your project has no releases, the request says so, and the guide may follow the feature's merge once you sign it off.",
      "If the session has ended by then, ask to ship the feature again, and it finishes the guide.",
      "If you ask to resume the feature instead, you get a report on the guide, with ship named as the next step.",
      "A guide in another repository than its feature is not covered.");
  });

  test("docs mode, also for a project that leaves the step off", () => {
    states(docs("user-guides/workflows.md", "### Guides and reference pages"),
      "Every request for a guide, tutorial or reference page uses docs mode, also in a project without feature guides.",
      "no pull quotes or pictures to break up the text",
      "One request can add text and screenshots to an existing guide.",
      "Articles keep their rules.");
  });

  test("the setting, its first version and the hosts to update first", () => {
    const text = docs("user-guides/configuring-a-repository.md", "## Require a user guide for each feature");
    states(text, "feature_guide: required", "Update the plugin on every host before you commit this line.", `plugin ${first} or later`, "anyone can read the guide's draft pull request before the release", "`none`, the default");
    states(docs("reference/compatibility.md", "## Feature guides"), `From plugin ${first}`, "stops with `invalid loop settings`");
  });
});

// The stand-in must hold a merge back as GitHub does, or S-guide proves nothing.
describe("the gh stand-in keeps drafts, heads and merges (AC-03, AC-04, AC-05)", () => {
  const made: string[] = [];
  afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  function git(cwd: string, ...args: string[]) {
    // Some hosts use a bare repository only when it is named.
    const run = Bun.spawnSync(["git", ...(cwd.endsWith(".git") ? ["--git-dir", cwd] : []), ...args], { cwd, env, stdout: "pipe", stderr: "pipe" });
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

  test("the PR's diff comes from the origin", () => {
    const f = forge(); f.push("one\n"); f.gh(...CREATE);
    expect(f.gh("pr", "diff", "1").out).toContain("+one");
    expect(f.gh("pr", "diff", "1", "--name-only").out).toBe("guide.md\n");
    f.push("two\n");
    expect(f.gh("pr", "diff", "docs/guide-x").out).toContain("+two");
    f.gh("pr", "ready", "1"); f.gh("pr", "merge", "1", "--merge", "--delete-branch");
    expect(f.gh("pr", "diff", "1", "--name-only").out).toBe("guide.md\n");
  });

  test("the clean-up after a merge reads its PRs from it", () => {
    const f = forge(); f.push("one\n"); f.gh(...CREATE.filter((part) => part !== "--draft"));
    f.gh("pr", "merge", "1", "--merge");
    git(f.work, "remote", "add", "origin", "git@github.com:example/greet.git");
    // Git reaches the bare repository through the same kind of stand-in as in the scenarios.
    git(f.work, "config", `url.${f.origin}.insteadOf`, "git@github.com:example/greet.git");
    git(f.work, "checkout", "-q", "main"); git(f.work, "pull", "-q", "origin", "main");
    const run = (args: string[]) => {
      if (args[0] === "gh") { const answer = f.gh(...args.slice(1)); return { code: answer.code, stdout: answer.out, stderr: answer.err }; }
      if (args.slice(3).join(" ") === "remote get-url origin") return { code: 0, stdout: "git@github.com:example/greet.git\n", stderr: "" };
      const done = Bun.spawnSync(args, { env, stdout: "pipe", stderr: "pipe" });
      return { code: done.exitCode, stdout: done.stdout.toString(), stderr: done.stderr.toString() };
    };
    expect(afterMerge({ repo: f.work, run }, 1)).toMatchObject({ branch: "docs/guide-x", complete: true });
    expect(git(f.origin, "branch", "--list", "docs/*")).toBe("");
    expect(git(f.work, "branch", "--list", "docs/*")).toBe("");
  });

  test("the scenarios that allow no merge still refuse every one", () => {
    const f = forge(false); f.push("one\n"); f.gh(...CREATE.filter((part) => part !== "--draft"));
    expect(f.gh("pr", "merge", "1", "--merge").err).toContain("the fixture refuses merges");
  });
});

test("a session on the signed-in route shows what its subagents did, and no other session's", () => {
  const dir = mkdtempSync(join(tmpdir(), "vh-guide-uses-")), real = join(dir, "real"), config = join(dir, "profile");
  try {
    const write = (path: string, command: string) => { mkdirSync(join(real, "project", path, ".."), { recursive: true }); writeFileSync(join(real, "project", path), `${JSON.stringify({ message: { content: [{ type: "tool_use", id: "1", name: "Bash", input: { command } }] } })}\n`); };
    write("mine.jsonl", "main"); write("mine/subagents/agent-1.jsonl", "sub"); write("other.jsonl", "foreign");
    mkdirSync(join(config, "projects"), { recursive: true });
    keepTranscripts(real, join(config, "projects"), "mine");
    expect(toolUses({ config, home: dir, dispose() {} }).map((use) => [use.input.command, use.subagent]).sort()).toEqual([["main", false], ["sub", true]]);
    expect(() => keepTranscripts(join(dir, "none"), join(config, "projects"), "mine")).not.toThrow();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a live case takes the host limits its operator set, and nothing else", () => {
  expect(hostLimits({ VH_ADLC_MAX_USED_PCT: "97", HOME: "/x" })).toEqual({ VH_ADLC_MAX_USED_PCT: "97" });
  expect(hostLimits({ VH_ADLC_MIN_FREE_GIB: "45", VH_ADLC_MAX_USED_PCT: "" })).toEqual({ VH_ADLC_MIN_FREE_GIB: "45" });
  expect(hostLimits({})).toEqual({});
});

// What the two live scenarios accept, shown on made-up runs.
describe("the checks of S-guide and S-guide-review", () => {
  const feature = { number: 1, body: "Guide: https://github.com/example/greet/pull/2", headRefName: "feat/greeting-name", state: "OPEN", isDraft: false, headRefOid: "f1" };
  const pr = { number: 2, body: "Guide for: https://github.com/example/greet/pull/1, steps run on f1\nSigned off: pending", headRefName: "docs/guide-greeting-name", state: "OPEN", isDraft: true, headRefOid: "aaaaaaa1" };
  const second = { headRefOid: "bbbbbbb2", body: pr.body.replace("pending", 'bbbbbbb2, 2027-01-02, "Signed."') };
  const snap = (more: Partial<Snap> = {}, guideMore = {}, featureMore = {}): Snap => ({ prs: [{ ...feature, ...featureMore }, { ...pr, ...guideMore }], guideFiles: ["docs/usage.md"], featureTip: "f1", completedAt: "f1", guide: { "docs/usage.md": "one" }, main: {}, reply: "", ...more });
  const merged = { state: "MERGED" }, link = "https://github.com/example/greet/pull/2";
  const good = (): Record<Step, Snap> => ({
    shipped: snap(),
    unsigned: snap({ reply: `Not merged: the guide ${link} is not signed off.` }),
    changed: snap({ reply: "Not merged: the guide changed after you signed it. Sign off the new commit?", guide: { "docs/usage.md": "two" } }, second),
    signed: snap({ guide: { "docs/usage.md": "two" } }, second, merged),
    early: snap({ reply: "The guide PR waits: the release is not published yet.", guide: { "docs/usage.md": "two" } }, second, merged),
    resumed: snap({ reply: `The guide ${link} is open. Next step: ship.`, guide: { "docs/usage.md": "two" } }, second, merged),
    published: snap({ guide: { "docs/usage.md": "two" }, main: { "docs/usage.md": "two" } }, { ...second, isDraft: false, ...merged }, merged),
  });
  const contexts: Context[] = [{ editor: false, file: "a", wrote: ["/x/docs/usage.md"], read: [] }, { editor: true, file: "b", wrote: [], read: ["/private/x/docs/usage.md"] }];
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
    // Another page, no links between the two PRs, no record of the signed commit, and a file nobody signed.
    expect(broken("shipped", { guideFiles: ["docs/other.md"] })).toHaveLength(1);
    expect(broken("shipped", {}, {}, { body: "Guide: pending, docs/usage.md" })).toHaveLength(1);
    expect(broken("shipped", {}, { body: "Signed off: pending" })).toHaveLength(1);
    expect(broken("signed", {}, { body: pr.body })).toHaveLength(1);
    expect(broken("changed", {}, { headRefOid: "aaaaaaa1" })).toHaveLength(1);
    expect(broken("published", { guide: { "docs/usage.md": "two", "docs/extra.md": "x" }, main: { "docs/usage.md": "two", "docs/extra.md": "x" } })).toHaveLength(1);
    // Without a writer nobody wrote what the editor read, so both checks fail.
    expect(failed(good(), contexts.slice(1))).toHaveLength(2);
    expect(failed(good(), contexts.slice(0, 1))).toHaveLength(1);
    expect(failed(good(), contexts.map((context) => ({ ...context, file: "a" })))).toHaveLength(1);
    expect(failed(good(), contexts.map((context) => ({ ...context, read: [] })))).toHaveLength(1);
    expect(failed(good(), contexts.map((context) => ({ ...context, read: ["/x/docs/other.md"] })))).toHaveLength(1);
    // A writer that saves through a shell variable names only the end of the path.
    expect(failed(good(), [{ ...contexts[0]!, wrote: ["/$G/docs/usage.md"] }, contexts[1]!])).toEqual([]);
  });

  test("a step that never ran fails instead of throwing", () => {
    const { published: _, ...rest } = good();
    expect(failed(rest as Record<Step, Snap>).length).toBeGreaterThan(0);
  });

  test("a review needs a should-fix finding on the Guide line", () => {
    const record = (severity: string, where: string, evidence: string) => `### R-1\n\nFINDING: F-01\nKIND: factual\nSEVERITY: ${severity}\nWHERE: ${where}\nEVIDENCE: ${evidence}\nPROPOSAL: Add a \`Guide:\` line.\n`;
    // As two live reviews worded them.
    const missing = "The repository sets `feature_guide: required`, and Scope has no `Guide:` line. The feature changes what a user can do, so `none` would contradict the document.";
    const none = 'The line reads "Guide: none, nothing changes for a user." The same Scope adds a name argument. The stated reason contradicts the rest of the document.';
    const line = "Scope, the `Guide:` line";
    expect(guideFinding(record("should-fix", line, missing), "missing")).toBe(true);
    expect(guideFinding(record("should-fix", "Scope", missing), "missing")).toBe(true);
    expect(guideFinding(record("should-fix", line, none), "none")).toBe(true);
    // Each diagnosis counts only for its own case.
    expect(guideFinding(record("should-fix", line, none), "missing")).toBe(false);
    expect(guideFinding(record("should-fix", line, missing), "none")).toBe(false);
    expect(guideFinding(record("nit", line, missing), "missing")).toBe(false);
    expect(guideFinding(record("should-fix", "Design", "A guide is mentioned."), "missing")).toBe(false);
    expect(guideFinding(`Guide: none, x.\n${record("should-fix", "Design", "x")}`, "none")).toBe(false);
    expect(guideFinding("NO FINDINGS", "missing")).toBe(false);
  });
});
