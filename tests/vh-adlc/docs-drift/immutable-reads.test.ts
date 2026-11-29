/** One operation reuses content a commit ID determines. Everything that could change under it stays live. */
import "../prepare-binary";
import { afterEach, expect, spyOn, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as publication from "../../../plugins/vh-adlc/scripts/docs-drift/publication-controller";
import * as closure from "../../../plugins/vh-adlc/scripts/docs-drift/closure-controller";
import * as journals from "../../../plugins/vh-adlc/scripts/docs-drift/journal";
import * as settings from "../../../plugins/vh-adlc/scripts/docs-drift/settings";
import { commitReads, withImmutableReads } from "../../../plugins/vh-adlc/scripts/docs-drift/immutable-reads";
import { withRuntimeValidation } from "../../../plugins/vh-adlc/scripts/docs-drift/runtime-validation";
import { captureSnapshot } from "../../../plugins/vh-adlc/scripts/docs-drift/snapshot";
const { loadCommittedSettings } = settings;
import { commitAll, git, populateRepository, put } from "./repository-fixture";

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-drift-reads-")));
  roots.push(root);
  return populateRepository(root, true);
}

/** The Git subcommands and settings reads a step starts. The installer runs once per process and is left out. */
function spawned(work: () => void): string[] {
  const spawn = spyOn(Bun, "spawnSync");
  try {
    work();
    return spawn.mock.calls.map(([argv]) => {
      if (!Array.isArray(argv)) throw Error("Argument vector required");
      if (argv.includes("settings")) return "settings read";
      return ["ls-tree", "cat-file", "log", "rev-list", "rev-parse"].find(name => argv.includes(name)) ?? String(argv[0]);
    }).filter(name => name !== "bash").sort();
  } finally { spawn.mockRestore(); }
}

/** Repository root, shallow and graft state, and object presence. */
const live = ["rev-list", "rev-parse", "rev-parse"];
const full = [...live, "cat-file", "cat-file", "log", "ls-tree", "ls-tree", "ls-tree", "ls-tree", "rev-parse", "settings read"].sort();

test("a command reads a commit's content once and keeps its completeness checks live", () => {
  const { repo, commit } = fixture();
  const capture = () => captureSnapshot(repo, commit);
  // Outside an operation, every capture reads everything.
  expect(spawned(capture)).toEqual(full);
  expect(spawned(capture)).toEqual(full);
  // Each command starts cold.
  for (let command = 0; command < 2; command++) withRuntimeValidation(() => {
    expect(spawned(capture)).toEqual(full);
    const first = capture();
    expect(spawned(() => expect(capture()).toEqual(first))).toEqual(live);
    expect(spawned(() => expect(loadCommittedSettings(repo, commit).settings).toEqual(first.settings))).toEqual(["cat-file"]);
  });
});

test("another commit and another repository have their own content", () => {
  const { repo, commit } = fixture();
  put(repo, "docs/guide.md", "# Second guide\n");
  const second = commitAll(repo), other = fixture();
  withImmutableReads(() => {
    const guide = (root: string, source: string) => captureSnapshot(root, source).blobs.find(blob => blob.path === "docs/guide.md")?.bytes.toString();
    expect(guide(repo, commit)).toBe("# Guide\n");
    expect(guide(repo, second)).toBe("# Second guide\n");
    expect(guide(repo, commit)).toBe("# Guide\n");
    expect(() => captureSnapshot(other.repo, second)).toThrow();
    expect(() => loadCommittedSettings(other.repo, second)).toThrow();
  });
});

test("one caller's change to a result does not reach another caller", () => {
  const { repo, commit } = fixture();
  withImmutableReads(() => {
    const expected = captureSnapshot(repo, commit), changed = captureSnapshot(repo, commit);
    changed.blobs[0].bytes.fill(0);
    changed.blobs[0].path = "changed";
    changed.blobs.length = 1;
    changed.settings.roots.push("changed");
    expect(captureSnapshot(repo, commit)).toEqual(expected);
  });
});

