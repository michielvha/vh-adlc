#!/bin/bash
set -euo pipefail
umask 077

if [[ $# != 5 || "$1" == "$2" ]]; then
    printf 'Usage: %s A_UUID B_UUID A_PANE_PNG B_PANE_PNG RETURN_TO_A_PANE_PNG\n' "$0" >&2
    exit 2
fi

source_dir=$(cd -- "$(dirname -- "$0")" && pwd)
work_dir=$(mktemp -d "${TMPDIR:-/tmp}/vh-adlc-pane-ids.XXXXXXXX")
trap 'rm -rf -- "$work_dir"' EXIT
/usr/bin/xcrun clang -Wall -Wextra -Werror -fobjc-arc -framework Foundation -framework Vision \
    "$source_dir/pane-image-ids.m" -o "$work_dir/pane-image-ids"

check_pane() {
    local screenshot=$1 expected=$2 other=$3 observed
    observed=$("$work_dir/pane-image-ids" "$screenshot")
    if ! printf '%s\n' "$observed" | grep -Fxq -- "$expected"; then
        printf 'Expected fixture UUID missing in %s\n' "${screenshot##*/}" >&2
        return 1
    fi
    if printf '%s\n' "$observed" | grep -Fxq -- "$other"; then
        printf 'Other fixture UUID visible in %s\n' "${screenshot##*/}" >&2
        return 1
    fi
    printf 'Verified %s\n' "${screenshot##*/}"
}

check_pane "$3" "$1" "$2"
check_pane "$4" "$2" "$1"
check_pane "$5" "$1" "$2"
