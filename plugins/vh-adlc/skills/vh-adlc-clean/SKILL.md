---
name: vh-adlc-clean
description: Free space that a repository's killed runs left in /tmp, its temp root, beside the repository and, when the user asks, its Compose projects and kind clusters, and the space of old Go build cache entries, through vh-adlc clean. Use when the user asks for cleanup or the session is blocked on space. It removes only old entries of the Go build cache and what the binary's built-in Go globs and the repository's default-branch manifest declare.
---

# vh-adlc-clean

The plugin root is two directories above this skill, and the paths below start there. Follow
`references/clean.md` for the procedure, the report fields and what each result means.

This operation is the exception `references/loop.md` names: it calls `vh-adlc` from `PATH` as is, so the
one allow rule matches, and it runs no installer and no `knowledge` call.

1. When the user asks for cleanup or the session is blocked on space, choose the permitted flags.
   Add `--compose` or `--kind` only when the user asks for that by name. Add `--siblings` when the user
   asks for cleanup. A session blocked on space alone passes none of those flags.
2. Run `vh-adlc clean --dry-run` in the repository and report its plan. If the dry run has a failing
   finding, report it and stop.
3. Apply with `vh-adlc clean` after the dry run answers without a failing finding. Use the same
   cleanup flags in the dry run and the applied run. For sibling cleanup, the binary must accept
   `vh-adlc clean --dry-run --siblings`.
4. Run `vh-adlc clean --caches --dry-run`, and `vh-adlc clean --caches` when that answers. It cleans the
   Go build cache of the host. Report the space freed and the largest caches, and clean no other cache.
   If an older binary returns `usage`, say so and keep the result of the steps above.

On a Linux host the plugin's hooks also run `clean` and `clean --caches` by themselves, for checkouts where
work items were started. `references/clean.md` says when. That needs no request and no step here.

If the preview reports `manifest-invalid`, report the manifest finding and stop. If an older binary
returns `usage` for an unsupported command or flag in step 2 or 3, or if `vh-adlc` is missing, give the user the install
line from `references/clean.md` and stop. For any other failure, report the finding and stop.

Never run `rm`, `docker rm`, `docker volume rm` or `pkill` on anything the plan lists or keeps.

For `pid-namespace`, stop automated cleanup and give the user the terminal procedure in
`references/clean.md`. The terminal procedure starts with a dry run and applies only after a successful
preview with the same authorized flags. A failing preview ends the procedure without applying.

When the applied run still leaves the session blocked, hand the user the report's kept and unmatched
entries so they can decide what else goes.
