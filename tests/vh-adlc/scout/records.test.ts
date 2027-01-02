import { afterAll, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildIndex } from "../../../plugins/vh-adlc/scripts/scout/project";
import { folder, git, JOINED, record, scout, world, type Fields, type World } from "./fixture";

const worlds: World[] = [], folders: string[] = [];
const make = (files: Record<string, string>) => { const value = world(files); worlds.push(value); return value; };
afterAll(() => { worlds.forEach(value => value.dispose()); folders.forEach(path => rmSync(path, { recursive: true, force: true })); });

const FOLDER = "docs/research/sources";
/** The index works on plain files, so these need no Git repository. */
const local = (files: Record<string, string>) => {
  const checkout = folder({ "AGENTS.md": JOINED, ...files });
  folders.push(checkout);
  return { checkout, index: (...args: string[]) => scout(checkout, ["index", ...args]) };
};
const refusal = (files: Record<string, string>): string => {
  try { buildIndex(local(files).checkout, false); } catch (error) { return (error as Error).message; }
  return "accepted";
};

describe("find", () => {
  const recovered = "Recovered from old chats.\n\n| Source | Reason |\n| --- | --- |\n"
    + "| [MeMo](https://arxiv.org/html/2605.15156v2) | Compare structured questions with text search. |\n"
    + "| [Humanizer](https://github.com/blader/humanizer) | It became the prose guide. |";
  const w = make({ "AGENTS.md": JOINED,
    [`${FOLDER}/source-sgf.md`]: record({ urls: ["https://arxiv.org/abs/2612.17084v1", "https://lnkd.in/p/abc"] }),
    [`${FOLDER}/source-recovered.md`]: record({ title: "Recovered sources", verdict: "open", description: "Open: no verdict was recorded.", urls: [], body: recovered }) });
  const checkout = w.clone("work");
  const find = (...args: string[]) => scout(checkout, ["find", ...args]);

  test.each([
    ["tracking parameters", "https://arxiv.org/abs/2612.17084v1?utm_source=share&rcm=xyz"], ["a trailing slash", "https://arxiv.org/abs/2612.17084v1/"],
    ["a fragment", "https://arxiv.org/abs/2612.17084v1#S4"], ["another scheme and www", "http://www.arxiv.org/abs/2612.17084v1"], ["the short link", "https://lnkd.in/p/abc"],
  ])("finds a source by its address with %s", (_, url) => {
    const { code, json } = find("--url", url);
    expect(code).toBe(0);
    expect(json.matches).toHaveLength(1);
    expect(json.matches[0]).toMatchObject({ path: `${FOLDER}/source-sgf.md`, verdict: "no", description: "No: it helps only when we host our own models.", follow_ups: [] });
    expect(git(checkout, "cat-file", "-t", json.matches[0].blob)).toBe("blob");
  });

  test("words match in the title and description, or in one row", () => {
    expect(find("--words", "gravity MODELS").json.matches.map((m: any) => m.title)).toEqual(["Semantic Gravity Fields"]);
    expect(find("--words", "humanizer prose").json.matches[0].passages).toEqual(["| [Humanizer](https://github.com/blader/humanizer) | It became the prose guide. |"]);
    expect(find("--words", "memo prose").json.matches).toEqual([]);
  });

  test("each source in a grouped record returns its own row", () => {
    expect(find("--url", "https://arxiv.org/html/2605.15156v2").json.matches[0].passages).toEqual(["| [MeMo](https://arxiv.org/html/2605.15156v2) | Compare structured questions with text search. |"]);
    expect(find("--url", "https://github.com/blader/humanizer").json.matches[0].passages).toEqual(["| [Humanizer](https://github.com/blader/humanizer) | It became the prose guide. |"]);
  });

  test("no match is an empty answer, and one of --url and --words is needed", () => {
    expect(find("--url", "https://example.com/other").json).toMatchObject({ status: "answered", matches: [] });
    expect(find().code).toBe(2);
    expect(find("--url", "https://a.example", "--words", "b").code).toBe(2);
  });

  test("reads the default branch on the origin, not the checkout, and moves no ref", () => {
    const refs = git(checkout, "for-each-ref");
    w.put({ [`${FOLDER}/source-new.md`]: record({ title: "Newer source", urls: ["https://example.com/new"] }) });
    git(checkout, "checkout", "-q", "-b", "other"); git(checkout, "rm", "-rq", FOLDER);
    expect(find("--url", "https://example.com/new").json.matches[0].title).toBe("Newer source");
    git(checkout, "reset", "-q", "--hard"); git(checkout, "checkout", "-q", "main"); git(checkout, "branch", "-q", "-D", "other");
    expect(git(checkout, "for-each-ref")).toBe(refs);
  });

  test("a repository that has not joined says so", () => {
    expect(scout(make({ "AGENTS.md": "# Rules\n" }).clone("work"), ["find", "--words", "a"]).json).toMatchObject({ status: "not-joined" });
  });
});

