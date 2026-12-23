#!/usr/bin/env bash
# Fails when a plugin's files changed but its version is not above the one on the base branch. Two branches that take the
# same number merge without a conflict, and hosts that already have that version may never see the second change.
#
#   scripts/release/check-plugin-version.sh <plugin directory> <base> [<head>]
#
# Without <head> it checks the working tree, untracked files included. A change counts from the merge base, so a branch that
# is only behind <base> passes. It never fetches: before a merge, fetch the base first and check right away.
set -euo pipefail

plugin=${1:?expected a plugin directory} base=${2:?expected a base branch} head=${3:-}
cd "$(git rev-parse --show-toplevel)"
manifest=$plugin/.claude-plugin/plugin.json

fork=$(git merge-base "$base" "${head:-HEAD}")
if [ -n "$head" ]; then
  changed=$(git diff --name-only "$fork" "$head" -- "$plugin")
else
  changed=$(git diff --name-only "$fork" -- "$plugin" && git ls-files --others --exclude-standard -- "$plugin")
fi
[ -n "$changed" ] || exit 0
[ -n "$(git ls-tree --name-only "$base" -- "$manifest")" ] || exit 0 # a new plugin

version() {
  local value
  value=$(jq -er .version) || { echo "$1 has no readable version" >&2; return 1; }
  [[ $value =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "$1 has version $value, not a MAJOR.MINOR.PATCH version" >&2; return 1; }
  echo "$value"
}
taken=$(git show "$base:$manifest" | version "$plugin on $base")
if [ -n "$head" ]; then own=$(git show "$head:$manifest" | version "$plugin"); else own=$(version "$plugin" < "$manifest"); fi

if [ "$own" = "$taken" ] || [ "$(printf '%s\n%s\n' "$own" "$taken" | sort -V | tail -n 1)" != "$own" ]; then
  echo "$plugin changed, but its version $own is not above $taken on $base: raise it in the plugin's manifests" >&2
  exit 1
fi
