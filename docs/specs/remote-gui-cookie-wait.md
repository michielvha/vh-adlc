---
status: draft
status_description: "Cut to the owner's choice after R-2; a third spec review is next. Two questions for the owner are open."
issue: https://github.com/michielvha/vh-adlc/issues/163
goal: "remote-gui tells people to wait 35 seconds after a persistent sign-in before stopping a reusable profile session, says a later sign-in can be lost, and its real-browser test waits the same 35 seconds."
covers:
  - plugins/remote-gui/README.md
  - plugins/remote-gui/skills/remote-gui/SKILL.md
  - plugins/remote-gui/plugin.json
  - plugins/remote-gui/.claude-plugin/plugin.json
  - plugins/remote-gui/internal/browser/browser_test.go
  - tests/remote-gui/package.test.ts
  - .github/workflows/ci.yml
---

# Plan: A longer wait before a remote-gui stop

Recommend waiting 35 seconds after a sign-in before stopping a reusable profile session, say plainly that a later sign-in can be lost, and make the existing real-browser test wait the same 35 seconds.

## Context

### Owner summary

remote-gui can keep a named browser profile between sessions. The completed feature [Reusable profiles](remote-gui-reusable-profiles.md) says a cookie set 30 seconds before `stop` is there next time, on a host with a load below 4 (AC-02, AC-16), and AC-13 tells the owner to leave a sign-in about half a minute before stopping. A complete feature can't be amended in place, so this is a separate one. The owner chose the behaviour on 2026-11-30: keep how remote-gui stops Chromium and wait longer. The workstream orchestrator decided the form the same day and cut this document to that choice after review R-2.

The old 30 seconds sits on Chromium's own timer, which writes a new cookie to disk 30 seconds after the first pending change. A stop at 30 seconds races that write. The wait becomes 35 seconds. The number is a recommendation backed by a tested sample, not a guarantee: Chromium writes on a background thread, and the stop doesn't wait for it. Nothing is promised on a host with a load average of 4 or more.

The change is words and one wait, plus a version bump so installed users get the words, and a longer CI timeout so the test still fits. The stop itself doesn't change.

Measured: 30 of 30 runs of the real test kept the cookie at 35 seconds on sw-dev, with a load below 4 in each. A script that stops Chrome the same way lost none of 51 at 30.5 to 32 seconds, 1 of 42 at 30, 12 of 12 at 29.5 and 22 of 22 at 1 second. All on Chrome 158.0.8127.88. CI ran 158.0.8127.36. The real test's log lines are not published yet.

Two decisions for the owner, Q1 and Q2. Accepting this document authorises the README, skill, version, test and CI changes in their own pull request, and nothing else. If Q1 is answered A, it also authorises the one-line pointer in the old document.

### Background

