#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

command -v relate >/dev/null 2>&1 || {
  echo "Relate est requis. Installez-le depuis https://relatedb.ai/docs/get-started/install" >&2
  exit 1
}
command -v python3 >/dev/null 2>&1 || { echo "Python 3 est requis." >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "Node.js et npm sont requis." >&2; exit 1; }

STORE_DIR="${CIVILGRAPH_STORE_DIR:-$ROOT_DIR/data/civilgraph-demo-v3}"
AUTH_FILE="$ROOT_DIR/data/civilgraph-demo-v3.auth-token"
BIND_HOST="${CIVILGRAPH_BIND_HOST:-0.0.0.0}"

if [[ ! -f "$STORE_DIR/manifest.json" ]]; then
  echo "Initialisation du store Relate dans $STORE_DIR"
  mkdir -p "$STORE_DIR"
  relate --database "$STORE_DIR" -c "$(cat data/civilgraph-demo.cypher)"
fi

if [[ ! -d ".venv" ]]; then
  python3 -m venv .venv
fi
. .venv/bin/activate
python -m pip install -r requirements.txt

if [[ ! -f .env ]]; then
  cp .env.example .env
fi
python3 - "$ROOT_DIR/.env" "$AUTH_FILE" <<'PY'
from pathlib import Path
import sys

env_path = Path(sys.argv[1])
auth_path = sys.argv[2]
text = env_path.read_text(encoding="utf-8")
lines = []
replaced = False
for line in text.splitlines():
    if line.startswith("RELATE_AUTH_FILE="):
        lines.append(f"RELATE_AUTH_FILE={auth_path}")
        replaced = True
    else:
        lines.append(line)
if not replaced:
    lines.append(f"RELATE_AUTH_FILE={auth_path}")
env_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
PY

cleanup() {
  status=$?
  trap - EXIT INT TERM
  [[ -n "${FRONTEND_PID:-}" ]] && kill "$FRONTEND_PID" 2>/dev/null || true
  [[ -n "${BACKEND_PID:-}" ]] && kill "$BACKEND_PID" 2>/dev/null || true
  [[ -n "${RELATE_PID:-}" ]] && kill "$RELATE_PID" 2>/dev/null || true
  wait 2>/dev/null || true
  exit "$status"
}
trap cleanup EXIT INT TERM

relate serve --database "$STORE_DIR" --http 7474 > .civilgraph-relate.log 2>&1 &
RELATE_PID=$!
for _ in {1..40}; do
  [[ -f "$AUTH_FILE" ]] && break
  sleep 0.25
done
[[ -f "$AUTH_FILE" ]] || { cat .civilgraph-relate.log >&2; exit 1; }

python -m uvicorn app.main:app --app-dir backend --host "$BIND_HOST" --port 8000 > .civilgraph-backend.log 2>&1 &
BACKEND_PID=$!
for _ in {1..40}; do
  if curl -fsS http://127.0.0.1:8000/api/health >/tmp/civilgraph-health.json 2>/dev/null; then break; fi
  sleep 0.25
done
cat /tmp/civilgraph-health.json 2>/dev/null || { cat .civilgraph-backend.log >&2; exit 1; }

if [[ ! -d frontend/node_modules ]]; then
  (cd frontend && npm ci)
fi

echo
printf 'CivilGraph est prêt. Ouvrez http://127.0.0.1:5173\n'
printf 'API : http://127.0.0.1:8000/docs\n'
printf 'Santé : http://127.0.0.1:8000/api/health\n'
printf 'Ctrl+C arrête les trois services.\n\n'
(cd frontend && npm run dev -- --host "$BIND_HOST") &
FRONTEND_PID=$!
wait "$FRONTEND_PID"
