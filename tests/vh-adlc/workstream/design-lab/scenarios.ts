// Scenario data for the design lab. Every snapshot goes through the shipped
// ledger code (initializeLedger, publishLedger, readSnapshotIfPresent), so the
// variants render exactly what the real reader would hand the browser.
import { demoLedger } from "../../../../plugins/vh-adlc/scripts/workstream/demo";
import { initializeLedger, publishLedger, readSnapshotIfPresent } from "../../../../plugins/vh-adlc/scripts/workstream/ledger";
import type { DashboardView } from "../../../../plugins/vh-adlc/scripts/workstream/reader";

const fixtures = new URL("../../../../docs/internal/prototypes/workstream-page/fixtures/", import.meta.url);

export const scenarios = {
  busy: "Busy: 16 sessions, 3 questions, dependency chains",
  demo: "Demo: the shipped sample (demo.ts)",
  "rehearsal-1": "Rehearsal revision 1 (fixtures)",
  "rehearsal-2": "Rehearsal revision 2 (fixtures)",
  quiet: "Quiet: nothing needs the owner",
  empty: "Empty: a snapshot with no sessions",
  legacy: "Empty: no published snapshot yet",
  loading: "Loading: the first read takes six seconds",
  stale: "Stale: the last read failed, data retained",
  error: "Error: unavailable, nothing retained",
} as const;
export type Scenario = keyof typeof scenarios;

