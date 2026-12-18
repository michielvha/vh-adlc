---
status: draft
status_description: "Initial draft written with owner scope decisions; awaiting lint, commit, and advisory spec review."
issue: https://github.com/michielvha/vh-adlc/issues/366
goal: "Every in-repo vhco-tools plugin ships a harness-agnostic >= 512 x 512 px VH & Co logo, passes Claude and Antigravity strict plugin validation without cross-harness conflicts, and has verified submission packets ready and submitted to the Claude, OpenAI, and Antigravity public marketplaces."
covers:
  - .claude-plugin/marketplace.json
  - .agents/plugins/marketplace.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/assets/
  - plugins/vh-adlc/agents/
  - plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/remote-gui/plugin.json
  - plugins/remote-gui/.claude-plugin/plugin.json
  - plugins/remote-gui/assets/
  - plugins/paseo-hosts/plugin.json
  - plugins/paseo-hosts/.claude-plugin/plugin.json
  - plugins/paseo-hosts/assets/
  - plugins/github-app-registration/plugin.json
  - plugins/github-app-registration/.claude-plugin/plugin.json
  - plugins/github-app-registration/assets/
  - plugins/codex-qr-pairing/plugin.json
  - plugins/codex-qr-pairing/.claude-plugin/plugin.json
  - plugins/codex-qr-pairing/assets/
  - tests/vh-adlc/check.test.ts
  - docs/assets/
  - docs/internal/releasing.md
  - docs/reference/marketplace.md
---

# Plan: Public harness marketplaces and bundled VH & Co logo

Bundle a high-resolution VH & Co logo across all five in-repo `vhco-tools` plugins in a harness-agnostic layout, clear the Claude and Antigravity validator errors and warnings, and submit the verified packages to the Claude, OpenAI, and Antigravity public marketplaces.

## Context

### Owner summary

Users installing `vh-adlc` or any sibling plugin from `vhco-tools` currently have to paste a raw GitHub repository or tree URL into their harness. Once installed, Antigravity and Claude Code show a generic fallback icon ("V") because none of the plugins ship a logo asset or declare one in their manifest. On Antigravity, strict validation also fails on all three bundled `vh-adlc` agent files (so Antigravity skips them on load) and warns that `vh-adlc-retro` and `vh-adlc-spec` exceed its 24,000-byte skill body cap.

