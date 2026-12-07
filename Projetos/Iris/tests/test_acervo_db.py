# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Acervo (Fase 7) com PostgreSQL de verdade: importação em lote, dedup, retomada, licença e busca.
Sem LLM e sem rede (embeddings falsos)."""

from __future__ import annotations

import json
import os

import pytest
from sqlalchemy import select, text
from test_grafo_temporal_db import banco, fabrica
from test_news_db import EmbeddingsFalsos

from acervo.importar import importar, main
from database.models import AcervoItem, Source, SourceChunk

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]

LICENCA = {
    "licenca": "documento_oficial",
    "licenca_detalhe": "Ato oficial do governo dos EUA (17 U.S.C. §105).",
}
WILSON = (
    "Fourteen Points. The United States and France agreed that Belgium must be evacuated and "
    "restored. Russia must be given an opportunity for the independent determination of her "
    "own political development. "
)


def _lote(tmp_path, linhas):
    (tmp_path / "wilson.txt").write_text(WILSON * 3, "utf-8")
    (tmp_path / "copia.txt").write_text(WILSON * 3, "utf-8")  # mesmo conteúdo, outro nome
    (tmp_path / "fala.srt").write_text(
        "1\n00:00:01,000 --> 00:00:02,000\nA Carta da ONU foi assinada pelo Brasil.\n", "utf-8"
    )
    m = tmp_path / "acervo.jsonl"
    m.write_text("\n".join(json.dumps(x, ensure_ascii=False) for x in linhas), "utf-8")
    return m


def _item(arquivo, **extra):
    return {
        "arquivo": arquivo,
        "tipo": "discurso",
        "titulo": "Os Catorze Pontos",
        "autores": ["Woodrow Wilson"],
        "veiculo": "Congresso dos EUA",
        "data_fato": "1918-01-08",
        "idioma": "en",
        "origem": "https://avalon.law.yale.edu/20th_century/wilson14.asp",
        **LICENCA,
        **extra,
    }


def _importar(m, fabrica, linhas_de_saida=None):
    saida = linhas_de_saida.append if linhas_de_saida is not None else (lambda _: None)
    return importar(m, fabrica, EmbeddingsFalsos(), modelo="falso-768", dimensao=768, saida=saida)


def test_importa_deduplica_recusa_e_retoma(tmp_path, fabrica):
    m = _lote(
        tmp_path,
        [
            _item("wilson.txt"),
            _item("copia.txt"),
            _item("fala.srt", tipo="transcricao", titulo="Fala", idioma="pt"),
            _item("livro.txt", licenca="a_confirmar"),
            _item("sumiu.txt"),
        ],
    )
    linhas: list[str] = []
    rel = _importar(m, fabrica, linhas)
    assert (rel.novos, rel.pulados, rel.falhas) == (2, 1, 1)
    assert [r.arquivo for r in rel.a_confirmar] == ["livro.txt"]
    assert linhas[0].startswith("[1/4] ok wilson.txt") and "pulado copia.txt" in linhas[1]
    assert any(x.startswith("a confirmar: linha 4 livro.txt") for x in linhas)
    with fabrica() as s:
        itens = s.scalars(select(AcervoItem).order_by(AcervoItem.arquivo)).all()
        assert [(i.arquivo, i.status, i.licenca) for i in itens] == [
            ("fala.srt", "concluido", "documento_oficial"),
            ("wilson.txt", "concluido", "documento_oficial"),
        ]
        fonte = s.get(Source, itens[1].id)
        assert fonte.kind == "acervo" and fonte.url.startswith("https://avalon")
        assert fonte.published_at.year == 1918 and fonte.date_precision == "dia"
        assert {"USA", "FRA", "BEL", "RUS"} <= set(fonte.countries)
        trechos = s.scalars(select(SourceChunk).where(SourceChunk.source_id == fonte.id)).all()
        assert trechos and all(len(t.text) <= 800 for t in trechos)
        # processo morto no meio: o item ficou pendente
        itens[1].status = "pendente"
        s.commit()
    rel = _importar(m, fabrica)
    assert (rel.novos, rel.retomados, rel.pulados) == (0, 1, 2)


def test_licenca_fechada_tambem_e_barrada_pelo_banco(fabrica):
    with fabrica() as s, pytest.raises(Exception, match="licenca_aberta"):
        s.execute(
            text(
                "INSERT INTO acervo_items (id, content_sha256, arquivo, formato, tipo, titulo, "
                "origem, licenca, licenca_detalhe) VALUES (gen_random_uuid(), 'x', 'a', 'txt', "
                "'livro', 'Livro', 'https://x.org', 'todos_os_direitos', '-')"
            )
        )


def test_cli_estima_e_respeita_o_teto(tmp_path, capsys):
    m = _lote(tmp_path, [_item("wilson.txt")])
    assert main([str(m), "--estimar"]) == 0
    est = json.loads(capsys.readouterr().out)
    assert est["itens"] == 1 and est["custo_importacao_usd"] == 0.0
    assert est["trechos"] >= 1 and est["trechos_para_o_grafo"] >= 1
    assert est["custo_grafo_estimado_usd"] > 0
    assert main([str(m), "--teto-usd", "0.0000001"]) == 3
