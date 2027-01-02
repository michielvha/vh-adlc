import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { settings } from "../../../plugins/vh-adlc/scripts/items/settings";
import { fixture, commit, git } from "./fixture";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(300_000);

let f: ReturnType<typeof fixture>;
afterEach(() => f.end());
const put = (text: string) => { mkdirSync(join(f.work, ".vh-adlc"), { recursive: true }); writeFileSync(join(f.work, ".vh-adlc/items.yaml"), text); return commit(f.work, `s${text.length}`); };
const read = () => settings(f.context.run, f.work, "main");

test("settings come from the default branch on origin, never from a checkout", () => {
  f = fixture();
  expect(read()).toBeUndefined();
  put("schema_version: 1\nmax_running: 9\n"); expect(read()).toBeUndefined();
  git(f.work, "push", "-q", "origin", "main");
  const sha = git(f.work, "rev-parse", "HEAD");
  expect(read()).toEqual({ revision: sha, max_running: 9, disposable: [], scripts: [], resources: {}, worktrees: "../work-wt" });
  put("schema_version: 1\nmax_running: 1\n"); expect(read()!.max_running).toBe(9);
});

test("a full file is read and anything unknown or unsafe is refused by name", () => {
  f = fixture();
  put("schema_version: 1\nworktrees: ../trees\ndisposable: [node_modules/]\nscripts: [scripts/db.sh]\nresources:\n  database:\n    create: sh scripts/db.sh create\n    remove: sh scripts/db.sh remove\n");
  git(f.work, "push", "-q", "origin", "main");
  expect(read()).toMatchObject({ worktrees: "../trees", disposable: ["node_modules/"], resources: { database: { remove: "sh scripts/db.sh remove" } } });
  expect(read()!.max_running).toBeUndefined();
  for (const [text, word] of [["schema_version: 2\n", "schema_version"], ["schema_version: 1\nextra: 1\n", "extra"], ["schema_version: 1\nmax_running: 0\n", "max_running"], ["schema_version: 1\nresources: {db: {create: x}}\n", "remove"], ["schema_version: 1\nscripts: [../x]\n", "scripts"], ["schema_version: 1\ndisposable: [\"\"]\n", "disposable"]]) {
    put(text!); git(f.work, "push", "-q", "origin", "main"); expect(read).toThrow(word!);
  }
});

test("the example files in the guide and the reference are valid", () => {
  f = fixture();
  const root = join(import.meta.dir, "../../..");
  for (const page of ["plugins/vh-adlc/references/items.md", "docs/user-guides/configuring-a-repository.md"]) {
    const examples = [...readFileSync(join(root, page), "utf8").matchAll(/```yaml\n(schema_version: 1\nmax_running[^`]+)```/g)];
    expect(examples).toHaveLength(1);
    put(examples[0]![1]!); git(f.work, "push", "-q", "origin", "main");
    expect(Object.keys(read()!.resources)).toEqual(["database"]);
  }
});
