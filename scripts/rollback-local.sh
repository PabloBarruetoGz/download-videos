#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DV_STATE_DIR:?Set DV_STATE_DIR}"
previous="$(cat "$DV_STATE_DIR/previous")"
current="$(cat "$DV_STATE_DIR/current")"
[[ "$previous" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]]
DV_VERSION="$previous" ./scripts/compose.sh up -d --no-build --wait --wait-timeout 180
./scripts/health.sh
printf '%s\n' "$current" > "$DV_STATE_DIR/previous"
printf '%s\n' "$previous" > "$DV_STATE_DIR/current"
