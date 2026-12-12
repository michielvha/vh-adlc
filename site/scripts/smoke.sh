#!/usr/bin/env bash
# Checks a deployed site: the landing page, a deep documentation link served by the
# single-page fallback, the generated index and the security headers.
set -euo pipefail

site_url="${1:?usage: smoke.sh <site-url>}"
site_url="${site_url%/}"

fetch() {
  curl --fail --silent --show-error --location --proto '=https' --max-time 20 "$@"
}

# Each body is read in full before grep sees it. Piping curl into grep -q fails under pipefail:
# grep exits at its first match and curl then reports a write error (23).
landing="$(fetch "$site_url/")"
grep -q 'vh-adlc' <<<"$landing" || { echo "The landing page did not render the product name." >&2; exit 1; }
fetch "$site_url/docs/get-started/installation" --output /dev/null
index="$(fetch "$site_url/docs-index.json")"
grep -q 'get-started/installation.md' <<<"$index" ||
  { echo "The documentation index is missing the installation guide." >&2; exit 1; }
page_source="$(fetch "$site_url/docs/get-started/installation.md")"
grep -q '^# Install vh-adlc' <<<"$page_source" ||
  { echo "The installation page source is missing." >&2; exit 1; }

headers="$(fetch --head "$site_url/")"
for header in content-security-policy x-content-type-options referrer-policy; do
  grep -qi "^$header:" <<<"$headers" || { echo "The response is missing the $header header." >&2; exit 1; }
done
echo "Smoke check passed for $site_url"
