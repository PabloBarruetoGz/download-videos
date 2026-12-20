#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
env_file="${DV_ENV_FILE:-$PWD/.env.local}"
exec docker compose --env-file "$env_file" -f docker-compose.yml "$@"
