"""Cache versionado: a mesma entrada, no mesmo pipeline e com o mesmo modelo, não é recalculada.

A chave junta quatro coisas, e mudar qualquer uma invalida o resultado guardado:
- `conteudo_sha256`: hash do que entra (texto, mensagens, parâmetros);
- `versao_pipeline`: versão do prompt/segmentador/etapa que produz o resultado;
- `modelo`: nome do modelo (embedding ou LLM);
- `tarefa`: para que serve (extracao, resposta, embedding…).
"""

from __future__ import annotations

import copy
import hashlib
import json
import re
import threading
from collections import OrderedDict
from dataclasses import dataclass
from typing import Any, Protocol

_HEX64 = re.compile(r"^[0-9a-f]{64}$")


def hash_do_conteudo(*partes: Any) -> str:
    """SHA-256 estável de uma ou mais partes (texto ou JSON). A ordem das partes conta; a ordem
    das chaves de um dicionário não."""
    h = hashlib.sha256()
    for parte in partes:
        bruto = parte if isinstance(parte, str) else json.dumps(parte, sort_keys=True, default=str)
        h.update(bruto.encode("utf-8"))
        h.update(b"\x1e")  # separador: ("ab",) é diferente de ("a", "b")
    return h.hexdigest()


@dataclass(frozen=True)
class ChaveDeCache:
    tarefa: str
    modelo: str
    versao_pipeline: str
    conteudo_sha256: str

    def __post_init__(self) -> None:
        if not _HEX64.match(self.conteudo_sha256):
            raise ValueError("conteudo_sha256 deve ser um SHA-256 em hexadecimal minúsculo")
        for campo in ("tarefa", "modelo", "versao_pipeline"):
            if not getattr(self, campo):
                raise ValueError(f"{campo} não pode ser vazio")

    @property
    def digest(self) -> str:
        return hash_do_conteudo(
            self.tarefa, self.modelo, self.versao_pipeline, self.conteudo_sha256
        )


class RegistroDeCache(Protocol):
    def obter(self, chave: ChaveDeCache) -> dict | None: ...

    def guardar(self, chave: ChaveDeCache, valor: dict) -> None: ...


class CacheEmMemoria:
    """LRU em memória, seguro entre threads. Serve para testes e para um processo só."""

    def __init__(self, maximo: int = 1000) -> None:
        self._maximo = maximo
        self._dados: OrderedDict[str, dict] = OrderedDict()
        self._trava = threading.Lock()

    def obter(self, chave: ChaveDeCache) -> dict | None:
        with self._trava:
            valor = self._dados.get(chave.digest)
            if valor is None:
                return None
            self._dados.move_to_end(chave.digest)
            return copy.deepcopy(valor)

    def guardar(self, chave: ChaveDeCache, valor: dict) -> None:
        with self._trava:
            self._dados[chave.digest] = copy.deepcopy(valor)
            self._dados.move_to_end(chave.digest)
            while len(self._dados) > self._maximo:
                self._dados.popitem(last=False)


class CacheNoBanco:
    """Cache persistente na tabela `optimizer_cache` (migração 0004). Falha do banco não derruba
    quem usa o cache: vira um "não achei" e um aviso no log."""

    def __init__(self, fabrica_de_sessoes) -> None:
        self._fabrica = fabrica_de_sessoes

    def obter(self, chave: ChaveDeCache) -> dict | None:
        from sqlalchemy import update

        from database.models import OptimizerCache

        try:
            with self._fabrica() as sessao:
                linha = sessao.get(OptimizerCache, chave.digest)
                if linha is None:
                    return None
                sessao.execute(
                    update(OptimizerCache)
                    .where(OptimizerCache.digest == chave.digest)
                    .values(hits=OptimizerCache.hits + 1)
                )
                sessao.commit()
                return copy.deepcopy(linha.value)
        except Exception as erro:  # cache é otimização, nunca requisito
            _log().warning("Cache indisponível na leitura (%s)", type(erro).__name__)
            return None

    def guardar(self, chave: ChaveDeCache, valor: dict) -> None:
        from sqlalchemy.dialects.postgresql import insert

        from database.models import OptimizerCache

        try:
            with self._fabrica() as sessao:
                sessao.execute(
                    insert(OptimizerCache)
                    .values(
                        digest=chave.digest,
                        task=chave.tarefa,
                        model=chave.modelo,
                        pipeline_version=chave.versao_pipeline,
                        content_sha256=chave.conteudo_sha256,
                        value=valor,
                    )
                    .on_conflict_do_nothing(index_elements=["digest"])
                )
                sessao.commit()
        except Exception as erro:
            _log().warning("Cache indisponível na gravação (%s)", type(erro).__name__)


def _log():
    import logging

    return logging.getLogger(__name__)
