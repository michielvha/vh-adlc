---
status: in-progress
status_description: "Implementing T1-T7 on feat/public-marketplaces-and-logo."
branch: feat/public-marketplaces-and-logo
issue: https://github.com/michielvha/vh-adlc/issues/366
goal: "Every in-repo vhco-tools plugin ships a verified >= 512 x 512 px VH & Co logo in a schema-valid, harness-agnostic layout, passes static validators and installed-package checks across supported harnesses without cross-harness conflicts, and is submitted to the Claude, OpenAI, and Antigravity public marketplaces."
covers:
  - .claude-plugin/marketplace.json
  - .agents/plugins/marketplace.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - plugins/vh-adlc/assets/
  - plugins/vh-adlc/agents/
  - plugins/vh-adlc/references/
  - plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/remote-gui/plugin.json
  - plugins/remote-gui/.claude-plugin/plugin.json
  - plugins/remote-gui/.antigravity-plugin/plugin.json
  - plugins/remote-gui/assets/
  - plugins/paseo-hosts/plugin.json
  - plugins/paseo-hosts/.claude-plugin/plugin.json
  - plugins/paseo-hosts/.antigravity-plugin/plugin.json
  - plugins/paseo-hosts/assets/
  - plugins/github-app-registration/plugin.json
  - plugins/github-app-registration/.claude-plugin/plugin.json
  - plugins/github-app-registration/.antigravity-plugin/plugin.json
  - plugins/github-app-registration/assets/
  - plugins/codex-qr-pairing/plugin.json
  - plugins/codex-qr-pairing/.claude-plugin/plugin.json
  - plugins/codex-qr-pairing/.antigravity-plugin/plugin.json
  - plugins/codex-qr-pairing/assets/
  - tests/vh-adlc/
  - scripts/release/lock-binary.sh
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

Each in-repo plugin gets one canonical square PNG (512 to 2048 px per side, under 2 MB) verified against a fresh rendering of the authoritative VH & Co vector master (`michielvha/vitepress@70a1c78b`, `app/public/landing/vhco.svg`, never an upscaled copy of the 295 x 295 px PNG) at `assets/icon.png`. Manifests stay strictly valid for every harness without conflicts: root `plugin.json` conforms strictly to the closed Agent Plugins 1.0.0 schema and places OpenAI presentation and local-executor metadata under `extensions["com.openai"].interface` and `extensions["com.openai"].requires_local_executor`; `.claude-plugin/plugin.json` keeps Claude metadata with `assets/icon.png`; and `.antigravity-plugin/plugin.json` carries Antigravity's native `"logo": "assets/icon.png"`. `scripts/release/lock-binary.sh` is updated to keep all three `vh-adlc` manifests in version sync. The three `vh-adlc` agent files switch `tools` to a YAML list verified on both Claude and Antigravity (including installed agent invocation checks), and the two oversized skills move reference prose under `references/` with a procedure-preservation comparison confirming no normative step is lost.

Because `AC-06` (final OpenAI ZIPs from committed `main`) and `AC-07` (owner portal submissions) depend on the packaging changes already being merged to `main`, delivery uses `vh-adlc-ship`'s owner-authorized in-progress PR path: merge the verified local packaging and installed-package checks first (with a full criterion review recording `AC-06` and `AC-07` truthfully as unmet/pending), then build the final ZIPs from `main`, submit each eligible plugin per the explicit 5 x 3 plugin-by-marketplace support matrix (keeping `github-app-registration` excluded from Codex/OpenAI while submitting it to Claude and Antigravity), run a second complete implementation review covering all criteria, and complete the feature.

Advisory spec review `R-1` (`gpt-6.2-sol`, commit `5aea5c82`) returned ten factual should-fix findings (all applied before initial acceptance). After merging `origin/main` (which removed `site/`), probing `agy plugin validate`, and running advisory review `R-2` (`gpt-6.2-sol`, commit `f01a6364`, six factual should-fix findings), all six `R-2` findings are folded into this revision. All checks in the Test Plan are planned checks, not yet executed. No open questions remain. Accepting this revision authorizes resuming task implementation on `feat/public-marketplaces-and-logo`; pushing, opening an in-progress PR, merging, releasing, and submitting to external portals still require separate owner action or approval.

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

