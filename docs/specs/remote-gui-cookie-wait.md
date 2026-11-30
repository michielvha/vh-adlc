---
status: draft
status_description: "Written after the owner chose a longer wait for #163; not yet reviewed. One question for the owner is open."
issue: https://github.com/michielvha/vh-adlc/issues/163
goal: "A sign-in finished at least 35 seconds before a reusable profile session is stopped is there in the next session, and the README, the skill and the test say the same number."
covers:
  - plugins/remote-gui/README.md
  - tests/remote-gui/package.test.ts
  - plugins/remote-gui/skills/remote-gui/SKILL.md
  - plugins/remote-gui/internal/browser/browser_test.go
---

# Plan: A longer wait before a remote-gui stop

Raise the wait that remote-gui promises before a stop keeps a cookie from 30 to 35 seconds, and say plainly that a sign-in in the last 35 seconds can be lost.

## Context

### Owner summary

remote-gui can keep a named browser profile between sessions. [Reusable profiles](remote-gui-reusable-profiles.md) promises that a cookie set 30 seconds before `stop` is there in the next session, on a host with a load below 4 (its AC-02 and AC-16). That feature is complete, so its promise can't be amended in place and this document carries the change.

The 30 seconds sits exactly on Chromium's own timer: Chromium writes a new cookie to disk 30 seconds after the first pending change. A stop at 30 seconds races that write. CI lost such a cookie twice, at loads 1.04 and 0.45 (#163).

On 2026-11-30 the owner chose to keep how remote-gui stops Chromium and to make the promised wait longer. Sending SIGINT first was the other option. It kept a cookie set one second before in 42 of 42 runs on ordinary pages. On a page with a leave prompt that is not yet open, Chromium did not exit, the SIGTERM that followed did nothing and it had to be killed, so that option was withdrawn.

This plan changes a number and the words around it: README, skill, a package test and two real-browser tests. The stop itself is unchanged. The new number is 35 seconds. With the real test and the product's own stop, the cookie was kept in 30 of 30 runs at 35 seconds, all below load 4. Nothing was measured at 40 seconds or on a loaded host. A loaded host stays best effort, as now.

What stays true and gets stated: a sign-in finished in the last 35 seconds before a stop can be lost, and remote-gui does not tell you when that happened.

Open: how the two old criteria are marked as superseded, in Q1. Accepting this document authorises the README, skill and test changes in their own PR. It does not authorise a merge or a release.

### Background

Harm: a person signs in to a provider in a reusable profile, stops the session within about half a minute and has to sign in again, often with MFA. It affects anyone who stops early; the CI evidence is two lost cookies in the runs read for #163. It heals with another sign-in. It also turns the remote-gui CI job red when the cookie is lost at 30 seconds (#163 and #188). The simplest alternative without machinery is words alone: tell people to wait 35 seconds. This plan is that alternative, plus the test wait that matches it. It adds no code to the product. A change that makes the stop itself save cookies was considered and is out of scope.

The current text: the README says a cookie written up to about half a minute before the stop may be lost and to wait about half a minute (`plugins/remote-gui/README.md:116`). The skill says the same (`plugins/remote-gui/skills/remote-gui/SKILL.md:65`). `TestRealReusableProfileCookieSetBeforeStop` sleeps 30 seconds (`plugins/remote-gui/internal/browser/browser_test.go:1181`), and the `stop` case of `TestRealReusableProfileAcrossSessions` waits 31 seconds after its cookie (`:928`); the `expiry` case uses a 40 second session (`:901`).

Why 30 seconds is on the edge, read in Chromium's source at tag 158.0.8127.36 ([S1](#sources), [S2](#sources), [S3](#sources)):

- A cookie change posts one delayed commit at 30 seconds from the first pending change, or a commit at 512 pending changes (`SQLitePersistentCookieStore::Backend::BatchOperation`).
- On SIGTERM, `chrome::SessionEnding()` runs. `BrowserProcessImpl::EndSession()` commits preferences and Local State, and the process then ends with `TerminateCurrentProcessImmediately`. I found no cookie flush in it.

Measured on sw-dev (Linux, 20 CPUs) with Chrome 158.0.8127.88. CI ran 158.0.8127.36. "Lost" counts runs in which the cookie was missing when Chromium's cookie database was read after exit.

| What ran | Wait after the page loaded | Lost |
| --- | --- | --- |
| SIGTERM, the product's launch flags | 1 s | 22 of 22 |
| SIGTERM | 29.5 s | 12 of 12 |
| SIGTERM | 30 s | 1 of 42 |
| SIGTERM | 30.5 to 32 s | 0 of 51 (26 at load below 4) |
| The real test and the product's stop | 35 s | 0 of 30 (all below load 4) |

Limits of those numbers: the SIGTERM rows used one script with the product's flags, and 63 of their 127 runs were below load 4. The one loss at 30 seconds was at load 4 or above. The loss below load 4 is known only from the two CI failures. The 35 second runs had loads up to 3.47 in one run and at most 2.43 in the other 29. The real test was not run at 30 seconds on this host as a control.

