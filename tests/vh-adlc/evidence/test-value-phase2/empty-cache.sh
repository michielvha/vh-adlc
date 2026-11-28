set -u
export PATH=$HOME/.bun/bin:$PATH
base=$HOME/.local/share/vh-adlc/test-value-phase2
mkdir -p "$base"
cd "$base"
[ -d clone ] || git clone -q https://github.com/michielvha/vh-adlc clone
cd clone
git fetch -q origin
git checkout -q --detach "$1"
git rev-parse HEAD
# a curl wrapper that counts downloads
mkdir -p "$base/bin"
real=$(command -v curl)
printf '#!/bin/sh\necho curl >> "%s/downloads"\nexec %s "$@"\n' "$base" "$real" > "$base/bin/curl"
chmod +x "$base/bin/curl"
export PATH=$base/bin:$PATH
uptime
run() {
  label=$1; shift
  rm -rf "$base/cache"; : > "$base/downloads"
  XDG_CACHE_HOME=$base/cache "$@" > "$base/out.log" 2>&1
  rc=$?
  echo "$label rc=$rc downloads=$(wc -l < "$base/downloads") $(grep -cE '^\(fail\)' "$base/out.log") failed lines; $(grep -E '^ *[0-9]+ (pass|fail|skip)$' "$base/out.log" | tr '\n' ' ') leftover=$(find "$base/cache" -name '.test-setup*' | wc -l)"
  grep -E '^\(fail\)|^error' "$base/out.log" | head -3
}
d=tests/vh-adlc/docs-drift
for f in run-approval run-directory settings; do
  [ -f $d/$f.test.ts ] && run "alone $f" bun test $d/$f.test.ts --timeout 60000
done
run "alone review-convergence" bun test tests/vh-adlc/review-convergence.test.ts --timeout 60000
run "parallel4 of six" bun test $d/run-approval.test.ts $d/run-directory.test.ts tests/vh-adlc/review-convergence.test.ts tests/vh-adlc/owner-summary.test.ts $d/protocol.test.ts tests/vh-adlc/projects --parallel=4 --timeout 60000
run "paseo-hosts filter probe" bun test tests/paseo-hosts -t nomatch-zzz
run "remote-gui filter probe" bun test tests/remote-gui -t nomatch-zzz
