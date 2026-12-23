# Maintenance: CI on pull requests instead of branch pushes

## Definition

Outcome: CI runs on every pull request, on pushes to `main` and by hand, and no longer on each branch push. On a pull
request every job checks out the exact head commit. macOS checks and CodeQL stay on pull requests. The owner chose this on
2026-12-23.

Preserved contract: tags come from the same runs as before, `main` and branches with a `release:preview` PR, and no pull
request run receives a secret or calculates a version. The binary lock PR still merges itself after its CI. A labelled PR
still gets a prerelease for each push.

Task base: `c34d26d9d29e872cd23913607ffbffc8a56a718c`

Affected paths:

- `.github/workflows/ci.yml`, `.github/workflows/lock.yml` and `.github/workflows/preview.yml`
- `cmd/vh-adlc/workflow_test.go` and `tests/vh-adlc/ownership/adoption.test.ts`
- `CONTRIBUTING.md`, `AGENTS.md`, `docs/internal/releasing.md` and this record

Verification inputs: the affected paths, and the shared version workflow at the revision `ci.yml` pins.

Required checks: the two test files pass, and the PR's own CI run passes on the exact head commit without a version job.

Decisions:

- Head commit, not GitHub's merge commit. Records and reviews name the head, and branch pushes tested it too. The merge with
  `main` is tested by the run on `main`, as before.
- No version job on pull requests. Its workflow reads the branch name and commit from the event, which are GitHub's merge
  ref there.
- `preview.yml` also reacts to later pushes, because nothing else starts a branch run any more.
- `lock.yml` waits for the run of the pull request event instead of the push event.
- `seo-evidence.yml` stays as it is. It runs only when its own tool changes.

## Evidence

- Bots: CodeQL's pull request trigger fired on the last lock PR (#440, opened with the release App's token) and on a
  Renovate PR (#449). Both runs carry the PR's head commit. Renovate opened #449 three seconds after its push, so it does not
  wait for a branch run.
- `go test ./cmd/vh-adlc -run Workflow`: 4 pass. `adoption`, `check` and `docs-drift/examples`: 141 pass, 0 fail, on macOS.
  Every `run` script in the three workflows passes `bash -n`.
- Not run: the lock workflow and a labelled PR. The first lock PR and the first preview after the merge show them.

## Known limits

- A pull request that conflicts with `main` gets no run until the conflict is resolved.
- A labelled PR has two CI runs for each push, its own and the one that may tag.

## Reviews

None yet.

## State

Review pending.
