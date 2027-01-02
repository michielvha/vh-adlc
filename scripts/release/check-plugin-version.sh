#!/usr/bin/env bash
# Fails when a plugin's files changed but its version is not above the one on the base branch. Two branches that take the
# same number merge without a conflict, and hosts that already have that version may never see the second change.
#
#   scripts/release/check-plugin-version.sh <plugin directory> <base> [<head>]
#
# Without <head> it checks the working tree, untracked files included. A change counts from the merge base, so a branch that
# is only behind <base> passes. Only MAJOR.MINOR.PATCH versions count, without leading zeroes. A plugin.json and an
# .antigravity-plugin/plugin.json, where they exist, must hold the Claude manifest's version. It never fetches: before a merge,
# fetch the base first and check right away.
set -euo pipefail

plugin=${1:?expected a plugin directory} base=${2:?expected a base branch} head=${3:-}
cd "$(git rev-parse --show-toplevel)"
manifest=.claude-plugin/plugin.json

fork=$(git merge-base "$base" "${head:-HEAD}")
if [ -n "$head" ]; then
  changed=$(git diff --name-only "$fork" "$head" -- "$plugin")
else
  changed=$(git diff --name-only "$fork" -- "$plugin" && git ls-files --others --exclude-standard -- "$plugin")
fi
[ -n "$changed" ] || exit 0

number='(0|[1-9][0-9]*)'
version() {
  local value
  value=$(jq -er .version) || { echo "$1 has no readable version" >&2; return 1; }
  [[ $value =~ ^$number\.$number\.$number$ ]] || { echo "$1 has version $value, not MAJOR.MINOR.PATCH without leading zeroes" >&2; return 1; }
  echo "$value"
}
content() { if [ -n "$head" ]; then git show "$head:$1"; else cat "$1"; fi; }
# Each lookup is an assignment of its own, so a git command that fails ends the script instead of reading as "no such file".
own=
for path in "$manifest" plugin.json .antigravity-plugin/plugin.json; do
  file=$plugin/$path
  if [ -n "$head" ]; then
    found=$(git ls-tree --name-only "$head" -- "$file")
  else
    found=$(if [ -e "$file" ]; then echo "$file"; fi)
  fi
  if [ -z "$found" ]; then
    [ "$path" != "$manifest" ] || { echo "$plugin has no $manifest" >&2; exit 1; }
    continue
  fi
  value=$(content "$file" | version "$file")
  own=${own:-$value}
  if [ "$value" != "$own" ]; then
    echo "$plugin has two versions: $value in $path and $own in $manifest" >&2
    exit 1
  fi
done

published=$(git ls-tree --name-only "$base" -- "$plugin/$manifest")
[ -n "$published" ] || exit 0 # a new plugin
taken=$(git show "$base:$plugin/$manifest" | version "$plugin on $base")
if [ "$own" = "$taken" ] || [ "$(printf '%s\n%s\n' "$own" "$taken" | sort -V | tail -n 1)" != "$own" ]; then
  echo "$plugin changed, but its version $own is not above $taken on $base: raise it in the plugin's manifests" >&2
  exit 1
fi
