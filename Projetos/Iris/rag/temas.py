"""Temas de uma fonte, por vocabulário em pt, en e es (sem acento, por radical). Serve de filtro
de busca; não é classificação fina. Os cinco primeiros são os temas do mapa da interface."""

from __future__ import annotations

import re
from functools import lru_cache

from shared.geografia import sem_acento

# Radical (casa no começo da palavra) ou expressão; separados por "|".
_RADICAIS = {
    "politica": "eleic|elect|elecci|govern|gobiern|parlament|congress|congres|presiden|partid|"
    "golpe|coup|oposic|opposit",
    "economia": "economi|tarif|arancel|export|import|comerci|trade|inflac|inflat|pib|gdp|fmi|imf|"
    "divida|debt|deuda|investim|invest|invers|mercado|market",
    "seguranca": "militar|tropa|troop|guerra|war|conflit|missil|missile|misil|ataqu|attack|defes|"
    "defens|otan|nato|armament|armas|weapon|terror|drone",
    "diplomacia": "diplomac|diplomat|embaix|embass|embajad|chancel|negocia|cupula|summit|cumbre|"
    "tratado|treaty|acordo|agreement|acuerdo|sancao|sancoes|sanction|sancion",
    "instituicoes": "onu|nacoes unidas|united nations|naciones unidas|conselho de seguranca|"
    "security council|tribunal|mercosul|mercosur|uniao europeia|european union|union europea|"
    "brics|g20|omc|wto",
    "energia": "petrole|petrol|opep|opec|gas natural|natural gas|energ|carvao|coal|litio|lithium",
    "meio_ambiente": "clima|climat|desmat|deforest|emissa|emission|carbon|cop2|cop3|ambient|"
    "environment|medio ambiente",
    "migracao": "migra|refugi|deslocad|displac|asilo|asylum",
    "saude": "saude|health|salud|pandem|epidem|vacin|vaccin",
    "tecnologia": "tecnolog|technolog|semicondut|semiconductor|chip|inteligencia artificial|"
    "artificial intelligence|ciber|cyber|satelit|satellite",
    "direitos_humanos": "direitos humanos|human rights|derechos humanos|genocid|tortur|"
    "crimes de guerra|war crimes|crimenes de guerra",
}
TEMAS = tuple(_RADICAIS)


@lru_cache
def _padroes() -> dict[str, re.Pattern[str]]:
    saida = {}
    for tema, radicais in _RADICAIS.items():
        termos = sorted(
            {t.strip() for t in radicais.split("|") if t.strip()}, key=len, reverse=True
        )
        # Radical curto ("war", "oil", "onu") só casa a palavra inteira (com plural): "warning" não
        # é guerra. Os longos casam o começo da palavra ("tarif" → tarifas, tariffs).
        curtos = "|".join(re.escape(t) for t in termos if len(t) <= 4)
        longos = "|".join(re.escape(t) for t in termos if len(t) > 4)
        partes = [f"(?:{longos})\\w*"] if longos else []
        if curtos:
            partes.append(f"(?:{curtos})(?:s|es)?(?!\\w)")
        saida[tema] = re.compile(rf"(?<!\w)(?:{'|'.join(partes)})")
    return saida


def detectar_temas(texto: str, *, minimo: int = 1) -> list[str]:
    alvo = sem_acento(texto or "")
    contagem = {t: len(p.findall(alvo)) for t, p in _padroes().items()}
    return [t for t, n in sorted(contagem.items(), key=lambda x: -x[1]) if n >= minimo]
