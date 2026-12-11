#!/bin/sh
set -e

python -c "import backend.asgi"
python scripts/seed_events.py

exec uvicorn backend.web:app \
  --host 0.0.0.0 \
  --port "${PORT:-10000}"
