// Where a repository keeps its records, and how its default branch is read without moving a ref.
import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { gitEnvironment, readGit } from "../git-read";
import { resolveInside } from "../triage/settings";
import { checkTogether, fail, INDEX_MARK, match, parseRecord, RECORD_NAME, renderIndex, repositoryPath, ScoutError, type Query, type SourceRecord } from "./records";

export type Declaration = { folder: string; index: string; command?: string };

/** Reads the `Research sources:` lines of an AGENTS.md. */
export function declaration(agents: string): Declaration | undefined {
  const one = (pattern: RegExp, name: string): string | undefined => {
    const found = [...agents.matchAll(pattern)].map(match => match[1]!.trim());
    if (found.length > 1) fail(`AGENTS.md holds more than one "${name}" line`);
    return found[0];
  };
  const declared = one(/^Research sources:(.*)$/gm, "Research sources:"), command = one(/^Research sources index:(.*)$/gm, "Research sources index:");
  if (declared === undefined) return undefined;
  const folder = posix.normalize(declared.replace(/^`(.*)`$/, "$1")).replace(/\/+$/, "");
  if (!repositoryPath(declared.replace(/^`(.*)`$/, "$1")) || folder === "." || !folder.includes("/")) fail("the Research sources line must name a folder below another folder of the repository");
  if (command === undefined) return { folder, index: `${folder}.md` };
  const shell = /^`([^`]+)`$/.exec(command)?.[1]?.trim();
  if (!shell) fail("the Research sources index line must hold one command in backticks");
  return { folder, index: `${folder}.md`, command: shell };
}

export type Tip = { branch: string; commit: string };

/** Fetches the origin's default branch. No branch, tag or FETCH_HEAD of the checkout moves. */
export function defaultTip(repo: string): Tip {
  const branch = /^ref: refs\/heads\/(\S+)\tHEAD$/m.exec(remote(repo, "ls-remote", "--symref", "origin", "HEAD"))?.[1];
  const commit = branch && fetchBranch(repo, branch);
  if (!commit) fail("the origin names no default branch");
  return { branch: branch!, commit };
}

/** Fetches one branch of the origin and returns its commit, or undefined when the origin does not have it. */
export function fetchBranch(repo: string, branch: string): string | undefined {
  const commit = /^([0-9a-f]{40,64})\t/.exec(remote(repo, "ls-remote", "origin", `refs/heads/${branch}`))?.[1];
  if (commit) remote(repo, "fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "--refmap=", "origin", `refs/heads/${branch}`);
  return commit;
}

function remote(repo: string, ...args: string[]): string {
  const result = Bun.spawnSync(["git", ...args], { cwd: repo, env: gitEnvironment(), stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: 120_000 });
  if (result.exitCode !== 0) fail("the origin could not be read");
  return result.stdout.toString();
}

/** The object that holds a file at a commit, or undefined when the commit does not have it. */
export function blobAt(repo: string, commit: string, path: string): string | undefined {
  return /^\d+ blob ([0-9a-f]+)\t/.exec(readGit(repo, "ls-tree", commit, "--", path).toString())?.[1];
}

export function fileAt(repo: string, commit: string, path: string): string | undefined {
  const blob = blobAt(repo, commit, path);
  return blob && readGit(repo, "cat-file", "blob", blob).toString();
}

export function find(repo: string, query: Query) {
  const tip = defaultTip(repo), declared = declaration(fileAt(repo, tip.commit, "AGENTS.md") ?? "");
  if (!declared) return { status: "not-joined", commit: tip.commit, matches: [] };
  const matches = [], unreadable: string[] = [];
  for (const entry of readGit(repo, "ls-tree", "-z", tip.commit, "--", `${declared.folder}/`).toString().split("\0").filter(Boolean)) {
    const [, kind, blob, path] = /^\d+ (\w+) ([0-9a-f]+)\t([\s\S]+)$/.exec(entry) ?? [];
    if (kind !== "blob" || !path || !RECORD_NAME.test(posix.basename(path))) continue;
    let record: SourceRecord;
    try { record = parseRecord(path, readGit(repo, "cat-file", "blob", blob!).toString()); }
    catch (error) { if (!(error instanceof ScoutError)) throw error; unreadable.push(error.message); continue; }
    const passages = match(record, query);
    if (passages) matches.push({ path, blob, title: record.title, verdict: record.verdict, description: record.description, received: record.received, follow_ups: record.follow_ups, passages });
  }
  return { status: "answered", commit: tip.commit, matches, unreadable };
}

/** Checks every record in a working tree and, without a declared command, writes or compares the index. */
export function buildIndex(root: string, check: boolean) {
  const agents = join(root, "AGENTS.md"), declared = declaration(existsSync(agents) ? readFileSync(agents, "utf8") : "");
  if (!declared) return { status: "not-joined" };
  const folder = resolveInside(root, declared.folder), records: SourceRecord[] = [];
  for (const name of existsSync(folder) ? readdirSync(folder).sort() : []) {
    if (!name.endsWith(".md") || declared.command && name === "README.md") continue;
    const path = `${declared.folder}/${name}`, file = join(folder, name);
    if (!RECORD_NAME.test(name) || !lstatSync(file).isFile()) fail(`${path}: only files named source-<slug>.md belong in this folder`);
    records.push(parseRecord(path, readFileSync(file, "utf8")));
  }
  checkTogether(records);
  if (declared.command) return { status: "current", records: records.length, index_command: declared.command };
  const target = resolveInside(root, declared.index), wanted = renderIndex(records, declared.index), present = existsSync(target) ? readFileSync(target, "utf8") : undefined;
  if (present === wanted) return { status: "current", records: records.length, index: declared.index };
  if (check) return { status: "out-of-date", records: records.length, index: declared.index };
  if (present !== undefined && !present.includes(INDEX_MARK)) fail(`${declared.index} was not generated by this helper, so it is left alone`);
  writeFileSync(target, wanted);
  return { status: "written", records: records.length, index: declared.index };
}
