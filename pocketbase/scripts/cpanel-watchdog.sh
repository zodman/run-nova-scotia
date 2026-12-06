#!/usr/bin/env bash
# cpanel-watchdog.sh
#
# Keeps PocketBase running on 127.0.0.1:8090 on cPanel accounts.
# Add to cPanel -> Cron Jobs (every 5 minutes):
#   */5 * * * * /home/YOUR_CPANEL_USER/pocketbase/cpanel-watchdog.sh >/dev/null 2>&1

set -euo pipefail

PB_HOME="${PB_HOME:-$HOME/pocketbase}"
PB_BIN="$PB_HOME/pocketbase"
PB_DATA="$PB_HOME/pb_data"
PB_HOOKS="$PB_HOME/pb_hooks"
PB_MIGRATIONS="$PB_HOME/pb_migrations"
PB_LOG="$PB_HOME/pb.log"
UPLOADS_DIR="${UPLOADS_DIR:-$HOME/public_html/uploads}"

# Ensure uploads directory & storage symlink exist
mkdir -p "$UPLOADS_DIR" "$PB_DATA"
if [ ! -e "$PB_DATA/storage" ]; then
  ln -s "$UPLOADS_DIR" "$PB_DATA/storage"
fi

# Start PocketBase if not already running
if ! pgrep -f "$PB_BIN serve" >/dev/null 2>&1; then
  nohup "$PB_BIN" serve \
    --http="127.0.0.1:8090" \
    --dir="$PB_DATA" \
    --hooksDir="$PB_HOOKS" \
    --migrationsDir="$PB_MIGRATIONS" \
    >>"$PB_LOG" 2>&1 &
fi
