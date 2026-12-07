# Iris, Fase 3: correções da revisão da Sabrina

Data: 06/12/2026. Branch `iris/inteligencia`. Sem push nem merge.

## Os 6 principais, cada um com teste

| # | Problema | Correção |
|---|---|---|
| 1 | No mesmo dia contava como mudança | `mudancas.detectar` compara só com afirmações de dias anteriores (data em UTC) |
| 2 | `/search?grafo=true` ignorava tipo, país, idioma e credibilidade | `evidencias_para_busca(condicoes_da_fonte=...)` filtra pela fonte da relação |
| 3 | `/graph/signals` lia o grafo inteiro; `/graph/countries` sem limite | sinais com `NOT EXISTS` e `LIMIT` no SQL; mapa com `limite` (padrão 5000, máximo 20000) |
| 4 | Segunda afirmação do mesmo par no mesmo trecho sumia | unicidade passa a incluir o hash da evidência (migração 0006) |
| 5 | Reindexação deixava relação órfã e duplicada | reconciliação por (par, tipo, fonte, hash da evidência), religando ao trecho novo |
| 6 | Especulação invertia relação de fato | mudança só entre afirmações do mesmo grupo (fato/encerrada × intenção/especulação) |

Menores, todos feitos:
- id acima de bigint dá 422;
- a subida da 0005 deduplica antes da unicidade;
- o recálculo e a extração ficam serializados por trava consultiva (a mutação sem a trava deu 3 de 3 testes vermelhos);
- a evidência gravada é a literal e precisa nomear uma das pontas;
- o ISO do modelo só vale se o país aparece no trecho (Hezbollah não vira LBN);
- ano sem base no trecho é descartado;
- o detector de probabilidade pega os 4 casos e deixa passar "inflação 0,5% e a chance é alta";
- "encerrada" mais nova não tira do mapa uma relação em vigor de outro predicado;
- nota de agência repetida conta como uma fonte.

Ataques da Sabrina: 27 de 27 verdes. Suíte: 622 passaram. `ruff check` e `ruff format --check` estão limpos no backend (o `frontend/scripts/*.py` da Sofia tem avisos antigos e ficou de fora, já que não mexo no frontend).

## Desempenho (200 mil relações sintéticas)

| Consulta | Antes | Depois |
|---|---|---|
| sinais 1 dia | 11,78 s | 0,05 s |
| sinais 90 dias | 10,83 s | 0,15 s |
| países | 15,58 s | 0,35 s (mesmos 135 resultados) |

## Qualidade e re-extração (extrator `grafo-temporal-2`)

O prompt ganhou regras para os padrões apontados pela Sabrina:
- colonos e grupos não são o Estado;
- relatores independentes não são a ONU;
- lugar não é ator;
- parabenizar não é apoiar;
- a evidência nomeia uma das pontas;
- o ano vem do documento;
- foram acrescentados apelidos de OIM, MSF, ACNUR, OMS e PMA.

A re-extração rodou num clone (`iris_karol_f3b`); o `iris_dev` não foi alterado:
- 127 chamadas;
- US$ 0,0164 pelo Monitor, mais US$ 0,0006 da amostra. Total da fase: **US$ 0,017**.

Resultado: 76 relações de 31 fontes (antes eram 137). O extrator ficou mais conservador.

### Vereditos item a item (para a Sabrina)

**v1: amostra de 20 relações de 05/12.** Vereditos C = certa, P = parcial, E = errada.

| # | Relação | Veredito | Motivo |
|---|---|---|---|
| 129 | UE critica Meta | C | |
| 45 | Guterres critica Israel | P | colonos não são o Estado |
| 48 | Türk pressiona Israel | C | |
| 66 | EUA pressiona Groenlândia (grupo) | P | entidade e tipo errados |
| 64 | EUA pressiona Reino Unido | C | |
| 54 | Milei pressiona Mercosul | P | predicado forte; data de 2025 |
| 91 | Rússia ameaça Dinamarca (especulação) | C | |
| 4 | ONU critica Mali | P | relatores independentes não são a ONU |
| 22 | Rússia ataca Ucrânia | E | |
| 130 | UE critica Meta | C | |
| 90 | Rússia ataca Polônia | C | |
| 5 | ONU-Habitat apoia Angola | P | é elogio |
| 46 | Israel ataca Territórios palestinos | P | foram colonos |
| 71 | OIM critica Guiné-Bissau | E | |
| 51 | Argentina compete_com Brasil | P | é tensão entre presidentes |
| 49 | Israel em_conflito_com Líbano | P | a evidência não nomeia as pontas |
| 33 | Lula apoia Feijóo | P | parabenizar não é apoiar |
| 15 | PP coopera_com Vox | C | |
| 104 | ONU critica RSF | P | aviso geral; a evidência não cita RSF |
| 101 | ONU critica Sudão | P | lugar não é ator |

Total v1: 7 certas (35%), 11 parciais (55%) e 2 erradas (10%).

**v2: amostra aleatória de 20 relações da base re-extraída.** É outra amostra, não pareada com a v1.

| # | Relação | Veredito | Motivo |
|---|---|---|---|
| 189 | Ucrânia ataca Rússia (petroleiros) | C | |
| 196 | Brasil coopera_com Mercosul | C | |
| 210 | Rússia ataca Ucrânia | C | |
| 142 | relatores da ONU critica Mali | C | corrigido |
| 162 | Angola coopera_com Brasil (intenção) | C | |
| 143 | MSF critica Israel | C | |
| 204 | Arábia Saudita em_conflito_com Houthis | C | |
| 190 | Rússia critica Líbia | C | |
| 191 | Rússia critica Albânia | C | |
| 153 | Türk critica Mianmar | C | |
| 207 | UE critica Meta | C | |
| 175 | EUA pressiona Canadá (intenção) | C | |
| 182 | Forças israelenses criticam colonos | C | |
| 156 | Hamas em_conflito_com Israel | C | |
| 180 | Vaticano critica colonos | P | autor da fala incerto |
| 187 | Rússia em_conflito_com Ucrânia desde 01/01/2022 | P | data aproximada |
| 178 | China em_conflito_com EUA (intenção) | P | "contrapor influência" não é conflito |
| 181 | Vaticano apoia Territórios palestinos | P | é um apelo |
| 170 | Milei em_conflito_com Lula | P | tensão política; predicado forte |
| 199 | Houthis ataca Síria | E | alvo inventado |

Total v2: 14 certas (70%), 5 parciais (25%) e 1 errada (5%).

Padrões que restam:
- predicado forte para tensão ou contraposição;
- datas aproximadas;
- autor de fala incerto.

Proposta: aplicar a v2 ao `iris_dev` só com o aval do Paulo, porque a reextração troca dados.
