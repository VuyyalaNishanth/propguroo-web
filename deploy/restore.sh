#!/usr/bin/env bash
# Puts a backup back: bash deploy/restore.sh /var/backups/propguroo/propguroo-….tar
# Everything saved after that backup is replaced, so it makes a fresh backup first and asks before it starts.
set -euo pipefail
umask 077
HERE=$(cd "$(dirname "$0")" && pwd)
FILE=${1:?Give the backup file}
ENV=/etc/propguroo/app.env
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
tar -C "$TMP" -xf "$FILE"
for f in database.dump app.env files.tar.gz; do [ -s "$TMP/$f" ] || { echo "$f is missing from this backup. Nothing was changed."; exit 1; }; done
read -rp "Replace the website's data with $(basename "$FILE")? Type yes: " A
[ "$A" = yes ] || { echo "Nothing was changed."; exit 1; }
bash "$HERE/backup.sh"
docker stop propguroo-web
docker exec -i propguroo-db pg_restore -U propguroo -d propguroo --clean --if-exists --single-transaction < "$TMP/database.dump"
tar -C /var/lib -xzf "$TMP/files.tar.gz"
# The saved numbers open only with the key they were saved with. The database keeps its own password.
KEY=$(grep '^PHONE_KEY=' "$TMP/app.env")
sed -i "s/^PHONE_KEY=.*/$KEY/" "$ENV"
docker compose --env-file "$ENV" -f "$HERE/docker-compose.yml" up -d --no-build
echo "DONE: restored $(basename "$FILE")."
