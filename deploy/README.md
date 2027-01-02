# Putting the website live

The website and its PostgreSQL database run as two Docker containers, `propguroo-web` and `propguroo-db`. The server's own Caddy sends propguroo.com to them. Other apps on the server are not touched.

## First time
```bash
cd /opt/propguroo-web && git pull
bash deploy/setup.sh      # asks for the admin email and the mailbox, makes the keys, turns on the daily backup
bash deploy/deploy.sh     # builds and starts; the old version runs until the new one is ready
```
Then log in at https://propguroo.com/admin with the admin email, and send one test enquiry.

If the other app's Caddy was set up again since, run `bash deploy/caddy-add.sh` once more.

## Every update
```bash
cd /opt/propguroo-web && git pull && bash deploy/deploy.sh
```

## Backups
Every night at 2:30 am, Bangalore time, to `/var/backups/propguroo`, kept for 14 days. The log is `/var/log/propguroo-backup.log`.
- Make one now: `bash deploy/backup.sh`
- Put one back: `bash deploy/restore.sh /var/backups/propguroo/<file>`

These files are on the same server, so also turn on the hosting company's own server backups. They contain the keys to buyers' numbers: never put them in this repository or in a chat.

## Secrets
They are only on the server: `/etc/propguroo/app.env` (database password, phone key, admin email) and `/var/lib/propguroo/mail.env` (mailbox). Without the phone key, saved numbers cannot be read.
