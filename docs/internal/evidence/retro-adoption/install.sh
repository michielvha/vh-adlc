#!/usr/bin/env bash
# Verify both installed marketplaces and the adoption commands against this checkout.
# Usage: bash docs/internal/evidence/retro-adoption/install.sh <empty folder outside the home directory>
set -euo pipefail

checkout=$(git rev-parse --show-toplevel)
exec bash "$checkout/docs/internal/evidence/session-retrospective/install.sh" "$@"
