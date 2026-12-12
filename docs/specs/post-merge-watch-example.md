---
status: draft
status_description: "Draft for spec review and owner acceptance."
issue: https://github.com/michielvha/vh-adlc/issues/295
goal: "An adopter can prove every required check ran for the intended merge before its post-merge watch reports delivery."
covers:
  - docs/user-guides/workflows.md
  - plugins/vh-adlc/examples/post-merge-watch/
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/scripts/loop/delivery.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - tests/vh-adlc/loop/delivery.test.ts
---

# Plan: Show how to verify every required check after a merge

## Context

### Owner summary

Give adopters a runnable example for `post_merge_watch`. A green workflow can contain a skipped job or cover only one of several release paths. The example declares which named results it needs for a merge, looks for evidence at that exact SHA, and exits nonzero when a required result is missing, ambiguous or unsuccessful. A real repository can use its own checks for packaging, a deployed revision or a live smoke test.

The example runs offline with synthetic evidence and uses the existing watch command contract. The first implementation adds no shared settings or delivery-engine changes. Acceptance covers building and checking the example and linking it from the workflow guide. The checks below are planned.

### Background

When a consumer's watch exits zero after seeing only part of its release, vh-adlc reports delivery without knowing what the missing check would have found. A paragraph telling consumers to check everything costs less to write, but it leaves the exact failure mode unrehearsed. A runnable example can show both the happy path and a workflow that is green while a required result is absent.

At `34ea053970270bfdc6e82acfbe5b6854af656d4f`, [delivery.ts](../../plugins/vh-adlc/scripts/loop/delivery.ts#L64-L80) substitutes the merge SHA into the watch command and consumes its exit code. The [settings reference](../../plugins/vh-adlc/references/loop-settings.md) documents `post_merge_watch.argv` and `no_publication_pattern`. The [existing delivery tests](../../tests/vh-adlc/loop/delivery.test.ts) exercise the watcher protocol. Verification rungs already report skipped checks and bind evidence to a commit in [rungs.ts](../../plugins/vh-adlc/scripts/loop/rungs.ts#L52-L96). The example fills a documentation and adoption gap between those pieces.

## Scope

Add a runnable example, small synthetic fixtures and a workflow-guide link. Keep the example offline and self-contained. Consumer-specific release permissions, rollout policy and credentials stay with the consumer. Use the current `post_merge_watch` settings and result semantics.

## Design

Put the example in `plugins/vh-adlc/examples/post-merge-watch/`. Include a README, sample loop settings that pass `{merge_sha}` to the watch entry point, a small watch script, and fixtures. Follow the language and tooling already shipped with the loop scripts. The README shows the exact commands to run a passing and a failing fixture, explains what each exit code means through the existing delivery command, and shows where a repository would replace fixture input with its own evidence collector. It should work with a clean clone and require no network, job dispatch, or secrets.

The example declares a non-empty list of required named checks before reading any results. Use names with enough context to identify the workflow and job or the release path and assertion. A result carries its identity, subject merge SHA, terminal outcome and evidence reference. If a provider retries a check, the collector must supply the authoritative attempt explicitly or leave that check ambiguous. The example accepts exactly one authoritative successful result for each expected name at the requested SHA. It lists missing, skipped, pending, failed, malformed, duplicate or wrong-SHA evidence with the affected names and a next step. Extra successful results cannot replace a required result. A green workflow summary cannot stand in for the jobs or release checks declared by the consumer.

Run against caller-supplied fixture evidence and keep fixture and real evidence distinct in output. For a real adopter, explain that the collector must check the actual release path it declares. For example, a packaging job proves an artifact was built, while a live smoke test must be tied to the deployed artifact for that merge. Publish a final evidence snapshot only after the collector finishes. The watch reads one snapshot per invocation, has no write effects, and retries re-evaluate the evidence for the same SHA. Prior-version consumers and consumers without a watch keep their existing behaviour. To remove the example from an adoption, remove the sample watch configuration in that consumer. There is no state migration.

## Acceptance Criteria

- [ ] AC-01: An adopter can run the documented example from a clean checkout and see a successful delivery verdict only when every required named result for the supplied merge SHA passed.
- [ ] AC-02: An adopter can see which required check to investigate when its result is missing, skipped, pending, failed, malformed, from another merge, or ambiguous after retries. A green summary and unrelated passing checks cannot hide that result.
- [ ] AC-03: An adopter can find the example from the workflow guide and identify how to replace synthetic evidence with repository-owned checks that prove the release paths for the intended merge.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Follow the README in an isolated checkout with networking unused. Exercise the actual delivery command using a disposable merge and loop settings pointing at the example with merge-bound fixture data. Observe `delivered: true` only for the complete passing set. |
| AC-02 | Exercise the example with fixture variants for empty expected set, missing or skipped job despite a green summary, pending and failed results, malformed input, wrong SHA, duplicates and extra unrelated passes. Check a nonzero exit and useful diagnostics, then prove a missing-check case through the actual delivery command. |
| AC-03 | Follow the workflow guide link in the checkout, run both copyable examples and confirm that the README describes merge binding and the difference between CI success and evidence from a release path. Run the repository's applicable docs and plugin checks. |

## Tasks

None yet. After acceptance, start with the false-pass fixture and prove the current watch contract through the actual delivery entry point. Build the example around that proof, then add the passing fixture and docs link.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- FeedMe compared the checks it expected with the checks that ran and recorded missing evidence as unchecked. [Migration write-up](https://blog.danielhfong.com/posts/2026-12-06-we-let-ai-agents-run-our-ingress-nginx-migration/)
