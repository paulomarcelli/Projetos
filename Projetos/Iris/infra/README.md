# `infra/` · Docker, deploy e infraestrutura

Hoje a infraestrutura é só o `docker-compose.yml` na raiz, que sobe o PostgreSQL 16 com pgvector para desenvolvimento.

Deploy (Fase 6): `Dockerfile`, `.dockerignore` e `render.yaml` na pasta do projeto, e `infra/iniciar.sh` (migrações + API). Passo a passo em `docs/HOSPEDAGEM.md`.
