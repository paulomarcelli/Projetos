"""Acervo (Fase 7): leitura dos formatos e validação do manifesto, sem banco e sem rede."""

from __future__ import annotations

import json
import zipfile

import pytest
from pdfs import gerar_pdf

from acervo import formatos
from acervo.formatos import ArquivoGrandeDemais, FormatoNaoSuportado, ler
from acervo.manifesto import ItemDoManifesto, ler_manifesto


def test_txt_e_md_com_cabecalho_do_gutenberg_removido(tmp_path):
    p = tmp_path / "kant.txt"
    p.write_text(
        "The Project Gutenberg eBook of Perpetual Peace\nlicença...\n"
        "*** START OF THE PROJECT GUTENBERG EBOOK PERPETUAL PEACE ***\n"
        "PERPETUAL PEACE\n\nA philosophical essay.\n"
        "*** END OF THE PROJECT GUTENBERG EBOOK PERPETUAL PEACE ***\nrodapé",
        "utf-8",
    )
    partes = ler(p)
    texto = "\n".join(t for _, t in partes)
    assert "PERPETUAL PEACE" in texto and "A philosophical essay." in texto
    assert "Project Gutenberg" not in texto and "rodapé" not in texto
    md = tmp_path / "nota.md"
    md.write_text("# Título\n\nTexto **forte**.", "utf-8")
    assert "Texto" in ler(md)[0][1]


def test_txt_longo_vira_partes_em_paragrafos(tmp_path):
    p = tmp_path / "longo.txt"
    p.write_text("\n\n".join(f"Parágrafo {i} " + "x" * 900 for i in range(60)), "utf-8")
    partes = ler(p)
    assert len(partes) > 1 and all(len(t) <= 21_000 for _, t in partes)
    assert all(pg is None for pg, _ in partes)
    assert "Parágrafo 59" in partes[-1][1]


def test_transcricoes_srt_e_vtt_sem_tempos(tmp_path):
    srt = tmp_path / "a.srt"
    srt.write_text(
        "1\n00:00:01,000 --> 00:00:03,000\nBoa noite.\n\n"
        "2\n00:00:03,500 --> 00:00:05,000\n<i>A guerra acabou.</i>\n",
        "utf-8",
    )
    assert ler(srt)[0][1] == "Boa noite.\nA guerra acabou."
    vtt = tmp_path / "a.vtt"
    vtt.write_text(
        "WEBVTT\n\n00:00.000 --> 00:02.000\nOlá.\n\nNOTE x\n\n00:02.000 --> 00:03.000\nTchau.",
        "utf-8",
    )
    assert ler(vtt)[0][1] == "Olá.\nTchau."


def test_html_sem_menu_e_script(tmp_path):
    p = tmp_path / "a.html"
    corpo = "<p>" + "A Carta das Nações Unidas foi assinada em São Francisco. " * 10 + "</p>"
    p.write_text(
        f"<html><head><script>alert(1)</script></head><body><nav>Menu</nav>{corpo}</body></html>",
        "utf-8",
    )
    texto = ler(p)[0][1]
    assert "São Francisco" in texto and "alert" not in texto


def test_epub_na_ordem_da_espinha(tmp_path):
    p = tmp_path / "a.epub"
    with zipfile.ZipFile(p, "w") as z:
        z.writestr("mimetype", "application/epub+zip")
        z.writestr(
            "META-INF/container.xml",
            '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>'
            '<rootfile full-path="OEBPS/c.opf"/></rootfiles></container>',
        )
        z.writestr(
            "OEBPS/c.opf",
            '<package xmlns="http://www.idpf.org/2007/opf"><manifest>'
            '<item id="b" href="dois.xhtml"/><item id="a" href="um.xhtml"/></manifest>'
            '<spine><itemref idref="a"/><itemref idref="b"/></spine></package>',
        )
        z.writestr(
            "OEBPS/um.xhtml", "<html><body><h1>Capítulo 1</h1><p>Primeiro.</p></body></html>"
        )
        z.writestr(
            "OEBPS/dois.xhtml", "<html><body><p>Segundo.</p><script>x()</script></body></html>"
        )
    partes = ler(p)
    assert [t for _, t in partes] == ["Capítulo 1\nPrimeiro.", "Segundo."]


