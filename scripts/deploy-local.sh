#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DV_VERSION:?Set DV_VERSION to a unique image tag}"
: "${DV_STATE_DIR:?Set DV_STATE_DIR to the host state directory}"
mkdir -p "$DV_STATE_DIR"
previous=""
if [[ -f "$DV_STATE_DIR/current" ]]; then previous="$(cat "$DV_STATE_DIR/current")"; fi
if ! ./scripts/compose.sh up -d --no-build --wait --wait-timeout 180 || ! ./scripts/health.sh; then
  if [[ -n "$previous" ]]; then
    DV_VERSION="$previous" ./scripts/compose.sh up -d --no-build --wait --wait-timeout 180
  fi
  exit 1
fi
if [[ -n "$previous" && "$previous" != "$DV_VERSION" ]]; then
  printf '%s\n' "$previous" > "$DV_STATE_DIR/previous"
fi
printf '%s\n' "$DV_VERSION" > "$DV_STATE_DIR/current.tmp"
mv "$DV_STATE_DIR/current.tmp" "$DV_STATE_DIR/current"
