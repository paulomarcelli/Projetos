"""TokenGuard: confere o tamanho de uma chamada ANTES de enviá-la e mantém um orçamento.

Esqueleto da Fase 1: limites por chamada e um orçamento acumulado por processo. A Fase 4 acrescenta
orçamento por investigação, por dia e corte de contexto (resumir em vez de recusar).
"""

from __future__ import annotations

import threading
from typing import Protocol


class OrcamentoExcedido(RuntimeError):
    """A chamada passaria de um limite de tokens. A mensagem não traz conteúdo do pedido."""


class TokenGuard(Protocol):
    def verificar(self, tarefa: str, *, entrada_estimada: int, saida_maxima: int) -> None: ...

    def registrar(self, tarefa: str, *, entrada: int, saida: int) -> None: ...


class LimitesDeTokens:
    def __init__(
        self,
        *,
        max_entrada_por_chamada: int,
        max_saida_por_chamada: int,
        orcamento: int | None = None,
        max_saida_por_tarefa: dict[str, int] | None = None,
    ) -> None:
        self.max_entrada = max_entrada_por_chamada
        self.max_saida = max_saida_por_chamada
        # Teto próprio de uma tarefa (ex.: `raciocinio`, cujo pensamento conta na saída).
        self.max_saida_por_tarefa = dict(max_saida_por_tarefa or {})
        self.orcamento = orcamento
        self.usados = 0
        self._trava = threading.Lock()

    def verificar(self, tarefa: str, *, entrada_estimada: int, saida_maxima: int) -> None:
        if entrada_estimada > self.max_entrada:
            raise OrcamentoExcedido(
                f"{tarefa}: entrada estimada de {entrada_estimada} tokens passa do limite de "
                f"{self.max_entrada} por chamada."
            )
        teto = self.max_saida_por_tarefa.get(tarefa, self.max_saida)
        if saida_maxima > teto:
            raise OrcamentoExcedido(
                f"{tarefa}: saída máxima de {saida_maxima} tokens passa do limite de "
                f"{teto} por chamada."
            )
        with self._trava:
            if self.orcamento is not None and (
                self.usados + entrada_estimada + saida_maxima > self.orcamento
            ):
                raise OrcamentoExcedido(
                    f"{tarefa}: o orçamento de {self.orcamento} tokens acabaria "
                    f"({self.usados} já usados)."
                )

    def registrar(self, tarefa: str, *, entrada: int, saida: int) -> None:
        with self._trava:
            self.usados += max(entrada, 0) + max(saida, 0)
