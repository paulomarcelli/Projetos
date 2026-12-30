"""Limite de tamanho do corpo dos pedidos, aplicado ANTES de o corpo ser lido.

Sem isto, o servidor gravaria um upload inteiro em disco, ou guardaria um JSON sem fim na memória,
antes de a rota poder recusá-lo (e antes do login). A recusa (413) acontece pelo cabeçalho
Content-Length, quando existe, ou assim que os bytes recebidos passam do limite (envios sem
Content-Length / chunked). O envio de arquivo tem o limite dele; o resto, `MAXIMO_DO_JSON`.
"""

from __future__ import annotations

import json

from fastapi import HTTPException
from starlette.types import ASGIApp, Message, Receive, Scope, Send

# Folga para o envelope multipart e os campos de metadados que acompanham o arquivo.
FOLGA_MULTIPART = 1024 * 1024
MAXIMO_DO_JSON = 1_000_000  # bytes, nas rotas que não recebem arquivo
CONVERSA = "/conversation/ask"  # confere o próprio corpo (mesmo teto) e recusa em SSE


class CorpoGrandeDemais(HTTPException):
    """Levantada durante a leitura do corpo; `main.py` a transforma na resposta 413."""

    def __init__(self, corpo: bytes) -> None:
        super().__init__(status_code=413)
        self.corpo = corpo


def _corpo_413(mensagem: str, codigo: str) -> bytes:
    return json.dumps({"detail": mensagem, "code": codigo}, ensure_ascii=False).encode()


class LimiteDeUpload:
    def __init__(self, app: ASGIApp, *, caminhos: set[str], max_bytes: int, max_mb: int) -> None:
        self.app = app
        self.caminhos = caminhos
        self.do_arquivo = (
            max_bytes + FOLGA_MULTIPART,
            _corpo_413(
                f"O arquivo passa do limite de {max_mb} MB por documento.", "file_too_large"
            ),
        )
        self.do_json = (MAXIMO_DO_JSON, _corpo_413("Pedido grande demais.", "request_too_large"))

    async def _responder_413(self, send: Send, corpo: bytes) -> None:
        await send(
            {
                "type": "http.response.start",
                "status": 413,
                "headers": [
                    (b"content-type", b"application/json"),
                    (b"content-length", str(len(corpo)).encode()),
                    (b"connection", b"close"),
                ],
            }
        )
        await send({"type": "http.response.body", "body": corpo})

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["path"] == CONVERSA:
            await self.app(scope, receive, send)
            return
        limite, corpo_413 = self.do_arquivo if scope["path"] in self.caminhos else self.do_json

        for nome, valor in scope.get("headers", []):
            if nome == b"content-length":
                try:
                    declarado = int(valor)
                except ValueError:
                    declarado = 0
                if declarado > limite:
                    await self._responder_413(send, corpo_413)
                    return

        recebido = 0
        resposta_iniciada = False

        async def receber_com_limite() -> Message:
            nonlocal recebido
            mensagem = await receive()
            if mensagem["type"] == "http.request":
                recebido += len(mensagem.get("body", b""))
                if recebido > limite:
                    raise CorpoGrandeDemais(corpo_413)
            return mensagem

        async def enviar(mensagem: Message) -> None:
            nonlocal resposta_iniciada
            if mensagem["type"] == "http.response.start":
                resposta_iniciada = True
            await send(mensagem)

        try:
            await self.app(scope, receber_com_limite, enviar)
        except CorpoGrandeDemais:
            if not resposta_iniciada:
                await self._responder_413(send, corpo_413)
