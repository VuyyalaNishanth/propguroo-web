#!/usr/bin/env bash
# Builds and starts the website: git pull && bash deploy/deploy.sh
# The old version keeps running while the new one is built. Only the propguroo containers are touched.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ENV=/etc/propguroo/app.env
[ -f "$ENV" ] || { echo "Run deploy/setup.sh first. Nothing was changed."; exit 1; }
dc() { docker compose --env-file "$ENV" -f "$HERE/docker-compose.yml" "$@"; }

if docker ps --format '{{.Names}}' | grep -qx propguroo-db; then bash "$HERE/backup.sh"; fi
if docker image inspect propguroo-web:latest >/dev/null 2>&1; then docker tag propguroo-web:latest propguroo-web:previous; fi
dc build web

# The first version ran without a project name. Its container has to make room for the new one. Its data stays.
P=$(docker inspect propguroo-web --format '{{index .Config.Labels "com.docker.compose.project"}}' 2>/dev/null || true)
if docker inspect propguroo-web >/dev/null 2>&1 && [ "$P" != propguroo ]; then docker rm -f propguroo-web; fi
dc up -d

for _ in $(seq 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:3200/api/health 2>/dev/null && curl -fsS -o /dev/null http://127.0.0.1:3200/; then
    echo "DONE: the website and its database are running."
    exit 0
  fi
  sleep 2
done
echo "The new version did not start. Its last messages:"
docker logs --tail 30 propguroo-web || true
echo "To go back: docker tag propguroo-web:previous propguroo-web:latest, then"
echo "  docker compose --env-file $ENV -f $HERE/docker-compose.yml up -d --no-build"
exit 1
