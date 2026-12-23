import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { SECRET_CANARIES } from "./fixtures/build";
import { addresses, personalData, redactAddresses } from "./personal-data";

const ROOT = resolve(import.meta.dir, "../..");
const COLLECT = join(import.meta.dir, "evidence/review-convergence/trials/collect.py");
// Joined here so that no address or token shape stands in this file.
const ADDRESS = ["someone", "mail.synthetic-host.dev"].join("@");
const TOKEN = `ghp_${"a1B2".repeat(9)}`;

test("no tracked evidence, transcript or docs file holds a private address or a token", () => {
  const listed = Bun.spawnSync(["git", "ls-files", "-z"], { cwd: ROOT });
  expect(listed.exitCode).toBe(0);
  const files = listed.stdout.toString().split("\0").filter((f) => /^docs\/|(?:^|\/)(?:evidence|transcripts?)\/|\.jsonl(?:\.gz)?$/.test(f));
  expect(files.length).toBeGreaterThan(1000);
  // The release signing key's contact, which users need to verify a download, and the fixtures' planted secrets.
  const contact = [...new Set(addresses(readFileSync(join(ROOT, "docs/security/verifying-releases.md"), "utf8")))];
  expect(contact.length).toBe(1);
  const findings = files.flatMap((f) => {
    const bytes = readFileSync(join(ROOT, f));
    return personalData(f, (f.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString("latin1"), [...contact, ...SECRET_CANARIES]);
  });
  expect(findings).toEqual([]);
});

test("a finding names the file and line, never the value", () => {
  const text = `fine\n{"text":"\\n${ADDRESS}"}\n${TOKEN}\n`;
  expect(personalData("evidence/a.jsonl", text)).toEqual(["evidence/a.jsonl:2: address outside the allowlist", "evidence/a.jsonl:3: token or key"]);
  expect(personalData("a", "t@example.invalid a@example.com 1+x@users.noreply.github.com git@github.com:o/r.git")).toEqual([]);
  expect(personalData("a", "x@notexample.com")).toHaveLength(1);
  expect(personalData("a", `${TOKEN} ${ADDRESS}`, [TOKEN])).toEqual(["a:1: address outside the allowlist"]);
});

test("a scenario summary loses a private address and keeps the allowed ones", () => {
  expect(redactAddresses(`by ${ADDRESS}, fixture@example.invalid`)).toBe("by owner@example.invalid, fixture@example.invalid");
});

test("collect.py replaces the account's address in every file it writes", () => {
  const root = mkdtempSync(join(tmpdir(), "vh-adlc-collect-"));
  try {
    const run = join(root, "run");
    const trial = join(run, "trials", "t1");
    mkdirSync(join(trial, "transcript"), { recursive: true });
    const line = JSON.stringify({ text: `# userEmail\nThe user's email address is ${ADDRESS}. Use it.\n${ADDRESS}\ngit@github.com` });
    writeFileSync(join(trial, "transcript", "s.jsonl"), `${line}\n`);
    writeFileSync(join(trial, "result.txt"), `Signed ${ADDRESS}\n`);
    const manifest = { checkout: "c", plugin_dirty: false, reviewer_agent_blob: "a", spec_skill_blob: "b", date: "d", trials: [{ trial: "t1", transcripts: [{ file: "trials/t1/transcript/s.jsonl", sha256: "raw" }] }] };
    writeFileSync(join(run, "manifest.json"), JSON.stringify(manifest));
    const out = join(root, "out");
    const r = Bun.spawnSync(["python3", "-I", "-B", COLLECT, out, run], { stdout: "pipe", stderr: "pipe" });
    expect(r.stderr.toString()).toBe("");
    expect(r.exitCode).toBe(0);
    expect(readFileSync(join(out, "t1/transcript/s.jsonl"), "utf8")).toBe(`${line.replaceAll(ADDRESS, "owner@example.invalid")}\n`);
    expect(readFileSync(join(out, "t1/result.txt"), "utf8")).toBe("Signed owner@example.invalid\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
