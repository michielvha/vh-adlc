// The loop entry: route lookup and a command-route review run end to end through the CLI.
import { afterAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { FEATURE_BODY } from "../feature-document";
import { pagesStub } from "./pages-stub";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const CLI = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");
const made: string[] = [];
const STUB = pagesStub();
made.push(STUB.dir);
afterAll(() => { for (const dir of made) { Bun.spawnSync(["chmod", "-R", "u+w", dir]); rmSync(dir, { recursive: true, force: true }); } });

function git(root: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" } });
  if (run.exitCode !== 0) throw Error(run.stderr.toString());
  return run.stdout.toString().trim();
}
function repo(files: Record<string, string>) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-")));
  made.push(root);
  for (const [path, text] of Object.entries({ "docs/specs/f.md": "# F\n", ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text);
  }
  git(root, "init", "-q", "-b", "main"); git(root, "config", "user.name", "t"); git(root, "config", "user.email", "t@example.invalid"); git(root, "add", "-A"); git(root, "commit", "-q", "-m", "f");
  return { root, commit: git(root, "rev-parse", "HEAD") };
}
function cli(...args: string[]) { return cliWith({}, ...args); }
function cliWith(env: Record<string, string>, ...args: string[]) {
  const run = Bun.spawnSync([process.execPath, CLI, ...args], { stdout: "pipe", stderr: "pipe", env: { ...process.env, XDG_CONFIG_HOME: join(tmpdir(), "vh-loop-cli-no-override"), ...env }, timeout: 60_000 });
  const json = JSON.parse(run.stdout.toString() || "{}");
  if (json.records_file) made.push(dirname(json.records_file));
  return { code: run.exitCode, json };
}

describe("route", () => {
  test("without settings every operation runs on the host default", () => {
    const { root } = repo({});
    expect(cli("route", "--repo", root, "--operation", "implement").json).toEqual({ role: "implementer", route: "host" });
  });
  test("a per-user override written for another repository's command route leaves an unconfigured repository on the host default", () => {
    const { root } = repo({});
    const config = mkdtempSync(join(tmpdir(), "vh-loop-cli-override-"));
    mkdirSync(join(config, "vh-adlc"), { recursive: true });
    writeFileSync(join(config, "vh-adlc", "loop.local.yaml"), "schema_version: 1\nroles:\n  spec_reviewer:\n    executable: /opt/codex/bin/codex\n");
    const run = Bun.spawnSync([process.execPath, CLI, "route", "--repo", root, "--operation", "spec review"], { stdout: "pipe", stderr: "pipe", env: { ...process.env, XDG_CONFIG_HOME: config }, timeout: 60_000 });
    rmSync(config, { recursive: true, force: true });
    expect([run.exitCode, run.stderr.toString()]).toEqual([0, ""]);
    expect(JSON.parse(run.stdout.toString())).toEqual({ role: "spec_reviewer", route: "host" });
  });
});

describe("review", () => {
  test("a host route prints the route and runs nothing", () => {
    const { root, commit } = repo({});
    const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
    expect(run).toEqual({ code: 0, json: { status: "host", role: "spec_reviewer", route: "host" } });
  });

  test("a command route runs the reviewer with the dispatch identity and returns a ready outcome", () => {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-stub-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh");
    writeFileSync(stub, `#!/bin/bash\nprompt="$2"\ncommit=$(grep -o 'Commit: [0-9a-f]*' <<<"$prompt" | cut -d' ' -f2)\ngrep -q 'TARGET line' <<<"$prompt" || exit 9\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });
    const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
    expect(run.code).toBe(0);
    expect(run.json).toMatchObject({ role: "spec_reviewer", status: "ready", model: "gpt-6.1-sol", target: commit, records: "NO FINDINGS\n" });
    // review check compares the document with this file, which the command wrote and not the agent that stores the review.
    expect(readFileSync(run.json.records_file, "utf8")).toBe(run.json.records);
    expect(run.json.records_sha256).toBe(createHash("sha256").update("NO FINDINGS\n").digest("hex"));
    expect(statSync(run.json.records_file).mode & 0o777).toBe(0o400);
  });

  test("a failed write leaves no directory behind", async () => {
    const { savedRecords } = await import("../../../plugins/vh-adlc/scripts/loop/cli");
    let file = "";
    expect(savedRecords("NO FINDINGS\n", path => { file = path; throw Error("no space left on device"); })).toEqual({ records_file_error: expect.stringContaining("no space left") });
    expect([file !== "", existsSync(dirname(file))]).toEqual([true, false]);
  });

  test("records that cannot be saved to a file are reported without losing the review", async () => {
    const { savedRecords } = await import("../../../plugins/vh-adlc/scripts/loop/cli");
    const before = process.env.TMPDIR;
    process.env.TMPDIR = join(tmpdir(), "vh-loop-cli-no-such-directory");
    try { expect(savedRecords("NO FINDINGS\n")).toEqual({ records_file_error: expect.stringContaining("could not be saved") }); }
    finally { if (before === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = before; }
  });
});

test("a review of a repository whose HEAD is missing is pending for a retry, not an error", () => {
  const { root, commit } = repo({});
  rmSync(join(root, ".git/HEAD"));
  const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
    "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
  expect([run.code, run.json.status]).toEqual([3, "pending"]);
  expect(run.json.reason).toContain("Git metadata can't be read");
});

describe("review pages", () => {
  function reviewer() {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-pages-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh"), ran = join(stubDir, "ran");
    writeFileSync(stub, `#!/bin/bash\ntouch ${ran}\nprompt="$2"; commit=$(grep -o 'Commit: [0-9a-f]*' <<<"$prompt" | cut -d' ' -f2)\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    return { stub, ran };
  }
  const routed = (stub: string) => ({ "AGENTS.md": "For tests, read conventions/frontend-testing.md and guides/humanize-prose.md.\n",
    ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });

  test("every page the repository routes is cached before the reviewer starts", () => {
    const { stub } = reviewer(), pages = pagesStub("abc");
    made.push(pages.dir);
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    expect(run.json).toMatchObject({ status: "ready" });
    // AGENTS.md at the docs revision too: after a merge moves the pin, it is not cached yet, and it routes further pages.
    for (const page of ["AGENTS.md", "conventions/feature-documents.md", "conventions/frontend-testing.md", "guides/humanize-prose.md"])
      expect([page, existsSync(join(pages.cache, "vh-adlc", "docs", "abc", page))]).toEqual([page, true]);
  });

  test("a docs revision whose AGENTS.md routes through README.md has README.md and the pages it links cached before the reviewer starts", () => {
    const { stub, ran } = reviewer();
    const pages = pagesStub("abc", { pages: {
      "AGENTS.md": "1. Read [README.md](README.md) and follow its task route.\n",
      "README.md": "For Go, read [Go](conventions/go.md) and the [example](examples/static/README.md#setup). See [the site](https://example.com/x.md).\n" } });
    made.push(pages.dir);
    const { root, commit } = repo({ ...routed(stub), "AGENTS.md": "Specs live in [docs/specs](docs/specs/f.md). Read conventions/testing.md.\n" });
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    for (const page of ["AGENTS.md", "README.md", "conventions/feature-documents.md", "conventions/go.md", "conventions/testing.md", "examples/static/README.md"])
      expect([page, existsSync(join(pages.cache, "vh-adlc", "docs", "abc", page))]).toEqual([page, true]);
    // A link in the reviewed repository's own AGENTS.md names that repository's file, and a URL is not a docs page.
    const requested = readFileSync(pages.log, "utf8");
    expect(requested).not.toContain("docs/specs/f.md");
    expect(requested).not.toContain("example.com");
    expect(run.json).toMatchObject({ status: "ready" });
    expect(existsSync(ran)).toBe(true);
  });

  test("a routed page that cannot be cached leaves the review pending without starting the reviewer", () => {
    const { stub, ran } = reviewer(), pages = pagesStub("abc", { fail: true });
    made.push(pages.dir);
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    expect([run.code, run.json.status]).toEqual([3, "pending"]);
    expect(run.json.reason).toContain("conventions/frontend-testing.md");
    expect(existsSync(ran)).toBe(false);
  });

  test("a routed page that is present in the cache but cannot be read leaves the review pending without starting the reviewer", () => {
    const { stub, ran } = reviewer(), pages = pagesStub("abc");
    made.push(pages.dir);
    mkdirSync(join(pages.cache, "vh-adlc", "docs", "abc", "conventions/feature-documents.md"), { recursive: true });
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    expect([run.code, run.json.status]).toEqual([3, "pending"]);
    expect(run.json.reason).toContain("could not be cached: conventions/feature-documents.md");
    expect(existsSync(ran)).toBe(false);
  });

  test("the review command tells the reviewer the exact path to read first and rejects its claim that the page is missing", () => {
    const { stub } = reviewer(), pages = pagesStub("abc"), seen = join(dirname(stub), "prompt.txt");
    made.push(pages.dir);
    writeFileSync(stub, `#!/bin/bash\nprintf '%s' "$2" > ${seen}\necho 'PAGE NOT CACHED: conventions/feature-documents.md'\n`);
    const { root, commit } = repo(routed(stub));
    const run = cliWith(pages.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", "abc", "--binary", pages.binary, "--plugin-pin", "def");
    const path = join(pages.cache, "vh-adlc", "docs", "abc", "conventions/feature-documents.md");
    expect([run.code, run.json.status]).toEqual([3, "pending"]);
    expect(run.json.reason).toContain(`the route can read ${path}; claim rejected`);
    expect(readFileSync(seen, "utf8")).toContain(`Your first action is a command that reads \`${path}\`.`);
  });
});

describe("claim", () => {
  test("claims a planned document from a detached worktree at the tip and writes the claim into its frontmatter", () => {
    const remoteDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-remote-")));
    made.push(remoteDir);
    const remote = join(remoteDir, "r.git");
    git(remoteDir, "init", "-q", "--bare", "-b", "main", remote);
    const { root } = repo({ "docs/specs/f.md": `---\nstatus: planned\nstatus_description: "Accepted."\nissue: null\ngoal: "g"\ncovers: []\n---\n${FEATURE_BODY}` });
    git(root, "remote", "add", "origin", remote); git(root, "push", "-q", "origin", "main");
    const host = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-host-"))), "wt");
    made.push(dirname(host));
    git(root, "worktree", "add", "-q", "--detach", host, "origin/main");
    const run = cli("claim", "--repo", host, "--document", "docs/specs/f.md", "--feature-branch", "feat/f", "--default-branch", "main",
      "--status-description", "Claimed on feat/f.", "--message", "docs(specs): claim f [skip ci]");
    expect(run.json).toMatchObject({ status: "claimed", branch: "feat/f" });
    expect(git(host, "show", "HEAD:docs/specs/f.md")).toContain("status: in-progress\nstatus_description: \"Claimed on feat/f.\"\nissue: null\nbranch: feat/f\n");
    expect(git(remote, "log", "-1", "--format=%s", "main")).toBe("docs(specs): claim f [skip ci]");
  });
});

describe("claiming an unusual frontmatter", () => {
  const field = { goal: "goal: \"g\"\n", covers: "covers:\n  - src/\n" };
  function attempt(front: string, branch = "feat/new", eol = "\n") {
    const remoteDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-remote-")));
    made.push(remoteDir);
    const remote = join(remoteDir, "r.git"), text = `---\n${front}---\n${FEATURE_BODY}`.replaceAll("\n", eol);
    git(remoteDir, "init", "-q", "--bare", "-b", "main", remote);
    const { root } = repo({ "docs/specs/f.md": text });
    git(root, "remote", "add", "origin", remote); git(root, "push", "-q", "origin", "main");
    const tip = git(remote, "rev-parse", "main");
    const run = cli("claim", "--repo", root, "--document", "docs/specs/f.md", "--feature-branch", branch, "--default-branch", "main",
      "--status-description", "Claimed: on feat/new.", "--message", "docs(specs): claim f");
    const claimed = readFileSync(join(root, "docs/specs/f.md"), "utf8");
    return { run, root, text, claimed, moved: git(remote, "rev-parse", "main") !== tip, status: git(root, "status", "--porcelain"),
      front: () => Bun.YAML.parse(claimed.slice(4, claimed.indexOf("\n---\n", 3))) as Record<string, unknown> };
  }

  const accepted: Record<string, string> = {
    "a folded description": `status: planned\nstatus_description: >\n  Accepted by\n  the owner.\nissue: null\n${field.goal}${field.covers}`,
    "an issue without a value": `status: planned\nstatus_description: "x"\nissue:\n${field.goal}${field.covers}`,
    "a quoted status": `status: "planned"\nstatus_description: "x"\nissue: null\n${field.goal}${field.covers}`,
    "a comment after the status": `status: planned # accepted\nstatus_description: "x"\nissue: null\n${field.goal}${field.covers}`,
    "a comment below the description": `status: planned\nstatus_description: "x" # accepted\n  # keep this note\nissue: null\n${field.goal}${field.covers}`,
    "a # inside the description": `status: planned\nstatus_description: "x # not a comment"\nissue: null\n${field.goal}${field.covers}`,
    "an empty branch field": `status: planned\nstatus_description: "x"\nissue: null\nbranch:\n${field.goal}${field.covers}`,
    "the same branch already named": `status: planned\nstatus_description: "x"\nissue: null\nbranch: feat/new\n${field.goal}${field.covers}`,
  };
  for (const [name, front] of Object.entries(accepted)) test(`${name} is claimed and still reads as the same document`, () => {
    const result = attempt(front);
    expect(result.run.json).toMatchObject({ status: "claimed" });
    if (name.includes("comment")) expect(result.claimed).toContain("# accepted\n");
    if (name.includes("below")) expect(result.claimed).toContain("\n  # keep this note\n");
    const { issue: _issue, ...fields } = result.front();
    expect(fields).toEqual({ status: "in-progress", status_description: "Claimed: on feat/new.", branch: "feat/new", goal: "g", covers: ["src/"] });
  });

  const refused: Record<string, [string, string]> = {
    "another branch already named": [`status: planned\nstatus_description: "x"\nissue: null\nbranch: feat/old\n${field.goal}`, "feat/old"],
    "a status that is not planned": [`status: draft\nstatus_description: "x"\nissue: null\n${field.goal}`, "not a planned feature document"],
    "a quoted key the edit cannot replace": [`"status": planned\nstatus_description: "x"\nissue: null\n${field.goal}`, "cannot replace the field status"],
    "no issue field": [`status: planned\nstatus_description: "x"\n${field.goal}${field.covers}`, "\"issue\" is required"],
    "a frontmatter that is not valid YAML": [`status: planned\nstatus_description: "x"\nissue: null\ngoal: "g\n${field.covers}`, "as YAML"],
    "a description with a blank line": [`status: planned\nstatus_description: |\n  First.\n\n  Second.\nissue: null\n${field.goal}${field.covers}`, "blank line"],
    "a comment inside a longer value": [`status: planned\nstatus_description: > # note\n  First.\nissue: null\n${field.goal}${field.covers}`, "comment"],
    "a field given twice": [`status: planned\nstatus_description: "x"\nissue: null\nbranch: feat/old\nbranch: feat/new\n${field.goal}${field.covers}`, "branch more than once"],
    "a value only the binary rejects": [`status: planned\nstatus_description: "x"\nissue: null\ngoal: "a\x01b"\n${field.covers}`, "vh-adlc lint answers malformed"],
    "a document lint fails": [`status: planned\nstatus_description: "x"\nissue: null\n${field.goal}covers:\n  - "src/**/[x.go"\n`, "vh-adlc lint answers fail"],
  };
  for (const [name, [front, reason]] of Object.entries(refused)) test(`${name} is refused before anything is written`, () => {
    const result = attempt(front);
    expect(result.run.code).toBe(3);
    expect(result.run.json.status).toBe("refused");
    expect(result.run.json.reason).toContain(reason);
    expect([result.claimed, result.moved, result.status, git(result.root, "branch", "--list", "feat/new")]).toEqual([result.text, false, "", ""]);
  });
});

describe("claiming an unusual branch", () => {
  const front = `status: planned\nstatus_description: "x"\nissue: null\ngoal: "g"\ncovers: []\n`;
  function attempt(branch: string, prepare: (root: string) => void = () => {}, eol = "\n") {
    const remoteDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-remote-")));
    made.push(remoteDir);
    const remote = join(remoteDir, "r.git");
    git(remoteDir, "init", "-q", "--bare", "-b", "main", remote);
    const { root } = repo({ "docs/specs/f.md": `---\n${front}---\n${FEATURE_BODY}`.replaceAll("\n", eol) });
    git(root, "remote", "add", "origin", remote); git(root, "push", "-q", "origin", "main");
    prepare(root);
    const tip = git(remote, "rev-parse", "main");
    const run = cli("claim", "--repo", root, "--document", "docs/specs/f.md", "--feature-branch", branch, "--default-branch", "main",
      "--status-description", "Claimed.", "--message", "docs(specs): claim f");
    return { run, root, moved: git(remote, "rev-parse", "main") !== tip, status: git(root, "status", "--porcelain") };
  }
  for (const branch of ["feat/..bad", "feat bad", "-x", "feat/x.lock", "@{-1}", "", "main"]) test(`${JSON.stringify(branch)} is refused and nothing is pushed`, () => {
    const result = attempt(branch);
    expect([result.run.code === 0, result.moved, result.status]).toEqual([false, false, ""]);
    if (branch) expect(result.run.json.status).toBe("refused");
  });
  test("a branch Git cannot hold beside an existing one is refused and nothing is pushed", () => {
    const result = attempt("feat/x", root => { git(root, "branch", "feat"); });
    expect(result.run.json).toMatchObject({ status: "refused" });
    expect(result.run.json.reason).toContain("beside the existing branch feat");
    expect(result.moved).toBe(false);
  });
  for (const branch of ["true", "No", "null"]) test(`the branch ${branch} is written as text`, () => {
    const result = attempt(branch);
    expect(result.run.json).toMatchObject({ status: "claimed", branch });
    expect(git(result.root, "show", "HEAD:docs/specs/f.md")).toContain(`\nbranch: "${branch}"\n`);
  });
  test("a document with CRLF line ends is refused with that reason", () => {
    const result = attempt("feat/x", undefined, "\r\n");
    expect(result.run.json).toMatchObject({ status: "refused" });
    expect(result.run.json.reason).toContain("CRLF");
    expect(result.moved).toBe(false);
  });
});

describe("implementation dispatch", () => {
  test("the implementation reviewer's prompt names the private clone it runs in", () => {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-impl-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh");
    writeFileSync(stub, `#!/bin/bash\nprompt="$2"; commit=$(grep -o 'Commit: [0-9a-f]*' <<<"$prompt" | cut -d' ' -f2)\ngrep -q 'Repository directory: the current directory, a private clone of the reviewed commit' <<<"$prompt" || exit 9\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  implementation_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });
    const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "implementation", "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def");
    expect(run.json).toMatchObject({ status: "ready" });
  });
});

// A second implementation review re-checks named criteria since the fix (docs/specs/criterion-verdict-review.md, AC-09).
describe("implementation re-check", () => {
  const input = { repository: "r", document: "docs/specs/f.md", commit: "c", kind: "implementation", docsRevision: "x", binary: "b", pluginPin: "p" };

  test("reviewPrompt names the criteria and the commit the re-check starts from, and nothing without one", async () => {
    const { reviewPrompt } = await import("../../../plugins/vh-adlc/scripts/loop/cli");
    const prompt = reviewPrompt({ ...input, recheck: { criteria: ["AC-02", "AC-05"], since: "abc1234" } });
    expect(prompt).toContain("- Re-check: AC-02, AC-05, changed since abc1234");
    expect(reviewPrompt(input)).not.toContain("- Re-check:");
  });

  test("the review command passes --recheck and --since to the reviewer", () => {
    const stubDir = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-recheck-")));
    made.push(stubDir);
    const stub = join(stubDir, "reviewer.sh"), seen = join(stubDir, "prompt.txt");
    writeFileSync(stub, `#!/bin/bash\nprintf '%s' "$2" > ${seen}\ncommit=$(grep -o 'Commit: [0-9a-f]*' <<<"$2" | cut -d' ' -f2)\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(stub, 0o700);
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nroles:\n  implementation_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${stub}, "{model}", "{prompt}"]\n` });
    const run = cliWith(STUB.env, "review", "--repo", root, "--document", "docs/specs/f.md", "--commit", commit, "--kind", "implementation", "--docs-revision", "abc", "--binary", STUB.binary, "--plugin-pin", "def", "--recheck", "AC-03", "--since", commit);
    expect(run.json).toMatchObject({ status: "ready" });
    expect(readFileSync(seen, "utf8")).toContain(`- Re-check: AC-03, changed since ${commit}`);
  });
});

describe("recorded procedure rungs", () => {
  test("a procedure rung's recorded result at the head counts through the CLI", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": "schema_version: 1\nverification_rungs:\n  - name: unit\n    when: always\n    command: \"true\"\n  - name: browser\n    when: always\n    procedure: Record the browser pass.\n" });
    const without = cli("rungs", "--repo", root, "--base", "main", "--run", "true");
    expect(without.json).toMatchObject({ advance: false, blocking: ["browser"] });
    const withRecord = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=passed:summary table recorded");
    expect(withRecord.json).toMatchObject({ advance: true, blocking: [] });
    const failed = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=failed:page broke");
    expect(failed.json).toMatchObject({ advance: false, blocking: ["browser"] });
  });
  const two = "schema_version: 1\nverification_rungs:\n  - name: browser\n    when: always\n    procedure: Record the browser pass.\n  - name: live-slot\n    when: always\n    procedure: Record the live slot pass.\n";
  const reasons = (json: { results: { name: string; reason: string }[] }) => Object.fromEntries(json.results.map(r => [r.name, r.reason]));

  test("every --record flag counts, not only the last", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": two });
    const run = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=passed:table recorded", "--record", "live-slot=passed:slot 4 clean");
    expect(run.json).toMatchObject({ advance: true, blocking: [] });
  });

  test("records joined with semicolons still split, and a semicolon inside a record's text stays in it", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": two });
    const run = cli("rungs", "--repo", root, "--base", "main", "--run", "true", "--record", "browser=passed:Chromium; Firefox both clean;live-slot=passed:slot 4");
    expect(run.json).toMatchObject({ advance: true, blocking: [] });
    expect(reasons(run.json)).toEqual({ browser: "recorded: Chromium; Firefox both clean", "live-slot": "recorded: slot 4" });
  });
});

describe("rung stages", () => {
  // A cheap task rung and an expensive completion-only rung that leaves a marker when it runs and then fails.
  function staged() {
    const marker = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-marker-"))), "heavy-ran");
    made.push(dirname(marker));
    const { root } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nverification_rungs:\n  - name: unit\n    when: always\n    command: "true"\n  - name: heavy\n    when: always\n    stages: [completion]\n    command: "touch '${marker}'; exit 1"\n` });
    return { root, marker };
  }
  type Result = { name: string; state: string; reason: string };

  test("the task stage runs only task rungs and holds a completion-only rung back without running it", () => {
    const { root, marker } = staged();
    const run = cli("rungs", "--repo", root, "--base", "main", "--stage", "task", "--run", "true");
    expect(run.code).toBe(0);
    expect(existsSync(marker)).toBe(false);
    expect(run.json).toMatchObject({ stage: "task", deferred: ["heavy"], advance: true, blocking: [] });
    const heavy = (run.json.results as Result[]).find(result => result.name === "heavy")!;
    expect(heavy.state).toBe("not run");
    expect(heavy.reason).toContain("completion stage");
  });

  test("the task-stage lookup without --run reports the deferred rungs and runs nothing", () => {
    const { root, marker } = staged();
    const run = cli("rungs", "--repo", root, "--base", "main", "--stage", "task");
    expect(run.code).toBe(3);
    expect(existsSync(marker)).toBe(false);
    expect(run.json).toMatchObject({ stage: "task", deferred: ["heavy"], advance: false, blocking: ["unit"] });
  });

  for (const flags of [["--stage", "completion"], []])
    test(`the completion stage${flags.length ? "" : ", the default without --stage,"} runs every applicable rung and a failing completion-only rung blocks`, () => {
      const { root, marker } = staged();
      const run = cli("rungs", "--repo", root, "--base", "main", ...flags, "--run", "true");
      expect(run.code).toBe(3);
      expect(existsSync(marker)).toBe(true);
      expect(run.json).toMatchObject({ stage: "completion", deferred: [], advance: false });
      expect(run.json.blocking).toContain("heavy");
    });

  test("an unknown stage, or the task stage after a merge, is refused before any rung runs", () => {
    const marker = join(realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-cli-marker-"))), "probe-ran");
    made.push(dirname(marker));
    const { root, commit } = repo({ ".vh-adlc/loop.yaml": `schema_version: 1\nverification_rungs:\n  - name: probe\n    when: always\n    command: "touch '${marker}'"\n` });
    for (const args of [["--base", "main", "--stage", "push"], ["--merge", commit, "--stage", "task"]]) {
      const run = cli("rungs", "--repo", root, ...args, "--run", "true");
      expect(run.code).toBe(2);
      expect(run.json.status).toBe("error");
      expect(existsSync(marker)).toBe(false);
    }
  });

  test("settings without stages give today's applicable rungs, results and verdict at either stage", () => {
    const { root } = repo({ ".vh-adlc/loop.yaml": "schema_version: 1\nverification_rungs:\n  - name: verify\n    when: always\n    command: \"echo 'passed 5 failed 0 skipped 0'\"\n    skipped_pattern: \"^skipped: (.+)$\"\n  - name: integration\n    when: { paths: [\"backend/**\", \"core/**\"] }\n    command: \"true\"\n  - name: kind\n    when: { paths: [\"e2e/**\"] }\n    command: \"true\"\n", "backend/app.go": "package app\n" });
    git(root, "switch", "-q", "-c", "feat/x");
    writeFileSync(join(root, "backend/app.go"), "package app\n// changed\n");
    git(root, "commit", "-q", "-am", "backend change");
    // Written down from the plugin before stages existed.
    const today = {
      applicable: ["verify", "integration"],
      results: [
        { name: "verify", state: "passed", reason: "exit 0" },
        { name: "integration", state: "passed", reason: "exit 0" },
        { name: "kind", state: "not run", reason: "its path condition does not hold for this feature (e2e/**)" },
      ],
      advance: true, blocking: [],
    };
    for (const flags of [["--stage", "task"], ["--stage", "completion"], []]) {
      const run = cli("rungs", "--repo", root, "--base", "main", ...flags, "--run", "true");
      expect(run.code).toBe(0);
      expect({ applicable: run.json.applicable, results: (run.json.results as Result[]).map(({ name, state, reason }) => ({ name, state, reason })),
        advance: run.json.advance, blocking: run.json.blocking }).toEqual(today);
    }
  });
});
