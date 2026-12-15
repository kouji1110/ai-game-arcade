#!/usr/bin/env bash
# Pulls the newest image and swaps the container when it, compose.yml or .env changed.
# Run every two minutes by the systemd user timer ai-arcade-update.timer (user ai-arcade).
# If the new image fails its health check, the previous one comes back and the new one
# is remembered as bad, so it is not tried again until a newer image appears.
set -euo pipefail
cd "$(dirname "$0")"

export DOCKER_HOST="${DOCKER_HOST:-unix://${XDG_RUNTIME_DIR}/docker.sock}"
IMAGE="ghcr.io/kouji1110/ai-game-arcade:latest"
COMPOSE=(docker compose --env-file .env -f compose.yml)
PORT="$(grep -E '^HOST_PORT=' .env | cut -d= -f2 || true)"
PORT="${PORT:-3040}"

exec 9>.update.lock
flock -n 9 || exit 0

docker pull -q "$IMAGE" > /dev/null
latest="$(docker image inspect -f '{{.Id}}' "$IMAGE")"
running="$(docker inspect -f '{{.Image}}' ai-arcade 2> /dev/null || true)"

config="$(cat compose.yml .env | sha256sum | cut -d' ' -f1)"
deployed="$(cat .deployed-config 2> /dev/null || true)"

[ "$latest" = "$running" ] && [ "$config" = "$deployed" ] && exit 0
[ -f .bad-image ] && [ "$(cat .bad-image)" = "$latest" ] && exit 0

[ -n "$running" ] && docker tag "$running" ai-arcade:previous

healthy() {
  for _ in $(seq 1 12); do
    curl -fs "http://127.0.0.1:${PORT}/healthz" > /dev/null && return 0
    sleep 5
  done
  return 1
}

IMAGE="$IMAGE" "${COMPOSE[@]}" up -d --remove-orphans
if healthy; then
  rm -f .bad-image
  echo "$config" > .deployed-config
  docker image prune -f > /dev/null
  echo "[ai-arcade] updated to ${latest}"
  exit 0
fi

echo "[ai-arcade] health check failed for ${latest}" >&2
docker logs --tail 50 ai-arcade >&2 || true
echo "$latest" > .bad-image
if [ -n "$running" ]; then
  IMAGE="ai-arcade:previous" "${COMPOSE[@]}" up -d --remove-orphans
  healthy && echo "[ai-arcade] rolled back to ${running}" >&2
fi
exit 1
