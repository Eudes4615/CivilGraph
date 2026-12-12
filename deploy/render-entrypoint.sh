#!/usr/bin/env bash
set -Eeuo pipefail

STORE_DIR="${CIVILGRAPH_STORE_DIR:-/app/data/civilgraph-demo-v3}"
AUTH_FILE="${RELATE_AUTH_FILE:-/app/data/civilgraph-demo-v3.auth-token}"
PORT="${PORT:-10000}"

if [[ ! -f "$STORE_DIR/manifest.json" ]]; then
  mkdir -p "$STORE_DIR"
  relate --database "$STORE_DIR" -c "$(cat /app/data/civilgraph-demo.cypher)"
fi

relate serve --database "$STORE_DIR" --http 7474 > /tmp/civilgraph-relate.log 2>&1 &
RELATE_PID=$!

cleanup() {
  status=$?
  trap - EXIT INT TERM
  kill "$RELATE_PID" 2>/dev/null || true
  wait "$RELATE_PID" 2>/dev/null || true
  exit "$status"
}
trap cleanup EXIT INT TERM

for _ in {1..80}; do
  if [[ -s "$AUTH_FILE" ]]; then
    break
  fi
  sleep 0.25
done

if [[ ! -s "$AUTH_FILE" ]]; then
  cat /tmp/civilgraph-relate.log >&2
  exit 1
fi

exec uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port "$PORT"
