// The pages a command-route reviewer reads, cached before dispatch (references/review-protocol.md, Routes).
import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pagesStub } from "./pages-stub";

const LOOP = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop"), PAGES = join(LOOP, "pages.ts");

const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

function repo(agents: string, settings?: string) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-loop-pages-repo-")));
  made.push(root);
  writeFileSync(join(root, "AGENTS.md"), agents);
  if (settings) { mkdirSync(join(root, ".vh-adlc")); writeFileSync(join(root, ".vh-adlc/loop.yaml"), settings); }
  const git = (...args: string[]) => Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" } }).stdout.toString().trim();
  git("init", "-q", "-b", "main"); git("add", "-A"); git("commit", "-q", "-m", "f");
  return { root, commit: git("rev-parse", "HEAD") };
}

/** Runs cacheReviewPages against the stub in a child process, whose HOME and XDG_CACHE_HOME point at the
 *  stub's cache: Bun reads the home directory once, at start. */
function cached(stub: ReturnType<typeof pagesStub>, root: string, commit: string, revision = "abc") {
  made.push(stub.dir);
  const input = JSON.stringify({ repo: root, commit, revision, binary: stub.binary, pluginPin: "def" });
  const run = Bun.spawnSync([process.execPath, "-e", `import { cacheReviewPages } from ${JSON.stringify(PAGES)};
console.log(JSON.stringify(cacheReviewPages(JSON.parse(process.env.INPUT))));`], { stdout: "pipe", stderr: "pipe", env: { ...process.env, ...stub.env, INPUT: input } });
  if (run.exitCode !== 0) throw Error(run.stderr.toString());
  return JSON.parse(run.stdout.toString());
}

test("a docs AGENTS.md that routes through README.md caches README.md and every page README.md links", () => {
  const stub = pagesStub("abc", { pages: {
    "AGENTS.md": "1. Read [README.md](README.md) and follow its task route.\n2. Read [coding](conventions/coding.md).\n",
    "README.md": "For Go, read [Go](conventions/go.md) and the [example](examples/static/README.md#setup).\nSee [the site](https://example.com/x.md), [mail](mailto:a@example.invalid) and [the agents](AGENTS.md).\n",
    // One level only: a page README.md links, and a nested page AGENTS.md links, route nothing further.
    "conventions/go.md": "See [deeper](conventions/deep.md).\n", "conventions/coding.md": "See [nested](guides/nested.md).\n" } });
  const { root, commit } = repo("Specs live in [the specs](docs/specs/f.md). Read conventions/testing.md.\n");
  const result = cached(stub, root, commit);
  expect(result).toEqual({ pages: ["AGENTS.md", "README.md", "conventions/coding.md", "conventions/feature-documents.md", "conventions/go.md",
    "conventions/testing.md", "examples/static/README.md"], missing: [] });
  for (const page of result.pages) expect([page, existsSync(join(stub.cache, "vh-adlc", "docs", "abc", page))]).toEqual([page, true]);
  const requested = readFileSync(stub.log, "utf8");
  expect(requested).not.toContain("docs/specs/f.md");
  expect(requested).not.toContain("example.com");
  expect(requested).not.toContain("conventions/deep.md");
  expect(requested).not.toContain("guides/nested.md");
});

test("a link that leaves the docs repository is not requested", () => {
  const stub = pagesStub("abc", { pages: { "AGENTS.md": "See [up](../other/README.md), [abs](/etc/x.md), [here](./guides/a.md) and [dir](guides/b.md).\n" } });
  const { root, commit } = repo("No routes.\n");
  expect(cached(stub, root, commit)).toEqual({ pages: ["AGENTS.md", "conventions/feature-documents.md", "guides/a.md", "guides/b.md"], missing: [] });
});

const ORG = "example-org/conventions";
/** Puts pages into the stub's cache, as an earlier review or operation would have. */
function fill(stub: ReturnType<typeof pagesStub>, directory: string, pages: Record<string, string>) {
  for (const [page, text] of Object.entries(pages)) {
    const path = join(stub.cache, "vh-adlc", directory, page);
    mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text);
  }
}
const calls = (stub: ReturnType<typeof pagesStub>) => existsSync(stub.log) ? readFileSync(stub.log, "utf8").trim().split("\n").length : 0;

