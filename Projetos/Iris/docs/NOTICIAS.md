# Notícias em tempo real, RAG e GraphRAG (Fase 3)

> **Estado (04/12/2026): o modo principal é sob demanda.** Decisão do Paulo: não há central de notícias.
> As notícias são buscadas só quando uma análise é criada, sobre o tema dela (5 a 10 notícias), e entram
> no contexto da análise junto com o RAG dos documentos. Economiza tokens, rede e banco.
> A coleta contínua (worker, RAG das notícias e GraphRAG) continua no código como **opcional** e
> desligada: só roda se alguém iniciar o `daily_intelligence.worker`.

## Sob demanda (`POST /news/context`) — o modo principal

```
pergunta da análise ─► entender (código, sem LLM)      ─► GDELT ───────────┐ ao mesmo tempo
"Para onde vai a        atores:  brasil, china            feeds RSS ────────┤
 venda de soja          assunto: comercio, soja           fontes oficiais ──┘
 brasileira à China                                            │
 até 2032?"                                                    ▼
                        é do tema? (atores E assunto, no título ou no começo do resumo)
                                                               ▼
                        pontuar ─► deduplicar ─► as N melhores ─► trecho curto ─► cache (3 h)
```

- **Quem chama:** a criação de cada análise (`prospective_engine/noticias_recentes.py`), com a pergunta
  e os atores; entram até `NEWS_ANALYSIS_MAX` notícias no dossiê. A tela não chama esta busca. A rota
  `POST /news/context` faz a mesma busca para um tema livre.
- **Sem banco e sem LLM:** custo zero de tokens na busca. A análise paga só pelos trechos que usa.
- **Entender a pergunta** (`daily_intelligence/tema.py`):
  - *atores*: países e gentílicos em pt, es e en (`shared/geografia`, a mesma lista do resto da Iris),
    mais regiões, organizações e o governo no lugar do país ("Kremlin", "Casa Branca", "Putin")
    (`relevancia.py`). O nome de quem governa ajuda a achar a notícia, mas não a descarta. Siglas que também são palavras (UN, EU, WHO, US) só em maiúsculas, e "irá" não é o Irã;
  - *assunto conhecido*: `ASSUNTOS`, um vocabulário por família (guerra, comércio, eleições, energia,
    clima, soja…), cada um com as formas em pt, en e es;
  - *assunto livre*: o que sobra de substantivo na pergunta ("fertilizantes"), sem as palavras que toda
    pergunta sobre o futuro tem. Casa com a palavra parecida das outras línguas ("fertilizer").
- **A regra do filtro** (`tema.serve`): a notícia fala dos atores **e** do assunto, no título ou nos
  primeiros 300 caracteres do resumo. Citar os países de passagem não basta: numa pergunta sobre a
  soja, uma matéria sobre Cuba que cita o Brasil e a China fica de fora. **Se nada serve, nada entra.**
  Com dois ou mais atores na pergunta, a notícia cita pelo menos dois (o governo que publica conta).
  Exceção: quando o assunto é um lugar (`LUGARES`: mar do Sul da China, Ormuz, Essequibo, Ártico…) e o
  título diz esse lugar, bastam um dos atores e algum outro assunto. "China conclui pista militar no
  mar do Sul da China" serve a quem pergunta da China e das Filipinas; a nevasca na Caxemira, não.
  Quando a pergunta é sobre a relação ("relações sino-brasileiras", "guerra entre…"), basta o título
  ser sobre o par. O título manda: se ele é de outro país, ou se traz um terceiro país com outro
  assunto ("Brasil e China condenam o ataque a Cuba" numa pergunta de comércio), a matéria não entra.
- **Consulta à GDELT:** os dois primeiros atores em E, cada um como `(português OR inglês)`, e o assunto
  mais preciso. A GDELT busca na tradução inglesa de cada matéria: uma palavra só em português cortaria
  tudo, então o assunto livre não vai na consulta quando há ator ou assunto conhecido. Do resultado só se
  vê o título; ele não pode ser de outro país nem de outro assunto.
- **Os jornais** (`RSS_FEEDS`, 28 de fábrica): em português, Agência Brasil (mundo e economia), Folha,
  Canal Rural, BBC, DW, RFI, Euronews, RTP e ONU News; em espanhol, BBC Mundo e France 24; em inglês,
  BBC, The Guardian, Al Jazeera, ONU News, MercoPress, Euractiv, Kyiv Independent, Moscow Times,
  AllAfrica, Africanews, Middle East Eye, The Hindu, South China Morning Post, Japan Times, Mongabay
  (clima e florestas) e OilPrice (energia). Todos respondem em até 2 s, trazem resumo e data, e o
  robots.txt deixa ler o feed. Quem não deixa ficou de fora (El País, Times of Israel, Ukrainska
  Pravda, Climate Home). O jornal que não responder em 8 s (`NEWS_FEEDS_DEADLINE_SECONDS`) vira falha
  registrada. Cada feed lido vale por 10 minutos: duas análises seguidas não o pedem duas vezes.
- **A mesma história em vários jornais** ocupa um lugar só (`deduplicacao.mesma_historia`): dois
  títulos da mesma língua quase com as mesmas palavras. Entre línguas diferentes, ainda pode repetir.
