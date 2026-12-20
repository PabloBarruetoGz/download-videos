#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DV_TARGET_ENV:?required}" "${DV_PROMOTION_APPROVAL:?required}" "${DV_PROMOTION_ENV_FILE:?required}" "${DV_VERSION:?required}" "${DV_STATE_DIR:?required}"
case "$DV_TARGET_ENV" in preprod) port=4140;; prod) port=4240;; *) exit 1;; esac
[[ "$DV_PROMOTION_APPROVAL" == "$DV_TARGET_ENV" ]]
grep -qx 'enabled=true' "config/environments/$DV_TARGET_ENV/settings.properties"
[[ -r "$DV_PROMOTION_ENV_FILE" ]]
if [[ "$DV_TARGET_ENV" == prod ]]; then
  [[ "${DV_LOCAL_WORKTREE:-true}" == false ]]
  [[ -f "$DV_STATE_DIR/preprod-certified" && "$(cat "$DV_STATE_DIR/preprod-certified")" == "$DV_VERSION" ]]
fi
compose_promotion() {
  docker compose --env-file "$DV_PROMOTION_ENV_FILE" -p "download-videos-$DV_TARGET_ENV" -f docker-compose.yml "$@"
}
compose_promotion config --quiet
promotion_port="$(compose_promotion config --format json | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).services.web.ports[0].published))')"
[[ "$promotion_port" == "$port" ]]
promotion_data="$(compose_promotion config --format json | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).services.api.volumes.find(v=>v.target==="/media").source))')"
local_data="$(./scripts/compose.sh config --format json | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).services.api.volumes.find(v=>v.target==="/media").source))')"
[[ -n "$promotion_data" && "$promotion_data" != "$local_data" ]]
current_file="$DV_STATE_DIR/$DV_TARGET_ENV-current"
previous=""
if [[ -f "$current_file" ]]; then previous="$(cat "$current_file")"; fi
if [[ "$DV_TARGET_ENV" == prod ]]; then
  # Archive the independent media bind mount before deploying a certified version.
  data_dir="$(compose_promotion config --format json | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).services.api.volumes.find(v=>v.target==="/media").source))')"
  backup="$DV_STATE_DIR/prod-backup-$(date -u +%Y%m%dT%H%M%SZ)-$$.tar"
  docker run --rm --user 0 --mount "type=bind,source=$data_dir,target=/media,readonly" --entrypoint tar "download-videos-api:$DV_VERSION" -cf - -C /media . > "$backup"
  tar -tf "$backup" >/dev/null
fi
if ! compose_promotion up -d --no-build --wait --wait-timeout 180 || ! curl --retry 12 --retry-delay 2 -fsS "http://host.docker.internal:$port/health"; then
  if [[ -n "$previous" ]]; then DV_VERSION="$previous" compose_promotion up -d --no-build --wait --wait-timeout 180; fi
  exit 1
fi
printf '%s\n' "$DV_VERSION" > "$current_file"
