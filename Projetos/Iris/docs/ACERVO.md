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

`--so-com-atores` só manda ao LLM os trechos que citam dois atores ou mais e não são lista de
referências. Na amostra acima:

| | Trechos enviados | Estimativa (pico, sem cache) |
|---|---|---|
| Todos | 658 | US$ 0,646 |
| `--so-com-atores` | 72 (11%) | US$ 0,072 |

Nos 14 documentos da avaliação da busca, tirar as listas de referências baixou de 615 para 398
trechos (de US$ 0,62 para US$ 0,40).

Amostra real com o filtro: 20 trechos, US$ 0,0035, 33 s (22 mil dos 26 mil tokens de entrada vieram
do cache). Isso dá cerca de US$ 0,17 por 1.000 trechos extraídos, ou cerca de US$ 0,02 por 1.000
trechos do acervo, já com o filtro. Das 12 relações extraídas, 10 estavam corretas, 1 parcial e 1
duvidosa, na revisão manual da Karol. Entre 20 trechos pulados pelo filtro, 1 tinha uma relação (que
já aparecia em outro trecho).

Limitação conhecida: a `event_date` do documento ainda não vira a data das relações; o grafo descarta
as que não têm data no próprio texto.

## Avaliação da busca

Três conjuntos de perguntas. Nos dois primeiros, o trecho certo está marcado à mão:

- `tests/fixtures/avaliacao_acervo.json`: 30 perguntas (26 em português) sobre a amostra acima. Foi o
  conjunto usado para escolher as mudanças.
- `tests/fixtures/avaliacao_atual.json`: 34 perguntas sobre temas de hoje, em 7 páginas da Wikipédia
  (2 em português, 3 em inglês, 2 em espanhol), e 8 perguntas sem resposta na base. 25 das 34 cruzam
  idiomas. Serve só para conferir: não calibre por ele. O arquivo traz o endereço e a versão de cada
  página, sem o texto.
- `tests/fixtures/avaliacao_aberta.json`: 30 perguntas abertas sobre o futuro, com o documento certo, e
  16 sem resposta na base. Um grupo ajustou a busca; o outro só confere. O resultado está em
  `docs/BACKEND.md`, "Perguntas abertas".

Importe os 14 documentos na mesma base e rode (só lê o banco, US$ 0):

```bash
IRIS_AVAL_URL=postgresql+psycopg://... uv run python scripts/avaliar_acervo.py
```

Resultado (30/12/2026, 1.470 trechos, e5-base e rerank mmarco, sem LLM):

| Busca com rerank | Certo em 1º | Certo entre os 4 primeiros | MRR | Certo na análise |
|---|---|---|---|---|
| Históricas, antes | 0,33 | 0,33 | 0,33 | 10 de 30 |
| **Históricas, agora** | **0,93** | **0,93** | **0,93** | **28 de 30** |
| Atuais, antes | 0,59 | 0,68 | 0,63 | não medido |
| **Atuais, agora** | **0,82** | **0,85** | **0,84** | **30 de 34** |

Nas 8 perguntas sem resposta, nenhum trecho virou evidência. O tempo com rerank foi de cerca de 1,2
para 1,4 s por pergunta, porque são lidos 24 candidatos em vez de 16.

Em 31/12/2026 a busca passou a ler mais uma leva de candidatos quando a primeira não traz 2 trechos
relevantes. Os números acima ficaram iguais, e nas atuais o certo na análise foi de 30 para 31.

**O que estava errado.** Só com os 7 textos em inglês na base, a busca parecia boa (24 de 30). Com
textos em português junto, o trecho certo sumia, e a nota dele no rerank era alta: ele nem chegava
lá. Três causas:

1. O trecho não diz de que documento é ("VII. Belgium must be evacuated…"). Agora a busca lê o título
   na frente do trecho, nas palavras, no vetor e no rerank. O texto guardado continua literal.
2. O vetor prefere textos no idioma da pergunta. Agora há uma lista geral e uma por idioma, e os 3
   primeiros de cada idioma sempre chegam ao rerank.
3. Listas de referências, enfeites e títulos soltos tomavam vagas. Agora ficam guardados, fora da
   busca (287 dos 1.470 trechos). Uma página com texto e notas no pé continua: só sai o trecho em que
   a bibliografia ocupa dois terços ou mais.

**Quantos trechos chegam à análise.** Um documento só podia dar 2 trechos. Quando só ele falava do
assunto, a análise parava em 2, mesmo com 5 a 16 trechos bons na base. Agora cada fonte fala
primeiro, com até 2, e os outros trechos bons das mesmas fontes completam até 16. Em cinco perguntas
sobre o futuro, de 2 trechos cada, a análise passou a receber 12, 9, 4, 14 e 2. Uma fonte só continua
sendo evidência fina, e a análise avisa.

**O que ainda falha.** As 7 perguntas que não acham o trecho entre os 4 primeiros (q26, q28, s1, g1,
g4, c1, c2) são em português sobre um texto em inglês. A pergunta traduzida é o próximo passo a
testar.

**Base criada antes desta versão:** rode `uv run python -m rag.indexar` uma vez. Ele refaz os vetores
(US$ 0; 2 min 15 s para 1.470 trechos) e mantém os trechos e o grafo.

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
