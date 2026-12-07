# Imagem do Projeto Iris para hospedagem (Fase 6; docs/HOSPEDAGEM.md). Um processo só serve o
# frontend (build do Vite) e a API no mesmo domínio: sem CORS, cookies de sessão de primeira parte.
# Imagens-base fixadas por digest (B5 da rev6; a tag fica só para leitura). Contexto: Projetos/Iris.
# Para atualizar: docker pull <imagem:tag> e docker image inspect --format '{{index .RepoDigests 0}}'.

# 1) Frontend: build estático (frontend/dist).
FROM node:22.12.0-bookworm-slim@sha256:35531c52ce27b6575d69755c73e65d4468dba93a25644eed56dc12879cae9213 AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# 2) API: Python 3.12 com as dependências do uv.lock (sem o grupo dev). PyTorch só de CPU.
FROM python:3.12.8-slim-bookworm@sha256:2199a62885a12290dc9c5be3ca0681d367576ab7bf037da120e564723292a2f0 AS app
COPY --from=ghcr.io/astral-sh/uv:0.11.32@sha256:df4cae8f3a96d175e2e5f992e597550000edbe78fdc2594d5cd8de1a217f504c /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/app/.venv \
    PYTHONUNBUFFERED=1
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY . .
RUN uv sync --frozen --no-dev
COPY --from=frontend /app/frontend/dist ./frontend/dist

# Sem root. data/ guarda os PDFs e o cache dos modelos locais (efêmero sem disco persistente).
RUN useradd --create-home --uid 10001 iris && mkdir -p data/documents data/hf && chown -R iris data
USER iris
ENV PATH=/app/.venv/bin:$PATH \
    HF_HOME=/app/data/hf \
    STORAGE_DIR=/app/data/documents \
    APP_ENV=production
EXPOSE 8000
CMD ["sh", "infra/iniciar.sh"]
