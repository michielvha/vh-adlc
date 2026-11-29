#!/usr/bin/env bash
# Empty-cache checks of tests/vh-adlc/prepare-binary.ts on Linux. Every case starts from its own empty cache.
# `curl` is replaced: it counts each call and either serves the once-downloaded locked asset or refuses.
# Usage: empty-cache.sh <clone> <scratch dir>
set -u
repo=$1 work=$2
rm -rf "$work"; mkdir -p "$work/bin"
cd "$repo" || exit 1
echo "commit $(git rev-parse HEAD)"
changed=$(git status --short | wc -l); echo "changed files in the clone: $changed"
[ "$changed" = 0 ] || { echo "refused: the results must belong to one commit"; exit 1; }
url=$(awk '/"linux_amd64": \{/ {inside=1} inside && /"url":/ {gsub(/.*"url": "|",?$/, ""); print; exit}' plugins/vh-adlc/vh-adlc.lock.json)
curl -fsSL -o "$work/asset" "$url" || exit 1
cat > "$work/bin/curl" <<EOF
#!/bin/sh
echo call >> "$work/calls"
[ -e "$work/refuse" ] && exit 22
while [ \$# -gt 0 ]; do [ "\$1" = -o ] && out=\$2; shift; done
sleep 1; cp "$work/asset" "\$out"
EOF
chmod +x "$work/bin/curl"
export PATH=$work/bin:$PATH
failures=0
miss() { echo "UNEXPECTED: $*"; failures=$((failures + 1)); }
case_() { # label, expected rc, expected downloads, expected pass count or -, command...
  local label=$1 want_rc=$2 want_downloads=$3 want_pass=$4; shift 4
  rm -rf "$work/cache"; : > "$work/calls"
  XDG_CACHE_HOME=$work/cache "$@" > "$work/out" 2>&1
  local rc=$? downloads pass
  downloads=$(wc -l < "$work/calls"); pass=$(grep -aoE '^ *[0-9]+ pass$' "$work/out" | grep -oE '[0-9]+')
  echo "$label: rc=$rc downloads=$downloads pass=${pass:-none}"
  [ "$rc" = "$want_rc" ] && [ "$downloads" = "$want_downloads" ] && { [ "$want_pass" = - ] || [ "${pass:-none}" = "$want_pass" ]; } ||
    miss "$label wanted rc=$want_rc downloads=$want_downloads pass=$want_pass"
}
# A load-only run executes no test body. Bun exits 1 for a name filter that matches nothing and for a file that
# fails to load, so require its own no-match line, with the number of files, and no other error.
loaded() { # output file, number of files
  grep -aqE "matched 0 tests\. Searched $2 files?" "$1" && [ "$(grep -acE '^error:' "$1")" = 1 ]
}
d=tests/vh-adlc/docs-drift
mapfile -t needing < <(grep -l '^import "../prepare-binary";' $d/*.test.ts)
echo "files that import prepare-binary: ${#needing[@]}"
[ "${#needing[@]}" = 83 ] || miss "83 files"
bad=0
for f in "${needing[@]}"; do
  rm -rf "$work/cache"; : > "$work/calls"
  XDG_CACHE_HOME=$work/cache bun test "$f" -t no-such-test-name > "$work/out" 2>&1
  loaded "$work/out" 1 && [ "$(wc -l < "$work/calls")" = 1 ] && [ -n "$(find "$work/cache" -name vh-adlc -type f)" ] || { echo "not prepared: $f"; bad=$((bad + 1)); }
done
echo "each loaded alone, not prepared: $bad"
[ "$bad" = 0 ] || miss "files not prepared"
# Bun exits 1 when a name filter matches nothing, so a load-only run is expected to.
case_ "all of them, six workers, loaded only" 1 1 - bun test "${needing[@]}" -t no-such-test-name --parallel=6
loaded "$work/out" 83 || { miss "the parallel load-only run reported something else"; grep -aE "^error:|matched" "$work/out" | head -5; }
case_ "run-approval alone" 0 1 2 bun test $d/run-approval.test.ts --timeout 60000
case_ "run-directory alone" 0 1 25 bun test $d/run-directory.test.ts --timeout 60000
case_ "settings alone" 0 1 39 bun test $d/settings.test.ts --timeout 60000
case_ "three files, four workers" 0 1 66 bun test $d/run-approval.test.ts $d/run-directory.test.ts $d/settings.test.ts --parallel=4 --timeout 60000
case_ "paseo-hosts then settings, one serial run" 0 1 40 bun test tests/paseo-hosts $d/settings.test.ts --timeout 600000
touch "$work/refuse"
case_ "protocol, downloads refused" 0 0 33 bun test $d/protocol.test.ts --timeout 60000
# The installer tries the release URL, then the API.
case_ "settings, downloads refused" 1 2 - bun test $d/settings.test.ts --timeout 60000
rm "$work/refuse"
# A holder killed while it holds the lock, with four workers waiting.
rm -rf "$work/cache"; : > "$work/calls"
printf '#!/bin/sh\necho call >> "%s"\nexec sleep 60\n' "$work/calls" > "$work/bin/curl.slow"; chmod +x "$work/bin/curl.slow"
cp "$work/bin/curl" "$work/bin/curl.real"; cp "$work/bin/curl.slow" "$work/bin/curl"
XDG_CACHE_HOME=$work/cache setsid bun test $d/run-approval.test.ts > /dev/null 2>&1 & holder=$!
for _ in $(seq 150); do [ -s "$work/calls" ] && break; sleep 0.2; done
[ -s "$work/calls" ] || { miss "the holder never reached the download"; kill -9 -- -$holder; exit 1; }
cp "$work/bin/curl.real" "$work/bin/curl.next"; mv "$work/bin/curl.next" "$work/bin/curl"
XDG_CACHE_HOME=$work/cache bun test $d/run-approval.test.ts $d/run-directory.test.ts $d/settings.test.ts $d/snapshot.test.ts --parallel=4 -t no-such-test-name > "$work/out" 2>&1 & waiting=$!
sleep 2; if kill -0 $waiting; then echo "workers wait while the lock is held"; else miss "the waiting run finished while the lock was held"; fi
kill -9 -- -$holder; wait $waiting; rc=$?
[ $rc = 1 ] && loaded "$work/out" 4 || { miss "the waiting run reported something else"; grep -aE "^error:|matched" "$work/out" | head -5; }
after=$(( $(wc -l < "$work/calls") - 1 )); prepared=$(find "$work/cache" -name vh-adlc -type f | wc -l)
echo "holder killed: downloads by the waiting run=$after, prepared=$prepared"
[ "$after" = 1 ] && [ "$prepared" = 1 ] || miss "holder killed wanted one download and one binary"
echo "unexpected results: $failures"
[ "$failures" = 0 ]
