# Iris, Fase 5: conversa e IRIS Optimizer completo

Data: 06/12/2026. Branch `iris/inteligencia`. Sem push nem merge. Partes da `superpowers` usadas:
- brainstorming (decisões do plano em `docs/superpowers/plans/2026-12-06-inteligencia-fase-5-optimizer-conversa.md`);
- writing-plans;
- test-driven-development (com mutação para conferir que os testes pegam o defeito);
- systematic-debugging;
- verification-before-completion.

## O que entrou

- **`POST /conversation/ask`**, com resposta em Server-Sent Events. O servidor recebe a `ContextoDaPergunta` do frontend e devolve o `EventoDaPergunta` que `services/conversa.ts` já consome.
  - **Primeira pergunta:** etapas `pergunta` → `evidencias` → `atores` → `cenarios` e, ao fim, `{tipo:"analise", investigacaoId, versao:1, cenarios:"prontos", demonstracao:false}`.
    - A análise é a do motor da Fase 4, gravada em `prospective_analyses`. A delimitação sai do horizonte, do recorte e dos atores.
  - **Pergunta seguinte:** etapa `evidencias` e `{tipo:"complemento", investigacaoId, intencao, demonstracao:false, afirmacoes}`.
    - A resposta vem de `deepseek-flash`, sem raciocínio, só a partir da análise gravada.
    - O código confere o resultado: tipo, ids de evidência existentes, fato só com evidência, nenhuma probabilidade em número.
  - **Erros** saem como último evento, com texto fixo. Sem LLM configurado: `indisponivel`.
  - Se a página fechar no meio, a análise termina e fica gravada.
- **Cache semântico** (`optimizer/cache_semantico.py`): devolve a resposta de uma reformulação próxima, dentro da mesma investigação e da mesma versão da análise e do prompt. Com foco (parada, cenário, ator), ele não é usado.
- **Orçamento diário por usuário e global** (`optimizer/orcamento.py`):
  - **Reserva** do custo máximo antes de gastar, sob trava consultiva: 4 pedidos simultâneos geram 1 reserva e 3 recusas, com teste.
  - Configuração: `OPTIMIZER_USER_DAILY_USD` 1,00 e `OPTIMIZER_DAILY_USD` 5,00.
  - Vale também para `POST /prospective/analyses` (429 `budget_exceeded`).
  - O usuário vem do cabeçalho `X-Iris-Usuario`. Isso não é autenticação.
- **Monitor no banco** (`optimizer_events`, com usuário e origem) e as rotas JSON:
  - `GET /optimizer/monitor` (por tarefa, modelo, usuário, origem ou dia);
  - `GET /optimizer/budget`.
- Migração `0008`: só cria `optimizer_events` e `optimizer_reservations`.

## Avaliação real (base `iris_karol_f3b`, API em processo, sem porta aberta)

Investigação: "Como a guerra na Ucrânia muda a relação entre Alemanha e Rússia?" (Europa; Alemanha, Rússia, Ucrânia; 5 anos).
- Etapas recebidas: as 4, na ordem.
- Análise `pronta`, em 109,5 s, por US$ 0,035.

| Pergunta seguinte | Cache esperado | Obtido | Afirmações (f/i/h/lim.) | Tempo | Custo (US$) |
|---|---|---|---|---|---|
| Como isso afeta o Brasil? | chama | chama | 3/0/0/2 | 2,3 s | 0,0008 |
| Quais são os interesses da Alemanha e da Rússia? | chama | chama | 3/2/0/1 | 2,2 s | 0,0003 |
| O que poderia alterar esses cenários? | chama | chama | 0/3/2/1 | 2,1 s | 0,0003 |
| Como essa relação evoluiu historicamente? | chama | chama | 5/0/0/1 | 2,0 s | 0,0003 |
| Quais indicadores devemos acompanhar? | chama | chama | 5/1/0/0 | 2,6 s | 0,0003 |
| Qual é o PIB da Islândia em 2025? | chama | chama | 0/0/0/2 | 1,0 s | 0,0001 |
| E como isso afeta o Brasil? | cache | **cache** | igual | 0,06 s | 0 |
| O que poderia alterar os cenários? | cache | **cache** | igual | 0,10 s | 0 |
| Quais indicadores devo acompanhar? | cache | **cache** | igual | 0,08 s | 0 |
| Quais são os interesses da Ucrânia? | chama | chama | 1/2/0/1 | 1,9 s | 0,0002 |
| Como isso afeta a China? | chama | chama | 2/0/0/3 | 2,3 s | 0,0003 |

