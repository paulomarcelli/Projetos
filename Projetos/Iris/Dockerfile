# Imagem do Projeto Iris para hospedagem (Fase 6; docs/HOSPEDAGEM.md). Um processo só serve o
# frontend (build do Vite) e a API no mesmo domínio: sem CORS, cookies de sessão de primeira parte.
# Versões travadas; a pasta de contexto é Projetos/Iris.

# 1) Frontend: build estático (frontend/dist).
FROM node:22.12.0-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# 2) API: Python 3.12 com as dependências do uv.lock (sem o grupo dev). PyTorch só de CPU.
FROM python:3.12.8-slim-bookworm AS app
COPY --from=ghcr.io/astral-sh/uv:0.11.32 /uv /usr/local/bin/uv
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