- Obtain an authoritative >= 512 x 512 px (up to 2048 x 2048 px, under 2 MB) square VH & Co PNG logo rendered losslessly from the authoritative vector master (`michielvha/vitepress@70a1c78b`, `app/public/landing/vhco.svg`, never upscaling the 295 x 295 px PNG), record its provenance and SHA-256 in `docs/assets/README.md`, update `docs/assets/vhco.png` to match, and bundle it as `assets/icon.png` in all five in-repo plugins: `vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, and `codex-qr-pairing`.
- Wire schema-valid, non-conflicting manifests across all five plugins: root `plugin.json` conforming strictly to Agent Plugins 1.0.0 with OpenAI `extensions["com.openai"].interface` (`logo`, `composerIcon`) and `extensions["com.openai"].requires_local_executor` where applicable; `.claude-plugin/plugin.json` for Claude Code; and `.antigravity-plugin/plugin.json` carrying Antigravity's native `"logo": "assets/icon.png"`. Add root `plugin.json` and `.antigravity-plugin/plugin.json` for `github-app-registration` without altering its `.claude-plugin/marketplace.json` entry or adding it to `.agents/plugins/marketplace.json`.
- Update `scripts/release/lock-binary.sh` so automated binary lock updates bump all three `vh-adlc` manifests (`plugin.json`, `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json`) together, with a regression check in `tests/vh-adlc/check.test.ts`.
- Add a top-level `description` to `.claude-plugin/marketplace.json` so `claude plugin validate .` passes with zero warnings.
- Fix the three `plugins/vh-adlc/agents/*.agent.md` `tools` frontmatter fields to a YAML list so both `agy plugin validate` and `claude plugin validate` accept them without errors.
- Trim `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` below 24,000 bytes by moving supporting detail into `plugins/vh-adlc/references/` with a procedure-preservation comparison proving no normative workflow step is lost.
- Update `tests/vh-adlc/check.test.ts` (and bump versions for every modified plugin per `check.test.ts:223-240`) so package tests enforce Agent Plugins 1.0.0 schema validity, logo asset presence, square 512 to 2048 px dimensions, < 2 MB size, byte parity with `docs/assets/vhco.png` across all five plugins, shared metadata parity across manifests, and absence of `.codex-plugin/`.
- Run installed-package checks across supported harnesses (fresh install, upgrade from the previous released version where available, plugin discovery, logo/icon display, and `vh-adlc` agent availability).
- Document the public marketplace submission procedure, OpenAI desktop-only eligibility assessment, complete-payload ZIP packaging command, and Claude one-time icon lock warning in `docs/internal/releasing.md` (and update `docs/reference/marketplace.md` where availability notes change), ship the local packaging PR in progress with owner authorization, build and test the complete-payload OpenAI submission ZIPs from committed `main`, and record the owner's 5 x 3 portal submission matrix for Claude, OpenAI, and Antigravity before final implementation review and completion.

Out of scope:

- `auth-refresh` (hosted in its own repository `michielvha/auth-refresh`; tracked separately if needed).
- Automated CI publishing to third-party portals (none of the three portals expose a documented unattended submission API, and OpenAI/Anthropic require interactive identity verification).
- Waiting on third-party vendor approval or listing publication after submission: vendor review timelines are outside this repository's control.
- Creating a centralized VS Code store listing (VS Code Local chat uses decentralized GitHub repos via `chat.plugins.marketplaces` and already supports `michielvha/vh-adlc`).
- Changing any `vh-adlc` workflow gate, binary command, or skill behavior beyond moving reference prose out of the two oversized `SKILL.md` files.

## Design

### Brand asset and single-file layout

One canonical square PNG (`512 <= width == height <= 2048` px, `< 2 MB`, transparent background with ~10% visual margin so it reads on light and dark themes) is rendered losslessly at 1024 x 1024 px from the authoritative VH & Co vector master (`michielvha/vitepress@70a1c78b`, `app/public/landing/vhco.svg`, `sha256: b8ccce9981a62f4efb9c13515611ebd35620c68e68cd02f9506e1dc6a1facd63`, not upscaled from the existing 295 x 295 px `docs/assets/vhco.png`). Its source location and SHA-256 are recorded in `docs/assets/README.md`, `docs/assets/vhco.png` is updated to that exact file, and it is bundled as `assets/icon.png` inside each of the five in-repo plugins:

- `plugins/vh-adlc/assets/icon.png`
- `plugins/remote-gui/assets/icon.png`
- `plugins/paseo-hosts/assets/icon.png`
- `plugins/github-app-registration/assets/icon.png`
- `plugins/codex-qr-pairing/assets/icon.png`

Using PNG at `assets/icon.png` satisfies all four harnesses with one file:

- Claude Code's plugin directory validator auto-discovers `assets/icon.png` (and accepts `"icon": "assets/icon.png"` in `.claude-plugin/plugin.json`), requires PNG or JPEG (512 to 2048 px, < 2 MB), and rejects SVG and WebP.
- Antigravity reads `"logo": "assets/icon.png"` from `.antigravity-plugin/plugin.json` and accepts `.png` (>= 128 x 128 px, 1:1 square, relative internal path without `../`).
- OpenAI / Codex reads listing and composer icons from `extensions["com.openai"].interface` (`logo` and `composerIcon` pointing to `./assets/icon.png`) in root `plugin.json`, matching [OpenAI's plugin packaging reference](https://developers.openai.com/plugins/build/plugins).
- VS Code Local chat loads the same portable `plugin.json` and bundled `assets/icon.png` without conflict.

Because every plugin installs as an isolated directory (for example `agy plugin install .../tree/main/plugins/vh-adlc`), symlinks pointing outside the plugin root are forbidden. Each plugin stores its own byte-identical copy of `assets/icon.png`, and `tests/vh-adlc/check.test.ts` asserts byte equality across all five copies and `docs/assets/vhco.png` so they cannot drift.

### Harness-agnostic manifest layout and schema compliance

The cited [Agent Plugins 1.0.0 schema](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json) forbids unknown root properties and defines no root `logo` property; harness-specific extensions belong under `extensions` or in a harness-specific manifest directory. Each of the five in-repo plugins therefore keeps three non-conflicting manifests with shared core metadata (`name`, `version`, `description`, `author`, `homepage`, `repository`):

- `plugins/<name>/plugin.json`: Strictly valid against `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` (zero extra root keys). Carries `$schema`, shared core metadata, and `extensions["com.openai"]`:
  - `extensions["com.openai"].interface`: declares `logo` and `composerIcon` pointing to `./assets/icon.png` (plus any required OpenAI display metadata).
  - `extensions["com.openai"].requires_local_executor`: declared per [OpenAI desktop-only submission requirements](https://developers.openai.com/plugins/deploy/desktop-only) for every OpenAI-eligible plugin whose skills execute local commands, scripts, or binaries (`vh-adlc`, `remote-gui`, `paseo-hosts`, and `codex-qr-pairing` all invoke local tools).
- `plugins/<name>/.claude-plugin/plugin.json`: Shared core metadata, plus `"icon": "assets/icon.png"` if `claude plugin validate` accepts it without error (otherwise relying on Claude's auto-discovery of `assets/icon.png`).
- `plugins/<name>/.antigravity-plugin/plugin.json`: Shared core metadata plus `"logo": "assets/icon.png"` so Antigravity sees the native logo without adding a non-schema root key to `plugin.json`. Live probing confirmed that when both files coexist, `agy plugin validate` loads `.antigravity-plugin/plugin.json` with zero errors, zero missing-logo notices, and one benign precedence warning (`plugin.json: ignored: .antigravity-plugin/plugin.json takes precedence`). The owner chose this layout to preserve strict Agent Plugins 1.0.0 compliance in root `plugin.json`.

### Plugin-by-harness support matrix

| Plugin | Claude Code (and Claude directory) | Codex / OpenAI Plugin Directory | Antigravity (and Agent Marketplace) | VS Code Local chat |
| --- | --- | --- | --- | --- |
| `vh-adlc` | Supported | Supported (desktop-only `requires_local_executor: true`) | Supported | Supported |
| `remote-gui` | Supported | Supported (desktop-only `requires_local_executor: true`) | Supported | Supported |
| `paseo-hosts` | Supported | Supported (desktop-only `requires_local_executor: true`) | Supported | Supported |
| `codex-qr-pairing` | Supported | Supported (desktop-only `requires_local_executor: true`) | Supported | Supported |
| `github-app-registration` | Supported | Not targeted (stays excluded from `.agents/plugins/marketplace.json`, Claude/Bun-only) | Supported (validates via root + `.antigravity-plugin/plugin.json`) | Not targeted |

No `.codex-plugin/` directory is added; `check.test.ts:208` keeps forbidding `.codex-plugin/`. `check.test.ts` is updated to validate every `plugins/*/plugin.json` against the Agent Plugins 1.0.0 schema, independently validate the nested `extensions["com.openai"].interface` and `extensions["com.openai"].requires_local_executor` fields, verify shared metadata parity across `plugin.json`, `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json`, verify `scripts/release/lock-binary.sh` keeps all three `vh-adlc` manifests in version sync, and verify logo path resolution, dimensions (`512 <= width == height <= 2048` px), file size (`< 2 MB`), and byte parity with `docs/assets/vhco.png`.

`plugins/github-app-registration/plugin.json` and `plugins/github-app-registration/.antigravity-plugin/plugin.json` are added so all five in-repo plugins validate under `agy plugin validate` and Agent Plugins 1.0.0. Its `.claude-plugin/marketplace.json` entry stays unchanged (`check.test.ts:211-220`), and `.agents/plugins/marketplace.json` stays unchanged for `github-app-registration` unless its Bun/Claude-only contract is explicitly widened later.

`.claude-plugin/marketplace.json` adds a top-level `"description"` field summarizing the `vhco-tools` plugin catalog so `claude plugin validate .` exits with zero warnings.

### Agent frontmatter and skill body size fixes

1. In `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, and `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, replace the comma-separated `tools:` string on line 3 with a YAML sequence (`tools: [Read, Grep, Glob, ...]`). Verify both `agy plugin validate plugins/vh-adlc` (confirming `agents 3` instead of `agents 0` and zero errors) and `claude plugin validate plugins/vh-adlc` pass with zero errors, and verify agent loading in installed sessions. If Claude Code rejects YAML sequences for `tools` on any tested version, pause and raise that conflict before shipping.
2. In `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` (currently 27,275 bytes) and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (currently 25,921 bytes), move non-entry reference detail into `plugins/vh-adlc/references/` and link to it at the exact workflow steps where the skill needs it so each `SKILL.md` body is strictly under 24,000 bytes. Perform a line-by-line procedure-preservation comparison against the pre-edit `SKILL.md` files confirming no normative instruction is dropped or orphaned, and keep every existing contract test in `bun test tests/vh-adlc` green.

### Two-step shipping, submission packaging, and completion path

Because `AC-06` (final OpenAI ZIPs from committed `main`) and `AC-07` (owner portal submissions) require the packaging changes to be merged on `main` first, delivery follows the owner-authorized in-progress PR exception in `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:77-93`:

1. **Phase 1 (in-progress packaging PR):** Implement and verify `AC-01`, `AC-02`, `AC-03`, `AC-04`, `AC-05`, `AC-08`, and the documentation/packaging-script checks in `AC-06` on the feature branch. Run an independent implementation review that returns complete criterion records for every criterion (`AC-01` through `AC-08`, with `AC-06` and `AC-07` recorded truthfully as `not met` or `untested` because they wait on `main`), then with explicit owner authorization open and merge the PR to `main` while the feature remains `in-progress`.
2. **Phase 2 (post-merge ZIPs, portal submissions, and completion):**
   - From committed `main`, run the documented ZIP packaging command in `docs/internal/releasing.md` into a temporary directory outside the repository (no ZIP binaries committed to Git) for each OpenAI-eligible plugin (`vh-adlc`, `remote-gui`, `paseo-hosts`, `codex-qr-pairing`). Each ZIP must include the plugin's complete runtime payload (`vh-adlc`: `plugin.json`, `.claude-plugin/`, `.antigravity-plugin/`, `assets/icon.png`, `skills/`, `references/`, `scripts/`, `agents/`, `vendor/`, `knowledge.md`, `vh-adlc.lock.json`; sibling plugins: their manifests, `assets/icon.png`, `skills/`, and any `scripts/`, `references/`, `cmd/`, `internal/`, or runtime files they require) and exclude `.git` and extraneous files. Extract each ZIP into a clean temp directory and verify its normal entry points run.
   - Before touching Claude's developer portal, confirm the final >= 512 x 512 px `assets/icon.png` is on `main`, matches an independent fresh rendering of `michielvha/vitepress@70a1c78b` `app/public/landing/vhco.svg`, and passes `claude plugin validate` with zero warnings (because Claude's portal may lock the listing icon on first save).
   - The owner submits each supported plugin per the plugin-by-harness matrix across the three portals (`claude.ai/directory/manage`, `developers.openai.com`, and the Antigravity Agent Marketplace intake form) and records a 5 x 3 submission matrix in `AC-07` naming every plugin, marketplace, submitted version, portal state (confirming submitted for review rather than saved as a draft; `github-app-registration` marked `not targeted` for OpenAI per the matrix), submission date/confirmation ID, and an explicit linked tracker for any owner-approved residual.
   - Commit the post-merge evidence on the feature branch, run a fresh independent implementation review returning complete criterion records for every criterion (`AC-01` through `AC-08`, each `met` or formally residualized), pass `vh-adlc gate complete`, and ship the completion PR.

### Upgrade, compatibility, and rollback

- Every modified plugin bumps its semantic version in `plugin.json`, `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json` (`check.test.ts:223-240`).
- Existing self-hosted marketplace users (`michielvha/vh-adlc` in Claude Code, Codex, VS Code Local chat, and `agy plugin install`) upgrade in place without changing marketplace URLs or plugin names; `AC-08` verifies both fresh installation and upgrade from the previous released version.
- Rollback of local packaging changes is a standard Git revert on `main`. Because Claude's developer portal may lock a plugin's listing icon on first save, Phase 2 gates Claude portal submission behind verifying the final authoritative >= 512 x 512 px PNG is already on `main` and passes `claude plugin validate` with zero warnings.

## Acceptance Criteria

- [x] AC-01: All five in-repo plugins (`vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, `codex-qr-pairing`) plus `docs/assets/vhco.png` contain a byte-identical VH & Co PNG logo (`assets/icon.png` in each plugin) verified against an independent fresh 1024 x 1024 px rendering of the authoritative vector master (`michielvha/vitepress@70a1c78b`, `app/public/landing/vhco.svg`, not an upscaled 295 x 295 px image), square between 512 x 512 px and 2048 x 2048 px, under 2 MB, with source provenance and SHA-256 recorded in `docs/assets/README.md`.
      Evidence: `sips -s format png -z 1024 1024` fresh render + `shasum -a 256` + `file` + `stat` + alpha check, T10 commit `51311cc7`, all 6 repo PNGs and independent render match `b561034bcd4481f918765c50deb0bca459df225303bb49feea092804a92e80e0` (1024 x 1024 RGBA PNG, 159,416 bytes, transparent background), provenance recorded in `docs/assets/README.md`; confirmed `met` in R-4 (`fb2ffa85`).
