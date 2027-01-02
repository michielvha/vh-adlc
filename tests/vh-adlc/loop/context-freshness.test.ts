// The loop context reports, for every file it lists, whether the local copy matches origin's default
// branch tip and which version an operation reads (docs/specs/instruction-freshness.md).
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { loopContext } from "../../../plugins/vh-adlc/scripts/loop/procedure";
import { loadLoopSettings } from "../../../plugins/vh-adlc/scripts/loop/settings";

const CLI = resolve(import.meta.dir, "../../../plugins/vh-adlc/scripts/loop/cli.ts");
const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

const ENV = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
function git(root: string, ...args: string[]) {
  const run = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe", env: { ...process.env, ...ENV } });
  if (run.exitCode !== 0) throw Error(`git ${args.join(" ")}: ${run.stderr.toString()}`);
  return run.stdout.toString().trim();
}
function scratch(prefix: string) { const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix))); made.push(dir); return dir; }
function write(root: string, files: Record<string, string | null>) {
  for (const [path, text] of Object.entries(files)) {
    if (text === null) { rmSync(join(root, path), { force: true }); continue; }
    mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text);
  }
}
function commit(root: string, files: Record<string, string | null>, message = "change") {
  write(root, files); git(root, "add", "-A"); git(root, "commit", "-q", "-m", message); return git(root, "rev-parse", "HEAD");
}
const settings = (files: string[], procedure?: string, lenses: string[] = []) =>
  `schema_version: 1\ninstruction_files:\n${files.map(file => `  - ${file}\n`).join("")}` +
  (procedure ? `project_procedure: ${procedure}\n` : "") +
  (lenses.length ? `lenses:\n${lenses.map(name => `  - name: ${name}\n    check: Check ${name}.\n    severity: nit\n`).join("")}` : "");

/** A seed repository that publishes to a bare origin, and a clone of it. Advance origin by committing in the seed and pushing. */
function fixture(files: Record<string, string>) {
  const seed = scratch("vh-fresh-seed-"), origin = scratch("vh-fresh-origin-"), parent = scratch("vh-fresh-clone-");
  git(seed, "init", "-q", "-b", "main"); commit(seed, files, "first");
  git(origin, "init", "-q", "--bare", "-b", "main");
  git(origin, "config", "maintenance.auto", "false");
  git(seed, "remote", "add", "origin", origin); git(seed, "push", "-q", "origin", "main");
  git(parent, "clone", "-q", "--no-local", origin, "clone");
  const clone = join(parent, "clone");
  git(clone, "config", "user.name", "t"); git(clone, "config", "user.email", "t@example.invalid");
  const advance = (change: Record<string, string | null>) => { const sha = commit(seed, change, "advance"); git(seed, "push", "-q", "origin", "main"); return sha; };
  return { seed, origin, clone, advance };
}

type Entry = { path: string; state: string; read: string | null; reason?: string };
type Freshness = { default_branch: string; tip: string | null; reason?: string; settings: Entry & { error?: string }; files: Entry[] };
function context(repo: string, ...extra: string[]) {
  const run = Bun.spawnSync([process.execPath, CLI, "context", "--repo", repo, ...extra], { stdout: "pipe", stderr: "pipe",
    env: { ...process.env, XDG_CONFIG_HOME: join(tmpdir(), "vh-fresh-no-override"), GIT_TERMINAL_PROMPT: "0" }, timeout: 90_000 });
  const out = run.stdout.toString();
  return { code: run.exitCode, stderr: run.stderr.toString(), json: JSON.parse(out || "{}") as { read: string[]; lenses: unknown[]; lensText: string; feature_guide: string; plugin: unknown; freshness: Freshness } };
}
const byPath = (freshness: Freshness) => Object.fromEntries(freshness.files.map(entry => [entry.path, entry]));

