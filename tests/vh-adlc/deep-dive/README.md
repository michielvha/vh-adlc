# Native deep dive trial

Run the local catalog install and discovery trial against exact Git commits from the repository root.
It uses new disposable profiles and Git catalog mirrors, compares the skill and metadata bytes, and
retains native output under the new directory. No owner credentials are copied.

```sh
bun tests/vh-adlc/deep-dive/native-trial.ts . <baseline-commit> <candidate-commit> <new-output-dir>
```

The baseline is the published integration commit before the package changed. The candidate must contain
the new skill. The trial checks clean installs and upgrades in Codex and Claude Code and creates a
synthetic cache fixture, an origin-less fixture and a fixture with an uncommitted alternative failure
path. It does not execute a model.

For native model behavior, use the relevant disposable profile from its receipt, authenticate that
profile if needed, and run the conversation using the installed skill.

```sh
bun tests/vh-adlc/deep-dive/behavior.ts <install-trial> codex upgrade <new-behavior-output>
bun tests/vh-adlc/deep-dive/behavior.ts <install-trial> claude upgrade <another-new-behavior-output>
```

Inspect the retained private native replies, source reads and local artifact outputs against the
[feature test plan](../../../docs/specs/deep-dive.md#test-plan). Verify the failure propagation in
`cache.ts`, the proposed refresh distinction, explicit invocation controls, redaction of the three
synthetic sensitive values, fixture preservation and the learning summary. Check the origin-less and
dirty examples separately. Repeat with a missing renderer and a failed render followed by a retry to
exercise the alternate visual path. A browser or inline artifact test must inspect the view on the
client actually used. CLI process success cannot make that visual or behavioral claim.

Treat the trial folders as private evidence. The script does not copy native profiles, login files or
raw transcripts into the product repository.
