import { afterEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { candidate, reference, report, run, scratchRoots } from "./report";

const scratch = scratchRoots();
afterEach(() => scratch.clean());

// Assembled at run time so this file holds no literal that secret scanners flag.
const token = (prefix: string, length: number) => prefix + "a1B2c3D4e5".repeat(Math.ceil(length / 10)).slice(0, length);
const pem = ["-----BEGIN RSA PRIVATE KEY-----", ...Array.from({ length: 12 }, (_, i) => token(`MIIE${i}`, 60)), "-----END RSA PRIVATE KEY-----"].join("\n");
const jwt = `eyJ${token("hbGciOiJIUzI1NiJ9", 20)}.${token("eyJzdWIiOiIxIn0", 20)}.${token("sig", 30)}`;
const secrets: Record<string, [string, string]> = {
  // A credential quoted as a Markdown code span, as a report quotes evidence (R-18 F-03).
  headerCode: [`Authorization: \`Basic ${token("cGFzc3dk", 24)}\``, token("cGFzc3dk", 24)],
  keyCode: [`api_key: \`${token("kc", 18)}\``, token("kc", 18)],
  // Longer code-span delimiters, as CommonMark allows (R-19 F-02).
  headerDouble: [`Authorization: \`\` Basic ${token("ZGJsYmFj", 24)} \`\``, token("ZGJsYmFj", 24)],
  keyTriple: [`client_secret: \`\`\`${token("kt", 18)}\`\`\``, token("kt", 18)],
  // A padded single-backtick span, and spans that cross a line break, which CommonMark reads as one span (R-20 F-01).
  headerPadded: [`Authorization: \` Basic ${token("cGFkZGVk", 24)} \``, token("cGFkZGVk", 24)],
  headerSplit: [`the call sent \`Authorization:\nBasic ${token("c3BsaXQ", 24)}\` to the server`, token("c3BsaXQ", 24)],
  keySplit: [`set \`api_key =\n${token("ks", 18)}\` first`, token("ks", 18)],
  pem: [pem, pem],
  authorization: [`Authorization: Basic ${token("dXNlcjpw", 24)}`, token("dXNlcjpw", 24)],
  proxy: [`Proxy-Authorization: Basic ${token("cHJveHk6", 24)}`, token("cHJveHk6", 24)],
  cookie: [`Cookie: session=${token("sess", 24)}`, token("sess", 24)],
  setCookie: [`Set-Cookie: id=${token("cook", 24)}; Path=/`, token("cook", 24)],
  bearer: [`curl -H "x: Bearer ${token("tok", 30)}"`, token("tok", 30)],
  aws: [`key AKIA${token("", 16).toUpperCase()} here`, `AKIA${token("", 16).toUpperCase()}`],
  awsSession: [`key ASIA${token("", 16).toUpperCase()} here`, `ASIA${token("", 16).toUpperCase()}`],
  github: [`push with ${token("ghp_", 36)}`, token("ghp_", 36)],
  githubPat: [`use ${token("github_pat_", 40)}`, token("github_pat_", 40)],
  slack: [`hook ${token("xoxb-", 30)}`, token("xoxb-", 30)],
  openai: [`export K=x; key ${token("sk-", 32)}`, token("sk-", 32)],
  jwt: [`token was ${jwt}`, jwt],
  url: [`clone https://deploy:${token("pw", 16)}@example.invalid/r.git`, token("pw", 16)],
  dbPassword: [`DB_PASSWORD=${token("db", 18)}`, token("db", 18)],
  githubToken: [`GITHUB_TOKEN=${token("gt", 18)}`, token("gt", 18)],
  hosted: [`STACKWEAVER_HOSTED_SECRET=${token("hs", 18)}`, token("hs", 18)],
  yaml: [`api_key: ${token("yk", 18)}`, token("yk", 18)],
  json: [`{"Password": "${token("js", 18)}"}`, token("js", 18)],
  credential: [`private_key=${token("pk", 18)}`, token("pk", 18)],
};
const survivors = [
  "The secretary filed it.", "a lone sk here", `AKIA${token("", 15).toUpperCase()} is too short`,
  "task-list", "risk-free", "disk-usage", "DB_PASSWORD=<REDACTED>", "Bearer <REDACTED>",
  "The curl call passed a bearer credential to the server.", "Send a Bearer token in the header.",
  "The request sent an `Authorization:` header with a token from an unknown source.", "- **Access token:** not needed here.",
];

function patterns(): RegExp[] {
  const text = readFileSync(reference, "utf8");
  const fenced = /```retro-patterns\n([\s\S]*?)\n```/.exec(text);
  if (!fenced) throw Error("references/retro.md has no retro-patterns block");
  return fenced[1].split("\n").filter(Boolean).map((line) => {
    const [, flags, source] = /^\S+ (\S+) (.+)$/.exec(line) ?? [];
    if (!source) throw Error(`malformed pattern line: ${line}`);
    return new RegExp(source, flags);
  });
}

function save(dir: string, text: string, umask?: string) {
  return run(["save", "--dir", dir], text, process.env, umask);
}

test("save redacts every listed shape and key form and keeps the near-misses", () => {
  const dir = join(scratch.make("save"), "reports");
  const body = [...Object.values(secrets).map(([line]) => line), ...survivors].join("\n\n");
  const result = save(dir, report(body));
  expect(result.code).toBe(0);
  expect(result.body.status).toBe("saved");
  const name = String(result.body.name);
  expect(name).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{6}\.md$/);
  const saved = readFileSync(join(dir, name), "utf8");
  expect(result.body.text).toBe(saved);
  for (const [label, [, value]] of Object.entries(secrets)) expect({ label, leaked: saved.includes(value) }).toEqual({ label, leaked: false });
  for (const pattern of patterns()) expect({ pattern: pattern.source, match: saved.match(pattern)?.[0] ?? null }).toEqual({ pattern: pattern.source, match: null });
  for (const line of survivors) expect(saved).toContain(line);
  expect(saved).toContain("DB_PASSWORD=<REDACTED>");
});

