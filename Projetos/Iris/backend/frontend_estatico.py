"""O build do frontend (Vite, `frontend/dist`) servido pela própria API: mesma origem, sem CORS.

Liga com `IRIS_FRONTEND_DIST` (padrão: `frontend/dist`, se existir). Arquivos que existem são
servidos como estão (`/assets/...` com cache longo, porque o nome leva o hash). Qualquer outro GET
que peça HTML e não seja rota da API recebe o `index.html` (as rotas do React Router, como
`/app/...` e `/entrar`). Pedidos da API que não existem continuam com 404 em JSON.
"""

from __future__ import annotations

from pathlib import Path

from starlette.responses import FileResponse, JSONResponse, Response
from starlette.types import Receive, Scope, Send

# Prefixos da API: nunca caem no index.html.
PREFIXOS_DA_API = (
    "/auth",
    "/documents",
    "/health",
    "/news",
    "/graph",
    "/search",
    "/conversation",
    "/prospective",
    "/optimizer",
    "/docs",
    "/redoc",
    "/openapi.json",
)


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
        elif (arquivo := self._arquivo(caminho)) is not None:
            cache = (
                "public, max-age=31536000, immutable"
                if caminho.startswith("/assets/")
                else "no-cache"
            )
            resposta = FileResponse(arquivo, headers={"Cache-Control": cache})
        else:
            resposta = FileResponse(self.index, headers={"Cache-Control": "no-cache"})
        await resposta(scope, receive, send)