describe("per-file states against the default branch tip", () => {
  test("stale, current and edited files each report their state and the version to read (AC-01, AC-02)", () => {
    const { clone, advance } = fixture({
      ".vh-adlc/loop.yaml": settings(["AGENTS.md", "a.md", "b.md", "c.md"], "agents/procedure.md"),
      "AGENTS.md": "rules v1\n", "agents/procedure.md": "procedure v1\n", "a.md": "same\n", "b.md": "b v1\n", "c.md": "c v1\n",
    });
    const tip = advance({ "AGENTS.md": "rules v2\n", "agents/procedure.md": "procedure v2\n", "b.md": "b v2 at tip\n", "c.md": "c v2 at tip\n" });
    commit(clone, { "b.md": "b edited on this branch\n" });
    write(clone, { "c.md": "c edited, not committed\n" });

    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.tip).toBe(tip);
    expect(json.freshness.default_branch).toBe("main");
    expect(json.read).toEqual(["AGENTS.md", "a.md", "b.md", "c.md", "agents/procedure.md"]);
    const files = byPath(json.freshness);
    expect(files["AGENTS.md"]).toEqual({ path: "AGENTS.md", state: "stale", read: `${tip}:AGENTS.md` });
    expect(files["agents/procedure.md"]).toEqual({ path: "agents/procedure.md", state: "stale", read: `${tip}:agents/procedure.md` });
    expect(files["a.md"]).toEqual({ path: "a.md", state: "current", read: "a.md" });
    expect(files["b.md"]).toEqual({ path: "b.md", state: "edited", read: "b.md" });
    expect(files["c.md"]).toEqual({ path: "c.md", state: "edited", read: "c.md" });
    expect(json.freshness.files.map(entry => entry.path)).toEqual(json.read);
    expect(git(clone, "show", files["AGENTS.md"].read!)).toBe("rules v2");
    expect(git(clone, "show", files["agents/procedure.md"].read!)).toBe("procedure v2");
  });

  test("a listed file the tip deleted reads as removed while this branch keeps its own settings (AC-04)", () => {
    const { clone, advance } = fixture({
      ".vh-adlc/loop.yaml": settings(["AGENTS.md", "d.md"]), "AGENTS.md": "rules\n", "d.md": "d\n",
    });
    advance({ "d.md": null, ".vh-adlc/loop.yaml": settings(["AGENTS.md"]) });
    commit(clone, { ".vh-adlc/loop.yaml": settings(["AGENTS.md", "d.md"], undefined, ["local-lens"]) });

    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("edited");
    expect(byPath(json.freshness)["d.md"]).toEqual({ path: "d.md", state: "removed", read: null });
    expect(byPath(json.freshness)["AGENTS.md"].state).toBe("current");
  });
});

// docs/specs/context-freshness-hardening.md: what a reported path holds.
const OUTSIDE = "the working-tree path resolves outside the checkout or into .git";
const ABSENT = "the local copy is absent";
/** Replaces path with a symlink to target (relative to the link's directory) and commits it. */
function link(root: string, path: string, target: string) {
  rmSync(join(root, path), { recursive: true, force: true });
  mkdirSync(dirname(join(root, path)), { recursive: true });
  symlinkSync(target, join(root, path));
}

describe("what a reported path holds", () => {
  test.each([
    ["a file outside the checkout", (clone: string) => { const outside = join(scratch("vh-fresh-outside-"), "x.md"); writeFileSync(outside, "extra\n"); return outside; }],
    ["a file under .git", (clone: string) => join(clone, ".git", "HEAD")],
  ])("a tip-listed path whose working-tree copy is a symlink to %s is unverified with nothing to read (AC-03)", (_name, target) => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n" });
    advance({ "extra.md": "extra\n", ".vh-adlc/loop.yaml": settings(["AGENTS.md", "extra.md"]) });
    link(clone, "extra.md", target(clone));
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("stale");
    expect(byPath(json.freshness)["extra.md"]).toEqual({ path: "extra.md", state: "unverified", read: null, reason: OUTSIDE });
  });

  test("a tip that turns a listed file into an in-tree symlink names the target's content (AC-04)", () => {
    const { seed, clone } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md", "SAME.md"]), "AGENTS.md": "v1\n", "SAME.md": "same\n" });
    write(seed, { "docs/rules.md": "v2\n", "docs/same.md": "same\n" });
    link(seed, "AGENTS.md", "docs/rules.md");
    link(seed, "SAME.md", "docs/same.md");
    git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", "links"); git(seed, "push", "-q", "origin", "main");
    const tip = git(seed, "rev-parse", "HEAD");
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    const files = byPath(json.freshness);
    expect(files["AGENTS.md"]).toEqual({ path: "AGENTS.md", state: "stale", read: `${tip}:docs/rules.md` });
    expect(git(clone, "show", files["AGENTS.md"].read!)).toBe("v2");
    expect(files["SAME.md"]).toEqual({ path: "SAME.md", state: "current", read: "SAME.md" });
  });

  test("a tip that turns a listed file's parent directory into an in-tree symlink names the target's content (AC-04)", () => {
    const { seed, clone } = fixture({ ".vh-adlc/loop.yaml": settings(["guide/rules.md", "kept/rules.md"]), "guide/rules.md": "v1\n", "kept/rules.md": "k\n" });
    write(seed, { "real/rules.md": "v2\n", "realkept/rules.md": "k\n" });
    link(seed, "guide", "real");
    link(seed, "kept", "realkept");
    git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", "linked directories"); git(seed, "push", "-q", "origin", "main");
    const tip = git(seed, "rev-parse", "HEAD");
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    const files = byPath(json.freshness);
    expect(files["guide/rules.md"]).toEqual({ path: "guide/rules.md", state: "stale", read: `${tip}:real/rules.md` });
    expect(git(clone, "show", files["guide/rules.md"].read!)).toBe("v2");
    expect(files["kept/rules.md"]).toEqual({ path: "kept/rules.md", state: "current", read: "kept/rules.md" });
  });

  test("a tip that puts a directory where a listed file was reports it removed (AC-05)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md", "d.md"]), "AGENTS.md": "rules\n", "d.md": "d\n" });
    advance({ "d.md": null, "d.md/inner.md": "now a directory\n" });
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(byPath(json.freshness)["d.md"]).toEqual({ path: "d.md", state: "removed", read: null });
  });

  test("a listed file the merge base holds and this checkout lacks has nothing to read (AC-06)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n", "b.md": "b\n" });
    advance({ ".vh-adlc/loop.yaml": settings(["AGENTS.md", "b.md"]) });
    rmSync(join(clone, "b.md"));
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("stale");
    expect(byPath(json.freshness)["b.md"]).toEqual({ path: "b.md", state: "edited", read: null, reason: ABSENT });
  });
});

