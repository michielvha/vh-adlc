#!/usr/bin/env bash
# Which docs-drift test files fail alone with an empty cache when every download is refused, and which of those
# pass once the binary is present. Run it on a clean clone of the task base.
# Usage: empty-cache-baseline.sh <clone> <scratch dir> <results file>
set -u
repo=$1 work=$2 results=$3
rm -rf "$work"; mkdir -p "$work/bin"; : > "$results"
cd "$repo" || exit 1
{ echo "# commit $(git rev-parse HEAD), changed files $(git status --short | wc -l), bun $(bun --version)"; } >> "$results"
printf '#!/bin/sh\nexit 22\n' > "$work/bin/curl"; chmod +x "$work/bin/curl"
export work results
one() {
  local n; n=$(echo "$1" | tr / _)
  PATH=$work/bin:$PATH XDG_CACHE_HOME=$work/cache-$n timeout 900 bun test "$1" --timeout 120000 --bail 1 > "$work/$n.log" 2>&1
  local rc=$? kind=other
  grep -aqE "binary unavailable|binary could not be obtained|locked binary|verified cached binary" "$work/$n.log" && kind=named
  # A failure that does not name the binary counts only if the file passes with it present.
  local warm=-
  if [ $rc != 0 ] && [ $kind = other ]; then timeout 900 bun test "$1" --timeout 120000 --bail 1 > "$work/$n.warm.log" 2>&1; warm=$?; fi
  echo "empty_rc=$rc $kind warm_rc=$warm $1" >> "$results"
  rm -rf "$work/cache-$n"
}
export -f one
find tests/vh-adlc/docs-drift -name '*.test.ts' | sort | xargs -P 4 -I{} bash -c 'one {}'
sort -k4 -o "$results" "$results"
echo "# files $(grep -c '^empty_rc' "$results"); need the binary $(grep -cE '^empty_rc=[1-9][0-9]* (named|other warm_rc=0)' "$results")" >> "$results"
