# `graphrag/` · Grafo de entidades e relações com evidência

Implementado (Fase 3 das notícias, ver `docs/NOTICIAS.md`): entidades e relações extraídas por LLM, cada relação com uma citação literal do trecho que a sustenta; resolução conservadora de nomes; comunidades (Louvain) com resumos para a busca global; vizinhança das entidades para a busca local.

| Arquivo | O que faz |
|---|---|
| `esquema.py` | Tipos de entidade e de relação (Pydantic). |
| `extracao.py` | Extração estruturada com validação (entidade existe, evidência literal, sem laço). |
| `normalizacao.py` | Resolução de nomes (acentos, caixa, apelidos como EUA/USA). |
| `armazenamento.py` | Grava menções e relações apontando para os trechos de `source_chunks`. |
| `comunidades.py` | Louvain e resumo por comunidade. |
| `consulta.py` | Busca local e global no grafo. |

Hoje o grafo cobre só as notícias. Nas próximas fases: PDFs da base única no grafo e relações temporais (`shared/esquemas.RelacaoTemporal`: tipo de asserção, vigência, confiança, documento e data de origem).