describe("a listed path written with ./ (implementation review R-2)", () => {
  test("a tip that links the listed file to changed content reports stale with the resolved path (AC-04)", () => {
    const { seed, clone } = fixture({ ".vh-adlc/loop.yaml": settings(["./guide/rules.md"]), "guide/rules.md": "v1\n" });
    write(seed, { "real/rules.md": "v2\n" });
    link(seed, "guide", "real");
    git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", "linked directory"); git(seed, "push", "-q", "origin", "main");
    const tip = git(seed, "rev-parse", "HEAD");
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "stale", read: `${tip}:real/rules.md` });
  });

  test("a tip that puts a directory at the listed path reports removed (AC-05)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["./guide/rules.md"]), "guide/rules.md": "v1\n" });
    advance({ "guide/rules.md": null, "guide/rules.md/inner.md": "now a directory\n" });
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "removed", read: null });
  });

  test("a tip-listed file the merge base holds and this checkout lacks has nothing to read (AC-06)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n", "guide/rules.md": "v1\n" });
    advance({ ".vh-adlc/loop.yaml": settings(["AGENTS.md", "./guide/rules.md"]) });
    rmSync(join(clone, "guide/rules.md"));
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "edited", read: null, reason: ABSENT });
  });
});

describe("a symlink whose target ends in / (implementation re-check R-3)", () => {
  /** A repository where guide -> real/ holds rules.md at the merge base. */
  function linked() {
    const made = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n", "real/rules.md": "v1\n" });
    link(made.seed, "guide", "real/");
    write(made.seed, { ".vh-adlc/loop.yaml": settings(["AGENTS.md", "./guide/rules.md"]) });
    git(made.seed, "add", "-A"); git(made.seed, "commit", "-q", "-m", "link guide"); git(made.seed, "push", "-q", "origin", "main");
    git(made.clone, "pull", "-q", "--ff-only");
    return made;
  }

  test("changed content behind the link reports stale with the resolved path (AC-04)", () => {
    const { clone, advance } = linked();
    const tip = advance({ "real/rules.md": "v2\n" });
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "stale", read: `${tip}:real/rules.md` });
    expect(git(clone, "show", `${tip}:real/rules.md`)).toBe("v2");
  });

  test("a directory at the resolved path reports removed (AC-05)", () => {
    const { clone, advance } = linked();
    advance({ "real/rules.md": null, "real/rules.md/inner.md": "now a directory\n" });
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "removed", read: null });
  });

  test("a missing local copy has nothing to read (AC-06)", () => {
    // Only the tip's settings list the file, so the local settings still load without it.
    const { seed, clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n", "real/rules.md": "v1\n" });
    link(seed, "guide", "real/");
    git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", "link guide"); git(seed, "push", "-q", "origin", "main");
    git(clone, "pull", "-q", "--ff-only");
    advance({ ".vh-adlc/loop.yaml": settings(["AGENTS.md", "./guide/rules.md"]) });
    rmSync(join(clone, "real/rules.md"));
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "edited", read: null, reason: ABSENT });
  });
});

