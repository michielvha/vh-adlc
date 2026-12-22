import { settingsYAML } from "../settings-yaml";
import { afterEach, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createLedgerCandidate, validateLedgerCandidate, applyLedgerCandidate, cleanupOwnedLedger, appendFindings, validateHistoricalCandidate, validateFrozenFixCandidate, type Candidate } from "../../../plugins/vh-adlc/scripts/audit/ledger";
import { captureSnapshot, hash, digest } from "../../../plugins/vh-adlc/scripts/audit/snapshot";
import { inventory, markdownSections, visibleLines } from "../../../plugins/vh-adlc/scripts/audit/inventory";
import { loadSettings } from "../../../plugins/vh-adlc/scripts/audit/settings";
import { fixture, git, ledger, baseSettings } from "./fixtures";
import { terminal } from "./evidence";
const projects: ReturnType<typeof fixture>[] = [];
function context(mode: "reverify" | "full" = "reverify") {
  const f = fixture(); projects.push(f); const config = loadSettings(f.root), base = git(f.root, "rev-parse", "HEAD");
  git(f.root, "update-ref", "refs/remotes/origin/main", base);
  const snap = captureSnapshot(config, { mode, ids: ["AUD-001"], baseline: base, artifact_root: f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(f, snap)] };
  const candidate = () => createLedgerCandidate(config, snap, { document, at: "2026-11-02", run_id: "test-ledger" });
  const refresh = () => ({ default_branch: "main", default_commit: git(f.root, "rev-parse", "refs/remotes/origin/main") });
  const request = { authorized: true, mode, ids: ["AUD-001"], effects: ["ledger-update", "ledger-commit"] as const };
  const options = { path: join(f.outer, "ledger-worktree"), commit: true, request, refresh };
  return { f, config, snap, document, candidate, options, base };
}
afterEach(() => { for (const f of projects.splice(0)) f.dispose(); });
/** The `locked` line `git worktree list --porcelain` prints for `path`, or "" when it is not locked. */
const lockOf = (root: string, path: string) => git(root, "worktree", "list", "--porcelain").split("\n\n").find(block => block.startsWith(`worktree ${path}\n`))?.split("\n").find(line => line.startsWith("locked")) ?? "";

test("a deterministic candidate changes only selected status plus dated evidence and preserves existing findings/history", () => {
  const c = context(), before = git(c.f.root, "status", "--porcelain"), candidate = c.candidate();
  expect(candidate.bytes).toContain("Historical observation"); expect(candidate.bytes).toContain("Recorded FIXED on an older commit.");
  expect(candidate.bytes).toContain("Scope baseline: " + c.base); expect(candidate.bytes).toContain("Verified source: " + c.base);
  expect(candidate.bytes).toContain("| AUD-001 | High | Incorrect result | FIXED |");
  expect(validateLedgerCandidate(c.config, c.snap, candidate, c.document).valid).toBe(true);
  expect(readFileSync(join(c.f.root, "docs/audit.md"), "utf8")).toBe(ledger); expect(git(c.f.root, "status", "--porcelain")).toBe(before);
});
test.each(["delete", "renumber", "unrelated", "false-fixed", "stale", "conflicting-id"])("a %s candidate cannot be applied", kind => {
  const c = context(), candidate = c.candidate();
  if (kind === "delete") candidate.bytes = candidate.bytes.replace("### AUD-002", "### Removed");
  if (kind === "renumber") candidate.bytes = candidate.bytes.replaceAll("AUD-001", "AUD-099");
  if (kind === "unrelated") candidate.bytes = candidate.bytes.replace("Historical observation", "Rewritten prose");
  if (kind === "false-fixed") c.document.assessments[0].challenge = null;
  if (kind === "stale") c.f.write("src/app.ts", "export const answer = 43;\n");
  if (kind === "conflicting-id") c.f.write("docs/audit.md", ledger + "\n### AUD-003 - Concurrent finding\n");
  expect(validateLedgerCandidate(c.config, c.snap, candidate, c.document).valid).toBe(false);
});
test("application and commit use only an owned branch at assessed default base and resume never duplicates the commit", () => {
  const c = context(), candidate = c.candidate(), refs = git(c.f.root, "rev-parse", "main");
  const applied = applyLedgerCandidate(c.config, c.snap, candidate, c.document, c.options);
  expect(applied.branch).toBe("chore/audit-ledger-test-ledger"); expect(applied.base).toBe(c.base);
  expect(git(applied.path, "diff-tree", "--no-commit-id", "--name-only", "-r", applied.commit!)).toBe("docs/audit.md");
  expect(git(c.f.root, "rev-parse", "main")).toBe(refs); expect(readFileSync(join(c.f.root, "docs/audit.md"), "utf8")).toBe(ledger);
  expect(applyLedgerCandidate(c.config, c.snap, candidate, c.document, c.options).commit).toBe(applied.commit);
  expect(() => cleanupOwnedLedger(c.config, applied, { retained: false })).toThrow();
  // This local report commit is unpublished; cleanup must retain it even when the worktree is clean.
  expect(cleanupOwnedLedger(c.config, applied, { retained: true }).removed).toBe(false);
});
test("ledger-update without ledger-commit leaves only the owned candidate uncommitted", () => {
  const c = context(), candidate = c.candidate();
  const applied = applyLedgerCandidate(c.config, c.snap, candidate, c.document, { ...c.options, commit: false, request: { ...c.options.request, effects: ["ledger-update"] } });
  expect(applied.commit).toBe(null); expect(git(applied.path, "status", "--porcelain")).toContain("docs/audit.md");
  expect(git(c.f.root, "status", "--porcelain")).toBe("");
});
test("ordinary cleanup removes a clean owned worktree only after its commit and evidence are retained in default history", () => {
  const c = context(), applied = applyLedgerCandidate(c.config, c.snap, c.candidate(), c.document, c.options);
  git(c.f.root, "merge", "--ff-only", applied.commit!); git(c.f.root, "update-ref", "refs/remotes/origin/main", applied.commit!);
  expect(lockOf(c.f.root, applied.path)).toBe("locked vh-adlc test-ledger");
  expect(cleanupOwnedLedger(c.config, applied, { retained: true }).removed).toBe(true);
  expect(git(c.f.root, "worktree", "list", "--porcelain")).not.toContain(applied.path);
});
test("the owned ledger worktree is locked with its run's reason, fresh and when a resumed one is not locked yet", () => {
  const c = context(), candidate = c.candidate(), applied = applyLedgerCandidate(c.config, c.snap, candidate, c.document, c.options);
  expect(lockOf(c.f.root, applied.path)).toBe("locked vh-adlc test-ledger");
  expect(applyLedgerCandidate(c.config, c.snap, candidate, c.document, c.options).commit).toBe(applied.commit);
  expect(lockOf(c.f.root, applied.path)).toBe("locked vh-adlc test-ledger");
  git(c.f.root, "worktree", "unlock", applied.path);
  expect(applyLedgerCandidate(c.config, c.snap, candidate, c.document, c.options).commit).toBe(applied.commit);
  expect(lockOf(c.f.root, applied.path)).toBe("locked vh-adlc test-ledger");
});
test.each(["feature", "dirty", "advanced", "no-permission", "no-commit"])("%s cannot bypass the assessed default source or permission boundary", kind => {
  const c = context();
  if (kind === "feature") { git(c.f.root, "switch", "-qc", "feat/unrelated"); c.snap.source.branch = "feat/unrelated"; }
  if (kind === "dirty") c.f.write("unrelated.ts", "keep this work\n");
  if (kind === "advanced") { c.f.write("new.ts", "new default source\n"); git(c.f.root, "update-ref", "refs/remotes/origin/main", c.f.commit()); }
  const before = git(c.f.root, "status", "--porcelain"), options = { ...c.options };
  if (kind === "no-permission") options.request = { ...options.request, effects: [] };
  if (kind === "no-commit") options.request = { ...options.request, effects: ["ledger-update"] };
  expect(() => applyLedgerCandidate(c.config, c.snap, c.candidate(), c.document, options)).toThrow();
  expect(git(c.f.root, "status", "--porcelain")).toBe(before);
});

