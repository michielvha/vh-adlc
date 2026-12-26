#!/usr/bin/env bash
# Print the CI run that this repository's pull request <url> started at <commit>, or nothing while there is none.
# lock.yml merges on that run, so a run of another PR or repository, or one older than the PR, never counts.
set -euo pipefail

number=${1:?expected a pull request URL} head=${2:?expected its head commit}
number=${number##*/}
pull=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$number")
gh api "repos/$GITHUB_REPOSITORY/actions/workflows/ci.yml/runs?event=pull_request&head_sha=$head&per_page=100" |
  jq -r --argjson pull "$pull" --arg head "$head" --arg repository "$GITHUB_REPOSITORY" '
    [.workflow_runs[]
      | select(.event == "pull_request" and .head_sha == $head and .head_repository.full_name == $repository)
      | select(.created_at >= $pull.created_at and any(.pull_requests[]; .number == $pull.number))]
    | max_by(.created_at).id // empty'
