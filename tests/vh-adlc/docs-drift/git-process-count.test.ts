/** Readers ask several questions per Git process. Every read stays live, so each refusal is checked after a successful read. */
import "../prepare-binary";
import { afterEach, expect, spyOn, test } from "bun:test";
import { existsSync, mkdtempSync, realpathSync, renameSync, rmSync, truncateSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withRuntimeValidation } from "../../../plugins/vh-adlc/scripts/docs-drift/runtime-validation";
import { captureBareSnapshot, captureRepositoryState, captureSnapshot, checkFreshness, externalArtifactDirectory } from "../../../plugins/vh-adlc/scripts/docs-drift/snapshot";
import { loadCommittedSettings } from "../../../plugins/vh-adlc/scripts/docs-drift/settings";
import { commitAll, git, populateRepository, put } from "./repository-fixture";

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function directory() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-drift-reads-")));
  roots.push(root);
  return root;
}
function fixture() { return populateRepository(directory(), true); }

/** The Git subcommands and settings reads a step starts. The installer runs once per process and is left out. */
function spawned(work: () => unknown): string[] {
  const spawn = spyOn(Bun, "spawnSync");
  try {
    work();
    return spawn.mock.calls.map(([argv]) => {
      if (!Array.isArray(argv)) throw Error("Argument vector required");
      if (argv.includes("settings")) return "settings read";
      return ["ls-tree", "cat-file", "log", "rev-list", "rev-parse", "worktree"].find(name => argv.includes(name)) ?? String(argv[0]);
    }).filter(name => name !== "bash").sort();
  } finally { spawn.mockRestore(); }
}

const snapshotReads = ["cat-file", "log", "ls-tree", "rev-list", "rev-parse", "settings read"];

test("a snapshot and a settings read start few processes and repeat all of them on every call", () => {
  const { repo, commit } = fixture();
  withRuntimeValidation(() => {
    for (let call = 0; call < 2; call++) {
      expect(spawned(() => captureSnapshot(repo, commit))).toEqual(snapshotReads);
      expect(spawned(() => loadCommittedSettings(repo, commit))).toEqual(["cat-file", "ls-tree", "settings read"]);
    }
    expect(captureSnapshot(repo, commit)).toMatchObject(loadCommittedSettings(repo, commit));
  });
  const boundary = spawned(() => captureRepositoryState(repo)).filter(name => name === "rev-parse");
  // One for the root and the history boundary, then HEAD, its branch and the exclude file.
  expect(boundary).toHaveLength(4);
  const artifacts = directory();
  expect(spawned(() => externalArtifactDirectory(artifacts, repo))).toEqual(["rev-parse", "worktree"]);
});

/** An owned bare store that holds the commit and its history. */
function bare(repo: string, commit: string) {
  const store = directory();
  git(store, "init", "--bare", "--template=");
  git(store, "fetch", "--no-tags", "--no-write-fetch-head", "--", repo, commit);
  return store;
}

test.each(["tree", "tag", "blob"])("a bare store refuses an exact %s ID as a snapshot", kind => {
  const { repo, commit } = fixture();
  git(repo, "tag", "-a", "fixture", "-m", "Fixture tag");
  const tag = git(repo, "rev-parse", "refs/tags/fixture"), store = bare(repo, tag);
  expect(captureBareSnapshot(store, commit).source_commit).toBe(commit);
  if (kind === "tag") expect(() => captureBareSnapshot(store, tag)).toThrow("source_commit");
  else expect(() => captureBareSnapshot(store, git(repo, "rev-parse", kind === "tree" ? commit + "^{tree}" : commit + DOCUMENT))).toThrow();
});

test.each(["shallow", "grafts", "missing"])("a bare store that becomes incomplete during a command refuses the next capture: %s", change => {
  const { repo, commit } = fixture(), store = bare(repo, commit);
  withRuntimeValidation(() => {
    captureBareSnapshot(store, commit);
    if (change === "shallow") put(store, "shallow", commit + "\n");
    if (change === "grafts") put(store, "info/grafts", commit + "\n");
    if (change === "missing") {
      const id = git(repo, "rev-parse", commit + DOCUMENT);
      renameSync(join(store, "objects", id.slice(0, 2), id.slice(2)), join(store, "kept"));
    }
    expect(() => captureBareSnapshot(store, commit)).toThrow(change === "shallow" ? "shallow history" : change === "grafts" ? "grafted history" : "missing history objects");
  });
});

