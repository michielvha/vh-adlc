#!/bin/sh
set -eu
stage=$1
shift
/runtime/bun /runner/boundary.ts "$stage"
exec "$@"