describe("a link target that climbs out of another link (implementation re-check R-4)", () => {
  // guide -> alias/../docs/ with alias -> nested/section resolves, as the file system does, to nested/docs,
  // not to the lexical docs/ at the root.
  function chained(listLocally: boolean) {
    const made = fixture({ ".vh-adlc/loop.yaml": settings(listLocally ? ["AGENTS.md", "./guide/rules.md"] : ["AGENTS.md"]),
      "AGENTS.md": "rules\n", "docs/rules.md": "unrelated root rules\n", "nested/docs/rules.md": "v1\n", "nested/section/keep.md": "k\n" });
    return made;
  }
  function linkChain(seed: string, settingsFiles: string[]) {
    link(seed, "alias", "nested/section");
    link(seed, "guide", "alias/../docs/");
    write(seed, { ".vh-adlc/loop.yaml": settings(settingsFiles) });
    git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", "chain links"); git(seed, "push", "-q", "origin", "main");
  }

  test("changed content behind the chain reports stale with the physical path (AC-04)", () => {
    const { seed, clone, advance } = chained(false);
    linkChain(seed, ["AGENTS.md", "./guide/rules.md"]);
    git(clone, "pull", "-q", "--ff-only");
    const tip = advance({ "nested/docs/rules.md": "v2\n" });
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "stale", read: `${tip}:nested/docs/rules.md` });
    expect(git(clone, "show", `${tip}:nested/docs/rules.md`)).toBe("v2");
  });

  test("a directory at the physical path reports removed (AC-05)", () => {
    const { seed, clone, advance } = chained(false);
    linkChain(seed, ["AGENTS.md", "./guide/rules.md"]);
    git(clone, "pull", "-q", "--ff-only");
    advance({ "nested/docs/rules.md": null, "nested/docs/rules.md/inner.md": "now a directory\n" });
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "removed", read: null });
  });

  test("a missing local copy behind the chain has nothing to read (AC-06)", () => {
    const { seed, clone, advance } = chained(false);
    // Without a root docs/rules.md, a lexical lookup finds nothing at either commit.
    write(seed, { "docs/rules.md": null });
    linkChain(seed, ["AGENTS.md"]);
    git(clone, "pull", "-q", "--ff-only");
    advance({ ".vh-adlc/loop.yaml": settings(["AGENTS.md", "./guide/rules.md"]) });
    rmSync(join(clone, "nested/docs/rules.md"));
    const { json } = context(clone, "--default-branch", "main");
    expect(byPath(json.freshness)["./guide/rules.md"]).toEqual({ path: "./guide/rules.md", state: "edited", read: null, reason: ABSENT });
  });
});

describe("a symlink target with significant spaces (#313)", () => {
  test.each([
    ["a leading space", " rules.md"],
    ["a trailing space", "rules.md "],
  ])("a listed file links to a filename with %s and reports its content (AC-04)", (_name, target) => {
    const { seed, clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["guide.md"]), "guide.md": "v1\n" });
    link(seed, "guide.md", target);
    const tip = advance({ [target]: "v2\n" });

    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    const entry = byPath(json.freshness)["guide.md"];
    expect(entry).toEqual({ path: "guide.md", state: "stale", read: `${tip}:${target}` });
    expect(git(clone, "show", entry.read!)).toBe("v2");
  });

  const listedPath = "./guide/rules.md";
  const targetDirectory = "manuals ";
  const targetPath = `${targetDirectory}/rules.md`;

  function linkedDirectory(listRule: boolean) {
    const made = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n", [targetPath]: "v1\n" });
    link(made.seed, "guide", targetDirectory);
    made.advance(listRule ? { ".vh-adlc/loop.yaml": settings(["AGENTS.md", listedPath]) } : {});
    git(made.clone, "pull", "-q", "--ff-only");
    return made;
  }

  test("a directory replaces the listed file under the linked path (AC-05)", () => {
    const { clone, advance } = linkedDirectory(true);
    advance({ [targetPath]: null, [`${targetPath}/inner.md`]: "now a directory\n" });

    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(byPath(json.freshness)[listedPath]).toEqual({ path: listedPath, state: "removed", read: null });
  });

  test("a missing local copy under the linked path has nothing to read (AC-06)", () => {
    const { clone, advance } = linkedDirectory(false);
    advance({ ".vh-adlc/loop.yaml": settings(["AGENTS.md", listedPath]) });
    rmSync(join(clone, targetPath));

    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("stale");
    expect(byPath(json.freshness)[listedPath]).toEqual({ path: listedPath, state: "edited", read: null, reason: ABSENT });
  });
});

describe("export-ignore on the settings directory (implementation re-check R-3)", () => {
  test("a tip that marks .vh-adlc export-ignore reports the error and keeps the local list", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"], undefined, ["local-lens"]), "AGENTS.md": "rules\n" });
    advance({ ".gitattributes": ".vh-adlc export-ignore\n" });
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.error).toMatch(/export-ignore/);
    expect(json.freshness.settings.read).toBe(".vh-adlc/loop.yaml");
    expect(json.read).toEqual(["AGENTS.md"]);
  });
});

