"""Borda HTTP (revisão rev6 da Fase 6): o IP do cliente atrás do proxy e os cabeçalhos de segurança.

`IpDoProxy` (S2): com N proxies confiáveis à frente (`IRIS_PROXY_SALTOS`), o IP do cliente é o
N-ésimo item a partir do FIM do X-Forwarded-For, que é o que o proxy acrescentou. Os itens à
esquerda vêm do próprio cliente e são ignorados. O esquema (`https`) vem do X-Forwarded-Proto na
mesma posição. Com 0 saltos, nada muda: vale o IP da conexão.

`CabecalhosDeSeguranca` (B4): nosniff, frame-ancestors 'none' e X-Frame-Options DENY (sem
clickjacking), CSP compatível com o SPA, Referrer-Policy, no-store nas respostas da API e, em HTTPS,
HSTS. O único script em
linha do `index.html` (tema antes da primeira pintura) entra na CSP pelo hash SHA-256, lido do
próprio build. Assim, a CSP não precisa de 'unsafe-inline' para scripts.
"""

from __future__ import annotations

import base64
import hashlib
import re
from pathlib import Path

_SCRIPT_EM_LINHA = re.compile(r"<script>(.*?)</script>", re.S)
# Swagger e ReDoc (só em desenvolvimento) carregam de CDN: ficam sem CSP.
_SEM_CSP = ("/docs", "/redoc")


def _ultimo(valores: list[str], saltos: int) -> str | None:
    return valores[-saltos] if len(valores) >= saltos else None


class IpDoProxy:
    def __init__(self, app, saltos: int = 0) -> None:
        self.app = app
        self.saltos = saltos

    async def __call__(self, scope, receive, send):
        if self.saltos and scope["type"] in ("http", "websocket"):
            cabecalhos = dict(scope["headers"])
            ips = [
                x.strip()
                for x in cabecalhos.get(b"x-forwarded-for", b"").decode("latin-1").split(",")
                if x.strip()
            ]
            ip = _ultimo(ips, self.saltos)
            if ip:
                scope = dict(scope, client=(ip[:64], 0))
            protos = [
                x.strip().lower()
                for x in cabecalhos.get(b"x-forwarded-proto", b"").decode("latin-1").split(",")
                if x.strip()
            ]
            proto = _ultimo(protos, self.saltos)
            if proto in ("http", "https"):
                scope = dict(scope, scheme=proto)
        await self.app(scope, receive, send)


def hashes_dos_scripts_em_linha(pasta: Path | None) -> list[str]:
    """`'sha256-…'` de cada <script> sem src do index.html do build (vazio se não houver build)."""
    indice = pasta / "index.html" if pasta else None
    if indice is None or not indice.is_file():
        return []
    html = indice.read_text(encoding="utf-8")
    return [
        "'sha256-" + base64.b64encode(hashlib.sha256(corpo.encode()).digest()).decode() + "'"
        for corpo in _SCRIPT_EM_LINHA.findall(html)
    ]


def politica_de_conteudo(hashes: list[str]) -> str:
    return "; ".join(
        [
            "default-src 'self'",
            " ".join(["script-src 'self'", *hashes]),
            # estilos em linha: o React e as bibliotecas de animação escrevem `style`
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:",
            "font-src 'self' data:",
            "connect-src 'self'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        ]
    )


class CabecalhosDeSeguranca:
    def __init__(self, app, *, csp: str, hsts: bool) -> None:
        self.app = app
        fixos = [
            (b"x-content-type-options", b"nosniff"),
            (b"x-frame-options", b"DENY"),
            (b"referrer-policy", b"strict-origin-when-cross-origin"),
        ]
        if hsts:
            fixos.append((b"strict-transport-security", b"max-age=31536000; includeSubDomains"))
        self.fixos = fixos
        self.csp = (b"content-security-policy", csp.encode())

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        com_csp = not scope["path"].startswith(_SEM_CSP)

        async def enviar(mensagem):
            if mensagem["type"] == "http.response.start":
                existentes = {nome for nome, _ in mensagem.get("headers", [])}
                extras = [c for c in self.fixos if c[0] not in existentes]
                if com_csp and self.csp[0] not in existentes:
                    extras.append(self.csp)
                # A API responde com dados da pessoa: o navegador não guarda cópia. Os arquivos
                # do frontend já dizem o próprio cache.
                if b"cache-control" not in existentes:
                    extras.append((b"cache-control", b"no-store"))
                mensagem = dict(mensagem, headers=[*mensagem.get("headers", []), *extras])
            await send(mensagem)

        await self.app(scope, receive, enviar)
