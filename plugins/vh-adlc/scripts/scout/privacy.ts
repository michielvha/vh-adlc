// Refuses a commit that would publish something private. Findings name the kind and line, never the value.
import { readGit } from "../git-read";
import { loadPatterns } from "../retro/redact";
import { origin } from "../triage/settings";
import { fail, isTracking, linksIn } from "./records";

/** Consecutive lines that a commit adds to one file. */
export type Added = { file: string; line: number; text: string };
export type Finding = { kind: string; file: string; line: number };
/** A bare name is an ordinary word often enough that the agent has to see which one was meant. */
export type NameWarning = Finding & { name: string };
export type Inspection = { visibility: string; refused: Finding[]; names: NameWarning[] };

// The @ can also be URL-encoded or a JSON escape. An SSH remote is no address:
// `git@host:path.git` or `ssh://git@host/path`. Any other `git@` counts, also
// `git@host:path` without `.git`, which reads the same as an address before a colon.
const EMAIL = /(?<![A-Za-z0-9._%+-])(?!git@[A-Za-z0-9.-]+:[\w~\/.-]+\.git(?![\w\/-]))(?<!\bssh:\/\/(?=git@[A-Za-z0-9.-]+(?::\d+)?\/))[A-Za-z0-9._%+-]+(?:@|%40|\\+u0040)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/;
const USER_LINK = /\bhttps?:\/\/[^\s/?#]*@/i;
/** Starts every commit message the helper writes. */
export const COMMIT_PREFIX = "docs(research): record ";
const PARAMETERS = ["v", "id", "p"];

/** Everything `commit` adds to `base`: lines, new file names and the commit message. */
export function addedBy(repo: string, base: string, commit: string): Added[] {
  const added: Added[] = [{ file: "commit message", line: 1, text: readGit(repo, "log", "-1", "--format=%B", commit).toString().trimEnd() }];
  const changes = readGit(repo, "diff-tree", "-r", "-z", "--no-renames", "--name-status", base, commit).toString().split("\0");
  for (let at = 0; at + 1 < changes.length; at += 2) {
    const path = changes[at + 1]!;
    if (changes[at] === "A") added.push({ file: "file name", line: 1, text: path });
    const patch = readGit(repo, "diff-tree", "-p", "-U0", "--text", "--no-renames", "--no-ext-diff", "--no-textconv", "--no-color", base, commit, "--", path).toString();
    for (const hunk of patch.split(/^(?=@@ )/m).slice(1)) {
      const start = /^@@ -\S+ \+(\d+)/.exec(hunk), lines = hunk.split("\n").slice(1).filter(line => line.startsWith("+")).map(line => line.slice(1));
      if (!start) fail("the commit's changes could not be read");
      if (lines.length) added.push({ file: path, line: Number(start[1]), text: lines.join("\n") });
    }
  }
  return added;
}

/** Checks the added lines; `base` is the default branch before the commit. Throws when GitHub cannot be asked. */
export function inspect(repo: string, base: string, added: Added[]): Inspection {
  const refused: Finding[] = [], names: NameWarning[] = [];
  for (const block of added) {
    for (const { expression } of loadPatterns()) {
      for (const found of block.text.matchAll(expression)) refused.push({ kind: "secret", file: block.file, line: block.line + block.text.slice(0, found.index).split("\n").length - 1 });
    }
  }
  const eachLine = (visit: (text: string, at: { file: string; line: number }) => void) => {
    for (const { file, line, text } of added) text.split("\n").forEach((one, offset) => visit(one, { file, line: line + offset }));
  };
  eachLine((text, at) => {
    if (USER_LINK.test(text)) refused.push({ kind: "link with a user name", ...at });
    else if (EMAIL.test(text)) refused.push({ kind: "email address", ...at });
    if (linksIn(text).some(hasOtherParameter)) refused.push({ kind: "link with a parameter", ...at });
  });
  const { repository, hostname } = origin(repo), visibility = ask(hostname, [`repos/${repository}`], ".visibility")[0];
  if (!visibility) fail("GitHub could not be asked whether this repository is public");
  if (visibility === "private") return { visibility, refused, names };
  for (const full of ask(hostname, ["--paginate", "user/repos?per_page=100"], ".[] | select(.private) | .full_name")) {
    const name = full.slice(full.indexOf("/") + 1), hits: Finding[] = [], bare: NameWarning[] = [];
    eachLine((text, at) => {
      if (holdsName(text, full)) hits.push({ kind: "private repository", ...at });
      else if (holdsBareName(at.file === "commit message" ? text.replace(COMMIT_PREFIX, "") : text, name)) bare.push({ kind: "name of a private repository", ...at, name });
    });
    if ((hits.length || bare.length) && !alreadyNamed(repo, base, full)) { refused.push(...hits); names.push(...bare); }
  }
  return { visibility, refused, names };
}

function hasOtherParameter(link: string): boolean {
  try { return [...new URL(link).searchParams.keys()].some(name => !PARAMETERS.includes(name) && !isTracking(name)); } catch { return true; }
}

function holdsName(text: string, name: string): boolean {
  const literal = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w.-])${literal}(?:\\.git)?(?![\\w-]|\\.\\w)`, "i").test(text.replace(/%2f/gi, "/"));
}

/** A part of a path, such as `docs/guide.md`, names a folder and no repository. */
function holdsBareName(text: string, name: string): boolean {
  return text.split(/[^\s()[\]<>"'`]*\/[^\s()[\]<>"'`]*/).some(part => holdsName(part, name));
}

function alreadyNamed(repo: string, commit: string, full: string): boolean {
  // `git grep` exits with an error when nothing matches.
  let lines: string;
  try { lines = readGit(repo, "grep", "-h", "-I", "-i", "-F", "-e", full, commit).toString(); } catch { return false; }
  return lines.split("\n").some(line => holdsName(line, full));
}

/** A read of the GitHub API with the user's own login. The shared reader does not serve `user/repos`. */
function ask(hostname: string, endpoint: string[], filter: string): string[] {
  const result = Bun.spawnSync(["gh", "api", "--hostname", hostname, "--method", "GET", ...endpoint, "--jq", filter], { env: { ...process.env, GH_PROMPT_DISABLED: "1" }, stdout: "pipe", stderr: "pipe", timeout: 60_000 });
  if (result.exitCode !== 0) fail("GitHub could not be asked, so nothing can be published");
  return result.stdout.toString().split("\n").filter(Boolean);
}