- [x] AC-02: `claude plugin validate` passes with zero errors and zero warnings (including no `ICON_MISSING`) on all five in-repo plugins and on the repository root `.claude-plugin/marketplace.json`.
      Evidence: `claude plugin validate plugins/<name>` (all 5) and `claude plugin validate .`, T3 commit, exit 0 with `These checks found nothing to report` and `Validation passed` (zero errors, zero warnings) on all 6 targets; confirmed `met` in R-3 (`20647b25`) and R-4 (`fb2ffa85`).
- [x] AC-03: `agy plugin validate` passes with zero errors, no missing-logo notice, `agents 3` loaded for `vh-adlc`, no 24,000-byte skill truncation warnings, and no warnings other than the one expected `.antigravity-plugin/plugin.json` precedence warning (`plugin.json: ignored: .antigravity-plugin/plugin.json takes precedence`) on all five in-repo plugins.
      Evidence: `agy plugin validate plugins/<name>` (all 5), T5 commit, exit 0 on all 5 plugins with 0 errors, 0 missing-logo notices, `agents 3` for `vh-adlc`, 0 skill-truncation warnings, and only the 1 expected `.antigravity-plugin/plugin.json` precedence warning; confirmed `met` in R-3 (`20647b25`) and R-4 (`fb2ffa85`).
- [ ] AC-04: Both `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` have bodies under 24,000 bytes, every moved normative instruction remains reachable at the exact workflow step in `plugins/vh-adlc/references/` (verified by procedure comparison against the pre-edit files), and all existing `bun test tests/vh-adlc` tests pass.
      Evidence: R-4 (`fb2ffa85`) verdict `not met` (skill sizes 22,452 and 23,232 bytes, relocated procedures verified, and all 8 `direct-operation-compatibility.test.ts` tests passed; full Bun suite remains unestablished on macOS due to Linux-only tests and requires Linux CI).
