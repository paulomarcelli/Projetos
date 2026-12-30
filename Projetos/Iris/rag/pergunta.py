"""O núcleo de uma pergunta sobre o futuro: o assunto, sem a abertura e sem o prazo.

"Para onde vai a venda de soja brasileira à China até 2032?" → "venda de soja brasileira à China".

Nenhum documento de hoje diz "para onde vai" nem fala de 2032: com essas palavras na consulta, o
reranqueador dá nota baixa a um trecho que é exatamente do assunto, e a busca por palavras casa
"futuro" com a base inteira. Pergunta sobre um fato ("Por que o Brasil suspendeu…?") não muda.
"""

from __future__ import annotations

import re

from shared.geografia import sem_acento

_ANO = r"(?:o |el |the )?(?:ano (?:de )?|year )?20\d\d"
_QUANTOS = (
    r"(?:\d+|dois|duas|tres|cinco|dez|quinze|vinte|dos|diez|quince|veinte|two|three|five|ten|"
    r"fifteen|twenty|few|poucos|pocos)"
)
_UNIDADE = r"(?:anos?|meses|decadas?|years?|months|decades?)"
# O prazo da pergunta, em pt, es e en (sobre o texto sem acento).
_PRAZO = re.compile(
    rf"""[\s,]*\b(?:
        (?:de\ aqui\ a|de\ aqui\ ate|daqui\ a|ate|hasta|by|until|till|through)\ {_ANO}
      | (?:entre|between|from|de|desde)\ {_ANO}\ (?:e|y|and|a|ate|hasta|to)\ {_ANO}
      | (?:nos|nas|en\ los|en\ las|over\ the|in\ the|within\ the|for\ the)\ 
        (?:proximos|proximas|next|coming)\ (?:{_QUANTOS}\ )?{_UNIDADE}
      | (?:na|en\ la|in\ the|over\ the)\ (?:proxima|next|coming)\ (?:decada|decade)
      | (?:no|a|en\ el|in\ the|over\ the)\ (?:curto|medio|longo|corto|largo|short|medium|long)
        (?:\ e\ longo|\ y\ largo)?[\ -](?:prazo|plazo|term|run)
    )\b""",
    re.VERBOSE,
)


def _conjunto(palavras: str) -> frozenset[str]:
    return frozenset(palavras.split())


_PERGUNTAM = _conjunto("como que qual quais para hacia where what how cual cuales")
# O que uma pergunta sobre o futuro tem antes de chegar ao assunto, sem acento.
_ABERTURA = _PERGUNTAM | _conjunto("""
    onde donde aonde
    a o as os um uma el la los las un una the an of for to with in on
    de do da dos das del no na nos nas em en pelo pela com con ao aos al
    e es sao son is are be sera serao seran seria seriam esta estao estan estara
    vai vao va van ir caminha caminham pode podem podera poderao poderia poderiam puede pueden
    podra podran podria podrian deve devem debe deben can could may might will would should
    tem terao tera tiene tienen tendra has have vem vira viene vendra depois despues after
    acontece acontecer acontecera acontecem ocorrer ocurrir pasa pasar pasara suceder happen happens
    muda mudam mudar mudara cambiar cambia cambiara change changes
    evolui evoluem evoluir evoluira evolucionar evolucionara evolve evolves develop desenvolver se
    ficar fica ficam ficara ficarao quedar going headed heading head next ahead lies comes
    esperar esperam esperamos espera expect
    futuro futuros future futures destino rumo rumos cenario cenarios escenario escenarios scenario
    scenarios perspectiva perspectivas perspectives outlook tendencia tendencias trend trends
    proximo proximos passo passos pasos possivel possiveis posible posibles possible provavel
    provaveis probable probables likely principais principales main
""")
# Pergunta sobre o que já houve ("What did NATO decide…?"): fica como está.
_PASSADO = _conjunto("did do does was were had foi foram era eram fue fueron")
# No fim da pergunta, só os verbos e as palavras do futuro ("… pode evoluir").
_FIM = _ABERTURA - _conjunto("a o as os e para com con ao in on to es")


def _sem_acento_igual(texto: str) -> str:
    """Sem acento e em minúsculas, com o mesmo número de caracteres (para usar as posições)."""
    return "".join((sem_acento(c) or " ")[:1] for c in texto)


def nucleo(pergunta: str) -> str:
    """O assunto da pergunta. Se não sobrar palavra nenhuma, a própria pergunta."""
    texto = pergunta.strip(" \t\n¿?¡!.")
    while m := _PRAZO.search(_sem_acento_igual(texto)):
        texto = f"{texto[: m.start()]} {texto[m.end() :]}".strip(" ,")
    palavras = texto.split()
    simples = [sem_acento(p).strip("¿?¡!.,;:") for p in palavras]
    inicio, fim = 0, len(palavras)
    if simples and (simples[0] in _PERGUNTAM or simples[:2] == ["o", "que"]):
        while inicio < fim and simples[inicio] in _ABERTURA:
            inicio += 1
        if inicio < fim and simples[inicio] in _PASSADO:
            return texto
        while fim > inicio and simples[fim - 1] in _FIM:
            fim -= 1
    return " ".join(palavras[inicio:fim]) or pergunta
