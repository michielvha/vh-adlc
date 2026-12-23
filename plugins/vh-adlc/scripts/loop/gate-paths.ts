// The one list of files that steer agents or hold the gates (references/loop-settings.md, Contract-verified merge).

/** The files `vh-adlc knowledge` reads a docs pin from, which are also the repository's onboarding files. */
export const PIN_BRIDGES = ["AGENTS.md", "CLAUDE.md", ".github/copilot-instructions.md"];

/** Files an agent host or Git reads by name, in any directory. */
const NAMED_FILES = ["AGENTS.md", "AGENTS.override.md", "CLAUDE.md", "CLAUDE.local.md", "GEMINI.md", ".mcp.json", ".gitattributes"];
/** Directories of agent configuration or Git hooks, in any directory: commands, skills, settings and what they run. */
const AGENT_DIRECTORIES = [".claude", ".codex", ".cursor", ".gemini", ".agents", ".githooks", ".husky"];
/** What GitHub and its agents read from `.github`. */
const GITHUB_DIRECTORIES = ["workflows", "instructions", "agents", "prompts", "skills", "hooks"];

/** A change to any of these always needs the owner. */
export const GATE_PATHS = [
  ".vh-adlc/**", ...GITHUB_DIRECTORIES.map(name => `.github/${name}/**`), ...PIN_BRIDGES,
  ...NAMED_FILES.map(name => `**/${name}`), ...AGENT_DIRECTORIES.map(name => `**/${name}/**`),
  "CODEOWNERS", ".github/CODEOWNERS", "docs/CODEOWNERS", ".gitmodules",
];

/** One spelling for the names a case-insensitive file system treats as the same file. */
export const foldCase = (path: string) => path.normalize("NFC").toUpperCase().toLowerCase();

/** A pattern as Git writes paths: a leading `./` or `/` goes, and a trailing `/` means everything below. */
const asGitPath = (pattern: string) => pattern.replace(/^(!?)(?:\.?\/+)+/, "$1").replace(/\/$/, "/**");

/** The patterns a braced one stands for, innermost braces first; an escaped one is left as it is. */
function alternatives(pattern: string): string[] {
  const braces = pattern.includes("\\") ? null : /\{([^{}]*)\}/.exec(pattern);
  if (!braces) return [pattern];
  return braces[1]!.split(",").flatMap(item => alternatives(pattern.slice(0, braces.index) + item + pattern.slice(braces.index + braces[0].length)));
}

/**
 * The directories a pattern goes through, such as `.github` for `.github/workflows/**`: replacing one with a link or a
 * submodule changes everything below it. One that ends in a wildcard names no directory in particular, and a pattern
 * that starts with `!` has none.
 */
function parents(pattern: string): string[] {
  if (pattern.startsWith("!")) return [];
  const parts = pattern.split("/");
  return parts.slice(1).map((_, index) => parts.slice(0, index + 1)).filter(prefix => prefix.at(-1) && !/[*?[\\]/.test(prefix.at(-1)!)).map(prefix => prefix.join("/"));
}

/** Whether `path` matches a pattern in any letter case, or is a directory a pattern goes through. */
export function gated(patterns: string[], path: string): boolean {
  const folded = foldCase(path);
  return patterns.map(asGitPath).some(pattern => new Bun.Glob(pattern).match(path)
    || [pattern, ...alternatives(pattern).flatMap(parents)].some(item => new Bun.Glob(foldCase(item)).match(folded)));
}
