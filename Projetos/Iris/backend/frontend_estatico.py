"""O build do frontend (Vite, `frontend/dist`) servido pela própria API: mesma origem, sem CORS.

Liga com `IRIS_FRONTEND_DIST` (padrão: `frontend/dist`, se existir). Arquivos que existem são
servidos como estão (`/assets/...` com cache longo, porque o nome leva o hash). Qualquer outro GET
que peça HTML e não seja rota da API recebe o `index.html` (as rotas do React Router, como
`/app/...` e `/entrar`). Pedidos da API que não existem continuam com 404 em JSON.

Um `/assets/...` que não existe também é 404: depois de um deploy, a aba aberta pede o
pedaço antigo, e o `index.html` com 200 deixava a tela em branco (HTML lido como JavaScript).

Texto (JS, CSS, HTML, SVG, JSON) sai comprimido com gzip quando o navegador aceita. Só aqui, nos
arquivos públicos: as respostas da API não passam por isto, nem o fluxo da conversa (SSE).
"""

from __future__ import annotations

from pathlib import Path

from starlette.datastructures import Headers
from starlette.middleware.gzip import GZipMiddleware
from starlette.responses import FileResponse, JSONResponse, Response
from starlette.types import Receive, Scope, Send

# Prefixos da API: nunca caem no index.html.
PREFIXOS_DA_API = (
    "/auth",
    "/documents",
    "/health",
    "/news",
    "/fontes",
    "/graph",
    "/search",
    "/conversation",
    "/prospective",
    "/optimizer",
    "/docs",
    "/redoc",
    "/openapi.json",
)

# Fontes woff2 e imagens já vêm comprimidas.
COMPRIMIVEIS = {".js", ".css", ".html", ".svg", ".json", ".txt", ".webmanifest"}


class FrontendEstatico:
    def __init__(self, pasta: Path) -> None:
        self.pasta = pasta.resolve()
        self.index = self.pasta / "index.html"

    def _arquivo(self, caminho: str) -> Path | None:
        alvo = (self.pasta / caminho.lstrip("/")).resolve()
        if alvo.is_file() and alvo.is_relative_to(self.pasta):
            return alvo
        return None

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        caminho = scope["path"]
        resposta: Response
        if scope["method"] not in ("GET", "HEAD") or caminho.startswith(PREFIXOS_DA_API):
            resposta = JSONResponse({"detail": "Not Found"}, status_code=404)
        elif (arquivo := self._arquivo(caminho)) is None and caminho.startswith("/assets/"):
            resposta = JSONResponse(
                {"detail": "Not Found"}, status_code=404, headers={"Cache-Control": "no-store"}
            )
        elif arquivo is not None:
            cache = (
                "public, max-age=31536000, immutable"
                if caminho.startswith("/assets/")
                else "no-cache"
            )
            resposta = FileResponse(arquivo, headers={"Cache-Control": cache})
        else:
            resposta = FileResponse(self.index, headers={"Cache-Control": "no-cache"})
        alvo = getattr(resposta, "path", None)
        # Pedido de um pedaço do arquivo (Range) vai sem compressão: os bytes têm de bater.
        if alvo and Path(alvo).suffix in COMPRIMIVEIS and "range" not in Headers(scope=scope):
            await GZipMiddleware(resposta, minimum_size=1024, compresslevel=6)(scope, receive, send)
        else:
            await resposta(scope, receive, send)
