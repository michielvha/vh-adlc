#!/bin/bash
# Reruns one recorded review of a criterion-verdict fixture through the repository's configured route.
# Usage: run.sh spec|implementation <commit> <output-directory>
# docs/specs/criterion-verdict-review.md, AC-05 (spec) and AC-06 (implementation).
set -euo pipefail
kind=$1 commit=$2 out=$3
root=$(cd "$(dirname "$0")/../../../.." && pwd)
pin=$(grep -o 'Pass `[0-9a-f]\{40\}`' "$root/plugins/vh-adlc/knowledge.md" | grep -o '[0-9a-f]\{40\}')
binary=$(bash "$root/plugins/vh-adlc/scripts/ensure-vh-adlc.sh" | tail -1)
mkdir -p "$out"
start=$(date +%s)
set +e
bun "$root/plugins/vh-adlc/scripts/loop/cli.ts" review --repo "$root" \
  --document "tests/vh-adlc/evidence/criterion-verdict-review/$kind/feature.md" \
  --commit "$commit" --kind "$kind" --docs-revision "$pin" --binary "$binary" --plugin-pin "$pin" > "$out/outcome.json"
code=$?
set -e
printf '{"kind":"%s","commit":"%s","docs":"%s","exit":%d,"wall_seconds":%d}\n' "$kind" "$commit" "$pin" "$code" "$(( $(date +%s) - start ))" > "$out/run.json"
bun -e 'const o = JSON.parse(await Bun.file(process.argv[1]).text()); if (o.status === "ready") await Bun.write(process.argv[2], o.records); console.log(o.status, o.model ?? "", o.reason ?? "")' "$out/outcome.json" "$out/records.txt"