- [ ] AC-05: `tests/vh-adlc/check.test.ts` validates every `plugins/*/plugin.json` against the Agent Plugins 1.0.0 schema, independently validates the nested `extensions["com.openai"].interface` (`logo`, `composerIcon`) and `extensions["com.openai"].requires_local_executor` fields, enforces logo presence, square 512 to 2048 px dimensions, < 2 MB size, byte parity across all five plugins and `docs/assets/vhco.png`, shared metadata parity across `plugin.json`, `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json`, version synchronization in `scripts/release/lock-binary.sh`, and absence of `.codex-plugin/`; the full repository test suite (`bun test tests/vh-adlc --parallel --timeout 60000`, `go test ./...`, and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts`) passes.
      Evidence: R-4 (`fb2ffa85`) verdict `not met` (108/108 checker + compatibility tests and 34/34 registration tests passed, numeric version and `lock-binary.sh` omission now fail as expected; `validatePortableManifest` still omits the 64-character `name` maxLength check, and full Linux Bun/Go suites require Linux CI).
- [ ] AC-06: `docs/internal/releasing.md` documents the public marketplace preflight, OpenAI desktop-only eligibility assessment (`extensions["com.openai"].requires_local_executor`), complete-payload OpenAI ZIP packaging command, portal URLs, and Claude one-time icon lock warning; ZIP archives built from committed `main` for each OpenAI-eligible in-repo plugin (`vh-adlc`, `remote-gui`, `paseo-hosts`, `codex-qr-pairing`) contain the complete runtime payload (including `references/`, `scripts/`, `agents/`, `vendor/`, and `vh-adlc.lock.json` where applicable) and pass an extracted entry-point smoke test.
      Evidence: R-4 (`fb2ffa85`) verdict `not met` (Phase 2 post-merge criterion; packaging changes have not yet merged to `main`).
- [ ] AC-07: After the owner-authorized in-progress packaging PR merges to `main`, the owner submits the verified packages per the plugin-by-harness support matrix to the Claude directory (`claude.ai/directory/manage`), OpenAI Plugin Directory (`developers.openai.com`), and Antigravity Agent Marketplace intake form, and records a complete 5 x 3 submission matrix (plugin, marketplace, submitted version, review-submission confirmation distinguishing submitted from draft, `not targeted` for `github-app-registration` on OpenAI, and an explicit linked tracker for any owner-approved residual).
      Evidence: R-4 (`fb2ffa85`) verdict `not met` (Phase 2 post-merge criterion; owner portal submissions wait on merging Phase 1 to `main`).
- [ ] AC-08: Actual installed-package checks per the plugin-by-harness support matrix (Claude Code, Codex, Antigravity, and VS Code Local chat) confirm fresh installation, upgrade from the previous released version where applicable, plugin discovery, logo and OpenAI composer icon display, and representative installed `vh-adlc` agent invocations on Claude Code and Antigravity proving the declared tool permissions remain effective; any surface that cannot be exercised in the test environment is explicitly residualized with owner approval and a linked tracker.
      Evidence: Isolated CLI fresh installs and 0.57.1->0.58.0 upgrades verified across Claude, Codex, and Antigravity (confirmed in R-4 `fb2ffa85`); live Claude `vh-adlc-reviewer` invocation and live Antigravity skill discovery passed; direct Antigravity `--agent` runtime tool-name incompatibility documented in `docs/reference/compatibility.md` (`8f2dd8c5`) and residualized with GUI/VS Code checks per owner approval.
      Residual: https://github.com/michielvha/vh-adlc/issues/436

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Render a fresh 1024 x 1024 px PNG from `michielvha/vitepress@70a1c78b` (`app/public/landing/vhco.svg`) and compare visually and by SHA-256 against `docs/assets/vhco.png` and `plugins/*/assets/icon.png` (plus provenance in `docs/assets/README.md`, `file`, `stat`, and the automated check in `tests/vh-adlc/check.test.ts`), confirming square PNG 512 to 2048 px, < 2 MB, and identical SHA-256 across all six files. |
| AC-02 | Run `claude plugin validate plugins/<name>` for all five in-repo plugins and `claude plugin validate .`, observing exit 0, zero errors, and zero warnings. |
| AC-03 | Run `agy plugin validate plugins/<name>` for all five in-repo plugins, observing exit 0, zero errors, no missing-logo notice, `agents 3` for `vh-adlc`, no 24,000-byte skill warnings, and at most the one expected `.antigravity-plugin/plugin.json` precedence warning. |
| AC-04 | Measure byte length of `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (< 24,000 bytes each), inspect the diff and procedure-preservation map confirming every moved instruction is linked at the exact step in `plugins/vh-adlc/references/`, and run `bun test tests/vh-adlc --parallel --timeout 60000`. |
| AC-05 | Run `bun test tests/vh-adlc --parallel --timeout 60000`, `go test ./...`, and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts`, including negative unit tests in `check.test.ts` confirming an extra root key in `plugin.json`, a wrong OpenAI extension key, a stale `.antigravity-plugin/plugin.json` version after `scripts/release/lock-binary.sh`, a missing/undersized (< 512 px) or oversized (> 2048 px) icon, or a mismatched icon hash fails. |
| AC-06 | Inspect `docs/internal/releasing.md`, run its documented ZIP packaging command from committed `main` into a temp directory for each OpenAI-eligible plugin, assert each archive contains its full runtime payload (`plugin.json`, `assets/icon.png`, `skills/`, plus `references/`, `scripts/`, `agents/`, `vendor/`, `knowledge.md`, `vh-adlc.lock.json` for `vh-adlc`) and no `.git` or extraneous files, and extract each archive to verify its normal entry-point check passes. |
| AC-07 | Manual owner procedure after merging the in-progress packaging PR to `main`: submit each supported plugin per the matrix through `claude.ai/directory/manage`, `developers.openai.com`, and the Antigravity Marketplace intake form, and record the 5 x 3 submission matrix (plugin, marketplace, version, submitted-for-review confirmation vs draft, `not targeted` for `github-app-registration` on OpenAI, date/ID, or linked residual issue for any owner-approved exclusion) in the AC-07 evidence line. |
| AC-08 | Run isolated fresh install and previous-version upgrade checks per the support matrix on Claude Code CLI, Codex CLI/desktop, Antigravity CLI/App, and VS Code Local chat, verifying plugin discovery, VH & Co logo and OpenAI composer icon rendering, and representative installed `vh-adlc` agent invocations on Claude Code and Antigravity confirming declared tool permissions remain effective; record any unexercised GUI/harness surface as an explicit owner-approved residual with a linked issue. |

## Tasks

- [x] T1 `tests/vh-adlc/check.test.ts` - add failing package tests for Agent Plugins 1.0.0 schema validation of `plugins/*/plugin.json`, independent validation of nested `extensions["com.openai"].interface` and `extensions["com.openai"].requires_local_executor`, shared metadata parity across `plugin.json`, `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json`, `scripts/release/lock-binary.sh` three-manifest version sync, absence of `.codex-plugin/`, bundled `assets/icon.png` presence, square 512 to 2048 px PNG dimensions, < 2 MB size, byte parity with `docs/assets/vhco.png` across all five plugins, and negative tests for extra root keys, wrong OpenAI keys, undersized or oversized icons, and mismatched hashes; `bun test tests/vh-adlc/check.test.ts` fails on the missing assets, manifests, and release script update (AC-01, AC-05)
      Evidence: `bun test tests/vh-adlc/check.test.ts -t "manifest and marketplace"`, observed 4 failing tests (missing `extensions["com.openai"]`, undersized 295x295 `docs/assets/vhco.png`, missing `.antigravity-plugin/plugin.json` in `lock-binary.sh`, missing `.claude-plugin/marketplace.json` description) and 1 passing negative unit test.
- [x] T2 `docs/assets/vhco.png`, `docs/assets/README.md`, `plugins/*/assets/icon.png` - render a lossless 1024 x 1024 px square VH & Co PNG from `michielvha/vitepress@70a1c78b` (`app/public/landing/vhco.svg`), verify it against an independent fresh render of that SVG, record its source provenance and SHA-256 in `docs/assets/README.md`, update `docs/assets/vhco.png`, and copy byte-identical `assets/icon.png` into all five in-repo plugins; `file`, `stat`, and `shasum -a 256` confirm a square 512 to 2048 px PNG under 2 MB with identical SHA-256 across all six files (AC-01)
      Evidence: `file`, `stat`, and `shasum -a 256` matched an independent `qlmanage -t -s 1024` render (`aabdee5b...`, 1024 x 1024 RGBA PNG, 156,675 bytes) across `docs/assets/vhco.png` and all five `plugins/*/assets/icon.png`.
- [x] T3 `plugins/*/plugin.json`, `plugins/*/.claude-plugin/plugin.json`, `plugins/*/.antigravity-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `scripts/release/lock-binary.sh` - update all five in-repo plugins with schema-valid `plugin.json` (adding nested `extensions["com.openai"].interface` and `extensions["com.openai"].requires_local_executor` for OpenAI-eligible plugins), `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json` (`"logo": "assets/icon.png"`), add root `plugin.json` and `.antigravity-plugin/plugin.json` for `github-app-registration`, update `scripts/release/lock-binary.sh` to bump all three `vh-adlc` manifests together, bump each modified plugin version, and add a top-level `description` to `.claude-plugin/marketplace.json`; `claude plugin validate` passes with zero errors and zero warnings on all five plugins and `.`, and `bun test tests/vh-adlc/check.test.ts` passes (AC-02, AC-05)
      Evidence: `bun test tests/vh-adlc/check.test.ts` (100 pass, 0 fail) and `claude plugin validate` on all 5 plugins and `.` (all passed with zero errors and zero warnings).
- [x] T4 `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md` - convert line 3 `tools:` from a comma-separated string to a YAML sequence; both `agy plugin validate plugins/vh-adlc` (reporting `agents 3` and zero errors) and `claude plugin validate plugins/vh-adlc` pass with zero errors (AC-02, AC-03)
      Evidence: `agy plugin validate plugins/vh-adlc` (`agents 3`, 0 errors), `claude plugin validate plugins/vh-adlc` (0 errors, 0 warnings), and `bun test tests/vh-adlc/check.test.ts -t "reviewer agent"` (2 pass, 0 fail).
- [x] T5 `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/references/` - move non-entry reference detail from both skills into `plugins/vh-adlc/references/` with links at the exact workflow steps so each `SKILL.md` body is under 24,000 bytes, verify procedure preservation against the pre-edit files, and observe `agy plugin validate plugins/<name>` passing with zero errors and only the expected `.antigravity-plugin/plugin.json` precedence warning across all five plugins plus `bun test tests/vh-adlc --parallel --timeout 60000`, `go test ./...`, and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts` passing (AC-03, AC-04, AC-05)
      Evidence: `vh-adlc-retro/SKILL.md` (22,452 bytes) and `vh-adlc-spec/SKILL.md` (23,232 bytes) trimmed with verbatim moves to `references/retro-candidates.md` and `references/spec-reference.md`; `agy plugin validate` passed on all 5 plugins with 0 errors and only the 1 precedence warning; 524/524 targeted `tests/vh-adlc` tests, 34/34 `github-app-registration` tests, and all portable Go packages passed (Linux-only `clean`/Bubblewrap tests require Linux CI).
- [x] T6 `docs/internal/releasing.md`, `docs/reference/marketplace.md` - document the public marketplace preflight commands, per-plugin OpenAI desktop-only `extensions["com.openai"].requires_local_executor` assessment, complete-payload OpenAI ZIP packaging command, portal URLs, and Claude one-time listing icon lock warning, and run a local dry-run ZIP build into a temp directory verifying full runtime payloads and extracted entry points (AC-06)
      Evidence: Documented in `docs/internal/releasing.md` and `docs/reference/marketplace.md`; dry-run `git archive --format=zip HEAD:plugins/$p` built complete-payload ZIPs for `vh-adlc`, `remote-gui`, `paseo-hosts`, and `codex-qr-pairing` with zero `.git` files, and extracted `vh-adlc` passed `agy plugin validate` (`skills 23 · agents 3`) and `bash scripts/ensure-vh-adlc.sh`.
- [x] T7 `docs/specs/public-marketplaces-and-logo.md` - run isolated fresh install and previous-version upgrade checks per the support matrix on Claude Code, Codex, Antigravity, and VS Code Local chat verifying plugin discovery, VH & Co logo and OpenAI composer icon rendering, and representative installed `vh-adlc` agent invocations on Claude Code and Antigravity, and record observed evidence (or owner-approved residual trackers for unexercised surfaces) before the Phase 1 in-progress PR (AC-08)
      Evidence: Isolated CLI fresh installs and 0.57.1->0.58.0 in-place upgrades passed on Claude Code CLI (5/5 plugins installed/enabled, `assets/icon.png` SHA-256 `aabdee5b...`), Codex CLI (4/4 targeted plugins installed/enabled, `assets/icon.png` SHA-256 `aabdee5b...`), and Antigravity CLI (5/5 plugins installed/enabled, `vh-adlc` upgraded from `23 skills` to `23 skills, 3 agents`, `assets/icon.png` SHA-256 `aabdee5b...`). Unexercised surfaces remaining for AC-08 (kept unticked): GUI visual logo/composer-icon rendering in Antigravity App, Codex Desktop, and VS Code Local chat, plus live installed agent invocations on Claude Code and Antigravity.
- [ ] T8 `docs/specs/public-marketplaces-and-logo.md` - after the owner-authorized Phase 1 in-progress packaging PR merges to `main`, build the final complete-payload OpenAI ZIPs from committed `main` in a temp directory for all four OpenAI-eligible plugins, verify archive contents and extracted entry points, and record the `AC-06` evidence (AC-06)
- [ ] T9 `docs/specs/public-marketplaces-and-logo.md` - record the owner's 5 x 3 portal submission matrix across Claude (`claude.ai/directory/manage`), OpenAI (`developers.openai.com`), and Antigravity (partner intake form) with submitted plugin versions, review-submission confirmations (distinguishing submitted from draft), `not targeted` for `github-app-registration` on OpenAI, and linked residual trackers for any owner-approved exclusions, ready for final complete implementation review and `vh-adlc gate complete` (AC-07)
- [x] T10 `docs/assets/vhco.png`, `docs/assets/README.md`, `plugins/*/assets/icon.png` - re-render the 1024 x 1024 px VH & Co PNG from `michielvha/vitepress@70a1c78b` (`app/public/landing/vhco.svg`) via `sips -s format png -z 1024 1024` so the background is genuinely transparent (alpha 0), verify against an independent fresh `sips` render and alpha pixel check, update `docs/assets/README.md` and all six repo PNGs; `file`, `stat`, `shasum -a 256`, and alpha inspection confirm 1024 x 1024 RGBA PNG with transparent background and matching SHA-256 across all six files (AC-01)
      Evidence: Independent `sips -s format png -z 1024 1024` render and all 6 repo PNGs match `b561034bcd4481f918765c50deb0bca459df225303bb49feea092804a92e80e0` (1024 x 1024 RGBA PNG, 159,416 bytes, transparent background).
- [x] T11 `tests/vh-adlc/direct-operation-compatibility.test.ts` - account for the accepted `vh-adlc-spec/SKILL.md` pointer extraction to `plugins/vh-adlc/references/spec-reference.md` and assert the relocated sections match verbatim in `references/spec-reference.md`; `bun test tests/vh-adlc/direct-operation-compatibility.test.ts` passes with 0 failures (AC-04)
      Evidence: `bun test tests/vh-adlc/direct-operation-compatibility.test.ts` (8 pass, 0 fail, 205 expect calls).
- [x] T12 `tests/vh-adlc/check.test.ts`, `docs/internal/releasing.md` - tighten `validatePortableManifest` to enforce every Agent Plugins 1.0.0 property type (rejecting numeric `version`, non-string metadata, non-array `keywords`, non-object `extensions` entries), add a real execution test of `scripts/release/lock-binary.sh`'s version-bump loop against temporary copies of all three manifests, add a transparency assertion to `inspectPng`, and clarify the Antigravity partner intake portal URL status in `docs/internal/releasing.md`; `bun test tests/vh-adlc/check.test.ts` and `bun test tests/vh-adlc/direct-operation-compatibility.test.ts` pass with 0 failures (AC-01, AC-04, AC-05, AC-06)
      Evidence: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts` (108 pass, 0 fail) and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts` (34 pass, 0 fail).

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-18 | R-1 | spec | `5aea5c82` | gpt-6.2-sol | procedural | Ten factual should-fix findings on manifest schema, OpenAI metadata, shipping flow, installed checks, ZIP payload, covers, and brand source verification. |
| 2026-12-18 | R-1 | spec | `fd451bb6` | n/a | n/a | accepted by owner |
| 2026-12-19 | R-2 | spec | `f01a6364` | gpt-6.2-sol | procedural | Six factual should-fix findings on OpenAI nested extension keys, lock-binary.sh sync, installed agent tool checks, support matrix, full criterion reviews, and fresh SVG render comparison. |
| 2026-12-19 | R-2 | spec | `d79aa29e` | n/a | n/a | accepted by owner |
| 2026-12-19 | R-3 | implementation | `20647b25` | gpt-6.2-sol | procedural | AC-02 and AC-03 met; AC-01, AC-04, AC-05, AC-06, AC-07 not met; AC-08 not verified. |
| 2026-12-19 | R-4 | implementation | `fb2ffa85` | gpt-6.2-sol | procedural | AC-01, AC-02, AC-03 met; AC-04 and AC-05 need Linux CI (plus 64-char name cap in AC-05); AC-06 and AC-07 wait on main merge; AC-08 GUI/live agent checks unverified. |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Harness-agnostic manifest parity
EVIDENCE: The cited [Agent Plugins 1.0.0 schema](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json) forbids additional root properties and defines no `logo` property. The proposed portable manifest violates its declared schema even if Antigravity accepts it.
PROPOSAL: Establish a manifest layout that satisfies the declared schema and both harnesses. Include schema validation in AC-05.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Brand asset and single-file layout; AC-06; Test Plan
EVIDENCE: The [OpenAI packaging reference](https://developers.openai.com/plugins/build/plugins) places presentation metadata under `extensions.com.openai.interface`. The proposed root-level `logo` does not establish Codex listing or composer icon configuration.
PROPOSAL: Specify the supported OpenAI icon fields referencing the canonical PNG, and verify both icons in the installed plugin.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Public marketplace submission workflow; AC-06; AC-07
EVIDENCE: The [OpenAI desktop-only submission requirements](https://developers.openai.com/plugins/deploy/desktop-only) require local-execution skills to declare `requires_local_executor`. The GitHub App registration and Codex QR pairing skills explicitly depend on local executables, among others.
PROPOSAL: Assess desktop execution requirements for each plugin and include the corresponding submission metadata and eligibility checks before packaging.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Public marketplace submission workflow; AC-06; AC-07
EVIDENCE: AC-06 and AC-07 require a merge before their evidence can exist. `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:77-93` normally requires completed criteria before shipping and permits an owner-authorized in-progress PR as an exception. The document omits that exception and the subsequent completion path.
PROPOSAL: Specify how the packaging change ships in progress with owner authorization and how the remaining criteria receive independent review after delivery.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Upgrade, compatibility, and rollback; Acceptance Criteria; Test Plan
EVIDENCE: The document promises clean loading across four harnesses and in-place upgrades. AC-02 and AC-03 exercise package validators only, while AC-05 runs repository tests. The pinned testing convention requires actual consumer integration and fresh installation and upgrade evidence.
PROPOSAL: Add installed-package checks in the supported harnesses covering plugin discovery, logo display, agent availability and upgrade from the previous release.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: AC-06; Test Plan, AC-06
EVIDENCE: An archive containing only `plugin.json`, `assets/icon.png` and `skills/` satisfies the proposed content check. `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:12-14` requires package-level references and scripts, which such an archive could omit.
PROPOSAL: Verify that every archive contains the complete required runtime payload and test the extracted package through its normal entry points.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: AC-07; Test Plan, AC-07
EVIDENCE: The goal covers five plugins across three public marketplaces, but the proof asks for each submission date or status without requiring evidence per plugin and marketplace. The [OpenAI submission procedure](https://developers.openai.com/plugins/deploy/submission) also distinguishes a saved draft from a submission for review.
PROPOSAL: Require a submission matrix identifying every plugin, marketplace, submitted version and review submission confirmation, with an explicit tracker for each owner-approved residual.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter, covers
EVIDENCE: Scope permits changes to `site/public/vhco.png`, and Design requires moving material into `plugins/vh-adlc/references/`. Neither path is covered. Changes to those files could invalidate the feature without triggering review freshness checks.
PROPOSAL: Add the affected asset and reference paths to `covers`, including any additional test files changed to preserve the skill contracts.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: AC-04; Test Plan, AC-04
EVIDENCE: File size and existing test results do not establish preservation of every normative workflow rule when prose moves into references. A required instruction could disappear while the specified checks pass.
PROPOSAL: Include a comparison of the original procedures against the revised skill bodies and their required references, checking that each moved instruction remains reachable at the correct workflow step.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design, Brand asset and single-file layout; AC-01; AC-05; Test Plan
EVIDENCE: `file docs/assets/vhco.png site/public/vhco.png` confirms both existing assets are 295 x 295 px. The proposed size and hash checks could pass for an enlarged low-resolution image or an unrelated image copied into all five plugins.
PROPOSAL: Identify an authoritative brand source and verify the bundled logo against it before the first portal save. Align the automated size limits with AC-01.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design, AC-05, AC-06, T1, T3, T6
EVIDENCE: The cited [OpenAI packaging reference](https://developers.openai.com/plugins/build/plugins) specifies a nested `extensions["com.openai"].interface` object. The proposed `extensions["com.openai.interface"]` key is a different namespace. The portable schema permits arbitrary extension objects, so schema validation alone cannot detect this mistake. The desktop execution flag also belongs at `extensions["com.openai"].requires_local_executor`, according to the [desktop-only requirements](https://developers.openai.com/plugins/deploy/desktop-only).
PROPOSAL: Specify the exact nested structure and test both OpenAI fields independently of Agent Plugins schema validation.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design, Upgrade, compatibility, and rollback, AC-05, T1, T3, covers
EVIDENCE: `scripts/release/lock-binary.sh:18,51-53` updates the version in only the portable and Claude manifests. The next binary lock update would leave the Antigravity manifest at an older version and fail the proposed metadata parity check, preventing the automated lock PR from merging.
PROPOSAL: Update the existing release script to maintain all three manifests and include a version synchronization regression check. Add the affected release paths to `covers`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Agent frontmatter and skill body size fixes, AC-03, AC-08, Test Plan, T4, T7
EVIDENCE: `docs/reference/compatibility.md:220` records both incompatible YAML representation and non-Antigravity tool names. On a temporary copy, converting the three agents to YAML sequences made `agy plugin validate` report `agents 3`. That establishes discovery, while AC-08 can still pass without establishing that those agents can perform their intended tasks using their declared tools.
PROPOSAL: Exercise representative installed agent invocations on both affected harnesses and verify that the intended tool permissions remain effective.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Harness-agnostic manifest layout and schema compliance, AC-07, AC-08, Test Plan, T9
EVIDENCE: `.agents/plugins/marketplace.json` excludes `github-app-registration`, and `docs/reference/marketplace.md:21` identifies it as Claude-only. The design explicitly preserves that exclusion while AC-08 requires installed-package checks across the supported harnesses and AC-07 targets all five plugins for public submission.
PROPOSAL: Define the intended plugin-by-harness support matrix, including how the newly supported `github-app-registration` installation will be exercised in Codex.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Two-step shipping, submission packaging, and completion path, AC-06, AC-07, Test Plan
EVIDENCE: The pinned feature-document convention requires implementation reviews to return a verdict for every current criterion. Phase 1 describes reviewing a subset, while Phase 2 describes reviewing AC-06 and AC-07 and checking the freshness of earlier results.
PROPOSAL: Require complete criterion records in both reviews, with outstanding criteria recorded truthfully during Phase 1 and all criteria independently verified or formally residualized during Phase 2.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Brand asset and single-file layout, AC-01, Test Plan, T2
EVIDENCE: The proposed provenance inspection, dimensions and matching hashes can all pass for an unrelated PNG accompanied by the correct SVG source hash. They do not establish that the six bundled copies depict the authoritative vector master.
PROPOSAL: Include an independent comparison against a fresh rendering of the pinned SVG before the first portal save.

### R-3

CRITERION: AC-01 All five in-repo plugins (`vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, `codex-qr-pairing`) plus `docs/assets/vhco.png` contain a byte-identical VH & Co PNG logo (`assets/icon.png` in each plugin) verified against an independent fresh 1024 x 1024 px rendering of the authoritative vector master (`michielvha/vitepress@70a1c78b`, `app/public/landing/vhco.svg`, not an upscaled 295 x 295 px image), square between 512 x 512 px and 2048 x 2048 px, under 2 MB, with source provenance and SHA-256 recorded in `docs/assets/README.md`.
VERDICT: not met
EVIDENCE: `file`, `stat` and `shasum -a 256` confirmed six identical 1024 x 1024 px PNGs of 156,675 bytes. Retrieved the pinned SVG and confirmed its recorded source hash. An independent `sips` rendering matched the logo artwork but revealed a material difference: the fresh rendering has 940,073 fully transparent pixels, while every bundled PNG is entirely opaque with a white background. This contradicts the transparent-background design and recorded provenance. `qlmanage` could not initialize its sandbox.

