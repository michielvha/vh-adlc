// Compares two vh-adlc binaries, each with its own conventions pin, on a list of feature documents:
//
//   bun tests/vh-adlc/gate-rules/compare.ts --old <binary> --new <binary> --old-pin <sha> --new-pin <sha> \
//     [--repo <dir>] [document...]
//
// Without documents it takes every one in docs/specs/. It prints each difference and the number of documents and
// commands, and exits 0 without a difference, 1 with one, and 2 when an answer cannot be compared.
//
// The repository's own pin wins over the plugin's. So unless both pins are the repository's, each side runs in a
// temporary clone of HEAD whose instruction files name its pin; uncommitted work is then not compared.
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { PIN_BRIDGES } from "../../../plugins/vh-adlc/scripts/loop/review-scope";

export const COMMANDS = [["gate", "planned"], ["gate", "in-progress"], ["gate", "complete"], ["lint"], ["next"], ["fresh"]];

/** The results a document's answer can have. Any other, such as error or missing-page, says nothing about the document. */
const RESULTS = ["pass", "fail", "answered", "malformed"];
/** Data that follows from the pin or the commit alone, not from what the document holds. */
const LEFT_OUT = ["line", "rule", "local_sha", "remote_sha"];

type Raw = { exit: number; stdout: string };
type Finding = { code?: string; path?: string; line?: number; message?: string };
type Answer = { exit: number; result: string; failing: string[]; data: Record<string, unknown>; findings: string[] };

/** One answer with everything that is compared, or why there is none. */
export function read(raw: Raw): Answer | string {
  if (!raw.stdout.trim()) return `no output, exit ${raw.exit}`;
  let report: { result?: unknown; knowledge?: unknown; data?: Record<string, unknown> | null; findings?: Finding[] };
  try { report = JSON.parse(raw.stdout); } catch { return `output that is not JSON, exit ${raw.exit}`; }
  if (typeof report?.result !== "string") return `JSON without a result, exit ${raw.exit}`;
  if (!RESULTS.includes(report.result)) return `result ${report.result}, exit ${raw.exit}`;
  if (!report.knowledge) return `the rules did not load, result ${report.result}, exit ${raw.exit}`;
  const { failing, ...rest } = report.data ?? {};
  return {
    exit: raw.exit, result: report.result, failing: (failing as string[] | undefined) ?? [],
    data: Object.fromEntries(Object.entries(rest).filter(([key]) => !LEFT_OUT.includes(key))),
    findings: (report.findings ?? []).map((item) => `${item.code} ${item.path}:${item.line} ${item.message}`),
  };
}

/** What differs between two answers. `invalid` means they cannot be compared, so the run proves nothing. */
export function difference(before: Raw, after: Raw): { invalid: boolean; text: string } | null {
  const a = read(before), b = read(after);
  if (typeof a === "string" || typeof b === "string") {
    return { invalid: true, text: [typeof a === "string" ? `old: ${a}` : "", typeof b === "string" ? `new: ${b}` : ""].filter(Boolean).join("; ") };
  }
  if ((a.result === "malformed") !== (b.result === "malformed")) return { invalid: true, text: `result ${a.result} -> ${b.result}` };
  const parts = (["exit", "result"] as const).filter((key) => a[key] !== b[key]).map((key) => `${key} ${a[key]} -> ${b[key]}`);
  const only = (left: string[], right: string[]) => left.filter((item) => !right.includes(item));
  if (only(b.failing, a.failing).length) parts.push(`newly failing: ${only(b.failing, a.failing).join(", ")}`);
  if (only(a.failing, b.failing).length) parts.push(`no longer failing: ${only(a.failing, b.failing).join(", ")}`);
  for (const key of new Set([...Object.keys(a.data), ...Object.keys(b.data)])) {
    const was = JSON.stringify(a.data[key]), is = JSON.stringify(b.data[key]);
    if (was !== is) parts.push(`${key} ${was} -> ${is}`);
  }
  parts.push(...only(a.findings, b.findings).map((item) => `- ${item}`), ...only(b.findings, a.findings).map((item) => `+ ${item}`));
  // The same findings or conditions in another order or number differ too.
  if (!parts.length && JSON.stringify(a) !== JSON.stringify(b)) parts.push("the order or number of findings or conditions");
  return parts.length ? { invalid: false, text: parts.join("; ") } : null;
}

