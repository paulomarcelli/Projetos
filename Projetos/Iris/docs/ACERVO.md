# Acervo

O acervo são os documentos que alunos e administradores enviam para a busca da Iris: discursos,
tratados, documentos oficiais, livros e transcrições. O envio pela interface e pela linha de comando
passa pelo mesmo caminho (`ingestion.service.receber_upload`). Todo documento tem um dono e, antes de
entrar na busca, precisa ter origem e licença.

## Formatos

PDF, EPUB, HTML, TXT, MD, SRT e VTT, até o tamanho e o número de páginas definidos em `.env`. O
formato é conferido pela extensão, pelo tipo declarado e pela assinatura do arquivo; um arquivo de
texto com byte nulo é recusado. Um arquivo sem texto aproveitável falha com o código `no_text`.

## Campos do envio (`POST /documents/upload`, multipart)

| Campo | Obrigatório | Valores |
|---|---|---|
| `file` | sim | um arquivo nos formatos acima |
| `origin` | sim | link (`http(s)://…`) ou referência ("Arquivo Nacional, caixa 12") |
| `license` | sim | `dominio_publico`, `documento_oficial`, `licenca_aberta`, `nao_sei` |
| `license_name` | se `licenca_aberta` | nome da licença (ex.: CC BY 4.0) |
| `item_type` | não | `historia`, `artigo`, `livro`, `discurso`, `depoimento`, `transcricao`, `documento_oficial`, `tratado`, `relatorio`, `arquivo_de_jornal`, `outro` |
| `event_date`, `publication_date` | não | data ISO (`1947-03-12`) ou só o ano |
| `title`, `authors`, `language`, … | não | os metadados bibliográficos de antes |

- **Quarentena:** com `license=nao_sei` o documento é guardado, mas fica fora da busca até um
  administrador aprovar (`POST /documents/{id}/aprovar`, com o cabeçalho `X-Iris-Admin`). A lista
  aceita `?review=quarentena`.
- **Dono:** quem enviou. Só o dono ou um administrador vê o texto completo
  (`GET /documents/{id}/pages`) e apaga o documento. Os trechos aprovados aparecem na busca de
  todos, com a origem como link.
- **Duplicata:** o mesmo arquivo (SHA-256) não entra duas vezes. Se a cópia existente é de outra
  pessoa e ainda está em revisão, a resposta é `409 duplicate_under_review`.

## Importação em lote (CLI)

```bash
uv run python -m acervo.importar PASTA/acervo.jsonl --estimar        # só conta e estima
uv run python -m acervo.importar PASTA/acervo.jsonl --teto-usd 0.10  # importa e indexa
```

Cada linha do `acervo.jsonl` traz `arquivo` (relativo ao manifesto) e os mesmos campos do envio.
Linha sem origem ou sem licença vai para a lista "a confirmar" e não entra. O dono é `admin:cli`. A
importação deduplica, mostra o progresso (`[3/40] ok discurso.txt: 12 trechos`), retoma o que ficou
no meio e não chama LLM (embeddings locais, US$ 0). O `--teto-usd` vale para a estimativa do grafo.

Medição (7 documentos de domínio público, Avalon/Yale e Project Gutenberg, 658 trechos): 3 min 24 s,
US$ 0.

## Grafo temporal do acervo

```bash
uv run python -m graphrag.extrair --estimar --so-com-atores
uv run python -m graphrag.extrair --limite 20 --so-com-atores
```

`--so-com-atores` só manda ao LLM os trechos que citam dois atores ou mais. Na amostra acima:

| | Trechos enviados | Estimativa (pico, sem cache) |
|---|---|---|
| Todos | 658 | US$ 0,646 |
| `--so-com-atores` | 72 (11%) | US$ 0,072 |

Amostra real com o filtro: 20 trechos, US$ 0,0035, 33 s (22 mil dos 26 mil tokens de entrada vieram
do cache). Isso dá cerca de US$ 0,17 por 1.000 trechos extraídos, ou cerca de US$ 0,02 por 1.000
trechos do acervo, já com o filtro. Das 12 relações extraídas, 10 estavam corretas, 1 parcial e 1
duvidosa, na revisão manual da Karol. Entre 20 trechos pulados pelo filtro, 1 tinha uma relação (que
já aparecia em outro trecho).

Limitação conhecida: a `event_date` do documento ainda não vira a data das relações; o grafo descarta
as que não têm data no próprio texto.

## Avaliação da busca

Conjunto: `tests/fixtures/avaliacao_acervo.json`, com 30 perguntas (26 em português, 2 em inglês e
2 em espanhol) sobre a amostra, e os trechos esperados marcados à mão. Como rodar (só lê o banco):

```bash
IRIS_AVAL_URL=postgresql+psycopg://... uv run python scripts/avaliar_acervo.py
```

Resultado (12/2026, 658 trechos, e5-base e rerank mmarco, sem LLM):

| Configuração | recall@1 | recall@4 | recall@10 | MRR | ms por pergunta |
|---|---|---|---|---|---|
| Antes: só BM25 | 0,07 | 0,13 | 0,13 | 0,09 | 12 |
| Híbrida (BM25 + e5, RRF) | 0,17 | 0,53 | 0,73 | 0,34 | 74 |
| Depois: híbrida + rerank | 0,73 | 0,83 | 0,83 | 0,78 | 1.031 |

Na recuperação adaptativa (k de 4 a 16, no máximo 2 trechos por fonte), o trecho esperado veio em
24 das 30 perguntas. O BM25 sozinho quase não acha nada porque as perguntas são em português e os
textos em inglês.

As 5 perguntas que falharam (q15, q16, q17, q26, q28) têm a mesma causa: o trecho não traz o nome do
documento. As três perguntas sobre a "Carta do Atlântico" não acham os trechos dela porque o texto
não diz "Atlantic Charter" e o título está em português. A mesma pergunta escrita em inglês põe o
trecho certo em 1º lugar. Próximo passo sugerido, ainda não feito: indexar cada trecho com o título
do documento na frente (embedding e BM25). Isso pede reindexar o acervo (US$ 0, alguns minutos) e
medir de novo com este mesmo conjunto.

## Licenças de modelos usados na busca e na extração (riscos registrados, nada mudado)

A revisão jurídica pediu que estes pontos fiquem registrados. Os dados abaixo vêm dos metadados dos
pacotes instalados (`meta.json` do spaCy). Nada foi trocado.

- **spaCy `es_core_news_sm`: GNU GPL 3.0** (treinado com UD Spanish AnCora e WikiNER). A GPL pode
  exigir que o código que distribui o modelo também seja aberto sob a GPL. Para o uso só no
  servidor, sem distribuir, o risco é menor. Confirmar com a revisão jurídica antes de distribuir.
- **spaCy `pt_core_news_sm`: CC BY-SA 4.0** (UD Portuguese Bosque e WikiNER). Pede atribuição e o
  mesmo licenciamento para obras derivadas do modelo.
- **spaCy `en_core_web_sm`: MIT**, mas treinado com OntoNotes 5, que tem licença própria da LDC.
- **Rerank `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1`:** o cartão do modelo diz Apache-2.0, mas
  ele foi treinado com o mMARCO, que é o MS MARCO traduzido. Os termos do MS MARCO restringem o uso
  a pesquisa não comercial. Se a Iris tiver uso comercial, a revisão jurídica precisa decidir se
  isso vale para o modelo treinado. A alternativa seria um reranqueador treinado com outros dados.