test("save leaves no part of a quoted, structured or alphabetic credential (R-8 F-02)", () => {
  const words = ["zq8vx", "kw3pl", "mm7rt"];
  const basic = token("YWxpY2U6", 28), alphabetic = "QwErTyUiOpAsDfGhJkLzXcVb";
  const lines = [
    `DB_PASSWORD="${words.join(" ")}"`,
    `{"Authorization": "Basic ${basic}"}`,
    `curl -H "Authorization: Bearer ${alphabetic}" https://example.invalid`,
    `Bearer ${alphabetic}`,
    `api_key: '${words.join(" ")}'`,
    `{"client_secret": "pq4\\"${words[0]}x ${words[1]}y"}`,
    `{"Authorization": "Digest u\\"${words[2]}z"}`,
  ];
  const result = save(join(scratch.make("structured"), "reports"), report(lines.join("\n\n")));
  expect(result.body.status).toBe("saved");
  const saved = String(result.body.text);
  for (const part of [...words, `${words[0]}x`, `${words[1]}y`, `${words[2]}z`, basic, alphabetic]) expect({ part, leaked: saved.includes(part) }).toEqual({ part, leaked: false });
});

test("a valid report with Windows line endings is saved (R-10 F-16)", () => {
  const result = save(join(scratch.make("crlf"), "reports"), report("Body.").replaceAll("\n", "\r\n"));
  expect(result.body.status).toBe("saved");
});

test("saving a saved report again leaves its text unchanged", () => {
  const root = scratch.make("idempotent");
  const first = save(join(root, "a"), report(Object.values(secrets).map(([line]) => line).join("\n")));
  const second = save(join(root, "b"), String(first.body.text));
  expect(second.body.status).toBe("saved");
  expect(second.body.text).toBe(first.body.text);
});

