#!/bin/sh
# Início do contêiner (Render ou docker run): aplica as migrações (todas só acrescentam) e sobe a
# API, que também serve o frontend. Se a migração falhar, a API não sobe e o deploy anterior fica.
# O IP do cliente atrás do proxy é lido pela própria API (IRIS_PROXY_SALTOS, backend/seguranca.py):
# o --proxy-headers do uvicorn com FORWARDED_ALLOW_IPS=* aceitava o IP que o cliente inventasse.
set -eu
alembic upgrade head
exec uvicorn backend.main:create_app --factory \
  --host 0.0.0.0 --port "${PORT:-8000}" \
  --no-proxy-headers --timeout-graceful-shutdown 20