describe("export-ignore on unchanged settings (implementation review R-2)", () => {
  test("a tip that only marks the settings file export-ignore reports the error and keeps the local list (AC-08)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"], undefined, ["local-lens"]), "AGENTS.md": "rules\n" });
    advance({ ".gitattributes": ".vh-adlc/loop.yaml export-ignore\n" });
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("current");
    expect(json.freshness.settings.error).toMatch(/export-ignore/);
    expect(json.freshness.settings.read).toBe(".vh-adlc/loop.yaml");
    expect(json.read).toEqual(["AGENTS.md"]);
  });
});

describe("the checkout stays as it was", () => {
  test("only origin's tracking ref for the default branch moves, even when origin has a new tag (AC-06)", () => {
    const { seed, clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "v1\n" });
    const tip = advance({ "AGENTS.md": "v2\n" });
    git(seed, "tag", "v9.9.9", tip); git(seed, "push", "-q", "origin", "v9.9.9");
    write(clone, { "scratch.txt": "untracked\n" });
    const snapshot = () => ({
      head: git(clone, "rev-parse", "HEAD"), branch: git(clone, "symbolic-ref", "HEAD"),
      status: git(clone, "status", "--porcelain=v2"), tree: git(clone, "write-tree"),
      // A symbolic ref such as origin/HEAD is compared by its target, not by the commit it resolves to.
      refs: git(clone, "for-each-ref", "--format=%(refname) %(if)%(symref)%(then)-> %(symref)%(else)%(objectname)%(end)")
        .split("\n").filter(line => !line.startsWith("refs/remotes/origin/main ")),
    });
    const before = snapshot();
    const { code } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(snapshot()).toEqual(before);
    expect(git(clone, "rev-parse", "refs/remotes/origin/main")).toBe(tip);
    expect(git(clone, "tag", "--list")).toBe("");
  });
});

describe("the fetch writes only its own ref (docs/specs/context-freshness-hardening.md)", () => {
  test("an extra fetch mapping, a configured bundle and FETCH_HEAD stay as they were (AC-02)", () => {
    const { seed, clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "v1\n" });
    git(clone, "config", "--add", "remote.origin.fetch", "+refs/heads/main:refs/remotes/mirror/main");
    git(clone, "fetch", "-q", "origin");
    git(seed, "branch", "secondary");
    const bundle = join(scratch("vh-fresh-bundle-"), "all.bundle");
    git(seed, "bundle", "create", "-q", bundle, "--all");
    git(clone, "config", "fetch.bundleURI", `file://${bundle}`);
    const tip = advance({ "AGENTS.md": "v2\n" });
    const fetchHead = join(clone, ".git", "FETCH_HEAD");
    writeFileSync(fetchHead, "sentinel\n");
    const refs = () => git(clone, "for-each-ref", "--format=%(refname) %(if)%(symref)%(then)-> %(symref)%(else)%(objectname)%(end)")
      .split("\n").filter(line => !line.startsWith("refs/remotes/origin/main "));
    const before = refs();
    const { code } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(refs()).toEqual(before);
    expect(before.some(line => line.startsWith("refs/remotes/mirror/main "))).toBe(true);
    expect(git(clone, "for-each-ref", "refs/bundles")).toBe("");
    expect(readFileSync(fetchHead, "utf8")).toBe("sentinel\n");
    expect(git(clone, "rev-parse", "refs/remotes/origin/main")).toBe(tip);
  });
});

describe("resolving the default branch", () => {
  test("a clone without origin/HEAD still verifies, with and without the flag (AC-08)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "v1\n" });
    const tip = advance({ "AGENTS.md": "v2\n" });
    git(clone, "symbolic-ref", "--delete", "refs/remotes/origin/HEAD");
    for (const extra of [["--default-branch", "main"], []]) {
      const { code, json } = context(clone, ...extra);
      expect(code).toBe(0);
      expect(json.freshness.tip).toBe(tip);
      expect(json.freshness.files.some(entry => entry.state === "unverified")).toBe(false);
      expect(json.freshness.settings.state).not.toBe("unverified");
    }
  });
});

