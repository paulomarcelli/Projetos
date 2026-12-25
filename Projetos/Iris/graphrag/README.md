# `graphrag/` · Grafo de entidades e relações com evidência e tempo

Um grafo só, sobre a base documental única (PDFs e notícias). Cada relação cita literalmente o
trecho que a sustenta e diz **o que a fonte afirma** (fato, anúncio, intenção, especulação),
**quando vale** (em vigor, encerrada, prevista, indeterminada, com início e fim quando o texto diz),
com que intensidade e confiança, de qual documento e de que data. Uma fonte mais nova que
contradiz uma antiga vira **mudança registrada**, nunca sobrescrita. Detalhes e decisões:
`docs/BACKEND.md` (seção "Grafo temporal") e o plano
`docs/superpowers/plans/2026-12-05-inteligencia-fase-3-graphrag-temporal.md`.

| Arquivo | O que faz |
|---|---|
| `predicados.py` | Os 17 predicados fechados (re-exporta `shared/esquemas/predicados.py`): tipo do mapa, simetria e polaridade vêm da tabela, não do modelo. |
| `extracao_temporal.py` | Prompt JSON delimitado (texto de fonte é dado), validação depois do modelo (entidade, predicado, evidência literal, datas, ISO3), `ExtratorTemporal` pelo `ClienteLLM`. |
| `temporal_bd.py` | Gravação com o retrato da fonte, extração incremental (`graph_extractions`), estimativa de custo, teto em US$. |
| `mudancas.py` | Mudanças no tempo por par (inversão, novo tipo, encerramento, retomada, concretização, intensificação, atenuação), na ordem da data do documento. |
| `temporal.py` | Consultas: vizinhança num período, evolução de um par, sinais fracos, pares que aceleraram, evidências para a busca, relações entre países para o mapa. |
| `ritmo.py` | A conta dos pares que aceleraram: dias com notícia, ritmo da base inteira e correção para o acaso. |
| `extrair.py` | `python -m graphrag.extrair` (`--estimar`, `--amostra N`, `--limite N`, `--teto-usd`, `--eventos`). |
| `normalizacao.py` | Resolução de nomes (acentos, caixa, apelidos como EUA/USA). |
| `armazenamento.py` | Retrato da fonte; gravação do extrator antigo (Fase 2 das notícias). |
| `comunidades.py` | Louvain e resumo por comunidade (busca global). |
| `consulta.py` | Contexto do grafo para o `/news/ask` (só relações de notícias, pelo retrato). |
| `esquema.py`, `extracao.py` | Extrator antigo pela LangChain, sem tempo. Fora do caminho de produção desde a Fase 3; ficou pelos testes e por compatibilidade. |

Rodar a extração (gasta crédito; estima antes):

```bash
uv run python -m graphrag.extrair --estimar
uv run python -m graphrag.extrair --amostra 5
uv run python -m graphrag.extrair --teto-usd 2
```
