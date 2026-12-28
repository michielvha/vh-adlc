import { afterAll, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fakeGh, folder, git, hook, JOINED, PLANTED, record, run, scout, scoutAsync, world, type GitHub, type World } from "./fixture";

setDefaultTimeout(120_000);
const worlds: World[] = [], dirs: string[] = [];
afterAll(() => { worlds.forEach(value => value.dispose()); dirs.forEach(dir => rmSync(dir, { recursive: true, force: true })); });

const FOLDER = "docs/research/sources", INDEX = "docs/research/sources.md", GENERATED = "Research sources index: `sh scripts/index.sh`\n";
const repositories = [{ full_name: "acme/hidden", private: true }];

/** An origin, a clone whose user is in the middle of other work, and a fake GitHub. */
function setup(files: Record<string, string> = {}, github: GitHub = {}) {
  const w = world({ "AGENTS.md": JOINED, "src/app.ts": "one\n", ...files }), gh = fakeGh({ repositories, ...github });
  worlds.push(w); dirs.push(gh.dir);
  const checkout = (name: string) => {
    const path = w.clone(name);
    git(path, "checkout", "-q", "-b", "feature/other");
    writeFileSync(join(path, "src/app.ts"), "two\n"); git(path, "add", "-A");
    writeFileSync(join(path, "src/app.ts"), "three\n"); writeFileSync(join(path, "note.txt"), "mine\n");
    return path;
  };
  const work = checkout("work");
  const draft = (name: string, text: string) => { const dir = folder({ [name]: text }); dirs.push(dir); return join(dir, name); };
  const publish = (file: string, ...args: string[]) => scout(work, ["publish", "--record", file, ...args], gh.env);
  return { w, work, checkout, draft, publish, env: gh.env };
}
const state = (repo: string) => [git(repo, "rev-parse", "HEAD"), git(repo, "symbolic-ref", "HEAD"), git(repo, "for-each-ref", "refs/heads", "refs/tags"), git(repo, "ls-files", "-s"), git(repo, "status", "--porcelain"),
  readFileSync(join(repo, "src/app.ts"), "utf8"), git(repo, "worktree", "list")];
const commits = (w: World) => Number(git(w.root, "--git-dir", w.bare, "rev-list", "--count", "main"));

test("a no reaches the default branch with its row, and the user's checkout stays as it was", () => {
  const { w, work, draft, publish } = setup(), before = state(work);
  const { code, json } = publish(draft("source-sgf.md", record()));
  expect(json).toMatchObject({ status: "published", branch: "main", path: `${FOLDER}/source-sgf.md`, commit: w.tip(), left_out: [] });
  expect(code).toBe(0);
  expect(w.show(`${FOLDER}/source-sgf.md`)).toBe(record());
  expect(w.show(INDEX)).toContain("| [Semantic Gravity Fields](sources/source-sgf.md) | No: ");
  expect(git(w.root, "--git-dir", w.bare, "log", "-1", "--format=%B", "main")).toBe("docs(research): record Semantic Gravity Fields");
  expect(state(work)).toEqual(before);
});

test("publishing the same record again adds no commit, and an update names the version it replaces", () => {
  const { w, draft, publish } = setup(), first = publish(draft("source-a.md", record())).json, count = commits(w);
  expect(publish(draft("source-a.md", record())).json).toMatchObject({ status: "published", blob: first.blob });
  expect(commits(w)).toBe(count);
  const changed = draft("source-a.md", record({ body: "Second version." }));
  expect(publish(changed)).toMatchObject({ code: 1, json: { status: "conflict", record: changed, current: first.blob } });
  expect(w.show(`${FOLDER}/source-a.md`)).toBe(record());
  expect(publish(changed, "--replaces", first.blob, "--skip-ci").json.status).toBe("published");
  expect(w.show(`${FOLDER}/source-a.md`)).toContain("Second version.");
  expect(git(w.root, "--git-dir", w.bare, "log", "-1", "--format=%s", "main")).toEndWith(" [skip ci]");
});

