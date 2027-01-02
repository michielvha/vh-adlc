// The convention pages triage copies into its confined run come from the source the checkout declares
// (docs/specs/conventions-source.md AC-05). The binary is built from this repository, because the locked
// release can be older than declared sources; both sources are cached, so nothing is fetched.
import { afterAll, beforeAll, expect, test } from "bun:test";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "../../.."), PLUGIN = join(ROOT, "plugins/vh-adlc");
const SHA = "2222222222222222222222222222222222222222", ORG = "example-org/conventions";
const PAGES = ["conventions/feature-documents.md", "conventions/coding.md", "conventions/documentation.md", "conventions/delivery.md", "guides/humanize-prose.md"];
const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-triage-engineering-")));
const plugin = join(dir, "plugin"), home = join(dir, "home");
const cache = process.platform === "darwin" ? join(home, "Library/Caches") : join(home, "cache");

function put(path: string, text: string) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); }

beforeAll(() => {
  const built = Bun.spawnSync(["go", "build", "-o", join(dir, "vh-adlc"), "./cmd/vh-adlc"], { cwd: ROOT, stdout: "pipe", stderr: "pipe" });
  if (built.exitCode !== 0) throw Error(built.stderr.toString());
  mkdirSync(join(plugin, "scripts"), { recursive: true });
  copyFileSync(join(PLUGIN, "knowledge.md"), join(plugin, "knowledge.md"));
  put(join(plugin, "scripts/ensure-vh-adlc.sh"), `echo ${JSON.stringify(join(dir, "vh-adlc"))}\n`);
  chmodSync(join(plugin, "scripts/ensure-vh-adlc.sh"), 0o700);
  const standard = readFileSync(join(ROOT, "internal/testrepo/testdata/docs/feature-documents.md"), "utf8");
  for (const [directory, name] of [[`docs/${SHA}`, "vhco-pro/docs"], [`sources/${ORG}/${SHA}`, ORG]] as const)
    for (const page of PAGES) put(join(cache, "vh-adlc", directory, page), `${page.endsWith("feature-documents.md") ? standard : ""}\nFrom ${name}.\n`);
}, 120_000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test.each([
  ["the declared source", `Conventions source: https://github.com/Example-Org/conventions/blob/${SHA}/AGENTS.md\n`, ORG],
  ["the default source without a declaration", `See https://github.com/vhco-pro/docs/blob/${SHA}/AGENTS.md\n`, "vhco-pro/docs"],
])("confined triage copies the pages of %s", (_, agents, source) => {
  const work = mkdtempSync(join(dir, "run-")), checkout = join(work, "checkout"), input = join(work, "input");
  put(join(checkout, "AGENTS.md"), agents);
  put(join(input, "manifest.json"), "{}");
  // A fixture repository must not inherit a hook's GIT_DIR, and Bun reads the home directory once, at start.
  const env = { PATH: process.env.PATH!, HOME: home, XDG_CACHE_HOME: cache, TMPDIR: dir };
  expect(Bun.spawnSync(["git", "init", "-q", checkout], { env }).exitCode).toBe(0);
  const run = Bun.spawnSync([process.execPath, "-e", `import { engineeringInputs } from ${JSON.stringify(join(PLUGIN, "scripts/triage/controller.ts"))};
await engineeringInputs(${JSON.stringify(input)}, ${JSON.stringify(checkout)}, ${JSON.stringify(plugin)});`], { stdout: "pipe", stderr: "pipe", env });
  expect(run.stderr.toString()).toBe("");
  expect(run.exitCode).toBe(0);
  for (const page of PAGES) expect([page, readFileSync(join(input, "engineering", page), "utf8").trimEnd().split("\n").at(-1)]).toEqual([page, `From ${source}.`]);
  expect(JSON.parse(readFileSync(join(input, "knowledge.json"), "utf8")).result.knowledge.conventions_repository).toBe(source);
}, 30_000);
