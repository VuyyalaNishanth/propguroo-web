#!/usr/bin/env bash
# Saves the database, photos, documents and keys to /var/backups/propguroo and keeps 14 days. Runs every night.
# The file holds the keys that open the buyers' numbers, so it must only be copied to a private place.
set -euo pipefail
umask 077
DIR=${BACKUP_DIR:-/var/backups/propguroo}
mkdir -p "$DIR"
TMP=$(mktemp -d "$DIR/.making.XXXXXX")
trap 'rm -rf "$TMP"' EXIT
docker exec propguroo-db pg_dump -U propguroo -Fc propguroo > "$TMP/database.dump"
# Proves that the file can be read before older backups are removed.
docker exec -i propguroo-db pg_restore --list < "$TMP/database.dump" > /dev/null
cp /etc/propguroo/app.env "$TMP/app.env"
# Code 1 only means that a file changed while it was read.
tar -C /var/lib -czf "$TMP/files.tar.gz" propguroo || [ $? -eq 1 ]
OUT="$DIR/propguroo-$(date -u +%Y%m%d-%H%M%S).tar"
tar -C "$TMP" -cf "$TMP/all.tar" database.dump app.env files.tar.gz
mv "$TMP/all.tar" "$OUT"
find "$DIR" -maxdepth 1 -name 'propguroo-*.tar' -mtime +14 -delete
echo "$(date -u +%FT%TZ) saved $OUT ($(du -h "$OUT" | cut -f1))"
