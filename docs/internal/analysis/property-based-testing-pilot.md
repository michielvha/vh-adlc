---
title: Property-based testing pilot
type: analysis
issue: null
---

# Property-based testing pilot

Measured on 2026-12-18. The question is whether adding generated property checks gives vh-adlc and Stackweaver enough additional defect detection to justify adopting the technique in the shared test strategy. The [research source index](../../research/sources.md#property-based-testing-for-agent-authored-software) records the owner's LinkedIn screenshots, the article cited in the reply, the article's other sources, empirical studies and tools. The conclusions below come from primary sources read and experiments run in this investigation.

## Verdict

Adopt property-based testing selectively. The three selected components had 12 sampled logic mutations. Their existing example tests caught six. The new property checks caught all 12 with the full bounded input sets, 11 with 20 inputs and seven with one input. Four of the six mutations missed by the old examples were caught by a single new input with the stronger assertions. The other two required more exploration of the input domain in this trial. Existing examples still caught boundary failures that the first 20 generated inputs missed.

A separate generated test and a deterministic replay confirmed a discrepancy in Stackweaver's sliced Ansible run model. A host seen only in the recap disappears from the merged host list, despite remaining in the recap and the slice's host count. The frequency and visible effect on a deployed run viewer have yet to be established.

Preserve the current test-layer, regression and real-integration rules. Add guidance for a property catalogue and bounded generated checks within the existing Test Plan and review. For a small finite domain, choose exhaustive checking when it is cheaper to maintain. Measure further adoption under the existing [test-value audit](https://github.com/michielvha/vh-adlc/issues/170).

## Source revisions and execution environment

- vh-adlc: [010daad5ac25c915c9cc8e707fe2084ce47543f4](https://github.com/michielvha/vh-adlc/commit/010daad5ac25c915c9cc8e707fe2084ce47543f4), the locally cached `origin/main`. The settings package and doc package baseline ran with Go 1.27.4, satisfying the repository's Go 1.27.2 directive.
- Stackweaver: [a6bb066302cf078e8baa50c9a1b5cd4a27573aef](https://github.com/michielvha/stackweaver/commit/a6bb066302cf078e8baa50c9a1b5cd4a27573aef), the locally cached `origin/main`. TypeScript source ran with Bun 1.4.5, fast-check 4.9.0, pure-rand 8.4.2, React 19.3.1 and cached lucide-react 1.84.0. The project's lockfile pins lucide-react 1.91.0 and Vitest 5.0.5. The two existing Vitest files were run under Bun by changing only their test-runner imports in the temporary copy. These results establish pure logic behaviour in this environment. A lockfile-identical CI run remains outstanding.
- The Stackweaver Go module requests Go 1.27.5. Its toolchain was unavailable in the local cache, and the offline `go test` attempt failed at toolchain acquisition before running tests. This investigation therefore covers Stackweaver frontend domain logic. The backend repository's run-state and workspace-persistence integration tests are a follow-up when the pinned environment is available.
- The vh-adlc `knowledge --offline` command on its built binary reported the repository pin `bde4301e1da4e73f3fb564a1323dcaa6310819f0`, rules schema 1 and feature root `docs/specs/`. The exact [testing](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/testing.md), [test strategy](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/test-strategy.md), [feature documents](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md) and [documentation](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/documentation.md) pages were inspected. Live GitHub fetch from the local CLI failed DNS resolution, so the recorded project commits are cached refs. No current-upstream claim is made.

All experiments ran in isolated archives of the recorded commits. Mutations were applied one at a time to the relevant serialization or display function, and each modified source file was restored byte-for-byte to its original Git content. The original source trees were never modified. The experiment is local and report-only. No production service, cloud credential, hosted paid test or infrastructure execution was involved.

## Property catalogue and executable outcomes

| Property | Entry point and oracle | Results |
| --- | --- | --- |
| A JSON-compatible settings object preserves structure, signed integers, booleans, null, strings including ordinary whitespace, and list order and multiplicity. | `settings.Command` through the existing report decoder. The generated object is the expected result and Go JSON encoding supplies the input. | 500 deterministic generated objects passed in 10 ms in the measured small test. Native Go fuzzing over the same property ran 330,235 executions in 10.1 s, with six initial seeds and no observed failure. |
| JSON-compatible settings vectors preserve their values when read by the built Go CLI. | `settings read --stdin`, comparing emitted `data.value` with independent JavaScript `JSON.parse`. | 128 fast-check-generated inputs passed in 453 ms through child processes. This is a useful cross-language contract example with a medium-layer execution cost. |
| A merged slice view preserves each host, distinct task identity, result, job provenance, totals, timestamps and stream order. | `buildRunModel` followed by `mergeSlices`. The expected values come from the generated task, host and result records. | 300 scenarios passed in 36.22 ms. A separate 20-case run took 5.76 ms. The generated scenarios varied slice count, hosts, repeated task names, distinct paths, and statuses. Reversing input order preserved the output. |
| A stored whole-second timeout within 0 to 86400 survives displaying and saving. | `minutesText` and `parseTimeoutMinutes`. The expected value is the original stored whole second. | 1000 fast-check inputs passed in 2.39 ms. All 86,401 possible values also passed in 13.27 ms. |
| Every host in a source run model remains visible in the merged slice view, including hosts supplied by a recap. | Real event adapter and merger. Expected host inventory from the generated event records, checked against the adapter before merging. | Failed on the first generated scenario; fast-check shrank five times. Seed `20261218`, path `0:0:0:0:0:0`. A simple replay reproduced the discrepancy on unmodified production code. |

Before adding the generated tests, `go test -count=1 -json ./internal/settings ./internal/doc` passed with 174 settings and 102 document test/subtest pass records. Under Bun, the eight existing slice tests and seven existing timeout tests passed. These were the baseline example suites used for the mutation comparison, with the Go document tests providing an unaffected baseline only.

## Existing defect candidate: recap-only host in a sliced Ansible run

The accepted source model documents `hosts` as every host seen. The real adapter adds hosts both when it processes task results and when it processes recap statistics. The merge's output host inventory comes from the source result maps. A host with recap data and no individual task result is consequently missing from that output inventory.

The retained [deterministic replay result](../../../tests/vh-adlc/evidence/property-based-testing-pilot/recap-replay.json) is from a synthetic play, one ordinary task result and a recap describing both hosts. It shows the source adapter returning two hosts, the merged host list returning one, the merged recap describing two, and the breakdown counting two. The replay exits 1 on the unchanged code. See [`adapter.ts`](https://github.com/michielvha/stackweaver/blob/a6bb066302cf078e8baa50c9a1b5cd4a27573aef/frontend/src/pages/Ansible/run-viewer/adapter.ts), [`slices.ts`](https://github.com/michielvha/stackweaver/blob/a6bb066302cf078e8baa50c9a1b5cd4a27573aef/frontend/src/pages/Ansible/run-viewer/slices.ts) and [`model.ts`](https://github.com/michielvha/stackweaver/blob/a6bb066302cf078e8baa50c9a1b5cd4a27573aef/frontend/src/pages/Ansible/run-viewer/model.ts).

The harm is incomplete information for a user inspecting a sliced job if stored events contain a recap-only host. It persists on recomputation of that model. The adapter explicitly supports recap-derived hosts, but this run did not observe a real runner emitting this exact combination or inspect it in a browser. The next step is a product-level fixture or captured event replay through the supported run-viewer path and an ordinary regression test. A small correction to the host inventory merge is the likely fix if the product behaviour is confirmed. No new subsystem is needed.

## Sampled mutation comparison

The same isolated mutants were checked under the existing examples, an initial generated input using the new assertion, the first 20 generated inputs, and the full bounded property test. A kill means an actual test assertion failed on the mutant. The unchanged-code controls passed. The exploratory recap-only property is excluded from the mutation comparison because its unchanged-code control fails. All 39 nonzero test-command exits in the comparison were inspected as assertion failures.

| Sampled mutation | Existing | One | 20 | Full |
| --- | --- | --- | --- | --- |
| Settings: use null for an empty list | caught | missed | caught | caught |
| Settings: reverse a list | caught | caught | caught | caught |
| Settings: omit list items beyond the third | missed | caught | caught | caught |
| Settings: trim an ordinary quoted string | missed | caught | caught | caught |
| Slice viewer: merge different paths by task name | missed | caught | caught | caught |
| Slice viewer: omit the source job from a display result | missed | caught | caught | caught |
| Slice viewer: display changed as worse than unreachable | missed | missed | caught | caught |
| Slice viewer: overwrite totals instead of adding them | caught | caught | caught | caught |
| Slice viewer: merge only the first two slices | missed | missed | caught | caught |
| Timeout: round down on conversion | caught | missed | caught | caught |
| Timeout: show one decimal place | caught | caught | caught | caught |
| Timeout: exclude exactly 24 hours | caught | missed | missed | caught |
| **Total** | **6/12** | **7/12** | **11/12** | **12/12** |

All three timeout mutations also failed the exhaustive 86,401-value check. For this bounded integer domain, exhaustive checking is a simple choice and assures coverage of every stored value in the tested range.

The mutation sample was deliberately small and hand-selected from the same functions. Authored properties target their contracts, and the author knew the existing tests. The results are illustrative, rather than a random mutation score for either repository. Two new settings cases are guaranteed by the generator, and two new slice checks were already exposed by the first generated input. Their incremental detection cannot be assigned uniquely to random generation. New assertions and scenarios explain part of the improvement. The remaining two newly caught mutants appeared only after examining more than the first scenario. The input-count comparison therefore supports both selecting stronger properties and exploring their domains.

The test bodies below a second add little local feedback cost. The 10-second native fuzz run and cross-language process loop have a different budget. Wall timings include runner startup and were taken on one Mac using a warmed build cache. They cannot establish CI-hardware budgets or authoring cost. The raw per-run wall measurements are in [mutation-results.json](../../../tests/vh-adlc/evidence/property-based-testing-pilot/mutation-results.json). The selected control and assertion output is retained in [mutation-observations.txt](../../../tests/vh-adlc/evidence/property-based-testing-pilot/mutation-observations.txt).

## Proposed adoption

The harm is that spec-driven agents can produce many examples while omitting meaningful combinations and cross-input invariants. Those omissions can survive a passing example suite. Conversely, requiring generated tests without a property worth checking can add setup and maintenance cost without improving coverage. The simplest alternative is to add or extend example tables and use the existing fail-before-fix rule. In small finite domains exhaustive examples can cover the contract completely. In larger or combinatorial domains a generated property makes the test more concise and exposes more cases per run. This trial supports a conditional documentation and review rule, using existing test runners and budgets, with no additional workflow gate or automatic service.

Proposed shared test strategy wording:

> For behaviour that must hold across a wide or combinatorial input domain, consider a property-based test or an exhaustive check of a bounded domain. State the invariant and the independent source of the expected result. Include valid boundaries and varied inputs, bound runtime, and preserve a failing input or seed for replay. A passing generated test is evidence for its explored inputs. Keep the representative examples and real higher-layer checks needed for their distinct behaviour. Verify a meaningful property against a broken implementation when it is introduced as a regression or guard.

For vh-adlc, reference important properties in the existing Test Plan and assess their oracle, input diversity, reproducibility and cost during review. A generated-input rule can be added to the existing test-value audit so an agent proposes a change when it finds a measurable coverage gap. No property-count or generated-input quota is necessary.

For Stackweaver, start with run display, transformations and parsers, and retain the generated fixture and fixed replay. Expand to run lifecycle and workspace persistence when the pinned Go environment is available. Model stateful sequences in the relevant real integration layer where they require persistence. Keep exhaustive cases for small domains such as the tested timeout. A suitable later pilot would compare stateful generated checks with the existing Postgres integration tests and record execution time, distinct defects found and reproducible failures.

Go native fuzzing and fast-check are demonstrated in this pilot. Rapid, Hegel, Bombadil, deterministic simulation and formal verification were reviewed as references in the source index and remain tool-specific evaluation candidates. The experiment establishes the value of the property technique on selected domains; a separate comparative trial would be needed to choose a common engine or justify a simulation service.

## Retained evidence and replay

The files in [property-based-testing-pilot evidence](../../../tests/vh-adlc/evidence/property-based-testing-pilot/) use `.txt` suffixes for experimental sources so the normal test suite does not collect them. The mutation runner expects a disposable directory containing `vh-adlc/`, `stackweaver/frontend/` and `go-cache/`. The baseline and mutation commands are embedded in its source. Use the exact source revisions above and copy the experimental tests to these locations:

| Evidence file | Name inside disposable tree |
| --- | --- |
| [settings.go.txt](../../../tests/vh-adlc/evidence/property-based-testing-pilot/settings.go.txt) | `vh-adlc/internal/settings/property_pilot_test.go` |
| [run-timeout.ts.txt](../../../tests/vh-adlc/evidence/property-based-testing-pilot/run-timeout.ts.txt) | `stackweaver/frontend/src/lib/runTimeout.property_pilot.test.ts` |
| [run-slices.ts.txt](../../../tests/vh-adlc/evidence/property-based-testing-pilot/run-slices.ts.txt) | `stackweaver/frontend/src/pages/Ansible/run-viewer/slices.property_pilot.test.ts` |
| [recap-replay.ts.txt](../../../tests/vh-adlc/evidence/property-based-testing-pilot/recap-replay.ts.txt) | `stackweaver/frontend/src/pages/Ansible/run-viewer/recap-pilot-replay.ts` |
| [cross-language.ts.txt](../../../tests/vh-adlc/evidence/property-based-testing-pilot/cross-language.ts.txt) | `stackweaver/frontend/vh-portability.property_pilot.test.ts` |
| [mutation-pilot.py.txt](../../../tests/vh-adlc/evidence/property-based-testing-pilot/mutation-pilot.py.txt) | `mutation_pilot.py`, at the temporary directory's root |

The cross-language test uses `PILOT_VH_ADLC_BIN` to point to a built binary. The property test source uses fixed seeds. The retained [Go fuzz output](../../../tests/vh-adlc/evidence/property-based-testing-pilot/go-fuzz.txt), [fast-check output](../../../tests/vh-adlc/evidence/property-based-testing-pilot/fast-check-results.txt), [cross-language output](../../../tests/vh-adlc/evidence/property-based-testing-pilot/cross-language-results.txt) and deterministic replay record are the observations from this session. The source index preserves attribution separately from the execution evidence.

The prose follows [humanize-prose.md](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/guides/humanize-prose.md) at the resolved repository pin.

## Adoption (2026-12-18)

The owner approved the adoption recommendation, the research record and the vh-adlc tests. The shared documentation change merged in [vhco-pro/docs pull request 138](https://github.com/vhco-pro/docs/pull/138) at [7fbc708703ad89d01920224c2e0b90952be0bd4c](https://github.com/vhco-pro/docs/commit/7fbc708703ad89d01920224c2e0b90952be0bd4c). The existing Test Plan format and review gates are preserved. The test strategy, testing evidence and feature-document guidance now describe how to select and assess properties. The regular docs-pin update will make those pages active for pinned consumers. Stackweaver's real-stack evaluation and the run-view discrepancy are assigned to [its workstream issue](https://github.com/michielvha/stackweaver/issues/1366).

The vh-adlc delivery starts from current main [6bbfd9921d49acfc86eb7e8ffa85d2f2c2ad2539](https://github.com/michielvha/vh-adlc/commit/6bbfd9921d49acfc86eb7e8ffa85d2f2c2ad2539). Permanent small tests are `TestSettingsJSONRoundTrip`, `FuzzSettingsJSONRoundTrip` (seed corpus) and `TestGeneratedTestPlanIDs`. The latter generates 64 feature-document Test Plans with varied ordering, grouped IDs and repeated references, then checks the parser returns the original unique IDs in first-appearance order. The three tests passed on the actual repository checkout using Go 1.27.4. The settings property also caught two sampled logic mutations that the existing settings suite missed, and the plan property caught a display-order mutation that the existing document suite missed. The mutations were run via temporary Go overlays, leaving the source tree unchanged.

An active 10-second run of the permanent native Go fuzz target passed 332,330 executions with six starting seeds and 93 new interesting coverage inputs. A local `go vet ./...`, golangci-lint v2.15.0, and `go mod tidy -diff` passed. The full local Go test run encountered the existing Linux-only cleanup command checks and local socket restrictions on macOS. The changed packages passed. Hosted Linux CI will provide the full-suite result. The audit follow-up links this trial in [test-value-audit.md](test-value-audit.md).
