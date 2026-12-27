import { afterEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { settings } from "../../../plugins/vh-adlc/scripts/items/settings";
import { fixture, commit, git } from "./fixture";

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
  expect(read()).toEqual({ revision: sha, max_running: 9, disposable: [], scripts: [], resources: {}, worktrees: `${f.work}-wt` });
  put("schema_version: 1\nmax_running: 1\n"); expect(read()!.max_running).toBe(9);
});

test("a full file is read and anything unknown or unsafe is refused by name", () => {
  f = fixture();
  put("schema_version: 1\nworktrees: ../trees\ndisposable: [node_modules/]\nscripts: [scripts/db.sh]\nresources:\n  database:\n    create: sh scripts/db.sh create\n    remove: sh scripts/db.sh remove\n");
  git(f.work, "push", "-q", "origin", "main");
  expect(read()).toMatchObject({ worktrees: join(f.dir, "trees"), max_running: 3, disposable: ["node_modules/"], resources: { database: { remove: "sh scripts/db.sh remove" } } });
  for (const [text, word] of [["schema_version: 2\n", "schema_version"], ["schema_version: 1\nextra: 1\n", "extra"], ["schema_version: 1\nmax_running: 0\n", "max_running"], ["schema_version: 1\nresources: {db: {create: x}}\n", "remove"], ["schema_version: 1\nscripts: [../x]\n", "scripts"], ["schema_version: 1\ndisposable: [\"\"]\n", "disposable"]]) {
    put(text!); git(f.work, "push", "-q", "origin", "main"); expect(read).toThrow(word!);
  }
});
