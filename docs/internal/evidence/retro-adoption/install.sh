#!/usr/bin/env bash
# Install vh-adlc from each checked-in catalog of this checkout, in an isolated profile of its host, and run
# the two adoption commands from the installed copy (docs/specs/retro-adoption.md, Test Plan AC-03).
#
#   bash docs/internal/evidence/retro-adoption/install.sh <empty folder outside the home directory>
#
# It needs no login: nothing is sent to a model.
set -euo pipefail
checkout=$(git rev-parse --show-toplevel)
out=$1
mkdir -p "$out" && out=$(cd "$out" && pwd -P)
if [ -n "$(ls -A "$out")" ]; then echo "$out is not empty" >&2; exit 2; fi
umask 077
echo "commit $(git -C "$checkout" rev-parse HEAD)"
[ -z "$(git -C "$checkout" status --porcelain -- plugins .claude-plugin .agents)" ] || { echo "the checkout has changes" >&2; exit 2; }
want=$(bun -e 'console.log(JSON.parse(await Bun.file(process.argv[1]).text()).version)' "$checkout/plugins/vh-adlc/plugin.json")
echo "expected version $want"

check() {
  local host=$1 installed=$2 reports="$out/$1-reports"
  echo "$host installed at ${installed#"$out"/}"
  for manifest in plugin.json .claude-plugin/plugin.json; do
    got=$(bun -e 'console.log(JSON.parse(await Bun.file(process.argv[1]).text()).version)' "$installed/$manifest")
    echo "$host $manifest $got"
    [ "$got" = "$want" ]
  done
  diff -rq "$checkout/plugins/vh-adlc/skills/vh-adlc-retro" "$installed/skills/vh-adlc-retro"
  diff -rq "$checkout/plugins/vh-adlc/scripts/retro" "$installed/scripts/retro"
  echo "$host retro skill and scripts equal the checkout's"
  mkdir -p "$reports"
  printf '%s\n' '{"format":2,"candidates":[{"key":"navigation:repository:settings-file-pointer","category":"navigation","home_class":"repository","severity":"low","status":"new","recurs":[]}]}' > "$reports/2026-11-01T10-00-00Z-aaaaaa.json"
  echo "$host usefulness $(bun "$installed/scripts/retro/cli.ts" usefulness --dir "$reports" | head -c 120)"
  echo "$host adopt $(printf '%s' '{"folder":null,"decisions":[{"key":"navigation:repository:settings-file-pointer","state":"applied"}],"confirm":null}' | bun "$installed/scripts/retro/cli.ts" adopt --dir "$reports" | head -c 16)"
}

export CLAUDE_CONFIG_DIR="$out/claude" CODEX_HOME="$out/codex"
mkdir -p "$CLAUDE_CONFIG_DIR" "$CODEX_HOME"
claude --version
claude plugin marketplace add "$checkout" > "$out/claude.txt" 2>&1
claude plugin install vh-adlc@vhco-tools >> "$out/claude.txt" 2>&1
check claude "$(bun -e 'const r = JSON.parse(await Bun.file(process.argv[1]).text()); console.log(r.plugins["vh-adlc@vhco-tools"][0].installPath)' "$CLAUDE_CONFIG_DIR/plugins/installed_plugins.json")"
codex --version
codex plugin marketplace add "$checkout" --json > "$out/codex.txt" 2>&1
check codex "$(codex plugin add vh-adlc@vhco-tools --json | bun -e 'console.log(JSON.parse(await Bun.stdin.text()).installedPath)')"
echo done
