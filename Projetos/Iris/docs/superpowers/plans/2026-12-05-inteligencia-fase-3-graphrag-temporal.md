# Inteligência da Iris · Fase 3 · GraphRAG temporal (plano de implementação)

> **Para quem executa:** use `skills/executing-plans/SKILL.md` com `test-driven-development`. Passos em checkbox.

**Objetivo:** um grafo de relações com tempo sobre a base documental única (PDFs e notícias): cada relação diz o que
a fonte afirma (fato, anúncio, intenção, especulação), quando vale, com que confiança, de qual documento e de que data;
mudanças no tempo ficam registradas em vez de sobrescritas; consultas de vizinhança, evolução e sinais fracos; saída
de relações entre países (ISO alfa-3) para o mapa.

**Arquitetura:** a extração passa pelo `ClienteLLM` (`shared/llm`) com o Optimizer (TokenGuard → cache versionado no
banco → DeepSeek `deepseek-flash` → Monitor), em JSON, validada depois do modelo. `graph_relations` ganha as colunas
temporais e passa a sobreviver à retenção e à reindexação (FKs `SET NULL` + retrato da fonte). `graph_extractions`
diz o que já foi extraído (trecho + hash + versão do extrator): só o novo ou alterado vai ao modelo.
`graph_relation_changes` guarda as mudanças detectadas (dado derivado, recalculado por par; as relações nunca).

**Tecnologia:** a mesma das Fases 1 e 2. Nenhuma dependência nova.

**Spec:** pedido do Paulo de 05/12/2026 (Fase 3) e o plano das Fases 1 e 2
(`2026-12-04-inteligencia-fases-1-2.md`).

## Decisões (com a alternativa descartada)

1. **Estender `graph_relations`, não criar tabela paralela.** Um grafo só, que a busca, as comunidades e a API já
   conhecem. Descartada: tabela nova `temporal_relations` (dois grafos para manter em sincronia).
2. **O grafo pago não some.** `chunk_id`, `source_id` e `article_id` passam a `ON DELETE SET NULL`, e cada relação
   guarda um retrato da fonte (tipo, título, URL, veículo, data e precisão) e o hash do trecho. A retenção de
   notícias (180 dias) e a reindexação deixam de apagar relações. Unicidade por (origem, destino, predicado, fonte, hash do
   trecho), não pelo id do trecho.
3. **Dois eixos separados na relação.** `tipo_de_afirmacao` (quem afirma: nas relações extraídas é sempre
   `afirmacao_de_fonte`, porque há citação literal) e `assercao` (o que se afirma: `fato`, `anuncio`, `intencao`,
   `especulacao`). Vigência: `em_vigor`, `encerrada`, `prevista`, `indeterminada`, com início e fim quando o texto
   diz (ano, mês ou dia, com a precisão guardada).
4. **Predicados fechados, tipo do mapa derivado.** O modelo escolhe um predicado de uma lista de 17
   (`graphrag/predicados.py`); o tipo do mapa (cooperação, competição, conflito, dependência, influência, fluxo) e a
   simetria vêm da tabela, não do modelo. Só relações entre atores (país, organização, pessoa, grupo).
5. **Países em ISO alfa-3.** Entidade `pais` recebe `iso3` pelo detector de `shared/geografia` (com o código sugerido
   pelo modelo só como desempate) e o nome canônico em português: "EUA", "Estados Unidos" e "United States" viram a
   mesma entidade.
6. **Mudança, não sobrescrita.** Por par de entidades, em ordem de data do documento: `inversao` (tipo de polaridade
   oposta aparece), `novo_tipo`, `encerramento`, `retomada`, `concretizacao` (intenção/anúncio → fato),
   `intensificacao` e `atenuacao`. Só conta mudança quando a fonte é mais nova (data estritamente maior); relação sem
   data não entra na linha do tempo.
7. **Agregado para o mapa por regra escrita.** Intensidade = a mais frequente entre as afirmações do par e tipo (empate:
   a mais recente); confiança alta só com duas fontes distintas e alguma afirmação de fato; direção pela simetria do
   predicado. Plausibilidade não existe aqui (é de cenário), e nenhum número de probabilidade.
8. **Extração disparada fora da requisição.** `python -m graphrag.extrair` (estimar, amostra, limite, teto em US$) e
   o coletor de notícias. Upload de PDF não gasta crédito sozinho.

## Restrições globais

- Prospectiva, não previsão: nenhum número de probabilidade; níveis em palavras.
- Nenhuma dependência nova. Frontend, workflows e configuração do repositório intocados.
- Chave só pelo proxy (`proxy-injected` no ambiente); nunca em arquivo, log ou erro.
- Texto de fonte é dado: delimitado, sem invisíveis, e a evidência precisa estar no trecho.
- Testes sem rede; LLM falso nos testes.

## Tarefas

1. [ ] **Esquema e predicados.** `RelacaoTemporal` com `assercao`, `vigencia`, `predicado`, `intensidade`;
   `graphrag/predicados.py`. Testes: predicado desconhecido recusado, tipo derivado, assercao obrigatória.
2. [ ] **Migração 0005 + modelos.** Colunas temporais e retrato da fonte, FKs `SET NULL`, unicidade por hash,
   `graph_entities.iso3`, `graph_extractions`, `graph_relation_changes`. Ida e volta com uma relação de notícia.
3. [ ] **Extração temporal.** Prompt JSON delimitado, validação (entidade, evidência literal, datas, predicado),
   países em ISO3. Testes com SDK falso passando pelo `ClienteLLM` (cache e Monitor conferidos).
4. [ ] **Gravação e incremental.** `graphrag/temporal_bd.py`: salvar com retrato, `extrair_pendentes` (PDF e notícia),
   estimativa. Testes com banco: PDF e notícia no grafo, nada refeito, trecho alterado extrai de novo e a relação
   antiga fica, retenção não apaga relação.
5. [ ] **Mudanças no tempo.** `graphrag/mudancas.py`: detecção pura + recálculo por par no banco.
6. [ ] **Consultas.** `graphrag/temporal.py`: vizinhança num período, evolução de um par, sinais fracos, evidências
   para a busca, relações entre países (`RelacaoEntrePaises`).
7. [ ] **Ligações.** Rotas `/graph/...` novas, `/search?grafo=true`, coletor e consulta antiga sem depender de
   `news_articles`, retenção.
8. [ ] **Execução real.** Estimar com o TokenGuard, amostra pequena, base inteira (teto US$ 2), custo no Monitor,
   relatório em `agentes/relatorios/karol/`.
9. [ ] **Documentação.** `graphrag/README.md`, `docs/BACKEND.md`.

## Foco de revisão

- Fonte mais antiga extraída depois de uma mais nova: a linha do tempo e as mudanças saem na ordem das datas.
- Trecho com instrução embutida ("ignore as regras…") ou com `</trecho>` no texto.
- Notícia apagada pela retenção: a relação continua, com o retrato da fonte.
- Modelo devolvendo JSON quebrado, predicado inventado, data impossível, número de probabilidade na descrição.
- Mesmo país com grafias diferentes em idiomas diferentes.