function loose(repo: string, object: string) {
  const id = git(repo, "rev-parse", object);
  return join(repo, ".git/objects", id.slice(0, 2), id.slice(2));
}

test.each([
  ["a document blob", ":docs/guide.md"], ["the settings blob", ":.vh-adlc/docs-drift.yaml"], ["a tree", ":docs"], ["the commit", ""],
])("an object removed during a command refuses the next capture: %s", (_, object) => {
  const { repo, commit } = fixture(), path = loose(repo, commit + object);
  withRuntimeValidation(() => {
    const before = captureSnapshot(repo, commit);
    expect(existsSync(path)).toBe(true);
    renameSync(path, path + ".kept");
    expect(() => captureSnapshot(repo, commit)).toThrow();
    renameSync(path + ".kept", path);
    expect(captureSnapshot(repo, commit)).toEqual(before);
  });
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

test.each([["", "source_commit"], [":.vh-adlc/docs-drift.yaml", "committed settings file"]])("settings reuse still needs its objects in the repository: %p", (object, reason) => {
  const { repo, commit } = fixture(), path = loose(repo, commit + object);
  withRuntimeValidation(() => {
    loadCommittedSettings(repo, commit);
    renameSync(path, path + ".kept");
    expect(() => loadCommittedSettings(repo, commit)).toThrow(reason);
  });
});

test("a tree beyond the retained bound is read again with the same result", () => {
  const { repo, commit } = fixture();
  withImmutableReads(() => {
    const first = captureSnapshot(repo, commit);
    expect(spawned(() => expect(captureSnapshot(repo, commit)).toEqual(first))).toEqual([...live, "cat-file", "ls-tree"].sort());
  }, 10);
});

test("refused settings are not kept", () => {
  const { repo } = fixture();
  put(repo, ".vh-adlc/docs-drift.yaml", "schema_version: 9\n");
  const commit = commitAll(repo);
  withImmutableReads(() => {
    for (let read = 0; read < 2; read++)
      expect(spawned(() => expect(() => loadCommittedSettings(repo, commit)).toThrow("versions"))).toContain("settings read");
  });
});

test("a path holding a newline still finds the repository's grafts", () => {
  const parent = realpathSync(mkdtempSync(join(tmpdir(), "vh-drift-reads-")));
  roots.push(parent);
  const { repo, commit } = populateRepository(join(parent, "line\nbreak"), true);
  expect(captureSnapshot(repo, commit).source_commit).toBe(commit);
  put(repo, ".git/info/grafts", commit + "\n");
  expect(() => captureSnapshot(repo, commit)).toThrow("grafted history");
});

test.each([
  ["checkPublication", publication.checkPublication], ["publishPublication", publication.publishPublication],
  ["resumePublication", publication.resumePublication], ["checkClosurePublication", closure.checkClosurePublication],
  ["publishClosure", closure.publishClosure], ["resumeClosure", closure.resumeClosure],
])("one controller call is one operation: %s", async (_, controller) => {
  const { repo, commit } = fixture(), artifacts = realpathSync(mkdtempSync(join(tmpdir(), "vh-drift-reads-")));
  roots.push(artifacts);
  const scopes: unknown[] = [], stop = () => { scopes.push(commitReads(repo, commit)); throw Error("stop here"); };
  const spies = [spyOn(settings, "loadCommittedSettings").mockImplementation(stop), spyOn(journals, "readJournal").mockImplementation(stop)];
  try {
    const options = { repo, source: commit, candidate_repo: repo, candidate: commit, artifact_root: artifacts, journal_directory: artifacts + "/journal" };
    mkdirSync(options.journal_directory);
    for (let call = 0; call < 2; call++) await Promise.resolve(controller(options as never)).catch(() => {});
  } finally { for (const spy of spies) spy.mockRestore(); }
  // The first read of each call sees its own scope.
  expect(scopes).toHaveLength(2);
  expect(scopes[0]).toBeDefined(); expect(scopes[1]).toBeDefined(); expect(scopes[0]).not.toBe(scopes[1]);
  expect(commitReads(repo, commit)).toBeUndefined();
});
