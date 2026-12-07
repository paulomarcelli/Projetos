# Iris · Fase 3 · Avaliação da extração do grafo temporal (05/12/2026)

Quem: Karol. Branch `iris/inteligencia` (sem push). Plano:
`Projetos/Iris/docs/superpowers/plans/2026-12-05-inteligencia-fase-3-graphrag-temporal.md`.

## O que rodou

- **Base:** `iris_dev` (cluster local 127.0.0.1:5545), migrada de 0004 para 0005 com cópia antes
  (`pg_dump` no scratchpad da sessão). 69 notícias, 132 trechos originais. **Nenhum PDF na base**
  (0 documentos): o caminho do PDF está coberto pelos testes com banco, não pela execução real.
- **Modelo:** `deepseek-flash` (DeepSeek), tarefa `extracao`, JSON, sem raciocínio, saída máxima
  de 2.000 tokens por trecho. Extrator `deepseek-flash/grafo-temporal-1`.
- **Caminho:** `python -m graphrag.extrair` → `ClienteLLM` (TokenGuard → cache no banco
  `optimizer_cache` → DeepSeek → Monitor), validação depois do modelo (`interpretar`).
- **Chave:** só pelo proxy (`DEEPSEEK_API_KEY=proxy-injected`); nada em arquivo ou log.

## Estimativa antes de chamar (TokenGuard + tabela de preços, pico, sem cache)

| Etapa | Trechos | Tokens de entrada | Provável (500 de saída/trecho) | Máximo (2.000/trecho) |
|---|---:|---:|---:|---:|
| Base inteira, antes da amostra | 132 | 124.923 | US$ 0,1167 | US$ 0,3543 |

Teto pedido: US$ 2. A estimativa máxima ficou em 18% do teto: segui para a amostra.

## Resultado real (Monitor)

| Rodada | Trechos | Chamadas | Entrada | Acerto de cache DeepSeek | Saída | Custo (Monitor) | Tempo |
|---|---:|---:|---:|---:|---:|---:|---:|
| Amostra (`--amostra 5`) | 5 | 5 | 5.110 | 3.072 | 491 | US$ 0,000610 | 5,1 s |
| Base (`--teto-usd 2`) | 127 | 127 | 127.289 | 84.608 | 22.984 | US$ 0,020446 | 149,2 s |
| **Total** | **132** | **132** | **132.399** | **87.680 (66%)** | **23.475** | **US$ 0,021056** | **154,3 s** |

- Mediana de 1,0 s por chamada (máximo 5,1 s); 181 tokens de saída por trecho, em média.
- Real ficou em 18% da estimativa provável: as chamadas caíram fora do pico (sábado, 00:50 UTC,
  metade do preço), 66% da entrada veio do cache de contexto da DeepSeek (o prompt de sistema é
  o mesmo prefixo) e a saída média foi 181 tokens, não 500. No pico e sem cache, a mesma rodada
  ficaria perto de US$ 0,05.
- 0 falhas, 0 respostas do cache da Iris (era a primeira extração), nenhum corte pelo teto.
- **Incremental conferido:** depois da rodada, `--estimar` mostra 0 trechos pendentes.

## O grafo que saiu

- 137 relações, 108 entidades (59 países, 29 organizações, 14 pessoas, 6 grupos), 83 pares.
- Asserção: 121 fato, 8 intenção, 7 especulação, 1 anúncio. Vigência: 113 em vigor,
  12 prevista, 9 indeterminada, 3 encerrada.
- Tipo do mapa: 54 cooperação, 33 competição, 31 conflito, 10 influência, 7 fluxo, 2 dependência.
- Descartados pelo validador: 8 sem evidência literal no trecho, 1 com entidade fora da lista.
- 57 dos 59 países com ISO alfa-3. Os 2 sem código são União Soviética e Tchecoslováquia
  (países que não existem mais; ver limitações).
- 9 mudanças no tempo detectadas (3 inversões, 2 novos tipos, 1 intensificação, 2 atenuações,
  1 retomada), por exemplo Rússia–Polônia: `fornece_a` (encerrada, histórica) → `ataca`.
- `/graph/countries` devolve 20 relações entre países; `/graph/signals` desde 02/12: 48 relações
  novas e 6 mudanças.

## Casos de avaliação (amostra aleatória de 20 relações, `setseed(0.42)`, julgamento manual)

| Resultado | Quantas | Exemplos |
|---|---:|---|
| Correta (predicado, direção e evidência batem) | 12 (60%) | UE `critica` Meta; Türk `pressiona` Israel; EUA `pressiona` Reino Unido (intenção, prevista); Rússia `ameaca` Dinamarca (especulação); Rússia `ataca` Polônia |
| Parcial (evidência existe, mas o ator ou o predicado é forçado) | 6 (30%) | Guterres `critica` Israel (o texto condena colonos); ONU `critica` Sudão (o ataque foi no Sudão, não do Estado); ONU-Habitat `apoia` Angola (elogio) |
| Errada (a evidência não sustenta a relação) | 2 (10%) | Rússia `ataca` Ucrânia com a frase sobre um apartamento expropriado; OIM `critica` Guiné-Bissau com a contagem de naufrágios |

A evidência é sempre literal (o validador recusa o que não está no trecho), então o erro que
sobra é de interpretação: o trecho existe, mas não diz aquilo.

## Limitações

- **Avaliação pequena e de uma pessoa só:** 20 relações julgadas por mim, sem conjunto-ouro nem
  segunda avaliadora. Serve de linha de base, não de métrica estável. Próximo passo sugerido: a
  Sabrina julgar as mesmas 20 e mais 30, e medir concordância.
- **Sem PDF real:** a base não tem documentos. O caminho está testado com banco, não medido.
- **Custo é o da tabela da Iris** (`optimizer/precos.py`, consultada em 04/12), calculado pelo
  Monitor. A fatura da DeepSeek não foi conferida.
- **Mudanças duplicadas no mesmo dia:** quando duas afirmações do mesmo par saem do mesmo
  documento (ex.: ONU–Angola `coopera_com` e `apoia`), a mudança aparece uma vez para cada uma.
  É correto pela regra, mas pesa duas vezes nos sinais fracos.
- **Países históricos sem ISO3:** URSS e Tchecoslováquia ficam sem código (o detector usa só os
  códigos atuais). Poderiam receber os códigos ISO 3166-3 (SUN, CSK); não fiz para não inventar
  regra sem combinar.
- **Ator coletivo:** "colonos israelenses" vira Israel; "ataque no Sudão" vira o Sudão. O prompt
  pode pedir para não atribuir ao Estado o que é de um grupo; precisa de casos antes e depois.
