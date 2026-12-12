# Archify renderer

Use Archify when readers need to explore an architecture diagram in a browser. The
diagram's JSON is editable. The generated HTML contains the viewer and works offline.

This copy is pinned to [Archify 3.3.5 at commit `e49d268`](https://github.com/tt-a1i/archify/tree/e49d268e89f10970039b2e14975a2da39720fa73).
The upstream [authoring guide](UPSTREAM-SKILL.md) describes the diagram formats.
For repository diagrams, follow [repository authoring](references/repository-authoring.md)
and pin the source commit in the JSON.

## Render a diagram

Run this from the repository that owns the diagram. Set
`meta.output` in the candidate to the same repository-relative HTML path you
pass to Archify. Use Node.js 18 or newer, Git for source verification, and
Chromium, Chrome or Edge for the browser checks. Set `ARCHIFY_CHROME` to an
absolute browser path when discovery needs help.

```sh
ARCHIFY_UPDATE_NOTICE_DISABLED=1 node /path/to/vh-adlc/vendor/archify/bin/archify.mjs \
  finalize architecture docs/architecture.json docs/architecture.html \
  --repo-root . --quality showcase --json
```

The command verifies source ranges against the pinned commit, checks the
generated page and opens it in a temporary browser profile. Keep the candidate
and the generated page together in the consuming repository. Inspect the
rendered page before publishing it. Keep links to private code in the owning
repository's private docs. Preserve the applicable viewer license and notices
when distributing a rendered page.

## Vendor scope

This import is for diagram authoring, rendering and verification. It excludes
the repository's website, install tooling and Architecture Diagnosis module.
The built-in brand catalog is replaced by an empty catalog so the plugin does
not redistribute bundled artwork under separate terms. The renderer still
supports generic component icons.

Retain [LICENSE](LICENSE), [NOTICE](NOTICE), [LICENSE-MIT](LICENSE-MIT)
and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) when updating the vendor
copy. Refresh it from an explicit upstream commit and apply the catalog
exclusion again. Re-run the architecture finalizer against a source-backed
diagram before changing the pin.
