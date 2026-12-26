# Maintenance: CI on pull requests instead of branch pushes

## Definition

Outcome: CI runs on every pull request, on pushes to `main` and by hand, and no longer on each branch push. On a pull
request every job checks out the exact head commit. macOS checks and CodeQL stay on pull requests. The owner chose this on
2026-12-23.

Preserved contract: tags come from the same runs as before, `main` and branches with a `release:preview` PR, and no pull
request run receives a secret or calculates a version. The binary lock PR still merges itself after its CI. A labelled PR
still gets a prerelease for each push, apart from the two cases under Known limits.

Task base: `c34d26d9d29e872cd23913607ffbffc8a56a718c`

Affected paths:

- `.github/workflows/ci.yml`, `.github/workflows/lock.yml` and `.github/workflows/preview.yml`
- `scripts/release/pull-request-run.sh` (new) and its test `tests/vh-adlc/pull-request-run.test.ts`
- `cmd/vh-adlc/workflow_test.go` and `tests/vh-adlc/ownership/adoption.test.ts`
- `CONTRIBUTING.md`, `AGENTS.md`, `docs/internal/releasing.md` and this record

Verification inputs: the affected paths, and the shared version workflow at the revision `ci.yml` pins.

Required checks: the three test files pass, and the PR's own CI run passes on the exact head commit without a version job.

Decisions:

- Head commit, not GitHub's merge commit. Records and reviews name the head, and branch pushes tested it too. The merge with
  `main` is tested by the run on `main`, as before.
- No version job on pull requests. Its workflow reads the branch name and commit from the event, which are GitHub's merge
  ref there.
- `preview.yml` also reacts to later pushes, because nothing else starts a branch run any more.
- `lock.yml` waits for the run its own PR started, instead of a push run. The run must be of that PR, this repository and that
  commit, and not older than the PR.
- `seo-evidence.yml` stays as it is. It runs only when its own tool changes.

## Evidence

- Bots: CodeQL's pull request trigger fired on the last lock PR (#440, opened with the release App's token) and on a
  Renovate PR (#449). Both runs carry the PR's head commit. Renovate opened #449 three seconds after its push, so it does not
  wait for a branch run.
- `go test ./cmd/vh-adlc -run Workflow`: 4 pass. `adoption`, `check`, `docs-drift/examples` and `pull-request-run`: 149 pass,
  0 fail, on macOS. The script also finds this PR's own run on GitHub.
  Every `run` script in the three workflows passes `bash -n`.
- PR CI run 51332039839, event `pull_request`, first attempt, on the reviewed head
  `fefba6e10589dabf17c70a325f7d998e1d9fd8d9`: every job passed and `version` was skipped. Each job's log says that it checked
  out that commit. The Linux suite gave 5384 pass, 38 skip, 0 fail. The run on the head that holds this text comes after it.
- Not run: the lock workflow and a labelled PR. The first lock PR and the first preview after the merge show them.

## Known limits

- A pull request that conflicts with `main` gets no run until the conflict is resolved.
- A labelled PR has two CI runs for each push, its own and the one that may tag. A push that leaves it in conflict with
  `main` gets no prerelease, and one that a later push overtakes gets none of its own.
- Marking a draft ready starts no run. The checks on its head commit count.

## Reviews

### R-1

Target: `fefba6e10589dabf17c70a325f7d998e1d9fd8d9`, run by the workstream orchestrator through Copilot.
Model: `gpt-6.2-sol`. Isolation: procedural. A private clone, left unchanged; 29 commands.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: Preview releases on later pushes  
EVIDENCE: `.github/workflows/preview.yml:5–7,18–22` dispatches CI by branch name on `synchronize`. A conflicting PR does not deliver that workflow run, so a push that previously could produce a preview now cannot. If another push advances the branch before dispatch, the dispatch can also test the newer commit instead of the commit that triggered it. Both cases contradict the per-push preview promise in `docs/internal/maintenance/ci-on-pull-requests.md:9–11`.  
PROPOSAL: Preserve previews with a trigger that can identify the intended commit without running untrusted PR code with privileges, or obtain approval to narrow the contract and document which pushes can be skipped.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: Binary lock PR CI wait  
EVIDENCE: `.github/workflows/lock.yml:69–74` takes the first CI run matching the event, branch name and SHA. It does not match the created PR, head repository or creation time. An earlier PR from the same head to another base can satisfy the lookup before the new run appears. `gh pr checks` does not bind the selected run to the new PR, and `--match-head-commit` at line 94 only checks the commit being merged.  
PROPOSAL: Match a CI run to the created PR, its head repository and SHA, and reject runs that predate the PR. Test that an older matching branch-and-SHA run is ignored.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: Draft PR marked ready  
EVIDENCE: `.github/workflows/ci.yml:5–9` uses the default PR activity types: `opened`, `synchronize`, and `reopened`. Those runs pin the event's head SHA, but `ready_for_review` starts no fresh run, even if the draft's earlier run never completed.  
PROPOSAL: Add `ready_for_review` to the explicit activity list if marking a draft ready must start CI. Otherwise document that marking it ready relies on the existing head check.

FINDING: F-04  
KIND: factual  
SEVERITY: blocking  
WHERE: Required exact-head verification  
EVIDENCE: `docs/internal/maintenance/ci-on-pull-requests.md:21–23,35–42` requires a successful CI run for the reviewed head with versioning skipped. It records earlier CodeQL runs but identifies no qualifying CI run. The pinned reusable workflow source was unavailable locally, and the independent Go command stopped before running tests because its dependency was unavailable offline.  
PROPOSAL: Keep maintenance pending until the required tests and a run on the reviewed PR head are observed. Record the run ID, head SHA and skipped version job, and verify the pinned version workflow.

FINDING: F-05  
KIND: factual  
SEVERITY: nit  
WHERE: CI and release instructions  
EVIDENCE: `AGENTS.md:42–44` says the checker runs on PRs and `main` “only” and that a branch needs a draft PR. `.github/workflows/ci.yml:9` also permits manual dispatch. `docs/internal/releasing.md:15–19` says passing checks on `main` call GitVersion, but `.github/workflows/ci.yml:226–231` also requires a product change. The conflicting-PR limit itself is clearly stated in `CONTRIBUTING.md:86–88`.  
PROPOSAL: Distinguish automatic runs from manual runs, and state the product-change gate in the release instructions.
```

- F-01: the promise is narrowed and the two cases are documented.
- F-02: fixed with a script of its own, with tests.
- F-03: documented. The event is left out, because it would run the whole suite twice on one commit.
- F-04: the run on that target has finished since and is recorded under Evidence.
- F-05: applied.

The orchestrator compares the changes since that target with these points instead of asking for a second round.

## State

Review complete at R-1, apart from the comparison above. PR CI on the final head decides.
