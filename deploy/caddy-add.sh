#!/usr/bin/env bash
# Adds propguroo.com to the Caddy that already runs on this server, without
# touching the other sites. Safe to run again (e.g. after the other app redeploys).
# It checks the new config before reloading, and undoes its change if the check fails.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)

C=$(docker ps --filter name=caddy -q | head -1)
[ -n "$C" ] || { echo "No running Caddy container found. Nothing changed."; exit 1; }

ARGS=$(docker inspect "$C" --format '{{join .Args " "}}')
CFG=$(printf '%s\n' "$ARGS" | sed -n 's/.*--config[ =]\([^ ]*\).*/\1/p')
case "$CFG" in
  /etc/caddy/edge/*) ;;
  *) echo "Caddy's config isn't where expected (args: $ARGS). Nothing changed. Send this to Claude."; exit 1 ;;
esac

EDGE=$(docker inspect "$C" --format '{{range .Mounts}}{{if eq .Destination "/etc/caddy/edge"}}{{.Source}}{{end}}{{end}}')
HOSTCFG="$EDGE/${CFG#/etc/caddy/edge/}"
[ -f "$HOSTCFG" ] || { echo "Can't find $HOSTCFG. Nothing changed."; exit 1; }

BACKUP=""
cp "$HERE/propguroo.caddy" "$EDGE/propguroo.caddy"
if ! grep -qx 'import propguroo.caddy' "$HOSTCFG"; then
  BACKUP="$HOSTCFG.before-propguroo"
  cp "$HOSTCFG" "$BACKUP"
  printf '\n# PropGuroo website (added by propguroo-web/deploy/caddy-add.sh)\nimport propguroo.caddy\n' >> "$HOSTCFG"
fi

echo "Checking the new Caddy config..."
if docker exec "$C" caddy validate --config "$CFG" --adapter caddyfile; then
  if docker exec "$C" caddy reload --config "$CFG" --adapter caddyfile; then
    echo "DONE: propguroo.com added to Caddy. Other sites unchanged."
  else
    echo "Config is valid but the reload command failed. Nothing is broken; send this output to Claude."
  fi
else
  echo "Check FAILED, undoing the change. Other sites are unaffected."
  [ -n "$BACKUP" ] && cp "$BACKUP" "$HOSTCFG"
  rm -f "$EDGE/propguroo.caddy"
  exit 1
fi
