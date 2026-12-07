"""O manifesto do lote: um JSON por linha (`acervo.jsonl`), um item por arquivo.

Campos: `arquivo` (relativo à pasta do manifesto), `tipo`, `titulo`, `autores`, `veiculo`
(veículo, editora ou órgão), `data_fato`, `data_publicacao` (AAAA, AAAA-MM ou AAAA-MM-DD),
`idioma`, `origem` (link http/https de onde veio), `licenca` e `licenca_detalhe` (por que a licença
vale: lei, termo do site). Licença fora da lista aberta (inclusive "a_confirmar") é recusada e vai
para a lista "a confirmar"; nada é importado sem licença e origem.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, ValidationError

from database.models import LicencaAberta, TipoDoAcervo

Texto = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
DataParcial = Annotated[str, StringConstraints(pattern=r"^\d{4}(-\d{2}(-\d{2})?)?$")]


class ItemDoManifesto(BaseModel):
    model_config = ConfigDict(extra="forbid", use_enum_values=True)

    arquivo: Texto
    tipo: TipoDoAcervo
    titulo: Texto
    autores: list[Texto] = Field(default_factory=list)
    veiculo: Texto | None = None
    data_fato: DataParcial | None = None
    data_publicacao: DataParcial | None = None
    idioma: Annotated[str, StringConstraints(pattern=r"^[a-z]{2}(-[A-Za-z]{2})?$")] | None = None
    origem: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^https?://\S+$")]
    licenca: LicencaAberta
    licenca_detalhe: Texto


@dataclass(frozen=True)
class Recusado:
    linha: int
    arquivo: str | None
    motivo: str


def ler_manifesto(caminho: Path) -> tuple[list[ItemDoManifesto], list[Recusado]]:
    validos: list[ItemDoManifesto] = []
    recusados: list[Recusado] = []
    for numero, linha in enumerate(caminho.read_text("utf-8").splitlines(), start=1):
        if not linha.strip():
            continue
        try:
            dados = json.loads(linha)
        except json.JSONDecodeError:
            recusados.append(Recusado(numero, None, "linha não é JSON"))
            continue
        try:
            validos.append(ItemDoManifesto.model_validate(dados))
        except ValidationError as erro:
            campos = sorted({str(e["loc"][0]) for e in erro.errors() if e["loc"]})
            recusados.append(
                Recusado(numero, dados.get("arquivo"), "campos inválidos: " + ", ".join(campos))
            )
    return validos, recusados