Harm: a person signs in to a provider in a reusable profile, stops the session within about half a minute and has to sign in again, often with MFA. It heals with another sign-in. It also turns the remote-gui CI job red when the cookie test loses its cookie (#163). The simplest alternative without machinery is words alone: tell people to wait longer. This plan is that alternative, plus the matching test wait. It adds no product code.

Where the old number stands: `plugins/remote-gui/README.md:116`, `plugins/remote-gui/skills/remote-gui/SKILL.md:65`, and the wait in `TestRealReusableProfileCookieSetBeforeStop` (`plugins/remote-gui/internal/browser/browser_test.go:1181`). `TestRealReusableProfileAcrossSessions` is out of scope: its cookie goes through two handoffs first, and each closes Chromium through its Exit menu and waits for it to end (`plugins/remote-gui/internal/browser/phase.go:190-212`).

Why 30 seconds is on the edge, read in Chromium's source at tag 158.0.8127.36 ([S1](#sources), [S2](#sources), [S3](#sources)):

- A cookie change posts one delayed commit at 30 seconds from the first pending change, or a commit at 512 pending changes. The commit runs on a background thread.
- On SIGTERM, `chrome::SessionEnding()` runs. `BrowserProcessImpl::EndSession()` commits preferences and Local State, and the process then ends with `TerminateCurrentProcessImmediately`. I found no cookie flush in it.

| What ran, on sw-dev (Linux, 20 CPUs) | Wait after the page loaded | Lost | Read from |
| --- | --- | --- | --- |
| Script, SIGTERM, the product's launch flags without `--restore-last-session` | 1 s | 22 of 22 | the cookie database after exit |
| Same | 29.5 s | 12 of 12 | the cookie database after exit |
| Same | 30 s | 1 of 42 | the cookie database after exit |
| Same | 30.5 to 32 s | 0 of 51 | the cookie database after exit |
| The real test and the product's stop | 35 s | 0 of 30 | the next session's `Cookie` header |

In the script rows the load was read when the signal was sent. The CI test lost its cookie twice at 30 seconds, at loads 1.04 and 0.45 (#163); the 0.45 job's log names Chrome 158.0.8127.36 and the 1.04 job's does not name a build. The per-trial rows and the script are described on [#163](https://github.com/michielvha/vh-adlc/issues/163#issuecomment-7275114879). The three repeats of the real test took 394, 394 and 393 seconds each; they used the branch's test with only its wait changed, from an unrecorded commit.

How the stop works today, and stays: the supervisor's close sends SIGTERM and, after two seconds, SIGKILL only if Chromium is still running (`plugins/remote-gui/internal/browser/browser.go:302-320`). If the supervisor misses the guard's deadline, the guard's sweep ends Chromium itself with SIGTERM and then SIGKILL (`plugins/remote-gui/internal/session/daemon.go:122-141,380-397`). The existing stand-in tests cover both paths (`plugins/remote-gui/internal/browser/lifecycle_test.go:618-659,972-1026`).

## Scope

In scope:

- README and skill: the wait is at least 35 seconds after a persistent sign-in, a later sign-in can be lost, the provider can expire its own session, the advice is a recommendation and not a guarantee, and a host with a load average of 4 or more is best effort.
- The wait in `TestRealReusableProfileCookieSetBeforeStop` and its messages become 35 seconds. The test keeps its ten counted runs.
- The plugin version in both manifests goes up by a patch, and `package.test.ts` follows, so an installed copy updates to the new text.
- The Go test step in `.github/workflows/ci.yml` gets a timeout that fits the longer package run.

Out of scope:

- How remote-gui stops Chromium, including the guard's fallback. Its wording in the old document's AC-16 is not changed here.
- `TestRealReusableProfileAcrossSessions`, a second test, an age check on the cookie and a text check on an installed copy.
- Saving cookies at stop, sending SIGINT, and telling the person a cookie was lost.
- Chromium builds other than the two in Background. The test prints the build that ran; a run on another build is evidence for that build only.

## Design

The README and skill text change in one place each. The skill's reminder stays where the owner is reminded to choose "stay signed in". Neither explains Chromium's timer.

The test's wait is one number in `browser_test.go`, used by the sleep and by its message. The ten counted runs, the twenty run limit and the load rule stay as they are, so the test still counts only runs whose highest one-minute load stayed below 4, and an unreadable load still counts as high.

Ten 35 second waits are 350 seconds before any browser work. At 35 seconds one run of the whole test took about 394 seconds on sw-dev, which is over the five minute budget the test strategy gives one Large test. The package run that contains it took 516 to 538 seconds in the 52 CI jobs read, close to Go's default 600 second limit, and the longer waits add about 50 seconds, or 100 when all twenty runs are needed. The CI step therefore gets `-timeout 20m`. The per-test budget is the owner's, in Q2.

The text reaches people through the remote-gui plugin in the marketplace. A host keeps a cached copy while the version number is unchanged, so the version goes up with the text: one patch above the version on main when this is built (0.5.1 or 0.5.2, depending on whether PR #242 has merged).

Upgrade and rollback: the plugin's behaviour doesn't change. An older installed copy keeps its older text and advice; nothing breaks.

## Acceptance Criteria

- [ ] AC-01: The README and the skill tell people to wait at least 35 seconds after a persistent sign-in before stopping, say that a later sign-in can be lost, that the provider can still expire it, that this is a recommendation and not a guarantee, and that a host with a load average of 4 or more is best effort. Neither says 30 seconds or half a minute.
- [ ] AC-02: The plugin version in both manifests is higher than before, so a marketplace update delivers the new text.
- [ ] AC-03: The real-browser cookie test waits at least 35 seconds and keeps its ten counted runs below load 4, and the package containing it passes within its CI timeout. The README, the skill and the test name the same number.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Review the two texts against this criterion and the Scope. Read both files from a checkout of the pull request: each must carry all five statements, and neither says "30 seconds" or "half a minute". |
| AC-02 | `bun test tests/remote-gui/package.test.ts` pins the version in both manifests; review the diff. The marketplace update is not exercised here; the owner decides publication at the merge. |
| AC-03 | `TestRealReusableProfileCookieSetBeforeStop` with `REMOTE_GUI_BROWSER_E2E=1` on sw-dev, three times, and the remote-gui CI job. Its log must show the Chrome build, ten counted runs below load 4 and no lost cookie. If an earlier step stops the CI job, the CI proof is pending. Reading the three places that name the number is part of the diff review. |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: How should the old feature show that parts of AC-02, AC-13 and AC-16 no longer state the promise?

**Recommendation:** A. One line in the old document's Context that names this document and the parts it changes, because the standard marks whole features superseded and has no per-criterion mark.

| Option | You get | It costs |
| --- | --- | --- |
| **A. A pointer in the old Context** | A reader of the old document finds the wait text of AC-02, AC-13 and AC-16 replaced; the rest stays as it is. | The old criteria still read as met with 30 seconds, next to the pointer. |
| **B. Only a link from this document to the old one** | No edit to the completed document. | A reader of the old document doesn't learn the number changed. |

**Why this is yours:** it decides how a completed feature's promise is read later.

### Q2: What time budget does the real-browser cookie test have?

**Recommendation:** A. Ten minutes for this one test, recorded in `tests/remote-gui/README.md`, because ten counted runs of 35 seconds can't fit five minutes and the test's promise needs ten runs.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Record ten minutes for this test** | The ten runs stay. The measured time is 393 to 394 seconds on sw-dev, so it is inside the budget. | A test above the standard's default, on record. |
| **B. Five counted runs instead of ten** | Five 35 second waits are 175 seconds plus browser work; whether it fits five minutes is not measured. | Half the sample behind the recommendation. |

**Why this is yours:** the test strategy makes a raised budget a recorded decision with its measurement.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-30 | R-1 | spec | `55bee03a5f003d1d57c29d55dd257eeb85fe3a6b` | gpt-6.2-sol | procedural | 4 blocking, 8 should-fix |
| 2026-11-30 | R-2 | spec | `ac8c19407e9438b4fa109a75bec2f82bee27fde9` | gpt-6.2-sol | procedural | 3 blocking, 10 should-fix |
| 2026-11-30 | R-3 | spec | `093aaf6916090d544dad6fcfaab7137c937ef6dd` | gpt-6.2-sol | procedural | 4 blocking, 11 should-fix, 1 nit; convergence trigger fired |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, opening paragraph, Context Owner summary and Background, Scope, Design, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The goal promises a retained sign-in after 35 seconds and AC-02 promises cookie retention in every run below load 4. Chromium schedules a background commit after 30 seconds. The commit can run later or fail to begin a transaction, and the unchanged stop does not wait for it. The planned proof samples load every five seconds and observes ten runs per host. It can establish the outcome in those runs. The README also says providers can expire their own sessions, which the goal omits. [Chromium cookie store](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/net/extras/sqlite/sqlite_persistent_cookie_store.cc)
PROPOSAL: Make 35 seconds the recommended wait and require every qualifying run in the named proof to retain the fixture cookie. State that the advice applies to persistent sign-ins and that the provider can still expire them.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context Owner summary and Background, Scope, Design, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: Scope excludes Chromium versions other than the two in Background. The public guidance and AC-02 have no version boundary. The product accepts a host-supplied executable and CI uses the runner's `/usr/bin/google-chrome` without pinning its version (`plugins/remote-gui/README.md:163-175`, `.github/workflows/ci.yml:144-157`).
PROPOSAL: State whether the recommendation applies to all supported hosts and identify the two builds as the evidence boundary. Have the proof record the browser build and say how to interpret a run on a different build.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Scope stop behavior, Design compatibility paragraph, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: AC-02 requires SIGTERM followed two seconds later by SIGKILL. `closeReusable` exits if Chromium has already stopped, and the cited lifecycle test measures the fallback with a stand-in that ignores SIGTERM (`plugins/remote-gui/internal/browser/browser.go:302-320`, `plugins/remote-gui/internal/browser/lifecycle_test.go:618-659`). A normal stop after which Chromium exits promptly would fail the criterion as written.
PROPOSAL: Specify that SIGKILL follows after the grace period only if Chromium is still running. Name the stand-in test and its timing assertion in the proof.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope `TestRealReusableProfileAcrossSessions`, Design expiry paragraph, Acceptance Criteria AC-03, Test Plan AC-03
EVIDENCE: A 60-second TTL starts before browser startup (`plugins/remote-gui/internal/session/session.go:183,228-234`). Startup alone can consume more than 25 seconds, leaving less than 35 seconds even before the first handoff and cookie setup. The expiry case also reuses a cookie that went through two orderly Chromium exits before expiry, so it can pass without exercising persistence of a pending cookie at expiry (`plugins/remote-gui/internal/browser/browser_test.go:901-934,986-999`, `plugins/remote-gui/internal/browser/phase.go:190-229`).
PROPOSAL: Check that the expiry timestamp leaves at least 35 seconds after setting a fresh cookie following the final handoff. Give an insufficient window a setup outcome and verify that the next session receives that fresh cookie.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening paragraph, Context Owner summary, Scope, Design shared wait and expiry paragraphs, Acceptance Criteria AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: Scope gives the dedicated test a 35-second wait, while the AC-03 proof accepts any constant of at least 35 seconds. A constant of 45 seconds could pass all the stated checks while the published recommendation still says 35. An assertion on cookie age immediately before stop would also catch a path that reads the constant but applies it to the wrong timestamp.
PROPOSAL: Require the dedicated test to request stop at the 35-second boundary, with ordinary scheduling overhead allowed. Check the elapsed time from confirmed cookie setup and tie the shared constant to the value in the README and skill.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Scope ten counted runs and expiry wait, Design timing budget, Acceptance Criteria AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The pinned `conventions/test-strategy.md:59-77` sets a five-minute Large-test budget absent a recorded project budget. Ten serial 35-second waits already take 350 seconds before any browser work. Twenty attempts take 700 seconds in waits alone, and the separate expiry change adds another 20 seconds to the suite. Design carries forward an unnamed budget and gives no measured budget check.
PROPOSAL: Keep the ten qualifying runs and specify a proof that fits the recorded budget, or raise a measured project budget for an owner decision. Check the uncached test and package times on CI hardware.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background, Test Plan AC-02 and AC-03, Sources
EVIDENCE: The 35-second, 42-run SIGINT and script results lack a linked run record, exact source revision, commands or per-run output. Background defines loss as a cookie missing from the database, while the cited real test checks the next session's HTTP Cookie header (`plugins/remote-gui/internal/browser/browser_test.go:563-573,1156-1169`). The 0.45-load CI log identifies Chrome 158.0.8127.36. The 1.04-load job log gives the executable path and failure but does not identify the build. [Issue #163](https://github.com/michielvha/vh-adlc/issues/163), [0.45-load job](https://github.com/michielvha/vh-adlc/actions/runs/46286925241/job/141421655312), [1.04-load job](https://github.com/michielvha/vh-adlc/actions/runs/45182976519/job/137721238798)
PROPOSAL: Cite the raw trial evidence with its revisions, commands, browser builds and observed outcomes. Identify the database and HTTP checks in their respective rows and limit the CI version claim to the job whose log identifies it.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context Background, Test Plan AC-02 and AC-03, Sources
EVIDENCE: The planned CI proof depends on both Go browser cases running. The workflow runs the mobile fixture first in the same shell step (`.github/workflows/ci.yml:153-157`). Its separate open failure can stop the step before either Go case executes. Issue #188 also points cookie failures to #163. [Issue #188](https://github.com/michielvha/vh-adlc/issues/188#issuecomment-7264298147), [Issue #243](https://github.com/michielvha/vh-adlc/issues/243)
PROPOSAL: Name a targeted CI invocation that executes both Go cases independently of the mobile fixture, or make the CI proof explicitly pending whenever the earlier step prevents it. Cite #163 for the cookie failures.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design stop and compatibility behavior, Acceptance Criteria AC-02, Test Plan AC-02 and AC-03
EVIDENCE: The pinned feature standard requires `covers` to include paths whose changes can affect the feature. The four entries omit `browser.go`, which implements the signal sequence, `lifecycle_test.go`, which proves it, and `.github/workflows/ci.yml`, which determines whether the real tests run. A change confined to one of those paths would fall outside the declared freshness coverage.
PROPOSAL: Cover the stop implementation and its direct lifecycle dependencies, the stand-in proof and the CI workflow that runs the browser checks.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope treatment of the old feature, Open Questions Q1, Sources
EVIDENCE: Q1 lists two affected criteria, but the completed spec's AC-13 also requires the half-minute advice this changes (`docs/specs/remote-gui-reusable-profiles.md:194-195`). Option B labels the entire feature superseded even though this document leaves the rest of the feature in force. The recorded owner answer describes an amendment, while the draft proposes a separate feature and leaves its backlink unsettled. [Owner decision on #163](https://github.com/michielvha/vh-adlc/issues/163#issuecomment-7264708274)
PROPOSAL: Identify the wait-related portions of AC-02, AC-13 and AC-16 in the backlink. Reconcile the separate document with the recorded amendment, and keep only options that leave the rest of the completed specification authoritative.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design README and skill guidance, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The automated check can pass when both texts contain an unrelated mention of 35 seconds and the loss sentence, even if the wait instruction is missing or the load caveat is reversed. The pattern row says “the new sentence” and “each old sentence” in place of the actual must-pass and must-fail examples required by the pinned convention.
PROPOSAL: Give concrete examples for the wait instruction, recent-sign-in loss and the load threshold. Include a wrong example that retains “35 seconds” while misstating the instruction or dropping the caveat.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope, Design compatibility paragraph, Test Plan AC-01
EVIDENCE: The pinned delivery convention requires the spec to name the affected artifact, its publication path and a pre-merge check through that path. The README and skill are delivered in the independently installed marketplace plugin. The proposed text assertions read checkout files, and the existing installed-copy check builds the CLI and checks its help (`plugins/remote-gui/README.md:25-34`, `tests/remote-gui/package.test.ts:6-8,20-36`).
PROPOSAL: Name the marketplace plugin and its delivery path. Apply the README and skill assertions to the installed copy before merge.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and `covers`, Context Owner summary, Scope, Design marketplace paragraph, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revision says existing users get the new guidance by updating the plugin, but scopes the change to prose and tests. Both remote-gui manifests declare `0.5.0`, and `scripts/release/lock-binary.sh:18` updates only the vh-adlc manifests. Claude Code keeps its cached copy when the explicit version is unchanged. The package test at `tests/remote-gui/package.test.ts:27-34` copies source files directly, so it can pass while existing users still get the old skill after a marketplace update. [Claude Code marketplace update rules](https://code.claude.com/docs/en/plugins/host-marketplace#release-a-new-version)
PROPOSAL: Include the coordinated manifest version change in the scope for owner acceptance. Prove that a marketplace update from 0.5.0 to the candidate installs both revised files, separately from authorization to publish.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Scope stop behavior, Design compatibility paragraph, Acceptance Criteria AC-03, Test Plan AC-03
EVIDENCE: The revised AC-03 applies the two-second grace period to `stop` without qualification. `browser.go:302-320` implements that grace period in the supervisor's browser close. If the supervisor misses the guard deadline, `daemon.go:122-141,380-397` lets the guard sweep send SIGTERM and then SIGKILL after polling at 25 ms intervals. `TestDelayedSupervisorLeavesChromiumToTheGuard` exercises the fallback at `lifecycle_test.go:972-1026`. The stand-in cited by the new row only exercises the supervisor path.
PROPOSAL: Apply the two-second criterion to the existing supervisor close and state when the guard sweep takes over. Name the existing guard fallback check alongside the supervisor signal check.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, opening paragraph, Scope cookie-test wait, Design cookie age and timing paragraphs, Acceptance Criteria AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The revised Design measures the age against `cookieWait` and `cookieWait + 10s` and says a wrong constant fails the browser test. With `cookieWait` changed to 30 seconds, a measured age of 30 seconds passes that check. The TypeScript equality check can catch a mismatch with the prose, but it cannot establish that the browser age check rejects the 30-second case required by AC-04. Measuring against the same timestamp used to schedule the wait also cannot detect a misplaced timestamp by itself.
PROPOSAL: Measure from confirmed receipt of the fixture cookie and give the proof an independent 35-to-under-45-second expectation. Specify which check must fail for the 30-second control.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background, Scope load caveat, Design split tests and public guidance, Acceptance Criteria AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The revised AC-02 says the one-minute load average stays below 4, but its proof samples as today. `browser_test.go:677-696,1156-1159,1178-1181` reads the load about every five seconds, starting after the cookie page loads and ending after the next session's header check. It can miss excursions between readings, and an unreadable value is treated as infinite. A qualifying sample is narrower evidence than the criterion describes.
PROPOSAL: Define a counted run by its maximum observed one-minute load over an explicit sampling window. Say that unreadable load cannot qualify and that a missing cookie fails any otherwise qualifying attempt.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope cookie-test split, Design timing budget, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: The revision changes the existing pooled requirement of ten qualifying attempts out of twenty at `browser_test.go:1149-1188` to two quotas of five out of seven. If load disqualifies three of the first seven attempts and none of the next six, ten attempts qualify overall, but the first test fails even when every qualifying cookie survives. The new cap can make an otherwise passing CI run red on load alone.
PROPOSAL: Keep a shared qualification target across bounded groups, or document the tighter load cutoff and how insufficient qualifying attempts are reported without being mistaken for cookie loss.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background, Scope cookie-test split, Design timing budget, Test Plan AC-02
EVIDENCE: The revised Design says both tests fit based on estimates from sw-dev and refers to an unnamed package budget. The pinned `conventions/test-strategy.md:59-78` gives a Large test five minutes and its package fifteen minutes, requires uncached CI-hardware measurements, and calls for setup time to be reported separately. `.github/workflows/ci.yml:157` uses Go's default ten-minute timeout, and its non-verbose output on success gives the package total without the two test durations.
PROPOSAL: Name the test and package budgets, set the runner timeout above the package budget, and retain dated CI measurements for setup, each split test and the full browser package.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Scope browser-build evidence, Design timing budget, Test Plan AC-02
EVIDENCE: The new targeted command fails with `internal/browser: directory not found` when run from the repository root. From the plugin module it also needs the Linux GUI prerequisites. The targeted command and the CI command at `.github/workflows/ci.yml:157` omit `-v` and `-json`, so a successful package run hides per-test version and load logs. The workflow prints Chrome's version separately at line 154, but that does not show which tests ran or what they counted.
PROPOSAL: Give the command with its module directory, opt-in and prerequisite reference. Preserve output that identifies both tests, the actual browser build, the qualifying attempts and any skips.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Scope cookie-test split, Design timing budget, Test Plan AC-02
EVIDENCE: The revision creates two Large tests, but the row calls for a single targeted invocation and one package run in CI. The pinned `conventions/test-strategy.md:87-92` requires three targeted runs of a new Large test on a kept environment before merge. The reported sw-dev repetitions used the original unsplit test with its wait changed.
PROPOSAL: Require three targeted runs of each new test in the same prepared environment and record any failure or retry.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening paragraph, Context Owner summary, Scope public guidance, Design public guidance, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: Context explicitly says 35 seconds is a recommendation and that a background write can still be pending. The public wording and criterion require loss warnings only for a more recent sign-in, provider expiry or high load. Both installed files can therefore pass while still implying that a valid persistent sign-in is certain to survive at 35 seconds on a quiet host.
PROPOSAL: Carry the recommendation's limit into both public texts and AC-01. Include a failing example that promises retention once 35 seconds have passed under load 4.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Scope installed-copy check, Design public guidance, Acceptance Criteria AC-01 and AC-04, Test Plan AC-01 and AC-04
EVIDENCE: The revised AC-01 row still describes its positive inputs as "the new wait sentence, the loss sentence and the load sentence" without giving concrete text. It omits the provider-expiry example and does not say that each installed file must independently satisfy all claims. A check could pass a skill that drops the provider caveat or moves the advice out of the owner reminder at `plugins/remote-gui/skills/remote-gui/SKILL.md:65`. This row changed after R-1.
PROPOSAL: Give concrete passing and failing text for the complete advice in each installed file. Include a missing provider caveat, a missing owner reminder and a disagreement between the installed text and the Go constant.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background measurement table and follow-up paragraph, Scope browser-build evidence, Design timing budget, Sources
EVIDENCE: The revised Background says the two CI losses are the only losses below load 4. The linked raw rows contain eight script losses below 4 at signal time, two at one second and six at 29.5 seconds. The same source reports 30 successful product-test attempts and a peak of 3.47, but does not contain the exact tested revision, the per-attempt logs, the 2.43 figure or the 394-second runtime. [Published trial rows](https://github.com/michielvha/vh-adlc/issues/163#issuecomment-7275114879)
PROPOSAL: Limit the two-loss statement to the reported CI failures at 30 seconds and identify the script's load as a reading taken when the signal was sent. Link the raw product-test record for the remaining measurements or describe them as reported results pending that record.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope, Open Questions Q1, Sources
EVIDENCE: The revision removed Q1 from the Owner summary and says acceptance authorizes the README, skill and test changes and nothing else. Q1's recommended option edits the completed reusable-profiles document, but Scope neither lists that conditional edit nor gives it separate authorization. The linked owner decision describes an amendment, while the summary attributes the separate-document choice to the orchestrator without identifying its record. [Recorded owner decision](https://github.com/michielvha/vh-adlc/issues/163#issuecomment-7264708274)
PROPOSAL: State the unresolved backlink choice and the exact old clauses it would supersede in the Owner summary. Cite the decision to use a separate feature and make clear whether choosing A authorizes the old document's pointer.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context Background handoff explanation, Scope stop and across-session boundaries, Acceptance Criteria AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revision adds `browser.go`, the stand-in test and CI to `covers`, but omits `phase.go`, whose handoff close is the stated reason for excluding the across-session test, and `session.go` and `daemon.go`, which route the real test's `stop` and select its fallback. A change confined to one of those files can alter a premise or proof without making this review stale.
PROPOSAL: Add the files owning those handoff and stop paths to `covers`, along with the marketplace inputs used by the installed-copy proof.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope CI and browser-build evidence, Design timing budget, Acceptance Criteria AC-03, Test Plan AC-03
EVIDENCE: The revised proof requires CI logs to show ten qualifying runs and their cookie results. `.github/workflows/ci.yml:154-157` prints the Chrome version, then runs Go in package-list mode. `go help test` confirms that this command suppresses test logs on success. The scoped addition of `-timeout 20m` leaves that output unchanged.
PROPOSAL: Include CI log capture in scope. Give the uncached command for each environment, with its module directory and prerequisites, and retain the test verdicts, skips, durations, qualifying runs and actual browser version.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background, Scope load caveat and cookie-test runs, Design load rule, Acceptance Criteria AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revised AC-03 omits the next-session cookie outcome, while its proof requires an unqualified “no lost cookie.” At `plugins/remote-gui/internal/browser/browser_test.go:1156-1188`, an attempt at or above load 4 can lose its cookie and be excluded while ten qualifying attempts retain theirs. That correct result fails the proof as written.
PROPOSAL: Require the fixture cookie in the next session's `Cookie` header for every qualifying attempt. Allow cookie loss on an excluded attempt and require ten qualifying attempts before the existing twenty-attempt limit.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Scope manifest bump and installed-copy exclusion, Design marketplace and upgrade paragraphs, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: The revised AC-02 requires that a marketplace update deliver the new text. Scope excludes “a text check on an installed copy,” and the proof explicitly says “The marketplace update is not exercised here.” `tests/remote-gui/package.test.ts:11-34` checks manifest values and catalog paths and copies source files directly. It never observes an updater delivering the revised files.
PROPOSAL: Make AC-02 cover the matching patch bump and the catalog paths the proof can verify. Describe delivery to existing installations as an expected result of publication and update.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background timing, Scope cookie-test runs and CI timeout, Design run limit and timing budget, Acceptance Criteria AC-03, Test Plan AC-03, Open Questions Q2
EVIDENCE: The new Q2 recommends ten minutes while preserving twenty attempts. A valid run that reaches its tenth qualifying attempt on attempt 18 spends at least 630 seconds asleep. The draft's 393 to 394 second figure covers the shorter path. The pinned test strategy treats a test over its budget as a failure and gives a Large package a separate fifteen-minute default. AC-03 would accept a package that passed in sixteen minutes under the proposed twenty-minute runner timeout.
PROPOSAL: Offer a budget and attempt policy that fit together. Record dated, uncached CI measurements for the test and package, with setup timed separately, and check both budgets independently of the runner timeout.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background load measurements, Scope load caveat and cookie-test runs, Design load rule, Acceptance Criteria AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revised Design and AC-03 describe the load as staying below 4 throughout a qualifying run. `plugins/remote-gui/internal/browser/browser_test.go:661-696,1156-1159,1178-1181` takes readings about every five seconds, from after the cookie page loads until the next session's header check. It can miss excursions between readings. An unreadable reading disqualifies an attempt.
PROPOSAL: Define test qualification by the highest observed one-minute load over that sampling window. Keep the public load caveat and describe the test results in terms of the readings actually collected.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The pinned feature-document convention forbids reusing criterion IDs. In the supplied R-2 diff, AC-02 covered cookie retention and AC-03 covered stop signals. The revision assigns AC-02 to marketplace delivery and AC-03 to browser-test timing and CI.
PROPOSAL: Keep AC-02 for the revised cookie proof and retire AC-03 with the removed signal criterion. Give the manifest bump and any separate CI timing criterion unused IDs and update their proof rows.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope manifest bump, Design marketplace paragraph, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: The new version rule uses main as it stood when the change was built. Both manifests and the package test currently use `0.5.0`. PR 242 also chooses `0.5.1`. If both changes are built from `0.5.0` and PR 242 merges first, identical version edits can merge without a conflict and leave the published version at `0.5.1`. The package test can still pass. [PR 242](https://github.com/michielvha/vh-adlc/pull/242), [Claude Code marketplace update rules](https://code.claude.com/docs/en/plugins/host-marketplace#release-a-new-version)
PROPOSAL: Check the candidate version against the publication base at merge. If the base has already taken the candidate version, bump both manifests and rerun the package check on the new commit.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening paragraph, Context Owner summary and Background, Scope public advice, Design public advice, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: The revised advice says “a later sign-in can be lost” without naming what it is later than. The manual proof can accept wording about a second sign-in that never tells a person what can happen when they finish signing in less than 35 seconds before stopping.
PROPOSAL: State that a persistent sign-in completed less than 35 seconds before stopping can be lost. Check that meaning in each file.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context Background current skill guidance, Scope public advice, Design skill reminder, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: Design keeps the advice in the owner's “stay signed in” reminder. The revised proof checks five statements anywhere in each file. It can pass a skill that puts the advice outside the instruction at `plugins/remote-gui/skills/remote-gui/SKILL.md:65`, which tells the agent to remind the owner when it opens a human-mode profile or the start fails.
PROPOSAL: Have the manual check confirm that the new advice stays in that reminder and applies to both triggers.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background browser evidence, Scope Chromium-build limit, Design public advice, Acceptance Criteria AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revised Scope still puts builds other than the two in Background out of scope. `plugins/remote-gui/README.md:163-175` accepts a host-supplied Chromium, and `.github/workflows/ci.yml:143-157` uses the runner's unpinned Chrome. The public advice has no build restriction. The draft does not say whether an otherwise passing CI run on a newer build satisfies AC-03.
PROPOSAL: State which hosts receive the recommendation and which builds each measurement supports. Specify how a passing run on a different recorded build counts toward AC-03.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background measurements, Design timing budget, Open Questions Q2, Sources
EVIDENCE: The published trial rows support the script totals and report thirty retained cookies in the product test. They contain no product-test logs, tested commit, per-repeat durations or sample of 52 CI jobs. The revision adds the 393 to 394 second and 516 to 538 second ranges and uses them to size budgets. The Owner summary also assigns a Chrome build to CI generally, while Background identifies a build for only one of the two reported losses. [Published trial rows](https://github.com/michielvha/vh-adlc/issues/163#issuecomment-7275114879)
PROPOSAL: Link the timing records with their commands, commits and run IDs where available. Label historical figures without those records as reported estimates and identify which CI failure has a recorded browser build.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context Background stop and handoff paths, Scope stop and handoff boundaries, Design marketplace paragraph, Acceptance Criteria AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised `covers` drops `browser.go`, whose supervisor close the cookie proof exercises. It also omits `session.go` and `daemon.go`, which route the same stop and its fallback, and `phase.go` and `quit.go`, which supply the handoff premise for excluding the other test. Both marketplace catalogs are absent even though `tests/remote-gui/package.test.ts:20-25` reads them for the package proof. Changes to these files can change the proof or its premises without invalidating the review.
PROPOSAL: Cover the stop and handoff paths and both catalogs. Include the test documentation if Q2 makes its budget part of the accepted proof.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope, Design timing budget, Open Questions Q1 and Q2, Sources
EVIDENCE: The revised summary names both questions but says what acceptance authorizes only for the optional pointer. Q2's recommended option edits `tests/remote-gui/README.md`, which Scope does not name. Q1 option A says the old wait text is “replaced” while its cost says the old criteria still read as met. The issue records the owner's longer-wait choice as an amendment and does not establish the separate-document decision attributed to the orchestrator. [Recorded owner decision](https://github.com/michielvha/vh-adlc/issues/163#issuecomment-7264708274)
PROPOSAL: Summarize both decisions and name the edits each answer would authorize. Describe Q1 A as adding a pointer to specific historical clauses and cite the separate-document decision where it was recorded.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope CI timeout, Design timing budget, Acceptance Criteria AC-03, Test Plan AC-03
EVIDENCE: The revised Design adds a Go package timeout. The pinned GitHub Actions convention requires an explicit `timeout-minutes` for the job itself. The `remote-gui` job at `.github/workflows/ci.yml:112-169` has none, so the proposed Go flag leaves the rest of the job under the default job timeout.
PROPOSAL: Include a measured job timeout for `remote-gui` alongside the Go runner timeout and validate the resulting workflow.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context Background harm and alternative, Scope cookie-test wait, Design timing budget
EVIDENCE: The revised Background names a wording-only change as the simplest alternative but gives no reason for rejecting it on its own. That option leaves the 30-second cookie test and the reported CI failure in place.
PROPOSAL: State that the wording addresses the user's stop decision and that the matching test change addresses the failure that wording alone would leave in CI.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary and Background Chromium explanation, Sources
EVIDENCE: The revised summary says the timer writes a new cookie after 30 seconds. S1 shows that the timer schedules a background commit, which can run later or fail. S2 and S3 describe what happens once `SessionEnding` runs. The link from SIGTERM to `SessionEnding` is in the POSIX browser entry point, which is missing from Sources. [Chromium POSIX signal dispatch](https://chromium.googlesource.com/chromium/src/+/refs/tags/158.0.8127.36/chrome/browser/chrome_browser_main_posix.cc#104)
PROPOSAL: Say Chromium schedules the commit after 30 seconds and cite the signal dispatch alongside the shutdown sources.

## Sources

- [S1: sqlite_persistent_cookie_store.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/net/extras/sqlite/sqlite_persistent_cookie_store.cc): the 30 second commit interval and the delayed commit posted from the first pending change.
- [S2: browser_process_impl.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/chrome/browser/browser_process_impl.cc): what `EndSession` commits.
- [S3: application_lifetime_desktop.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/chrome/browser/lifetime/application_lifetime_desktop.cc): `SessionEnding` and the immediate termination after it.
- [#163](https://github.com/michielvha/vh-adlc/issues/163): the two CI losses, the owner's decisions and the per-trial rows.