test("pages of a declared conventions source are cached and read under that source (conventions-source AC-05)", () => {
  const stub = pagesStub("abc", { repository: ORG, pages: { "AGENTS.md": "Read [org rules](conventions/org.md).\n" } });
  // The default source holds the same SHA with other routes; they must not count.
  fill(stub, "docs/abc", { "AGENTS.md": "Read [default](conventions/default.md).\n" });
  const { root, commit } = repo("No routes.\n");
  for (const revision of [`${ORG}@abc`, "Example-Org/Conventions@abc"]) {
    const result = cached(stub, root, commit, revision);
    expect(result).toEqual({ pages: ["AGENTS.md", "conventions/feature-documents.md", "conventions/org.md"], missing: [] });
    for (const page of result.pages) expect([page, existsSync(join(stub.cache, "vh-adlc/sources", ORG, "abc", page))]).toEqual([page, true]);
  }
  expect(existsSync(join(stub.cache, "vh-adlc/docs/abc/conventions/org.md"))).toBe(false);
});

describe("a dispatched source other than the checkout's (conventions-source AC-05)", () => {
  const base = { "AGENTS.md": "No routes.\n", "conventions/feature-documents.md": "# Standard\n" };
  // [case, what the checkout resolves to, what was dispatched, how the refusal names it]
  const cases: [string, { repository?: string; revision: string }, string, string][] = [
    ["a bare SHA in a repository that declares a source", { repository: ORG, revision: "abc" }, "abc", "vhco-pro/docs@abc"],
    ["another repository", { repository: ORG, revision: "abc" }, "other-org/conventions@abc", "other-org/conventions@abc"],
    ["another SHA", { repository: ORG, revision: "abc" }, `${ORG}@def`, `${ORG}@def`],
    ["a source the checkout does not declare", { repository: "vhco-pro/docs", revision: "abc" }, `${ORG}@abc`, `${ORG}@abc`],
    ["a source, with a binary older than declared sources", { revision: "abc" }, `${ORG}@abc`, `${ORG}@abc`],
    ["another SHA of the default source", { repository: "vhco-pro/docs", revision: "abc" }, "def", "vhco-pro/docs@def"],
  ];
  for (const warm of [false, true]) for (const [name, checkout, dispatched, named] of cases)
    test(`${name} is refused with ${warm ? "every page cached" : "an empty cache"}`, () => {
      const stub = pagesStub(checkout.revision, checkout);
      if (warm) for (const sha of ["abc", "def"]) for (const directory of [`docs/${sha}`, `sources/${ORG}/${sha}`, `sources/other-org/conventions/${sha}`]) fill(stub, directory, base);
      const { root, commit } = repo("No routes.\n");
      expect(cached(stub, root, commit, dispatched).reason).toContain(`resolved ${checkout.repository ?? "vhco-pro/docs"}@${checkout.revision}, not the dispatched ${named}`);
    });

  test("the default source passes by its bare SHA or its full name, and the checkout is asked although every page is cached", () => {
    for (const repository of [undefined, "vhco-pro/docs"]) for (const dispatched of ["abc", "vhco-pro/docs@abc"]) {
      const stub = pagesStub("abc", { repository });
      fill(stub, "docs/abc", base);
      const { root, commit } = repo("No routes.\n");
      expect(cached(stub, root, commit, dispatched)).toEqual({ pages: ["AGENTS.md", "conventions/feature-documents.md"], missing: [] });
      expect(calls(stub)).toBe(1);
    }
  });
});