- **Fontes ao mesmo tempo:** GDELT (`sort=hybridrel`, só pt/en/es, janela `horas`), os feeds RSS
  (`NEWS_CONTEXT_USE_RSS`) e as fontes oficiais e de análise (`NEWS_CONTEXT_USE_FONTES`, ver
  [`FONTES.md`](FONTES.md)), que têm até um terço dos lugares guardado. Uma fonte fora do ar vira uma
  linha em `falhas_de_fonte` e não derruba a busca.
- **Limite e prazo da GDELT:** ela aceita um pedido a cada 5 s por IP. Os pedidos marcam a vez, e no 429
  a busca tenta só mais uma. O que ela não trouxer em 10 s (`GDELT_DEADLINE_SECONDS`, contando a espera da
  vez e a segunda tentativa) vira falha registrada, e a análise segue com o resto. O pedido atrasado
  termina sozinho, sem segurar o próximo.
- **Sem notícia, a análise avisa.** Nos limites, ela diz se a busca não achou nada ou se alguma fonte não
  respondeu (`Dossie.sem_noticias`). Com a busca desligada (`NEWS_ANALYSIS_MAX=0`), não diz nada.
- **Cache por tema** (`NEWS_CONTEXT_CACHE_MINUTES`, padrão 180): "Rússia e Ucrânia" e "Ucrânia e
  Rússia" são o mesmo tema. Resultado vazio não fica guardado.
- **Pedido:** `{"tema": "...", "limite": 8, "horas": 72}` → entidades (atores), palavras (assuntos),
  consulta, notícias (título, veículo, link, data, idioma, trecho, aderência), falhas de fonte, `do_cache`.

**Medida de 30/12/2026**, com 31 perguntas de verdade sobre 442 itens reais da semana (feeds e fontes
oficiais): antes, a pergunta sobre a soja trazia cinco notícias, todas sobre um ataque a Cuba. Depois,
nenhuma trouxe notícia de outro assunto, e as que não tinham matéria na semana ficaram sem nenhuma.
Com a GDELT fora do ar, 9 das 31 tinham alguma notícia quando os jornais eram 6; com os 28, são 18.
Nessa medida, 2 das cerca de 60 notícias escolhidas eram de outro assunto.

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
| `daily_intelligence/tema.py` | Do que a pergunta trata: atores, assunto, consulta à GDELT e o filtro "é do tema?". |
| `daily_intelligence/sob_demanda.py` | A busca sob demanda: fontes ao mesmo tempo, prazo, deduplicação, cache. |
| `daily_intelligence/relevancia.py` | Atores citados num texto e a relevância para RI (termos, organizações, países) antes de guardar. |
| `daily_intelligence/retencao.py` | Retenção em camadas e estatísticas de espaço. |
| `daily_intelligence/deduplicacao.py` | MinHash + LSH (datasketch) sobre trigramas do título; Jaccard ≥ 0,8 = mesma notícia. |
| `daily_intelligence/pipeline.py` | Uma rodada: cada fonte e cada matéria falham sozinhas. |
| `daily_intelligence/worker.py` | APScheduler: rodada a cada `NEWS_POLL_MINUTES` (depois recalcula comunidades) e retenção 1×/dia. |
| `rag/segmentacao.py` | `RecursiveCharacterTextSplitter` (800/120) com a posição de cada trecho conferida. |
| `rag/base.py` | Base única (desde 04/12): a matéria vira fonte; trechos, tokens BM25 e vetores locais (e5-base, 768) incrementais. Ver `BACKEND.md`, "Inteligência". |
| `rag/busca.py` | BM25 + cosseno (pgvector) fundidos por RRF (k = 60), rerank local e recuperação adaptativa; nas rotas `/news/*`, só notícias. |
| `rag/resposta.py` | Cadeia LCEL com fontes numeradas; sem contexto, não chama o modelo. |
| `graphrag/predicados.py` | Os tipos de relação, com simetria e polaridade numa tabela. |
| `graphrag/extracao_temporal.py` | Extração de entidades e relações com data, pelo `ClienteLLM`, conferida depois do modelo (entidade existe, evidência literal, datas). |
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
| POST | `/news/collect` | Uma rodada de coleta agora. Só o administrador (`X-Iris-Admin`): pode chamar a extração com IA. |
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
6. **O `PGVector` da LangChain não foi usado:** ele cria tabelas próprias, fora das migrações e sem a
   rastreabilidade trecho → matéria. O tipo `Vector` vem do pacote `pgvector`.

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

- Feito desde então: cada análise guarda as notícias que recebeu (`noticias_recentes`), o Monitor registra os
  tokens e o custo de cada chamada, e a parte fixa do pedido vem primeiro, para aproveitar o cache do provedor.
- Filtro de relevância: medir os casos limítrofes com o uso real; se ficarem caros, um classificador
  leve (embeddings + regressão logística) treinado com as matérias que a pessoa abre ou descarta.
- Testar com chave real e medir custo por rodada; avaliar a extração com um conjunto anotado.
- Restos de layout no trecho: o "Published" da BBC já sai; outros veículos podem ter os seus.
- Limite de pedidos por pessoa em `/news/context` e de conexões abertas em `/news/stream`. O `/news/ask` já pede
  sessão (`IRIS_EXIGIR_LOGIN`) e reserva no orçamento diário.

## (Removida) Central de notícias no site

A aba `/app/noticias` existiu de 04/12 até a decisão de buscar notícias só sob demanda; foi apagada
(página, testes e capturas estão no histórico do git, commit `5e13b42`). O endereço antigo redireciona
para as investigações.
