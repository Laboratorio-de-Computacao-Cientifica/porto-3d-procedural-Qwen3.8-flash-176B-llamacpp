#!/usr/bin/env bash
# Starts the Porto 3D dev server (http://localhost:4321) in the background.
set -euo pipefail
cd "$(dirname "$0")"

PORT=4321
PIDFILE=.dev-server.pid
mkdir -p tmp
LOG=tmp/dev-server.log

if [[ -f "$PIDFILE" ]] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
    echo "Already running (PID $(cat "$PIDFILE")) → http://localhost:${PORT}/"
    exit 0
fi

if curl -sf "http://localhost:${PORT}/" >/dev/null 2>&1; then
    echo "Another dev server is already serving port ${PORT}; stop it first." >&2
    exit 1
fi

# setsid puts the server in its own process group, so stop.sh can kill
# npm and its vite child together.
setsid npm run dev > "$LOG" 2>&1 &
echo $! > "$PIDFILE"

PID=$(cat "$PIDFILE")
for _ in {1..30}; do
    if curl -sf "http://localhost:${PORT}/" >/dev/null 2>&1; then
        echo "Porto 3D running at http://localhost:${PORT}/ (PID ${PID}, log: ${LOG})"
        exit 0
    fi
    if ! kill -0 "$PID" 2>/dev/null; then
        echo "Server died at startup. Last log lines:" >&2
        tail -5 "$LOG" >&2
        rm -f "$PIDFILE"
        exit 1
    fi
    sleep 0.5
done

echo "Server did not respond on port ${PORT}. Check ${LOG}." >&2
exit 1
