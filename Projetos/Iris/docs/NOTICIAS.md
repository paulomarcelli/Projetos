# Notícias em tempo real, RAG e GraphRAG (Fase 3)

> **Estado (04/12/2026): o modo principal é sob demanda.** Decisão do Paulo: não há central de notícias.
> As notícias são buscadas só quando uma análise é criada, sobre o tema dela (5 a 10 notícias), e entram
> no contexto da análise junto com o RAG dos documentos. Economiza tokens, rede e banco.
> A coleta contínua (worker, RAG das notícias e GraphRAG) continua no código como **opcional** e
> desligada: só roda se alguém iniciar o `daily_intelligence.worker`.

## Sob demanda (`POST /news/context`) — o modo principal

```
tema da análise ─► entender (código, sem LLM) ─► consulta GDELT ──┐
"Guerra entre a      entidades: russia, ucrania   (Rússia OR Russia) ├─► pontuar (aderência ao tema
 Rússia e a Ucrânia" palavras: guerra             (Ucrânia OR …)   │    + relevância RI + atualidade)
                                                  feeds RSS filtrados┘  ─► deduplicar ─► as N melhores
                                                  pelo tema                ─► trecho curto de cada uma
                                                                           ─► cache (3 h por tema)
```

- **Sem banco e sem LLM:** custo zero de tokens na busca. A análise paga só pelos trechos que usa
  (~8 notícias × ~400 tokens).
- **Tema → consulta:** entidades (países, ONU, OTAN, UE, Mercosul…) viram grupos `(português OR inglês)`
  em E; palavras do assunto com tradução conhecida (guerra, sanções, acordo…) entram com acento;
  tema fora do vocabulário usa as próprias palavras. Siglas só em maiúsculas ("eu" e "un" são palavras),
  e "irá" não é o Irã.
- **Fontes:** GDELT (`sort=hybridrel`, só pt/en/es, janela `horas`) e os feeds RSS, dos quais só entra o
  que cita **todas** as entidades do tema no título ou no resumo. Uma fonte fora do ar não derruba a busca.
- **Limite da GDELT** (um pedido a cada 5 s por IP): trava global, e no 429 espera a vez e tenta mais uma.
- **Cache por tema** (`NEWS_CONTEXT_CACHE_MINUTES`, padrão 180): "Rússia e Ucrânia" e "Ucrânia e
  Rússia" são o mesmo tema. Resultado vazio não fica guardado.
- **Pedido:** `{"tema": "...", "limite": 8, "horas": 72}` → entidades, palavras, consulta, notícias (título,
  veículo, link, data, idioma, trecho, aderência), falhas de fonte, `do_cache`.
- **Front:** `buscarNoticiasDoTema()` em `frontend/src/services/noticias.ts`. A tela de análise chama
  quando o motor de análise for ligado ao servidor (hoje a conversa é demonstração).

**Teste real (04/12):** "Guerra entre a Rússia e a Ucrânia" trouxe 3 notícias dos feeds (DW, BBC) em
12 s; repetir com as palavras em outra ordem veio do cache em 0 s. A GDELT respondeu 429 neste
ambiente (IP compartilhado, acima do limite dela) — num servidor próprio isso não deve acontecer.

---

# Modo opcional: coleta contínua (desligado)

## O fluxo

```
GDELT DOC 2.0 (15 min) ┐
RSS/Atom de veículos   ┴─► normalização ─► relevância RI ─► deduplicação ─► news_articles
                            (URL canônica,  (URL única no   │  título, veículo, data, link,
                             sem HTML)       banco + MinHash │  lide curto (300 a 500 caracteres)
                                             LSH no título)  ▼
                                                    segmentação (posição exata)
                                                             ▼
                                          news_chunks: texto + embedding (pgvector, HNSW)
                                                       + tsvector (GIN)
                                                             ▼
                                LLM com saída estruturada (tipos fechados de RI)
                                validação: relação só com citação literal do trecho
                                                             ▼
                          graph_entities / graph_mentions / graph_relations
                                                             ▼
                          comunidades (Louvain, networkx) + resumo por comunidade
```

Consulta (`POST /news/ask`): busca híbrida (vetorial + lexical, fusão RRF) → entidades da pergunta e
dos trechos → relações de 1 salto com evidência + resumos das comunidades → cadeia LCEL que cita
cada afirmação com [n] → citações inexistentes removidas.

## Módulos

