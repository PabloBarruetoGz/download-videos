#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
url="${DV_URL:-http://127.0.0.1:4040}"
curl --retry 12 --retry-delay 2 --retry-connrefused -fsS "$url/health"
curl -fsS "$url/" >/dev/null