function busyLedger(now: number) {
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();
  const session = (id: number, name: string, state: string, activity: string, next: string, extra: Record<string, unknown> = {}) => ({
    id: String(id), name, state, activity, next, owner: "Nothing needed.", blockers: [], host: "fedora-43", harness: "Claude Code",
    checkedAt: at(4), reference: { kind: "issue", number: id, state: state === "done" ? "closed" : "open" }, ...extra,
  });
  return initializeLedger("", {
    schemaVersion: 1,
    revision: 1,
    publishedAt: at(3),
    workstream: { id: "lab-busy", title: "Platform release 0.9", description: "Release candidate, signing and upgrade documentation" },
    progress: "The release candidate waits on the release notes and the config reload fix. Two decisions and one confirmation are open, and the ARM upload test failed a third time.",
    sessions: [
      session(412, "Rotate the signing key before release", "attention", "Paused until you choose when the key rotates.",
        "Rotate on the chosen date and re-sign the candidate.", { owner: "Choose the rotation date." }),
      session(431, "Trim the upgrade guide", "blocked", "Draft is ready except for the list of supported upgrade paths.",
        "Finish the guide once the scope is chosen.", { owner: "Choose which upgrade paths to cover.",
          blockers: [{ id: "guide-scope", label: "Guide scope decision" }], host: "Mac", harness: "Codex" }),
      session(455, "Move the nightly job to the new runner", "active", "Rehearsing the cutover on a copy of the schedule.",
        "Switch the schedule after the rehearsal passes.", { owner: "Confirm the one-night pause.", checkedAt: at(9) }),
      session(420, "Publish the 0.9 release notes", "blocked", "Notes are drafted. They cite the upgrade guide and the new signing key.",
        "Publish with the release candidate.", { blockers: [{ id: "431", label: "Upgrade guide" }, { id: "412", label: "Signing key" }] }),
      session(438, "Cut the release candidate", "blocked", "Branch is prepared and the build is green.",
        "Tag the candidate when both dependencies land.", { blockers: [{ id: "420", label: "Release notes" }, { id: "444", label: "Config reload fix" }],
          reference: { kind: "pull-request", number: 438, state: "draft" } }),
      session(447, "Mirror images to the second registry", "blocked", "Mirror script works against the test registry.",
        "Run the full mirror when the quota is raised.", { blockers: [{ id: "vendor-quota", label: "Registry quota from the vendor" }], host: "Mac", harness: "Codex" }),
      session(449, "Fix the flaky upload test on the ARM runner", "failed", "The third rerun failed with the same timeout.",
        "Capture a network trace on the ARM runner.", { checkedAt: at(26) }),
      session(452, "Benchmark the cold start", "unknown", "No report since the host restarted.", "Check that the session is still alive.", { checkedAt: null }),
      session(444, "Fix the config reload race", "active", "Second review round: one finding left on the lock ordering.",
        "Address the finding and request the re-check.", { reference: { kind: "pull-request", number: 444, state: "open" } }),
      session(458, "Document the backup restore drill", "active", "Writing the restore steps from last week's drill.", "Ask for a docs review.", { host: "Mac", harness: "Codex" }),
      session(461, "Audit third-party licences", "active",
        "Comparing the dependency tree of every shipped image with the approved licence list, including transitive modules pulled in by the build tooling.",
        "Report anything outside the approved list.", { checkedAt: at(47) }),
      session(463, "Speed up the integration suite", "active", "Splitting the slowest package into parallel groups.", "Measure the suite on a quiet host."),
      session(401, "Pin the base images", "done", "All images build from pinned digests.", "Nothing further.", { reference: { kind: "pull-request", number: 401, state: "merged" } }),
      session(405, "Add the health endpoint", "done", "Endpoint is merged and documented.", "Nothing further.", { reference: { kind: "pull-request", number: 405, state: "merged" } }),
      session(409, "Remove the legacy scheduler flag", "done", "Flag and its documentation are gone.", "Nothing further.", { reference: { kind: "pull-request", number: 409, state: "merged" } }),
      session(415, "Refresh the contributor guide", "done", "Guide matches the current setup steps.", "Nothing further.", { archived: true }),
    ],
    asks: [
      { id: "key-rotation", sessionId: "412", title: "When should the signing key rotate?",
        reason: "The current key expires eleven days after the planned release date. Rotating first means one re-sign now and none later.",
        target: "Release 0.9 signing key", channel: "Workstream chat", recommendation: "Rotate before the release.",
        options: [
          { label: "Before the release", detail: "Re-sign the candidate once. Delays the tag by about a day.", reply: "412 rotate-first", recommended: true },
          { label: "After the release", detail: "Ship on time, then publish a second signature within eleven days.", reply: "412 rotate-after" },
          { label: "Skip this cycle", detail: "Extend the current key by ninety days.", reply: "412 extend" },
        ] },
      { id: "guide-scope", sessionId: "431", title: "Which upgrade paths should the guide cover?",
        reason: "Covering every 0.x release doubles the guide and its test matrix.",
        target: "Upgrade guide for 0.9", channel: "Workstream chat",
        options: [
          { label: "From 0.8 only", detail: "One tested path. Older installs upgrade to 0.8 first.", reply: "431 from-0.8", recommended: true },
          { label: "From 0.6 and newer", detail: "Three tested paths and a longer guide.", reply: "431 from-0.6" },
        ] },
      { id: "nightly-pause", sessionId: "455", title: "May the nightly job pause for one night?",
        reason: "The cutover needs the old runner drained, so one nightly run is skipped.",
        target: "Nightly job cutover", channel: "Workstream chat",
        options: [
          { label: "Yes, pause tonight", detail: "Cut over tonight and resume tomorrow.", reply: "455 pause-ok" },
          { label: "No, wait for the weekend", detail: "Keep the nightly run and cut over on Saturday.", reply: "455 weekend" },
        ] },
      { id: "base-image-policy", sessionId: "401", title: "Pin base images by digest or by tag?",
        reason: "Digests are reproducible but need a bot to move them.", target: "Base image policy", channel: "Workstream chat",
        revision: 1, status: "answered", delivery: "pending",
        options: [{ label: "By digest", detail: "Renovate moves the digests.", reply: "401 digest" }] },
    ],
    outcomes: [
      { id: "health-merged", kind: "built", title: "Health endpoint merged", detail: "The API answers on the new path and the chart probes it.", recordedAt: at(55) },
      { id: "reload-round-2", kind: "decision", sessionId: "444", title: "Review the reload fix a second time", detail: "The first fix changed the lock order, so the reviewer re-checks the whole path.", recordedAt: at(140) },
      { id: "flag-removed", kind: "built", title: "Legacy scheduler flag removed", detail: "The flag, its code path and its documentation are gone.", recordedAt: at(330) },
      { id: "digest-policy", kind: "decision", sessionId: "401", title: "Pin base images by digest", detail: "A bot moves the digests. Tags stay in the documentation only.", recordedAt: at(420) },
      { id: "images-pinned", kind: "built", title: "Base images pinned", detail: "Every image builds from a pinned digest.", recordedAt: at(400) },
      { id: "notes-cite-guide", kind: "decision", sessionId: "420", title: "Release notes link the upgrade guide", detail: "The notes carry no upgrade steps of their own.", recordedAt: at(1500) },
      { id: "mirror-second", kind: "decision", sessionId: "447", title: "Mirror to a second registry before release", detail: "A registry outage must not block installs.", recordedAt: at(1620) },
      { id: "guide-refreshed", kind: "built", title: "Contributor guide refreshed", detail: "Setup steps match the current tooling.", recordedAt: at(1700) },
      { id: "suite-budget", kind: "decision", sessionId: "463", title: "Integration suite budget is ten minutes", detail: "Anything slower is split or moved to the weekly run.", recordedAt: at(2900) },
      { id: "rc-gate", kind: "decision", title: "The candidate needs notes and the reload fix", detail: "Nothing else gates the tag.", recordedAt: at(3000) },
      { id: "licence-list", kind: "decision", sessionId: "461", title: "Use the approved licence list as is", detail: "New licences need an owner decision.", recordedAt: at(3100) },
      { id: "drill-done", kind: "built", title: "Backup restore drill completed", detail: "Restore took eighteen minutes on the test cluster.", recordedAt: at(4400) },
    ],
  });
}

