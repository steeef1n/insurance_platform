#!/usr/bin/env bash
# Локальный full-stack: postgres (embedded) + redis + backend :8000 + frontend :3000.
# Останавливается целиком по Ctrl+C.
set -euo pipefail

INFRA="$HOME/local-infra"
BACKEND="$HOME/InsurancePlatformPy"
FRONTEND="$HOME/InsurancePlatformFrontend"
PIDS=()

cleanup() { kill "${PIDS[@]}" 2>/dev/null || true; }
trap cleanup EXIT INT TERM

# postgres (уже запущен — пропускаем)
if ! "$INFRA/pg/bin/pg_ctl" -D "$INFRA/pgdata" status >/dev/null 2>&1; then
  "$INFRA/pg/bin/pg_ctl" -D "$INFRA/pgdata" -l "$INFRA/pg.log" -o "-p 5432 -k /tmp" start
fi

# redis
if ! ss -tln | grep -q ':6379 '; then
  REDIS_PASS=$(grep '^REDIS_PASSWORD=' "$BACKEND/.env" | cut -d= -f2)
  "$INFRA/redis-7.4.2/src/redis-server" --port 6379 --requirepass "$REDIS_PASS" &
  PIDS+=($!)
fi

# backend (PYTHONPATH очищаем — в шелле экспортирован путь hermes venv)
(cd "$BACKEND" && PYTHONPATH= .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000) &
PIDS+=($!)

# frontend
(cd "$FRONTEND" && ./node_modules/.bin/vite --host 127.0.0.1 --port 3000) &
PIDS+=($!)

echo "stack: postgres :5432, redis :6379, backend :8000, frontend http://127.0.0.1:3000"
wait
