# Maintenance for retained recovery test cost

## Definition

Outcome requested by [issue #230](https://github.com/michielvha/vh-adlc/issues/230). Keep the existing proof for read-only restoration of completed work while another operation holds the lease and reduce duplicate installed-fixture work.

Preserved contract. The original operation is reconstructed from its retained receipt, the journal remains observation-only, no publication is replayed, and a competing lease and the existing refs are preserved. The installed transport continues to exercise completed and never-dispatched recovery and the future-schema foreign lease.

Task base is `010daad5ac25c915c9cc8e707fe2084ce47543f4`. Its docs-drift code and tests match `1d02f664c388ef801616d943b11c895cf6b0f40f`.

Affected paths are `tests/vh-adlc/docs-drift/recovery.test.ts`, `tests/vh-adlc/docs-drift/trial-publication.test.ts` and this record. Verification inputs are the docs-drift recovery, trial transport, trial recovery, journal, fixture and publication code, the owned process and installed test fixtures, and the locked binary used by the tests.

Proposed change. Move the readable-foreign-lease variant to the existing focused recovery check. Its two cases cover the lease arriving before and after the original plan is inspected. Strengthen that check to cover the observation-only journal, attempted effects and exact refs. Keep the installed recovery check for the other three variants.

Required checks. Confirm the old installed and retained focused tests reject the same two mutations. Verify the lower test and the three remaining installed recovery branches pass, the recovery suite passes, and Git diff checks are clean. Record observed same-host timings.

## Evidence

- On the same Fedora host and public base with Bun 1.4.3, the unchanged lower-level test passed in 2.52 seconds and the old installed readable-foreign-lease variant passed in 27.63 seconds.
- The old installed variant rejected both disposable mutations: treating a readable foreign lease as unavailable and treating it as owned. Both caused the restore command to return 2 instead of 0. The installed mutation cases took 26.85 and 27.57 seconds.
- The strengthened focused test caught the same two mutations on macOS, with unexpected pending outcome and incorrectly reported lease ownership respectively. Restoring original code gave a pass with 20 assertions in 4.33 seconds. The changed test itself passed locally in 4.38 seconds.
- The real trial reader was also tested with a foreign future-schema object absent from its local object store. It fetched the exact object from its synthetic origin, preserved refs and checked all object identities and bytes. A mutation omitting the fetch failed, and the restored source passed.
- The first Fedora full-file run used Bun's default five-second timeout and passed 81 tests, with two untouched policy-drift cases timing out. The same candidate passed all 83 tests and 433 assertions in 55.56 seconds with the repository's 60-second test timeout. The three retained installed recovery cases then passed all 64 assertions in 79.12 seconds, including the future-schema and never-dispatched controls. They ran with the same CI timeout on Bun 1.4.3.
- Fedora source blob checks matched the local test files at `1cd91431900026331cf42e4117d09cd7540644b0` and `fef4cd1fbd0a59e2ad5554b7eebe0fa0bcda82b3`. The old installed mutation logs are under `/var/tmp/vh-230-valid-foreign.pHJZcTkW`; the candidate logs are under `/var/tmp/vh-230-candidate.LyHEUCwe`. Local changed-source diff checks passed.

## Reviews

Independent native Codex review of `39278d1323c8e5232fe616d7c0ff3d3deb7c6e51` (engineering docs revision `bde4301e1da4e73f3fb564a1323dcaa6310819f0`), in a fresh read-only context.

```text
MODEL: unknown

NO FINDINGS
```

The reviewer independently ran `bun test tests/vh-adlc/docs-drift/recovery.test.ts --timeout 60000 --test-name-pattern 'a completed retained operation can be reconstructed read-only while another plan holds the lease'` on the exact candidate (1 pass, 20 assertions, 4.32 seconds on Bun 1.4.5). The reviewer checked the actual old and changed mutation logs, the retained Linux suite logs and exact source hashes, and the locked Linux binary hash. The full recovery file command was `bun test tests/vh-adlc/docs-drift/recovery.test.ts --timeout 60000`. The local mutation logs are under `/private/tmp/vh-230-valid-foreign.sa3dmBFX`; the installed transport fetch probe is under `/private/tmp/vh-230-reader-probe.eXu06VWA`. The reviewed source and index were unchanged by review. The reviewer did not repeat the expensive Fedora suite.

## State

Local maintenance complete. Publication and hosted CI remain pending; this narrow repair does not close the broader per-journey test budget investigation in #230.