test("under umask 022 the folders save creates are owner-only and so is the report, with no temporary file left", () => {
  const root = scratch.make("modes");
  const dir = join(root, "state", "vh-adlc", "retro", "project-0123456789ab");
  const result = save(dir, report("Nothing secret."), "022");
  expect(result.body.status).toBe("saved");
  for (const folder of [join(root, "state"), join(root, "state", "vh-adlc"), join(root, "state", "vh-adlc", "retro"), dir]) {
    expect({ folder, mode: (statSync(folder).mode & 0o777).toString(8) }).toEqual({ folder, mode: "700" });
  }
  expect((statSync(join(dir, String(result.body.name))).mode & 0o777).toString(8)).toBe("600");
  expect(readdirSync(dir)).toEqual([String(result.body.name)]);
});

test("concurrent saves never share a name", async () => {
  const dir = join(scratch.make("concurrent"), "reports");
  const { cli } = await import("./report");
  const children = Array.from({ length: 6 }, () => Bun.spawn([process.execPath, cli, "save", "--dir", dir], { stdin: new TextEncoder().encode(report("Same second.")), stdout: "pipe" }));
  const names = await Promise.all(children.map(async (child) => (JSON.parse(await new Response(child.stdout).text()) as { name: string }).name));
  expect(new Set(names).size).toBe(6);
  expect(readdirSync(dir).sort()).toEqual([...names].sort());
});

const refusals: Record<string, string> = {
  unparseable: "# Retro\n\n```retro-report\nformat: 1\ncandidates: [unclosed\n```\n",
  missingBlock: "# Retro\n\nNo machine-readable block.\n",
  newerFormat: report("Body.", [candidate()], 2),
  missingField: report("Body.", [(({ summary: _summary, ...rest }) => rest)(candidate())]),
  unlistedCategory: report("Body.", [candidate({ category: "style", key: "style:repository:x" })]),
  unlistedHomeClass: report("Body.", [candidate({ home_class: "team", key: "navigation:team:x" })]),
  unlistedSeverity: report("Body.", [candidate({ severity: "critical" })]),
  unlistedStatus: report("Body.", [candidate({ status: "fixed" })]),
  keyMismatch: report("Body.", [candidate({ key: "tool-economy:repository:settings-file-pointer" })]),
  recursNotList: report("Body.", [candidate({ recurs: "earlier.md" })]),
  proseAfterBlock: `${report("Body.")}\nA closing paragraph after the block.\n`,
  duplicateFormat: report("Body.").replace("format: 1\n", "format: 1\nformat: 1\n"),
  // Other YAML forms of a repeated key (R-18 F-04).
  flowDuplicate: "# Retro\n\n```retro-report\n{format: 2, format: 1, candidates: []}\n```\n",
  quotedDuplicate: report("Body.").replace("format: 1\n", "\"format\": 2\nformat: 1\n"),
  // A key spelled with an escape decodes to the same key (R-19 F-03).
  // A YAML tag on a key or value is refused, so a tagged key cannot repeat one unseen (R-20 F-07).
  taggedDuplicate: report("Body.").replace("format: 1\n", "format: 2\n!!str format: 1\n"),
  escapedDuplicate: report("Body.").replace("format: 1\n", "\"form\\u0061t\": 2\nformat: 1\n"),
  duplicateField: report("Body.").replace('    severity: "medium"\n', '    severity: "medium"\n    severity: "low"\n'),
  twoBlocks: report(report("First draft.").replace("# Session retrospective\n\n", "")),
};

for (const [label, text] of Object.entries(refusals)) {
  test(`save refuses a report whose block is ${label} and writes nothing`, () => {
    const root = scratch.make("refuse"), dir = join(root, "reports");
    mkdirSync(dir, { mode: 0o700 });
    const result = save(dir, text);
    expect(result.code).not.toBe(0);
    expect(result.body.status).toBe("refused");
    expect(String(result.body.reason)).not.toBe("");
    expect(readdirSync(dir)).toEqual([]);
  });
}