The margin is a judgement. 35 seconds is 5 seconds beyond the timer and 3 seconds beyond the longest wait I measured without a loss in the script. Only the real test at 35 seconds supports it directly.

## Scope

In scope:

- The promised wait becomes 35 seconds in the README and skill, with the loss window stated.
- `TestRealReusableProfileCookieSetBeforeStop` waits 35 seconds and keeps its rule of ten counted runs below load 4.
- `tests/remote-gui/package.test.ts` checks the README and skill text.
- `TestRealReusableProfileAcrossSessions` waits long enough in its `stop` case for the new number and gives its `expiry` case a session that outlives it.

Out of scope:

- How remote-gui stops Chromium. SIGTERM then SIGKILL after two seconds stays as it is.
- Saving cookies at stop, sending SIGINT, and any signal to the person that a cookie was lost.
- Loss on a host at load 4 or above, which stays best effort.
- Chromium versions other than the ones named in Background.
- The status and history of remote-gui-reusable-profiles.md, except as Q1 decides.

## Design

The number lives in four places today: README, skill and the two tests' waits. Each changes in the same commit. The tests compute from one constant in `browser_test.go`, so the wait and its failure message can't drift apart. README and skill are prose and carry the number in words.

README and skill state three things: wait at least 35 seconds after signing in before stopping; a sign-in finished later than that can be lost; on a host with a load of 4 or more even a cookie older than that can be lost. They don't explain Chromium's timer.

The `expiry` session in `TestRealReusableProfileAcrossSessions` is 40 seconds. A cookie is set only after the start and the handoff, so the session must last longer than 35 seconds after the cookie. It becomes 60 seconds, which leaves margin on a slow host. The test's own wait for `stopped` is raised with it.

No state, concurrency, upgrade or rollback changes: the product's behaviour and its files don't change. An older installed version keeps its README and skill text.

The test stays a Large test under the test strategy's layers, because it needs a real browser. The test chains ten to twenty sessions and each waits 5 seconds longer, so the CI job grows by about 50 to 100 seconds. Its budget is the one it has today.

## Acceptance Criteria

- [ ] AC-01: The README and the skill say to wait at least 35 seconds after a sign-in before stopping, say that a sign-in finished later can be lost, and say that a host with a load average of 4 or more is best effort. Neither says 30 seconds or half a minute.
- [ ] AC-02: A persistent cookie set at least 35 seconds before `stop` is present in the next session on the same profile, in every run on a host whose one-minute load average stays below 4. The stop still sends SIGTERM and, two seconds later, SIGKILL.
- [ ] AC-03: The two real-browser tests wait at least 35 seconds after setting the cookie before they expect it to survive a stop, and no test waits 30 seconds for that.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/remote-gui/package.test.ts` asserts both texts contain "35 seconds" and the loss sentence, and contain neither "half a minute" nor "30 seconds". Must pass: the new sentence. Must fail: each old sentence put back. Review compares the prose with the Design. |
| AC-02 | `TestRealReusableProfileCookieSetBeforeStop` with `REMOTE_GUI_BROWSER_E2E=1`, sampling the load as today, ten counted runs below load 4 on the CI job and on sw-dev. A unit check of the stop order is unchanged and stays in `lifecycle_test.go`. |
| AC-03 | The two tests read the wait from one constant of at least 35 seconds; review of the diff, and both tests run in CI. |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: How should the old feature show that its AC-02 and AC-16 no longer state the promise?

**Recommendation:** A. A line in the old document's Context that names this document, because the standard marks whole features superseded and has no per-criterion mark.

| Option | You get | It costs |
| --- | --- | --- |
| **A. A pointer in the old Context** | A reader of the old document finds the new number; its criteria stay as the history they are. | The old criteria still read as met with 30 seconds, next to the pointer. |
| **B. Mark the whole old document superseded** | One clear replacement. | The old feature is still the source for everything except this number, so a reader would lose it as the current plan. |

**Why this is yours:** it decides how a completed feature's promise is read later, and only the owner sets `superseded`.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-30 | R-1 | spec | `55bee03a5f003d1d57c29d55dd257eeb85fe3a6b` | gpt-6.2-sol | procedural | 4 blocking, 8 should-fix |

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

## Sources

- [S1: sqlite_persistent_cookie_store.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/net/extras/sqlite/sqlite_persistent_cookie_store.cc): the 30 second commit interval and the delayed commit posted from the first pending change.
- [S2: browser_process_impl.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/chrome/browser/browser_process_impl.cc): what `EndSession` commits.
- [S3: application_lifetime_desktop.cc at 158.0.8127.36](https://raw.githubusercontent.com/chromium/chromium/158.0.8127.36/chrome/browser/lifetime/application_lifetime_desktop.cc): `SessionEnding` and the immediate termination after it.
- [#163](https://github.com/michielvha/vh-adlc/issues/163): the two CI losses and the owner's decisions.
