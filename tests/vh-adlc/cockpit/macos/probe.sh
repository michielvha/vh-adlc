#!/bin/bash
set -euo pipefail
umask 077

app="$HOME/Applications/vh-adlc Desktop Probe.app"
if [[ ! -d "$app" ]]; then
    printf 'Install vh-adlc Desktop Probe before running this command\n' >&2
    exit 1
fi

logs=$(mktemp -d "${TMPDIR:-/tmp}/vh-adlc-probe.XXXXXXXX")
trap 'rm -rf -- "$logs"' EXIT
/usr/bin/open -n -g -a "$app" --stdout "$logs/stdout" --stderr "$logs/stderr" --args "$@"

for (( attempt = 0; attempt < 50; attempt++ )); do
    if [[ -s "$logs/stdout" ]] && IFS= read -r result < "$logs/stdout"; then
        printf '%s\n' "$result"
        case "$result" in
            'Captured one disposable test window'|'Screen Recording granted') exit 0 ;;
            'Screen Recording requires owner approval') exit 2 ;;
            *) exit 1 ;;
        esac
    fi
    sleep 0.5
done

printf 'No response from vh-adlc Desktop Probe\n' >&2
if [[ -s "$logs/stderr" ]]; then cat "$logs/stderr" >&2; fi
exit 1
