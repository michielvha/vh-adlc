import { createHash } from "node:crypto";
import { expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

macTest("a named opt-in works through a directory the preparer can search but cannot list", () => {
  const f = fixture();
  try {
    chmodSync(f.dir, 0o100);
    expect(() => readdirSync(f.dir)).toThrow();
    const result = f.run(["prepare", "--config", f.config, "--bundle"], report);
    expect(result.exitCode, result.stderr.toString()).toBe(0);
    expect(JSON.parse(result.stdout.toString())).toMatchObject({ status: "prepared" });
    expect(readdirSync(f.exchangeRoot)).toEqual([expect.stringMatching(/^report-/)]);
  } finally {
    chmodSync(f.dir, 0o700);
    f.remove();
  }
});

macTest("a protected opt-in accepts documented named harness ACLs", async () => {
  const { readPreparation } = await import("../../../plugins/vh-adlc/scripts/workstream/hub-transfer");
  const f = fixture();
  try {
    const daemon = Bun.spawnSync(["/usr/bin/id", "-u", "daemon"]);
    expect(daemon.exitCode).toBe(0);
    const harnessUid = Number(daemon.stdout.toString().trim());
    f.save({ harnessUid });
    for (const [path, rights] of [[f.dir, "search,readattr,readsecurity"], [f.config, "read,readattr,readsecurity"]]) {
      const chmod = Bun.spawnSync(["/bin/chmod", "+a", "user:daemon allow " + rights, path]);
      expect(chmod.exitCode, chmod.stderr.toString()).toBe(0);
    }
    expect(readPreparation(f.config)).toMatchObject({ enabled: true, harnessUid });
    const writable = Bun.spawnSync(["/bin/chmod", "+a", "user:daemon allow add_file", f.dir]);
    expect(writable.exitCode, writable.stderr.toString()).toBe(0);
    expect(() => readPreparation(f.config)).toThrow("Exchange ACL grants unexpected access");
  } finally { f.remove(); }
});

macTest("an explicit YAML opt-in accepts one entry per field and retains existing bundles", () => {
  const f = fixture();
  try {
    rmSync(f.config);
    const config = join(f.dir, "prepare.yaml");
    const uid = process.getuid!();
    const raw = ["# Owner preparation settings", "enabled: true", "workspaceId: local", "workstreamId: mac",
      'source: "Mac" # Verified label', "ownerUid: " + uid, "harnessUid: " + uid,
      "exchangeRoot: " + JSON.stringify(f.exchangeRoot), ""].join("\n");
    const save = (contents: string) => writeFileSync(config, contents, { mode: 0o600 });
    const prepare = ["prepare", "--config", config, "--bundle"];
    save(raw);
    expect(f.run(prepare, report).exitCode).toBe(0);
    const [existing] = readdirSync(f.exchangeRoot);
    const existingReport = join(f.exchangeRoot, existing, "report.jsonl");
    const before = readFileSync(existingReport);
    const staging = join(f.exchangeRoot, ".pending-unrelated");
    mkdirSync(staging, { mode: 0o700 });
    const sentinel = join(staging, "in-use");
    writeFileSync(sentinel, "keep this");
    for (const invalid of [raw + "enabled: true\n", raw + "unexpected: a\n", raw + '"enabled": false\n']) {
      save(invalid);
      expect(f.run(prepare, report).exitCode).toBe(2);
    }
    save(raw.replace("enabled: true", "enabled: false"));
    expect(JSON.parse(f.run(prepare, report).stdout.toString())).toMatchObject({ status: "skipped" });
    expect(readFileSync(existingReport).equals(before)).toBe(true);
    expect(readFileSync(sentinel, "utf8")).toBe("keep this");
  } finally { f.remove(); }
});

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

macTest("routine and requested Markdown bundles retain the repository with empty or unknown observations", () => {
  const f = fixture();
  try {
    const repository = "https://github.com/example/work";
    const args = ["prepare", "--config", f.config, "--bundle", "--markdown-observations",
      "--workspace", "local", "--workstream", "mac", "--source", "Mac",
      "--ledger-url", repository + "/issues/10", "--observed-at", report.observedAt];
    const markdown = `## Sub-sessions
| Feature | State | Next step |
| --- | --- | --- |

## Open decisions
`;
    const routine = f.run(args, { repository, markdown, references: [] });
    expect(routine.exitCode, routine.stderr.toString()).toBe(0);
    expect(routine.stderr.toString()).toBe("");
    expect(JSON.parse(routine.stdout.toString()).report).toMatchObject({
      referenceRepository: repository, references: [],
    });

    const references = [{ kind: "issue", number: 12, state: "unknown" }];
    const requested = f.run([...args, "--requested"], { repository, markdown, references });
    expect(requested.exitCode, requested.stderr.toString()).toBe(0);
    expect(requested.stderr.toString()).toMatch(/report-.*\nSHA-256: [a-f0-9]{64}/);
    expect(JSON.parse(requested.stdout.toString()).report).toMatchObject({
      referenceRepository: repository, references,
    });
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

macTest("observed Markdown goes through the protected exchange and invalid facts stage nothing", () => {
  const f = fixture();
  try {
    const repository = "https://github.com/example/work";
    const args = ["prepare", "--config", f.config, "--bundle", "--markdown-observations",
      "--workspace", "local", "--workstream", "mac", "--source", "Mac",
      "--ledger-url", repository + "/issues/179", "--observed-at", report.observedAt];
    const input = {
      repository, references: [{ kind: "pull-request", number: 12, state: "open" }],
      markdown: "## Sub-sessions\n| Feature | State | Next step |\n| --- | --- | --- |\n| #12 | Draft PR #12 | Review |\n\n## Open decisions\n",
    };
    expect(f.run(args, { ...input, repository: "https://github.com/example/other" }).exitCode).toBe(2);
    expect(readdirSync(f.exchangeRoot)).toEqual([]);
    f.save({ enabled: false });
    expect(JSON.parse(f.run(args, "invalid").stdout.toString())).toMatchObject({ status: "skipped" });
    f.save();
    const result = f.run([...args, "--requested"], input);
    expect(result.exitCode, result.stderr.toString()).toBe(0);
    expect(JSON.parse(result.stdout.toString()).report.references).toEqual(input.references);
    const [bundle] = readdirSync(f.exchangeRoot);
    expect(bundle).toMatch(/^report-/);
    const destination = join(f.dir, "owner-copy.jsonl");
    expect(f.run(["copy", "--config", f.config, "--bundle", join(f.exchangeRoot, bundle), "--to", destination]).exitCode).toBe(0);
    expect(readFileSync(destination, "utf8")).toBe(result.stdout.toString());
  } finally { f.remove(); }
});

macTest("an explicit missing or disabled opt-in never falls back to another enabled path", () => {
  const f = fixture();
  try {
    const chosen = join(f.dir, "chosen.yaml");
    const enabled = readFileSync(f.config);
    const args = ["prepare", "--config", chosen, "--bundle"];
    const missing = f.run(args, report);
    expect(missing.exitCode).toBe(0);
    expect(JSON.parse(missing.stdout.toString())).toMatchObject({ status: "skipped", reason: "disabled" });
    const record = JSON.parse(enabled.toString());
    const disabled = Object.entries({ ...record, enabled: false }).map(([key, value]) => key + ": " + JSON.stringify(value)).join("\n") + "\n";
    writeFileSync(chosen, disabled, { mode: 0o600 });
    const skipped = f.run(args, report);
    expect(skipped.exitCode).toBe(0);
    expect(JSON.parse(skipped.stdout.toString())).toMatchObject({ status: "skipped", reason: "disabled" });
    expect(readFileSync(f.config)).toEqual(enabled);
    expect(readFileSync(chosen, "utf8")).toBe(disabled);
    expect(readdirSync(f.exchangeRoot)).toEqual([]);
  } finally { f.remove(); }
});

macTest("a full exchange preserves completed bundles and removes only its own incomplete staging", () => {
  const f = fixture();
  try {
    const args = ["prepare", "--config", f.config, "--bundle"];
    expect(f.run(args, report).exitCode).toBe(0);
    const [existing] = readdirSync(f.exchangeRoot);
    const original = join(f.exchangeRoot, existing, "report.jsonl");
    const bytes = readFileSync(original);
    const other = join(f.exchangeRoot, ".pending-other-invocation");
    mkdirSync(other, { mode: 0o700 });
    writeFileSync(join(other, "marker"), "keep this staging");
    const fault = join(f.dir, "disk-full.ts");
    writeFileSync(fault, `
      import { mock } from "bun:test";
      import * as fs from "node:fs";
      const original = { ...fs };
      mock.module("node:fs", () => ({
        ...original,
        writeFileSync(path, ...args) {
          if (typeof path === "string" && path.includes("/.pending-") && path.endsWith("/report.sha256")) {
            throw Object.assign(new Error("Fixture volume has no space"), { code: "ENOSPC" });
          }
          return original.writeFileSync(path, ...args);
        },
      }));
    `, { mode: 0o600 });
    const result = Bun.spawnSync([process.execPath, "--preload", fault, cli, "hub", ...args], {
      stdin: new Blob([JSON.stringify(report)]), stdout: "pipe", stderr: "pipe",
    });
    expect(result.exitCode, result.stderr.toString()).toBe(2);
    expect(JSON.parse(result.stdout.toString())).toMatchObject({ status: "refused" });
    expect(readdirSync(f.exchangeRoot).sort()).toEqual([existing, ".pending-other-invocation"].sort());
    expect(readFileSync(original)).toEqual(bytes);
    expect(readFileSync(join(other, "marker"), "utf8")).toBe("keep this staging");
  } finally { f.remove(); }
});

macTest("an interrupted owner copy leaves the final path free for the same selected bundle", () => {
  const f = fixture();
  try {
    expect(f.run(["prepare", "--config", f.config, "--bundle"], report).exitCode).toBe(0);
    const [name] = readdirSync(f.exchangeRoot);
    const bundle = join(f.exchangeRoot, name);
    const bytes = readFileSync(join(bundle, "report.jsonl"));
    const destination = join(f.dir, "private.jsonl");
    const fault = join(f.dir, "interrupt-copy.ts");
    writeFileSync(fault, `
      import { mock } from "bun:test";
      import * as fs from "node:fs";
      const original = { ...fs };
      mock.module("node:fs", () => ({
        ...original,
        writeFileSync(fd, bytes, ...args) {
          if (typeof fd === "number") {
            original.writeFileSync(fd, bytes.subarray(0, 12));
            process.kill(process.pid, "SIGKILL");
          }
          return original.writeFileSync(fd, bytes, ...args);
        },
      }));
    `, { mode: 0o600 });
    const args = ["copy", "--config", f.config, "--bundle", bundle, "--to", destination];
    const interrupted = Bun.spawnSync([process.execPath, "--preload", fault, cli, "hub", ...args], {
      stdout: "pipe", stderr: "pipe",
    });
    expect(interrupted.signalCode).toBe("SIGKILL");
    expect(() => readFileSync(destination)).toThrow();
    expect(readFileSync(join(bundle, "report.jsonl"))).toEqual(bytes);
    expect(f.run(args).exitCode).toBe(0);
    expect(readFileSync(destination)).toEqual(bytes);
    expect(f.run(args).exitCode).toBe(2);
    expect(readFileSync(destination)).toEqual(bytes);
  } finally { f.remove(); }
});

macTest("owner copy checks the digest selected before both bundle files changed", () => {
  const f = fixture();
  try {
    expect(f.run(["prepare", "--config", f.config, "--bundle"], report).exitCode).toBe(0);
    const [name] = readdirSync(f.exchangeRoot);
    const bundle = join(f.exchangeRoot, name);
    const reportPath = join(bundle, "report.jsonl");
    const checksumPath = join(bundle, "report.sha256");
    const selected = readFileSync(checksumPath, "utf8").trim();
    const destination = join(f.dir, "private.jsonl");
    const modified = readFileSync(reportPath, "utf8").replace("09:30:00", "09:31:00");
    const updated = createHash("sha256").update(modified).digest("hex");
    expect(updated).not.toBe(selected);
    writeFileSync(reportPath, modified);
    writeFileSync(checksumPath, updated + "\n");
    const copy = ["copy", "--config", f.config, "--bundle", bundle, "--to", destination, "--sha256"];
    const refused = f.run([...copy, selected]);
    expect(refused.exitCode).toBe(2);
    expect(JSON.parse(refused.stdout.toString())).toMatchObject({ status: "refused", reason: "invalid_bundle" });
    expect(() => readFileSync(destination)).toThrow();
    expect(f.run([...copy, updated]).exitCode).toBe(0);
    expect(readFileSync(destination, "utf8")).toBe(modified);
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