**Cache semântico: 11 de 11 conforme o esperado.**
- 3 reformulações vieram do cache, de 20 a 40 vezes mais rápidas e sem custo.
- 0 acertos falsos, incluindo as duas perguntas parecidas mas diferentes (Ucrânia; China).

Antes da avaliação, a medida offline mostrou que "esses cenários" e "devemos/devo" não casavam. Pus demonstrativos e "dever" nas palavras vazias, com teste.

Qualidade das respostas:
- 0 fatos sem evidência e 0 ids inválidos.
- Fora do que a análise cobre (Brasil, China, PIB da Islândia), a resposta vira **limitação** e não completa com conhecimento de fora.

Cache de contexto da DeepSeek nas 8 respostas: 26.880 de 32.427 tokens de entrada (83%), porque o prefixo (sistema + análise) é igual.

Conferência com o servidor de verdade (uvicorn em 127.0.0.1, parado depois):
- cabeçalhos `text/event-stream`, `no-cache` e `X-Accel-Buffering: no`;
- cabeçalho de usuário inválido dá 422 `invalid_user`;
- `/optimizer/budget` e `/optimizer/monitor` batem com a soma dos eventos.

**Custo real da Fase 5: US$ 0,038** (11 chamadas, pelo Monitor no banco). Fica bem dentro do teto de US$ 2.

## Para a Sofia (frontend; não mexi na iris/v4)

1. Em `services/conversa.ts`, `perguntar` passa a fazer `fetch("/conversation/ask", {method:"POST", body: JSON.stringify({pergunta, contexto}), signal})`.
   - Lê o corpo em fluxo, separa os blocos por linha em branco e faz `yield JSON.parse(linha.slice(6))` para cada `data: `.
   - Mantém o `indisponivel` para quando a rota não existir (404).
2. `Resposta` do tipo `complemento` ganha `afirmacoes?: Afirmacao[]` (tipos `fato | inferencia | hipotese | limitacao`).
   - `limitacao` não existe hoje no tipo epistêmico do frontend: decidir como mostrar (sugestão: o mesmo estilo de "limitações").
3. A investigação é lida em `GET /prospective/analyses/{id}?formato=frontend` (o `analise` do envelope).

## Limitações

- O cache semântico é em memória, por processo: some ao reiniciar e não é dividido entre processos.
  - Sem embeddings, só pega reformulações bem próximas (Jaccard ≥ 0,85). "Qual o impacto disso para o Brasil?" não casa com "Como isso afeta o Brasil?" e chama o modelo. É conservador de propósito.
- O código confere que os ids citados existem, mas não que a frase do complemento é sustentada pelo trecho. As citações literais foram conferidas quando a análise foi gerada.
  - Houve "fato" usado para dizer o que a base **não** tem ("sem menção ao Brasil").
- O orçamento só cobre a conversa e `POST /prospective/analyses`. `/news/ask` e a extração do grafo seguem com o Monitor do processo.
- `X-Iris-Usuario` não é autenticação. Sem autenticação, não exponha a API.

## Verificação

- Suíte completa: 732 passaram (+62 da Fase 5).
- `ruff check` e `ruff format --check` estão limpos.
- Mutações pegas: tirar o cache semântico, e não liberar a reserva.
