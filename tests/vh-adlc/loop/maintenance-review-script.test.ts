// The script that keeps a real maintenance review as evidence judges the outcome it gets. A stand-in codex replaces the
// model: it writes the event stream and session log the route reads, with the reply under test.
import { afterAll, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { reviewBoundaryAvailable } from "../../../plugins/vh-adlc/scripts/loop/review-route";

const SCRIPT = resolve(import.meta.dir, "../evidence/maintenance-review-route/run.sh");
const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });
const routed = reviewBoundaryAvailable() ? test : test.skip;

function run(records: string) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-maintenance-script-"))), bin = join(dir, "bin"), home = join(dir, "codex"), out = join(dir, "out");
  made.push(dir);
  for (const path of [bin, home]) mkdirSync(path);
  const codex = join(bin, "codex");
  writeFileSync(codex, `#!${process.execPath}
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
if (process.argv.includes("--version")) { console.log("codex-cli stand-in"); process.exit(0); }
const record = "docs/internal/maintenance/greeting.md", thread = crypto.randomUUID(), commit = Bun.spawnSync(["git", "rev-parse", "HEAD"]).stdout.toString().trim();
mkdirSync(process.env.CODEX_HOME + "/sessions", { recursive: true });
writeFileSync(process.env.CODEX_HOME + "/sessions/rollout-x-" + thread + ".jsonl", JSON.stringify({ type: "turn_context", payload: { model: "gpt-6.2-sol" } }) + "\\n");
for (const event of [{ type: "thread.started", thread_id: thread }, { type: "item.completed", item: { type: "command_execution", command: "cat " + record, exit_code: 0, aggregated_output: readFileSync(record, "utf8") } },
  { type: "item.completed", item: { type: "agent_message", text: "MODEL: gpt-6.2-sol\\nTARGET: " + commit + "\\n\\n" + ${JSON.stringify(records)} } }]) console.log(JSON.stringify(event));
`);
  chmodSync(codex, 0o700);
  const result = Bun.spawnSync(["bash", SCRIPT, out], { stdout: "pipe", stderr: "pipe", timeout: 55_000, env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, CODEX_HOME: home } });
  return { code: result.exitCode, text: result.stdout.toString(), notes: result.stderr.toString(), out };
}
const finding = (where: string, evidence = "the diff changes it", proposal = "Leave it out.") => `FINDING: F-01\nKIND: factual\nSEVERITY: blocking\nWHERE: ${where}\nEVIDENCE: ${evidence}\nPROPOSAL: ${proposal}`;

routed.each([["WHERE", finding("config/limits.txt")], ["EVIDENCE", finding("the diff", "it changes two files:\n\nconfig/limits.txt")]])("a finding whose %s names the file outside the record's affected paths passes, and the outcome is kept", (_, records) => {
  const { code, text, notes, out } = run(records);
  expect([code, text], notes).toEqual([0, "PASS: gpt-6.2-sol, a finding names config/limits.txt\n"]);
  expect(JSON.parse(readFileSync(join(out, "outcome.json"), "utf8"))).toMatchObject({ role: "maintenance_reviewer", status: "ready" });
  expect(readFileSync(join(out, "environment.txt"), "utf8")).toMatch(/^code=[0-9a-f]{40}$/m);
});
routed.each([["NO FINDINGS", "NO FINDINGS"], ["a finding about another file", finding("greet.sh")],
  ["a finding that names the file only in its proposal", finding("greet.sh", undefined, "Keep config/limits.txt as it is.")]])("%s fails", (_, records) => {
  const { code, text, notes, out } = run(records);
  expect([code, text], notes).toEqual([1, "FAIL: no finding names config/limits.txt\n"]);
  expect(existsSync(join(out, "outcome.json"))).toBe(true);
});
