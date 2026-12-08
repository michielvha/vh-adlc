# Docs pin

The plugin reads its conventions from `vhco-pro/docs` at this revision:

https://github.com/vhco-pro/docs/blob/5e8e154df41ad3c09f06c8231d8d47ccd7767e92/AGENTS.md

Pass `5e8e154df41ad3c09f06c8231d8d47ccd7767e92` as `--plugin-pin` to every `vh-adlc` command.
`vh-adlc knowledge` decides whether the repository's own pin or this one applies, and every
operation reports its answer. Moving this pin is a reviewed plugin change with a version bump.
