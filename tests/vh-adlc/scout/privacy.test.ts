import { afterAll, describe, expect, test } from "bun:test";
import { rmSync } from "node:fs";
import { addedBy, inspect } from "../../../plugins/vh-adlc/scripts/scout/privacy";
import { fakeGh, folder, git, PLANTED, record, world, type GitHub } from "./fixture";

const RECORD = "docs/research/sources/source-a.md", INDEX = "docs/research/sources.md";
const w = world({ "AGENTS.md": "# Rules\n", [INDEX]: "# Sources\n", "docs/known.md": "Works with [Known](https://github.com/acme/known.git).\n" });
const dirs: string[] = [];
afterAll(() => { w.dispose(); dirs.forEach(dir => rmSync(dir, { recursive: true, force: true })); });

const repositories = [["acme/hidden", true], ["acme/known", true], ["acme/open", false], ["acme/hidden-extra", true], ["acme/docs", true]].map(([full_name, isPrivate]) => ({ full_name: full_name as string, private: isPrivate as boolean }));
const repo = w.clone("work"), tip = git(repo, "rev-parse", "HEAD");
function commit(files: Record<string, string>, message = "docs(research): record A", base = tip): string {
  git(repo, "checkout", "-q", "--detach", base);
  folder(files, repo);
  git(repo, "add", "-A"); git(repo, "commit", "-q", "--allow-empty", "-m", message);
  return git(repo, "rev-parse", "HEAD");
}
function check(files: Record<string, string>, github: GitHub = {}, message?: string, base = tip) {
  const added = addedBy(repo, base, commit(files, message, base)), gh = fakeGh({ repositories, ...github }), path = process.env.PATH;
  dirs.push(gh.dir);
  process.env.PATH = gh.env.PATH;
  try { return inspect(repo, base, added); } finally { process.env.PATH = path; }
}
const body = (text: string) => ({ [RECORD]: record({ body: `First line.\n${text}` }) });

describe("what a commit adds", () => {
  test.each([
    ["a secret", PLANTED.token, "secret"], ["an email address", PLANTED.email, "email address"],
    ["a signed link", PLANTED.signed, "link with a parameter"], ["a link with a user name", PLANTED.userLink, "link with a user name"],
    ["a private repository", "acme/hidden", "private repository"], ["a private repository link", "https://github.com/Acme/Hidden/issues/3", "private repository"],
    ["an encoded private repository", "https://example.com/acme%2Fhidden", "private repository"],
    ["an address with an accent before the @", "rené@example.org", "email address"], ["an address at an international domain", "info@münchen.example", "email address"],
    ["an address with an HTML entity", "jane&#64;example.org", "email address"], ["a signed link without https", "files.example.com/a.pdf?sig=abcdef", "link with a parameter"],
    ["a private repository in emphasis", "_acme/hidden_", "private repository"], ["a link with a key after the #", "https://example.com/cb#sig=abcdef", "link with a parameter"],
  ])("%s is refused in the record, with its line and without its value", (_, value, kind) => {
    const { refused } = check(body(`See ${value} here.`));
    expect(refused).toContainEqual({ kind, file: RECORD, line: 12 });
    expect(JSON.stringify(refused)).not.toContain(value);
  });

  // An SSH remote and an address have the same form, so both are refused.
  test.each(["git@example.org", "git@example.org: thanks", "git@example.org:please reply", "git@example.org:yes/no", "git@example.org:project.git", "git@github.com:acme/open.git", "ssh://git@github.com/acme/open.git", "ssh://git@host/path"])("%s is refused and the finding names the https link", value => {
    const { refused } = check(body(`See ${value} here.`));
    expect(refused).toEqual([{ kind: "email address or SSH remote; for a remote, use its https link", file: RECORD, line: 12 }]);
  });

  test.each([["an index", { [INDEX]: `# Sources\n\n${PLANTED.email} ${PLANTED.signed}\n` }, undefined, INDEX, 3], ["a commit message", {}, `docs: ${PLANTED.token}`, "commit message", 1],
    ["a file name", { [`docs/${PLANTED.email}.md`]: "x\n" }, undefined, "file name", 1]] as [string, Record<string, string>, string | undefined, string, number][])("%s is checked too", (_, files, message, file, line) => {
    const { refused } = check(files, {}, message);
    expect(refused.length).toBeGreaterThan(0);
    for (const finding of refused) expect(finding).toMatchObject({ file, line });
  });

  test("a line that was there before does not count", () => {
    const base = commit({ "docs/old.md": `${PLANTED.email}\n` });
    expect(check({ "docs/old.md": `${PLANTED.email}\nNew line.\n` }, {}, undefined, base).refused).toEqual([]);
  });

  test.each([
    ["a public repository", "https://github.com/acme/open"], ["a private repository a tracked file already names", "https://github.com/acme/known and acme/known."],
    ["a longer public name", "other/acme-open"], ["ordinary parameters", "https://news.example.com/item?id=1&v=2&p=3&utm_source=share"], ["an https remote", "https://github.com/acme/open.git"], ["a link to a line", "https://github.com/acme/open/blob/main/a.ts#L10-L12"],
  ])("%s passes", (_, value) => { expect(check(body(value))).toEqual({ visibility: "public", refused: [], names: [] }); });

  test("a bare private name is a warning", () => {
    expect(check(body("Like our hidden project."))).toEqual({ visibility: "public", refused: [], names: [{ kind: "name of a private repository", file: RECORD, line: 12, name: "hidden" }] });
  });

  test("a private repository named like a folder does not warn about the commit prefix, a path or a file name", () => {
    expect(check(body("See [the guide](../../docs/known.md) and https://example.com/docs/a.")).names).toEqual([]);
    expect(check(body("Read the docs first.")).names).toMatchObject([{ name: "docs", line: 12 }]);
    expect(check({}, {}, "docs(research): record the docs").names).toMatchObject([{ name: "docs", file: "commit message" }]);
  });

  test("a path hides a private name only when this repository has a folder or file of that name", () => {
    expect(check(body("Tried in ~/code/hidden/src and hidden/issues.")).names).toEqual([{ kind: "name of a private repository", file: RECORD, line: 12, name: "hidden" }]);
  });

  test("a private repository keeps the checks for secrets, addresses and links only", () => {
    expect(check(body("acme/hidden"), { visibility: "private", fail: "repositories" })).toEqual({ visibility: "private", refused: [], names: [] });
    expect(check(body(`${PLANTED.token}\n${PLANTED.email}\n${PLANTED.signed}`), { visibility: "private" }).refused).toHaveLength(3);
  });

  test("an internal repository counts as public", () => { expect(check(body("acme/hidden"), { visibility: "internal" }).refused).toHaveLength(1); });

  test.each(["visibility", "repositories"] as const)("an unanswered %s question stops the check", fail => { expect(() => check(body("Fine."), { fail })).toThrow("GitHub could not be asked"); });
});
