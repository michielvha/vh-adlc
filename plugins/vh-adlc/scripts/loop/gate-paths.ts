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
export const foldCase = (path: string) => path.normalize("NFC").toLowerCase().toUpperCase().toLowerCase().normalize("NFC");

/** A pattern as Git writes paths: a leading `./` or `/` goes, and a trailing `/` means everything below. */
const asGitPath = (pattern: string) => pattern.replace(/^(!?)(?:\.?\/+)+/, "$1").replace(/\/$/, "/**");

/** Whether `path` matches a pattern in any letter case. */
export function gated(patterns: string[], path: string): boolean {
  const folded = foldCase(path);
  return patterns.map(asGitPath).some(pattern => new Bun.Glob(pattern).match(path) || new Bun.Glob(foldCase(pattern)).match(folded));
}
