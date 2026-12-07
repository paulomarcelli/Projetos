#!/bin/sh
# Início do contêiner (Render ou docker run): aplica as migrações (todas só acrescentam) e sobe a
# API, que também serve o frontend. Se a migração falhar, a API não sobe e o deploy anterior fica.
# Atrás do proxy do Render, --proxy-headers usa o IP do X-Forwarded-For (FORWARDED_ALLOW_IPS).
set -eu
alembic upgrade head
exec uvicorn backend.main:create_app --factory \
  --host 0.0.0.0 --port "${PORT:-8000}" \
  --proxy-headers --timeout-graceful-shutdown 20
