# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""CLI da extração do grafo temporal (python -m graphrag.extrair) com banco e LLM falso."""

from __future__ import annotations

import json
import os

import pytest
from sqlalchemy import func, select
from test_grafo_temporal_db import ExtratorFalso, _noticia, banco, documento_id, fabrica

from database.models import GraphExtraction, GraphRelation
from graphrag import extrair
from optimizer.monitor import EventoDeChamada, MonitorEmMemoria

URL = os.environ.get("IRIS_TEST_DATABASE_URL")

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not URL, reason="defina IRIS_TEST_DATABASE_URL para rodar os testes com banco"
    ),
]


class ExtratorQueCusta(ExtratorFalso):
    """Registra no Monitor um evento com custo a cada chamada, como o ClienteLLM faria."""

    modelo = "deepseek-flash"

    def __init__(self, monitor, custo=0.01, **kw):
        super().__init__(**kw)
        self.monitor = monitor
        self.custo = custo

    def extrair(self, **kw):
        self.monitor.registrar(
            EventoDeChamada(
                provedor="deepseek",
                modelo="deepseek-flash",
                tarefa="extracao",
                tokens_entrada=1000,
                tokens_saida=200,
                custo_usd=self.custo,
            )
        )
        return super().extrair(**kw)


def _rodar(fabrica, extrator, monitor, *args, capsys):
    codigo = extrair.main(list(args), fabrica=fabrica, extrator=extrator, monitor=monitor)
    return codigo, json.loads(capsys.readouterr().out)


def test_estimar_nao_chama_o_modelo(fabrica, documento_id, capsys):
    monitor = MonitorEmMemoria()
    extrator = ExtratorQueCusta(monitor)
    codigo, saida = _rodar(fabrica, extrator, monitor, "--estimar", capsys=capsys)
    assert codigo == 0 and extrator.chamadas == []
    est = saida["estimativa"]
    assert est["trechos"] >= 1 and est["custo_provavel_usd"] > 0
    assert est["custo_maximo_usd"] >= est["custo_provavel_usd"]
    assert "rodada" not in saida


def test_amostra_extrai_so_n_trechos_e_soma_o_custo_do_monitor(fabrica, documento_id, capsys):
    _noticia(fabrica)
    monitor = MonitorEmMemoria()
    extrator = ExtratorQueCusta(monitor, custo=0.02)
    codigo, saida = _rodar(fabrica, extrator, monitor, "--amostra", "1", capsys=capsys)
    assert codigo == 0 and len(extrator.chamadas) == 1
    assert saida["rodada"]["trechos"] == 1
    assert saida["monitor"]["chamadas"] == 1 and saida["monitor"]["custo_usd"] == pytest.approx(
        0.02
    )
    assert saida["rodada"]["segundos"] >= 0
    with fabrica() as s:
        assert s.scalar(select(func.count()).select_from(GraphExtraction)) == 1


def test_base_inteira_recusada_quando_a_estimativa_passa_do_teto(fabrica, documento_id, capsys):
    monitor = MonitorEmMemoria()
    extrator = ExtratorQueCusta(monitor)
    codigo, saida = _rodar(fabrica, extrator, monitor, "--teto-usd", "0.0000001", capsys=capsys)
    assert codigo == 2 and extrator.chamadas == []
    assert saida["recusado"].startswith("A estimativa")


def test_teto_em_dolares_para_a_rodada_no_meio(fabrica, documento_id, capsys):
    _noticia(fabrica)
    monitor = MonitorEmMemoria()
    extrator = ExtratorQueCusta(monitor, custo=0.5)
    codigo, saida = _rodar(
        fabrica, extrator, monitor, "--teto-usd", "0.9", "--sem-conferir-estimativa", capsys=capsys
    )
    assert codigo == 0 and len(extrator.chamadas) == 2
    assert saida["rodada"]["parou_por"] == "teto_usd"


def test_eventos_do_monitor_vao_para_arquivo_sem_texto(fabrica, documento_id, capsys, tmp_path):
    monitor = MonitorEmMemoria()
    extrator = ExtratorQueCusta(monitor)
    arquivo = tmp_path / "eventos.json"
    codigo, _ = _rodar(
        fabrica, extrator, monitor, "--amostra", "1", "--eventos", str(arquivo), capsys=capsys
    )
    assert codigo == 0
    eventos = json.loads(arquivo.read_text())
    assert len(eventos) == 1 and eventos[0]["custo_usd"] == 0.01
    assert set(eventos[0]) <= {f for f in EventoDeChamada.__dataclass_fields__}


def test_mudancas_recalculadas_no_fim(fabrica, capsys):
    from datetime import UTC, datetime

    from database.models import GraphRelationChange

    _noticia(fabrica, publicada=datetime(2026, 11, 20, tzinfo=UTC))
    _noticia(
        fabrica,
        excerpt="O Brasil impôs sanções à China.",
        publicada=datetime(2026, 12, 1, tzinfo=UTC),
    )
    monitor = MonitorEmMemoria()
    codigo, saida = _rodar(fabrica, ExtratorQueCusta(monitor), monitor, capsys=capsys)
    assert codigo == 0 and saida["rodada"]["relacoes_novas"] == 2
    assert saida["mudancas"] == 1
    with fabrica() as s:
        assert s.scalar(select(func.count()).select_from(GraphRelationChange)) == 1
        assert s.scalar(select(func.count()).select_from(GraphRelation)) == 2