function loose(repo: string, object: string) {
  const id = git(repo, "rev-parse", object);
  return join(repo, ".git/objects", id.slice(0, 2), id.slice(2));
}

const DOCUMENT = ":docs/guide.md", SETTINGS = ":.vh-adlc/docs-drift.yaml";
test.each([
  ["missing", "a document blob", DOCUMENT], ["missing", "the settings blob", SETTINGS], ["missing", "a document tree", ":docs"],
  ["missing", "the settings tree", ":.vh-adlc"], ["missing", "the commit", ""],
  ["truncated", "a document blob", DOCUMENT], ["truncated", "the settings blob", SETTINGS], ["truncated", "the settings tree", ":.vh-adlc"],
])("an object %s during a command refuses the next read: %s", (change, _, object) => {
  const { repo, commit } = fixture(), path = loose(repo, commit + object);
  withRuntimeValidation(() => {
    const snapshot = captureSnapshot(repo, commit), settings = loadCommittedSettings(repo, commit);
    expect(existsSync(path)).toBe(true);
    if (change === "missing") renameSync(path, path + ".kept");
    else { chmodSync(path, 0o600); truncateSync(path, 8); }
    expect(() => captureSnapshot(repo, commit)).toThrow();
    // The reader's own refusal, not a YAML failure on bytes it should not have passed on.
    if (object !== DOCUMENT && object !== ":docs") expect(() => loadCommittedSettings(repo, commit)).toThrow(/committed settings file|Git collection failed/u);
    if (change !== "missing") return;
    renameSync(path + ".kept", path);
    expect(captureSnapshot(repo, commit)).toEqual(snapshot);
    expect(loadCommittedSettings(repo, commit)).toEqual(settings);
  });
});

test("an object of an earlier commit missing during a command refuses the next capture", () => {
  const { repo, commit: first } = fixture();
  put(repo, "docs/guide.md", "# Second guide\n");
  const commit = commitAll(repo), path = loose(repo, first + DOCUMENT);
  withRuntimeValidation(() => {
    captureSnapshot(repo, commit);
    renameSync(path, path + ".kept");
    expect(() => captureSnapshot(repo, commit)).toThrow("missing history objects");
  });
});

test("snapshots and repository state are captured at the repository root only", () => {
  const { repo, commit } = fixture();
  expect(() => captureSnapshot(join(repo, "docs"), commit)).toThrow("repository root required");
  expect(() => captureRepositoryState(join(repo, "docs"))).toThrow("repository root required");
});

test.each(["shallow", "grafts"])("history made incomplete during a command refuses the next capture: %s", kind => {
  const { repo } = fixture();
  put(repo, "docs/guide.md", "# Second guide\n");
  const commit = commitAll(repo);
  withRuntimeValidation(() => {
    captureSnapshot(repo, commit);
    put(repo, kind === "shallow" ? ".git/shallow" : ".git/info/grafts", commit + "\n");
    expect(() => captureSnapshot(repo, commit)).toThrow(kind === "shallow" ? "shallow history" : "grafted history");
  });
});

test("a history read that starts failing during a command cannot pass freshness", () => {
  const { repo, commit } = fixture();
  withRuntimeValidation(() => {
    const snapshot = captureSnapshot(repo, commit);
    expect(checkFreshness(snapshot, commit).fresh).toBe(true);
    git(repo, "config", "log.abbrevCommit", "not-a-boolean");
    expect(checkFreshness(snapshot, commit)).toMatchObject({ fresh: false, diagnostic: "unavailable-history-or-comparison" });
  });
});

test.each(["tree", "tag", "blob"])("an exact %s ID is not a commit", kind => {
  const { repo, commit } = fixture();
  git(repo, "tag", "-a", "fixture", "-m", "Fixture tag");
  if (kind === "tag") expect(() => captureSnapshot(repo, git(repo, "rev-parse", "refs/tags/fixture"))).toThrow("source_commit");
  const id = git(repo, "rev-parse", kind === "tree" ? commit + "^{tree}" : kind === "tag" ? "refs/tags/fixture" : commit + DOCUMENT);
  expect(() => captureSnapshot(repo, id)).toThrow();
  expect(() => loadCommittedSettings(repo, id)).toThrow();
});

