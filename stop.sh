#!/usr/bin/env bash
# Stops the Porto 3D dev server started by start.sh.
set -euo pipefail
cd "$(dirname "$0")"

PIDFILE=.dev-server.pid
if [[ ! -f "$PIDFILE" ]]; then
    echo "Not running (no ${PIDFILE})."
    exit 0
fi

PID=$(cat "$PIDFILE")
if kill -0 "$PID" 2>/dev/null; then
    kill -- -"$PID" 2>/dev/null || kill "$PID"   # whole process group (setsid)
    echo "Porto 3D stopped."
else
    echo "Stale ${PIDFILE} (PID ${PID} not running); removing it."
fi
rm -f "$PIDFILE"
