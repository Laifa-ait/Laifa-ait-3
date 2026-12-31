#!/usr/bin/env bash
set -euo pipefail

# Explicit local smoke profile (100 VUs max against local server + Firestore emulator).
# Never substitutes for the 1000-VU staging load test profile.
EPHEMERAL_CSRF_SECRET="${CSRF_SECRET:-$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")}"
EPHEMERAL_OTP_SECRET="${OTP_SECRET:-$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")}"

NODE_ENV=production PORT=3000 CSRF_SECRET="$EPHEMERAL_CSRF_SECRET" OTP_SECRET="$EPHEMERAL_OTP_SECRET" node dist-server/server.cjs &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT

LIVE=false
for _ in $(seq 1 30); do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "ERROR: Local production server exited prematurely before becoming live." >&2
    exit 1
  fi
  if curl -sf http://127.0.0.1:3000/api/v1/health/live >/dev/null; then
    LIVE=true
    break
  fi
  sleep 1
done

if [[ "$LIVE" != "true" ]]; then
  echo "ERROR: Local production server failed to become live on port 3000 within 30s." >&2
  exit 1
fi

curl -sf http://127.0.0.1:3000/api/v1/health/live
echo ""

READY=false
READY_BODY=""
for _ in $(seq 1 15); do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "ERROR: Local production server exited prematurely during readiness check." >&2
    exit 1
  fi
  READY_BODY="$(curl -sf http://127.0.0.1:3000/api/v1/health/ready || true)"
  if [[ -n "$READY_BODY" ]] && node -e '
    const payload = JSON.parse(process.argv[1]);
    if (
      payload.status === "ready" &&
      payload.firebase === "ok" &&
      payload.firestoreCheck === "live" &&
      payload.frontend === "ok"
    ) {
      process.exit(0);
    }
    process.exit(1);
  ' "$READY_BODY" 2>/dev/null; then
    READY=true
    break
  fi
  sleep 1
done

if [[ "$READY" != "true" ]]; then
  echo "ERROR: Local production server failed /api/v1/health/ready check (expected status=ready, firebase=ok, firestoreCheck=live, frontend=ok). Last body: ${READY_BODY}" >&2
  exit 1
fi

echo "$READY_BODY"
BASE_URL=http://127.0.0.1:3000 K6_PROFILE=smoke-local k6 run k6/load-test.js