describe("index", () => {
  test("writes one row for each record, newest first, with old anchors and follow-ups", () => {
    const { checkout, index } = local({
      [`${FOLDER}/source-old.md`]: record({ title: "Old", received: "2026-01-02", anchors: ["old-heading", "older"], follow_ups: ["https://github.com/acme/app/issues/7", "docs/specs/plan.md"] }),
      [`${FOLDER}/source-new.md`]: record({ title: "New", received: "2026-12-02" }) });
    expect(index("--check").json).toMatchObject({ status: "out-of-date" });
    expect(index().json).toMatchObject({ status: "written", records: 2 });
    const rows = readFileSync(join(checkout, "docs/research/sources.md"), "utf8").split("\n").filter(line => line.includes("source-"));
    expect(rows).toEqual([
      "| [New](sources/source-new.md) | No: it helps only when we host our own models. | 2026-12-02 |  |",
      '| <a id="old-heading"></a><a id="older"></a>[Old](sources/source-old.md) | No: it helps only when we host our own models. | 2026-01-02 | [acme/app#7](https://github.com/acme/app/issues/7), [plan.md](../specs/plan.md) |',
    ]);
    expect(index("--check")).toMatchObject({ code: 0, json: { status: "current" } });
  });

  test("never replaces an index that somebody wrote by hand", () => {
    const { checkout, index } = local({ "docs/research/sources.md": "# Mine\n", [`${FOLDER}/source-a.md`]: record() });
    expect(index()).toMatchObject({ code: 1, json: { status: "failed" } });
    expect(readFileSync(join(checkout, "docs/research/sources.md"), "utf8")).toBe("# Mine\n");
  });

  test("with a declared index command it checks the records and writes nothing", () => {
    const { checkout, index } = local({ "AGENTS.md": JOINED + "Research sources index: `node scripts/index.js`\n", [`${FOLDER}/source-a.md`]: record(), [`${FOLDER}/README.md`]: "# Sources\n" });
    expect(index().json).toMatchObject({ status: "current", index_command: "node scripts/index.js" });
    expect(readdirSync(join(checkout, "docs/research"))).toEqual(["sources"]);
  });

  const bad: [string, string, Fields][] = [
    ["an unknown verdict", "verdict", { verdict: "maybe" }],
    ["a description that does not start with its verdict", "description", { description: "Interesting: but no." }],
    ["a description over 200 characters", "description", { description: "No: " + "x".repeat(197) }],
    ["a pipe in the description", "description", { description: "No: a | b" }],
    ["a date that does not exist", "received", { received: "2026-02-30" }],
    ["an address that is not a link", "urls", { urls: ["arxiv.org/abs/1"] }],
    ["a tracking parameter", "urls", { urls: ["https://example.com/a?utm_source=share"] }],
    ["a follow-up outside the repository", "follow_ups", { follow_ups: ["../secret.md"] }],
    ["a skip marker in the title", "title", { title: "Skip [skip ci]" }],
    ["an issue reference in the title", "title", { title: "Closes #12" }],
    ["an address in the title", "title", { title: "Closes https://github.com/a/b/issues/1" }],
    ["an anchor with markup", "anchors", { anchors: ["'x><b'"] }],
  ];
  test.each(bad)("refuses %s", (_, field, fields) => {
    expect(refusal({ [`${FOLDER}/source-a.md`]: record(fields) })).toStartWith(`${FOLDER}/source-a.md: ${field} must`);
  });

  test("refuses a missing list and accepts the longest description", () => {
    expect(refusal({ [`${FOLDER}/source-a.md`]: record().replace(/^follow_ups.*\n/m, "") })).toContain("follow_ups must");
    expect(refusal({ [`${FOLDER}/source-a.md`]: record({ description: "No: " + "x".repeat(196) }) })).toBe("accepted");
  });

  test("refuses a repeated title, a repeated anchor and a file that is no record", () => {
    expect(refusal({ [`${FOLDER}/source-a.md`]: record(), [`${FOLDER}/source-b.md`]: record() })).toContain("title is already used");
    expect(refusal({ [`${FOLDER}/source-a.md`]: record({ anchors: ["x"] }), [`${FOLDER}/source-b.md`]: record({ title: "B", anchors: ["x"] }) })).toContain("anchor is already used");
    expect(refusal({ [`${FOLDER}/AGENTS.md`]: record() })).toContain("only files named");
  });

  test("keeps fields it does not know, and refuses a folder outside the repository", () => {
    const { checkout, index } = local({ [`${FOLDER}/source-a.md`]: record({ extra: "covers: []\n" }) });
    expect(index().code).toBe(0);
    for (const target of ["../out/", "/tmp/out/", ".git/x/", "docs/"]) {
      writeFileSync(join(checkout, "AGENTS.md"), `Research sources: ${target}
`);
      expect(index()).toMatchObject({ code: 1, json: { reason: expect.stringContaining("Research sources line") } });
    }
  });
});
