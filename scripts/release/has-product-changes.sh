#!/usr/bin/env bash
# Print whether the checked commit changes the shipped product since its stable tag.
set -euo pipefail

candidate=$(git rev-parse --verify "${1:?expected checked commit}^{commit}")
baseline=$(git describe --first-parent --tags --abbrev=0 \
  --match 'v[0-9]*.[0-9]*.[0-9]*' --exclude '*-*' "$candidate") || {
  echo "Cannot find a stable release tag for $candidate" >&2
  exit 1
}
if [[ ! "$baseline" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid stable release tag: $baseline" >&2
  exit 1
fi

# A new version in a manifest is no product change; any other change in it is.
manifests=(plugins/vh-adlc/plugin.json plugins/vh-adlc/.claude-plugin/plugin.json plugins/vh-adlc/.antigravity-plugin/plugin.json)
if git diff --quiet --no-renames "$baseline" "$candidate" -- \
  go.mod go.sum .goreleaser.yml cmd/vh-adlc/ internal/ plugins/vh-adlc/ \
  ':(exclude,glob)**/testdata/**' ':(exclude,glob)**/*_test.go' \
  ':(exclude)internal/testrepo/' \
  "${manifests[@]/#/:(exclude)}" \
  ':(exclude)plugins/vh-adlc/vh-adlc.lock.json'; then
  for manifest in "${manifests[@]}"; do
    if git diff --quiet "$baseline" "$candidate" -- "$manifest"; then
      continue
    elif [[ $? != 1 ]]; then
      exit 1
    fi
    if ! git cat-file -e "$baseline:$manifest" || ! git cat-file -e "$candidate:$manifest"; then
      echo true
      exit 0
    fi
    before=$(git show "$baseline:$manifest" | jq -ceS 'del(.version)')
    after=$(git show "$candidate:$manifest" | jq -ceS 'del(.version)')
    if [[ "$before" != "$after" ]]; then
      echo true
      exit 0
    fi
  done
  echo false
elif [[ $? == 1 ]]; then
  echo true
else
  exit 1
fi
