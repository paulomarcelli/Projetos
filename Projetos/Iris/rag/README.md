# `rag/` · Base documental única e busca híbrida

PDFs e notícias são fontes do mesmo índice. Detalhes, números da avaliação e decisões: `docs/BACKEND.md`, seção "Inteligência".

| Arquivo | O que faz |
|---|---|
| `base.py` | Registra PDFs e notícias como fontes (`sources`) e indexa de forma incremental: trechos originais conciliados (ids mantidos), tokens BM25, países e temas, vetores com cache por hash do texto. |
| `segmentacao.py` | Trechos de ~800 caracteres com posição exata conferida. O que a busca lê de cada um: o título da fonte com o trecho, sem listas de referências. |
| `pergunta.py` | O núcleo de uma pergunta sobre o futuro: o assunto, sem a abertura ("Para onde vai…") e sem o prazo. |
| `tokenizacao.py` | Lemas do spaCy (pt, en, es), sem acento e sem stopwords. A pergunta é tokenizada nos três idiomas. |
| `bm25.py` | BM25 com índice invertido em memória (IDF do Lucene), conferido contra o `rank-bm25`. |
| `temas.py` | Temas por radicais em pt/en/es (sinal para filtros, não classificação fina). |
| `modelos_locais.py` | Embeddings `intfloat/multilingual-e5-base` (768) e rerank `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1`, locais, em CPU. |
| `busca.py` | BM25 + vetores (lista geral e uma por idioma) + RRF, filtros (período, país, região, tema, idioma, tipo, credibilidade), rerank, diversidade e recuperação adaptativa. |
| `resposta.py` | Resposta citada às perguntas sobre notícias (sem contexto, não chama o modelo). |
| `indexar.py` | `uv run python -m rag.indexar`: indexa o que estiver pendente ou for de outra versão do pipeline. |

API: `GET /search` (base única, com filtros); `/news/search` e `/news/ask` (só notícias).