test("two records published at the same time both land, with both rows", async () => {
  const { w, work, checkout, draft, env } = setup(), other = checkout("other");
  const results = await Promise.all([
    scoutAsync(work, ["publish", "--record", draft("source-a.md", record({ title: "Alpha" }))], env),
    scoutAsync(other, ["publish", "--record", draft("source-b.md", record({ title: "Beta" }))], env)]);
  expect(results.map(result => result.json?.status)).toEqual(["published", "published"]);
  expect(w.show(INDEX)).toContain("[Alpha](");
  expect(w.show(INDEX)).toContain("[Beta](");
});

test("of two versions of one record the first stands and the second is kept with its difference", async () => {
  const { w, work, checkout, draft, env } = setup(), other = checkout("other");
  const files = ["First words.", "Other words."].map(body => draft("source-a.md", record({ body })));
  const results = await Promise.all([scoutAsync(work, ["publish", "--record", files[0]!], env), scoutAsync(other, ["publish", "--record", files[1]!], env)]);
  expect(results.map(result => result.json?.status).sort()).toEqual(["conflict", "published"]);
  const lost = results.findIndex(result => result.json.status === "conflict");
  expect(w.show(`${FOLDER}/source-a.md`)).toBe(readFileSync(files[1 - lost]!, "utf8"));
  expect(results[lost]!.json.record).toBe(files[lost]);
  expect(results[lost]!.json.difference).toContain("+" + ["First words.", "Other words."][lost]);
});

test("after three lost races the record is reported as not pushed, with its path", () => {
  const { w, work, draft, publish } = setup(), before = state(work), file = draft("source-a.md", record());
  hook(join(work, ".git/hooks"), "pre-push", `unset $(git rev-parse --local-env-vars); export GIT_DIR='${w.bare}'; echo x >> '${w.root}/races'
git update-ref refs/heads/main $(git -c user.name=Racer -c user.email=racer@example.invalid commit-tree -p main -m race main^{tree})`);
  expect(publish(file)).toMatchObject({ code: 1, json: { status: "not-pushed", record: file } });
  expect(readFileSync(join(w.root, "races"), "utf8")).toBe("x\nx\nx\n");
  expect(w.show(`${FOLDER}/source-a.md`)).toBe("");
  expect(state(work)).toEqual(before);
});

test("a push whose answer was lost adds no second commit", () => {
  const { w, draft, publish } = setup(), count = commits(w);
  hook(join(w.bare, "hooks"), "post-receive", "kill -9 $PPID");
  expect(publish(draft("source-a.md", record())).json).toMatchObject({ status: "published", commit: w.tip() });
  expect(commits(w)).toBe(count + 1);
});

test("a default branch that refuses pushes leaves the record on its own branch, also for an update", () => {
  const { w, draft, publish } = setup(), tip = w.tip();
  hook(join(w.bare, "hooks"), "update", '[ "$1" != refs/heads/main ]');
  const first = publish(draft("source-a.md", record())).json;
  expect(first).toMatchObject({ status: "side-branch", branch: "docs/source-a" });
  expect(publish(draft("source-a.md", record({ body: "With the answer." })), "--replaces", first.blob).json).toMatchObject({ status: "side-branch", branch: "docs/source-a" });
  expect(git(w.root, "--git-dir", w.bare, "show", `docs/source-a:${FOLDER}/source-a.md`)).toContain("With the answer.");
  expect(w.tip()).toBe(tip);
});

test.each([["pre-commit", "commit"], ["pre-push", "push"]])("a failing %s hook pushes nothing and leaves nothing behind", (name) => {
  const { w, work, draft, publish } = setup(), before = state(work), tip = w.tip(), file = draft("source-a.md", record());
  hook(join(work, ".git/hooks"), name, "echo the hook says no >&2; exit 1");
  const { code, json } = publish(file);
  expect(code).toBe(1);
  expect(json).toMatchObject({ record: file, reason: expect.stringContaining("the hook says no") });
  expect(w.tip()).toBe(tip);
  expect(state(work)).toEqual(before);
});

