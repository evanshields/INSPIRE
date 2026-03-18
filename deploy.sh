#!/bin/bash
set -e

APP_DIR="/var/www/inspire"
PROCESS_NAME="inspire"
LOG_PREFIX="[deploy $(date '+%Y-%m-%d %H:%M:%S')]"

echo "$LOG_PREFIX Starting deploy..."
cd "$APP_DIR"

# Pull latest from main
echo "$LOG_PREFIX Pulling latest..."
git pull origin main

# Install dependencies if lockfile changed
echo "$LOG_PREFIX Installing dependencies..."
npm ci --production=false

# Build
echo "$LOG_PREFIX Building..."
npm run build

# Restart PM2
echo "$LOG_PREFIX Restarting PM2..."
pm2 restart "$PROCESS_NAME"

# Wait and verify
sleep 3
STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/)
if [ "$STATUS" = "200" ] || [ "$STATUS" = "307" ]; then
  echo "$LOG_PREFIX Deploy successful (HTTP $STATUS)"
else
  echo "$LOG_PREFIX WARNING: Got HTTP $STATUS — check logs"
  pm2 logs "$PROCESS_NAME" --lines 20 --nostream
fi