function quietLedger(now: number) {
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();
  const base = { owner: "Nothing needed.", blockers: [], host: "fedora-43", harness: "Claude Code", checkedAt: at(2) };
  return initializeLedger("", {
    schemaVersion: 1, revision: 1, publishedAt: at(2),
    workstream: { id: "lab-quiet", title: "Docs refresh", description: "Guides and reference pages" },
    progress: "Three sessions are writing. Nothing is blocked and nothing needs you.",
    sessions: [
      { ...base, id: "guides", name: "Rewrite the install guides", state: "active", activity: "Checking each command on a clean machine.", next: "Open the pull request." },
      { ...base, id: "reference", name: "Regenerate the API reference", state: "active", activity: "Fixing two schema descriptions.", next: "Regenerate and compare." },
      { ...base, id: "screens", name: "Retake the screenshots", state: "active", activity: "Capturing the settings pages.", next: "Replace the old images." },
      { ...base, id: "links", name: "Fix broken links", state: "done", activity: "All links resolve.", next: "Nothing further." },
    ],
    asks: [],
    outcomes: [{ id: "links-fixed", kind: "built", title: "Broken links fixed", detail: "Forty-one links updated.", recordedAt: at(90) }],
  });
}

async function rehearsal(revision: 1 | 2) {
  const legacy = await Bun.file(new URL("ledger.md", fixtures)).text();
  const first = initializeLedger(legacy, await Bun.file(new URL("initial.json", fixtures)).json());
  return revision === 1 ? first : publishLedger(first, await Bun.file(new URL("clear-startup-probe.json", fixtures)).json()).body;
}

function current(body: string, demo = false): DashboardView {
  const snapshot = readSnapshotIfPresent(body);
  if (!snapshot) throw new Error("Scenario has no snapshot");
  return { state: "current", snapshot, lastReadAt: new Date().toISOString(), ...(demo ? { demo: true } : {}) };
}

/** Builds the view the reader's /api/snapshot would return for a scenario. `null` means the read fails. */
export async function scenarioView(name: Scenario, now = Date.now()): Promise<DashboardView | null> {
  switch (name) {
    case "demo": return current(demoLedger(), true);
    case "rehearsal-1": return current(await rehearsal(1));
    case "rehearsal-2": return current(await rehearsal(2));
    case "busy": case "loading": return current(busyLedger(now));
    case "quiet": return current(quietLedger(now));
    case "empty": return current(initializeLedger("", {
      schemaVersion: 1, revision: 1, publishedAt: new Date(now).toISOString(),
      workstream: { id: "lab-empty", title: "New workstream", description: "Nothing has been reported yet" },
      sessions: [], asks: [], outcomes: [],
    }));
    case "legacy": return { state: "legacy", snapshot: null, lastReadAt: new Date(now).toISOString() };
    case "stale": return { ...current(busyLedger(now - 50 * 60_000)), state: "stale", lastReadAt: new Date(now - 42 * 60_000).toISOString() };
    case "error": return null;
  }
}