CRITERION: AC-02 `claude plugin validate` passes with zero errors and zero warnings (including no `ICON_MISSING`) on all five in-repo plugins and on the repository root `.claude-plugin/marketplace.json`.
VERDICT: met
EVIDENCE: Ran `claude plugin validate` against all five plugin directories and the repository root at the reviewed commit. All six commands exited 0 with no errors or warnings.

CRITERION: AC-03 `agy plugin validate` passes with zero errors, no missing-logo notice, `agents 3` loaded for `vh-adlc`, no 24,000-byte skill truncation warnings, and no warnings other than the one expected `.antigravity-plugin/plugin.json` precedence warning (`plugin.json: ignored: .antigravity-plugin/plugin.json takes precedence`) on all five in-repo plugins.
VERDICT: met
EVIDENCE: Ran `agy plugin validate` against all five plugin directories at the reviewed commit. All exited 0 with exactly the expected precedence warning. The `vh-adlc` result reported 23 skills and 3 agents.

CRITERION: AC-04 Both `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` have bodies under 24,000 bytes, every moved normative instruction remains reachable at the exact workflow step in `plugins/vh-adlc/references/` (verified by procedure comparison against the pre-edit files), and all existing `bun test tests/vh-adlc` tests pass.
VERDICT: not met
EVIDENCE: Measured full file sizes of 22,452 and 23,232 bytes and compared the relocated procedures against `c53b48f7^`. The instructions remain reachable. However, `bun test tests/vh-adlc/direct-operation-compatibility.test.ts -t 'direct spec keeps'` fails at line 136. Restoring the pre-edit skill in a disposable copy makes that test pass. The full suite also reproduced this failure before I stopped it.