test("explicit full mode allocates after all reserved references and preserves the original ledger", () => {
  const c = context("full"); c.f.write("docs/audit.md", ledger + "\nHistorical reference AUD-019.\n"); c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "full", artifact_root: c.f.artifacts });
  const result = appendFindings(c.config, snap, [{ id: "AUD-020", severity: "High", title: "New root cause", body: "Observed original scenario and source evidence." }]);
  expect(result.bytes).toContain("### AUD-020 - New root cause"); expect(result.bytes).toContain("Historical reference AUD-019.");
  expect(() => appendFindings(c.config, snap, [{ id: "AUD-019", severity: "High", title: "Reused", body: "No." }])).toThrow();
  const reverify = captureSnapshot(c.config, { mode: "reverify", artifact_root: c.f.artifacts });
  expect(() => appendFindings(c.config, reverify, [{ id: "AUD-020", severity: "High", title: "Unexpected full", body: "No." }])).toThrow();
});

test("an honest UNKNOWN assessment can propose a partial update without inventing terminal evidence", () => {
  const c = context(); c.document.assessments[0].verdict = "UNKNOWN"; c.document.assessments[0].challenge = null;
  c.document.assessments[0].checks = []; c.document.assessments[0].residuals = ["Required live access unavailable."];
  expect(c.candidate().bytes).toContain("| AUD-001 | High | Incorrect result | UNKNOWN |");
});

test("a fix candidate can be explicitly provisional while missing independent final review, and cannot use the reverify application route", () => {
  const c = context(); git(c.f.root, "switch", "-qc", "fix/selected");
  c.f.write("src/app.ts", "export const answer = 43;\n"); c.f.commit("test: selected repair");
  const snap = captureSnapshot(c.config, { mode: "fix", ids: ["AUD-001"], baseline: c.base, scope_baseline: c.base, artifact_root: c.f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const row = terminal(c.f, snap); row.disposition = "authored-repair"; row.challenge = null;
  row.red = { ...row.checks[0], commit: c.base, exit_code: 1, artifact: c.f.artifact("selected-red.txt") };
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [row] };
  const candidate = createLedgerCandidate(c.config, snap, { document, at: "2026-11-02", run_id: "selected-fix", provisional: true });
  expect(candidate.verdict_eligibility).toBe("provisional"); expect(candidate.bytes).toContain("Verified source: " + snap.source.commit);
  expect(() => applyLedgerCandidate(c.config, snap, candidate, document, c.options)).toThrow();
});
test("legacy range gaps can be recorded honestly without changing a shared historical range to a terminal member verdict", () => {
  const c = context(), original = ledger.replace("| AUD-002 | Low | Historical observation | FIXED |", "| AUD-002..AUD-003 | Low | Historical group | FIXED |");
  c.f.write("docs/audit.md", original); const base = c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "reverify", ids: ["AUD-003"], baseline: base, artifact_root: c.f.artifacts });
  const row = terminal(c.f, snap, "AUD-003"); row.verdict = "UNKNOWN"; row.reason = "The range has no individual historical scenario.";
  row.residuals = ["Individual identity and evidence unavailable."]; row.checks = []; row.challenge = null;
  const candidate = createLedgerCandidate(c.config, snap, { document: { schema_version: 1, snapshot_digest: snap.digest, assessments: [row] }, at: "2026-11-02", run_id: "range-gap" });
  expect(candidate.bytes).toContain("| AUD-002..AUD-003 | Low | Historical group | FIXED |");
  expect(candidate.bytes).toContain("The range has no individual historical scenario."); expect(candidate.bytes).not.toContain("### AUD-003");
});
test("a lightweight reverify delta can propose a genuinely new related finding without triggering full mode", () => {
  const c = context(); c.f.write("src/app.ts", "export const answer = 43; // related class instance\n"); c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "reverify", ids: ["AUD-001"], baseline: c.base, artifact_root: c.f.artifacts });
  const findings = [{ id: "AUD-003", severity: "High", title: "Related new root cause", body: "Observed in the changed source.", delta_paths: ["src/app.ts"] }];
  expect(appendFindings(c.config, snap, findings).bytes).toContain("### AUD-003");
  expect(() => appendFindings(c.config, snap, [{ ...findings[0], delta_paths: ["docs/audit.md"] }])).toThrow();
  expect(snap.mode).toBe("reverify");
});
test("legacy title annotations and inline reverify markers preserve the original finding heading and anchor", () => {
  const c = context(), original = ledger.replace("| ID | Sev | Finding | Status |", "| ID | Sev | Area | Title |")
    .replace("| AUD-001 | High | Incorrect result | OPEN |", "| AUD-001 | High | Example | Incorrect result |")
    .replace("| AUD-002 | Low | Historical observation | FIXED |", "| AUD-002 | Low | Example | Historical observation - **FIXED** |");
  c.f.write("docs/audit.md", original); const base = c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "reverify", ids: ["AUD-001"], baseline: base, artifact_root: c.f.artifacts });
  const candidate = createLedgerCandidate(c.config, snap, { document: { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(c.f, snap)] }, at: "2026-11-02", run_id: "legacy-format" });
  expect(candidate.bytes).toContain("**Re-verify (2026-11-02):**"); expect(candidate.bytes).toContain("✅ **FIXED");
  expect(candidate.bytes).toContain("### AUD-001 - Incorrect result\n\n✅ **FIXED (2026-11-02)** <!-- audit-status:legacy-format:AUD-001 --> Current status; supersedes any historical heading annotation.\n\nThe return value needs a current check.");
});