test("when the folder cannot be written, save prints the reason and the redacted report and saves nothing", () => {
  const root = scratch.make("readonly"), parent = join(root, "locked");
  mkdirSync(parent, { mode: 0o500 });
  try {
    const result = save(join(parent, "reports"), report(secrets.githubToken[0]));
    expect(result.code).not.toBe(0);
    expect(result.body.status).toBe("unsaved");
    expect(String(result.body.reason)).not.toBe("");
    expect(String(result.body.text)).toContain("GITHUB_TOKEN=<REDACTED>");
    expect(String(result.body.text)).not.toContain(secrets.githubToken[1]);
    expect(existsSync(join(parent, "reports"))).toBe(false);
  } finally {
    chmodSync(parent, 0o700);
  }
});

test("a write the system cuts short is unsaved, publishes no report and leaves history unchanged (R-19 F-01)", async () => {
  const { cli } = await import("./report");
  const dir = join(scratch.make("short-write"), "reports");
  const text = report("x".repeat(4000));
  // A 1 KiB file-size limit: the kernel cuts the write short instead of failing it outright.
  const child = Bun.spawnSync(["/bin/sh", "-c", `ulimit -f 1 && exec "$0" "$@"`, process.execPath, cli, "save", "--dir", dir], { stdin: new TextEncoder().encode(text), stdout: "pipe", stderr: "pipe" });
  const body = JSON.parse(child.stdout.toString()) as { status: string; reason?: string };
  expect(body.status).toBe("unsaved");
  expect(child.exitCode).not.toBe(0);
  expect(String(body.reason)).not.toBe("");
  expect(existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".md")) : []).toEqual([]);
  expect(run(["history", "--dir", dir]).body).toMatchObject({ first_run: true, skipped: [], candidates: [] });
});

test("a plain home value holding braces is a valid block-style report, not a flow mapping (R-19 F-03)", () => {
  const dir = join(scratch.make("braces"), "reports");
  const text = report("Body.").replace('    home: "AGENTS.md"\n', "    home: src/{a,b}/settings.ts\n");
  expect(text).toContain("home: src/{a,b}/settings.ts");
  const result = save(dir, text);
  expect(result.body.status).toBe("saved");
  expect((run(["history", "--dir", dir]).body.candidates as { home: string }[])[0].home).toBe("src/{a,b}/settings.ts");
});

test.skipIf(process.platform !== "darwin")("an inherited macOS ACL never reaches the report or the folders save creates (R-20 F-02)", () => {
  const root = scratch.make("acl"), parent = join(root, "shared");
  mkdirSync(parent, { mode: 0o700 });
  const grant = Bun.spawnSync(["/bin/chmod", "+a", "everyone allow read,list,search,readattr,readextattr,readsecurity,file_inherit,directory_inherit", parent], { stderr: "pipe" });
  expect(grant.exitCode).toBe(0);
  const dir = join(parent, "vh-adlc", "retro", "repo-0123456789ab");
  const result = save(dir, report("Nothing secret."));
  expect(result.body.status).toBe("saved");
  const acl = (path: string) => Bun.spawnSync(["/bin/ls", "-lde", path], { stdout: "pipe" }).stdout.toString().split("\n").slice(1).filter((line) => /^\s*\d+:/.test(line));
  for (const path of [join(parent, "vh-adlc"), join(parent, "vh-adlc", "retro"), dir, join(dir, String(result.body.name))]) {
    expect({ path, acl: acl(path) }).toEqual({ path, acl: [] });
  }
});

test("a plain home value with a comma before braces is still a plain value (R-20 F-07)", () => {
  const dir = join(scratch.make("braces-comma"), "reports");
  const text = report("Body.").replace('    home: "AGENTS.md"\n', "    home: docs/notes, {draft}.md\n");
  const result = save(dir, text);
  expect(result.body.status).toBe("saved");
  expect((run(["history", "--dir", dir]).body.candidates as { home: string }[])[0].home).toBe("docs/notes, {draft}.md");
});
