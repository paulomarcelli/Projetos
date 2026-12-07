"""CSRF, primeira barreira: pedidos que mudam estado (POST, PUT, PATCH, DELETE) vindos de OUTRA
origem são recusados com 403, antes de chegar a qualquer rota.

- `Sec-Fetch-Site: cross-site` (navegadores atuais) → recusa;
- `Origin` presente e com host diferente do `Host` do pedido (ou de `IRIS_URL_PUBLICA`) → recusa.

Sem nenhum dos dois cabeçalhos (curl, scripts), o pedido passa: sem cookie de outro site, não
há CSRF. A segunda barreira é o token `X-Iris-CSRF` de cada sessão (`backend/auth`).

ASGI puro (não `BaseHTTPMiddleware`) para não segurar o fluxo SSE da conversa.
"""

from __future__ import annotations

import json
from urllib.parse import urlsplit

from starlette.types import ASGIApp, Receive, Scope, Send

_INSEGUROS = {"POST", "PUT", "PATCH", "DELETE"}
_CORPO = json.dumps(
    {"detail": "Pedido de outra origem recusado.", "code": "cross_origin"}, ensure_ascii=False
).encode()


class ConferenciaDeOrigem:
    def __init__(self, app: ASGIApp, *, url_publica: str | None = None) -> None:
        self.app = app
        self.host_publico = urlsplit(url_publica).netloc.lower() if url_publica else None

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and scope["method"] in _INSEGUROS:
            cab = {k.decode().lower(): v.decode("latin-1") for k, v in scope["headers"]}
            origem = cab.get("origin")
            aceitos = {cab.get("host", "").lower()} | (
                {self.host_publico} if self.host_publico else set()
            )
            de_fora = cab.get("sec-fetch-site") == "cross-site" or (
                origem is not None
                and (origem == "null" or urlsplit(origem).netloc.lower() not in aceitos)
            )
            if de_fora:
                await send(
                    {
                        "type": "http.response.start",
                        "status": 403,
                        "headers": [
                            (b"content-type", b"application/json"),
                            (b"content-length", str(len(_CORPO)).encode()),
                        ],
                    }
                )
                await send({"type": "http.response.body", "body": _CORPO})
                return
        await self.app(scope, receive, send)