test.each([
  ["ATX", "reverify"], ["ATX with thematic break", "reverify"], ["Setext", "reverify"], ["ATX", "full"], ["ATX", "fix"],
] as const)("changed status in a minimal %s ledger gets a current marker below the full heading in %s mode", (format, mode) => {
  const f = fixture(); projects.push(f);
  const oldHistory = (format === "ATX with thematic break" ? "---\n\n" : "") + "**Prior re-verification (2026-07-01):** PARTIAL; earlier history.";
  let original = ledger.replace("Incorrect result | OPEN |", "Incorrect result | PARTIAL |")
    .replace("The return value needs a current check.", oldHistory);
  let heading = "### AUD-001 - Incorrect result";
  if (format === "Setext") {
    original = original.replace("## Findings", "# Findings").replace(/^### (AUD-.*)$/gm, "$1\n---");
    heading = "AUD-001 - Incorrect result\n---";
    f.settings(baseSettings({ profile: { ...baseSettings().profile, finding_level: 2 } }));
  }
  f.write("docs/audit.md", original);
  const base = f.commit(), config = loadSettings(f.root);
  const snap = captureSnapshot(config, { mode, ids: ["AUD-001", "AUD-002"], baseline: base, scope_baseline: base,
    artifact_root: f.artifacts, required_checks: { "AUD-001": ["unit"], "AUD-002": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(f, snap), terminal(f, snap, "AUD-002")] };
  const candidate = createLedgerCandidate(config, snap, { document, at: "2026-11-02", run_id: "minimal-marker", provisional: mode === "fix" });

  expect(candidate.bytes).toContain(heading + "\n\n✅ **FIXED (2026-11-02)** <!-- audit-status:minimal-marker:AUD-001 --> Current status; supersedes any historical heading annotation.\n\n" + oldHistory);
  expect(candidate.bytes).toContain("| AUD-001 | High | Incorrect result | FIXED |");
  expect(candidate.bytes).toContain("**Re-verify (2026-11-02):** ✅ **FIXED** (previous recorded state: PARTIAL).");
  expect(candidate.bytes).toContain("<!-- audit-run:minimal-marker:AUD-002 -->");
  expect(candidate.bytes).not.toContain("<!-- audit-status:minimal-marker:AUD-002 -->");
  expect(candidate.bytes).not.toContain("## Re-verification summary (2026-11-02)");
  expect(validateLedgerCandidate(config, snap, candidate, document).valid).toBe(true);
  expect(readFileSync(join(f.root, "docs/audit.md"), "utf8")).toBe(original);
});

test("a checked section update on a finding keeps the current status marker immediately below its heading", () => {
  const f = fixture(); projects.push(f);
  const heading = "AUD-001 - Incorrect result";
  f.settings(baseSettings({ profile: { ...baseSettings().profile, section_note_headings: [heading] } }));
  const base = f.commit(), config = loadSettings(f.root);
  const snap = captureSnapshot(config, { mode: "reverify", ids: ["AUD-001"], baseline: base,
    artifact_root: f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(f, snap)] };
  const section_notes = [{ heading, ids: ["AUD-001"], text: "Checked finding section note.", evidence: [f.artifact("section-proof.txt")] }];
  const candidate = createLedgerCandidate(config, snap, { document, at: "2026-11-02", run_id: "finding-section-note", section_notes });

  const marker = "✅ **FIXED (2026-11-02)** <!-- audit-status:finding-section-note:AUD-001 --> Current status; supersedes any historical heading annotation.";
  expect(candidate.bytes).toContain("### " + heading + "\n\n" + marker);
  expect(candidate.bytes.indexOf("**Audit update (2026-11-02):**")).toBeGreaterThan(candidate.bytes.indexOf(marker));
  expect(candidate.bytes).toContain(section_notes[0].text);
  expect(candidate.bytes).toContain("The return value needs a current check.");
  expect(candidate.bytes).toContain("<!-- audit-run:finding-section-note:AUD-001 -->");
  expect(validateLedgerCandidate(config, snap, candidate, document).valid).toBe(true);
});

test.each([
  ["CRLF Setext section", "Positive", "\r\n---", "\r\n"], ["LF Setext section", "Positive", "\n---", "\n"],
  ["CRLF Setext finding", "AUD-001 - Incorrect result", "\r\n---", "\r\n"], ["ATX section above a thematic break", "Coverage", "", "\n"],
] as const)("a section update goes below the whole heading and keeps it: %s", (_, heading, underline, newline) => {
  const f = fixture(); projects.push(f);
  f.settings(baseSettings({ profile: { ...baseSettings().profile, finding_level: 2, section_note_headings: [heading] } }));
  f.write("docs/audit.md", (ledger.replace("## Findings", "# Findings").replace(/^### (AUD-.*)$/gm, "$1\n---") + "\nPositive\n---\n\nEarlier observation.\n\n## Coverage\n---\n\nEarlier coverage.\n").replaceAll("\n", newline));
  const base = f.commit(), config = loadSettings(f.root);
  const snap = captureSnapshot(config, { mode: "reverify", ids: ["AUD-001"], baseline: base, artifact_root: f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(f, snap)] };
  const candidate = createLedgerCandidate(config, snap, { document, at: "2026-11-02", run_id: "whole-heading", section_notes: [{ heading, ids: ["AUD-001"], text: "Checked observation.", evidence: [f.artifact("section.txt")] }] });

  const [, below] = candidate.bytes.split(heading + underline + (newline === "\r\n" ? "\r\n" : "\n"));
  const marker = heading.startsWith("AUD-") ? "\n✅ **FIXED (2026-11-02)** <!-- audit-status:whole-heading:AUD-001 --> Current status; supersedes any historical heading annotation.\n\n" : "";
  expect(below.startsWith(marker + "\n**Audit update (2026-11-02):**\n\nChecked observation.\n")).toBe(true);
  const titles = (text: string) => [...markdownSections(text).headings.values()].map(section => section.title);
  expect(titles(candidate.bytes)).toEqual(titles(readFileSync(join(f.root, "docs/audit.md"), "utf8")));
  expect(validateLedgerCandidate(config, snap, candidate, document).valid).toBe(true);
});

test.each([
  ["missing", "", 'missing declared Markdown heading "Fully fixed"'],
  ["single", "\n## Fully fixed\n\nEarlier observation.\n", null],
  ["duplicate", "\n## Fully fixed\n\nEarlier observation.\n\n## Fully fixed\n\nAnother one.\n", 'duplicate declared Markdown heading "Fully fixed"'],
] as const)("a section update is matched against the ledger's own headings, not the generated text: %s", (_, sections, refusal) => {
  const f = fixture(); projects.push(f); const heading = "Fully fixed";
  f.settings(baseSettings({ profile: { ...baseSettings().profile, section_note_headings: [heading] } }));
  f.write("docs/audit.md", ledger.replace("## Severity index", "## How this audit was performed\n\nEarlier pass.\n\n## Severity index") + sections);
  f.commit();
  const config = loadSettings(f.root), snap = captureSnapshot(config, { mode: "full", ids: ["AUD-001"], artifact_root: f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(f, snap)] };
  // The new finding goes before the ledger's own section and the pass summary after it; both repeat its title.
  const candidate = () => createLedgerCandidate(config, snap, { document, at: "2026-11-02", run_id: "own-heading",
    new_findings: [{ id: "AUD-003", severity: "High", title: "New cause", body: "Observed scenario.\n\n#### Fully fixed\n\nNothing yet." }],
    section_notes: [{ heading, ids: ["AUD-001"], text: "Checked observation.", evidence: [f.artifact("section.txt")] }] });

  if (refusal) { expect(candidate).toThrow(refusal); return; }
  const { bytes } = candidate();
  expect(bytes).toContain("\n## Fully fixed\n\n**Audit update (2026-11-02):**\n\nChecked observation.\n");
  expect(bytes.match(/\*\*Audit update/g)).toHaveLength(1);
  expect(bytes).toContain("#### Fully fixed\n\nNothing yet."); expect(bytes).toContain("### Fully fixed\n\n| ID |");
});

test.each(["missing", "older"])("a %s comparison remains honest while the next scope baseline permits isolated default application", kind => {
  const c = context(), comparison = kind === "missing" ? "0".repeat(40) : c.base;
  c.f.write("src/app.ts", "export const answer = 43; // current default delta\n"); const head = c.f.commit(); git(c.f.root, "update-ref", "refs/remotes/origin/main", head);
  const snap = captureSnapshot(c.config, { mode: "reverify", ids: ["AUD-001"], baseline: comparison, artifact_root: c.f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(c.f, snap)] };
  const candidate = createLedgerCandidate(c.config, snap, { document, at: "2026-11-02", run_id: "comparison-scope",
    ...(kind === "older" ? { new_findings: [{ id: "AUD-003", severity: "High", title: "New related cause", body: "Observed in current related source delta.", delta_paths: ["src/app.ts"] }] } : {}) });
  expect(candidate.scope_baseline).toBe(head); expect(candidate.bytes).toContain("Scope baseline: " + head);
  if (kind === "missing") { expect(snap.history.status).toBe("unscoped"); expect(candidate.bytes).toContain("Comparison: unscoped"); }
  else { expect(snap.history.baseline).toBe(c.base); expect(candidate.bytes).toContain("### AUD-003"); }
  const result = applyLedgerCandidate(c.config, snap, candidate, document, { ...c.options, path: join(c.f.outer, "comparison-worktree") });
  expect(result.base).toBe(head); expect(readFileSync(join(result.path, "docs/audit.md"), "utf8")).toBe(candidate.bytes);
});

test.each([false, true])("CI suppression is only included with the explicit current request flag %s", skip_ci => {
  const c = context(), applied = applyLedgerCandidate(c.config, c.snap, c.candidate(), c.document, { ...c.options, request: { ...c.options.request, skip_ci } });
  expect(git(applied.path, "log", "-1", "--format=%s").includes("[skip ci]")).toBe(skip_ci);
});
test("fresh finding allocation preserves the widest observed ID spelling", () => {
  const c = context("full"); c.f.write(c.config.ledger_path, ledger.replaceAll("AUD-001", "AUD-0001").replaceAll("AUD-002", "AUD-0002") + "\nReference-only AUD-0159.\n"); c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "full", artifact_root: c.f.artifacts }); expect(snap.inventory.next_id).toBe("AUD-0160");
  expect(appendFindings(c.config, snap, [{ id: "AUD-0160", severity: "High", title: "Distinct cause", body: "Observed fixture scenario." }]).bytes).toContain("### AUD-0160");
});

test("dated notes stay outside fenced/commented headings and before an indented next finding", () => {
  const c = context(), sample = "```sh\n# reproduce as attacker\n## output\nprintf 'example'\n```\n<!--\n## Hidden example\n-->\nOriginal scenario detail.\n";
  c.f.write(c.config.ledger_path, ledger.replace("The return value needs a current check.\n", sample).replace("### AUD-002", "  ### AUD-002")); const base = c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "reverify", ids: ["AUD-001"], baseline: base, artifact_root: c.f.artifacts });
  const candidate = createLedgerCandidate(c.config, snap, { document: { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(c.f, snap)] }, at: "2026-11-02", run_id: "body-boundaries" });
  expect(candidate.bytes).toContain(sample);
  const note = candidate.bytes.indexOf("<!-- audit-run:body-boundaries:AUD-001 -->");
  expect(note).toBeGreaterThan(candidate.bytes.indexOf("Original scenario detail.")); expect(note).toBeLessThan(candidate.bytes.indexOf("  ### AUD-002"));
});
test("title status annotations preserve non-pipe Markdown escapes byte for byte", () => {
  const c = context(), title = String.raw`Escaped \*literal\* \_name\_ \<tag\> and \\slash`;
  const original = ledger.replace("| ID | Sev | Finding | Status |", "| ID | Sev | Area | Title |")
    .replace("| AUD-001 | High | Incorrect result | OPEN |", `| AUD-001 | High | Example | ${title} |`)
    .replace("| AUD-002 | Low | Historical observation | FIXED |", "| AUD-002 | Low | Example | Historical observation |" );
  c.f.write(c.config.ledger_path, original); const base = c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "reverify", ids: ["AUD-001"], baseline: base, artifact_root: c.f.artifacts });
  const candidate = createLedgerCandidate(c.config, snap, { document: { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(c.f, snap)] }, at: "2026-11-02", run_id: "raw-title" });
  expect(candidate.bytes).toContain(title + " - ✅ **FIXED");
});