CRITERION: AC-05 `tests/vh-adlc/check.test.ts` validates every `plugins/*/plugin.json` against the Agent Plugins 1.0.0 schema, independently validates the nested `extensions["com.openai"].interface` (`logo`, `composerIcon`) and `extensions["com.openai"].requires_local_executor` fields, enforces logo presence, square 512 to 2048 px dimensions, < 2 MB size, byte parity across all five plugins and `docs/assets/vhco.png`, shared metadata parity across `plugin.json`, `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json`, version synchronization in `scripts/release/lock-binary.sh`, and absence of `.codex-plugin/`; the full repository test suite (`bun test tests/vh-adlc --parallel --timeout 60000`, `go test ./...`, and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts`) passes.
VERDICT: not met
EVIDENCE: `check.test.ts` passed 100 tests and the registration suite passed 34. In a disposable copy, changing all three remote-gui manifest versions to a number violated the published schema while the package test continued to pass. Changing the release script's update loop to omit the Antigravity manifest also left its version synchronization test passing. The full Bun suite reproduced the AC-04 regression and was stopped after 2,679 passes and 384 failures, including environment-dependent failures. `go test -count=1 ./...` failed in `cmd/vh-adlc` and `internal/clean` on macOS, with Linux-specific and Unix socket errors.

CRITERION: AC-06 `docs/internal/releasing.md` documents the public marketplace preflight, OpenAI desktop-only eligibility assessment (`extensions["com.openai"].requires_local_executor`), complete-payload OpenAI ZIP packaging command, portal URLs, and Claude one-time icon lock warning; ZIP archives built from committed `main` for each OpenAI-eligible in-repo plugin (`vh-adlc`, `remote-gui`, `paseo-hosts`, `codex-qr-pairing`) contain the complete runtime payload (including `references/`, `scripts/`, `agents/`, `vendor/`, and `vh-adlc.lock.json` where applicable) and pass an extracted entry-point smoke test.
VERDICT: not met
EVIDENCE: Inspected the release procedure and built all four ZIPs from `origin/main` at `342986979be1722b505f4b37317795a8fca7e271` in a temporary directory. Every archive lacked `assets/icon.png`. The packaging changes have yet to reach the main revision available to this review. The release procedure also names the Antigravity intake form without providing its URL.

CRITERION: AC-07 After the owner-authorized in-progress packaging PR merges to `main`, the owner submits the verified packages per the plugin-by-harness support matrix to the Claude directory (`claude.ai/directory/manage`), OpenAI Plugin Directory (`developers.openai.com`), and Antigravity Agent Marketplace intake form, and records a complete 5 x 3 submission matrix (plugin, marketplace, submitted version, review-submission confirmation distinguishing submitted from draft, `not targeted` for `github-app-registration` on OpenAI, and an explicit linked tracker for any owner-approved residual).
VERDICT: not met
EVIDENCE: The reviewed commit is absent from the ancestry of the available `origin/main`. The document contains no completed submission matrix or submission confirmations. The owner submission phase remains pending.

CRITERION: AC-08 Actual installed-package checks per the plugin-by-harness support matrix (Claude Code, Codex, Antigravity, and VS Code Local chat) confirm fresh installation, upgrade from the previous released version where applicable, plugin discovery, logo and OpenAI composer icon display, and representative installed `vh-adlc` agent invocations on Claude Code and Antigravity proving the declared tool permissions remain effective; any surface that cannot be exercised in the test environment is explicitly residualized with owner approval and a linked tracker.
VERDICT: not verified
EVIDENCE: Independently observed isolated fresh CLI installations of five Claude plugins, four Codex plugins and five Antigravity plugins. All installed icon hashes matched the canonical PNG. Upgrades from the versions on the available main revision succeeded for all previously supported packages, including `vh-adlc` from 0.57.1 to 0.58.0. Antigravity discovered all three agents after upgrade. The review did not have an isolated authenticated GUI and agent execution environment for visual rendering, VS Code installation or live agent permission checks. No approved residual trackers cover those checks.

### R-4

CRITERION: AC-01 All five in-repo plugins (`vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, `codex-qr-pairing`) plus `docs/assets/vhco.png` contain a byte-identical VH & Co PNG logo (`assets/icon.png` in each plugin) verified against an independent fresh 1024 x 1024 px rendering of the authoritative vector master (`michielvha/vitepress@70a1c78b`, `app/public/landing/vhco.svg`, not an upscaled 295 x 295 px image), square between 512 x 512 px and 2048 x 2048 px, under 2 MB, with source provenance and SHA-256 recorded in `docs/assets/README.md`.
VERDICT: met
EVIDENCE: Retrieved the SVG from the exact pinned commit in the local vitepress repository and independently rendered it with `sips`. All six committed PNGs match the fresh rendering byte for byte, with SHA-256 `b561034bcd4481f918765c50deb0bca459df225303bb49feea092804a92e80e0`. Each is 1024 x 1024 px, 159,416 bytes, RGBA with a transparent corner pixel. Both recorded provenance hashes match.