def _epub_com(p, capitulos: dict[str, bytes], espinha: list[str]):
    with zipfile.ZipFile(p, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr(
            "META-INF/container.xml",
            '<container><rootfiles><rootfile full-path="c.opf"/></rootfiles></container>',
        )
        itens = "".join(f'<item id="{i}" href="{i}.xhtml"/>' for i in capitulos)
        refs = "".join(f'<itemref idref="{i}"/>' for i in espinha)
        z.writestr("c.opf", f"<package><manifest>{itens}</manifest><spine>{refs}</spine></package>")
        for i, corpo in capitulos.items():
            z.writestr(f"{i}.xhtml", corpo)


def test_epub_bomba_de_zip_recusado(tmp_path):
    p = tmp_path / "bomba.epub"
    _epub_com(p, {"a": b"<p>" + b"A" * (formatos.EPUB_MAX_ITEM + 1) + b"</p>"}, ["a"])
    assert p.stat().st_size < 100_000  # pequeno no disco, enorme descompactado
    with pytest.raises(ArquivoGrandeDemais):
        ler(p)


def test_epub_soma_dos_capitulos_limitada(tmp_path, monkeypatch):
    monkeypatch.setattr(formatos, "EPUB_MAX_TOTAL", 1000)
    p = tmp_path / "soma.epub"
    _epub_com(
        p, {f"c{i}": b"<p>" + b"x" * 400 + b"</p>" for i in range(5)}, [f"c{i}" for i in range(5)]
    )
    with pytest.raises(ArquivoGrandeDemais):
        ler(p)


def test_epub_capitulo_repetido_na_espinha_entra_uma_vez(tmp_path):
    p = tmp_path / "rep.epub"
    _epub_com(p, {"a": b"<p>Um.</p>"}, ["a"] * 4000)
    assert [t for _, t in ler(p)] == ["Um."]


def test_pdf_por_pagina(tmp_path):
    p = tmp_path / "a.pdf"
    p.write_bytes(gerar_pdf([["Primeira página."], ["Segunda página."]]))
    assert [(pg, t) for pg, t in ler(p)] == [(1, "Primeira página."), (2, "Segunda página.")]


def test_formato_desconhecido(tmp_path):
    p = tmp_path / "a.docx"
    p.write_bytes(b"x")
    with pytest.raises(FormatoNaoSuportado):
        ler(p)


BASE = {
    "arquivo": "a.txt",
    "item_type": "discurso",
    "title": "Discurso",
    "origin": "https://exemplo.org/a",
    "license": "dominio_publico",
}


def test_manifesto_usa_os_campos_da_rota_de_upload():
    item = ItemDoManifesto.model_validate(BASE | {"event_date": "1918-01", "authors": ["Wilson"]})
    assert item.arquivo == "a.txt" and item.metadados.event_date == "1918-01"
    assert item.metadados.origin == "https://exemplo.org/a"
    # origem pode ser referência; licença aberta leva o nome
    ItemDoManifesto.model_validate(
        BASE
        | {
            "origin": "Biblioteca Nacional, códice 12",
            "license": "licenca_aberta",
            "license_name": "CC BY 4.0",
        }
    )
    for ruim in (
        {"license": "copyright"},
        {"license": "licenca_aberta"},
        {"event_date": "18/01/1918"},
        {"item_type": "romance"},
        {"arquivo": ""},
        {"campo_estranho": 1},
    ):
        with pytest.raises(ValueError):
            ItemDoManifesto.model_validate(BASE | ruim)


def test_manifesto_separa_os_a_confirmar(tmp_path):
    m = tmp_path / "acervo.jsonl"
    sem_licenca = {k: v for k, v in BASE.items() if k != "license"} | {"arquivo": "b.txt"}
    linhas = [
        BASE,
        sem_licenca,
        {"arquivo": "c.txt"},
        BASE | {"arquivo": "d.txt", "license": "nao_sei"},
    ]
    m.write_text("\n".join(json.dumps(x) for x in linhas) + "\n\nnao e json\n", "utf-8")
    validos, recusados = ler_manifesto(m)
    # "não sei" é válido: entra em quarentena (fora da busca até a aprovação)
    assert [i.arquivo for i in validos] == ["a.txt", "d.txt"]
    assert [(r.linha, r.arquivo) for r in recusados] == [(2, "b.txt"), (3, "c.txt"), (6, None)]
    assert "license" in recusados[0].motivo and "origin" in recusados[1].motivo