test("a declared index command runs, and files it changes elsewhere are left out and named", () => {
  const { w, draft, publish } = setup({ "AGENTS.md": JOINED + GENERATED, [`${FOLDER}/README.md`]: "# Sources\n", "docs/other.md": "x\n",
    "scripts/index.sh": `ls ${FOLDER} >> ${FOLDER}/README.md; echo y >> docs/other.md; echo z > made.txt` });
  expect(publish(draft("source-a.md", record())).json).toMatchObject({ status: "published", left_out: ["docs/other.md", "made.txt"] });
  expect(w.show(`${FOLDER}/README.md`)).toContain("source-a.md");
  expect(w.show("docs/other.md")).toBe("x\n");
});

test("a failing index command pushes nothing", () => {
  const { w, draft, publish } = setup({ "AGENTS.md": JOINED + GENERATED, "scripts/index.sh": "echo broken >&2; exit 3" }), tip = w.tip();
  expect(publish(draft("source-a.md", record()))).toMatchObject({ code: 1, json: { status: "failed", reason: expect.stringContaining("broken") } });
  expect(w.tip()).toBe(tip);
});

test("private values in the record, the generated index or the title never reach the origin", () => {
  const { w, draft, publish } = setup({ "AGENTS.md": JOINED + GENERATED, [`${FOLDER}/README.md`]: "# Sources\n",
    "scripts/index.sh": `[ ! -f ${FOLDER}/source-index.md ] || printf '%s\\n' '${PLANTED.email}' '${PLANTED.signed}' >> ${FOLDER}/README.md` }), tip = w.tip();
  const cases = [["source-a.md", record({ body: PLANTED.token }), PLANTED.token], ["source-a.md", record({ body: "https://github.com/acme/hidden" }), "acme/hidden"],
    ["source-a.md", record({ title: PLANTED.token }), PLANTED.token], ["source-index.md", record(), PLANTED.email]] as const;
  for (const [name, text, value] of cases) {
    const { code, out, err, json } = publish(draft(name, text));
    expect(code).toBe(1);
    expect(json).toMatchObject({ status: "refused", record: expect.stringContaining(name) });
    expect(out + err).not.toContain(value);
  }
  expect(w.tip()).toBe(tip);
  expect(git(w.root, "--git-dir", w.bare, "for-each-ref", "--format=%(refname)")).toBe("refs/heads/main");
});

test("a bare private name waits for a confirmation", () => {
  const { w, draft, publish } = setup(), tip = w.tip(), file = draft("source-a.md", record({ body: "A hidden cost." }));
  expect(publish(file)).toMatchObject({ code: 1, json: { status: "confirm-names", names: [{ file: `${FOLDER}/source-a.md` }] } });
  expect(w.tip()).toBe(tip);
  expect(publish(file, "--confirm-names").json.status).toBe("published");
});

test("nothing is pushed when GitHub does not answer", () => {
  const { w, draft, publish } = setup({}, { fail: "visibility" }), tip = w.tip();
  expect(publish(draft("source-a.md", record()))).toMatchObject({ code: 1, json: { status: "failed", reason: expect.stringContaining("GitHub") } });
  expect(w.tip()).toBe(tip);
});

test("a repository joins only when asked, with the line and the record in one commit", () => {
  const { w, draft, publish } = setup({ "AGENTS.md": "# Rules" }), count = commits(w), file = draft("source-a.md", record());
  expect(publish(file)).toMatchObject({ code: 1, json: { status: "not-joined", record: file } });
  expect(commits(w)).toBe(count);
  expect(publish(file, "--join").json.status).toBe("published");
  expect(commits(w)).toBe(count + 1);
  expect(w.show("AGENTS.md")).toBe("# Rules\n\nResearch sources: docs/research/sources/\n");
  expect(w.show(INDEX)).toContain("source-a.md");
});

test("a source titled like an instruction file cannot become one", () => {
  const { w, draft, publish } = setup();
  for (const name of ["AGENTS", "CLAUDE", "README"]) {
    expect(publish(draft(`${name}.md`, record({ title: name }))).json).toMatchObject({ status: "failed", reason: expect.stringContaining("source-<slug>.md") });
    expect(publish(draft(`source-${name.toLowerCase()}.md`, record({ title: name }))).json.status).toBe("published");
  }
  expect(run(w.root, ["git", "--git-dir", w.bare, "ls-tree", "--name-only", "main", `${FOLDER}/`]).out).toBe(["agents", "claude", "readme"].map(name => `${FOLDER}/source-${name}.md\n`).join(""));
});