| Pasta | O que faz |
|---|---|
| `daily_intelligence/fontes/` | GDELT (`artlist`, janela desde a última coleta) e RSS/Atom (feedparser). Nunca gravam no banco. |
| `daily_intelligence/extracao.py` | Trecho da página com trafilatura quando o feed só traz o título. |
| `daily_intelligence/relevancia.py` | Pontua a relevância para RI (termos, organizações, países) antes de guardar. |
| `daily_intelligence/retencao.py` | Retenção em camadas e estatísticas de espaço. |
| `daily_intelligence/deduplicacao.py` | MinHash + LSH (datasketch) sobre trigramas do título; Jaccard ≥ 0,8 = mesma notícia. |
| `daily_intelligence/pipeline.py` | Uma rodada: cada fonte e cada matéria falham sozinhas. |
| `daily_intelligence/worker.py` | APScheduler: rodada a cada `NEWS_POLL_MINUTES` (depois recalcula comunidades) e retenção 1×/dia. |
| `rag/segmentacao.py` | `RecursiveCharacterTextSplitter` (800/120) com a posição de cada trecho conferida. |
| `rag/base.py` | Base única (desde 04/12): a matéria vira fonte; trechos, tokens BM25 e vetores locais (e5-base, 768) incrementais. Ver `BACKEND.md`, "Inteligência". |
| `rag/busca.py` | BM25 + cosseno (pgvector) fundidos por RRF (k = 60), rerank local e recuperação adaptativa; nas rotas `/news/*`, só notícias. |
| `rag/recuperador.py` | `BaseRetriever` da LangChain: o RAG da Iris em qualquer cadeia ou agente. |
| `rag/resposta.py` | Cadeia LCEL com fontes numeradas; sem contexto, não chama o modelo. |
| `graphrag/esquema.py` | 8 tipos de entidade e 12 de relação (Pydantic). |
| `graphrag/extracao.py` | `with_structured_output` + validação (entidade existe, evidência literal, sem laço). |
| `graphrag/normalizacao.py` | Resolução conservadora de nomes (acentos, caixa, apelidos como EUA/USA). |
| `graphrag/comunidades.py` | Louvain com peso = nº de trechos; resumo só quando a comunidade muda. |
| `graphrag/consulta.py` | Busca local (vizinhança com evidência) e global (resumos das comunidades). |

## API

| Método | Rota | O que faz |
|---|---|---|
| GET | `/news` | Lista paginada, filtros `veiculo` e `desde`. |
| GET | `/news/stream` | **Tempo real** (Server-Sent Events): `event: noticia` a cada matéria nova. |
| GET | `/news/search?q=` | Busca híbrida (ou só lexical, sem chave). Resultado por trecho, com a origem de cada um. |
| POST | `/news/ask` | Pergunta com resposta citada, fontes, relações e entidades usadas. Exige chave. |
| POST | `/news/collect` | Uma rodada de coleta agora. |
| POST | `/news/context` | **Sob demanda:** as poucas notícias recentes do tema de uma análise. |
| GET | `/news/stats` | Linhas e espaço em disco de cada tabela, trechos com vetor e os limites em vigor. |
| GET | `/graph/entities`, `/graph/entities/{id}`, `/graph/communities` | O grafo, sempre com a evidência e a matéria de cada relação. |

## Executar

```bash
uv run alembic upgrade head                          # cria as tabelas da 0003
uv run python -m daily_intelligence.worker --uma-vez # uma rodada
uv run python -m daily_intelligence.worker           # contínuo (a cada NEWS_POLL_MINUTES)
uv run python -m daily_intelligence.worker --limpar  # só a retenção
uv run uvicorn backend.main:create_app --factory     # API
```

## Decisões

1. **Direito autoral:** só título, veículo, data, link e um lide curto de até `NEWS_EXCERPT_CHARS`
   (padrão 400; aceita de 300 a 500). O texto integral fica no veículo. Baixar a página da matéria
   vem desligado (`NEWS_FETCH_ARTICLE_TEXT=false`); ligado, respeita o robots.txt do veículo
   (proibido, 401/403 ou robots.txt inalcançável: não baixa). Revisão jurídica, M1.
2. **O grafo não pode mentir:** relação sem citação literal do trecho é descartada; cada relação guarda
   trecho, matéria e extrator (`modelo/versão do prompt`).
3. **Sem chave, nada quebra:** as matérias entram e a busca lexical funciona; vetores e grafo ficam
   `skipped` e podem ser refeitos depois.
4. **Grafo no PostgreSQL** (decisão do Paulo, 04/12): sem serviço novo; migrar para Neo4j depois é
   possível porque nada fora de `graphrag/` conhece as tabelas.
5. **`langchain-experimental` não foi usado:** está sendo descontinuado. A extração usa
   `with_structured_output` da `langchain-core`, que é o que o `LLMGraphTransformer` faz por dentro.
6. **`langchain-postgres`** entrou pela dependência `pgvector` (tipo `Vector` do SQLAlchemy). Não usamos o
   `PGVector` dele porque ele cria tabelas próprias, fora das migrações e sem a rastreabilidade
   trecho → matéria.

## Crescimento controlado (contra o inchaço)

Cinco barreiras, da mais barata para a mais cara. Todas configuráveis no `.env`.