test.each(["detached", "owned-branch"])("a clean %s assessment of exact default can apply while shared main stays dirty and staged", mode => {
  const c = context(), assessment = join(c.f.outer, "assessment");
  c.f.write("OWNER-STAGED.txt", "Preserve staged owner bytes.\n"); git(c.f.root, "add", "OWNER-STAGED.txt"); c.f.write("OWNER-UNTRACKED.txt", "Preserve working owner bytes.\n");
  const before = git(c.f.root, "status", "--porcelain"), index = hash(readFileSync(join(c.f.root, ".git/index")));
  if (mode === "detached") git(c.f.root, "worktree", "add", "--detach", assessment, c.base);
  else git(c.f.root, "worktree", "add", "-b", "chore/audit-ledger-assessment", assessment, c.base);
  const config = loadSettings(assessment), snap = captureSnapshot(config, { mode: "reverify", ids: ["AUD-001"], artifact_root: c.f.artifacts, baseline: c.base, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(c.f, snap)] }, candidate = createLedgerCandidate(config, snap, { document, at: "2026-11-02", run_id: "isolated-default" });
  const result = applyLedgerCandidate(config, snap, candidate, document, { ...c.options, path: join(c.f.outer, "applied-default") });
  expect(result.base).toBe(c.base); expect(git(c.f.root, "rev-parse", "main")).toBe(c.base);
  expect(git(c.f.root, "status", "--porcelain")).toBe(before); expect(hash(readFileSync(join(c.f.root, ".git/index")))).toBe(index);
});

test("an established dated-ledger layout keeps banners, summary tables, visible status markers and unchanged heading anchors", () => {
  const c = context(), original = ledger.replace("## Severity index", "## How this audit was performed\n\n> Historical pass (2026-10-01): prior evidence only.\n\n## Severity index") + "\n## Re-verification summary (2026-10-01)\nOlder summary stays intact.\n";
  c.f.write(c.config.ledger_path, original); const base = c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "reverify", ids: ["AUD-001"], baseline: base, artifact_root: c.f.artifacts });
  const candidate = createLedgerCandidate(c.config, snap, { document: { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(c.f, snap)] }, at: "2026-11-02", run_id: "dated-layout" });
  expect(candidate.bytes).toContain("> Audit pass (2026-11-02)");
  expect(candidate.bytes.indexOf("> Audit pass (2026-11-02)")).toBeLessThan(candidate.bytes.indexOf("> Historical pass"));
  expect(candidate.bytes).toContain("## Re-verification summary (2026-11-02)");
  expect(candidate.bytes).not.toContain("still require current ledger/delivery authority");
  for (const category of ["Fully fixed", "Partially fixed", "Regressed", "Moot", "Unknown"]) expect(candidate.bytes).toContain("### " + category);
  expect(candidate.bytes).toContain("### AUD-001 - Incorrect result\n\n✅ **FIXED (2026-11-02)**");
  expect(candidate.bytes).toContain("Older summary stays intact."); expect(candidate.bytes).toContain("Historical pass (2026-10-01): prior evidence only.");
  expect(candidate.bytes).toContain("Unselected findings retain their recorded history");
});

test("new full-audit entries stay with findings before existing summaries instead of becoming summary children", () => {
  const c = context("full"); c.f.write(c.config.ledger_path, ledger + "\n## Re-verification summary (2026-10-01)\nHistorical summary remains.\n"); c.f.commit();
  const snap = captureSnapshot(c.config, { mode: "full", artifact_root: c.f.artifacts }), result = appendFindings(c.config, snap, [{ id: "AUD-003", severity: "High", title: "New cause", body: "Original new scenario." }]);
  expect(result.bytes.indexOf("### AUD-003")).toBeLessThan(result.bytes.indexOf("## Re-verification summary")); expect(result.bytes).toContain("Historical summary remains.");
});
test("a new finding body cannot introduce a sibling/parent heading, while fenced reproduction headings remain content", () => {
  const c = context("full"), snap = captureSnapshot(c.config, { mode: "full", artifact_root: c.f.artifacts });
  const finding = { id: "AUD-003", severity: "High", title: "New cause", body: "## Escapes finding scope\nUnexpected document structure." };
  expect(() => appendFindings(c.config, snap, [finding])).toThrow();
  expect(appendFindings(c.config, snap, [{ ...finding, body: "```sh\n# Reproduction comment\n```\n#### Evidence\nObserved scenario." }]).bytes).toContain("# Reproduction comment");
});

test.each(["no-commit", "read-only", "option-no-write", "prohibited-update", "unknown-request-field"])("apply honors %s before any refresh, worktree, commit or ref change", kind => {
  const c = context();
  c.f.write("AGENTS.md", "Audit: [settings](.vh-adlc/audit.yaml).\n");
  const fields = { repository: "example/project", hostname: "github.com", default_branch: "main", ledger_path: "docs/audit.md", status_effects: "none", reverify_effects: "ledger-update,ledger-commit", full_effects: "none", fix_effects: "none", selection_policy: "#selection", verification_policy: "#verification", merge_policy: "#merge" };
  c.f.write("audit-project.md", ["# Policy", "", "## Standing audit workflow authorization", "", "| Field | Value |", "| --- | --- |", ...Object.entries(fields).map(([key,value]) => `| ${key} | ${value} |`), "", "## Selection", "Selected IDs only.", "## Verification", "Required checks.", "## Merge", "No merge grant.", ""].join("\n"));
  const base = c.f.commit(); git(c.f.root, "update-ref", "refs/remotes/origin/main", base);
  const config = loadSettings(c.f.root), snap = captureSnapshot(config, { mode: "reverify", ids: ["AUD-001"], baseline: base, artifact_root: c.f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(c.f,snap)] }, candidate = createLedgerCandidate(config,snap,{document,at:"2026-11-02",run_id:"restricted-write"});
  const request: any = { authorized: true, mode: "reverify", ids: ["AUD-001"], effects: [] };
  if (["no-commit","read-only"].includes(kind)) request.restrictions = [kind];
  if (kind === "prohibited-update") request.prohibited_effects = ["ledger-update"];
  if (kind === "unknown-request-field") request.assumed_permission = true;
  let refreshes=0; const before = git(c.f.root,"show-ref"), index=hash(readFileSync(join(c.f.root,".git/index")));
  expect(() => applyLedgerCandidate(config,snap,candidate,document,{...c.options,request, ...(kind === "option-no-write" ? { restrictions: ["no-write"] } : {}), refresh:()=>{refreshes++;return {default_branch:"main",default_commit:base};}})).toThrow();
  expect(refreshes).toBe(0); expect(git(c.f.root,"show-ref")).toBe(before); expect(hash(readFileSync(join(c.f.root,".git/index")))).toBe(index); expect(git(c.f.root,"status","--porcelain")).toBe("");
});