This feature covers all five in-repo `vhco-tools` plugins (`vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, and `codex-qr-pairing`) and both halves of the work: local harness-agnostic packaging fixes and public directory submissions for Claude, OpenAI (Codex), and Antigravity. `auth-refresh` lives in its own repository and stays out of scope here. VS Code Local chat has no centralized public store and already installs from `michielvha/vh-adlc` via `chat.plugins.marketplaces`.

Each in-repo plugin gets one canonical >= 512 x 512 px square VH & Co PNG sourced from the VitePress brand assets at `assets/icon.png`, wired through non-conflicting manifest fields so Claude Code, Codex, Antigravity, and VS Code Local chat all load cleanly from one package layout. The three `vh-adlc` agent manifests move their `tools` frontmatter to a YAML list verified against both Claude and Antigravity, and the two oversized skills move reference prose under `references/` so their `SKILL.md` bodies stay under 24,000 bytes. Package tests in `tests/vh-adlc/check.test.ts` are updated to enforce logo presence, byte parity, dimensions, and clean manifest parity without blocking harness-specific logo keys.

Portal submissions require owner identity verification and account sign-in, so the implementation prepares validated submission packets (including OpenAI ZIP archives and a submission checklist in `docs/internal/releasing.md`), and the owner submits them to Claude, OpenAI, and Antigravity. Third-party vendor review approval is outside repository control and is not a gate for completion; submission receipts are.

All checks listed in the Test Plan are planned checks; none have been executed against the proposed changes yet. No open questions remain. Accepting this spec authorizes task breakdown and implementation on a feature branch; pushing, opening a PR, merging, releasing, and submitting to external portals still require separate owner action or approval.

### Background

Harm: New users cannot discover `vh-adlc` or its sibling plugins in their harness's built-in marketplace and must copy GitHub URLs from the docs. After installation, Antigravity and Claude Code show a generic "V" icon instead of the VH & Co brand mark. On Antigravity, all three bundled `vh-adlc` agents fail to load (`agents 0`) and two skills are truncated at 24,000 bytes. None of this heals on its own.

Simplest alternative without submission machinery: Bundle a >= 512 x 512 px VH & Co logo inside `plugins/*/assets/`, fix the Antigravity validator errors and manifest tests, and keep self-hosted GitHub marketplace distribution without submitting to third-party portals.

Why this design beats the alternative: Local packaging fixes are needed either way to eliminate the generic icon and broken Antigravity agent loading, and the owner explicitly chose to include public directory submissions for Claude, OpenAI, and Antigravity across all five in-repo `vhco-tools` plugins so users can discover and install them natively.

Measured baseline at commit `60264041`:

- `docs/assets/vhco.png` and `site/public/vhco.png` are identical (`sha256: a1b4b6438d0dcdc3fb2b560157e46fd459fdc9a5eb2fdcce37e0c2e533127a41`), 295 x 295 px 8-bit RGBA PNG (`file` and `shasum -a 256`). None of the five directories under `plugins/` contain an `assets/` folder or a logo/icon file.
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` declare no `logo` or `icon` field. The same is true for `remote-gui`, `paseo-hosts`, `github-app-registration`, and `codex-qr-pairing`.
- `tests/vh-adlc/check.test.ts:182-186` asserts `portable` (`plugins/vh-adlc/plugin.json`) equals `{ $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json", ...m }` where `m` is `plugins/vh-adlc/.claude-plugin/plugin.json`. Line 208 asserts `plugins/vh-adlc/.codex-plugin` does not exist.
- `agy plugin validate plugins/vh-adlc --strict` fails with 3 errors and 2 warnings:
  - `agents/vh-adlc-blog-editor.agent.md:3`, `agents/vh-adlc-reviewer.agent.md:3`, and `agents/vh-adlc-seo.agent.md:3` fail YAML unmarshalling (`cannot unmarshal !!str into []string`), leaving `agents 0`.
  - `skills/vh-adlc-retro/SKILL.md` (27,275 bytes) and `skills/vh-adlc-spec/SKILL.md` (25,921 bytes) exceed Antigravity's 24,000-byte body cap.
  - `plugin.json` reports a missing `logo` notice.
- `agy plugin validate plugins/github-app-registration --strict` fails with 1 error (`no plugin.json found at the plugin root`). `remote-gui`, `paseo-hosts`, and `codex-qr-pairing` pass `agy` with the missing-logo notice.
- `claude plugin validate` on all five in-repo plugins passes with 1 directory warning (`ICON_MISSING`), stating the icon must be a square PNG or JPEG, 512 to 2048 px on each side, under 2 MB (SVG and WebP rejected), and warning that the file may become the listing icon only once on first portal save or submission.
- `claude plugin validate .` passes with 1 warning: `.claude-plugin/marketplace.json` has no `description`.

## Scope

In scope:

- Source a >= 512 x 512 px (up to 2048 x 2048 px, under 2 MB) square VH & Co PNG logo from the VitePress brand assets, update `docs/assets/vhco.png` (and `site/public/vhco.png` if kept in sync) or document its provenance in `docs/assets/README.md`, and bundle it as `assets/icon.png` in all five in-repo plugins: `vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, and `codex-qr-pairing`.
- Wire non-conflicting logo/icon metadata across manifests for all five plugins (`plugin.json` and `.claude-plugin/plugin.json`), including adding a root `plugin.json` for `github-app-registration` so it validates cleanly across harnesses without altering its `.claude-plugin/marketplace.json` entry.
- Add a top-level `description` to `.claude-plugin/marketplace.json` so `claude plugin validate .` passes with zero warnings.
- Fix the three `plugins/vh-adlc/agents/*.agent.md` `tools` frontmatter fields to a YAML list so both `agy plugin validate --strict` and `claude plugin validate` accept them without errors.
- Trim `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` below 24,000 bytes by moving supporting detail into `plugins/vh-adlc/references/` without changing any normative procedure or breaking existing tests.
- Update `tests/vh-adlc/check.test.ts` (and bump versions for every modified plugin per `check.test.ts:223-240`) so package tests enforce logo asset presence, square >= 512 px dimensions, <= 2 MB size, byte parity across plugins, and harness-agnostic manifest consistency.
- Document the public marketplace submission procedure and per-portal checklist in `docs/internal/releasing.md` (and update `docs/reference/marketplace.md` where availability notes change), build reproducible OpenAI submission ZIPs for the in-repo plugins, and have the owner submit the verified packages to the Claude directory, OpenAI Plugin Directory, and Antigravity Agent Marketplace.

Out of scope:

- `auth-refresh` (hosted in its own repository `michielvha/auth-refresh`; tracked separately if needed).
- Automated CI publishing to third-party portals (none of the three portals expose a documented unattended submission API, and OpenAI/Anthropic require interactive identity verification).
- Waiting on third-party vendor approval or listing publication after submission: vendor review timelines are outside this repository's control.
- Creating a centralized VS Code store listing (VS Code Local chat uses decentralized GitHub repos via `chat.plugins.marketplaces` and already supports `michielvha/vh-adlc`).
- Changing any `vh-adlc` workflow gate, binary command, or skill behavior beyond moving reference prose out of the two oversized `SKILL.md` files.

## Design

### Brand asset and single-file layout

One canonical square PNG (`>= 512 x 512` px, `<= 2048 x 2048` px, `< 2 MB`, transparent background with ~10% visual margin so it reads on light and dark themes) is sourced from the VitePress brand assets. It is placed at `assets/icon.png` inside each of the five in-repo plugins:

- `plugins/vh-adlc/assets/icon.png`
- `plugins/remote-gui/assets/icon.png`
- `plugins/paseo-hosts/assets/icon.png`
- `plugins/github-app-registration/assets/icon.png`
- `plugins/codex-qr-pairing/assets/icon.png`

Using PNG at `assets/icon.png` satisfies all four harnesses with one file:

- Claude Code's plugin directory validator auto-discovers `assets/icon.png` (and accepts `"icon": "assets/icon.png"` in `.claude-plugin/plugin.json`), requires PNG or JPEG (512 to 2048 px, < 2 MB), and rejects SVG and WebP.
- Antigravity reads `"logo": "assets/icon.png"` from root `plugin.json` and accepts `.png` (>= 128 x 128 px, 1:1 square, relative internal path without `../`).
- Codex reads `"logo": "./assets/icon.png"` (or `"assets/icon.png"`; verify exact relative path acceptance against `agy plugin validate --strict` and Codex during implementation) from root `plugin.json`.
- VS Code Local chat loads the same portable package and bundled `assets/icon.png` without conflict.

Because every plugin installs as an isolated directory (for example `agy plugin install .../tree/main/plugins/vh-adlc`), symlinks pointing outside the plugin root are forbidden. Each plugin stores its own byte-identical copy of `assets/icon.png`, and `tests/vh-adlc/check.test.ts` asserts byte equality across all five copies so they cannot drift.

### Harness-agnostic manifest parity

Each in-repo plugin keeps two manifests:

- `plugins/<name>/.claude-plugin/plugin.json`: Claude Code manifest with `name`, `version`, `description`, `author`, `homepage`, `repository` (as currently present), plus `"icon": "assets/icon.png"` if `claude plugin validate` accepts it without error (otherwise relying on Claude's auto-discovery of `assets/icon.png`).
- `plugins/<name>/plugin.json`: Portable root manifest with `$schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"`, all shared metadata fields matching `.claude-plugin/plugin.json` (`name`, `version`, `description`, `author`, `homepage`, `repository`), plus `"logo": "assets/icon.png"`.

No `.codex-plugin/` directory is added; `check.test.ts:208` keeps forbidding `.codex-plugin/` so the package does not fork into three manifests. `check.test.ts:182-186` is updated to compare the shared metadata fields between `plugin.json` and `.claude-plugin/plugin.json` while allowing the harness-specific logo key (`logo` in `plugin.json`, optional `icon` in `.claude-plugin/plugin.json`) and verifying that every referenced logo path resolves inside its plugin directory to a square PNG >= 512 x 512 px and < 2 MB.

`plugins/github-app-registration/plugin.json` is added with the same portable structure so all five in-repo plugins validate under `agy plugin validate --strict`. Its `.claude-plugin/marketplace.json` entry stays unchanged (`check.test.ts:211-220`), and `.agents/plugins/marketplace.json` stays unchanged for `github-app-registration` unless its Bun/Claude-only contract is explicitly widened later.

`.claude-plugin/marketplace.json` adds a top-level `"description"` field summarizing the `vhco-tools` plugin catalog so `claude plugin validate .` exits with zero warnings.

### Agent frontmatter and skill body size fixes

1. In `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, and `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, replace the comma-separated `tools:` string on line 3 with a YAML sequence (`tools: [Read, Grep, Glob, ...]`). Verify both `agy plugin validate plugins/vh-adlc --strict` (confirming `agents 3` instead of `agents 0`) and `claude plugin validate plugins/vh-adlc` pass with zero errors. If Claude Code rejects YAML sequences for `tools` on any tested version, pause and raise that conflict before shipping.
2. In `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` (currently 27,275 bytes) and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (currently 25,921 bytes), move non-entry reference detail into `plugins/vh-adlc/references/` and link to it from the skill body so each `SKILL.md` body is strictly under 24,000 bytes. Every existing contract assertion in `bun test tests/vh-adlc` must stay green.

### Public marketplace submission workflow

Because Claude (`claude.ai/directory/manage`), OpenAI (`developers.openai.com`), and Antigravity (partner intake form) require owner credentials, interactive identity verification, and manual review:

- Add a `Public marketplace submissions` section to `docs/internal/releasing.md` covering preflight validation commands (`agy plugin validate --strict`, `claude plugin validate`, `bun test tests/vh-adlc`), the OpenAI ZIP packaging command for each plugin, the exact portal URLs, and the Claude one-time listing icon lock warning.
- Build clean ZIP archives for OpenAI submission into a temporary directory outside the repository (no ZIP binaries committed to Git) and verify each archive contains `plugin.json`, `assets/icon.png`, and `skills/`.
- Before any portal submission, merge/release the updated plugin versions on `main` so public GitHub URLs point to commits that already contain the >= 512 x 512 px `assets/icon.png` (critical for Claude's one-time icon lock).
- The owner submits the verified packages to the three portals and records the submission dates/identifiers in the feature evidence.

### Upgrade, compatibility, and rollback

- Every modified plugin bumps its semantic version in both `plugin.json` and `.claude-plugin/plugin.json` (`check.test.ts:223-240`).
- Existing self-hosted marketplace users (`michielvha/vh-adlc` in Claude Code, Codex, VS Code Local chat, and `agy plugin install`) upgrade in place without changing marketplace URLs or plugin names.
- Rollback of local packaging changes is a standard Git revert on `main`. Because Claude's developer portal may lock a plugin's listing icon on first save, the pre-submission checklist gates Claude portal submission behind verifying the final >= 512 x 512 px PNG is already on `main` and passes `claude plugin validate` with zero warnings.

## Acceptance Criteria

- [ ] AC-01: All five in-repo plugins (`vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, `codex-qr-pairing`) bundle a byte-identical VH & Co logo at `assets/icon.png` that is a square PNG between 512 x 512 px and 2048 x 2048 px and under 2 MB, sourced from the VitePress brand assets.
- [ ] AC-02: `claude plugin validate` passes with zero errors and zero warnings (including no `ICON_MISSING`) on all five in-repo plugins and on the repository root `.claude-plugin/marketplace.json`.
- [ ] AC-03: `agy plugin validate --strict` passes with zero errors and zero warnings (no missing-logo notice, `agents 3` loaded for `vh-adlc`, and no 24,000-byte skill truncation warnings) on all five in-repo plugins.
- [ ] AC-04: Both `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` have bodies under 24,000 bytes with all existing `bun test tests/vh-adlc` tests passing and no normative workflow rules dropped.
- [ ] AC-05: `tests/vh-adlc/check.test.ts` enforces logo presence, square >= 512 px dimensions, <= 2 MB size, byte parity across all five in-repo plugins, shared metadata parity between `plugin.json` and `.claude-plugin/plugin.json`, and absence of `.codex-plugin/`; the full repository test suite (`bun test tests/vh-adlc --parallel --timeout 60000`, `go test ./...`, and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts`) passes.
- [ ] AC-06: `docs/internal/releasing.md` documents the public marketplace preflight, OpenAI ZIP packaging command, portal URLs, and Claude one-time icon lock warning, and verified OpenAI submission ZIPs are built cleanly from committed `main` for the in-repo plugins.
- [ ] AC-07: After the local packaging changes land on `main`, the owner submits the verified packages to the Claude directory (`claude.ai/directory/manage`), OpenAI Plugin Directory (`developers.openai.com`), and Antigravity Agent Marketplace intake form, and records the submission confirmation (or files a residual if a portal is temporarily closed or gated on an external prerequisite).

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Inspect `plugins/*/assets/icon.png` with `file`, `stat`, and `shasum -a 256` (plus the automated check in `tests/vh-adlc/check.test.ts`), confirming square PNG 512 to 2048 px, < 2 MB, and identical SHA-256 across all five plugins. |
| AC-02 | Run `claude plugin validate plugins/<name>` for all five in-repo plugins and `claude plugin validate .`, observing exit 0, zero errors, and zero warnings. |
| AC-03 | Run `agy plugin validate plugins/<name> --strict` for all five in-repo plugins, observing exit 0, zero errors, zero warnings, no missing-logo notice, and `agents 3` for `vh-adlc`. |
| AC-04 | Measure byte length of `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (< 24,000 bytes each) and run `bun test tests/vh-adlc --parallel --timeout 60000`. |
| AC-05 | Run `bun test tests/vh-adlc --parallel --timeout 60000`, `go test ./...`, and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts`, plus a negative test in `check.test.ts` confirming a missing or undersized icon fails. |
| AC-06 | Inspect `docs/internal/releasing.md` and execute its documented ZIP packaging command in a temp directory, verifying each ZIP contains `plugin.json`, `assets/icon.png`, and `skills/` with no `.git` or extraneous files. |
| AC-07 | Manual owner procedure: after merging the packaging PR to `main`, submit through `claude.ai/directory/manage`, `developers.openai.com`, and the Antigravity Marketplace intake form, and record each submission date/status in the AC-07 evidence line (or a residual issue if a portal blocks submission). |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Claude Code plugin directory portal](https://claude.ai/directory/manage): Third-party plugins are submitted through the self-serve portal rather than PRs to `anthropics/claude-plugins-official`.
- [Agent Plugins 1.0.0](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json): Portable `plugin.json` schema referenced by `plugins/vh-adlc/plugin.json`.
- Local validator `claude plugin validate` (run 2026-12-18): Established the 512 to 2048 px PNG/JPEG icon requirement, < 2 MB limit, SVG/WebP rejection, one-time portal icon lock warning, and missing `.claude-plugin/marketplace.json` description warning.
- Local validator `agy plugin validate --strict` (run 2026-12-18): Established the 3 agent frontmatter `tools` errors, 2 skill 24,000-byte body warnings, missing `plugin.json` in `github-app-registration`, and missing-logo notices.
- Antigravity `plugin` skill (`/Users/michielvh/.gemini/antigravity/builtin/skills/plugin/SKILL.md`): Documented `plugin.json` `logo` field constraints (relative path inside plugin, square >= 128 x 128 px, ~10% margin, transparent background).
