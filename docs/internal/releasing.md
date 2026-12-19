[Documentation](../README.md) / Maintainer releases

# Publishing releases

The [CI workflow](../../.github/workflows/ci.yml) calls the shared Go checks and
version workflow. The [release workflow](../../.github/workflows/release.yml)
publishes through the shared Go release workflow. Their pinned revisions and
[GoReleaser configuration](../../.goreleaser.yml) define the release behavior.

Every branch push runs **CI**: the Go CI action plus the Linux and macOS plugin
checks. A PR shows those checks on its head commit; there is no separate PR run.
When every check passes, CI calls the shared GitVersion workflow:

| Branch | GitVersion |
| --- | --- |
| `main` | Pushes the exact stable tag when the version is new |
| Feature branch with an open `release:preview` PR at this commit | Pushes the exact prerelease tag |
| Any other feature branch | Calculates the version only |

A writer adds `release:preview` once; every later push to that PR gets a
prerelease until the label is removed or the PR closes. Adding the label reruns
CI on the branch, so the current head gets a prerelease without a new push.
Fork PRs do not run this workflow.

CI runs on the branch rather than the PR merge ref, so GitVersion sees the real
branch and its configuration decides the version. Only the exact tag push starts
the shared Go CI and release workflow, which builds, signs and publishes.

Automated tagging uses the reusable `michielvha-repo-write` GitHub App, installed
on the owner's repositories. Each tagging job requests a short-lived token for
this repository only, with Contents: write. Its `RELEASE_APP_CLIENT_ID` repository
variable and `RELEASE_APP_PRIVATE_KEY` secret configure that identity;
`PGP_PRIVATE_KEY` signs artifacts. Check jobs receive none
of these credentials. Only eligible versioning receives a repository-scoped
tag token, and only tag-triggered publication receives the signing key.
Do not grant the App key to untrusted code.

No cleanup is enabled. Re-run the original tag workflow for a transient failure;
inspect a partial release before retrying. GoReleaser's configuration forbids
replacing existing drafts or artifacts. Source fixes need a new version, never a
moved tag.

Plugin versions live in their manifests. The binary release version has its own
sequence; changing a plugin manifest does not update the binary
[lock file](../../plugins/vh-adlc/vh-adlc.lock.json).

After each release, the [lock workflow](../../.github/workflows/lock.yml) runs
`scripts/release/lock-binary.sh` with the new tag. Every merge to `main` is released, so most releases
rebuild an unchanged binary, and the script does nothing unless `cmd/`, `internal/`, `go.mod` or `go.sum`
changed since the locked version. When they did, it requires `checksums.txt` to be signed by the
release key, checks every archive against it, writes the lock with each archive's and binary's digest,
and bumps the plugin's patch version. The workflow then opens a `chore` PR with the release App's token,
waits for its CI and merges it when every check passes. A failed check leaves the PR open for a
maintainer. Some plugin tests run the locked binary, so that CI run is where a binary change that alters
their results shows up. Run the script locally with a tag to do the same by hand.

Test fixtures must not rely on the machine: CI runners have no global Git identity and, on Ubuntu,
restrict unprivileged user namespaces. Fixture repositories set their own `user.name` and `user.email`,
and the checker job allows the namespace that command-route reviews need.

For downloads and signature checks, see [verifying releases](../security/verifying-releases.md).

## Public marketplace submissions

All five in-repo `vhco-tools` plugins (`vh-adlc`, `remote-gui`, `paseo-hosts`, `github-app-registration`, and `codex-qr-pairing`) share one canonical 1024 x 1024 px VH & Co PNG at `assets/icon.png` (rendered from `michielvha/vitepress@70a1c78b` `app/public/landing/vhco.svg`; see [brand asset provenance](../assets/README.md)). `auth-refresh` lives in its own repository and is submitted separately.

### Support and eligibility matrix

| Plugin | Claude directory | OpenAI Plugin Directory (Codex) | Antigravity Agent Marketplace |
| --- | --- | --- | --- |
| `vh-adlc` | Targeted | Targeted (`extensions["com.openai"].requires_local_executor: true`) | Targeted |
| `remote-gui` | Targeted | Targeted (`extensions["com.openai"].requires_local_executor: true`) | Targeted |
| `paseo-hosts` | Targeted | Targeted (`extensions["com.openai"].requires_local_executor: true`) | Targeted |
| `codex-qr-pairing` | Targeted | Targeted (`extensions["com.openai"].requires_local_executor: true`) | Targeted |
| `github-app-registration` | Targeted | Not targeted (Claude/Bun-only, excluded from `.agents/plugins/marketplace.json`) | Targeted |

### Preflight before any portal submission

Run these checks on committed `main` before saving or submitting in any portal:

```sh
bun test tests/vh-adlc/check.test.ts
claude plugin validate .
for p in vh-adlc remote-gui paseo-hosts github-app-registration codex-qr-pairing; do
  claude plugin validate "plugins/$p"
  agy plugin validate "plugins/$p"
done
```

- `claude plugin validate` must exit 0 with zero errors and zero warnings on `.` and all five plugins.
- `agy plugin validate` must exit 0 with zero errors, zero missing-logo notices, `agents 3` on `vh-adlc`, zero 24,000-byte skill warnings, and at most the one expected `.antigravity-plugin/plugin.json` precedence warning.
- **Claude one-time icon lock:** Claude's developer portal may lock a plugin's listing icon on the first save or submission. Confirm the final verified 1024 x 1024 px `assets/icon.png` is committed on `main` and passes `claude plugin validate` before creating the listing at [claude.ai/directory/manage](https://claude.ai/directory/manage).

### Packaging OpenAI submission ZIPs

Build clean complete-payload ZIP archives from committed `main` into a temporary directory outside the repository (never commit ZIPs to Git):

```sh
OUT=$(mktemp -d)
for p in vh-adlc remote-gui paseo-hosts codex-qr-pairing; do
  git archive --format=zip --output="$OUT/$p.zip" HEAD:"plugins/$p"
done
echo "Archives written to $OUT"
```

Verify each archive contains the full runtime payload (`plugin.json`, `assets/icon.png`, `skills/`, plus `references/`, `scripts/`, `agents/`, `vendor/`, `knowledge.md`, and `vh-adlc.lock.json` for `vh-adlc`) and extract it to a temp directory to confirm its entry points run cleanly.

### Portals

- **Claude directory:** [claude.ai/directory/manage](https://claude.ai/directory/manage) (public GitHub repository `michielvha/vh-adlc`; `anthropics/claude-plugins-official` is first-party only).
- **OpenAI Plugin Directory:** `developers.openai.com` (upload the per-plugin ZIPs after individual or business verification, and confirm status moves from draft to submitted for review).
- **Antigravity Agent Marketplace:** follow the partner submission intake documented at [antigravity.google/docs](https://antigravity.google/docs) (partner intake form / Google partner contacts; no standalone public self-serve URL is published) once `agy plugin validate` passes.