test("new title/comment text cannot hide original or newly declared ledger identities", () => {
  const c = context("full"), candidate = createLedgerCandidate(c.config,c.snap,{ document:c.document,at:"2026-11-02",run_id:"literal-title",new_findings:[{id:"AUD-003",severity:"High",title:"Stored XSS via <!-- injection",body:"Observed new scenario."}] });
  c.f.write(c.config.ledger_path,candidate.bytes);
  const observed = inventory(c.config);
  expect(observed.complete).toBe(true); expect(observed.findings.map((row:any)=>row.id).sort()).toEqual(["AUD-001","AUD-002","AUD-003"]);
});
test.each(["<!-- unclosed comment", "```sh\n# unclosed code", "~~~\nUnclosed alternative fence"])("unbalanced new body cannot swallow following ledger content: %s", body => {
  const c=context("full"); expect(()=>appendFindings(c.config,c.snap,[{id:"AUD-003",severity:"High",title:"New cause",body}])).toThrow();
});
test.each(["## Severity index ##", " ## Severity index"])("the supported visible index heading %s can receive a new finding", heading => {
  const c=context("full"); c.f.write(c.config.ledger_path,ledger.replace("## Severity index",heading)); c.f.commit();
  const snap=captureSnapshot(c.config,{mode:"full",artifact_root:c.f.artifacts}),result=appendFindings(c.config,snap,[{id:"AUD-003",severity:"High",title:"New cause",body:"Observed scenario."}]);
  c.f.write(c.config.ledger_path,result.bytes); const observed=inventory(c.config); expect(observed.complete).toBe(true);
});
test("a fenced example index before the real table cannot capture new index rows",()=>{
  const c=context("full"),example="```md\n## Severity index\n| ID | Sev | Finding | Status |\n| --- | --- | --- | --- |\n```\n";
  c.f.write(c.config.ledger_path,"# Layout example\n\n"+example+"\n"+ledger);c.f.commit(); const snap=captureSnapshot(c.config,{mode:"full",artifact_root:c.f.artifacts});
  const result=appendFindings(c.config,snap,[{id:"AUD-003",severity:"High",title:"New cause",body:"Observed scenario."}]); expect(result.bytes).toContain(example);
  c.f.write(c.config.ledger_path,result.bytes);const observed=inventory(c.config);expect(observed.complete).toBe(true);
});
test("gap prose cannot comment out the new dated overview",()=>{
  const c=context("full"),original=ledger.replace("## Severity index","## How this audit was performed\n\nPrior pass.\n\n## Severity index").replace("| AUD-002 | Low | Historical observation | FIXED |","| AUD-002..AUD-003 | Low | Historical group | FIXED |");
  c.f.write(c.config.ledger_path,original);const base=c.f.commit(),snap=captureSnapshot(c.config,{mode:"full",ids:["AUD-003"],baseline:base,artifact_root:c.f.artifacts});
  const row=terminal(c.f,snap,"AUD-003");row.verdict="UNKNOWN";row.reason="Missing identity <!-- sample";row.residuals=["Missing scenario <!-- another sample"];row.checks=[];row.challenge=null;
  const candidate=createLedgerCandidate(c.config,snap,{document:{schema_version:1,snapshot_digest:snap.digest,assessments:[row]},at:"2026-11-02",run_id:"literal-gap"});
  const visible=visibleLines(candidate.bytes);expect(visible).toContain("## Re-verification summary (2026-11-02)");
});
test("inline-code HTML examples remain literal and do not hide a later new finding",()=>{
  const c=context("full"),result=appendFindings(c.config,c.snap,[{id:"AUD-003",severity:"High",title:"First cause",body:"The literal `<!--` opener and `<script>` are code examples."},{id:"AUD-004",severity:"Low",title:"Second cause",body:"Another scenario."}]);
  c.f.write(c.config.ledger_path,result.bytes);const observed=inventory(c.config);expect(observed.complete).toBe(true);expect(observed.findings).toHaveLength(4);
});

test("rendered inventory refuses an unchecked terminal annotation smuggled through a new legacy title",()=>{
  const c=context("full"), original=ledger.replace("| ID | Sev | Finding | Status |","| ID | Sev | Area | Title |").replace("| AUD-001 | High | Incorrect result | OPEN |","| AUD-001 | High | Example | Incorrect result |").replace("| AUD-002 | Low | Historical observation | FIXED |","| AUD-002 | Low | Example | Historical observation |");
  c.f.write(c.config.ledger_path,original);c.f.commit(); const snap=captureSnapshot(c.config,{mode:"full",artifact_root:c.f.artifacts});
  expect(()=>appendFindings(c.config,snap,[{id:"AUD-003",severity:"High",title:"New cause - **FIXED**",body:"No terminal evidence was collected."}])).toThrow();
});


test.each(["## Severity index\n| ID | Status |\n| --- | --- |\n| AUD-001 | FIXED |", "## Escaped finding section"])("inline comments cannot conceal rendered section escape: %s", hidden => {
  const c=context("full"), body="Context <!-- note\n"+hidden+"\n-->";
  expect(Bun.markdown.html(body)).toContain("<h2>");
  expect(()=>appendFindings(c.config,c.snap,[{id:"AUD-003",severity:"High",title:"Observed cause",body}])).toThrow();
});
test("an inline comment before another finding cannot move the earlier finding's note under it", () => {
  const c=context(),text=ledger.replace("### AUD-002","Context <!-- note\n### AUD-002")+"\n-->\n";
  c.f.write(c.config.ledger_path,text);c.f.commit();
  const snap=captureSnapshot(c.config,{mode:"reverify",ids:["AUD-001"],artifact_root:c.f.artifacts});
  const candidate=createLedgerCandidate(c.config,snap,{document:{schema_version:1,snapshot_digest:snap.digest,assessments:[terminal(c.f,snap)]},at:"2026-11-02",run_id:"inline-boundary"});
  expect(candidate.bytes.indexOf("<!-- audit-run:inline-boundary:AUD-001 -->")).toBeLessThan(candidate.bytes.indexOf("### AUD-002"));
});


test("an invalid backtick fence info string cannot hide a rendered section escape", () => {
  const c=context("full"),body="```example`invalid\n## Escaped section\n```";
  expect(Bun.markdown.html(body)).toContain("<h2>Escaped section</h2>");
  expect(()=>appendFindings(c.config,c.snap,[{id:"AUD-003",severity:"High",title:"Observed cause",body}])).toThrow();
});


test.each(["Impact\n===", "Details\n---"])("setext body heading cannot escape its finding section: %s", body => {
  const c=context("full");expect(Bun.markdown.html(body)).toMatch(/<h[12]>/);
  expect(()=>appendFindings(c.config,c.snap,[{id:"AUD-003",severity:"High",title:"New cause",body}])).toThrow();
});
test("notes and new findings stop before an existing setext section", () => {
  const c=context("full"),tail="Later summary\n-------------\nKeep unrelated summary.\n";
  c.f.write(c.config.ledger_path,ledger+"\n"+tail);c.f.commit();
  const snap=captureSnapshot(c.config,{mode:"full",ids:["AUD-002"],artifact_root:c.f.artifacts});
  const candidate=createLedgerCandidate(c.config,snap,{document:{schema_version:1,snapshot_digest:snap.digest,assessments:[terminal(c.f,snap,"AUD-002")]},at:"2026-11-02",run_id:"setext-boundary"});
  expect(candidate.bytes.indexOf("<!-- audit-run:setext-boundary:AUD-002 -->")).toBeLessThan(candidate.bytes.indexOf(tail));
  const added=appendFindings(c.config,snap,[{id:"AUD-003",severity:"High",title:"New cause",body:"Current original scenario."}]);
  expect(added.bytes.indexOf("### AUD-003")).toBeLessThan(added.bytes.indexOf(tail));
});


test.each(["historical", "provisional"])("%s reconstruction re-derives history and scope rather than trusting a rehashed snapshot", kind => {
  const c=context(),snap=kind==="historical"?c.snap:captureSnapshot(c.config,{mode:"fix",ids:["AUD-001"],baseline:c.base,scope_baseline:c.base,artifact_root:c.f.artifacts,required_checks:{"AUD-001":["unit"]}});
  const document={schema_version:1,snapshot_digest:snap.digest,assessments:[terminal(c.f,snap)]};
  const candidate=createLedgerCandidate(c.config,snap,{document,at:"2026-11-02",run_id:"forged-history",provisional:kind==="provisional"});
  const check=kind==="historical"?validateHistoricalCandidate:validateFrozenFixCandidate;
  expect(check(c.config,snap,candidate,document)).toBe(true);
  for(const change of ["malformed-comparison","missing-ancestor","injected-reason","invalid-scope"]){
    const {digest:_,...body}=structuredClone(snap);
    if(change==="malformed-comparison")body.history.baseline="bad <details>";
    if(change==="missing-ancestor")body.history.baseline="e".repeat(40);
    if(change==="injected-reason")body.history.reason="Unchecked <details> reason";
    if(change==="invalid-scope")body.scope_baseline="bad-scope";
    const forged={...body,digest:digest(body)},doc={...document,snapshot_digest:forged.digest};
    const comparison=(value:typeof snap)=>`Comparison: ${value.history.status}; baseline: ${value.history.baseline??"unavailable"}. ${value.history.reason}`;
    const bytes=candidate.bytes.replaceAll(snap.digest,forged.digest).replaceAll(comparison(snap),comparison(forged)).replaceAll("Scope baseline: "+snap.scope_baseline,"Scope baseline: "+forged.scope_baseline);
    const {digest:__,...candidateBody}=candidate;
    const altered={...candidateBody,snapshot_digest:forged.digest,assessments_digest:digest(doc),scope_baseline:forged.scope_baseline!,bytes};
    expect(check(c.config,forged,{...altered,digest:digest(altered)},doc)).toBe(false);
  }
});


