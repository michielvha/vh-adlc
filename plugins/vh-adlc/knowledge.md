# Docs pin

The plugin reads its conventions from `vhco-pro/docs` at this revision:

https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/AGENTS.md

Pass `bde4301e1da4e73f3fb564a1323dcaa6310819f0` as `--plugin-pin` to every `vh-adlc` command.
`vh-adlc knowledge` decides whether the repository's own pin or this one applies, and every
operation reports its answer. Moving this pin is a reviewed plugin change with a version bump.