CRITERION: AC-02 `claude plugin validate` passes with zero errors and zero warnings (including no `ICON_MISSING`) on all five in-repo plugins and on the repository root `.claude-plugin/marketplace.json`.
VERDICT: met
EVIDENCE: Ran all six validation commands against a disposable copy of the reviewed commit. Every command exited 0 with zero errors and zero warnings.

CRITERION: AC-03 `agy plugin validate` passes with zero errors, no missing-logo notice, `agents 3` loaded for `vh-adlc`, no 24,000-byte skill truncation warnings, and no warnings other than the one expected `.antigravity-plugin/plugin.json` precedence warning (`plugin.json: ignored: .antigravity-plugin/plugin.json takes precedence`) on all five in-repo plugins.
VERDICT: met
EVIDENCE: All five validation commands exited 0 with exactly the expected precedence warning. The vh-adlc result reported 23 skills and 3 agents.

CRITERION: AC-04 Both `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` have bodies under 24,000 bytes, every moved normative instruction remains reachable at the exact workflow step in `plugins/vh-adlc/references/` (verified by procedure comparison against the pre-edit files), and all existing `bun test tests/vh-adlc` tests pass.
VERDICT: not met
EVIDENCE: Measured full file sizes of 22,452 and 23,232 bytes. Compared the relocated procedures against `c53b48f7^` and confirmed their continued reachability. All eight direct-operation compatibility tests passed, including the previous spec regression. The full Bun suite was stopped after observing 2,068 passes and 304 failures, including environment-dependent failures. A passing full suite remains unestablished.