type ReleasedReport = { original: string; note?: string; mode?: "full"; profile?: Record<string, unknown>; new_findings?: Candidate["new_findings"]; report: string };
const releasedReports: Record<string, Record<string, ReleasedReport>> = JSON.parse(readFileSync(join(import.meta.dir, "fixtures/released-reports.json"), "utf8")).reports;
/** A fixture project whose candidate holds a report exactly as an earlier plugin version wrote it. */
function releasedReport(version: string, name: string, adapt = (text: string) => text) {
  const f = fixture(); projects.push(f);
  const { original, note, mode = "reverify", profile, new_findings = [], report } = releasedReports[version][name];
  if (note || profile) f.settings(baseSettings({ profile: { ...baseSettings().profile, ...profile, ...(note ? { section_note_headings: [note] } : {}) } }));
  f.write("docs/audit.md", adapt(original)); f.write("seed.txt", "seed\n");
  const base = f.commit(), config = loadSettings(f.root);
  const snap = captureSnapshot(config, { mode, ids: ["AUD-001"], baseline: base, artifact_root: f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const document = { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(f, snap)] };
  const candidate = (edit = (bytes: string) => bytes): Candidate => {
    const body = { schema_version: 1 as const, run_id: "committed-report", at: "2026-11-02", snapshot_digest: snap.digest, assessments_digest: digest(document),
      source_target: base, scope_baseline: base, ids: ["AUD-001", ...new_findings.map(finding => finding.id)], new_findings,
      ...(note ? { section_notes: [{ heading: note, ids: ["AUD-001"], text: "Checked observation.", evidence: [f.artifact("section.txt")] }] } : {}),
      verdict_eligibility: "checked-proposal" as const, bytes: edit(adapt(report).replaceAll("{{commit}}", base).replaceAll("{{snapshot}}", snap.digest)) };
    return { ...body, digest: digest(body) };
  };
  const commit = (candidate: Candidate) => { f.write("docs/audit.md", candidate.bytes); return f.commit("docs(audit): committed report"); };
  return { f, config, snap, document, candidate, commit };
}
const releasedCases = Object.entries(releasedReports).flatMap(([version, reports]) => Object.keys(reports).map(name => [version, name] as const));
test.each(releasedCases)("a report committed with plugin %s stays valid after an upgrade: %s", (version, name) => {
  const c = releasedReport(version, name), candidate = c.candidate(), commit = c.commit(candidate);
  expect(validateHistoricalCandidate(c.config, c.snap, candidate, c.document, commit)).toBe(true);
});
test.each(releasedCases)("an altered plugin %s report is refused even when it is committed: %s", (version, name) => {
  const c = releasedReport(version, name);
  for (const edit of [(bytes: string) => bytes + "\n", (bytes: string) => bytes.replace("Checks: unit exit 0", "Checks: unit exit 1"), (bytes: string) => bytes.replace("Historical observation", "Rewritten observation")]) {
    const altered = c.candidate(edit);
    expect(altered.bytes).not.toBe(c.candidate().bytes);
    expect(validateHistoricalCandidate(c.config, c.snap, altered, c.document, c.commit(altered))).toBe(false);
  }
});
test("an earlier rendering is accepted only for the report the named commit holds, never for a new candidate", () => {
  const c = releasedReport("0.57.2", "changed-status"), candidate = c.candidate(), before = c.snap.source.commit;
  expect(validateLedgerCandidate(c.config, c.snap, candidate, c.document).valid).toBe(false);
  expect(createLedgerCandidate(c.config, c.snap, { document: c.document, at: candidate.at, run_id: candidate.run_id }).bytes).not.toBe(candidate.bytes);
  expect(validateHistoricalCandidate(c.config, c.snap, candidate, c.document)).toBe(false);
  expect(validateHistoricalCandidate(c.config, c.snap, candidate, c.document, before)).toBe(false);
  expect(validateHistoricalCandidate(c.config, c.snap, candidate, c.document, c.commit(candidate))).toBe(true);
});
test("a committed report is compared by its bytes, so an invalid character cannot pass for the one it decodes to", () => {
  const c = releasedReport("0.57.2", "changed-status", text => text.replace("This text is not fresh", "This \uFFFD text is not fresh")), candidate = c.candidate();
  const exact = Buffer.from(candidate.bytes), at = exact.indexOf(Buffer.from("\uFFFD"));
  const altered = Buffer.concat([exact.subarray(0, at), Buffer.from([0xff]), exact.subarray(at + 3)]);
  expect(altered.toString()).toBe(candidate.bytes); expect(altered.equals(exact)).toBe(false);
  writeFileSync(join(c.f.root, "docs/audit.md"), altered);
  expect(validateHistoricalCandidate(c.config, c.snap, candidate, c.document, c.f.commit("docs(audit): altered report"))).toBe(false);
  expect(validateHistoricalCandidate(c.config, c.snap, candidate, c.document, c.commit(candidate))).toBe(true);
});

function structuredLedger() {
  const f=fixture();projects.push(f);
  f.write("docs/audit.md",ledger.replace("| ID | Sev | Finding | Status |","| ID | Sev | Area | Finding | Status |").replace("| --- | --- | --- | --- |","| --- | --- | --- | --- | --- |").replace("| AUD-001 | High |","| AUD-001 | High | runtime |").replace("| AUD-002 | Low |","| AUD-002 | Low | history |").replace("### AUD-001","## High findings\n\n### AUD-001").replace("### AUD-002","## Low findings\n\n### AUD-002")+"\n## Workstreams\n\n**A. Runtime:** AUD-001.\n\n## Positive\n\nEarlier positive claim.\n\n## Coverage\n\nEarlier coverage limitation.\n");
  f.settings(baseSettings({profile:{name:"markdown-audit-v1",index_heading:"Severity index",finding_level:3,severity_sections:{High:"High findings",Low:"Low findings"},required_index_columns:["Area"],workstream_heading:"Workstreams",section_note_headings:["Positive","Coverage"]}}));
  f.commit();const config=loadSettings(f.root),snap=captureSnapshot(config,{mode:"full",ids:["AUD-001"],artifact_root:f.artifacts,required_checks:{"AUD-001":["unit"]}});
  const finding={id:"AUD-003",severity:"High",title:"New current cause",body:"Observed source scenario.",index_cells:{Area:"runtime"},workstream:"A"};
  return {f,config,snap,finding};
}
test("full additions retain adopter index cells, severity placement and workstream membership", () => {
  const c=structuredLedger(),before=readFileSync(join(c.f.root,c.config.ledger_path),"utf8"),result=appendFindings(c.config,c.snap,[c.finding]);
  expect(result.bytes).toContain("| AUD-003 | High | runtime | New current cause | OPEN |");
  expect(result.bytes.indexOf("### AUD-003")).toBeGreaterThan(result.bytes.indexOf("## High findings"));expect(result.bytes.indexOf("### AUD-003")).toBeLessThan(result.bytes.indexOf("## Low findings"));
  const membership=result.bytes.slice(result.bytes.indexOf("## Workstreams"),result.bytes.indexOf("## Positive"));expect(membership).toContain("AUD-003");expect(membership).toContain("A");
  expect(result.bytes).toContain("**A. Runtime:** AUD-001.");expect(readFileSync(join(c.f.root,c.config.ledger_path),"utf8")).toBe(before);
});
test("checked section updates preserve prior positive and coverage history with current bound evidence", () => {
  const c=structuredLedger(),artifact=c.f.artifact("section-observation.txt","Observed current synthetic source and coverage.");
  const document={schema_version:1,snapshot_digest:c.snap.digest,assessments:[terminal(c.f,c.snap)]};
  const section_notes=[{heading:"Positive",ids:["AUD-001"],text:"The earlier positive claim no longer holds for this observed path.",evidence:[artifact]},{heading:"Coverage",ids:[],text:"Current coverage still lacks the external integration path.",evidence:[artifact]}];
  const candidate=createLedgerCandidate(c.config,c.snap,{document,at:"2026-11-02",run_id:"section-update",new_findings:[c.finding],section_notes});
  expect(candidate.bytes).toContain(section_notes[0].text);expect(candidate.bytes).toContain(section_notes[1].text);
  expect(candidate.bytes).toContain("Earlier positive claim.");expect(candidate.bytes).toContain("Earlier coverage limitation.");
  expect(validateLedgerCandidate(c.config,c.snap,candidate,document).valid).toBe(true);
  const tampered=structuredClone(candidate);tampered.bytes=tampered.bytes.replace(section_notes[0].text,"An unsupported changed claim.");expect(validateLedgerCandidate(c.config,c.snap,tampered,document).valid).toBe(false);
});
test.each([
  ["a multi-line finding", "First line.\n\nSecond line.\n\nThird line."],
  ["a finding that repeats the heading", "Observed scenario.\n\n#### Workstreams\n\nAffects one team."],
])("a new finding's workstream entry goes below the ledger's own workstream heading: %s", (_, body) => {
  const c = structuredLedger(), { bytes } = appendFindings(c.config, c.snap, [{ ...c.finding, body }]);
  expect(bytes).toContain("\n## Workstreams\n\n**A (audit additions):** AUD-003 - New current cause.\n\n\n**A. Runtime:** AUD-001.\n");
  expect(bytes).toContain("\n## Positive\n\nEarlier positive claim.\n\n## Coverage\n\nEarlier coverage limitation.\n");
  expect(bytes).toContain(body);
});
test.each([
  ["repeated by the summary, before another section", "Unknown", "##", "\n## Appendix\n\nEarlier text.\n"],
  ["repeated by the summary, last in the ledger", "Unknown", "#", ""],
  ["not repeated, last in the ledger", "Open items", "#", ""],
])("a new finding stays inside the ledger's own severity section: %s", (_, title, level, tail) => {
  const f = fixture(); projects.push(f);
  f.write("docs/audit.md", ledger.replace("## Severity index", "## How this audit was performed\n\nEarlier pass.\n\n## Severity index").replace("### AUD-001", `${level} ${title}\n\n### AUD-001`) + tail);
  f.settings(baseSettings({ profile: { ...baseSettings().profile, severity_sections: { Low: title } } })); f.commit();
  const config = loadSettings(f.root), snap = captureSnapshot(config, { mode: "full", ids: ["AUD-001"], artifact_root: f.artifacts, required_checks: { "AUD-001": ["unit"] } });
  const { bytes } = createLedgerCandidate(config, snap, { document: { schema_version: 1, snapshot_digest: snap.digest, assessments: [terminal(f, snap)] }, at: "2026-11-02", run_id: "severity-heading",
    new_findings: [{ id: "AUD-003", severity: "Low", title: "New cause", body: "Observed scenario." }] });
  const order = ["### AUD-002", "### AUD-003", ...(tail ? ["## Appendix"] : []), "## Re-verification summary (2026-11-02)"].map(heading => bytes.indexOf("\n" + heading));
  expect(order).not.toContain(-1); expect(order).toEqual([...order].sort((a, b) => a - b));
});
test.each(["missing-area","reserved-cell","missing-workstream","wrong-severity"])("new-entry metadata cannot omit or escape declared adopter structure: %s", kind => {
  const c=structuredLedger(),finding:any=structuredClone(c.finding);
  if(kind==="missing-area")delete finding.index_cells;if(kind==="reserved-cell")finding.index_cells.ID="AUD-001";
  if(kind==="missing-workstream")delete finding.workstream;if(kind==="wrong-severity")finding.severity="Unknown class";
  expect(()=>appendFindings(c.config,c.snap,[finding])).toThrow();
});


test("dated evidence publishes only a checked current source line", () => {
  const c=context();(c.document.assessments[0].evidence[0] as any).line=1;
  expect(c.candidate().bytes).toContain("src/app.ts:1#");
  (c.document.assessments[0].evidence[0] as any).line=999;
  expect(()=>c.candidate()).toThrow();
});
test.each(["unconfigured","wrong-id","missing-proof","escaping"])("section notes reject unbound or escaping changes: %s",kind=>{
  const c=structuredLedger(),artifact=c.f.artifact("bound-note.txt"),note:any={heading:"Positive",ids:["AUD-001"],text:"Checked update.",evidence:[artifact]};
  if(kind==="unconfigured")note.heading="Workstreams";if(kind==="wrong-id")note.ids=["AUD-999"];
  if(kind==="missing-proof")note.evidence=[];if(kind==="escaping")note.text="Unrelated root section\n===";
  const document={schema_version:1,snapshot_digest:c.snap.digest,assessments:[terminal(c.f,c.snap)]};
  expect(()=>createLedgerCandidate(c.config,c.snap,{document,at:"2026-11-02",run_id:"bad-section",section_notes:[note]})).toThrow();
});


test("section-note date metadata cannot turn a fenced reproduction into a real section", () => {
  const c=structuredLedger(),proof=c.f.artifact("fenced-note-proof.txt"),document={schema_version:1,snapshot_digest:c.snap.digest,assessments:[terminal(c.f,c.snap)]};
  const candidate=createLedgerCandidate(c.config,c.snap,{document,at:"2026-11-02",run_id:"fenced-note",section_notes:[{heading:"Positive",ids:["AUD-001"],text:"```text\n## Reproduction output\n```",evidence:[proof]}]});
  expect(Bun.markdown.html(candidate.bytes)).not.toContain("<h2>Reproduction output</h2>");expect(candidate.bytes).toContain("Earlier positive claim.");
});


test.each([false,true])("legacy dated history adds inline notes only for changed statuses: changed=%s",changed=>{
  const c=context("full");c.f.write(c.config.ledger_path,ledger.replace("# Example audit","# Example audit\n\n## How this audit was performed\n\nPrior methodology and dated history."));c.f.commit();
  const snap=captureSnapshot(c.config,{mode:"full",ids:["AUD-001","AUD-002"],artifact_root:c.f.artifacts,required_checks:{"AUD-001":["unit"],"AUD-002":["unit"]}}),rows=[terminal(c.f,snap,"AUD-001"),terminal(c.f,snap,"AUD-002")];
  if(!changed){rows[0].verdict="STILL_PRESENT";rows[0].reason="Original scenario still reproduces.";rows[0].checks[0].exit_code=1;}
  const candidate=createLedgerCandidate(c.config,snap,{document:{schema_version:1,snapshot_digest:snap.digest,assessments:rows},at:"2026-11-02",run_id:"changed-only"});
  expect(candidate.bytes).toContain("## Re-verification summary (2026-11-02)");expect(candidate.bytes).toContain("Scope baseline: "+snap.scope_baseline);
  expect(candidate.bytes.includes("<!-- audit-run:changed-only:AUD-001 -->")).toBe(changed);
  expect(candidate.bytes).not.toContain("<!-- audit-run:changed-only:AUD-002 -->");
  if(!changed)expect(candidate.bytes).toContain("| AUD-001 | High | Incorrect result | OPEN |");
  expect(candidate.bytes).toContain("### AUD-002 - Historical observation\nRecorded FIXED on an older commit.");
});


test("unchanged legacy title-column annotations keep their original dates and raw rows", () => {
  const c=context("full"),first="| AUD-001 | High | runtime | Incorrect result - ⚠️ **STILL_PRESENT (2026-07-01)** |",second="| AUD-002 | Low | history | Historical observation - ✅ **FIXED (2026-07-01)** |";
  const original=ledger.replace("# Example audit","# Example audit\n\n## How this audit was performed\n\nOriginal methodology.").replace("| ID | Sev | Finding | Status |","| ID | Sev | Area | Title |").replace("| AUD-001 | High | Incorrect result | OPEN |",first).replace("| AUD-002 | Low | Historical observation | FIXED |",second);
  c.f.write(c.config.ledger_path,original);c.f.commit();const snap=captureSnapshot(c.config,{mode:"full",ids:["AUD-001","AUD-002"],artifact_root:c.f.artifacts,required_checks:{"AUD-001":["unit"],"AUD-002":["unit"]}}),rows=[terminal(c.f,snap,"AUD-001"),terminal(c.f,snap,"AUD-002")];rows[0].verdict="STILL_PRESENT";rows[0].checks[0].exit_code=1;
  const candidate=createLedgerCandidate(c.config,snap,{document:{schema_version:1,snapshot_digest:snap.digest,assessments:rows},at:"2026-11-02",run_id:"unchanged-title"});
  expect(candidate.bytes).toContain(first);expect(candidate.bytes).toContain(second);expect(candidate.bytes).not.toContain("audit-run:unchanged-title:");expect(candidate.bytes).not.toContain("audit-status:unchanged-title:");
});

test("a comment-hidden index row blocks terminal updates and new finding insertion",()=>{
 const f=fixture();projects.push(f);
 f.write("docs/audit.md",ledger.replace("## Findings","Legacy note <!-- archived\n| AUD-099 | High | Hidden | FIXED |\n-->\n\n## Findings"));const base=f.commit();
 const config=loadSettings(f.root),snap=captureSnapshot(config,{mode:"full",ids:["AUD-001"],baseline:base,artifact_root:f.artifacts,required_checks:{"AUD-001":["unit"]}});
 const document={schema_version:1,snapshot_digest:snap.digest,assessments:[terminal(f,snap)]};
 expect(()=>createLedgerCandidate(config,snap,{document,at:"2026-11-03",run_id:"hidden-index"})).toThrow("assessment evidence is incomplete");
 expect(()=>appendFindings(config,snap,[{id:"AUD-100",severity:"High",title:"New root cause",body:"Observed with evidence.",root_cause:"distinct"}])).toThrow("unsupported Markdown");
});


test.each(["<?unclosed","<!LEGACY","<![CDATA[","Note <span title=\""])("new raw HTML body %s cannot conceal following sections",body=>{
 const c=context("full");
 expect(()=>appendFindings(c.config,c.snap,[{id:"AUD-003",severity:"High",title:"New cause",body}])).toThrow();
});

test("a dated current marker explicitly supersedes historical heading annotations without rewriting anchors",()=>{
 const f=fixture();projects.push(f);
 const heading="### AUD-001 - Incorrect result ✅ **FIXED (2025-01-01)**";
 f.write("docs/audit.md","## How this audit was performed\nHistorical pass.\n\n"+ledger.replace("### AUD-001 - Incorrect result",heading));const base=f.commit(),config=loadSettings(f.root);
 const snap=captureSnapshot(config,{mode:"reverify",ids:["AUD-001"],baseline:base,artifact_root:f.artifacts,required_checks:{"AUD-001":["unit"]}}),document={schema_version:1,snapshot_digest:snap.digest,assessments:[terminal(f,snap)]};
 const candidate=createLedgerCandidate(config,snap,{document,at:"2026-11-03",run_id:"historical-heading"});
 expect(candidate.bytes).toContain(heading+"\n");expect(candidate.bytes).toContain("supersedes any historical heading annotation");
});


test("a declared How-this-audit section retains a checked scoped delta summary",()=>{
 const f=fixture();projects.push(f);const settings=baseSettings();settings.profile={...settings.profile,section_note_headings:["How this audit was performed"]} as any;
 f.write(".vh-adlc/audit.yaml",settingsYAML(settings));f.write("docs/audit.md","## How this audit was performed\nHistorical method.\n\n"+ledger);const base=f.commit(),config=loadSettings(f.root);
 const snap=captureSnapshot(config,{mode:"reverify",ids:["AUD-001"],baseline:base,artifact_root:f.artifacts,required_checks:{"AUD-001":["unit"]}}),document={schema_version:1,snapshot_digest:snap.digest,assessments:[terminal(f,snap)]};
 const candidate=createLedgerCandidate(config,snap,{document,at:"2026-11-03",run_id:"delta-summary",section_notes:[{heading:"How this audit was performed",ids:["AUD-001"],text:"Scoped comparison: no new source changes in this fixture.",evidence:[f.artifact("scoped-comparison.txt","Fixture comparison at "+base)]}]});
 expect(candidate.bytes).toContain("Scoped comparison: no new source changes in this fixture.");expect(candidate.bytes).toContain("Historical method.");expect(validateLedgerCandidate(config,snap,candidate,document).valid).toBe(true);
});

test("dated-layout fix proposals retain per-finding history without a permanent pending-review pass summary",()=>{
 const f=fixture();projects.push(f);f.write("docs/audit.md","## How this audit was performed\nHistorical pass.\n\n"+ledger);const base=f.commit(),config=loadSettings(f.root);
 const snap=captureSnapshot(config,{mode:"fix",ids:["AUD-001"],baseline:base,scope_baseline:base,artifact_root:f.artifacts,required_checks:{"AUD-001":["unit"]}}),document={schema_version:1,snapshot_digest:snap.digest,assessments:[terminal(f,snap)]};
 const candidate=createLedgerCandidate(config,snap,{document,at:"2026-11-03",run_id:"fix-dated",provisional:true});
 expect(candidate.bytes).toContain("Re-verify (2026-11-03)");expect(candidate.bytes).not.toContain("Provisional verdicts require");expect(candidate.bytes).not.toContain("Re-verification summary (2026-11-03)");expect(candidate.bytes).not.toContain("Audit pass (2026-11-03)");
});


test("a dated fix that finds an OPEN finding still present keeps its evidence note without a status marker",()=>{
 const f=fixture();projects.push(f);f.write("docs/audit.md","## How this audit was performed\nHistorical pass.\n\n"+ledger);const base=f.commit(),config=loadSettings(f.root);
 const snap=captureSnapshot(config,{mode:"fix",ids:["AUD-001"],baseline:base,scope_baseline:base,artifact_root:f.artifacts,required_checks:{"AUD-001":["unit"]}});
 const row=terminal(f,snap);row.verdict="STILL_PRESENT";row.reason="Original scenario still reproduces.";row.checks[0].exit_code=1;
 const document={schema_version:1,snapshot_digest:snap.digest,assessments:[row]};
 const candidate=createLedgerCandidate(config,snap,{document,at:"2026-11-03",run_id:"still-open",provisional:true});
 expect(candidate.bytes).toContain("| AUD-001 | High | Incorrect result | OPEN |");
 expect(candidate.bytes).toContain("<!-- audit-run:still-open:AUD-001 -->");expect(candidate.bytes).toContain("⚠️ **STILL_PRESENT** (previous recorded state: OPEN).");
 expect(candidate.bytes).not.toContain("audit-status:still-open");
 expect(validateFrozenFixCandidate(config,snap,candidate,document)).toBe(true);
});

test.each(["assessment-only","authored-repair"] as const)("a dated %s fix recorded FIXED retains its new provenance",disposition=>{
 const f=fixture();projects.push(f);
 const original="## How this audit was performed\nHistorical pass.\n\n"+ledger.replace("| Incorrect result | OPEN |","| Incorrect result | FIXED |");
 f.write("docs/audit.md",original);const base=f.commit(),config=loadSettings(f.root);
 if(disposition==="authored-repair"){f.write("src/app.ts","export const answer = 43;\n");f.commit("test: structural repair fixture");}
 const snap=captureSnapshot(config,{mode:"fix",ids:["AUD-001"],baseline:base,scope_baseline:base,artifact_root:f.artifacts,required_checks:{"AUD-001":["unit"]}});
 expect(snap.inventory.findings.find(row=>row.id==="AUD-001")?.recorded_status).toBe("FIXED");
 const row=terminal(f,snap);row.disposition=disposition;
 if(disposition==="authored-repair")row.red={...row.checks[0],commit:base,exit_code:1,artifact:f.artifact("structural-red.txt")};
 const document={schema_version:1,snapshot_digest:snap.digest,assessments:[row]};
 const candidate=createLedgerCandidate(config,snap,{document,at:"2026-11-03",run_id:"fixed-again",provisional:true});
 expect(candidate.bytes).not.toBe(original);
 expect(candidate.bytes).toContain("Run: fixed-again;");expect(candidate.bytes).toContain("Scope baseline: "+base);expect(candidate.bytes).toContain("Verified source: "+snap.source.commit);
 expect(candidate.bytes).toContain("previous recorded state: FIXED");
 expect(candidate.bytes).toContain("| AUD-001 | High | Incorrect result | FIXED |");
 expect(candidate.bytes).not.toContain("audit-status:fixed-again");expect(candidate.bytes).not.toContain("Re-verification summary");
 expect(validateFrozenFixCandidate(config,snap,candidate,document)).toBe(true);
});
