#!/usr/bin/env bash
# The old fake (task base) against the new one, at two blob sizes, and a planted defect that must fail.
# Usage: native-service-differential.sh <repo with the new fake> <file with the task base's native-service-fixture.ts> <scratch dir>
set -u
repo=$1 old=$2 work=$3
mkdir -p "$work"
here=$repo/tests/vh-adlc/evidence/test-value-phase2
new=$repo/tests/vh-adlc/docs-drift/native-service-fixture.ts
failures=0
echo "commit $(git -C "$repo" rev-parse HEAD), changed files $(git -C "$repo" status --short | wc -l | tr -d ' '), bun $(bun --version), $(uname -s)"
run() { # label, expected exit, BIG, new fixture
  BIG=$3 bun "$here/native-service-differential.ts" "$old" "$4" > "$work/out" 2>&1
  local rc=$?
  echo "$1: exit $rc, $(tail -1 "$work/out" | cut -c1-150)"
  [ "$rc" = "$2" ] || { echo "UNEXPECTED: wanted exit $2"; failures=1; }
}
# The old fake cuts long output short by itself, so old against old is a control.
BIG=4000 bun "$here/native-service-differential.ts" "$old" "$old" > "$work/out" 2>&1; echo "old against old: exit $?, $(tail -1 "$work/out" | cut -c1-150)"
run "blob of about 15 KB" 0 4000 "$new"
run "blob of about 800 KB" 0 200000 "$new"
sed 's/process.exit(status === 200 ? 0 : 1);/process.exit(0);/' "$new" > "$work/broken-service.ts"
cmp -s "$work/broken-service.ts" "$new" && { echo "UNEXPECTED: the planted defect did not apply"; failures=1; }
run "planted defect: every reply exits 0" 1 4000 "$work/broken-service.ts"
exit $failures
