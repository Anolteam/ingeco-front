#!/bin/sh
set -e

# If /app is empty (e.g. newly mounted empty volume), restore files from template
if [ ! -f /app/package.json ]; then
    echo "[FRONT] No package.json found in /app, restoring from pre-cloned template..."
    cp -rn /app-template/. /app/ 2>/dev/null || cp -r /app-template/. /app/
fi

# Ensure node_modules exists (e.g. if host volume masked it)
if [ ! -d "/app/node_modules" ] || [ -z "$(ls -A /app/node_modules 2>/dev/null)" ]; then
    echo "[FRONT] Installing / restoring node_modules..."
    if [ -d "/app-template/node_modules" ] && [ -n "$(ls -A /app-template/node_modules 2>/dev/null)" ]; then
        cp -rn /app-template/node_modules /app/ 2>/dev/null || npm install
    else
        npm install
    fi
fi

echo "[FRONT] Starting frontend development server with hot reload..."
exec "$@"
