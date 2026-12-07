"""Importação em lote do acervo (Fase 7).

    uv run python -m acervo.importar PASTA/acervo.jsonl --estimar        # só conta e estima
    uv run python -m acervo.importar PASTA/acervo.jsonl --teto-usd 0.10  # importa e indexa

Para cada linha válida do manifesto: lê o arquivo, guarda o texto em partes (`acervo_parts`),
cria a fonte `acervo` e indexa (trechos de ~800 caracteres, BM25 e embeddings locais).

- **Dedup:** pelo hash do texto extraído; o mesmo conteúdo com outro nome não entra de novo.
- **Retomada:** cada item é uma transação. Rodar de novo pula o que já terminou e refaz o que
  ficou pendente ou falhou (processo morto no meio, por exemplo).
- **Progresso:** uma linha por item (`[3/40] ok discurso.txt: 12 trechos`).
- **Custo:** a importação não chama LLM (embeddings locais: US$ 0). A estimativa diz quanto o
  grafo custaria (`acervo.grafo`); o `--teto-usd` recusa o lote se a estimativa passar dele.
- **Licença:** linha sem licença aberta ou sem origem vai para a lista "a confirmar" e não entra.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import logging
import sys
from dataclasses import dataclass, field
from pathlib import Path

from sqlalchemy import select

from acervo.formatos import FormatoNaoSuportado, formato_de, ler
from acervo.manifesto import ItemDoManifesto, Recusado, ler_manifesto
from database.models import AcervoItem, AcervoPart, EtapaStatus, Source
from rag.base import indexar_fonte, registrar_item_do_acervo

logger = logging.getLogger(__name__)


@dataclass
class Relatorio:
    novos: int = 0
    retomados: int = 0
    pulados: int = 0
    falhas: int = 0
    trechos: int = 0
    a_confirmar: list[Recusado] = field(default_factory=list)


def hash_das_partes(partes) -> str:
    h = hashlib.sha256()
    for pagina, texto in partes:
        h.update(f"{pagina}\x1f{texto}\x1e".encode())
    return h.hexdigest()


def _partes_com_numero(partes):
    """Texto sem página (TXT, EPUB...) em várias partes: a parte ganha número (page_number =
    número da parte), para a posição de cada trecho não ser ambígua."""
    if len(partes) > 1 and all(p is None for p, _ in partes):
        return [(i + 1, t) for i, (_, t) in enumerate(partes)]
    return partes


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
        caminho = pasta / item.arquivo
        if not caminho.is_file():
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


def importar(
    manifesto: Path,
    fabrica,
    embeddings,
    *,
    modelo: str,
    dimensao: int,
    saida=print,
) -> Relatorio:
    pasta = manifesto.parent
    itens, recusados = ler_manifesto(manifesto)
    rel = Relatorio(a_confirmar=list(recusados))
    total = len(itens)
    for n, item in enumerate(itens, start=1):
        prefixo = f"[{n}/{total}]"
        caminho = (pasta / item.arquivo).resolve()
        if not caminho.is_relative_to(pasta.resolve()) or not caminho.is_file():
            rel.falhas += 1
            saida(f"{prefixo} erro {item.arquivo}: arquivo não encontrado")
            continue
        try:
            formato = formato_de(caminho)
            partes = _partes_com_numero(ler(caminho))
        except FormatoNaoSuportado as erro:
            rel.falhas += 1
            saida(f"{prefixo} erro {item.arquivo}: {erro}")
            continue
        except Exception as erro:
            rel.falhas += 1
            saida(f"{prefixo} erro {item.arquivo}: leitura falhou ({type(erro).__name__})")
            continue
        if not partes:
            rel.falhas += 1
            saida(f"{prefixo} erro {item.arquivo}: sem texto extraível")
            continue
        sha = hash_das_partes(partes)
        with fabrica() as s:
            existente = s.scalar(select(AcervoItem).where(AcervoItem.content_sha256 == sha))
            fonte = s.get(Source, existente.id) if existente else None
            if (
                existente
                and existente.status == "concluido"
                and fonte is not None
                and fonte.index_status in (EtapaStatus.CONCLUIDA.value, EtapaStatus.IGNORADA.value)
            ):
                rel.pulados += 1
                saida(f"{prefixo} pulado {item.arquivo}: já está no acervo")
                continue
            try:
                if existente is None:
                    existente = AcervoItem(content_sha256=sha, status="pendente")
                    s.add(existente)
                    existente.partes = [
                        AcervoPart(ordinal=i, page_number=pg, text=t)
                        for i, (pg, t) in enumerate(partes)
                    ]
                    rel.novos += 1
                else:
                    rel.retomados += 1
                _copiar_metadados(existente, item, formato, partes)
                s.flush()
                fonte = registrar_item_do_acervo(s, existente)
                r = indexar_fonte(s, fonte, embeddings, modelo=modelo, dimensao=dimensao)
                existente.status, existente.erro = "concluido", None
                s.commit()
                rel.trechos += len(r.trechos)
                saida(f"{prefixo} ok {item.arquivo}: {len(r.trechos)} trechos")
            except Exception as erro:
                s.rollback()
                rel.falhas += 1
                logger.warning("Importação de %s falhou (%s)", item.arquivo, type(erro).__name__)
                saida(f"{prefixo} erro {item.arquivo}: {type(erro).__name__}")
    for r in rel.a_confirmar:
        saida(f"a confirmar: linha {r.linha} {r.arquivo or ''}: {r.motivo}")
    return rel


def _copiar_metadados(destino: AcervoItem, item: ItemDoManifesto, formato: str, partes) -> None:
    destino.arquivo = item.arquivo
    destino.formato = formato
    destino.tipo = item.tipo
    destino.titulo = item.titulo
    destino.autores = list(item.autores)
    destino.veiculo = item.veiculo
    destino.data_fato = item.data_fato
    destino.data_publicacao = item.data_publicacao
    destino.idioma = item.idioma
    destino.origem = item.origem
    destino.licenca = item.licenca
    destino.licenca_detalhe = item.licenca_detalhe
    destino.caracteres = sum(len(t) for _, t in partes)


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
    embeddings = embeddings_locais_ou_nada(settings)
    rel = importar(
        args.manifesto,
        build_session_factory(engine),
        embeddings,
        modelo=settings.embedding_model,
        dimensao=settings.embedding_dim,
    )
    print(
        f"novos={rel.novos} retomados={rel.retomados} pulados={rel.pulados} "
        f"falhas={rel.falhas} trechos={rel.trechos} a_confirmar={len(rel.a_confirmar)}"
    )
    return 1 if rel.falhas else 0


if __name__ == "__main__":
    raise SystemExit(main())
