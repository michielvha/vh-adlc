// The one list of files that steer agents or hold the gates (references/loop-settings.md, Contract-verified merge).

/** The files `vh-adlc knowledge` reads a docs pin from, which are also the repository's onboarding files. */
export const PIN_BRIDGES = ["AGENTS.md", "CLAUDE.md", ".github/copilot-instructions.md"];

/** Instruction files an agent host reads by name, in any directory. */
const INSTRUCTION_FILES = ["AGENTS.md", "AGENTS.override.md", "CLAUDE.md", "CLAUDE.local.md", "GEMINI.md", ".mcp.json"];
/** Directories of agent configuration or Git hooks, in any directory: commands, skills, settings and what they run. */
const AGENT_DIRECTORIES = [".claude", ".codex", ".cursor", ".gemini", ".agents", ".githooks", ".husky"];
/** The directory entry itself counts too: replacing it with a link changes everything under it. */
const directory = (path: string) => [path, `${path}/**`];

/** A change to any of these always needs the owner. */
export const GATE_PATHS = [...new Set([
  ...directory(".vh-adlc"), ...directory(".github/workflows"), ...directory(".github/instructions"),
  ...PIN_BRIDGES, ...INSTRUCTION_FILES.map(name => `**/${name}`), ...AGENT_DIRECTORIES.flatMap(name => directory(`**/${name}`)),
  "CODEOWNERS", ".github/CODEOWNERS", "docs/CODEOWNERS",
])];
