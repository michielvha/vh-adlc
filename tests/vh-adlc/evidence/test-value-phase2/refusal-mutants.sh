#!/usr/bin/env bash
# The refusal mutants of ../test-value-batch/mutants/matrix.sh against the matching variant of
# normal-preparation.test.ts, after its scan, prepare and verify moved into a shared fixture.
# An unmutated control runs first. Each log keeps the source diff, so a setup error cannot pass as a kill.
# Usage: refusal-mutants.sh <clean clone> <out-dir>
set -uo pipefail
R=$1 OUT=$2
mkdir -p "$OUT"
cd "$R"
NP=tests/vh-adlc/docs-drift/normal-preparation.test.ts
specs=(
  "control|||"
  "A|plugins/vh-adlc/scripts/docs-drift/run-approval.ts|if (!existsSync(join(run.directory, \"approval.yaml\"))) throw new SetupRequired|if (false) throw new SetupRequired"
  "B|plugins/vh-adlc/scripts/docs-drift/run-approval.ts|if (approved.manifest_sha256 !== manifestDigest(manifest)) throw Error(\"Approval must bind|if (false) throw Error(\"Approval must bind"
  "D|plugins/vh-adlc/scripts/docs-drift/run-cli.ts|} else if (run.origin !== \"original\") {|} else if (false) {"
  "E|plugins/vh-adlc/scripts/docs-drift/run-directory.ts|for (const reference of Object.values(stage.artifacts)) readBoundArtifact({ source_repo: options.repo, artifact_root: scope.directory, reference });|void stage;"
)
git rev-parse HEAD > "$OUT/head.txt"
sha256sum "$NP" tests/vh-adlc/docs-drift/shared-fixture.ts >> "$OUT/head.txt"
for spec in "${specs[@]}"; do
  IFS='|' read -r id file from to <<<"$spec"
  log="$OUT/$id.log"
  if [ -n "$file" ]; then
    git diff --quiet -- "$file" || { echo "$id refused: $file already modified"; continue; }
    python3 -I - "$file" "$from" "$to" <<'PY' || { echo "$id not-applied"; continue; }
import sys
path, a, b = sys.argv[1:4]
s = open(path).read()
if s.count(a) != 1: sys.exit(1)
open(path, "w").write(s.replace(a, b))
PY
    git diff -- "$file" > "$log"
  else : > "$log"; fi
  bun test --timeout 1200000 "$NP" -t "owned candidate: matching\$" >> "$log" 2>&1
  status=$?
  if [ -n "$file" ]; then git checkout -q -- "$file"; fi
  verdict=survived; [ $status -ne 0 ] && verdict=killed
  grep -qaE '^Ran [1-9]' "$log" || verdict=no-tests-ran
  echo "$id $verdict load=$(cut -d' ' -f1 /proc/loadavg) $(grep -aoE 'normal-preparation\.test\.ts:[0-9]+:[0-9]+' "$log" | head -1) $(grep -aE '^error:|Expected|Received' "$log" | head -4 | tr '\n' ' ' | cut -c1-200)"
done
