"""Acervo (Fase 7): leitura dos formatos e validação do manifesto, sem banco e sem rede."""

from __future__ import annotations

import zipfile

import pytest
from pdfs import gerar_pdf

from acervo.formatos import FormatoNaoSuportado, ler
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
    "tipo": "discurso",
    "titulo": "Discurso",
    "origem": "https://exemplo.org/a",
    "licenca": "dominio_publico",
    "licenca_detalhe": "Obra de 1918; autor morto há mais de 70 anos.",
}


def test_manifesto_exige_licenca_aberta_e_link():
    item = ItemDoManifesto.model_validate(BASE | {"data_fato": "1918-01", "autores": ["W. Wilson"]})
    assert item.data_fato == "1918-01"
    for ruim in (
        {"licenca": "a_confirmar"},
        {"licenca": "cc-by-nd"},
        {"origem": "arquivo-local.txt"},
        {"licenca_detalhe": ""},
        {"data_fato": "18/01/1918"},
        {"tipo": "romance"},
    ):
        with pytest.raises(ValueError):
            ItemDoManifesto.model_validate(BASE | ruim)


def test_manifesto_separa_os_a_confirmar(tmp_path):
    m = tmp_path / "acervo.jsonl"
    linhas = [BASE, BASE | {"arquivo": "b.txt", "licenca": "a_confirmar"}, {"arquivo": "c.txt"}]
    import json

    m.write_text("\n".join(json.dumps(x) for x in linhas) + "\n\n", "utf-8")
    validos, recusados = ler_manifesto(m)
    assert [i.arquivo for i in validos] == ["a.txt"]
    assert [(r.linha, r.arquivo) for r in recusados] == [(2, "b.txt"), (3, "c.txt")]
    assert "a_confirmar" in recusados[0].motivo or "licen" in recusados[0].motivo