| Técnica | O que faz | Padrão |
|---|---|---|
| **Filtro de relevância** (`relevancia.py`) | Antes de guardar, pontua título (×2) e resumo (×1): termo de RI e organização valem 2, país vale 1; gentílicos contam o país uma vez só e siglas (UN, EU, WHO, US) só em maiúsculas. Sem rede e sem LLM. | `NEWS_RELEVANCE_MIN=4` |
| **Teto por feed e por rodada** | Limita os itens lidos de cada feed e as matérias novas por rodada; o excedente volta na rodada seguinte (janela sobreposta). | `NEWS_MAX_PER_FEED=30`, `NEWS_MAX_NEW_PER_ROUND=120` |
| **Deduplicação** | URL canônica única + MinHash LSH no título (já existia). | Jaccard ≥ 0,8 |
| **Embeddings locais** (desde 04/12) | `intfloat/multilingual-e5-base`, 768 dimensões, em CPU e sem custo de API; os 512 da OpenAI ficaram em `legacy_embedding*`, fora da busca. Vetor repetido é copiado pelo hash do texto. | `EMBEDDING_DIM=768` |
| **Retenção em camadas** (`retencao.py`) | Até 30 dias: tudo. Até 180: o vetor sai (a matéria segue na busca lexical e no grafo). Depois: a matéria sai com trechos e menções; as relações do grafo ficam, com o retrato da fonte (Fase 3); entidades órfãs são apagadas, as contagens refeitas e as comunidades recalculadas. | `NEWS_EMBEDDING_RETENTION_DAYS=30`, `NEWS_RETENTION_DAYS=180` |

**Calibração do filtro** com as 201 matérias reais da primeira rodada: com mínimo 3 passam 90; com 4,
80; com 5, 61. Escolhemos 4: barra esporte, celebridade, comportamento e economia doméstica, e ainda
deixa passar uma notícia com um só termo de RI no título. Ficam de fora casos limítrofes (por
exemplo, uma reportagem da ONU sobre o HIV que só cita a Unaids): é o preço de não usar LLM nessa etapa.

**Rodada real com o filtro** (04/12): 160 itens vistos, 91 fora do tema, 69 guardados; 936 KiB nas
seis tabelas (sem vetores, porque não há chave aqui).

**Ordem de grandeza** (estimativa, não medição): com 512 dimensões, cada vetor ocupa cerca de 2 KiB;
~2 trechos por matéria e ~300 matérias relevantes por dia dão ~1,2 MiB de vetores por dia, e o teto de
30 dias segura essa parte em ~40 MiB mais o índice.

## Validação (04/12/2026)

- 263 testes passando (sob demanda e crescimento controlado incluídos) com PostgreSQL 16 + pgvector 0.6 (180 sem banco). Ruff sem apontamentos nos módulos.
- Migração conferida contra os modelos (autogenerate sem diferenças) e com descida/subida.
- **Rodada real** contra os 6 feeds RSS: 201 matérias guardadas e indexadas (busca lexical), a
  segunda rodada reconheceu as 201 como repetidas. A GDELT não respondeu neste ambiente (rede
  bloqueada) e entrou no relatório como falha de fonte, sem parar a rodada.
- **Não testado com a OpenAI** (sem chave neste ambiente): embeddings reais, extração do grafo e
  resposta foram testados com modelos falsos determinísticos.

## Pendências

- **Quando o motor de análise for ligado (combinado com o Paulo, 04/12):**
  1. **Registro das notícias usadas:** guardar, ligadas a cada análise, as notícias que ela recebeu
     (título, veículo, link, data, trecho, aderência). Sem embeddings: poucas linhas por análise. Permite
     reabrir a análise e ver em que notícias ela se baseou, mesmo que o link saia do ar.
  2. **Medidor de custo:** gravar o `usage_metadata` de cada chamada (tokens de entrada, de saída e
     em cache, por etapa) e o custo calculado com a tabela de preços do `.env`; mostrar o custo real
     de cada análise. Estimativa antes da medição: ~US$ 0,01 (GPT-5 nano) a ~US$ 0,04 (GPT-5 mini)
     por análise completa com 5 perguntas na conversa.
  3. Montar o pedido com a parte fixa no início (método, documentos, notícias) para aproveitar o
     cache de prompt.
- Filtro de relevância: medir os casos limítrofes com o uso real; se ficarem caros, um classificador
  leve (embeddings + regressão logística) treinado com as matérias que a pessoa abre ou descarta.
- Testar com chave real e medir custo por rodada; avaliar a extração com um conjunto anotado.
- Restos de layout no trecho: o "Published" da BBC já sai; outros veículos podem ter os seus.
- Autenticação e limite de requisições antes de expor `/news/ask` e `/news/collect` (geram custo).

## (Removida) Central de notícias no site

A aba `/app/noticias` existiu de 04/12 até a decisão de buscar notícias só sob demanda; foi apagada
(página, testes e capturas estão no histórico do git, commit `5e13b42`). O endereço antigo redireciona
para as investigações.
