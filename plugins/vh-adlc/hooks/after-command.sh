#!/bin/sh
# Runs after every shell command of every chat, in every repository, so it starts Bun only for a command that can
# merge or push. hook.ts looks closely; this only has to let everything through that hook.ts acts on.
input=$(cat)
case $input in *push* | *merge*) ;; *) exit 0 ;; esac
command -v bun >/dev/null 2>&1 || exit 0
printf '%s' "$input" | bun "${0%/*}/../scripts/items/hook.ts"
