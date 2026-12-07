"""Grafo do acervo com custo controlado (Fase 7).

Estratégia (medida em docs/ACERVO.md):
1. Todo trecho entra na busca (BM25 e embeddings locais: US$ 0).
2. Só vai ao extrator do grafo (o modelo mais barato, `deepseek-flash`) o trecho que cita pelo
   menos DOIS atores distintos: países (nome ou gentílico, shared/geografia) ou organizações
   conhecidas (ONU, OTAN, UE...). Sem dois atores não há relação entre atores para extrair.

`custo_estimado_do_grafo` estima antes de chamar, no preço de pico, sem contar o cache de contexto
da DeepSeek (o prompt de sistema é igual em toda chamada; na prática sai bem mais barato).
"""

from __future__ import annotations

from datetime import UTC, datetime

from graphrag.extracao_temporal import SISTEMA
from graphrag.normalizacao import APELIDOS, nomeia
from optimizer.precos import custo_para_orcamento
from shared.geografia import detectar_paises
from shared.llm.tokens import estimar_mensagens

MODELO = "deepseek-flash"
PICO = datetime(2026, 12, 7, 2, tzinfo=UTC)  # segunda-feira, 02:00 UTC: preço cheio
SAIDA_PROVAVEL = 500  # tokens de saída por trecho (a mesma premissa de graphrag.temporal_bd)
_PAISES_NOS_APELIDOS = {"estados unidos", "reino unido", "china", "russia", "brasil"}
# Organizações: os nomes e siglas do dicionário de apelidos que não são países.
_ORGANIZACOES = sorted(
    {k for k, v in APELIDOS.items() if v not in _PAISES_NOS_APELIDOS and len(k) >= 2}
    | {v for v in APELIDOS.values() if v not in _PAISES_NOS_APELIDOS},
    key=len,
    reverse=True,
)
# Siglas que também são palavras comuns ("un", "eu", "who"): só contam em caixa alta.
_SIGLAS_SO_EM_CAIXA_ALTA = {"un", "eu", "ue", "us", "who"}


def atores_do_trecho(texto: str) -> set[str]:
    atores: set[str] = set(detectar_paises(texto))
    for nome in _ORGANIZACOES:
        if nome in _SIGLAS_SO_EM_CAIXA_ALTA:
            if f" {nome.upper()} " in f" {texto} ".replace(",", " ").replace(".", " "):
                atores.add(APELIDOS.get(nome, nome))
        elif nomeia(nome, texto):
            atores.add(APELIDOS.get(nome, nome))
    return atores


def vale_extrair(texto: str) -> bool:
    """O trecho cita ao menos dois atores distintos (países ou organizações)."""
    return len(atores_do_trecho(texto)) >= 2


def _tokens_por_trecho(caracteres: int = 800) -> int:
    usuario = "Data do documento: 1945-06-26\nTítulo: " + "x" * 80 + "\n\n<trecho>\n"
    usuario += "palavra " * (caracteres // 8) + "\n</trecho>"
    return estimar_mensagens(
        [{"role": "system", "content": SISTEMA}, {"role": "user", "content": usuario}]
    )


TOKENS_DE_ENTRADA_POR_TRECHO = _tokens_por_trecho()


def custo_estimado_do_grafo(trechos_a_extrair: int) -> float:
    """US$ para extrair `trechos_a_extrair` trechos: pico, sem cache, saída provável."""
    if trechos_a_extrair <= 0:
        return 0.0
    return (
        custo_para_orcamento(
            "deepseek",
            MODELO,
            0,
            trechos_a_extrair * TOKENS_DE_ENTRADA_POR_TRECHO,
            trechos_a_extrair * SAIDA_PROVAVEL,
            momento=PICO,
        )
        or 0.0
    )
