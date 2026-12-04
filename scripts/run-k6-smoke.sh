#!/usr/bin/env bash
set -euo pipefail

# Explicit local smoke profile (100 VUs max against local server + Firestore emulator).
# Never substitutes for the 1000-VU staging load test profile.
EPHEMERAL_CSRF_SECRET="${CSRF_SECRET:-$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")}"

NODE_ENV=production PORT=3000 CSRF_SECRET="$EPHEMERAL_CSRF_SECRET" node dist-server/server.cjs &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT

READY=false
for _ in $(seq 1 30); do
  if curl -sf http://127.0.0.1:3000/api/v1/health/live >/dev/null; then
    READY=true
    break
  fi
  sleep 1
done

if [[ "$READY" != "true" ]]; then
  echo "ERROR: Local production server failed to become live on port 3000 within 30s."
  exit 1
fi

curl -sf http://127.0.0.1:3000/api/v1/health/live
echo ""
BASE_URL=http://127.0.0.1:3000 K6_PROFILE=smoke-local k6 run k6/load-test.js