describe("the read rule in the skills and references (AC-07)", () => {
  const PLUGIN = resolve(import.meta.dir, "../../../plugins/vh-adlc");
  // docs/specs/context-freshness-hardening.md (AC-01): the command fails without --repo.
  const COMMAND = "`bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>`";
  const POINTER = "`references/loop-settings.md` (Instruction freshness)";
  const CONVENTIONS = "The conventions revision is always the one `vh-adlc knowledge` resolves from the checkout.";
  const sentences = (text: string) => text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[A-Z`])/);
  const points = (text: string) => sentences(text).some(sentence => sentence.includes(COMMAND) && sentence.includes(POINTER));
  function section(text: string, heading: string): string {
    const match = new RegExp(`^(#+) ${heading}\\s*$`, "m").exec(text);
    if (!match) return "";
    const rest = text.slice(match.index + match[0].length);
    const next = new RegExp(`^#{1,${match[1].length}} `, "m").exec(rest);
    return next ? rest.slice(0, next.index) : rest;
  }
  const ruleOk = (text: string) => ["`--repo <checkout>`", "`--default-branch <default branch>`", "`git show <read>`", CONVENTIONS].every(phrase => section(text, "Instruction freshness").includes(phrase));
  // docs/specs/context-freshness-hardening.md (AC-09): the read rule, word for word.
  const READ = "Read each entry of `freshness.files` as its `read` value says: skip the entry when `read` is `null`, read a path with the file tools and a revision with `git show <read>`.";
  const NOTICE = "Open the report with one notice line for each of `freshness.reason`, every entry `reason` and `freshness.settings.error` that is present.";
  const readRuleOk = (text: string) => { const body = section(text, "Instruction freshness").replace(/\s+/g, " "); return body.includes(READ) && body.includes(NOTICE); };

  test("the pointer pattern accepts the planned sentence and rejects the two wrong ones", () => {
    expect(points("Before acting, run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` and read every file it lists at the version `references/loop-settings.md` (Instruction freshness) names.")).toBe(true);
    expect(points("Before acting, run `bun scripts/loop/cli.ts context --default-branch <default branch>` and read every file it lists at the version `references/loop-settings.md` (Instruction freshness) names.")).toBe(false);
    expect(points("Before acting, read every file `bun scripts/loop/cli.ts context` lists.")).toBe(false);
    expect(points("Run `bun scripts/loop/cli.ts context --default-branch <default branch>`. Read `references/loop-settings.md` (Instruction freshness).")).toBe(false);
  });

  test("the rule pattern accepts the three rule bullets and rejects the conventions sentence alone or replaced", () => {
    const bullets = "## Instruction freshness\n\n- Run `context` with `--repo <checkout>` and `--default-branch <default branch>`.\n- Read each entry of `freshness.files` at its `read` value, a revision with `git show <read>`.\n- " + CONVENTIONS + "\n\n## Next\n";
    expect(ruleOk(bullets)).toBe(true);
    expect(ruleOk("## Instruction freshness\n\n" + CONVENTIONS + "\n")).toBe(false);
    expect(ruleOk(bullets.replace(CONVENTIONS, "The conventions revision is the one the tip's `AGENTS.md` pins."))).toBe(false);
  });

  const pointed = [...["spec", "tasks", "implement", "review", "ship", "investigate", "resume", "orchestrate"].map(name => `skills/vh-adlc-${name}/SKILL.md`), "references/loop.md"];
  test.each(pointed)("%s points to the read rule with the default-branch command", path => {
    expect(points(readFileSync(join(PLUGIN, path), "utf8"))).toBe(true);
  });

  test("references/loop-settings.md states the read rule and keeps the conventions revision from the checkout", () => {
    expect(ruleOk(readFileSync(join(PLUGIN, "references", "loop-settings.md"), "utf8"))).toBe(true);
  });

  test("the read rule pattern accepts the two sentences and rejects today's rule and a wrong null rule (AC-09)", () => {
    const ok = `## Instruction freshness\n\n- ${READ} ${NOTICE}\n`;
    expect(readRuleOk(ok)).toBe(true);
    expect(readRuleOk(ok.replace("skip the entry when `read` is `null`", "read the local copy when `read` is `null`"))).toBe(false);
    expect(readRuleOk("## Instruction freshness\n\n- Read each entry of `freshness.files` at its `read` value: a path with the file tools, a revision with `git show <read>`. Skip `removed` entries. On `unverified`, read the local copies and open the report with a line naming `freshness.reason`.\n")).toBe(false);
  });

  test("references/loop-settings.md states the read rule word for word (AC-09)", () => {
    expect(readRuleOk(readFileSync(join(PLUGIN, "references", "loop-settings.md"), "utf8"))).toBe(true);
  });

  test("no Markdown file in the plugin names the context command without --repo (AC-01)", () => {
    const offenders = Bun.spawnSync(["git", "grep", "-l", "-F", "cli.ts context --default-branch", "--", "*.md"], { cwd: PLUGIN, stdout: "pipe" }).stdout.toString().trim();
    expect(offenders).toBe("");
  });
});

describe("settings behind the tip", () => {
  test("stale local settings take the reading list and lenses from the tip, including a file the clone lacks (AC-03)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n" });
    const tip = advance({ "e.md": "new rule file\n", ".vh-adlc/loop.yaml": settings(["AGENTS.md", "e.md"], undefined, ["tip-lens"]) });

    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings).toEqual({ path: ".vh-adlc/loop.yaml", state: "stale", read: `${tip}:.vh-adlc/loop.yaml` });
    expect(json.read).toEqual(["AGENTS.md", "e.md"]);
    expect(byPath(json.freshness)["e.md"]).toEqual({ path: "e.md", state: "stale", read: `${tip}:e.md` });
    expect(json.lenses).toEqual([{ name: "tip-lens", check: "Check tip-lens.", severity: "nit" }]);
    expect(json.lensText).toBe("- tip-lens (nit): Check tip-lens.");
  });

  test("tip settings that fail to load keep the local list and report the error (AC-03)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"], undefined, ["local-lens"]), "AGENTS.md": "rules\n" });
    advance({ ".vh-adlc/loop.yaml": "schema_version: 2\ninstruction_files:\n  - AGENTS.md\n" });

    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("stale");
    expect(json.freshness.settings.error).toMatch(/schema_version/);
    expect(json.read).toEqual(["AGENTS.md"]);
    expect(json.lenses).toEqual([{ name: "local-lens", check: "Check local-lens.", severity: "nit" }]);
  });
});