describe("the review command under a declared source (conventions-source AC-05)", () => {
  function review(dispatched: string) {
    const stub = pagesStub("abc", { repository: ORG }), reviewer = join(stub.dir, "reviewer.sh"), seen = join(stub.dir, "prompt.txt");
    made.push(stub.dir);
    for (const directory of ["docs/abc", `sources/${ORG}/abc`]) fill(stub, directory, { "AGENTS.md": "No routes.\n", "conventions/feature-documents.md": "# Standard\n" });
    writeFileSync(reviewer, `#!/bin/bash\nprintf '%s' "$2" > ${seen}\ncommit=$(grep -o 'Commit: [0-9a-f]*' <<<"$2" | cut -d' ' -f2)\nprintf 'MODEL: %s\\nTARGET: %s\\n\\nNO FINDINGS\\n' "$1" "$commit"\n`);
    chmodSync(reviewer, 0o700);
    const { root, commit } = repo("No routes.\n", `schema_version: 1\nroles:\n  spec_reviewer:\n    route: command\n    model: gpt-6.1-sol\n    argv: [${reviewer}, "{model}", "{prompt}"]\n`);
    const run = Bun.spawnSync([process.execPath, join(LOOP, "cli.ts"), "review", "--repo", root, "--document", "AGENTS.md", "--commit", commit, "--kind", "spec",
      "--docs-revision", dispatched, "--binary", stub.binary, "--plugin-pin", "def"],
      { stdout: "pipe", stderr: "pipe", env: { ...process.env, XDG_CONFIG_HOME: join(tmpdir(), "vh-loop-pages-no-override"), ...stub.env }, timeout: 60_000 });
    return { json: JSON.parse(run.stdout.toString() || "{}"), prompt: existsSync(seen) ? readFileSync(seen, "utf8") : undefined, stub };
  }
  test("the prompt names the source and the page's path in its cache", () => {
    const { json, prompt, stub } = review(`${ORG}@abc`);
    expect(json).toMatchObject({ status: "ready" });
    expect(prompt).toContain(`- Conventions source: ${ORG}@abc\n`);
    expect(prompt).toContain(`Your first action is a command that reads \`${join(stub.cache, "vh-adlc/sources", ORG, "abc/conventions/feature-documents.md")}\`.`);
  });
  test("a bare SHA leaves the review pending although its pages are cached, and starts no reviewer", () => {
    const { json, prompt } = review("abc");
    expect(json.status).toBe("pending");
    expect(json.reason).toContain(`resolved ${ORG}@abc, not the dispatched vhco-pro/docs@abc`);
    expect(prompt).toBeUndefined();
  });
});

test("the skip-CI check reads the delivery convention of the named source (conventions-source AC-05)", () => {
  const stub = pagesStub();
  made.push(stub.dir);
  fill(stub, `sources/${ORG}/abc`, { "conventions/delivery.md": "A repository may declare skip_ci_paths.\n" });
  fill(stub, "sources/other-org/conventions/abc", { "conventions/delivery.md": "Only documentation skips CI.\n" });
  fill(stub, "docs/abc", { "conventions/delivery.md": "Only documentation skips CI.\n" });
  const run = Bun.spawnSync([process.execPath, "-e", `import { conventionSupportsSkipPaths, skipMarker } from ${JSON.stringify(join(LOOP, "delivery.ts"))};
const changed = { commit: ["tools/x.sh"], pushRange: ["tools/x.sh"], prDiff: ["tools/x.sh"] };
console.log(JSON.stringify(JSON.parse(process.env.SOURCES).map(source => skipMarker({ skip_ci_paths: ["tools/**"] }, changed, { supportsSkipPaths: conventionSupportsSkipPaths(source), featureRoot: "docs/specs/" }).marker)));`],
    { stdout: "pipe", stderr: "pipe", env: { ...process.env, ...stub.env, SOURCES: JSON.stringify([`${ORG}@abc`, "other-org/conventions@abc", "abc", `${ORG}@def`, "../sources/example-org/conventions@abc", "../sources/example-org/conventions/abc", `../sources/${ORG}/abc@`]) } });
  expect(run.stderr.toString()).toBe("");
  // An uncached or malformed source gives the stricter answer.
  expect(JSON.parse(run.stdout.toString())).toEqual([true, false, false, false, false, false, false]);
});