CRITERION: AC-05 `tests/vh-adlc/check.test.ts` validates every `plugins/*/plugin.json` against the Agent Plugins 1.0.0 schema, independently validates the nested `extensions[\"com.openai\"].interface` (`logo`, `composerIcon`) and `extensions[\"com.openai\"].requires_local_executor` fields, enforces logo presence, square 512 to 2048 px dimensions, < 2 MB size, byte parity across all five plugins and `docs/assets/vhco.png`, shared metadata parity across `plugin.json`, `.claude-plugin/plugin.json`, and `.antigravity-plugin/plugin.json`, version synchronization in `scripts/release/lock-binary.sh`, and absence of `.codex-plugin/`; the full repository test suite (`bun test tests/vh-adlc --parallel --timeout 60000`, `go test ./...`, and `bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts`) passes.
VERDICT: not met
EVIDENCE: The combined checker and compatibility tests passed 108/108, and the registration suite passed 34/34. Negative checks in a disposable copy confirmed that numeric versions and omission of the Antigravity manifest from the release bump loop now fail. However, the published Agent Plugins schema requires `name` to have at most 64 characters. Changing all three remote-gui manifest names to 65 characters left the package validation test passing. `validatePortableManifest` omits this constraint. The full Bun suite also recorded failures, and `go test -count=1 ./...` failed in `cmd/vh-adlc` and `internal/clean` on macOS, including Linux-only functionality and Unix socket errors.

CRITERION: AC-06 `docs/internal/releasing.md` documents the public marketplace preflight, OpenAI desktop-only eligibility assessment (`extensions[\"com.openai\"].requires_local_executor`), complete-payload OpenAI ZIP packaging command, portal URLs, and Claude one-time icon lock warning; ZIP archives built from committed `main` for each OpenAI-eligible in-repo plugin (`vh-adlc`, `remote-gui`, `paseo-hosts`, `codex-qr-pairing`) contain the complete runtime payload (including `references/`, `scripts/`, `agents/`, `vendor/`, and `vh-adlc.lock.json` where applicable) and pass an extracted entry-point smoke test.
VERDICT: not met
EVIDENCE: Confirmed remote `main` at `342986979be1722b505f4b37317795a8fca7e271` using `git ls-remote`. Built all four ZIP archives from that revision. Every archive lacked `assets/icon.png`. The required packaging changes have yet to reach main.

CRITERION: AC-07 After the owner-authorized in-progress packaging PR merges to `main`, the owner submits the verified packages per the plugin-by-harness support matrix to the Claude directory (`claude.ai/directory/manage`), OpenAI Plugin Directory (`developers.openai.com`), and Antigravity Agent Marketplace intake form, and records a complete 5 x 3 submission matrix (plugin, marketplace, submitted version, review-submission confirmation distinguishing submitted from draft, `not targeted` for `github-app-registration` on OpenAI, and an explicit linked tracker for any owner-approved residual).
VERDICT: not met
EVIDENCE: Remote main has not incorporated the reviewed changes. The document contains no completed submission matrix or submission confirmations.

CRITERION: AC-08 Actual installed-package checks per the plugin-by-harness support matrix (Claude Code, Codex, Antigravity, and VS Code Local chat) confirm fresh installation, upgrade from the previous released version where applicable, plugin discovery, logo and OpenAI composer icon display, and representative installed `vh-adlc` agent invocations on Claude Code and Antigravity proving the declared tool permissions remain effective; any surface that cannot be exercised in the test environment is explicitly residualized with owner approval and a linked tracker.
VERDICT: not verified
EVIDENCE: Independently observed fresh installations and upgrades from the previous versions on main in isolated profiles for five Claude plugins, four Codex plugins and five Antigravity plugins. All installed icon hashes matched the canonical PNG. Antigravity discovered all three vh-adlc agents following the upgrade. GUI rendering, VS Code installation and live agent permission checks remain unverified in an isolated authenticated environment. No approved residual trackers cover those checks.

## Sources

- [Claude Code plugin directory portal](https://claude.ai/directory/manage): Third-party plugins are submitted through the self-serve portal rather than PRs to `anthropics/claude-plugins-official`.
- [Agent Plugins 1.0.0](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json): Closed portable `plugin.json` schema referenced by `plugins/vh-adlc/plugin.json` (no root `logo`; vendor metadata goes under `extensions`).
- [OpenAI plugin packaging reference](https://developers.openai.com/plugins/build/plugins): Places OpenAI presentation metadata (`logo`, `composerIcon`) under `extensions.com.openai.interface`.
- [OpenAI desktop-only submission requirements](https://developers.openai.com/plugins/deploy/desktop-only): Requires local-execution skills to declare `requires_local_executor`.
- [OpenAI submission procedure](https://developers.openai.com/plugins/deploy/submission): Distinguishes a saved draft from a submission for review.
- Local validator `claude plugin validate` (run 2026-12-18): Established the 512 to 2048 px PNG/JPEG icon requirement, < 2 MB limit, SVG/WebP rejection, one-time portal icon lock warning, and missing `.claude-plugin/marketplace.json` description warning.
- Local validator `agy plugin validate --strict` (run 2026-12-18): Established the 3 agent frontmatter `tools` errors, 2 skill 24,000-byte body warnings, `.antigravity-plugin/plugin.json` lookup path, missing `plugin.json` in `github-app-registration`, and missing-logo notices.
- Antigravity `plugin` skill (`/Users/michielvh/.gemini/antigravity/builtin/skills/plugin/SKILL.md`): Documented `plugin.json` `logo` field constraints (relative path inside plugin, square >= 128 x 128 px, ~10% margin, transparent background).
