"""O manifesto do lote: um JSON por linha (`acervo.jsonl`), um item por arquivo.

Os campos são OS MESMOS da rota de upload (`POST /documents/upload`), mais `arquivo` (relativo à
pasta do manifesto): `item_type`, `title`, `authors` (lista), `publisher`, `event_date` e
`publication_date` (AAAA, AAAA-MM ou AAAA-MM-DD), `language`, `origin` (link ou referência),
`license` (dominio_publico, documento_oficial, licenca_aberta + `license_name`, ou nao_sei) e os
demais metadados bibliográficos.

Linha sem origem ou sem licença (ou com campo inválido) não é importada: vai para a lista
"a confirmar". Licença "nao_sei" é importada em QUARENTENA (fora da busca até a aprovação).
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, StringConstraints, ValidationError, model_validator

from ingestion.schemas import MetadadosInformados


class ItemDoManifesto(BaseModel):
    model_config = ConfigDict(extra="forbid", arbitrary_types_allowed=True)

    arquivo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    metadados: MetadadosInformados

    @model_validator(mode="before")
    @classmethod
    def _separa(cls, dados: Any) -> Any:
        if not isinstance(dados, dict) or "metadados" in dados:
            return dados
        resto = {k: v for k, v in dados.items() if k != "arquivo"}
        return {"arquivo": dados.get("arquivo"), "metadados": resto}

    @model_validator(mode="after")
    def _obrigatorios(self) -> ItemDoManifesto:
        faltando = self.metadados.faltando_do_acervo()
        if faltando:
            raise ValueError("faltam: " + ", ".join(faltando))
        return self


@dataclass(frozen=True)
class Recusado:
    linha: int
    arquivo: str | None
    motivo: str


def _motivo(erro: ValidationError) -> str:
    campos = set()
    for e in erro.errors():
        loc = [str(x) for x in e["loc"] if x != "metadados"]
        if loc:
            campos.add(loc[0])
        else:
            campos.add(str(e.get("msg", "")).removeprefix("Value error, "))
    return "campos inválidos: " + ", ".join(sorted(campos))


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
        if not isinstance(dados, dict):
            recusados.append(Recusado(numero, None, "linha não é um objeto JSON"))
            continue
        try:
            validos.append(ItemDoManifesto.model_validate(dados))
        except ValidationError as erro:
            recusados.append(Recusado(numero, dados.get("arquivo"), _motivo(erro)))
    return validos, recusados