function git(dir: string, ...args: string[]): string {
  const run = Bun.spawnSync(["git", "-C", dir, ...args], { stdout: "pipe", stderr: "pipe" });
  if (run.exitCode !== 0) throw Error(`git ${args[0]}: ${run.stderr.toString().trim()}`);
  return run.stdout.toString().trim();
}

const PIN = /(vhco-pro\/docs\/blob\/)[0-9a-f]{40}/g;
const bridges = (dir: string) => PIN_BRIDGES.map((name) => join(dir, name)).filter((path) => existsSync(path));

/** A clone of the repository's HEAD, on the same branch, whose instruction files name the pin. */
function pinned(repo: string, pin: string, dir: string): string {
  git(repo, "clone", "-q", "--shared", "--no-tags", repo, dir);
  const main = Bun.spawnSync(["git", "-C", repo, "rev-parse", "-q", "--verify", "refs/remotes/origin/main"], { stdout: "ignore", stderr: "ignore" });
  if (main.exitCode === 0) {
    git(dir, "fetch", "-q", repo, "+refs/remotes/origin/main:refs/remotes/origin/main");
    git(dir, "remote", "set-head", "origin", "main");
  }
  let named = 0;
  for (const path of bridges(dir)) {
    const text = readFileSync(path, "utf8");
    named += text.match(PIN)?.length ?? 0;
    writeFileSync(path, text.replace(PIN, `$1${pin}`));
  }
  if (!named) throw Error("no instruction file of the repository names a conventions pin");
  git(dir, "-c", "user.name=compare", "-c", "user.email=compare@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "--allow-empty", "-am", "pin");
  return dir;
}

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { old: { type: "string" }, new: { type: "string" }, "old-pin": { type: "string" }, "new-pin": { type: "string" }, repo: { type: "string", default: "." } },
  });
  const pins = [values["old-pin"] ?? "", values["new-pin"] ?? ""];
  if (!values.old || !values.new || !pins.every((pin) => /^[0-9a-f]{40}$/.test(pin))) {
    throw Error("--old, --new, --old-pin and --new-pin are required, and a pin is a full commit ID");
  }
  const repo = realpathSync(git(values.repo!, "rev-parse", "--show-toplevel"));
  const documents = positionals.length ? positionals : readdirSync(join(repo, "docs/specs")).sort().map((name) => `docs/specs/${name}`)
    .filter((path) => path.endsWith(".md") && readFileSync(join(repo, path), "utf8").startsWith("---\n"));
  if (!documents.length) throw Error("there is no document to compare");
  const scratch = mkdtempSync(join(realpathSync(tmpdir()), "vh-gate-compare-"));
  try {
    const current = bridges(repo).flatMap((path) => readFileSync(path, "utf8").match(PIN) ?? []);
    const inPlace = current.length > 0 && pins.every((pin) => current.every((link) => link.endsWith(pin)));
    const sides = [values.old, values.new].map((binary, i) => ({
      binary: resolve(binary), pin: pins[i], dir: inPlace ? repo : pinned(repo, pins[i], join(scratch, String(i))),
    }));
    const jobs = documents.flatMap((document) => COMMANDS.map((command) => ({ document, command })));
    const found: ReturnType<typeof difference>[] = Array(jobs.length).fill(null);
    let next = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next < jobs.length) {
        const i = next++, { document, command } = jobs[i];
        const [before, after] = await Promise.all(sides.map(async ({ binary, pin, dir }): Promise<Raw> => {
          const run = Bun.spawn([binary, ...command, document, "--repo", dir, "--plugin-pin", pin], { cwd: dir, stdout: "pipe", stderr: "ignore" });
          const stdout = await new Response(run.stdout).text();
          return { exit: await run.exited, stdout };
        }));
        found[i] = difference(before, after);
      }
    }));
    let differs = 0, invalid = 0;
    found.forEach((item, i) => {
      if (!item) return;
      if (item.invalid) invalid++; else differs++;
      console.log(`${item.invalid ? "INVALID" : "DIFFERS"} ${jobs[i].document} ${jobs[i].command.join(" ")}: ${item.text}`);
    });
    console.log(`${documents.length} documents, ${jobs.length} commands: ${differs} differ, ${invalid} cannot be compared`);
    return invalid ? 2 : differs ? 1 : 0;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  try { process.exitCode = await main(); } catch (error) { console.error((error as Error).message); process.exitCode = 2; }
}
