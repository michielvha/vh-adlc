#!/usr/bin/env bash
# Empty-cache checks of tests/vh-adlc/prepare-binary.ts on Linux. Every case starts from its own empty cache.
# `curl` is replaced: it counts each call and either serves the once-downloaded locked asset or refuses.
# Usage: empty-cache.sh <clone> <scratch dir>
set -u
repo=$1 work=$2
rm -rf "$work"; mkdir -p "$work/bin"
cd "$repo" || exit 1
git rev-parse HEAD; git status --short | wc -l; cut -d' ' -f1 /proc/loadavg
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
case_() { # label, command...
  local label=$1; shift
  rm -rf "$work/cache"; : > "$work/calls"
  XDG_CACHE_HOME=$work/cache "$@" > "$work/out" 2>&1
  local rc=$?
  echo "$label: rc=$rc downloads=$(wc -l < "$work/calls") $(grep -aE '^ *[0-9]+ (pass|fail)$' "$work/out" | tr -s ' \n' ' ')"
}
d=tests/vh-adlc/docs-drift
mapfile -t needing < <(grep -l '^import "../prepare-binary";' $d/*.test.ts)
echo "files that import prepare-binary: ${#needing[@]}"
bad=0
for f in "${needing[@]}"; do
  rm -rf "$work/cache"; : > "$work/calls"
  XDG_CACHE_HOME=$work/cache bun test "$f" -t no-such-test-name > "$work/out" 2>&1
  [ "$(wc -l < "$work/calls")" = 1 ] && [ -n "$(find "$work/cache" -name vh-adlc -type f)" ] || { echo "not prepared: $f"; bad=$((bad + 1)); }
done
echo "each loaded alone, not prepared: $bad"
case_ "all of them, six workers, loaded only" bun test "${needing[@]}" -t no-such-test-name --parallel=6
for f in run-approval run-directory settings; do case_ "$f alone" bun test $d/$f.test.ts --timeout 60000; done
case_ "three files, four workers" bun test $d/run-approval.test.ts $d/run-directory.test.ts $d/settings.test.ts --parallel=4 --timeout 60000
case_ "paseo-hosts then settings, one serial run" bun test tests/paseo-hosts $d/settings.test.ts --timeout 600000
touch "$work/refuse"
case_ "protocol, downloads refused" bun test $d/protocol.test.ts --timeout 60000
case_ "settings, downloads refused" bun test $d/settings.test.ts --timeout 60000
rm "$work/refuse"
# A holder killed while it holds the lock, with four workers waiting.
rm -rf "$work/cache"; : > "$work/calls"
printf '#!/bin/sh\necho call >> "%s"\nexec sleep 60\n' "$work/calls" > "$work/bin/curl.slow"; chmod +x "$work/bin/curl.slow"
cp "$work/bin/curl" "$work/bin/curl.real"; cp "$work/bin/curl.slow" "$work/bin/curl"
XDG_CACHE_HOME=$work/cache setsid bun test $d/run-approval.test.ts > /dev/null 2>&1 & holder=$!
until [ -s "$work/calls" ]; do sleep 0.2; done
cp "$work/bin/curl.real" "$work/bin/curl.next"; mv "$work/bin/curl.next" "$work/bin/curl"
XDG_CACHE_HOME=$work/cache bun test $d/run-approval.test.ts $d/run-directory.test.ts $d/settings.test.ts $d/snapshot.test.ts --parallel=4 -t no-such-test-name > "$work/out" 2>&1 & waiting=$!
sleep 2; kill -0 $waiting && echo "workers wait while the lock is held"
kill -9 -- -$holder; wait $waiting
echo "holder killed: downloads by the waiting run=$(( $(wc -l < "$work/calls") - 1 )), prepared=$(find "$work/cache" -name vh-adlc -type f | wc -l)"