describe("the settings source (docs/specs/context-freshness-hardening.md)", () => {
  test("tip settings that fail to load name the local settings as the source read (AC-07)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "rules\n" });
    advance({ ".vh-adlc/loop.yaml": "schema_version: 2\ninstruction_files:\n  - AGENTS.md\n" });
    const { json } = context(clone, "--default-branch", "main");
    expect(json.freshness.settings.error).toMatch(/schema_version/);
    expect(json.freshness.settings.read).toBe(".vh-adlc/loop.yaml");
  });

  test("a tip that deletes the settings file reports them removed with an empty list (AC-07)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"], undefined, ["local-lens"]), "AGENTS.md": "rules\n" });
    advance({ ".vh-adlc/loop.yaml": null });
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings).toEqual({ path: ".vh-adlc/loop.yaml", state: "removed", read: null });
    expect(json.read).toEqual([]);
    expect(json.lenses).toEqual([]);
  });

  test("a tip that deletes a symlinked settings file but keeps its target reports them removed (AC-07)", () => {
    const { seed, clone } = (() => {
      const made = fixture({ ".vh-adlc/policy.yaml": settings(["AGENTS.md"], undefined, ["local-lens"]), "AGENTS.md": "rules\n" });
      link(made.seed, ".vh-adlc/loop.yaml", "policy.yaml");
      git(made.seed, "add", "-A"); git(made.seed, "commit", "-q", "-m", "link settings"); git(made.seed, "push", "-q", "origin", "main");
      git(made.clone, "pull", "-q", "--ff-only");
      return made;
    })();
    rmSync(join(seed, ".vh-adlc/loop.yaml"));
    git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", "unlink settings"); git(seed, "push", "-q", "origin", "main");
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings).toEqual({ path: ".vh-adlc/loop.yaml", state: "removed", read: null });
    expect(json.read).toEqual([]);
    expect(json.lenses).toEqual([]);
  });

  test("a tip that renames the settings file to loop.yml keeps the local list and reports the error (AC-07)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"], undefined, ["local-lens"]), "AGENTS.md": "rules\n" });
    advance({ ".vh-adlc/loop.yaml": null, ".vh-adlc/loop.yml": settings(["AGENTS.md"]) });
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("removed");
    expect(json.freshness.settings.error).toMatch(/loop\.yml/);
    expect(json.freshness.settings.read).toBe(".vh-adlc/loop.yaml");
    expect(json.read).toEqual(["AGENTS.md"]);
    expect(json.lenses).toEqual([{ name: "local-lens", check: "Check local-lens.", severity: "nit" }]);
  });

  test("a tip that marks the settings file export-ignore keeps the local list and names export-ignore (AC-08)", () => {
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"], undefined, ["local-lens"]), "AGENTS.md": "rules\n" });
    advance({ ".gitattributes": ".vh-adlc/loop.yaml export-ignore\n", ".vh-adlc/loop.yaml": settings(["AGENTS.md"], undefined, ["tip-lens"]) });
    const { code, json } = context(clone, "--default-branch", "main");
    expect(code).toBe(0);
    expect(json.freshness.settings.state).toBe("stale");
    expect(json.freshness.settings.error).toMatch(/export-ignore/);
    expect(json.freshness.settings.read).toBe(".vh-adlc/loop.yaml");
    expect(json.read).toEqual(["AGENTS.md"]);
    expect(json.lenses).toEqual([{ name: "local-lens", check: "Check local-lens.", severity: "nit" }]);
  });
});

