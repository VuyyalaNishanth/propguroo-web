#!/usr/bin/env bash
# Run once on the server, as root: bash deploy/setup.sh
# Asks for the admin email and the mailbox, makes the secret keys, and turns on the daily backup.
# The answers stay on this server. Running it again keeps the keys and asks only for the email settings.
set -euo pipefail
umask 077
HERE=$(cd "$(dirname "$0")" && pwd)
CONF=/etc/propguroo; ENV=$CONF/app.env; DATA=/var/lib/propguroo
[ "$(id -u)" = 0 ] || { echo "Please run this as root."; exit 1; }
if [ -d "$DATA/pg" ] && [ ! -f "$ENV" ]; then
  echo "This server already has leads in the built-in database ($DATA/pg)."
  echo "They must be moved first, so nothing was changed. Send this message to Claude."
  exit 1
fi
EMAIL='^[^[:space:]@,]+@[^[:space:]@,]+\.[^[:space:]@,]+$'
ask() { local v; while :; do read -rp "$1" v; v=${v:-${3:-}}; [[ $v =~ $2 ]] && { printf '%s' "$v"; return; }; echo "  That does not look right, please try again." >&2; done; }

echo "1. The first admin of the staff panel. Login codes go to this address."
ADMIN=$(ask "   Admin email: " "$EMAIL")
echo "2. The mailbox that sends login codes and new enquiries."
HOST=$(ask "   Mail server [smtp.hostinger.com]: " '^[A-Za-z0-9.-]+$' smtp.hostinger.com)
USERNAME=$(ask "   Mailbox address [helpguroo@propguroo.com]: " "$EMAIL" helpguroo@propguroo.com)
PASS=""; while [ -z "$PASS" ]; do read -rsp "   Mailbox password (not shown while typing): " PASS; echo; done
TO=$(ask "   Send new enquiries to [$USERNAME]: " "$EMAIL" "$USERNAME")

mkdir -p "$CONF" "$DATA" /var/lib/propguroo-db /var/backups/propguroo
old() { [ -f "$ENV" ] && sed -n "s/^$1=//p" "$ENV" || true; }
DB_PASSWORD=$(old DB_PASSWORD); PHONE_KEY=$(old PHONE_KEY)
cat > "$ENV.new" <<CONFIG
DB_PASSWORD=${DB_PASSWORD:-$(openssl rand -hex 24)}
PHONE_KEY=${PHONE_KEY:-$(openssl rand -hex 32)}
ADMIN_EMAILS=$ADMIN
CONFIG
mv "$ENV.new" "$ENV"
# The quotes are taken off again by the website, so any password works.
printf 'SMTP_HOST=%s\nSMTP_PORT=465\nSMTP_USER=%s\nSMTP_PASS="%s"\nLEADS_TO=%s\n' "$HOST" "$USERNAME" "$PASS" "$TO" > "$DATA/mail.env"
chown -R 1000:1000 "$DATA"

# 21:00 UTC is 2:30 am in Bangalore.
printf 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\n0 21 * * * root bash %s/backup.sh >> /var/log/propguroo-backup.log 2>&1\n' "$HERE" > /etc/cron.d/propguroo-backup
chmod 644 /etc/cron.d/propguroo-backup
echo "DONE. Next: bash deploy/deploy.sh"
