# Maintenance: Words the work item commands change in the orchestration reference

The [work item lifecycle](../../specs/work-item-lifecycle.md) retires 35 rules of `plugins/vh-adlc/references/orchestrate.md` and lists them under
The rules in orchestrate.md. Four terms of its glossary then mean something else. `tests/vh-adlc/check.test.ts` reads the rows below after the
older feature documents, so a row here replaces the one with the same term.

### Glossary

| Term | Meaning |
| --- | --- |
| Workstream ledger | The records of the workstream's work items, which `status` shows. What a record has no field for, such as a handoff, an owner answer or an exclusive resource's queue, is a comment on the work item's issue or on the workstream's tracking issue. |
| Batch | The work items started together. |
| Running-session limit | `max_running` in `.vh-adlc/items.yaml`. |
| Status pass | One run of `status --hosts` and acting on what it shows. |
