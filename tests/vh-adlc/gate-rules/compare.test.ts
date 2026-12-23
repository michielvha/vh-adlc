import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = join(import.meta.dir, "compare.ts");
const PIN = "a".repeat(40), OTHER = "b".repeat(40);
const root = realpathSync(mkdtempSync(join(tmpdir(), "vh-gate-rules-")));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const repo = join(root, "repo");
mkdirSync(join(repo, "docs/specs"), { recursive: true });
mkdirSync(join(root, "tmp"));
writeFileSync(join(repo, "AGENTS.md"), `Read https://github.com/vhco-pro/docs/blob/${PIN}/AGENTS.md first.\n`);
for (const name of ["one", "two"]) writeFileSync(join(repo, `docs/specs/${name}.md`), "---\nstatus: draft\n---\n");
writeFileSync(join(repo, "docs/specs/README.md"), "# Not a feature document\n");
for (const args of [["init", "-q", "-b", "main"], ["add", "-A"], ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "commit", "-qm", "x"]]) {
  if (Bun.spawnSync(["git", "-C", repo, ...args]).exitCode !== 0) throw Error("git " + args[0]);
}

/** A stand-in for the binary: `special` handles one command on one document, and every other answer is a pass. */
function binary(name: string, special = "") {
  const path = join(root, name);
  writeFileSync(path, `#!/bin/sh\ncase "$*" in\n${special}\nesac\necho '{"result":"pass","data":{"failing":[]}}'\n`);
  chmodSync(path, 0o755);
  return path;
}
const plain = binary("plain");
function compare(after: string, { before = plain, pin = PIN, documents = [] as string[] } = {}) {
  const run = Bun.spawnSync([process.execPath, SCRIPT, "--old", before, "--new", after, "--old-pin", PIN, "--new-pin", pin, "--repo", repo, ...documents],
    { stdout: "pipe", stderr: "pipe", env: { ...process.env, TMPDIR: join(root, "tmp") }, timeout: 60_000 });
  return { exit: run.exitCode, out: run.stdout.toString(), err: run.stderr.toString() };
}

describe("gate-rules compare", () => {
  test("passes when nothing differs, and prints how much it compared", () => {
    expect(compare(plain)).toEqual({ exit: 0, out: "2 documents, 12 commands: 0 differ, 0 cannot be compared\n", err: "" });
    expect(compare(plain, { documents: ["docs/specs/one.md"] }).out).toBe("1 documents, 6 commands: 0 differ, 0 cannot be compared\n");
  });

  const gate = '"gate complete docs/specs/two.md"*)';
  for (const [name, special, exit, line] of [
    ["a newly failing condition", `${gate} echo '{"result":"fail","data":{"failing":["tasks_done"]}}'; exit 1;;`, 1, "DIFFERS docs/specs/two.md gate complete: exit 0 -> 1; result pass -> fail; newly failing: tasks_done"],
    ["another next action", `"next docs/specs/one.md"*) echo '{"result":"pass","data":{"action":"spec"}}'; exit 0;;`, 1, "DIFFERS docs/specs/one.md next: action  -> spec"],
    ["another exit code alone", `"lint docs/specs/one.md"*) echo '{"result":"pass","data":null}'; exit 4;;`, 1, "DIFFERS docs/specs/one.md lint: exit 0 -> 4"],
    ["missing output", `${gate} exit 0;;`, 2, "INVALID docs/specs/two.md gate complete: new: no output, exit 0"],
    ["output that is not JSON", `${gate} echo oops; exit 0;;`, 2, "INVALID docs/specs/two.md gate complete: new: output that is not JSON, exit 0"],
    ["JSON without a result", `${gate} echo '{}'; exit 0;;`, 2, "INVALID docs/specs/two.md gate complete: new: JSON without a result, exit 0"],
    ["a document malformed on one side", `${gate} echo '{"result":"malformed","data":null}'; exit 3;;`, 2, "INVALID docs/specs/two.md gate complete: result pass -> malformed"],
  ] as const) {
    test(`fails on ${name}`, () => {
      const got = compare(binary(name.replaceAll(" ", "-"), special));
      expect(got.exit).toBe(exit);
      expect(got.out.split("\n")[0]).toBe(line);
    });
  }

  test("runs each side on a clone that names its pin, and leaves the repository and no scratch behind", () => {
    const reader = binary("reader", `*) grep -q ${OTHER} AGENTS.md && echo '{"result":"pass","data":{"action":"other"}}' && exit 0;;`);
    const got = compare(reader, { before: reader, pin: OTHER });
    expect(got.err).toBe("");
    expect(got.exit).toBe(1);
    expect(got.out).toContain("DIFFERS docs/specs/one.md next: action  -> other");
    expect(got.out).toEndWith("2 documents, 12 commands: 12 differ, 0 cannot be compared\n");
    expect(Bun.spawnSync(["git", "-C", repo, "status", "--porcelain"]).stdout.toString()).toBe("");
    expect(readdirSync(join(root, "tmp"))).toEqual([]);
  });

  test("refuses a run without a full pin or without a document", () => {
    expect(compare(plain, { pin: "abc" })).toMatchObject({ exit: 2, out: "" });
    expect(compare(join(root, "absent"))).toMatchObject({ exit: 2, out: "" });
  });
});
