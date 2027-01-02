---
title: "Property-based testing for agent-authored software"
description: "Already have it: the owner accepted selective adoption, and the shared test strategy holds the rule."
verdict: "have"
received: "2026-12-18"
urls:
  - https://ghuntley.com/agony/
follow_ups:
  - docs/internal/analysis/property-based-testing-pilot.md
  - https://github.com/michielvha/stackweaver/issues/1366
anchors:
  - property-based-testing-for-agent-authored-software
  - original-discussion-and-related-articles
  - sources-and-examples-linked-from-loops-of-agony
  - research-and-further-primary-references
  - test-libraries-and-existing-project-standards
  - local-pilot-and-follow-up
---

Received 2026-12-18 as two LinkedIn screenshots. Alexander Opalic (alexop.dev) argues for a future of end-to-end testing and formal verification. Konrad Karkos replies that property-based tests can run at unit level, describes four bugs found after 650 existing tests in his agent-authored product, and recommends test vectors for language ports. His product, test results and the exact LinkedIn URLs are unverified. The reply points directly to Geoffrey Huntley's article below. The preceding Vitest post Karkos mentions could not be located. The original screenshots are retained in the owner's conversation.

### Original discussion and related articles

| Source | Date and relevance |
| --- | --- |
| [Geoffrey Huntley, Automatically verifying software via loops of agony](https://ghuntley.com/agony/) | 2026-12-14. The source shared by Karkos. Proposes domain properties, a property catalogue, generated tests and exploration of failures. |
| [Huntley's announcement on X](https://x.com/GeoffreyHuntley/status/2132282573242224641) and [embedded short link](https://t.co/EVFsYrky9J) | 2026-12-14. URLs recovered from the article; post unavailable independently. |
| [Alexander Opalic, A Modern Quality Pipeline and Testing Strategy for Frontend Projects](https://alexop.dev/posts/modern-frontend-quality-pipeline/) | 2026-04-25. Recommends unit tests for logic, contracts and browser checks for their respective boundaries, explicitly for agent feedback. |
| [Alexander Opalic, What Should a Green Test Prove? Vue Testing with Vitest Browser Mode](https://alexop.dev/posts/what-should-a-green-test-prove-vitest-browser-mode/) | 2026-09-14. Distinguishes the behaviour, accessibility and appearance contracts of components, and the environments needed to observe them. |
| [Opalic's earlier LinkedIn post about fast unit tests and agents](https://www.linkedin.com/posts/alexander-opalic-55464a169_i-think-im-going-to-change-my-opinion-regarding-activity-7414183961943293952-eRX2) | Earlier statement supporting fast unit-level feedback. |
| [Huntley, The answer to AI is engineering](https://ghuntley.com/answer/) | 2026-11-12. Previous article linked by Loops of Agony; discusses verification feedback and local isolated test environments. |

### Sources and examples linked from Loops of Agony

| Source | What it covers |
| --- | --- |
| [Will Wilson, We Won, Now What?](https://www.youtube.com/watch?v=9O6T-iyC4yA) | Talk cited by Huntley. URL recovered; video and transcript could not be retrieved. |
| [Wyatt Benno's formal-methods diagram](https://x.com/wyatt_benno/status/2069107950971482608/photo/1) and [article's image](https://storage.ghost.io/c/06/e5/06e5d12b-0328-469d-a0d0-3a0f0ba34c46/content/images/2026/12/image.png) | Diagram attribution as displayed by the article; original social post not independently verified. |
| [Alperen Keles, Test, Don't (Just) Verify](https://alperenkeles.com/posts/test-dont-verify/) | 2025-12-22. Explains the difficulty of modelling, specifying and proving software, and testing as a way to find counterexamples. |
| [Hillel Wayne, Why Antithesis?](https://antithesis.com/blog/2026/hillel-joins-antithesis/) | 2026-10-30. Formal models and deterministic simulation make different trade-offs between fidelity and breadth of verification. |
| [Logic for Programmers](https://logicforprogrammers.com/) and [Wayne's Practical TLA+](https://www.hillelwayne.com/post/practical-tla/) | The article's book link and Wayne's actual TLA+ book reference. |
| [Huntley's pyramid of backpressure illustration](https://storage.ghost.io/c/06/e5/06e5d12b-0328-469d-a0d0-3a0f0ba34c46/content/images/2026/11/patch-the-planet.029.png) | Diagram accompanying the article's discussion of verification feedback. |
| [Antithesis](https://antithesis.com/) and [Jepsen](https://jepsen.io/) ([library](https://github.com/jepsen-io/jepsen)) | Distributed-system correctness and simulation testing references named in the article. |
| [Hegel](https://hegel.dev/) ([repository](https://github.com/hegeldev/hegel), [agent skill](https://github.com/hegeldev/hegel-skill)) | Multi-language property-based testing using a shared engine. |
| [Bombadil](https://github.com/antithesishq/bombadil) ([documentation](https://antithesishq.github.io/bombadil/), [agent skill directory linked by Huntley](https://github.com/antithesishq/bombadil/tree/main/.agents/skills)) | Browser and terminal UI property testing. The specific skill directory could not be retrieved independently. |
| [Antithesis skills](https://github.com/antithesishq/antithesis-skills) | Research skill that catalogues properties and evidence, plus feature workload and mutation-testing guidance. |
| [Huntley's overalls property catalogue example](https://github.com/ghuntley/overalls/tree/trunk/antithesis/scratchbook) | The actual scratchbook example linked in the article. URL recovered; directory unavailable independently. |
| [Rewind VM](https://rewindvm.dev/) | Deterministic Linux VM execution and replay reference. |

The main adaptation for vh-adlc is to make important domain invariants explicit and give agents executable feedback. A deterministic simulation platform, full-system fault exploration and its tooling remain separate research topics. The article reports the author's experience and recommendations. It does not report a controlled empirical comparison with unit tests.

### Research and further primary references

| Source | Evidence and limitations |
| --- | --- |
| [Claessen and Hughes, QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs](https://research.chalmers.se/en/publication/?id=237427) ([paper](https://www.cs.tufts.edu/comp/150FP/archive/john-hughes/quick.pdf)) | ICFP 2000. Original property-based testing and counterexample-generation approach. |
| [QuickChick](https://github.com/QuickChick/QuickChick) and [Software Foundations](https://softwarefoundations.cis.upenn.edu/) | Referenced by Keles as the companion role of randomized testing in a proof environment. |
| [Ravi and Coblenz, An Empirical Evaluation of Property-Based Testing in Python](https://cseweb.ucsd.edu/~mcoblenz/assets/pdf/OOPSLA_2025_PBT.pdf) | OOPSLA 2025. About 50 times as many killed mutants per property-based test in the studied Python suites; 76% of detected mutations found in the first 20 inputs. The observational study did not establish causation, authoring cost or maintenance cost. |
| [Goldstein et al., Property-Based Testing in Practice](https://andrewhead.info/assets/pdf/pbt-in-practice.pdf) | ICSE 2024. Thirty interviews with experienced Jane Street practitioners. Complex logic and assurance benefit; property selection, generators and judging effectiveness remain challenges. |
| [How We Built Cedar: A Verification-Guided Approach](https://arxiv.org/abs/2407.01688) and [AWS, Lean Into Verified Software Development](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development/) | Referenced by Keles. Comparing a production implementation with a reference is one practical use of generated vectors. |
| [Csmith randomized compiler-testing paper](https://users.cs.utah.edu/~regehr/papers/pldi11-preprint.pdf) and [An Empirical Study on the Correctness of Formally Verified Distributed Systems](https://www.cs.purdue.edu/homes/pfonseca/papers/eurosys2017-dsbugs.pdf) | Research cited by Keles about compiler testing and verified-system assumptions. First PDF unavailable when checked. |
| [Let's Prove Leftpad](https://github.com/hwayne/lets-prove-leftpad) and [Formal methods for the unsafe side of the Force](https://antithesis.com/blog/2026/rust_formal_methods/) | Formal verification examples cited by Wayne. |

### Test libraries and existing project standards

| Source | Applicability |
| --- | --- |
| [Go fuzzing](https://go.dev/doc/security/fuzz/) and [Go fuzzing tutorial](https://go.dev/doc/tutorial/fuzz) | Native fuzz testing and replayable corpus entries. |
| [Rapid](https://pkg.go.dev/pgregory.net/rapid) | Typed generators, shrinking and state-machine testing in Go. |
| [fast-check](https://fast-check.dev/docs/introduction/) and [Vitest integration](https://fast-check.dev/docs/get-started/setting-up-your-test-environment/property-based-testing-with-vitest/) | JavaScript and TypeScript properties, seeds, shrinking and test runner integration. |
| [Vitest, Testing in Practice](https://main.vitest.dev/guide/learn/testing-in-practice) | Official guide includes property-based testing for large input domains. |
| [Shared testing conventions](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/testing.md), [test strategy](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/test-strategy.md), [feature documents](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md) and [frontend testing](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/frontend-testing.md) | Pinned rules for both vh-adlc and Stackweaver: observable behaviour, lowest applicable layer, real integration, failure evidence, test plans and browser verification. |
| [vh-adlc settings reader review](../../specs/settings-reader.md) and [test-value audit](https://github.com/michielvha/vh-adlc/issues/170) | Existing generated-input and differential evidence; cost and mutation measurement framework for adoption. |
| [Stackweaver's existing fuzz-target example](https://github.com/michielvha/stackweaver/blob/a6bb066302cf078e8baa50c9a1b5cd4a27573aef/scripts/zitadel-init/internal/config/config_fuzz_test.go) | Prior art in the adopter; the EnvOrDefault target has no assertion about the returned fallback. |

### Local pilot and follow-up

[Property-based testing pilot](../../internal/analysis/property-based-testing-pilot.md) records the property catalogue, exact source revisions, generated-case results, mutation comparison, the Stackweaver run-view counterexample and reproducibility limits. The proposed adoption is a conditional property-testing rule in the shared test strategy and an evidence question for vh-adlc's existing spec and review procedures. Other domain candidates include workflow lifecycle, data persistence and run orchestration. The owner accepted selective adoption on 2026-12-18. The [shared test strategy](https://github.com/vhco-pro/docs/blob/7fbc708703ad89d01920224c2e0b90952be0bd4c/conventions/test-strategy.md#generated-inputs-and-properties), [feature Test Plan guidance](https://github.com/vhco-pro/docs/blob/7fbc708703ad89d01920224c2e0b90952be0bd4c/conventions/feature-documents.md#test-plan) and [testing evidence guidance](https://github.com/vhco-pro/docs/blob/7fbc708703ad89d01920224c2e0b90952be0bd4c/conventions/testing.md#prove-the-test-catches-the-defect) landed in [vhco-pro/docs pull request 138](https://github.com/vhco-pro/docs/pull/138). Stackweaver’s workstream evaluation is tracked in [its adoption issue](https://github.com/michielvha/stackweaver/issues/1366). The repository and plugin keep their existing docs pin pending the normal pin update.
