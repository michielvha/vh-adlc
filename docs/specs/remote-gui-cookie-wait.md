---
status: draft
status_description: "Revised after R-1; a second spec review is next. One question for the owner is open."
issue: https://github.com/michielvha/vh-adlc/issues/163
goal: "remote-gui recommends waiting 35 seconds after a persistent sign-in before stopping a reusable profile session, says what can be lost, and its real-browser proof uses the same number."
covers:
  - plugins/remote-gui/README.md
  - plugins/remote-gui/skills/remote-gui/SKILL.md
  - plugins/remote-gui/internal/browser/browser_test.go
  - plugins/remote-gui/internal/browser/browser.go
  - plugins/remote-gui/internal/browser/lifecycle_test.go
  - tests/remote-gui/package.test.ts
  - .github/workflows/ci.yml
---

# Plan: A longer wait before a remote-gui stop

Recommend waiting 35 seconds after a sign-in before stopping a reusable profile session, say plainly that a later sign-in can be lost, and make the real-browser proof wait the same 35 seconds.

## Context

### Owner summary

remote-gui can keep a named browser profile between sessions. The completed feature [Reusable profiles](remote-gui-reusable-profiles.md) says a cookie set 30 seconds before `stop` is there next time, on a host with a load below 4. Its AC-02 and AC-16 state that, and AC-13 tells the owner to leave a sign-in about half a minute before stopping. That feature is complete and can't be amended in place, so this is a separate feature. The owner chose the behaviour on 2026-11-30; the orchestrator decided the document form the same day.

The old 30 seconds sits on Chromium's own timer, which writes a new cookie to disk 30 seconds after the first pending change. A stop at 30 seconds races that write. The wait becomes 35 seconds. The stop itself is unchanged: SIGTERM, then SIGKILL after two seconds only if Chromium is still running. Sending SIGINT first was tried and dropped. It kept cookies on ordinary pages, but on a page with a leave prompt Chromium ignored it and the SIGTERM after it, and had to be killed.

What the wait buys is a recommendation and a tested sample, never a guarantee: Chromium runs the write on a background thread and the stop doesn't wait for it. A provider can also expire its own session, and a host with a load average of 4 or more stays best effort.

Measured: 30 of 30 runs of the real test kept the cookie at 35 seconds on sw-dev, all below load 4. A script that stops Chrome the same way lost none of 51 at 30.5 to 32 seconds, 1 of 42 at 30, 12 of 12 at 29.5 and 22 of 22 at 1 second (Chrome 158.0.8127.88). Nothing is measured above 35 seconds, at a load of 4 or more as a guarantee, or on another Chromium version. The evidence is the two builds named in Background; the advice is for every supported host.

Acceptance authorises the README, skill and test changes in their own pull request, and nothing else.

### Background

