import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../../../plugins/vh-adlc/scripts/workstream/cli.ts", import.meta.url));
const report = {
  schemaVersion: 1, workspaceId: "local", workstreamId: "mac", source: "Mac",
  observedAt: "2026-11-30T09:30:00.000Z", historyCoverage: "unknown",
  sessions: [], questions: [], deliveries: [], decisions: [],
};

function fixture() {
  const dir = mkdtempSync("/private/tmp/vh-dashboard-exchange-");
  const exchangeRoot = join(dir, "exchange");
  const config = join(dir, "prepare.json");
  mkdirSync(exchangeRoot, { mode: 0o700 });
  const uid = process.getuid!();
  const settings = { workspaceId: "local", workstreamId: "mac", source: "Mac",
    ownerUid: uid, harnessUid: uid, exchangeRoot, enabled: true };
  const save = (changes: Partial<typeof settings> = {}) =>
    writeFileSync(config, JSON.stringify({ ...settings, ...changes }), { mode: 0o600 });
  save();
  const run = (args: string[], input: unknown = "") => Bun.spawnSync([process.execPath, cli, "hub", ...args], {
    stdin: new Blob([typeof input === "string" ? input : JSON.stringify(input)]),
    stdout: "pipe", stderr: "pipe",
  });
  return { dir, exchangeRoot, config, save, run, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

const macTest = process.platform === "darwin" ? test : test.skip;

macTest("opt-in publishes only complete bundles and the owner can verify a private copy", () => {
  const f = fixture();
  try {
    const prepare = ["prepare", "--config", f.config, "--bundle"];
    const routine = f.run(prepare, report);
    expect(routine.exitCode, routine.stderr.toString()).toBe(0);
    expect(routine.stderr.toString()).toBe("");
    const [bundle] = readdirSync(f.exchangeRoot);
    expect(bundle).toMatch(/^report-/);
    const complete = join(f.exchangeRoot, bundle);
    expect(readFileSync(join(complete, "report.jsonl"), "utf8")).toBe(routine.stdout.toString());
    const copy = join(f.dir, "private.jsonl");
    expect(f.run(["copy", "--config", f.config, "--bundle", complete, "--to", copy]).exitCode).toBe(0);
    expect(readFileSync(copy, "utf8")).toBe(routine.stdout.toString());
    const requested = f.run([...prepare, "--requested"], report);
    expect(requested.exitCode).toBe(0);
    expect(requested.stderr.toString()).toMatch(/report-.*\nSHA-256: [a-f0-9]{64}/);
  } finally { f.remove(); }
});

macTest("disabled, mismatched and oversized preparation never finalizes output", () => {
  const f = fixture();
  try {
    const args = ["prepare", "--config", f.config, "--bundle"];
    f.save({ enabled: false });
    const skip = f.run(args, report);
    expect(skip.exitCode).toBe(0);
    expect(JSON.parse(skip.stdout.toString())).toMatchObject({ status: "skipped", reason: "disabled" });
    f.save();
    expect(f.run(args, { ...report, source: "Different source" }).exitCode).toBe(2);
    expect(f.run(args, "X".repeat(1024 * 1024 + 1)).exitCode).toBe(2);
    expect(readdirSync(f.exchangeRoot)).toEqual([]);
  } finally { f.remove(); }
});

macTest("owner copy refuses changed bytes, a symlink checksum and an incomplete bundle", () => {
  const f = fixture();
  try {
    const result = f.run(["prepare", "--config", f.config, "--bundle"], report);
    expect(result.exitCode).toBe(0);
    const complete = join(f.exchangeRoot, readdirSync(f.exchangeRoot)[0]);
    const checksum = join(complete, "report.sha256");
    const file = join(complete, "report.jsonl");
    const original = readFileSync(file);
    const destination = join(f.dir, "private.jsonl");
    const copy = (bundle: string) => f.run(["copy", "--config", f.config, "--bundle", bundle, "--to", destination]);
    writeFileSync(file, "changed");
    expect(copy(complete).exitCode).toBe(2);
    writeFileSync(file, original);
    rmSync(checksum);
    symlinkSync(file, checksum);
    expect(copy(complete).exitCode).toBe(2);
    const partial = join(f.exchangeRoot, ".pending-001");
    mkdirSync(partial, { mode: 0o700 });
    expect(copy(partial).exitCode).toBe(2);
    expect(readdirSync(f.dir)).not.toContain("private.jsonl");
  } finally { f.remove(); }
});

macTest("an opt-in disabled at the final authorization check leaves no bundle", async () => {
  const { finalizeReport, readPreparation } = await import("../../../plugins/vh-adlc/scripts/workstream/hub-transfer");
  const f = fixture();
  try {
    const settings = readPreparation(f.config)!;
    const record = JSON.stringify({ schemaVersion: 1, command: "prepare", status: "prepared", report }) + "\n";
    expect(finalizeReport(settings, record, () => {
      expect(readdirSync(f.exchangeRoot)).toEqual([expect.stringMatching(/^\.pending-/)]);
      f.save({ enabled: false });
      return readPreparation(f.config);
    })).toBeUndefined();
    expect(readdirSync(f.exchangeRoot)).toEqual([]);
  } finally { f.remove(); }
});
