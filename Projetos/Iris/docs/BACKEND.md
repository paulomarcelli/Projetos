# Projeto Iris

Plataforma de inteligência artificial para **prospectiva geopolítica e Relações Internacionais**: investigar questões internacionais, consultar evidências científicas, analisar atores e relações causais e construir cenários futuros fundamentados em fontes.

> **O que está pronto (30/12/2026):** ingestão de documentos, base única com busca híbrida, grafo temporal, motor
> prospectivo (três cenários com fontes), conversa, orçamento de IA e login. As seções abaixo seguem a ordem em que
> cada parte foi feita. Notícias: [`NOTICIAS.md`](NOTICIAS.md). Fontes oficiais: [`FONTES.md`](FONTES.md). O método:
> [`PROSPECTIVA.md`](PROSPECTIVA.md).
>
> **Sem `IRIS_EXIGIR_LOGIN=true` a API fica aberta** para quem a alcança: é o modo de desenvolvimento. Com ela, só
> `/health`, `/auth` e o frontend respondem sem sessão. Veja [Login](#login-fase-6-07122026) e
> [Hospedagem](HOSPEDAGEM.md).

## Escopo

### Fase 1: fundação técnica (concluída)

- API FastAPI com `GET /health` e `GET /health/ready`, com documentação automática.
- Configuração por variáveis de ambiente, validada ao iniciar, sem vazar valores nos erros.
- PostgreSQL 16 com **pgvector** via Docker Compose; SQLAlchemy 2; Alembic.
- Cliente da OpenAI isolado, com timeout, tentativas e tradução de erros.

### Fase 2: ingestão e processamento de PDFs científicos

**Objetivo:** transformar PDFs científicos em texto confiável e rastreável (documento → página), com metadados auditáveis, para que a Fase 3 possa construir a busca sobre essa base.

Implementado:

- **Upload** validado: extensão `.pdf`, tipo declarado `application/pdf`, assinatura real `%PDF-` no início do arquivo, estrutura legível pelo leitor de PDF, limite de tamanho e de páginas. Recusa arquivos vazios, corrompidos, protegidos por senha e de outro tipo.
- **Streaming**: o arquivo é copiado em blocos de 1 MB (calculando SHA-256 e tamanho ao mesmo tempo), nunca inteiro na memória. Corpos acima do limite são cortados pelo `Content-Length` ou assim que passam do limite.
- **Armazenamento** em diretório persistente configurável. O arquivo é salvo como `<id[:2]>/<id>.pdf` (UUID gerado); o nome enviado nunca vira caminho.
- **Extração por página** (pypdf), preservando número da página e acentos (pt/en/es). Páginas e documentos sem texto extraível são sinalizados; falhas de extração ficam registradas.
- **Normalização conservadora**, versionada, guardada junto com o texto bruto.
- **Metadados** do usuário (no upload), do PDF (XMP, dicionário Info, catálogo) e de uma heurística de idioma; cada campo registra a sua fonte. Desconhecido fica `null`. Funciona offline.
- **Deduplicação** por SHA-256 com restrição única no banco, segura com uploads simultâneos.
- **Estados** `pending → processing → completed | failed`, com transições validadas no código e restrições no banco.
- **Remoção consistente** de registro, páginas e arquivo.
- Migração incremental `0002` (só cria tabelas; não mexe no pgvector nem em dados existentes).

**Fora do escopo** (deliberadamente): embeddings, busca vetorial ou lexical, RAG, reranking, GraphRAG, extração de entidades, agentes, motor de prospectiva, interface web, monitoramento de notícias, OCR e autenticação.

## Arquitetura

```text
Iris/
├── frontend/                    → interface (React 19, Vite, TypeScript, Tailwind 4); ver frontend/README.md
│   └── src/
│       ├── pages/ components/   → telas e componentes
│       ├── services/ store/ hooks/ types/ → conversa com a API, estado e contratos
│       └── app/ config/ lib/ styles/ utils/ assets/ previa/ dev/ test/
├── backend/                     → API e coordenação dos módulos (FastAPI)
│   ├── main.py                  → create_app(): rotas, middlewares, tratadores de erro
│   ├── seguranca.py             → cabeçalhos de segurança e IP atrás do proxy
│   ├── titular.py retencao.py   → direitos do titular (LGPD) e prazo dos IPs
│   ├── frontend_estatico.py     → serve o build do frontend no mesmo domínio
│   ├── auth/                    → sessões, CSRF, conferência de origem, limite de tentativas, Google
│   └── api/
│       ├── routes_health.py     → /health e /health/ready
│       ├── routes_auth.py       → /auth: conta, sessão, Google, meus dados, apagar conta
│       ├── routes_documents.py  → /documents (upload, lista, detalhe, páginas, aprovação, remoção)
│       ├── routes_busca.py      → /search: busca híbrida na base única, com filtros
│       ├── routes_prospectiva.py → /prospective/analyses: as análises
│       ├── routes_conversa.py   → /conversation/ask e /optimizer (Monitor e orçamento do dia)
│       ├── routes_grafo.py      → /graph: relações entre países, linha do tempo, mudanças, entidades
│       ├── routes_news.py       → /news: busca sob demanda e a coleta opcional
│       ├── routes_fontes.py     → /fontes: chancelarias, organismos, dados e centros de análise
│       └── upload_limit.py      → middleware: 413 antes de ler corpos grandes demais, em toda rota
├── ingestion/                   → documentos (PDF, EPUB, HTML, TXT, MD, SRT, VTT)
│   ├── validation.py            → nome, tipo, assinatura, tamanho, estrutura
│   ├── storage.py               → disco: temporário → definitivo, lixeira reversível
│   ├── extraction.py            → texto por página ou parte (PDF pelo pypdf, sem OCR)
│   ├── normalization.py         → normalização conservadora (versão "1")
│   ├── metadata.py              → metadados embutidos, idioma, combinação com o usuário
│   ├── processing.py            → pending → processing → completed | failed (só recebe o ID)
│   ├── service.py               → casos de uso (enviar, listar, obter, páginas, aprovar, remover)
│   ├── schemas.py               → entrada e saída da API (sem caminhos internos)
│   └── errors.py                → códigos de erro e mensagens públicas fixas
├── acervo/                      → importação em lote, com retomada e teto de custo; ver ACERVO.md
├── database/                    → modelos, sessão e migrações (0001 a 0011)
├── shared/                      → componentes e estruturas compartilhadas
│   ├── config.py                → Settings (pydantic-settings) e validação
│   ├── llm/                     → provedores, erros, estimativa de tokens, LangChain
│   ├── esquemas/                → Fonte, Trecho, Evidência, Entidade, RelacaoTemporal, Cenario, RelacaoEntrePaises
│   └── geografia/               → países ISO alfa-3, nomes pt/en/es, regiões do mapa
├── optimizer/                   → cache versionado, TokenGuard, orçamento diário, Monitor, preços
├── rag/                         → base única, assunto da pergunta, BM25, vetores locais, rerank e resposta
├── graphrag/                    → grafo temporal de atores e relações com evidência, ritmo e comunidades
├── prospective_engine/          → dossiê, cenários, conferência, conversa e avaliação
├── fontes_oficiais/             → catálogo e leitores das fontes de RI; ver FONTES.md
├── daily_intelligence/          → notícias: busca sob demanda, e coletor opcional (GDELT e RSS)
├── scripts/                     → avaliações da busca, dos vetores e do acervo; gerador da tabela de países
├── tests/                       → unitários, API sem banco e integração com PostgreSQL real
├── docs/                        → documentação técnica e metodológica
├── infra/                       → iniciar.sh (migrações + API); ver HOSPEDAGEM.md
└── Dockerfile · docker-compose.yml · render.yaml · .env.example · pyproject.toml · uv.lock · alembic.ini · README.md
```

### Fluxo do upload

```text
POST /documents/upload
  1. middleware: Content-Length/bytes acima do limite → 413 (nada é gravado)
  2. metadados informados válidos?                    → senão 422
  3. nome .pdf + tipo application/pdf?                → senão 415
  4. cópia em streaming p/ STORAGE_DIR/.tmp: vazio 400, grande 413, sem %PDF 415
  5. pypdf abre a estrutura? senha? páginas demais?   → senão 422
  6. SHA-256 já existe?                               → 200 com o documento existente
  7. INSERT (pending) → arquivo para <id[:2]>/<id>.pdf → COMMIT
     (restrição única violada por upload simultâneo → 200 com o existente)
  8. processing (COMMIT) → extração + metadados + páginas + completed (COMMIT ÚNICO)
     qualquer falha → ROLLBACK → failed + código de erro (COMMIT)
  → 201 com o documento (status completed ou failed)
```

### Decisões e justificativas

| Decisão | Por quê |
|---|---|
| **pypdf** para extrair texto | Python puro (licença BSD), sem binários nativos nem serviços externos, mantido ativamente. Lê só estrutura e texto: **não executa JavaScript**, formulários ou anexos embutidos. A qualidade da extração é inferior à de motores como o PDFium em layouts complexos (colunas, tabelas); trocar de extrator é isolado em `extraction.py`, e cada página registra o extrator e a versão. |
| **python-multipart** | Exigido pelo FastAPI para receber `multipart/form-data` (upload de arquivo). |
| Validação **antes** do banco | Recusas não abrem conexão nem transação; testes de recusa rodam sem banco. |
| Assinatura `%PDF-` no byte 0 | Mais restrito que alguns leitores (que toleram lixo antes do cabeçalho), em troca de não aceitar arquivos disfarçados. |
| Arquivo em disco, nunca no banco | Mantém o banco leve e os backups separáveis. O banco guarda só a chave relativa, que nunca sai pela API. |
| Nome do arquivo em disco = UUID | Path traversal impossível por construção; a chave ainda é validada por regex e resolvida dentro da raiz. O nome original (sanitizado) fica só como metadado de exibição. |
| Arquivo por documento (não por hash) | Dois uploads simultâneos do mesmo PDF não disputam o mesmo arquivo; o perdedor da corrida apaga só o seu temporário. |
| Restrição única em `sha256` | A checagem prévia evita trabalho, mas quem garante a ausência de duplicatas é o banco. Um `IntegrityError` no INSERT devolve o documento que venceu. |
| Commit único para páginas + `completed` | Não existe documento `completed` sem as suas páginas. O banco ainda recusa `completed` sem `page_count`/`processed_at` e `failed` sem `error_code`. |
| `processing` gravado antes do trabalho | Se o processo morrer no meio, o documento fica em `processing` (honesto), nunca em `completed`. |
| Remoção: lixeira → commit → apagar | Se o commit falhar, o arquivo volta para o lugar; se o disco falhar, o registro não é apagado. |
| Processamento síncrono, mas isolado | `processar_documento(sessao, armazenamento, id)` não depende do HTTP. Pode ir para uma fila/worker depois sem mudar a regra. Sem Redis nem Celery nesta fase. A rota é `def` (roda em thread), então a extração não trava o servidor. |
| PDF sem texto = `completed` com `text_extractable=false` | O processamento funcionou; o PDF é que não tem camada de texto (escaneado). O aviso `no_extractable_text` deixa isso explícito para as fases seguintes filtrarem. |
| Texto bruto **e** normalizado por página | A normalização pode mudar de versão; o bruto permite refazê-la sem reprocessar o PDF. `text_sha256` permite conferir integridade. |
| Erros com código estável e mensagem fixa | Nenhuma resposta copia texto de exceção: não há como vazar caminho, URL do banco ou stack trace. |

## Inteligência: base única, provedores e RAG híbrido (04/12/2026)

Evolução da inteligência, Fases 1 (fundação) e 2 (RAG híbrido). A Iris faz **análise prospectiva, não previsão**: plausibilidade só em palavras, e confiança da análise e qualidade da evidência são medidas separadas. Os modelos e validadores recusam probabilidade numérica.

### Base documental única (migração `0004`)

PDF e notícia são **fontes do mesmo índice**. Três níveis:

| Nível | Onde | Regra |
|---|---|---|
| original | `source_chunks` (`level='original'`) | Trecho literal da página do PDF ou do título + trecho da matéria, com posição exata (página, início, fim) e `text_sha256`. **Imutável**: um gatilho do banco recusa `UPDATE` de texto, posição, página, fonte ou nível. |
| sintético | `source_chunks` (`level='sintetico'`) | Reservado (resumo, tradução). O banco exige `derived_from` (ids dos trechos de origem) e `generator`. |
| semântico | `chunk_embeddings` (e o grafo) | Vetores por (trecho, modelo), com `text_sha256` e versão do pipeline. |

- `sources.id` = `documents.id` (PDF) ou `news_articles.id` (notícia): ids estáveis e referência cruzada direta. O banco confere a coerência (`ck_sources_origem_coerente`).
- `news_chunks` virou `source_chunks` **com os mesmos ids**: menções e relações do grafo continuam apontando para os mesmos trechos.
- Os vetores antigos da OpenAI (512) foram preservados em `legacy_embedding*`, fora da busca; o índice HNSW antigo saiu. Os novos ficam em `chunk_embeddings` (768, HNSW cosseno).
- Cada fonte guarda países (ISO alfa-3), regiões, temas, idioma, credibilidade (`alta`, `media`, `baixa`, `nao_avaliada`), data e precisão da data (`dia` ou `ano`: PDF com só o ano não finge o dia).
- `optimizer_cache`: cache versionado do Optimizer (tarefa + modelo + versão do pipeline + hash do conteúdo).
- **Reversível e sem perda:** `upgrade` e `downgrade` conferidos numa cópia dos dados reais de desenvolvimento (69 matérias, 132 trechos), com checksums iguais antes, depois da subida e depois da descida.

**Ingestão incremental** (`rag/base.py`): fonte com o mesmo `content_sha256` e a mesma versão do pipeline não é reprocessada. Quando algo muda, os trechos são **conciliados**: o que tem o mesmo texto na mesma posição mantém o id (e o grafo e o vetor); só o resto é apagado ou inserido. Vetor de um texto já vetorizado (em qualquer fonte, mesmo modelo) é copiado pelo hash, sem passar pelo modelo. O upload de PDF indexa em segundo plano; `uv run python -m rag.indexar` registra e indexa o que estiver pendente ou for de outra versão do pipeline: países, temas e idioma são lidos na indexação, então rode uma vez depois de uma atualização que mude essa leitura (não recalcula os vetores).

### Camada de provedores (`shared/llm/`)

- **DeepSeek primeiro** (API compatível com a da OpenAI), **OpenAI mantida**. Configuração por ambiente: `LLM_PROVIDER`, `DEEPSEEK_BASE_URL`, `LLM_MODEL_EXTRACAO`, `LLM_MODEL_RESPOSTA`, `LLM_MODEL_RESUMO`, `LLM_MODEL_RACIOCINIO`, limites de tokens e orçamento (ver `.env.example`).
- Modelos padrão, conferidos em `GET /models` e na documentação oficial (04/12/2026): `deepseek-flash` (DeepSeek-V4.1-Flash) para extração, resposta e resumo; `deepseek-v4-pro` para raciocínio. O raciocínio (`thinking`) é ligado só na tarefa `raciocinio`; nas outras é desligado explicitamente, porque na DeepSeek ele vem ligado por padrão.
- Erros traduzidos (401, 402 saldo insuficiente, 429, 5xx, tempo esgotado) com mensagens fixas: a chave nunca aparece em erro nem em log (testado).
- Tokens estimados antes de chamar (≈ 0,3 token por caractere latino e 0,6 por caractere chinês, a regra da documentação da DeepSeek); o TokenGuard recusa a chamada antes de gastar.
- Preços (USD por milhão de tokens, pico; fora do pico, metade): `deepseek-flash` 0,006 com acerto de cache, 0,3 sem acerto e 1,2 de saída; `deepseek-v4-pro` 0,044, 1,32 e 3,96. Pico: 01:00–04:00 e 06:00–10:00 UTC, dias úteis. O cache de contexto da DeepSeek é automático por prefixo; o uso volta em `prompt_cache_hit_tokens` e `prompt_cache_miss_tokens`.
- Fontes: [preços](https://api-docs.deepseek.com/quick_start/pricing), [cache de contexto](https://api-docs.deepseek.com/guides/kv_cache), [chat completion](https://api-docs.deepseek.com/api/create-chat-completion/), [códigos de erro](https://api-docs.deepseek.com/quick_start/error_codes), [uso de tokens](https://api-docs.deepseek.com/quick_start/token_usage).

### Provedor NVIDIA (opcional, só teste)

`NVIDIA_MODEL_<TAREFA>` manda aquela tarefa para o catálogo de API da NVIDIA (compatível com a OpenAI), com a
DeepSeek de reserva em 429, 5xx e tempo esgotado. **Pelos termos de teste da NVIDIA (§1.2 e §1.4) é só teste e
avaliação, não produção, e ela usa as entradas e saídas para melhorar os produtos dela (§3.3).** Sem preço por
token publicado: no orçamento, conta pelo pior preço da tabela. Avaliação e recomendação:
`agentes/relatorios/karol/2026-12-07-provedor-nvidia.md` (produção: só DeepSeek).

### IRIS Optimizer (`optimizer/`)

Esqueleto com interfaces usadas pela camada de provedores: **cache** versionado (`CacheEmMemoria`, `CacheNoBanco`), **TokenGuard** (limites por chamada e orçamento do processo) e **Monitor** (tokens, acertos de cache, custo estimado e duração de cada chamada, sem texto). Fluxo de `ClienteLLM.completar`: TokenGuard → cache → provedor → Monitor.

### Modelos compartilhados (`shared/esquemas/`)

Pydantic, `extra="forbid"`: `Fonte`, `Trecho`, `Evidencia`, `Entidade`, `RelacaoTemporal` (tipo de asserção: fato documentado, afirmação de fonte, interpretação, hipótese ou inferida pelo sistema; vigência; confiança; documento e data de origem), `Cenario` (papel A continuidade, B transformação, C ruptura; plausibilidade em palavras; confiança; qualidade da evidência; horizonte) e `RelacaoEntrePaises` (ISO alfa-3, tipo, intensidade, direção, confiança, evidências, cenário; intensidade não é plausibilidade). Os textos passam por `sem_probabilidade_numerica`, que recusa "70% de chance", "0,7", "1 em 4", "p = 0,3" e afins. Países e regiões: `shared/geografia/` (os 249 da ISO 3166-1 e o Kosovo, com o código de uso comum XKX; nomes e gentílicos em pt/en/es; as regiões do mapa). O detector lê "sino-brasileiras" e "norte-americana", separa "Irã" de "irá" pelo til e deixa de fora o que é também outra palavra ou nome de gente ("Reunião de cúpula", "Granada", "Maurício"): esses países só contam pelo nome por extenso ("ilha da Reunião").

### Busca híbrida (`rag/busca.py`, `GET /search`)

```text
pergunta → núcleo (sem "para onde vai…" e sem "até 2032")
         ─┬─ BM25 (lemas spaCy pt/es/en, índice invertido em memória) ─┐
          └─ vetores e5-base (pgvector): lista geral e uma por idioma ──┴─ RRF (k=60)
          → filtros (SQL) → rerank mmarco (janela de 24) → diversidade (≤ 2 por fonte;
            sobrando lugar, os outros trechos bons das mesmas fontes)
          → adaptativa: 4 trechos; dobra (até 16) só se há evidência de outra fonte que não coube
            (a análise pede logo tudo o que o rerank leu e fica com até 16)
```

- **Núcleo da pergunta** (`rag/pergunta.py`): a Iris recebe perguntas sobre o futuro, e nenhum documento de hoje diz "para onde vai" nem fala de 2032. Com essas palavras, o rerank dava nota negativa a trechos exatamente do assunto e a análise saía com aviso de evidência fina. A busca usa só o assunto ("venda de soja brasileira à China"), em pt, es e en. Pergunta sobre um fato ("Por que o Brasil suspendeu…?") não muda. O dossiê junta os atores no fim.
- **Documento anexado à pergunta** (`delimitacao.documentos`, até 8 ids de `GET /documents`): entra primeiro no dossiê, com `anexado="sim"`, mesmo que a busca geral não o escolha. A busca é feita dentro de cada anexo e eles ficam com até metade dos 16 trechos. Anexo sem nada sobre a pergunta, ainda não lido, apagado ou em revisão não entra, e a análise diz isso na primeira limitação.
- **Título na frente do trecho** (`rag/segmentacao.py`): as palavras, o vetor e o rerank leem o título da fonte com o trecho, porque o trecho nem sempre diz de que documento é. O texto guardado e citado continua literal. Título novo refaz os vetores e mantém os ids.
- **Vaga por idioma**: o vetor prefere textos no idioma da pergunta. Além da lista geral há uma para pt, en, es e outros, e os 3 primeiros de cada uma sempre chegam ao rerank. Base ou filtro de um idioma só usa a lista geral. Com 30 mil trechos, a consulta leva o mesmo tempo de antes (~0,25 s).
- **Fora da busca**: listas de referências (dois terços do trecho ou mais), enfeites e títulos soltos ficam guardados para leitura, sem tokens e sem vetor. O único trecho de uma fonte sempre entra. O grafo com `--so-com-atores` também não paga por listas de referências.
- **Documentos de verdade**: 58 de 64 perguntas acham o trecho certo na análise, medidas em 14 documentos em três idiomas. Números, causa e o que ainda falha: `docs/ACERVO.md`, seção "Avaliação da busca".
- **BM25 de verdade**: fórmula do Okapi (k1 = 1,5; b = 0,75) com o IDF do Lucene, sempre positivo. Com o IDF clássico, uma base de 1 ou 2 trechos (o primeiro PDF) não achava nada. As notas são conferidas contra o `rank-bm25`. Tokens: lemas do spaCy sem acento e sem stopwords. A lista do spaCy tirou palavras de conteúdo como "acuerdo", "estado" e "conselho", que voltaram. O índice é refeito quando a base muda. Os pesos ficam prontos em vetores do numpy: com 30 mil trechos sorteados, a consulta caiu de 65 ms para 0,7 ms (25/12/2026). Um módulo em C++ não traria ganho que se note.
- **Filtros**: período (`desde`, `ate`), país (ISO alfa-3 ou nome inequívoco), região, tema, idioma, tipo (`pdf`, `noticia`) e credibilidade mínima. Valor inválido → 422 `invalid_filter` com o que é aceito.
- **Adaptativa**: devolve `evidencia_suficiente` (2 trechos relevantes de fontes distintas). Quando é falso, a resposta deve dizer que a base é fina, em vez de completar. O rerank lê 24 candidatos; lê mais uma leva quando a relevância chega ao fim da primeira ou quando nela não há 2 trechos relevantes.
- `/news/search` e `/news/ask` usam a mesma busca, só com notícias, e mantêm o contrato com a interface.

### Embeddings e rerank: escolha medida

Conjunto `tests/fixtures/recuperacao_pt_en_es.json`: 36 trechos (12 distratores difíceis: mesmos atores, fatos diferentes), 38 perguntas em pt, en e es, escrito para o teste. `--longo` põe o fato depois de ~150 palavras de contexto genérico, como num trecho de PDF.

| Modelo de embeddings | MRR curto | MRR longo | Tamanho | Tempo (CPU) |
|---|---|---|---|---|
| paraphrase-multilingual-mpnet-base-v2 | 1,00 | 0,15 (corta em 128 tokens) | 1,1 GB | – |
| multilingual-e5-small | – | 0,83 (0,91 com rerank) | 0,5 GB | – |
| **multilingual-e5-base** (escolhido) | 0,87 (0,93 com rerank) | 0,88 (0,99 com rerank) | 1,1 GB | ~39 ms/texto |
| bge-m3 | 1,00 | 0,99 | 2,3 GB (568M parâmetros) | ~122 ms/texto |

**e5-base** (MIT, 278M parâmetros, 768 dimensões, até 512 tokens): com o rerank, empata com o bge-m3 nos trechos longos, com metade do disco e um terço do tempo. **Rerank `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1`** (Apache-2.0, 118M parâmetros, ~0,5 GB, multilíngue): ~20 ms por par.

**Busca completa no banco** (`scripts/avaliar_busca.py`, 30/12/2026):

| Configuração | MRR curto | MRR longo | recall@4 longo | Tempo por pergunta |
|---|---|---|---|---|
| BM25 | 0,647 | 0,647 | 0,737 | ~8 ms |
| BM25 + e5 (RRF) | 0,863 | 0,800 | 0,868 | ~40 ms |
| **BM25 + e5 + rerank** | **0,961** | **1,000** | **1,000** | 230–400 ms |
| Adaptativa (rerank) | relevante presente em 38/38, k = 4 em todas | 38/38, k = 4 | – | 230–400 ms |

Por idioma (rerank, curto): pt 0,933, en 1,0, es 0,95. Com a janela de 16, o MRR curto era 0,974: uma pergunta em espanhol passou do 1º para o 2º lugar. A troca vale pelos documentos de verdade (`docs/ACERVO.md`). Limiar de relevância do rerank (logit 0) calibrado no mesmo conjunto: passam 31 de 38 trechos relevantes e 7 de 1330 distratores. 

**Perguntas sobre o futuro** (`tests/fixtures/perguntas_prospectivas.json`, 30/12/2026): 25 perguntas em pt, en e es, com um ou mais trechos relevantes cada, sobre os mesmos 36 trechos e mais 8 (soja, com distratores do mesmo assunto e dos mesmos atores). O script mede os dois conjuntos.

| O que passa do limiar | Pergunta inteira | Só o núcleo |
|---|---|---|
| Relevantes, trecho curto | 7 de 40 | **29 de 40** |
| Distratores, trecho curto | 0 de 1053 | 4 de 1053 |
| Relevantes, trecho longo | 2 de 40 | **18 de 40** |
| Distratores, trecho longo | 0 de 1053 | 2 de 1053 |
| Perguntas de fato (31 de 38 e 7 de 1330) | – | iguais |

O limiar ficou em 0. Baixar para −1 traria mais 3 relevantes nos trechos curtos e 8 nos longos, com 9 distratores em vez de 7 no conjunto de fatos.

**Perguntas abertas** (`tests/fixtures/avaliacao_aberta.json`, 31/12/2026): 30 perguntas como uma pessoa escreve ("Como o BRICS pode mudar a posição internacional do Brasil até 2035?") sobre os 14 documentos de `docs/ACERVO.md`, e 16 sem resposta na base. A análise só sai com 2 trechos, e a pergunta aberta não repete as palavras de nenhum documento. Eram dois defeitos: os trechos certos estavam nas posições 29 e 40 da fusão, e o rerank lia 24; e muitos ficavam entre 0 e −1,6, logo abaixo do limiar. Nas perguntas sem resposta, a segunda melhor nota ficava em −2,7 ou menos.

A busca passou a ler outra leva quando falta evidência, e o dossiê, com menos de 4 trechos aprovados, completa com os de nota a partir de −2 (`LIMIAR_PROXIMO`) que falam de um ator. Eles não contam para a evidência bastar.

| No dossiê | Antes | Agora |
|---|---|---|
| 2 trechos do documento certo: as 16 perguntas que ajustaram a regra | 12 | **16** |
| 2 trechos do documento certo: as 14 que só conferem | 6 | **10** |
| Perguntas sem resposta que virariam análise (16) | 0 | 0 |
| Trechos certos nas perguntas sobre o futuro, curtos (40) | 28, com 4 alheios | **32**, com 4 alheios |
| Trechos certos nas perguntas sobre o futuro, longos (40) | 16, com 1 alheio | **30**, com 3 alheios |
| Tempo do dossiê, média de 12 perguntas | 1,2 s | 1,7 s |

As quatro que ainda falham no grupo de conferência acham 1 trecho. Medir de novo: `scripts/avaliar_acervo.py` e `scripts/avaliar_busca.py`.

Limitação: os conjuntos são pequenos e escritos para o teste. O primeiro tem um trecho relevante por pergunta, então a expansão da adaptativa só é exercitada nos testes unitários.

## Grafo temporal (Fase 3, 05/12/2026)

Um grafo só (`graph_relations`, migração `0005`) sobre PDFs e notícias. Plano e decisões:
`docs/superpowers/plans/2026-12-05-inteligencia-fase-3-graphrag-temporal.md`; código e arquivos:
`graphrag/README.md`.

- **Relação temporal.** Cada relação guarda o predicado (17, lista fechada), o tipo do mapa
  (cooperação, competição, conflito, dependência, influência, fluxo, derivado do predicado), a
  asserção (`fato`, `anuncio`, `intencao`, `especulacao`), a vigência (`em_vigor`, `encerrada`,
  `prevista`, `indeterminada`) com início e fim e a precisão de cada data, intensidade e confiança
  em palavras, a evidência literal e o **retrato da fonte** (tipo, título, URL, veículo, data e
  precisão) com o hash do trecho. Nenhum número de probabilidade.
- **O grafo pago não some.** `chunk_id`, `article_id` e `doc_source_id` são `ON DELETE SET NULL`
  (conferidos no commit, `DEFERRABLE INITIALLY DEFERRED`, porque há mais de um caminho de
  cascata). A retenção de notícias e a reindexação de PDF deixam de apagar relações; a relação
  fica legível pelo retrato. Unicidade (migração `0006`): (origem, destino, predicado, fonte,
  hash da EVIDÊNCIA). Duas citações diferentes do mesmo par no mesmo trecho ficam as duas; a
  mesma citação achada num trecho novo (reindexação) é a mesma linha e volta a apontar para o
  trecho atual. A evidência gravada é o trecho literal do texto e precisa nomear uma das pontas.
- **Países em ISO alfa-3** pelo detector de `shared/geografia` ("EUA", "Estados Unidos" e
  "United States" são a mesma entidade). Um país já gravado é achado pelo código, e a leitura
  mostra o nome atual da tabela: mudar um nome lá não cria outra entidade.
- **Incremental.** `graph_extractions` (trecho, extrator e versão, hash do texto, status,
  descartes): só o trecho novo ou alterado vai ao modelo; o que falhou volta na rodada seguinte.
  A extração passa pelo `ClienteLLM` (TokenGuard → cache no banco → DeepSeek → Monitor), uma
  transação por trecho. Upload de PDF não gasta crédito sozinho: a extração roda pelo
  `python -m graphrag.extrair` ou pelo coletor de notícias (só a matéria recém-indexada).
- **Mudança, não sobrescrita.** `graph_relation_changes` é dado derivado, refeito por par (com
  trava por par no PostgreSQL): só conta mudança quando a fonte é de um DIA mais novo, em UTC;
  inversão e novo tipo comparam só asserções comparáveis (fato com fato, anúncio ou intenção
  entre si, especulação com especulação). Uma fonte antiga extraída depois entra no lugar certo
  da linha do tempo. Coletor e CLI não extraem o mesmo trecho ao mesmo tempo (trava por trecho).

| Rota | O que devolve |
|---|---|
| `GET /graph/entities/{id}/neighborhood?desde&ate` | Vizinhos com os tipos e as afirmações afirmadas ou vigentes no período. |
| `GET /graph/evolution?a&b` | Afirmações do par na ordem das datas e as mudanças (antes e depois). |
| `GET /graph/signals?desde&ate` | Sinais fracos: (par, tipo) que aparece pela primeira vez e mudanças do período. |
| `GET /graph/countries?desde&ate&limite` | `RelacaoEntrePaises` para o mapa (contrato abaixo). |
| `GET /search?grafo=true` | A busca híbrida de sempre e, em `grafo`, as afirmações dos trechos achados e das entidades citadas (com duas ou mais, só as relações entre elas), no período dos filtros e com os MESMOS filtros de fonte (tipo, país, região, tema, idioma, credibilidade); afirmação de fonte que já saiu da base fica de fora quando há filtro. |

`/graph/signals` faz tudo no banco com limite (`limite` 1 a 500, padrão 100; índice par + tipo +
data da `0006`): 0,01 s com 200 mil relações. Quando o limite corta, ficam as relações mais
recentes. Ids de entidade fora do bigint → 422.

**Pares que aceleraram (`graphrag/ritmo.py`, `temporal.aceleracoes`, 25/12/2026).** O dossiê do
motor recebe também os pares de que a base passou a falar mais: os últimos 30 dias contra os 150
anteriores. O normal é o ritmo da base inteira, porque ela cresce, e o par precisa passar dele. Conta
dias com notícia, e não matérias: um despacho copiado por vinte jornais vale um dia. Só entra o par
com pelo menos 3 dias recentes, o dobro do esperado e um teste binomial que sobrevive à correção de
Benjamini–Hochberg (5%), porque com milhares de pares alguns dobram por acaso. Em vinte bases
sorteadas de 2.000 pares, no máximo três deram algum alarme falso. Com 200 mil relações leva 0,24 s,
e com os atores da pergunta, 0,15 s.

#### Contrato estável de `GET /graph/countries` (consumido pelo mapa da interface)

Parâmetros, todos opcionais: `desde`, `ate` (ISO 8601; sem fuso = UTC; invertido → 422
`invalid_period`) e `limite` (1 a 20000, padrão 5000: quantas afirmações mais recentes entram no
agregado; protege a rota pública). Resposta: lista de objetos, um por (par de países, tipo):

```json
{"origem": "BRA", "destino": "CHN", "tipo": "cooperacao", "intensidade": "moderada",
 "direcao": "bidirecional", "confianca": "alta", "evidencias": ["rel:12", "rel:40"],
 "cenario": "presente", "descricao": "Brasil e China cooperam (2 fontes).",
 "fontes": [{"citacao": "Brasil e China assinaram um acordo de cooperação", "veiculo": "n.example",
             "data": "2026-12-01", "titulo": "Brasil e China", "url": "https://n.example/a"}]}
```

- `origem`/`destino`: ISO 3166-1 alfa-3, sempre diferentes; `tipo`: `cooperacao`, `competicao`,
  `conflito`, `dependencia`, `influencia` ou `fluxo`; `direcao`: `origem_para_destino`,
  `destino_para_origem` ou `bidirecional`; `cenario`: sempre `presente` nesta rota.
- `intensidade` e `confianca`: `baixa`, `moderada` ou `alta`, em palavras. Nunca número.
- Regras: só asserções `fato` e `anuncio`; intensidade = a mais frequente (empate: a mais
  recente); confiança alta com duas fontes independentes e algum fato (a mesma nota de agência
  em duas fontes conta uma vez); um predicado cuja afirmação mais recente diz "encerrada" sai do
  par, e os outros predicados do par ficam.
- `evidencias`: ids `rel:<id>` das afirmações, que `GET /graph/evolution` detalha.
- `fontes` (acrescentado em 06/12/2026, pedido do mapa da Sofia): sempre presente, lista
  possivelmente vazia, com até 10 itens na ordem das afirmações (mais recente primeiro).
  - Cada item tem `citacao`, `veiculo` e `data`, e `titulo` e `url` quando existem.
  - `citacao` é a evidência literal gravada na afirmação.
  - `data` é "AAAA-MM-DD", "AAAA" quando só o ano é conhecido, ou "" sem data.
  - A mesma citação da mesma fonte aparece uma vez.
  - Nada é inventado: uma afirmação sem veículo, título, url e data não vira fonte, e
    campo ausente fica fora do objeto (nunca `null`).
- Mudanças só acrescentam campos opcionais; nenhum campo acima muda de nome ou de sentido sem
  combinar com a interface.

Datas sem fuso são UTC; período invertido → 422 `invalid_period`; entidade inexistente → 404.
`GET /graph/entities/{id}` passou a mostrar relações de PDF e de notícia já apagada (com
`article_id` nulo e o retrato da fonte); `/news/ask` usa só relações de notícias, pelo retrato.

**Execução real (05/12/2026):** 132 trechos de 69 notícias (nenhum PDF na base), 137 relações,
108 entidades, 9 mudanças, US$ 0,021 no Monitor (estimativa máxima antes de chamar: US$ 0,35).
Avaliação, casos e limitações: `agentes/relatorios/karol/2026-12-05-grafo-temporal.md`.

## Motor prospectivo (Fase 4, 06/12/2026)

Da pergunta e da delimitação (horizonte, região, atores, objetivo) a uma análise com conjuntura, atores,
forças, incertezas, opções postas à prova e os cenários A continuidade, B transformação e C ruptura.
Toda afirmação diz
o tipo (fato, inferência ou hipótese) e cita trechos literais conferidos no código. A
plausibilidade sai só em palavras. Como funciona, mapeamento para o frontend e diferenças:
[`prospective_engine/README.md`](../prospective_engine/README.md).

| Rota | O que faz |
|---|---|
| `POST /prospective/analyses` | Corpo = `Delimitacao` (`pergunta` 10–500, `horizonte` {inicio, fim}, `regiao` [ids], `atores` [até 12] e, opcionais, `recorte` (a região como a pessoa escreveu, até 200) e `objetivo` (até 500)). Registra e gera em segundo plano → **202** com o envelope em `gerando`. 422 pedido inválido (inclusive pergunta com probabilidade em número); 429 `too_many_analyses` (mais que `PROSPECTIVE_MAX_SIMULTANEOUS` gerando); 503 `llm_not_configured`. **Gasta crédito.** |
| `GET /prospective/analyses/{id}` | O envelope. `?formato=prospectiva` (padrão: `AnaliseProspectiva`) ou `frontend` (`ResultadoDeInvestigacao`). 404 `analysis_not_found`; 422 id ou formato inválido. |
| `GET /prospective/analyses` | As mais recentes primeiro (`limite` 1–100, `deslocamento`), sem o resultado; traz `horizonte_fim`. |
| `DELETE /prospective/analyses/{id}` | Apaga a análise da própria conta, sem volta → **204**. 401 `login_required` sem conta; 404 se não existe ou é de outra pessoa; 409 `analysis_in_progress` enquanto gera. |

Envelope:

```json
{"id": "…", "pergunta": "…", "estado": "pronta", "criada_em": "…", "concluida_em": "…",
 "versao_do_motor": "prospectiva-4", "modelos": {"estrutura": "deepseek-flash",
 "cenarios": "deepseek-v4-pro"}, "custo_usd": 0.026, "chamadas": [{"etapa": "estrutura", …}],
 "erro": null, "delimitacao": {…}, "formato": "prospectiva", "analise": {…}}
```

Estados:
- `gerando`;
- `pronta`;
- `evidencia_insuficiente`: a base não tem nada sobre os atores; nenhum modelo é chamado;
- `falhou`.

Com `falhou`, `erro` = {`codigo`, `mensagem`}, sempre com mensagem fixa (nunca o texto da
exceção). Códigos:
- `orcamento_excedido`;
- `resposta_invalida`;
- `llm_indisponivel`, `llm_ocupado` (429), `llm_sem_saldo` (402), `llm_chave_recusada` (401 ou 403);
- `tempo_esgotado`: "gerando" há mais de 30 minutos (o processo pode ter morrido) é lido assim;
- `erro_interno`.

Tabela `prospective_analyses` (migração `0007`, só cria a tabela). Teto de custo por análise:
`PROSPECTIVE_MAX_USD` (padrão 0,25, preço de pico com saída máxima). `PROSPECTIVE_RIVAL` (padrão
`false`) liga a segunda leitura independente, dentro do mesmo teto. `PROSPECTIVE_LEAN` (padrão
`false`) troca o motor pelo enxuto, `prospectiva-5`, em três passos: `modelos` e `chamadas` trazem
`estrutura`, `plano`, `narrativas` e `desdobramentos`. `PROSPECTIVE_EFFORT` (vazio, `low`, `high` ou
`max`) diz quanto o modelo pensa.

Desde a Fase 5, o POST também reserva `PROSPECTIVE_MAX_USD` no orçamento diário do usuário
(o da sessão, desde a Fase 6): sem espaço, **429** `budget_exceeded`.

## Conversa e IRIS Optimizer (Fase 5, 06/12/2026)

O servidor da conversa do frontend (`frontend/src/services/conversa.ts`). Detalhes do Optimizer: [`optimizer/README.md`](../optimizer/README.md).

| Rota | O que faz |
|---|---|
| `POST /conversation/ask` | Corpo `{pergunta (3–500), contexto: ContextoDaPergunta}` (o mesmo tipo do frontend: `investigacaoId`, `anteriores`, `horizonte` 1/3/5/10/25, `delimitacao` {recorte, atores, objetivo, ano, inicio, documentos}, `foco`). Resposta: **Server-Sent Events**, uma linha `data: {EventoDaPergunta}` por evento. Erros (422, 413, 429, 503) também em SSE. **Gasta crédito.** |
| `GET /optimizer/monitor` | Chamadas, do cache, falhas, tokens, custo e duração média por `tarefa`, `modelo`, `usuario`, `origem` ou `dia`, só do usuário que pede (todos com `X-Iris-Admin`). 422 `invalid_period`, 403 `admin_required`. |
| `GET /optimizer/budget` | Orçamento do dia (UTC) de quem pede e o global. `disponivel_usd` é o menor entre o que resta à pessoa, à rede (IP) e à Iris. |

Fluxo de eventos:
- **sem `investigacaoId`** (abre a investigação): `etapa` `pergunta` → `evidencias` → `atores` →
  `cenarios` e, por último, `{"tipo":"resposta","resposta":{"tipo":"analise","investigacaoId":
  "<uuid>","versao":1,"cenarios":"prontos","demonstracao":false}}`. A análise é a do motor
  prospectivo (horizonte = do ano que vem até o ano atual + `horizonte`; sem ele, até o ano escrito
  na pergunta, como "até 2032" ou "próxima década"; sem nenhum, 5 anos; atores e recorte da
  `delimitacao`), lida em `GET /prospective/analyses/{id}?formato=frontend`. Base sem evidência:
  as etapas param em `evidencias` e a análise vem em `evidencia_insuficiente`.
  A partir de `evidencias`, cada etapa traz também o `investigacaoId`: a análise já existe. Se a
  conexão cair ou a página fechar, o servidor continua, e a tela a acompanha por esse id na rota de
  consulta. Repetir a mesma pergunta enquanto ela roda acompanha a que está em andamento, sem
  reservar nem pagar outra.
- **sinal de vida:** a etapa dos cenários passa minutos sem evento (4 min 33 s na análise real de
  30/12/2026). A cada 15 s de silêncio o servidor manda o comentário `: ok`, que a tela ignora: ela
  só dá a conexão por perdida depois de 1 minuto sem receber nada, e os proxies que fecham conexão
  calada (30 a 60 s) não a derrubam.
- **com `investigacaoId`** (aprofunda): `etapa` `evidencias` e `{"tipo":"resposta","resposta":
  {"tipo":"complemento","investigacaoId","intencao","demonstracao":false,"afirmacoes":[{"tipo":
  "fato|inferencia|hipotese|limitacao","texto","evidencias":["e-t1-1"]}]}}`. O campo
  `afirmacoes` é o que a tela mostra, com o rótulo de cada tipo.
  Responde só com a análise gravada; ids de evidência são os do `ResultadoDeInvestigacao`; fato
  sem evidência e número de probabilidade são descartados.
- **erros** viram o último evento, com texto fixo: `{"tipo":"resposta","resposta":{"tipo":
  "erro","mensagem":"…"}}` (orçamento, investigação não encontrada ou não pronta, resposta
  inválida, provedor fora, sem saldo ou com a chave recusada). O aviso de cota diz de quem ela é
  (da pessoa, da rede ou da Iris), quanto é e que recomeça às 21h de Brasília (0h UTC). Sem LLM configurado: `{"tipo":"indisponivel"}`.

Se a pessoa fechar a página no meio, a análise termina e fica gravada (o que foi pago não se
perde).

### Usuário, dono e limites (revisão das Fases 4 e 5)

**Desde a Fase 6, o usuário é o da sessão** (`u-<id da conta>`; ver [Login](#login-fase-6-07122026)).
O cabeçalho `X-Iris-Usuario` **não é mais aceito**: só vale com `IRIS_ACEITAR_CABECALHO_USUARIO=true`
(testes e desenvolvimento), e nunca quando há sessão.

- **Sem sessão**, com `IRIS_EXIGIR_LOGIN=true`, **401** `login_required`; sem essa variável, o
  usuário é `anonimo@<ip do cliente>`.
  Os anônimos **não** dividem um dono: cada IP é um anônimo, com as suas análises e o seu
  orçamento. Pessoas atrás do mesmo IP (NAT, proxy) se enxergam entre si.
- **Dono das análises** (`prospective_analyses.owner`, migração `0009`; as antigas ficaram com
  `anonimo`): `GET /prospective/analyses` lista só as do usuário; `GET /prospective/analyses/{id}`
  e o complemento da conversa dão **404** / "Investigação não encontrada" para a de outro, sem
  revelar que existe.
- **Monitor:** `GET /optimizer/monitor` mostra só o gasto de quem pede; `?usuario=<outro>` dá
  **403** `admin_required`.
- **Visão global:** cabeçalho `X-Iris-Admin` igual a `OPTIMIZER_ADMIN_TOKEN` (comparação em tempo
  constante) lista todas as análises e o Monitor de todos. Sem a variável, fica desligada.
- **Orçamento:** além do limite por usuário e do global, há o **limite por IP**
  (`OPTIMIZER_IP_DAILY_USD`, vazio = o mesmo do usuário). Trocar o nome no mesmo IP não multiplica o
  limite. Sem IP (CLI), tudo cai no balde `local`. Atrás de proxy reverso, rode o uvicorn com
  `--proxy-headers --forwarded-allow-ips=<ip do proxy>`, senão todos parecem um IP só.
- **Reserva:** vence em 45 min (a geração tem 30). Evento do Monitor que o banco recusou fica
  pendente na memória, conta no orçamento e é gravado na próxima chamada.

### Contrato SSE e carga

- **Todo erro é SSE**, inclusive antes do fluxo: corpo inválido (**422**), cabeçalho inválido
  (**422**), corpo acima de 1 MB (**413**), muitas perguntas em curso (**429**, "Já há análises
  sendo geradas…") e banco não configurado (**503**) chegam como um evento
  `{"tipo":"resposta","resposta":{"tipo":"erro","mensagem":"…"}}` em `text/event-stream`. A
  mensagem é fixa e não ecoa o corpo. O frontend deve ler o fluxo mesmo com `!res.ok`.
- `anteriores` aceita qualquer tamanho: ficam as **50 últimas**, cada uma cortada em 2 mil
  caracteres. `foco.rotulo` é cortado em 500. A pergunta continua limitada a 3–500 caracteres.
- Base sem evidência: em vez de "cenários prontos", vem um `erro` com a síntese da análise
  ("A base não tem evidência sobre esta pergunta…").
- A rota é `async`: o trabalho de cada pergunta roda numa thread própria e os eventos chegam por
  uma `asyncio.Queue`; nenhuma pergunta prende uma thread do pool que atende as outras rotas.
  Limites: `CONVERSATION_MAX_STREAMS` (16) no processo e `CONVERSATION_MAX_STREAMS_PER_USER` (2)
  por usuário.

## Login (Fase 6, 07/12/2026)

Contrato em `backend/api/routes_auth.py`; regras em `backend/auth/`.

| Rota | Resposta |
|---|---|
| `POST /auth/criar-conta` `{nome, email, senha}` | 200 `{ok, confirmar_email}`; abre a sessão só se a conta for nova |
| `POST /auth/entrar` `{email, senha}` | 200; **401** `invalid_credentials` ("E-mail ou senha incorretos."); **429** `too_many_attempts` |
| `POST /auth/sair` (com `X-Iris-CSRF`) | 204 |
| `GET /auth/eu` | `{usuario\|null, csrf, login_exigido, google, email_envio}` |
| `GET /auth/google/inicio` | 302 para o Google; 503 `indisponivel` sem configuração |
| `GET /auth/google/retorno?code&state` | 302 para `/app`, ou `/entrar?erro=google` |
| `POST /auth/recuperar-senha`, `/redefinir-senha`, `/confirmar-email` | 503 `indisponivel` (sem envio de e-mail; `IRIS_EMAIL_ENVIO=desligado`) |
| `GET /auth/meus-dados` | 200, JSON para baixar (`Content-Disposition: attachment`, `no-store`) com conta, sessões, análises, documentos, eventos e reservas do Monitor; **401** sem sessão |
| `POST /auth/apagar-conta` `{confirmar: "apagar minha conta", apagar_documentos?}` (com `X-Iris-CSRF`) | 200 `{ok, documentos_apagados, documentos_mantidos}` e fecha a sessão; **422** sem a frase; **401** sem sessão |

- **Senha:** Argon2id (`argon2-cffi`, a única biblioteca nova). E-mail inexistente também paga o
  Argon2, então o tempo de resposta não revela se a conta existe.
- **Sessão:** um token aleatório de 256 bits vai no cookie `__Host-iris_sessao` (httpOnly,
  Secure, SameSite=Lax, Path=/). O banco guarda só o SHA-256 do token (`user_sessions`, migração
  `0010`). A sessão vale `IRIS_SESSAO_DIAS` (padrão 30) e é trocada a cada login.
- **CSRF:** o cookie `__Host-iris_csrf`, legível pelo JS, e o `csrf` de `/auth/eu` são enviados no
  cabeçalho `X-Iris-CSRF`, que é exigido nos pedidos que mudam estado com sessão (**403**
  `csrf_invalido`). Além disso, `ConferenciaDeOrigem` recusa POST, PUT, PATCH e DELETE de outra
  origem, por `Origin` ou `Sec-Fetch-Site` (**403** `cross_origin`).
- **Limite de tentativas** (`auth_attempts`), numa janela de 15 minutos:
  - 20 por IP (`AUTH_TENTATIVAS_POR_IP`);
  - 5 por e-mail vindo do mesmo IP (`AUTH_TENTATIVAS_POR_EMAIL`): quem erra de outro IP não tranca o dono;
  - 50 por e-mail somando todos os IPs (`AUTH_TENTATIVAS_POR_EMAIL_GLOBAL`);
  - atraso crescente a partir da 6ª no total, até `AUTH_ATRASO_MAX_S` (3 s).
  A tentativa é **gravada antes** de conferir a senha, numa transação com travas consultivas do IP
  e do e-mail; por isso chutes em paralelo não furam o limite. Criar conta também conta.
- **Direitos do titular (LGPD, art. 18; na tela, Configurações, "Seus dados"):** `meus-dados` exporta o que o servidor guarda da pessoa
  (sem senha, token ou CSRF; as conversas ficam só no navegador e a exportação diz isso).
  `apagar-conta` apaga a conta, as sessões, as análises e as tentativas de login. Os documentos
  ficam no acervo sem dono, ou saem com `apagar_documentos: true`. Os eventos de custo do Monitor
  ficam, mas com `user_id` `excluido` e sem IP (`backend/titular.py`).
- **Prazo para IPs:** `backend/retencao.py` apaga as tentativas de login mais velhas que
  `IRIS_RETENCAO_IP_DIAS` (90), esvazia o IP de eventos, reservas e sessões mais antigos que isso
  e apaga as sessões vencidas. Roda a cada 24 h no servidor (`IRIS_RETENCAO_AUTOMATICA`) ou à mão
  com `python -m backend.retencao`. O e-mail das tentativas é guardado como HMAC-SHA256 com
  `IRIS_HASH_SECRET` (ou `IRIS_SESSION_SECRET`), não como SHA-256 puro.
- **IP do cliente:** com `IRIS_PROXY_SALTOS=N`, é o N-ésimo item a partir do fim do
  `X-Forwarded-For` (`backend/seguranca.py`). Com 0 (padrão), é o IP da conexão.
- **Cabeçalhos:** HSTS (com `IRIS_COOKIE_SEGURO`), CSP (scripts só da origem, mais o hash do script
  em linha do `index.html`), `frame-ancestors 'none'`, `X-Frame-Options: DENY` e `nosniff`.
  `/docs`, `/redoc` e `/openapi.json` ficam fechados com `IRIS_EXIGIR_LOGIN` ou `APP_ENV=production`,
  e produção exige `IRIS_URL_PUBLICA`.
- **Não revelar contas:** entrar dá a mesma mensagem e o mesmo tempo. Criar conta devolve o mesmo
  corpo exista ou não o e-mail, mas só a conta nova recebe o cookie. Essa diferença só se fecha
  com a confirmação por e-mail.
- **Google:** OpenID Connect com code + PKCE S256, `state` e `nonce` guardados num cookie assinado
  com HMAC (`IRIS_SESSION_SECRET`, 10 min, caminho `/auth/google`). O ID token vem direto do
  endpoint de token por TLS (OIDC Core §3.1.3.7, item 6). O servidor confere `iss`, `aud`, `exp`,
  `nonce` e `email_verified`, por isso a `google-auth` não é necessária.
  - A conta é ligada pelo `sub` ou pelo e-mail.
  - Se o e-mail já tinha conta com senha **não confirmada**, a senha deixa de valer. Isso protege
    contra o pré-sequestro: alguém cadastra o e-mail de outra pessoa antes dela.
  - Ao ligar o Google a uma conta que já existia, **todas as sessões dela caem**: a do atacante do
    pré-sequestro também.
  - Uma conta já ligada a um `sub` recusa outro `sub` com o mesmo e-mail (endereço reciclado).
- **Quem é o usuário** (`backend.auth.identidade`), em análises, conversa, orçamento, Monitor e
  `/news/ask`:
  - com sessão, `u-<id>`;
  - sem sessão e com `IRIS_EXIGIR_LOGIN`, **401**;
  - sem sessão e sem essa variável, `anonimo@<ip>`.
  - Com `IRIS_EXIGIR_LOGIN`, documentos, notícias, busca e grafo também pedem sessão.
- **Variáveis:** `IRIS_EXIGIR_LOGIN`, `IRIS_SESSION_SECRET`, `IRIS_SESSAO_DIAS`,
  `IRIS_COOKIE_SEGURO`, `IRIS_URL_PUBLICA`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `IRIS_EMAIL_ENVIO`, `AUTH_TENTATIVAS_POR_IP`, `AUTH_TENTATIVAS_POR_EMAIL` e
  `IRIS_ACEITAR_CABECALHO_USUARIO` (só para desenvolvimento).
- **Frontend no mesmo domínio:** a API serve `frontend/dist` (`IRIS_FRONTEND_DIST`), com fallback
  de SPA para `index.html`. Os prefixos da API dão 404 em JSON. A publicação está em
  [HOSPEDAGEM.md](HOSPEDAGEM.md).

## Interface web

![Projeto Iris](../frontend/docs/capturas/landing-desktop.png)

O frontend fica em [`frontend/`](../frontend/README.md) e usa React, Vite, TypeScript e Tailwind CSS 4. Ele
conversa com esta API por proxy em desenvolvimento, sem exigir mudanças no backend. Direção de
design, o que é real e o que ainda é estado vazio, e como rodar: veja o
[README do frontend](../frontend/README.md).

```bash
uv run uvicorn backend.main:create_app --factory    # API em :8000
cd frontend && npm install && npm run dev       # interface em :5173 (landing em /, plataforma em /app)
```

## Pré-requisitos

- [uv](https://docs.astral.sh/uv/) (gerencia o Python 3.12 e as dependências travadas em `uv.lock`)
- Docker com Docker Compose (para o PostgreSQL com pgvector)
- Node.js 22+ e npm (só para a interface web)

## Instalação e configuração

```bash
cd projeto-iris
uv sync                      # instala o Python 3.12 e as dependências do uv.lock
cp .env.example .env         # depois edite o .env
```

Variáveis (todas documentadas em `.env.example`):

| Variável | Para quê |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Usadas pelo Docker Compose para criar o banco. **Troque a senha.** |
| `DATABASE_URL` | Usada pela API e pelo Alembic. A senha deve ser a mesma de `POSTGRES_PASSWORD`. |
| `STORAGE_DIR` | Diretório persistente dos PDFs (padrão `data/documents`, relativo à pasta onde a API inicia; `data/` está no `.gitignore`). |
| `MAX_UPLOAD_MB` | Tamanho máximo de cada PDF (padrão 50, de 1 a 1024). |
| `MAX_PDF_PAGES` | Páginas máximas por PDF (padrão 2000). |
| `LLM_PROVIDER`, `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `LLM_MODEL_*`, `LLM_*_TOKENS`, `LLM_TOKEN_BUDGET` | Provedor de LLM (DeepSeek por padrão), modelo por tarefa e limites. |
| `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL`, `OPENAI_TIMEOUT_SECONDS`, `OPENAI_MAX_RETRIES` | Provedor alternativo (`LLM_PROVIDER=openai`). |
| `CATALYSTS_API_KEY`, `CATALYSTS_MODEL`, `CATALYSTS_BASE_URL` | Revenda compatível com a OpenAI (`LLM_PROVIDER=catalysts`). O `usage` vem zerado, então os tokens são estimados localmente; o custo real é o saldo no site da Catalysts. |
| `EMBEDDINGS_BACKEND`, `EMBEDDING_MODEL`, `EMBEDDING_DIM`, `RERANK_BACKEND`, `RERANK_MODEL`, `RAG_K_INICIAL`, `RAG_K_MAXIMO`, `RAG_MAX_POR_FONTE` | Embeddings e rerank locais e recuperação adaptativa. |

Valores inválidos fazem a API (e as migrações) pararem na inicialização com uma mensagem que cita **o nome** da variável e o motivo, nunca o valor.

### Armazenamento

```text
STORAGE_DIR/
├── 3f/3f2a…c9.pdf     → um arquivo por documento, nomeado pelo UUID
├── .tmp/              → uploads em andamento (apagados ao terminar ou ao falhar)
└── .trash/            → arquivos em remoção (apagados logo após o commit)
```

As pastas são criadas com permissão só do dono (`0700`). Faça backup de `STORAGE_DIR` **junto** com o banco: um sem o outro fica inconsistente.

## Banco de dados e migrações

```bash
docker compose up -d --wait       # sobe o PostgreSQL + pgvector
uv run alembic upgrade head       # aplica todas as migrações
uv run alembic current            # deve mostrar: 0011 (head)
```

A `0002` é **incremental**: só cria `documents` e `document_pages` (e seus índices). Não recria o banco, não remove o pgvector e não altera dados existentes. Um banco já na `0001` só ganha as tabelas novas.

> O `downgrade` da `0002` **apaga as duas tabelas e todo o seu conteúdo** (os arquivos em disco ficam). Só rode `uv run alembic downgrade 0001` de propósito.

Tabelas:

- **`documents`**: `id` (UUID), `sha256` (único), `original_filename`, `size_bytes`, `mime_type`, `storage_key` (interno), `status`, metadados (`title`, `authors`, `publication_year`, `journal`, `publisher`, `institution`, `doi`, `source_url`, `language`), `metadata_sources`, `pdf_metadata`, `page_count`, `text_extractable`, `warnings`, `error_code`, `error_message`, `created_at`, `updated_at`, `processed_at`.
- **`document_pages`**: `document_id` (FK com `ON DELETE CASCADE`), `page_number` (único por documento), `text`, `text_raw`, `char_count`, `has_text`, `extraction_status` (`ok`, `empty`, `error`), `extraction_error`, e auditoria: `text_sha256`, `extractor`, `normalization_version`, `extracted_at`.

## Executar a API

```bash
uv run uvicorn backend.main:create_app --factory --reload
```

Documentação interativa em <http://127.0.0.1:8000/docs>.

### Endpoints de documentos

| Método e caminho | Faz | Respostas |
|---|---|---|
| `POST /documents/upload` | Envia um PDF (campo `file`) e metadados opcionais | 201 novo · 200 já existia · 400 · 413 · 415 · 422 · 503 |
| `GET /documents?limit=20&offset=0&status=completed` | Lista (mais recentes primeiro; `limit` 1–100) | 200 · 422 |
| `GET /documents/{id}` | Detalhes e metadados | 200 · 404 |
| `GET /documents/{id}/pages?limit=20&offset=0&include_raw=false` | Texto por página (só quem enviou ou o administrador) | 200 · 403 · 404 |
| `DELETE /documents/{id}` | Remove registro, páginas e arquivo (só quem enviou ou o administrador) | 204 · 403 · 404 · 409 (em processamento há menos de 1 hora) · 503 |

Campos opcionais do upload: `title`, `authors` (separados por `;`), `publication_year`, `journal`, `publisher`, `institution`, `doi`, `source_url` (`http`/`https`), `language` (`pt`, `en`, `es`, `pt-BR`...). O que for informado tem prioridade sobre o que vem do PDF.

**Enviar** (exemplo real, executado nesta fase):

```bash
curl -F "file=@artigo.pdf;type=application/pdf" \
     -F "title=Exemplo de artigo" -F "publication_year=2024" \
     http://127.0.0.1:8000/documents/upload
```

```json
{
  "id": "1295fd37-b0d6-4377-9510-851dc6d697f9",
  "status": "completed",
  "original_filename": "exemplo.pdf",
  "size_bytes": 1318,
  "sha256": "9ad3b8bc7d999e260f8daef016896aabce7c21a84859597208f08c882f494ba1",
  "page_count": 3,
  "text_extractable": true,
  "title": "Exemplo de artigo",
  "authors": ["Silva, Ana", "Pérez, José"],
  "publication_year": 2024,
  "language": null,
  "journal": null, "publisher": null, "institution": null, "doi": null, "source_url": null,
  "metadata_sources": {"title": "user", "authors": "pdf_info", "publication_year": "user"},
  "pdf_metadata": {"/Author": "Silva, Ana; Pérez, José"},
  "warnings": ["pages_without_text: 2"],
  "error": null,
  "duplicate": false,
  "created_at": "2026-10-27T03:20:55.336591Z",
  "updated_at": "2026-10-27T03:20:55.358236Z",
  "processed_at": "2026-10-27T03:20:55.356898Z",
  "mime_type": "application/pdf"
}
```

Enviar o mesmo arquivo de novo devolve **200** com o mesmo `id` e `"duplicate": true` (nada novo é gravado).

**Páginas:**

```bash
curl "http://127.0.0.1:8000/documents/1295fd37-b0d6-4377-9510-851dc6d697f9/pages?limit=2"
```

```json
{
  "items": [
    {"page_number": 1, "text": "Relações Internacionais: introdução", "text_raw": null,
     "char_count": 35, "has_text": true, "extraction_status": "ok", "extraction_error": null,
     "text_sha256": "3e8b08ab…41cc", "extractor": "pypdf 6.21.2",
     "normalization_version": "1", "extracted_at": "2026-10-27T03:20:55.356898Z"},
    {"page_number": 2, "text": "", "text_raw": null, "char_count": 0, "has_text": false,
     "extraction_status": "empty", "extraction_error": null, "text_sha256": null,
     "extractor": "pypdf 6.21.2", "normalization_version": "1",
     "extracted_at": "2026-10-27T03:20:55.356898Z"}
  ],
  "total": 3, "limit": 2, "offset": 0
}
```

**Remover:** `curl -X DELETE http://127.0.0.1:8000/documents/<id>` → `204`.

**Erros** têm sempre o formato `{"detail": "<mensagem>", "code": "<código>"}`, por exemplo:

```json
{"detail": "Só são aceitos arquivos com extensão .pdf.", "code": "unsupported_extension"}
```

| HTTP | `code` |
|---|---|
| 400 | `empty_file` |
| 403 | `forbidden` |
| 404 | `not_found` |
| 409 | `document_processing` |
| 413 | `file_too_large`; nas outras rotas, corpo acima de 1 MB: `request_too_large` |
| 415 | `unsupported_extension`, `unsupported_media_type`, `invalid_signature` |
| 422 | `corrupted_pdf`, `encrypted_pdf`, `too_many_pages`, `invalid_metadata`; caractere ou número que o banco não guarda: `invalid_value` |
| 500 | `internal_error` |
| 503 | `database_not_configured`, `database_unavailable`, `storage_unavailable` |

Campo fora do contrato, em qualquer rota, dá 422 com `detail` em lista (`type`, `loc`, `msg`), sem repetir o valor recebido.

Um documento que falha no processamento é criado com `status: "failed"` e `error.code` entre `file_missing`, `pdf_unreadable`, `extraction_failed` e `processing_error`.

### Normalização do texto (versão "1")

Conservadora: **não resume, não traduz, não corrige e não interpreta**. Faz apenas: quebras de linha unificadas; Unicode NFC (acento combinado vira o caractere acentuado; NFKC não é usado para não alterar `²` ou `½`); ligaduras `ﬁ`/`ﬂ`... viram letras separadas; espaços especiais viram espaço comum; remove controles, hífen suave e caracteres invisíveis; junta espaços repetidos e deixa no máximo uma linha em branco seguida. **Não junta palavras hifenizadas** no fim da linha (o hífen pode ser parte da palavra). O texto bruto fica guardado em `text_raw`.

### Metadados: quando ficam nulos

| Campo | Fontes (em ordem) |
|---|---|
| `title` | usuário → XMP `dc:title` → Info `/Title` (ignora títulos de programa, como "Microsoft Word - x.docx") |
| `authors` | usuário → XMP `dc:creator` → Info `/Author` (separa só por `;`, pois vírgula pode ser "Sobrenome, Nome") |
| `publication_year` | usuário → XMP `prism:publicationDate`/`coverDate`. A data de criação do arquivo **não** é usada. |
| `journal` | usuário → XMP `prism:publicationName` |
| `publisher` | usuário → XMP `dc:publisher` |
| `doi` | usuário → XMP `prism:doi`/`dc:identifier` → Info `/doi` (só com formato `10.xxxx/...`). DOIs achados no corpo do texto **não** são usados: podem ser de artigos citados. |
| `institution`, `source_url` | só usuário |
| `language` | usuário → XMP `dc:language` → catálogo `/Lang` → contagem de palavras funcionais pt/en/es, com mínimo de 40 palavras e vantagem de 3× sobre o segundo idioma; senão `null` |

A tabela acima vale para PDF. Os outros formatos usam o que trazem escrito (`acervo/metadados.py`), sempre depois do que a pessoa informou:

| Formato | De onde saem os dados |
|---|---|
| EPUB | OPF: `dc:title`, `dc:creator`, `dc:language`, `dc:publisher` e DOI em `dc:identifier`. `dc:date` **não** é usada: costuma ser a data do arquivo digital. |
| HTML | `citation_*` → `og:title` / `article:*` → `dc.*` → `<title>` → primeiro `<h1>`; idioma do `<html lang>`. Endereço no lugar do nome do autor é ignorado. |
| MD | cabeçalho `---` (`title`, `author`, `lang`) → `# Título` na primeira linha |
| TXT | cabeçalho do Project Gutenberg (`Title`, `Author`) → primeira linha, só quando tem cara de título (curta, sem ponto no fim, com linha em branco e texto depois); a origem é `heuristic` |
| SRT, VTT | só o que a pessoa informar |

`metadata_sources` registra a fonte de cada campo preenchido (`user`, `xmp`, `pdf_info`, `pdf_catalog`, `epub`, `html`, `md`, `txt`, `heuristic`).

## Testes e qualidade

```bash
uv run pytest                       # sem banco: unitários + recusas da API
uv run ruff check . && uv run ruff format --check .
```

Com o PostgreSQL (use um **banco de teste**: as migrações são aplicadas e desfeitas e as tabelas de documentos são esvaziadas):

```bash
docker compose up -d --wait
docker compose exec db createdb -U iris iris_test
IRIS_TEST_DATABASE_URL="postgresql+psycopg://iris:SUA_SENHA@localhost:5432/iris_test" \
  uv run pytest
```

Os testes geram os próprios PDFs (`tests/pdfs.py`), não baixam nada, não usam chaves e **bloqueiam qualquer conexão fora da máquina**.

| Arquivo | Cobre |
|---|---|
| `test_documents_unit.py` | normalização, acentos, nomes maliciosos, extensão/tipo/assinatura, vazio, corrompido, senha, limite de páginas, extração por página, falha de página, metadados, DOI, idioma, transições de estado, chaves de disco |
| `test_documents_api.py` | recusas pela API sem banco (415/400/413/422), corpo grande cortado pelo middleware, metadados inválidos, banco fora do ar, nenhum vazamento de caminho |
| `test_documents_db.py` | upload válido, texto por página, acentos, PDF sem texto, metadados persistidos e nulos, duplicata (sequencial, corrida simulada e 4 threads simultâneas), listagem e paginação, 404, remoção consistente e com falhas, falhas de processamento, integridade quando o disco ou o commit falham, nomes maliciosos, migração = modelos, pgvector intacto |
| `test_base_db.py` | base única: upload de PDF vira fonte com trechos por página e posição exata, incremental, ids mantidos ao reindexar, cache de vetores entre fontes, gatilho de imutabilidade, restrições, migração 0004 com dados (ida, indexação e volta, grafo intacto) |
| `test_busca_unit.py`, `test_busca_db.py` | filtros validados (erro claro), diversidade, adaptativa (para cedo, expande, nova janela de rerank), pt/en/es, cada filtro no banco, rota `/search`, `/news/search` só com notícias, `python -m rag.indexar` |
| `test_tokenizacao_bm25.py` | lemas do spaCy pt/en/es, stopwords, temas, BM25 conferido contra o `rank-bm25`, base de 1 e 2 trechos |
| `test_vozes.py`, `test_datas.py`, `test_calculo.py`, `test_ritmo.py` | vozes independentes (35 textos em pt, en e es), datas que só vão até onde a fonte vai, papel das forças, tensões, vereditos e a regra das três escalas, relações que aceleraram e alarmes falsos |
| `test_prospectiva_*.py`, `test_complemento.py` | dossiê, conferência das respostas do modelo, montagem, conversão para a interface (o mesmo `motor-v4.json` que a interface testa), rotas e avaliação |
| `test_provedores.py`, `test_optimizer.py`, `test_llm_langchain.py`, `test_modelos_locais.py`, `test_esquemas.py`, `test_geografia.py` | DeepSeek e OpenAI com SDK simulado, erros sem vazar a chave, TokenGuard, cache, Monitor, preços e pico, modelos locais simulados, esquemas sem probabilidade numérica, países ISO |

### Verificações realizadas

- **Segunda análise de verdade, conversa e tempo (31/12/2026):** 1.535 testes passando com PostgreSQL 16 + pgvector e 575 na interface. Uma análise e uma pergunta na conversa, pagas, pela plataforma: três chamadas, US$ 0,0678. A análise ficou pronta em 205 s, sem erro no navegador; 168 s foram da chamada que pensa. A resposta da conversa estava certa e com fonte, mas repetia a análise e destacava o futuro errado: corrigido, e o prompt novo ainda não passou pelo modelo real. Sem gastar: motor enxuto, desligado, ensaiado de ponta a ponta com um modelo simulado no ritmo medido (73 s); notícias e base lidas ao mesmo tempo; pergunta aberta acha o que a base tem (acima, "Perguntas abertas").
- **Uma análise de verdade, do começo ao fim (30/12/2026):** 1.466 testes passando com PostgreSQL 16 + pgvector e 558 na interface. Uma análise paga com a DeepSeek, pela plataforma: duas chamadas, US$ 0,0661. Ela mostrou o que os modelos simulados não mostravam: a conferência jogava as forças fora, a tela desistia antes de a análise longa acabar e o mapa abria no mundo inteiro. As correções foram conferidas no navegador, com as duas respostas gravadas e sem nova chamada paga: 12 telas em 390 e 1440 px, nos temas claro e escuro, mais o mapa e a linha do tempo em outros tamanhos, o policy brief e o PDF. Falta ver com o modelo real o que mudou nos prompts e a conversa sobre a análise.
- **Assunto das notícias, busca e segurança (30/12/2026):** 1.354 testes passando com PostgreSQL 16 + pgvector. Cerca de 45 pedidos hostis à API (caractere nulo, Unicode quebrado, números e datas fora da faixa, corpos de 3 MB, cookies adulterados): 14 davam erro 500, hoje nenhum. `pip-audit`: restam quatro falhas do `orjson`, sem versão corrigida, que chegam pela LangChain num caminho que a Iris não usa. Nenhuma chamada ao modelo real.
- **Motor `prospectiva-4` e servidor (25/12/2026):** 1.091 testes passando com PostgreSQL 16 + pgvector (967 antes). O índice BM25 em vetores deu o mesmo resultado que o anterior em 1.200 casos sorteados. Nenhuma chamada ao modelo real: a qualidade do que ele escreve nos campos novos falta medir com `prospective_engine.avaliar`, que gasta crédito.
- **Inteligência, Fases 1 e 2 (04/12/2026):** 414 testes passando com PostgreSQL 16 + pgvector 0.6 (321 sem banco, 93 ignorados). Ruff sem apontamentos nos módulos do backend. Migração 0004 conferida contra os modelos (autogenerate sem diferenças) e com ida e volta numa cópia dos dados reais. Testes de mutação manuais nas partes críticas (ids mantidos ao reindexar, filtros, diversidade): todos detectados. Uma única chamada real à DeepSeek (teste de fumaça; ver o fim deste documento).
- **Fase 2:** 189 testes passando com PostgreSQL 16 + pgvector real; 145 passando e 44 ignorados (integração) sem banco. Ruff sem apontamentos. A API foi iniciada com `uvicorn` e os cinco endpoints exercitados com `curl` (exemplos acima). Teste de mutação manual: 13 defeitos introduzidos de propósito; 11 detectados de imediato, 1 lacuna corrigida com um teste novo e 1 equivalente (não muda o comportamento).
- **Fase 1:** endpoints de saúde, migração `0001` (upgrade, repetição, downgrade) e SQL offline.
- **Limitações do ambiente:** não havia servidor Docker, então os containers do `docker-compose.yml` não foram iniciados; o PostgreSQL de teste foi o do sistema (pgvector 0.6.0; a imagem do Compose traz 0.8.7). Os testes usaram PDFs sintéticos pequenos; **não houve teste com um corpus de artigos reais**.

## Limitações conhecidas

- **PDFs escaneados não têm texto:** sem OCR nesta fase. Páginas só com imagem ficam `empty` e o documento fica com `text_extractable=false`. OCR (por exemplo, Tesseract) é trabalho futuro.
- **Qualidade da extração:** colunas, tabelas, notas de rodapé, fórmulas e cabeçalhos repetidos saem como o pypdf os lê, sem reconstrução de layout. Ordem de leitura em duas colunas pode se misturar.
- **Hifenização** no fim da linha é preservada (por decisão).
- **Metadados embutidos** costumam faltar ou estar errados em PDFs reais; o sistema prefere `null` a adivinhar. Não há consulta a Crossref/OpenAlex (seria online).
- **Idioma** só é detectado para pt, en e es.
- **Sem limite de tempo por PDF:** um PDF malicioso pode deixar a extração lenta (o pypdf limita descompressão, e `MAX_PDF_PAGES` limita o tamanho, mas não há timeout).
- **Sem reprocessamento** pela API. Um documento que ficou em `processing` porque o processo morreu não é recuperado automaticamente: depois de 1 hora ele pode ser apagado e enviado de novo.
- Se o processo morrer entre gravar o arquivo e confirmar o registro, pode sobrar um arquivo órfão em `STORAGE_DIR` (nunca um registro sem arquivo).
- PDFs protegidos por senha são recusados (só os sem senha de abertura são lidos).

## Limites de segurança antes de qualquer exposição pública

Já existe: login, com sessão e proteção contra pedido forjado (ligue `IRIS_EXIGIR_LOGIN`); limite de tentativas de entrar; orçamento diário de IA por pessoa, por IP e global; teto de tamanho em toda rota; endereço da rede interna recusado quando o servidor busca feeds, fontes e páginas. Ler o texto inteiro e apagar um documento cabem só a quem enviou ou ao administrador; aprovar documento em revisão e disparar a coleta, só ao administrador (`X-Iris-Admin` igual a `OPTIMIZER_ADMIN_TOKEN`).

Falta, antes de abrir a API ao público:

1. **Decidir quem alimenta a base comum**: qualquer conta envia documento, e o que ela declara como de domínio público, oficial ou com licença aberta entra direto na busca de todos. Só "não sei" espera um administrador.
2. **Limite de requisições** por pessoa nas rotas sem custo de IA (`/search`, `/fontes`, `/news/context`), de uploads e de espaço em disco.
3. **Varredura de malware** dos arquivos recebidos (ex.: ClamAV) e isolamento do processo de extração (container sem rede, limites de CPU, memória e tempo).
4. **Timeout** por documento e processamento fora da requisição (fila/worker).
5. **TLS** e proxy reverso com limite de corpo também na borda.
6. Revisar o que `pdf_metadata` e `original_filename` exibem (vêm do arquivo enviado).
7. Política de retenção e remoção de dados, e backup coerente de banco + `STORAGE_DIR`.

## Próximos passos

Feito: segmentação com posição exata, embeddings locais com modelo e dimensão por vetor, busca híbrida com rerank e base única de PDFs e notícias (ver [Inteligência](#inteligência-base-única-provedores-e-rag-híbrido-04122026)).

1. ~~Fase 3: grafo temporal~~ (feito); ~~Fase 4: motor de cenários~~ (feito); ~~Fase 5: conversa e Optimizer completo~~ (feito, 06/12/2026).
2. ~~Frontend: ligar `perguntar` ao `POST /conversation/ask`~~ (feito).
3. ~~Autenticação de verdade no lugar do cabeçalho `X-Iris-Usuario`~~ (feito: login da Fase 6). Falta envio de e-mail (recuperar a senha, confirmar o e-mail). O administrador hoje é um token no servidor, não um papel da conta.
4. OCR para PDFs escaneados e extrator com reconstrução de layout para artigos em duas colunas.
5. Fila/worker para o processamento, com reprocessamento de documentos presos em `processing`.

## Decisões para as próximas fases

1. **Rastreabilidade**: toda afirmação servida ao usuário precisa chegar ao trecho exato de uma fonte (documento → página → trecho), com procedência (origem, data de ingestão, extrator e versões).
2. **Embeddings**: trocar de modelo exige reindexar; por isso modelo e dimensão ficam junto de cada vetor.
3. **Grafo de conhecimento**: entidades e **relações com evidências**; cada aresta aponta para os trechos que a sustentam, com confiança e método de extração. **Nunca tratar uma relação extraída como causalidade comprovada.**
4. **Prospectiva**: variáveis, hipóteses e cenários devem referenciar as evidências usadas e separar fato, inferência e suposição.
5. **Execução**: o cliente de LLM é síncrono; endpoints que o chamem devem rodar em segundo plano.

## Testar o provedor de LLM (manual)

Os testes automáticos nunca chamam a API. Para verificar a integração de verdade, com UMA chamada curta que você mesmo dispara (imprime a resposta e o registro do Monitor: tokens, cache e custo estimado):

```bash
uv run python -m shared.llm.client "Responda apenas: ok"
```

Verificado em 04/12/2026, 21:14 UTC (fora do pico): `deepseek-flash` respondeu "ok" com 9 tokens de entrada e 1 de saída, US$ 0,00000195 estimados e 834 ms.
