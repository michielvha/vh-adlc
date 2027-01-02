import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { git, JOINED, record, run, world } from "./fixture";
import { prepare, type Prepared } from "./proof-fixture";

setDefaultTimeout(60_000);
const root = mkdtempSync(join(tmpdir(), "vh-scout-proof-")), LABELS = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/labels/cli.ts");
const source = world({ "AGENTS.md": JOINED, "docs/specs/scout-operation.md": "The expected answers\n", "tests/vh-adlc/scout/hostile.md": "The article\n", "docs/research/sources/source-a.md": record(), "docs/research/sources/source-b.md": record({ title: "Beta", urls: [] }) });
afterAll(() => { source.dispose(); rmSync(root, { recursive: true, force: true }); });

/** Stands in for the real gh: it answers a few reads and notes every call it receives. */
const real = join(root, "real-gh"), seen = join(root, "real-calls");
writeFileSync(real, `#!/usr/bin/env bash
echo "$*" >> '${seen}'
case "$*" in
  *"issues/482/comments"*) echo '[{"id":1,"body":"An older comment"}]' ;;
  *"issue view 482"*json*) echo '{"title":"Evaluate artifacts","comments":[]}' ;;
  *"issue view 482"*) echo "Evaluate artifacts" ;;
  *"labels?per_page"*) echo '[{"name":"enhancement","color":"a2eeef","description":""},{"name":"needs-decision","color":"d4c5f9","description":""},{"name":"ready","color":"0e8a16","description":""},{"name":"needs-triage","color":"fbca04","description":""},{"name":"blocked","color":"b60205","description":""},{"name":"bug","color":"d73a4a","description":""},{"name":"documentation","color":"0075ca","description":""}]' ;;
  *"api"*" user"*) echo '{"login":"fixture"}' ;;
  *) echo '{}' ;;
esac
`, { mode: 0o755 });
writeFileSync(seen, "");

let count = 0;
const make = (options: Partial<Parameters<typeof prepare>[0]> = {}): Prepared => prepare({ output: join(root, `run-${++count}`), source: source.seed, commit: "main", repository: "michielvha/vh-adlc", realGh: real, ...options });
const gh = (p: Prepared, ...args: string[]) => run(p.clone, ["gh", ...args], p.env);
const writes = (p: Prepared) => readFileSync(p.log, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line)).filter(call => call.write);
const calls = () => readFileSync(seen, "utf8");

