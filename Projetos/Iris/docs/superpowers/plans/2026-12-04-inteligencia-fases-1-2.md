# Inteligência da Iris · Fases 1 e 2 (plano de implementação)

> **Para quem executa:** use `skills/executing-plans/SKILL.md` com `test-driven-development`. Passos em checkbox.

**Objetivo:** uma base documental única (PDF + notícia) com RAG híbrido de verdade (BM25 + vetores locais + RRF +
rerank + filtros + recuperação adaptativa), sobre uma camada de provedores de IA (DeepSeek primeiro) que já passa
pelo esqueleto do IRIS Optimizer (cache versionado, TokenGuard, Monitor).

**Arquitetura:** `sources` (uma linha por fonte, `id` = id do documento ou da matéria) → `source_chunks` (a antiga
`news_chunks` renomeada, ids preservados) → `chunk_embeddings` (vetores locais por modelo, com hash do texto). O BM25
roda em memória sobre tokens lematizados guardados no banco; a busca vetorial no pgvector; RRF funde; o cross-encoder
reordena; a diversidade limita trechos por fonte.

**Tecnologia:** FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 16 + pgvector, sentence-transformers (torch CPU), spaCy
(pt/en/es sm), rank-bm25 (referência do BM25), DeepSeek pela API compatível com a OpenAI.

## Restrições globais

- Prospectiva, não previsão: nenhum campo de probabilidade numérica; plausibilidade, confiança e qualidade da evidência
  em palavras, como medidas separadas. Validadores recusam número de probabilidade.
- Dependências novas só as autorizadas: sentence-transformers, torch CPU, spaCy + modelos sm pt/en/es, rank-bm25.
- Chave nunca em arquivo, log ou erro. `.env.example` só com placeholder.
- Migração 0004 reversível e sem perder as notícias atuais.
- Testes sem rede (o `conftest` bloqueia); modelos locais e LLM sempre falsos nos testes.
- Frontend e mapa das relações: não tocar.

## Fase 1 · Fundação

1. [ ] **Modelos compartilhados** (`shared/esquemas/`): Fonte, Trecho, Evidência, Entidade, RelaçãoTemporal
   (tipo de afirmação, validade, confiança, origem, data), Cenário (A/B/C, plausibilidade, confiança, qualidade,
   horizonte), RelaçãoEntrePaíses (ISO3, tipo, intensidade, direção, confiança, evidências, cenário) e o validador de
   texto sem probabilidade. Testes primeiro: número recusado, campo extra recusado, ISO3 inválido recusado.
2. [ ] **Geografia** (`shared/geografia/`): `paises.json` gerado (ISO 3166 + nomes pt/en/es do CLDR + região do mapa),
   detector de países num texto. Testes: "Estados Unidos", "EE.UU.", "Brazil" → USA/BRA; palavra comum não casa.
3. [ ] **Optimizer** (`optimizer/`): `ChaveDeCache` (sha256 do conteúdo + versão do pipeline + modelo + tarefa),
   `RegistroDeCache` (memória e banco), `TokenGuard` (limite por chamada e orçamento), `Monitor` (eventos com tokens,
   cache e custo estimado pela tabela de preços com data e link).
4. [ ] **Provedores** (`shared/llm/`): `Provedor` + `ProvedorCompativelOpenAI` (DeepSeek e OpenAI), modelo por tarefa,
   estimativa de tokens, tradução de erros sem a chave, `ClienteLLM` que passa por TokenGuard → cache → provedor →
   Monitor. LangChain (`criar_chat`) com o mesmo provedor e `thinking` desligado nas tarefas de extração.
5. [ ] **Base única** (migração 0004 + modelos): `sources`, `source_chunks` (renomeada), `chunk_embeddings`,
   `optimizer_cache`, gatilho de imutabilidade do nível original. Teste de ida e volta com dados de notícia.
6. [ ] **Código existente na base única**: pipeline de notícias, retenção, grafo e rotas usam `SourceChunk`/`source_id`.
   Suíte antiga verde.

## Fase 2 · RAG híbrido

7. [ ] **Tokenização e BM25** (`rag/tokenizacao.py`, `rag/bm25.py`): lemas do spaCy sem acento e sem stopwords; BM25
   com índice invertido, conferido contra o `rank_bm25.BM25Okapi`.
8. [ ] **Embeddings e rerank locais** (`rag/modelos_locais.py`): e5-base com prefixos, cross-encoder mMARCO, carga
   preguiçosa, desligáveis por configuração.
9. [ ] **Indexação incremental** (`rag/base.py`): registrar PDF e notícia como fonte, trechos por página, países,
   regiões, temas, idioma, tokens; nada refeito se o hash e a versão não mudaram; vetor reaproveitado por hash.
10. [ ] **Busca** (`rag/busca.py`): filtros (período, ISO3, região, tema, idioma, tipo, credibilidade), BM25 +
   vetorial + RRF + rerank + diversidade; recuperação adaptativa (4 → 8 → 16 até haver evidência suficiente).
11. [ ] **Ligações**: upload de PDF registra a fonte e indexa em segundo plano; rotas de notícias usam a busca nova;
   `python -m rag.indexar` reindexa pendentes.
12. [ ] **Documentação**: `docs/BACKEND.md`, READMEs de `rag/`, `graphrag/`, `prospective_engine/`, `optimizer/`.

## Foco de revisão

- Migração com dados reais (cópia do banco de desenvolvimento), ida e volta.
- Texto de fonte externa nunca vira instrução: prompts com delimitação e sanitização de invisíveis.
- Chave em mensagem de erro, log ou repr.
- Filtro com país desconhecido ou período invertido: erro claro, não lista vazia silenciosa.
- PDF de 300 páginas: indexação fora da requisição, sem travar o upload.
