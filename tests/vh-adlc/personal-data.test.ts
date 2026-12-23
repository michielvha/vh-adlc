import { expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { SECRET_CANARIES } from "./fixtures/build";
import { addresses, personalData, redactAddresses, SYNTHETIC_ACCOUNT, SYNTHETIC_IDS, SYNTHETIC_ORGANIZATION } from "./personal-data";

const ROOT = resolve(import.meta.dir, "../..");
const COLLECT = join(import.meta.dir, "evidence/review-convergence/trials/collect.py");
// Joined here so that no address or token shape stands in this file.
const ADDRESS = ["someone", "mail.synthetic-host.dev"].join("@");
const [ACCOUNT, ORGANIZATION] = ["1a2b3c4d-1111-4222-8333-444455556666", "5e6f7a8b-1111-4222-8333-444455556666"] as const;
const TOKEN = `ghp_${"a1B2".repeat(9)}`;

// Fixtures that plant synthetic values, with the number of findings each one has. Another one in the same file fails.
const PLANTED: Record<string, number> = {
  "tests/vh-adlc/audit/settings.test.ts": 5,
  "tests/vh-adlc/loop/owner-asks-live.test.ts": 1,
  "tests/vh-adlc/maintenance/settings.test.ts": 3,
  "tests/vh-adlc/projects/settings.test.ts": 1,
  "tests/vh-adlc/proportional-review.test.ts": 1,
  "tests/vh-adlc/triage/settings.test.ts": 3,
};
// The two remote URLs that docs/specs/pr-visual-record.md discusses.
const EXAMPLES = ["https://michielvha@github.com/michielvha/stackweaver.git", "https://user@github.com/acme/app.git"];

test("no tracked file under docs, tests or tools holds a private address, an account identifier or a token", () => {
  const listed = Bun.spawnSync(["git", "ls-files", "-z", "docs", "tests", "tools"], { cwd: ROOT });
  expect(listed.exitCode).toBe(0);
  const files = listed.stdout.toString().split("\0").filter(Boolean);
  expect(files.length).toBeGreaterThan(1500);
  // Only gzip is unpacked. Another archive format needs support here before it is committed.
  expect(files.filter((f) => /\.(?:zip|xz|bz2|zst|7z|tar)$/.test(f))).toEqual([]);
  // The release signing key's contact, which users need to verify a download, and the fixtures' planted secrets.
  const contact = [...new Set(addresses(readFileSync(join(ROOT, "docs/security/verifying-releases.md"), "utf8")))];
  expect(contact.length).toBe(1);
  const findings = files.flatMap((f) => {
    const bytes = readFileSync(join(ROOT, f));
    const found = personalData(f, (/\.t?gz$/.test(f) ? gunzipSync(bytes) : bytes).toString("latin1"), [...contact, ...EXAMPLES, ...SECRET_CANARIES]);
    return found.length === (PLANTED[f] ?? 0) ? [] : [`${f}: ${found.length} findings, expected ${PLANTED[f] ?? 0}`, ...found];
  });
  expect(findings).toEqual([]);
});

test("a finding names the file and line, never the value", () => {
  const text = `fine\n{"text":"\\n${ADDRESS}"}\n${TOKEN}\n`;
  expect(personalData("evidence/a.jsonl", text)).toEqual(["evidence/a.jsonl:2: address outside the allowlist", "evidence/a.jsonl:3: token or key"]);
  expect(personalData("a", "t@example.invalid a@example.com 1+x@users.noreply.github.com git@github.com:o/r.git")).toEqual([]);
  expect(personalData("a", '{"text":"\\ngit@github.com"}')).toEqual([]);
  expect(personalData("a", ["x", "notexample.com"].join("@"))).toHaveLength(1);
  expect(personalData("a", `${TOKEN} ${ADDRESS}`, [TOKEN])).toEqual(["a:1: address outside the allowlist"]);
});

test.each([
  ["another user at github.com", ["person", "github.com"].join("@")],
  ["a credential in a GitHub URL", ["https://x-access-token:v1.abcdef1234567890", "github.com/o/r.git"].join("@")],
  ["a URL-encoded address", ADDRESS.replaceAll("@", "%40")],
  ["a JSON-escaped address", ADDRESS.replaceAll("@", "\\u0040")],
])("%s is found", (_, value) => {
  expect(personalData("a", `{"v":"${value}"}`)).toEqual(["a:1: address outside the allowlist"]);
});

test.each(["accountUuid", "organizationUuid", "account_id", "organization_id", "org_id", "creator_account_id", "creator_user_id"])("a real value in the field %s is found", (field) => {
  const finding = ["a:1: account or organization identifier"];
  expect(personalData("a", JSON.stringify({ [field]: ACCOUNT }))).toEqual(finding);
  // A transcript quoted inside another one.
  expect(personalData("a", JSON.stringify({ text: JSON.stringify({ [field]: ACCOUNT }) }))).toEqual(finding);
  // A synthetic value first on the line must not hide a real one.
  expect(personalData("a", JSON.stringify([{ [field]: SYNTHETIC_ACCOUNT }, { [field]: ACCOUNT }]))).toEqual(finding);
  expect(personalData("a", JSON.stringify([{ [field]: SYNTHETIC_ACCOUNT }, { [field]: SYNTHETIC_ORGANIZATION }]))).toEqual([]);
});

// A field whose name and value both hold a JSON escape, alone and quoted inside another transcript.
const ESCAPED = JSON.stringify({ accountUuid: ACCOUNT }).replace("Uuid", "\\u0055uid").replace(ACCOUNT, `\\u0031${ACCOUNT.slice(1)}`);
test.each([["direct", ESCAPED], ["quoted", JSON.stringify({ text: ESCAPED })]])("an identifier behind a JSON escape is found: %s", (_, line) => {
  expect(personalData("a", line)).toEqual(["a:1: account or organization identifier"]);
});

test("a scenario summary loses a private address and keeps the allowed ones", () => {
  expect(redactAddresses(`by ${ADDRESS}, fixture@example.invalid`)).toBe("by owner@example.invalid, fixture@example.invalid");
});

// Runs collect.py on one trial with the given transcript text, result and further fields of the transcript and of the
// trial's manifest entry.
function collect(text: string, result: string, fields = {}, entry = {}) {
  const root = mkdtempSync(join(tmpdir(), "vh-adlc-collect-"));
  try {
    const run = join(root, "run");
    const trial = join(run, "trials", "t1");
    mkdirSync(join(trial, "transcript"), { recursive: true });
    writeFileSync(join(trial, "transcript", "s.jsonl"), `${JSON.stringify({ text, ...fields })}\n`);
    writeFileSync(join(trial, "result.txt"), result);
    const manifest = { checkout: "c", plugin_dirty: false, reviewer_agent_blob: "a", spec_skill_blob: "b", date: "d", trials: [{ trial: "t1", ...entry, transcripts: [{ file: "trials/t1/transcript/s.jsonl", sha256: "raw" }] }] };
    writeFileSync(join(run, "manifest.json"), JSON.stringify(manifest));
    const out = join(root, "out");
    const r = Bun.spawnSync(["python3", "-I", "-B", COLLECT, out, run], { stdout: "pipe", stderr: "pipe" });
    const written = (name: string) => (existsSync(join(out, name)) ? readFileSync(join(out, name), "utf8") : null);
    return { code: r.exitCode, err: r.stderr.toString(), transcript: written("t1/transcript/s.jsonl"), result: written("t1/result.txt"), manifest: written("manifest.json") };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("collect.py replaces the account's address in every file it writes", () => {
  const text = `# userEmail\nThe user's email address is ${ADDRESS}. Use it.\n${ADDRESS}\ngit@github.com`;
  const r = collect(text, `Signed ${ADDRESS}\n`);
  expect([r.code, r.err]).toEqual([0, ""]);
  expect(r.transcript).toBe(`${JSON.stringify({ text: text.replaceAll(ADDRESS, "owner@example.invalid") })}\n`);
  expect(r.result).toBe("Signed owner@example.invalid\n");
});

test("collect.py replaces the account and organization UUIDs in every file it writes", () => {
  const quoted = (account: string, organization: string) => JSON.stringify({ accountUuid: account, attachment: { organizationUuid: organization } });
  const r = collect(quoted(ACCOUNT, ORGANIZATION), `${ACCOUNT} ${ORGANIZATION}\n`, { sessionId: "s-1", organizationUuid: ORGANIZATION });
  expect([r.code, r.err]).toEqual([0, ""]);
  expect(r.transcript).toBe(`${JSON.stringify({ text: quoted(SYNTHETIC_ACCOUNT, SYNTHETIC_ORGANIZATION), sessionId: "s-1", organizationUuid: SYNTHETIC_ORGANIZATION })}\n`);
  expect(r.result).toBe(`${SYNTHETIC_ACCOUNT} ${SYNTHETIC_ORGANIZATION}\n`);
});

test.each([
  ["a renamed field", { account_id: ACCOUNT }],
  ["a value of another shape", { accountUuid: "acct1234" }],
])("collect.py stops before it writes an account identifier it cannot replace: %s", (_, fields) => {
  const r = collect("fine", "fine\n", fields);
  expect(r.code).not.toBe(0);
  expect(r.err).toContain("s.jsonl:1: an account or organization identifier remains");
  expect(r.err).not.toContain(Object.values(fields)[0]!);
  expect([r.transcript, r.result, r.manifest]).toEqual([null, null, null]);
});

test.each([
  ["an account identifier", { account_id: ACCOUNT }, "an account or organization identifier remains"],
  ["an address", { note: ADDRESS }, "an address outside the allowlist remains"],
])("collect.py stops before it writes a trial whose manifest entry holds %s", (_, entry, message) => {
  const r = collect("fine", "fine\n", {}, entry);
  expect(r.code).not.toBe(0);
  expect(r.err).toMatch(/manifest\.json:\d+: /);
  expect(r.err).toContain(message);
  expect(r.err).not.toContain(Object.values(entry)[0]!);
  expect([r.transcript, r.result, r.manifest]).toEqual([null, null, null]);
});

test("collect.py stops at an identifier behind a JSON escape", () => {
  const r = collect(ESCAPED, "fine\n");
  expect(r.code).not.toBe(0);
  expect(r.err).toContain("s.jsonl:1: an account or organization identifier remains");
  expect([r.transcript, r.result, r.manifest]).toEqual([null, null, null]);
});

test.each(SYNTHETIC_IDS)("the scan and collect.py both accept the synthetic value %s", (id) => {
  const fields = { creator_account_id: id };
  expect(personalData("a", JSON.stringify(fields))).toEqual([]);
  const r = collect("fine", "fine\n", fields);
  expect([r.code, r.err]).toEqual([0, ""]);
  expect(r.transcript).toBe(`${JSON.stringify({ text: "fine", ...fields })}\n`);
});

test.each([
  ["reworded session context", `User email: ${ADDRESS}`, "fine\n", "s.jsonl:1"],
  ["git log output", "fine", `one\nAuthor: dev <${ADDRESS}>\n`, "result.txt:2"],
])("collect.py stops before it writes an address it cannot attribute: %s", (_, text, result, where) => {
  const r = collect(text, result);
  expect(r.code).not.toBe(0);
  expect(r.err).toContain(where);
  expect(r.err).not.toContain(ADDRESS);
  expect([r.transcript, r.result, r.manifest]).toEqual([null, null, null]);
});