describe("the packaged command (docs/specs/context-freshness-hardening.md)", () => {
  test("the documented command runs from a git archive export of the plugin against another checkout (AC-10)", () => {
    const repoRoot = resolve(import.meta.dir, "../../..");
    const pkg = scratch("vh-fresh-package-");
    const archive = Bun.spawnSync(["git", "archive", "--format=tar", "HEAD", "plugins/vh-adlc"], { cwd: repoRoot, stdout: "pipe", stderr: "pipe" });
    expect(archive.exitCode).toBe(0);
    expect(Bun.spawnSync(["tar", "-x", "-C", pkg], { stdin: archive.stdout, stdout: "ignore", stderr: "pipe" }).exitCode).toBe(0);
    const { clone, advance } = fixture({ ".vh-adlc/loop.yaml": settings(["AGENTS.md"]), "AGENTS.md": "v1\n" });
    const tip = advance({ "AGENTS.md": "v2\n" });
    // The documented command, run as written from the package directory: bun scripts/loop/cli.ts context --repo <checkout> --default-branch main.
    const run = Bun.spawnSync([process.execPath, "scripts/loop/cli.ts", "context", "--repo", clone, "--default-branch", "main"], {
      cwd: join(pkg, "plugins", "vh-adlc"), stdout: "pipe", stderr: "pipe",
      env: { ...process.env, XDG_CONFIG_HOME: join(tmpdir(), "vh-fresh-no-override"), GIT_TERMINAL_PROMPT: "0" }, timeout: 90_000 });
    expect(run.exitCode).toBe(0);
    const json = JSON.parse(run.stdout.toString()) as { freshness: Freshness };
    expect(byPath(json.freshness)["AGENTS.md"]).toEqual({ path: "AGENTS.md", state: "stale", read: `${tip}:AGENTS.md` });
  });
});

describe("without a usable origin or tip", () => {
  const files = { ".vh-adlc/loop.yaml": settings(["AGENTS.md"], "agents/procedure.md", ["local-lens"]), "AGENTS.md": "rules\n", "agents/procedure.md": "procedure\n" };
  const local = (clone: string) => loopContext(loadLoopSettings(clone, { overridePath: null }));
  function expectUnverified(clone: string, extra: string[], reason: RegExp) {
    const { code, json } = context(clone, ...extra);
    expect(code).toBe(0);
    expect(json.freshness.tip).toBeNull();
    expect(json.freshness.reason).toMatch(reason);
    expect(json.freshness.files.length).toBeGreaterThan(0);
    for (const entry of json.freshness.files) expect(entry).toEqual({ path: entry.path, state: "unverified", read: entry.path });
    expect(json.freshness.settings.state).toBe("unverified");
    expect({ read: json.read, lenses: json.lenses, lensText: json.lensText, feature_guide: json.feature_guide }).toEqual(local(clone));
  }

  test("a clone with no remote (AC-05)", () => {
    const { clone } = fixture(files);
    git(clone, "remote", "remove", "origin");
    expectUnverified(clone, ["--default-branch", "main"], /no origin remote/);
  });

  test("an origin at a missing path, without origin/HEAD or the flag, names --default-branch (AC-05)", () => {
    const { clone } = fixture(files);
    git(clone, "remote", "set-url", "origin", join(clone, "missing-origin"));
    git(clone, "symbolic-ref", "--delete", "refs/remotes/origin/HEAD");
    expectUnverified(clone, [], /--default-branch/);
  });

  test("an origin at a missing path with the flag names the failed fetch (AC-05)", () => {
    const { clone } = fixture(files);
    git(clone, "remote", "set-url", "origin", join(clone, "missing-origin"));
    expectUnverified(clone, ["--default-branch", "main"], /fetching origin\/main failed/);
  });

  test("a held lock on the tracking ref, with origin ahead, names the failed fetch (AC-05)", () => {
    const { clone, advance } = fixture(files);
    advance({ "AGENTS.md": "rules v2\n" });
    const gitDir = git(clone, "rev-parse", "--absolute-git-dir");
    mkdirSync(join(gitDir, "refs", "remotes", "origin"), { recursive: true });
    writeFileSync(join(gitDir, "refs", "remotes", "origin", "main.lock"), "");
    expectUnverified(clone, ["--default-branch", "main"], /fetching origin\/main failed/);
  });

  test("a branch with history unrelated to origin's names the missing merge base (AC-05)", () => {
    const { clone } = fixture(files);
    git(clone, "checkout", "-q", "--orphan", "unrelated");
    commit(clone, { "AGENTS.md": "unrelated rules\n" }, "unrelated root");
    expectUnverified(clone, ["--default-branch", "main"], /merge base/);
  });
});