Harm: a person signs in to a provider in a reusable profile, stops the session within about half a minute and has to sign in again, often with MFA. It heals with another sign-in. It also turns the remote-gui CI job red when the cookie test loses its cookie (#163). The simplest alternative without machinery is words alone: tell people to wait longer. This plan is that alternative plus the matching test wait. It adds no product code. Making the stop itself save cookies, or telling the person a cookie was lost, was considered and is out of scope.

Where the old number stands today: `plugins/remote-gui/README.md:116`, `plugins/remote-gui/skills/remote-gui/SKILL.md:65`, and the wait in `TestRealReusableProfileCookieSetBeforeStop` (`plugins/remote-gui/internal/browser/browser_test.go:1181`). `TestRealReusableProfileAcrossSessions` also waits 31 seconds in its `stop` case (`:928`), but its cookie passes through two handoffs first, and each closes Chromium through its Exit menu and waits for it to end (`plugins/remote-gui/internal/browser/phase.go:190-212`). So its cookie doesn't depend on the timer, and that test is out of scope.

Why 30 seconds is on the edge, read in Chromium's source at tag 158.0.8127.36 ([S1](#sources), [S2](#sources), [S3](#sources)):

- A cookie change posts one delayed commit at 30 seconds from the first pending change, or a commit at 512 pending changes. The commit runs on a background thread.
- On SIGTERM, `chrome::SessionEnding()` runs. `BrowserProcessImpl::EndSession()` commits preferences and Local State, and the process then ends with `TerminateCurrentProcessImmediately`. I found no cookie flush in it.

Measured on sw-dev (Linux, 20 CPUs) with Chrome 158.0.8127.88, except where noted:

| What ran | Wait after the page loaded | Lost | Read from |
| --- | --- | --- | --- |
| Script, SIGTERM, the product's launch flags without `--restore-last-session` | 1 s | 22 of 22 | the cookie database after exit |
| Same | 29.5 s | 12 of 12 | the cookie database after exit |
| Same | 30 s | 1 of 42 | the cookie database after exit |
| Same | 30.5 to 32 s | 0 of 51 | the cookie database after exit |
| The real test and the product's stop | 35 s | 0 of 30 | the next session's `Cookie` header |

Of the 127 SIGTERM runs, 63 were below load 4, and the one loss at 30 seconds was at load 4 or above. Every real test run was below load 4; the highest was 3.47 and the other 29 stayed at or below 2.43. The two CI losses (#163) are the only losses below load 4; the 0.45 one names Chrome 158.0.8127.36 in its log, and the 1.04 one doesn't name its build. Per-trial rows and the script's description are on [#163](https://github.com/michielvha/vh-adlc/issues/163#issuecomment-7275114879). The real test's log lines are from the run on sw-dev and are not yet published.

## Scope

In scope:

- The README and the skill recommend waiting 35 seconds after a persistent sign-in, say a sign-in finished later can be lost, say the provider can expire its own session, and say a host with a load average of 4 or more is best effort.
- The wait in `TestRealReusableProfileCookieSetBeforeStop` becomes 35 seconds, split into two tests so each fits its time budget, with one constant for the number.
- `tests/remote-gui/package.test.ts` checks the README and skill text of an installed copy.

Out of scope:

- How remote-gui stops Chromium.
- `TestRealReusableProfileAcrossSessions`, whose cookie is already on disk.
- Saving cookies at stop, sending SIGINT, and telling the person a cookie was lost.
- A guarantee on a host at load 4 or above, or on a Chromium build other than the two in Background. A run on another build counts as evidence for that build only, and the test records the build.

## Design

The number is a constant in `browser_test.go`, `cookieWait`, 35 seconds. The test sets its cookie, notes the time, waits until the cookie is at least that old, and checks the measured age before it stops: at least `cookieWait` and below `cookieWait` plus ten seconds, so a wrong timestamp or a wrong constant fails the test. `package.test.ts` reads the constant from the source and fails unless the README and skill carry the same number.

The README and the skill state: wait at least 35 seconds after a persistent sign-in before stopping; a sign-in finished later can be lost; the provider can still expire it; on a host with a load average of 4 or more even an older cookie can be lost. They don't explain Chromium's timer.

The test needs the real browser, so it is a Large test. It now chains ten counted runs of 35 seconds, which is 350 seconds before any browser work, so it doesn't fit the five minute budget for one Large test; at 30 seconds the waits alone are 300 seconds, the whole budget. At 35 seconds it took 394 seconds on sw-dev. It splits into two tests of five counted runs, at most seven runs each, on separate profiles. Each takes about 200 seconds at five runs and 280 at seven, so both fit. The package's budget is the one it has today; the CI time is read from the job's log before the pull request is ready.

The text ships in the remote-gui plugin, installed through the marketplace and updated when a user updates the plugin; an older installed copy keeps its older text. No state, concurrency, upgrade or rollback behaviour changes.

## Acceptance Criteria

- [ ] AC-01: The README and the skill recommend waiting at least 35 seconds after a persistent sign-in before stopping, say that a sign-in finished later can be lost and that the provider can still expire it, and say that a host with a load average of 4 or more is best effort. An installed copy of the plugin has that text, and neither says 30 seconds or half a minute.
- [ ] AC-02: In every counted run of the cookie tests, the fixture's persistent cookie, set at least 35 seconds before `stop`, is in the next session's `Cookie` header, on a host whose one-minute load average stays below 4. A run on a host at or above it is not counted.
- [ ] AC-03: The stop still sends SIGTERM to Chromium, and SIGKILL two seconds later only if Chromium is still running.
- [ ] AC-04: The cookie tests measure the cookie's age before the stop, and fail unless it is at least 35 seconds and below 45. The README and the skill name the same number as the tests' constant.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/remote-gui/package.test.ts` on an installed copy of the plugin. Must pass: the new wait sentence, the loss sentence and the load sentence together. Must fail: the old "about half a minute" sentence; "wait about 35 seconds before signing in"; "35 seconds" present with the load caveat dropped; the load caveat with "below 4". |
| AC-02 | The two real-browser cookie tests with `REMOTE_GUI_BROWSER_E2E=1`, sampling the load as today, in both tests five counted runs below load 4, run on sw-dev and in the CI job. `Targeted`: `go test -race -count=1 -run CookieSetBeforeStop ./internal/browser`. If the CI job stops in an earlier step, the CI proof is pending and the sw-dev run stands alone. The test logs the browser's version. |
| AC-03 | Stand-in test `TestReusableStopSendsNoKeyAndTerminatesThenKills` in `lifecycle_test.go`, with the real time between signals asserted as it is today, and the existing real-browser tests. |
| AC-04 | The age check in the test, a failing case with the constant set to 30 seconds, and the source read in `package.test.ts`. |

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

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-30 | R-1 | spec | `55bee03a5f003d1d57c29d55dd257eeb85fe3a6b` | gpt-6.2-sol | procedural | 4 blocking, 8 should-fix |
| 2026-11-30 | R-2 | spec | `ac8c19407e9438b4fa109a75bec2f82bee27fde9` | gpt-6.2-sol | procedural | 3 blocking, 10 should-fix |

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

## Sources

- [S1: sqlite_persistent_cookie_store.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/net/extras/sqlite/sqlite_persistent_cookie_store.cc): the 30 second commit interval and the delayed commit posted from the first pending change.
- [S2: browser_process_impl.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/chrome/browser/browser_process_impl.cc): what `EndSession` commits.
- [S3: application_lifetime_desktop.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/chrome/browser/lifetime/application_lifetime_desktop.cc): `SessionEnding` and the immediate termination after it.
- [#163](https://github.com/michielvha/vh-adlc/issues/163): the two CI losses, the owner's decisions and the per-trial rows.
