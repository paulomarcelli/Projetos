# Iris, Fase 4: motor de cenários (e as fontes no mapa)

Data: 06/12/2026. Branch `iris/inteligencia`. Sem push nem merge. Partes da `superpowers` usadas:
- writing-plans;
- test-driven-development;
- systematic-debugging (o corte do JSON e o dossiê de Taiwan);
- verification-before-completion.

## O que entrou

- **Motor em duas etapas** (`prospective_engine/`):
  - estrutura (`deepseek-flash`): conjuntura, atores, forças, incertezas;
  - cenários A/B/C (`deepseek-v4-pro`, com raciocínio).
  - Toda afirmação diz o tipo e cita trecho literal, conferido no código. Nenhuma probabilidade em número (validador + recusa).
- **Dossiê filtrado por ator.** Trechos, relações e sinais só entram se nomeiam um dos atores (nome, apelido ou país detectado).
  - Ator sem nada na base vira limitação ("A base não menciona: X") e o prompt proíbe afirmar sobre ele.
  - "Evidência suficiente" pede busca suficiente, 2 fontes ou mais e nenhum ator sem evidência.
- **API:**
  - `POST /prospective/analyses` (202, gera em segundo plano);
  - `GET /prospective/analyses/{id}?formato=prospectiva|frontend`;
  - `GET /prospective/analyses`.
  - Tabela `prospective_analyses` (migração 0007, só cria).
  - Erros com código fixo; "gerando" há mais de 30 min é lido como `tempo_esgotado`.
- **`formato=frontend`:** devolve o `ResultadoDeInvestigacao` que a interface da Sofia já lê. Os tipos foram conferidos com `tsc --strict` numa cópia, e uma mutação foi pega.
- **CLI:**
  - `python -m prospective_engine.gerar` (com `--estimar` e teto);
  - `python -m prospective_engine.avaliar` (8 casos fixos).
- **Pedido extra: `fontes` em `GET /graph/countries`.** Cada relação ganhou `fontes`: lista de `{citacao, veiculo, data, titulo?, url?}`, montada só das evidências que já existem.
  - Até 10 por relação, sem repetir (mesma fonte e mesmo trecho), data em ano ou data ISO.
  - Sem fonte, a lista vem vazia: nada é inventado e não há `null` dentro.
  - Testes em `test_temporal_mapa.py` e `test_grafo_api_db.py`.
  - Na base de avaliação: 13 relações, todas com fonte, 25 fontes no total.

## Dois defeitos achados na avaliação real (e corrigidos)

1. **JSON dos cenários cortado.**
   - Na 1ª rodada, 3 de 7 casos falharam com exatamente 16.000 tokens de saída: o raciocínio do `v4-pro` conta no `max_tokens` e comia o espaço do JSON.
   - Só pedir um texto mais curto não bastou (a 2ª rodada cortou de novo).
   - Correção: teto de saída por tarefa no TokenGuard (`raciocinio` = 32.000, `LLM_MAX_OUTPUT_TOKENS_RACIOCINIO`) e limites de tamanho no prompt.
   - Na 3ª rodada, nenhum caso foi cortado (saída entre 14.400 e 16.300 tokens).
2. **Tentativa recusada contada pelo custo máximo.** Passou a contar pelos tokens reais da resposta recusada, e o motivo fica guardado para depuração.

E um defeito de qualidade: o dossiê de **Taiwan** saía "suficiente" porque a busca lexical casava palavras genéricas. Agora sai "fina", porque o filtro por ator descobre que a base quase não fala de Taiwan.

## Avaliação final (3ª rodada, 8 casos, base `iris_karol_f3b`)

| Caso | Espera | Estado | Fato / inf. / hip. | Citações | Contra em todos | Confiança | Custo | Tempo |
|---|---|---|---|---|---|---|---|---|
| Ucrânia–Alemanha | suficiente | pronta ✓ | 26/14/7 | 48 | sim | moderada | US$ 0,032 | 113 s |
| Mercosul–UE | suficiente | pronta ✓ | 35/8/10 | 54 | sim | moderada | US$ 0,030 | 99 s |
| Sudão | suficiente | pronta ✓ | 29/5/10 | 50 | sim | moderada | US$ 0,058 | 190 s |
| Coreia–China | fina | pronta, **suficiente** ✗ | 32/6/9 | 46 | sim | moderada | US$ 0,034 | 110 s |
| Ártico–EUA | fina | pronta ✓ | 33/10/7 | 47 | sim | baixa | US$ 0,033 | 99 s |
| Taiwan | fina | pronta ✓ | 21/7/11 | 29 | sim | baixa | US$ 0,031 | 107 s |
| Índia–Paquistão | fina | pronta ✓ | 5/20/14 | 24 | sim | baixa | US$ 0,030 | 98 s |
| Austrália–NZ | vazia | evidencia_insuficiente ✓ | — | — | — | — | US$ 0 | 0 s |

Nos 7 casos com análise:
- 0 fatos sem citação;
- 0 textos com probabilidade em número;
- semelhança máxima entre narrativas de 0,11 a 0,16 (os três cenários são diferentes de fato).

Descartes do validador: de 0 a 3 citações inválidas e até 2 fatos sem citação por caso. Eles foram descartados e não entraram na análise.

Acerto da espera: 7 de 8.
- Coreia–China tem 5 trechos de 3 fontes, então a regra (2 fontes ou mais) a marca como suficiente. A espera "fina" foi um palpite meu ao montar o caso, e a regra se comportou como está escrita.
- Fica para calibrar com a Sabrina se 3 fontes curtas devem bastar.

No Sudão, a 1ª tentativa dos cenários foi recusada pela validação (não por corte) e a 2ª passou. As duas foram contadas.

Modelos: `deepseek-flash` (estrutura) e `deepseek-v4-pro` com raciocínio (cenários). Domingo é fora do pico, então o preço é metade. Tempo típico: cerca de 100 s por análise, quase todo na etapa de cenários.

## Custo real da fase

| Rodada | Custo |
|---|---|
| Amostra | US$ 0,026 |
| 1ª rodada (com 3 casos cortados) | ≈ US$ 0,31 pelos tokens reais; o registro da época contou cada tentativa cortada pelo máximo e somou US$ 0,52 |
| 2ª rodada, interrompida | ≈ US$ 0,10 |
| 3ª rodada | US$ 0,248 |

**Total ≈ US$ 0,68.** O teto conservador, somando os registros pessimistas, é US$ 0,96. Fica dentro do teto de US$ 2.

## Limitações

- O grupo regional da África não existe no tipo `GrupoRegional` do frontend: ela vai para "multilateral" (gap anotado no README do motor, para a Sofia).
- `relacoes`, `blocos`, `mecanismos` e `consequencias` do formato frontend saem vazios: o motor ainda não os produz.
- Sem autenticação: não exponha a API.

## Verificação

- Suíte só com a Fase 4 (o início da Fase 5 guardado à parte): 670 passaram.
- Ataques da Sabrina na Fase 3: 27 de 27.
- `ruff check` e `ruff format --check` estão limpos.
