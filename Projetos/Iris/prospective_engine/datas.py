"""A data de um acontecimento, conferida na fonte: o modelo propõe, o texto confirma.

O modelo gosta de completar o que falta ("em março" vira "12/03/2026"). Aqui a data só vai até
onde a fonte vai:
- o ano precisa estar no texto citado, ou decorrer da data da publicação (a notícia de dezembro
  que diz "em março", ou que conta o que houve na semana);
- o mês fica se o texto o traz ou se é o mês da publicação (ou o anterior);
- o dia fica só se o texto traz o número e o mês ficou.
Sem ano conferível, a data não existe e o acontecimento sai.
"""

from __future__ import annotations

import re
import unicodedata
from calendar import monthrange
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import Literal

_DATA = re.compile(r"^\s*(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?\s*$")
# "may" é também verbo em inglês: só conta com número ou preposição ao lado.
_NOMES = {
    1: r"janeiro|january|enero",
    2: r"fevereiro|february|febrero",
    3: r"marco|march|marzo",
    4: r"abril|april",
    5: r"maio|mayo|(?:in|early|late|mid|since|by)\s+may|\d{1,2}\s+may|may\s+\d{1,4}",
    6: r"junho|june|junio",
    7: r"julho|july|julio",
    8: r"agosto|august",
    9: r"setembro|september|septiembre|setiembre",
    10: r"outubro|october|octubre",
    11: r"novembro|november|noviembre",
    12: r"dezembro|december|diciembre",
}
ABREVIADOS = ("jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez")


def _mes_no_texto(mes: int, texto: str) -> bool:
    numerico = rf"(?<!\d)\d{{1,2}}[/.]0?{mes}(?:[/.]\d{{2,4}})?(?!\d)|(?<!\d)\d{{4}}-0?{mes}(?!\d)"
    return re.search(rf"\b(?:{_NOMES[mes]})\b|{numerico}", texto) is not None


def _dia_no_texto(dia: int, texto: str) -> bool:
    return re.search(rf"(?<!\d)0?{dia}(?:o|º|st|nd|rd|th)?(?!\d)", texto) is not None


@dataclass(frozen=True)
class Data:
    ano: int
    mes: int | None = None
    dia: int | None = None

    @property
    def iso(self) -> str:
        partes = [f"{self.ano:04d}"]
        partes += [f"{p:02d}" for p in (self.mes, self.dia) if p is not None]
        return "-".join(partes)

    @property
    def inicio(self) -> date:
        return date(self.ano, self.mes or 1, self.dia or 1)

    @property
    def fim(self) -> date:
        mes = self.mes or 12
        return date(self.ano, mes, self.dia or monthrange(self.ano, mes)[1])

    @property
    def precisao(self) -> int:
        return sum(p is not None for p in (self.mes, self.dia))


def ler(valor) -> Data | None:
    achou = _DATA.match(str(valor or ""))
    if not achou:
        return None
    ano, mes, dia = (int(p) if p else None for p in achou.groups())
    try:
        data = Data(ano, mes, dia)
        _ = data.inicio, data.fim  # confere mês e dia
    except ValueError:
        return None
    return data


def rotulo(iso: str) -> str:
    """ "2026-10-04" → "4 out. 2026", como a linha do tempo escreve."""
    data = ler(iso)
    if data is None:
        return iso
    if data.mes is None:
        return str(data.ano)
    mes = f"{ABREVIADOS[data.mes - 1]}. {data.ano}"
    return f"{data.dia} {mes}" if data.dia else mes


def _na_fonte(data: Data, texto: str, publicada: datetime | None) -> Data | None:
    plano = unicodedata.normalize("NFKD", texto.casefold())
    plano = "".join(c for c in plano if not unicodedata.combining(c))
    ano_escrito = re.search(rf"(?<!\d){data.ano}(?!\d)", plano) is not None
    mes_escrito = data.mes is not None and _mes_no_texto(data.mes, plano)
    distancia = None  # em meses, da publicação até a data
    if publicada is not None and data.mes is not None:
        distancia = (data.ano - publicada.year) * 12 + data.mes - publicada.month
    perto = distancia in (0, -1)
    if not ano_escrito:
        if publicada is None:
            return None
        if data.mes is None:
            return data if data.ano == publicada.year else None
        # "em março", numa notícia de dezembro, é o março mais próximo: até 11 meses de distância.
        if not perto and not (mes_escrito and abs(distancia) <= 11):
            return None
    if data.mes is None:
        return data
    if not (mes_escrito or perto):
        return Data(data.ano)
    dia = data.dia if data.dia and _dia_no_texto(data.dia, plano) else None
    return Data(data.ano, data.mes, dia)


def conferir(valor, fontes: Iterable[tuple[str, datetime | None]]) -> Data | None:
    """A data mais precisa que alguma das fontes confirma, ou None."""
    data = ler(valor)
    if data is None:
        return None
    achadas = [x for x in (_na_fonte(data, t, p) for t, p in fontes) if x is not None]
    return max(achadas, key=lambda d: d.precisao, default=None)


def situar(
    data: Data, publicada: datetime | None, hoje: datetime, *, agendado: bool
) -> Literal["ocorreu", "agendado"] | None:
    """Já ocorreu ou está marcado? Uma fonte só pode contar o que houve até o dia em que saiu; o
    que ela dá para depois é compromisso. Compromisso vencido não entra: a base sabe que estava
    marcado, e não se aconteceu."""
    dia = hoje.astimezone(UTC).date()
    limite = min(dia, publicada.astimezone(UTC).date()) if publicada else dia
    if not agendado and data.inicio <= limite:
        return "ocorreu"
    return "agendado" if data.fim >= dia else None