/** Build a tree whose .vh-adlc directory holds exactly these entries. */
function withSettingsDirectory(entries: (blob: string, emptyTree: string) => string[]) {
  const { repo, commit } = fixture();
  const make = (rows: string[]) => {
    const run = Bun.spawnSync(["git", "mktree"], { cwd: repo, stdin: Buffer.from(rows.join("\n") + (rows.length ? "\n" : "")), stdout: "pipe", stderr: "pipe" });
    if (run.exitCode !== 0) throw Error(run.stderr.toString());
    return run.stdout.toString().trim();
  };
  const rows = git(repo, "ls-tree", commit).split("\n").filter(row => !row.endsWith("\t.vh-adlc"));
  const settings = make(entries(git(repo, "rev-parse", commit + SETTINGS), make([])));
  return { repo, commit: git(repo, "commit-tree", make([...rows, `040000 tree ${settings}\t.vh-adlc`]), "-m", "Crafted settings directory") };
}

test.each([
  ["a JSON file", "settings suffix conflict", (blob: string) => [`100644 blob ${blob}\tdocs-drift.json`, `100644 blob ${blob}\tdocs-drift.yaml`]],
  ["a yml file", "settings suffix conflict", (blob: string) => [`100644 blob ${blob}\tdocs-drift.yaml`, `100644 blob ${blob}\tdocs-drift.yml`]],
  ["an empty JSON directory", "settings suffix conflict", (blob: string, tree: string) => [`040000 tree ${tree}\tdocs-drift.json`, `100644 blob ${blob}\tdocs-drift.yaml`]],
  ["an empty yml directory", "settings suffix conflict", (blob: string, tree: string) => [`100644 blob ${blob}\tdocs-drift.yaml`, `040000 tree ${tree}\tdocs-drift.yml`]],
  ["a symlink", "committed settings file", (blob: string) => [`120000 blob ${blob}\tdocs-drift.yaml`]],
  ["a directory", "committed settings file", (_: string, tree: string) => [`040000 tree ${tree}\tdocs-drift.yaml`]],
  ["a file and a directory of one name", "committed settings file", (blob: string, tree: string) => [`100644 blob ${blob}\tdocs-drift.yaml`, `040000 tree ${tree}\tdocs-drift.yaml`]],
  ["two entries of one name", "committed settings file", (blob: string) => [`100644 blob ${blob}\tdocs-drift.yaml`, `100755 blob ${blob}\tdocs-drift.yaml`]],
  ["no settings", "committed settings file", (blob: string) => [`100644 blob ${blob}\tdocs-drift.yaml.bak`]],
])("both readers refuse settings committed as %s", (_, reason, entries) => {
  const { repo, commit } = withSettingsDirectory(entries);
  expect(() => loadCommittedSettings(repo, commit)).toThrow(reason);
  expect(() => captureSnapshot(repo, commit)).toThrow(reason);
  expect(() => captureBareSnapshot(bare(repo, commit), commit)).toThrow(reason);
});

test("an executable settings file stays accepted by both readers", () => {
  const { repo, commit } = withSettingsDirectory(blob => [`100755 blob ${blob}\tdocs-drift.yaml`]);
  expect(captureSnapshot(repo, commit)).toMatchObject(loadCommittedSettings(repo, commit));
});

test("a path holding a newline still finds the repository's grafts", () => {
  const { repo, commit } = populateRepository(join(directory(), "line\nbreak"), true);
  expect(captureSnapshot(repo, commit).source_commit).toBe(commit);
  put(repo, ".git/info/grafts", commit + "\n");
  expect(() => captureSnapshot(repo, commit)).toThrow("grafted history");
});

test("a file named like the revision does not stand in for a missing commit", () => {
  const { repo, commit } = fixture(), missing = (commit[0] === "0" ? "1" : "0") + commit.slice(1);
  put(repo, missing + "^{commit}", "");
  expect(() => captureSnapshot(repo, missing)).toThrow("missing history objects");
});
