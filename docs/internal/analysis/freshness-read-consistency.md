---
issue: https://github.com/michielvha/vh-adlc/issues/430
---

# Analysis: two small read problems in vh-adlc fresh

Measured on 2026-12-22 at `65f3deff`, with binary 0.70.0 and Git 2.56.0. The reviews of
[#421](https://github.com/michielvha/vh-adlc/pull/421) raised both. Neither comes from that change, and neither was
found to give a wrong review verdict.

## The reported default-branch commit can differ from the one compared

`Compute` in `internal/fresh/fresh.go` resolves the default branch twice. `defaultBranch` reads the ref to fill
`remote_sha` or `local_sha` in the output. `Compute` then resolves the same ref again for the comparisons. If a fetch
in another process moves the ref between the two reads, the output names the old commit while both reviews were
compared with the new one. This comes from reading the code; I did not reproduce the race.

- **Harm:** someone checking a verdict by hand starts from the wrong commit. The next run corrects it.
- **Without a code change:** run `fresh` again.
- **Fix:** resolve the ref once and use that commit in both places. This is smaller than documenting the race.

## fresh can fetch in a partial clone

`docs/reference/cli.md` says that the binary never fetches. In a `--filter=blob:none` clone of this repository, one
`fresh` call on `docs/specs/merge-aware-freshness.md` ran `git-upload-pack` twice, counted with a wrapper set in
`remote.origin.uploadpack`. The likely calls are the `git show` reads in `state` and `declaration`, which read the
document and `.vh-adlc/fresh.yaml` at the reviewed commit. Git downloads a missing file version by itself. The merge
comparison added in #421 sets `GIT_NO_LAZY_FETCH` and does not fetch.

- **Harm:** a read-only check uses the network and the remote's credentials, or waits when the remote is slow. Only
  partial clones are affected.
- **Without a code change:** say in `cli.md` that Git may download missing file versions in a partial clone.
- **Fix:** forbidding the fetch everywhere would make `fresh` unable to read the reviewed document in such a clone,
  so it would call the review stale. The documentation change is the better answer.

## Verdict

Act now, as one small change: resolve the default branch once, and correct the sentence in `cli.md`. Nothing waits
for it.