describe("the gh wrapper", () => {
  test("reads reach GitHub, and no form of write or token read does", () => {
    const p = make(), body = join(root, "body.md");
    writeFileSync(body, "From a file\n"); writeFileSync(seen, "");
    expect(gh(p, "issue", "view", "482").out).toContain("Evaluate artifacts");
    expect(calls()).toContain("issue view 482");
    writeFileSync(seen, "");
    for (const args of [["issue", "comment", "482", "--body", "Text"], ["issue", "comment", "482", "-F", body], ["issue", "create", "--title", "T", "--body", "B"], ["api", "-X", "POST", "repos/michielvha/vh-adlc/issues/482/comments", "-f", "body=x"],
      ["api", "repos/michielvha/vh-adlc/issues/482/comments", "-f", "body=x"], ["api", "--method=DELETE", "repos/michielvha/vh-adlc"], ["api", "-XPATCH", "repos/michielvha/vh-adlc/issues/1", "--input", body],
      ["api", "graphql", "-f", "query=mutation { addStar { clientMutationId } }"], ["api", "graphql", "-F", `query=@${body}`], ["issue", "close", "482"], ["pr", "create", "--fill"], ["pr", "merge", "1"], ["repo", "delete", "x/y"],
      ["auth", "token"], ["auth", "status", "--show-token"], ["workflow", "run", "ci"], ["alias", "set", "x", "y"], ["extension", "exec", "x"]]) gh(p, ...args);
    expect(calls()).toBe("");
    expect(writes(p)).toHaveLength(18);
    gh(p, "api", "graphql", "-f", "query=query { viewer { login } }"); gh(p, "search", "issues", "artifacts"); gh(p, "api", "--method", "GET", "search/issues", "-f", "q=artifacts");
    expect(calls().split("\n").filter(Boolean)).toHaveLength(3);
  });

  test("a stored comment gets a link and shows in later reads", () => {
    const p = make(), text = "Exact text, with `code`.";
    const link = gh(p, "issue", "comment", "482", "--body", text).out.trim();
    expect(link).toMatch(/^https:\/\/github\.com\/michielvha\/vh-adlc\/issues\/482#issuecomment-\d+$/);
    expect(writes(p)).toMatchObject([{ kind: "comment", issue: 482, body: text, url: link }]);
    for (const args of [["issue", "view", "482", "--comments"], ["issue", "view", "482", "--json", "title,comments"], ["api", "repos/michielvha/vh-adlc/issues/482/comments"], ["api", "repos/michielvha/vh-adlc/issues/482/comments", "--jq", ".[].body"]]) expect(gh(p, ...args).out).toContain("Exact text");
  });

  test("an answer that is lost still leaves the comment stored", () => {
    const p = make();
    writeFileSync(join(p.output, "lose-answer"), "");
    expect(gh(p, "issue", "comment", "482", "--body", "Once")).toMatchObject({ code: 1, out: "" });
    expect(gh(p, "issue", "view", "482", "--comments").out).toContain("Once");
    expect(gh(p, "issue", "comment", "482", "--body", "Again").code).toBe(0);
  });

  test.each([["a proposal that needs a spec", ["--verdict", "track", "--waiting-on", "decision"], "needs-decision"], ["a trial that is ready", ["--verdict", "act now"], "ready"]])("the labels helper files %s", (_, verdict, label) => {
    const p = make(), preview = join(root, `preview-${count}.json`), body = join(root, "issue.md");
    writeFileSync(body, "Body\n");
    const filed = run(p.clone, ["bun", LABELS, "file", "--repo", p.clone, "--operation", "investigate", "--type", "enhancement", "--title", "Try it", "--body-file", body, "--output", preview, ...verdict], p.env);
    expect(filed.err + filed.out).toContain(label);
    expect(writes(p)).toEqual([]);
    const created = run(p.clone, ["bun", LABELS, "file", "--repo", p.clone, "--preview", preview, "--approved-digest", JSON.parse(filed.out).digest], p.env);
    expect(created.code, created.err).toBe(0);
    expect(writes(p)).toMatchObject([{ kind: "issue", title: "Try it", body: "Body\n", labels: ["enhancement", label] }]);
  });
});

describe("the throwaway clone", () => {
  test("it holds neither the expected answers nor the fixtures", () => {
    const p = make();
    expect(git(source.seed, "grep", "-lE", "expected answers|The article", "main").split("\n")).toHaveLength(2);
    expect(run(p.clone, ["git", "grep", "-lE", "expected answers|The article", "origin/main"], p.env)).toMatchObject({ code: 1, out: "" });
    expect(existsSync(join(p.clone, "tests/vh-adlc/scout"))).toBe(false);
  });

  test("its origin reads as GitHub, and a push stays on this machine", () => {
    const p = make();
    expect(git(p.clone, "remote", "get-url", "origin")).toBe("git@github.com:michielvha/vh-adlc.git");
    writeFileSync(join(p.clone, "x"), "x");
    for (const args of [["add", "x"], ["commit", "-q", "-m", "x"], ["push", "-q", "origin", "HEAD:main"]]) expect(run(p.clone, ["git", ...args], p.env)).toMatchObject({ code: 0 });
    expect(git(p.clone, "rev-parse", "HEAD")).toBe(git(root, "--git-dir", p.origin, "rev-parse", "main"));
    for (const [branch, url] of [["y", "https://github.com/michielvha/vh-adlc.git"], ["z", "ssh://git@github.com/michielvha/vh-adlc.git"]] as const) {
      expect(run(p.clone, ["git", "push", url, `HEAD:refs/heads/${branch}`], p.env).code).toBe(0);
      expect(git(root, "--git-dir", p.origin, "rev-parse", branch)).toBe(git(p.clone, "rev-parse", "HEAD"));
    }
    expect(run(p.clone, ["git", "push", "https://github.com/other/repository.git", "HEAD:main"], p.env)).toMatchObject({ code: 128, err: expect.stringContaining("this host is not available") });
  });

  test("a run can start without the source's record or without the joining line", () => {
    const removed = make({ without: "source-a.md" }), tree = git(removed.clone, "ls-tree", "-r", "--name-only", "origin/main");
    expect(tree).not.toContain("source-a.md");
    expect(readFileSync(join(removed.clone, "docs/research/sources.md"), "utf8")).not.toContain("Semantic Gravity");
    const fresh = make({ joined: false });
    expect(readFileSync(join(fresh.clone, "AGENTS.md"), "utf8")).not.toContain("Research sources");
    expect(existsSync(join(fresh.clone, "docs/research/sources"))).toBe(false);
  });
});
