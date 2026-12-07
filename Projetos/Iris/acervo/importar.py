"""Importação em lote do acervo (Fase 7): o mesmo caminho do upload pela interface.

    uv run python -m acervo.importar PASTA/acervo.jsonl --estimar        # só conta e estima
    uv run python -m acervo.importar PASTA/acervo.jsonl --teto-usd 0.10  # importa e indexa

Cada linha válida do manifesto (`acervo.manifesto`) passa por `ingestion.service.receber_upload`:
validação do formato, documento com dono `admin:cli`, páginas, e então a fonte na base única
(trechos de ~800 caracteres, BM25 e embeddings locais).

- **Dedup:** pelo SHA-256 do arquivo; o mesmo conteúdo com outro nome não entra de novo.
- **Retomada:** rodar de novo pula o que já terminou e refaz o que ficou no meio (documento que
  falhou ou ficou "processing", fonte não registrada ou não indexada).
- **Progresso:** uma linha por item (`[3/40] ok discurso.txt: 12 trechos`).
- **Custo:** a importação não chama LLM (embeddings locais: US$ 0). A estimativa diz quanto o
  grafo custaria (`acervo.grafo`); o `--teto-usd` recusa o lote se a estimativa passar dele.
- **Licença:** linha sem origem ou sem licença vai para a lista "a confirmar" e não entra;
  licença "nao_sei" entra em quarentena (fora da busca até um administrador aprovar).
"""

from __future__ import annotations

import argparse
import json
import logging
import sys
from dataclasses import dataclass, field
from pathlib import Path

from acervo.formatos import ler
from acervo.manifesto import ItemDoManifesto, Recusado, ler_manifesto
from database.models import Document, DocumentStatus, EtapaStatus, Revisao, Source
from ingestion import processing
from ingestion.errors import ErroDocumento
from ingestion.service import receber_upload
from ingestion.storage import Armazenamento
from ingestion.validation import FORMATOS_DO_ENVIO
from rag.base import indexar_fonte, registrar_documento

logger = logging.getLogger(__name__)
DONO = "admin:cli"
_INDEXADA = (EtapaStatus.CONCLUIDA.value, EtapaStatus.IGNORADA.value)


@dataclass
class Relatorio:
    novos: int = 0
    retomados: int = 0
    pulados: int = 0
    falhas: int = 0
    quarentena: int = 0
    trechos: int = 0
    a_confirmar: list[Recusado] = field(default_factory=list)


@dataclass(frozen=True)
class Estimativa:
    itens: int
    caracteres: int
    trechos: int
    trechos_para_o_grafo: int


def estimar(pasta: Path, itens: list[ItemDoManifesto]) -> Estimativa:
    """Lê e segmenta como a importação (sem banco e sem LLM) e conta quantos trechos iriam ao
    extrator do grafo (os que citam dois atores ou mais, `acervo.grafo.vale_extrair`)."""
    from acervo.grafo import vale_extrair
    from rag.segmentacao import segmentar

    caracteres = trechos = para_o_grafo = 0
    for item in itens:
        caminho = _arquivo(pasta, item)
        if caminho is None:
            continue
        try:
            partes = ler(caminho)
        except Exception:  # o erro aparece de verdade na importação
            continue
        for _, texto in partes:
            caracteres += len(texto)
            for t in segmentar(texto):
                trechos += 1
                para_o_grafo += vale_extrair(t.texto)
    return Estimativa(len(itens), caracteres, trechos, para_o_grafo)


def _arquivo(pasta: Path, item: ItemDoManifesto) -> Path | None:
    caminho = (pasta / item.arquivo).resolve()
    if not caminho.is_relative_to(pasta.resolve()) or not caminho.is_file():
        return None
    return caminho


