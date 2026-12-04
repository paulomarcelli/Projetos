"""URL canônica: a mesma matéria com parâmetros de rastreio diferentes vira uma só."""

from __future__ import annotations

from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

PARAMETROS_DE_RASTREIO = {
    "fbclid",
    "gclid",
    "mc_cid",
    "mc_eid",
    "ocid",
    "cmpid",
    "at_medium",
    "at_campaign",
    "ns_mchannel",
    "ns_source",
    "ns_campaign",
    "ns_linkname",
    "ns_fee",
    "ref",
    "ref_src",
}


def eh_http(url: str) -> bool:
    try:
        partes = urlsplit(url.strip())
    except ValueError:
        return False
    return partes.scheme in {"http", "https"} and bool(partes.netloc)


def canonica(url: str) -> str:
    """Esquema https, host minúsculo sem "www.", sem fragmento, sem parâmetros de rastreio,
    parâmetros restantes em ordem e sem barra final (exceto na raiz)."""
    partes = urlsplit(url.strip())
    host = (partes.hostname or "").lower()
    if host.startswith("www."):
        host = host[4:]
    if partes.port and partes.port not in (80, 443):
        host = f"{host}:{partes.port}"
    consulta = sorted(
        (k, v)
        for k, v in parse_qsl(partes.query, keep_blank_values=False)
        if not k.lower().startswith("utm_") and k.lower() not in PARAMETROS_DE_RASTREIO
    )
    caminho = partes.path or "/"
    if len(caminho) > 1:
        caminho = caminho.rstrip("/")
    return urlunsplit(("https", host, caminho, urlencode(consulta), ""))


def veiculo(url: str) -> str:
    host = (urlsplit(url).hostname or "").lower()
    return host[4:] if host.startswith("www.") else host