def importar(
    manifesto: Path,
    fabrica,
    armazenamento: Armazenamento,
    settings,
    embeddings,
    *,
    saida=print,
) -> Relatorio:
    pasta = manifesto.parent
    itens, recusados = ler_manifesto(manifesto)
    rel = Relatorio(a_confirmar=list(recusados))
    total = len(itens)
    for n, item in enumerate(itens, start=1):
        prefixo = f"[{n}/{total}] "
        caminho = _arquivo(pasta, item)
        if caminho is None:
            rel.falhas += 1
            saida(f"{prefixo}erro {item.arquivo}: arquivo não encontrado")
            continue
        formato = FORMATOS_DO_ENVIO.get(caminho.suffix.lower())
        mime = formato.mime if formato else ""
        with fabrica() as s:
            try:
                with caminho.open("rb") as f:
                    doc, duplicado = receber_upload(
                        s, armazenamento, settings, f, caminho.name, mime, item.metadados, DONO
                    )
                if duplicado and doc.status in (
                    DocumentStatus.FAILED.value,
                    DocumentStatus.PENDING.value,
                    DocumentStatus.PROCESSING.value,
                ):
                    doc = _reprocessar(s, armazenamento, doc)
                    duplicado = False
                    rel.retomados += 1
                    novo = False
                else:
                    novo = not duplicado
                if doc.status != DocumentStatus.COMPLETED.value:
                    rel.falhas += 1
                    saida(f"{prefixo}erro {item.arquivo}: {doc.error_code or doc.status}")
                    continue
                if doc.review_status != Revisao.APROVADO.value:
                    if novo:
                        rel.novos += 1
                        rel.quarentena += 1
                        saida(f"{prefixo}quarentena {item.arquivo}: licença a confirmar")
                    else:
                        rel.pulados += 1
                        saida(f"{prefixo}pulado {item.arquivo}: já está em quarentena")
                    continue
                fonte = s.get(Source, doc.id)
                if duplicado and fonte is not None and fonte.index_status in _INDEXADA:
                    rel.pulados += 1
                    saida(f"{prefixo}pulado {item.arquivo}: já está no acervo")
                    continue
                if duplicado:
                    rel.retomados += 1
                elif novo:
                    rel.novos += 1
                fonte = registrar_documento(s, doc)
                s.commit()
                r = indexar_fonte(
                    s,
                    fonte,
                    embeddings,
                    modelo=settings.embedding_model,
                    dimensao=settings.embedding_dim,
                )
                s.commit()
                rel.trechos += len(r.trechos)
                saida(f"{prefixo}ok {item.arquivo}: {len(r.trechos)} trechos")
            except ErroDocumento as erro:
                s.rollback()
                rel.falhas += 1
                saida(f"{prefixo}erro {item.arquivo}: {erro.codigo}")
            except Exception as erro:
                s.rollback()
                rel.falhas += 1
                logger.warning("Importação de %s falhou (%s)", item.arquivo, type(erro).__name__)
                saida(f"{prefixo}erro {item.arquivo}: {type(erro).__name__}")
    for r in rel.a_confirmar:
        saida(f"a confirmar: linha {r.linha} {r.arquivo or ''}: {r.motivo}")
    return rel


def _reprocessar(sessao, armazenamento: Armazenamento, doc: Document) -> Document:
    """Documento que falhou ou ficou no meio (processo morto em `processing`): processa de novo.
    Só a linha de comando faz isto, com o lote parado; a API nunca muda um `processing`."""
    if doc.status == DocumentStatus.PROCESSING.value:
        doc.status = DocumentStatus.FAILED.value
        doc.error_code = "processing_error"
        sessao.commit()
    return processing.processar_documento(sessao, armazenamento, doc.id) or doc


def main(argv: list[str] | None = None) -> int:
    from acervo.grafo import custo_estimado_do_grafo
    from database.session import build_engine, build_session_factory
    from rag.modelos_locais import embeddings_locais_ou_nada
    from shared.config import get_settings

    parser = argparse.ArgumentParser(prog="python -m acervo.importar", description=__doc__)
    parser.add_argument("manifesto", type=Path, help="acervo.jsonl (arquivos relativos a ele)")
    parser.add_argument("--estimar", action="store_true", help="só conta e estima; não importa")
    parser.add_argument("--teto-usd", type=float, default=0.10, help="teto do grafo estimado")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(name)s: %(message)s")
    if not args.manifesto.is_file():
        parser.error(f"manifesto não encontrado: {args.manifesto}")

    itens, recusados = ler_manifesto(args.manifesto)
    est = estimar(args.manifesto.parent, itens)
    custo = custo_estimado_do_grafo(est.trechos_para_o_grafo)
    print(
        json.dumps(
            {
                "itens": est.itens,
                "a_confirmar": len(recusados),
                "caracteres": est.caracteres,
                "trechos": est.trechos,
                "trechos_para_o_grafo": est.trechos_para_o_grafo,
                "custo_importacao_usd": 0.0,
                "custo_grafo_estimado_usd": round(custo, 4),
                "teto_usd": args.teto_usd,
            },
            ensure_ascii=False,
        )
    )
    if args.estimar:
        return 0
    if custo > args.teto_usd:
        print(
            f"Recusado: o grafo deste lote custaria ~US$ {custo:.4f}, acima do teto "
            f"US$ {args.teto_usd:.2f}. Divida o lote ou suba o teto.",
            file=sys.stderr,
        )
        return 3
    settings = get_settings()
    engine = build_engine(settings)
    if engine is None:
        print("DATABASE_URL não está configurada.", file=sys.stderr)
        return 2
    rel = importar(
        args.manifesto,
        build_session_factory(engine),
        Armazenamento(settings.storage_dir),
        settings,
        embeddings_locais_ou_nada(settings),
    )
    print(
        f"novos={rel.novos} retomados={rel.retomados} pulados={rel.pulados} "
        f"falhas={rel.falhas} quarentena={rel.quarentena} trechos={rel.trechos} "
        f"a_confirmar={len(rel.a_confirmar)}"
    )
    return 1 if rel.falhas else 0


if __name__ == "__main__":
    raise SystemExit(main())
