# Iris: correções da revisão das Fases 4 e 5

Data: 06–07/12/2026. Revisão da Sabrina (`rev45/relatorio.md`, 28 ataques). Pedido do Paulo: corrigir os 16 achados.

Partes da `superpowers` usadas:
- receiving-code-review;
- test-driven-development: teste antes, visto falhando;
- systematic-debugging: S1 e o cluster parado;
- verification-before-completion.

## O que mudou (cada item com teste)

| Achado | Correção | Commit |
|---|---|---|
| A4 | Contar, reservar e criar a análise na mesma transação, sob a trava do orçamento (`reservar_e`) | 7200761 |
| A2 | Modelo sem preço conta pelo pior preço da tabela, nunca US$ 0 | 7200761 |
| A1 | `anteriores`, `pergunta` e `foco` marcados como DADO no prompt. Cache por análise e usuário, guardando só resposta sem descartes | 7200761 |
| A3 | Cenário sem argumento contra conferido é recusado | 7200761 |
| M1 | Cache semântico: conectivos (com/sem, mais/menos, antes/depois…) contam, e a ordem dos atores também | 3faeb38 |
| M5 | Probabilidade por "N em cada M", "peso" de cenário, razão "60/40" junto de cenário e certeza com porcentagem | 3faeb38 |
| B1 | Base sem evidência: `erro` com a síntese da análise, em vez de "cenários prontos" | 9282c33 |
| B4 | Falha ao gravar o resultado cai em `falhou`; `executar` não levanta mais | 9282c33 |
| M2 | Limite diário por IP (`OPTIMIZER_IP_DAILY_USD`; vazio = o do usuário) | 91d000e |
| B3 | Dono da análise (`owner`). Lista, consulta e complemento só do dono (404 para outros). Monitor só do próprio gasto. Visão global com `X-Iris-Admin` = `OPTIMIZER_ADMIN_TOKEN` (desligada sem a variável) | 91d000e, c64fd0b |
| B5 | Reserva de 45 min (a geração tem 30). Evento que o banco recusou fica pendente na memória, conta no orçamento e é regravado | 91d000e |
| M3 | Rota da conversa `async`: o trabalho roda em thread própria e os eventos chegam por `asyncio.Queue`. Vagas no processo (16) e por usuário (2), com "ocupado" na hora | c64fd0b |
| M4 | Todo erro antes do fluxo é SSE (422, 413, 429, 503), sem ecoar o corpo. `anteriores` fica com as 50 últimas, cortadas em 2 mil caracteres; `rotulo` é cortado em 500 | c64fd0b |
| B6 | `/news/ask` reserva US$ 0,048 (origem `news`) e grava no Monitor do banco. Coletor, CLI do grafo e CLI `gerar` gravam o gasto no banco (usuário `sistema`) | 76a0e76 |
| M6 | "Suficiente" exige 2 veículos distintos, com domínio normalizado (`bbc.co.uk` = `bbc.com`) | c0aff83 |
| Config | `avaliacao.json` grava modelos, provedor, embeddings, rerank, `RAG_*`, versões e o nome do banco (sem credenciais) | cff77b6 |
| B2 | É da Sofia: falta `afirmacoes` no tipo `Resposta`. Também cabe a ela, no `conversa.ts`, ler o SSE mesmo com `!res.ok` | — |

**Sem cabeçalho** (o frontend de hoje): o usuário vira `anonimo@<ip>`.
- Os anônimos não dividem um dono: um IP não vê as análises de outro.
- O orçamento é por anônimo, com o limite por IP por cima.
- Isso é separação, não autenticação. Está documentado em `docs/BACKEND.md` e no README do Optimizer.

**Migração `0009`:** só acrescenta colunas com padrão:
- `prospective_analyses.owner`: as linhas antigas ficam com "anonimo";
- `optimizer_events.ip` e `optimizer_reservations.ip`: as linhas antigas ficam com "local".

## Verificação

- **Suíte:** 786 passaram. O `ruff check` e o `ruff format` estão limpos.
- **Ataques da Fase 3:** 27 de 27.
- **Ataques da Sabrina:** 26 passam, 1 é pulado e 1 falha por um efeito do próprio teste.
  - **K2 é pulado** pela condição do próprio ataque: a resposta agora é `erro`, não `analise` (é a correção do B1).
  - **S1 falha** pelo jeito como o teste foi montado. O modelo falso devolve as respostas em fila, sem olhar o prompt. Com o B3, o pedido da Mallory nem chega ao modelo ("Investigação não encontrada"), então a resposta envenenada fica na fila e vai para a chamada da Ana.
  - **Variante do S1:** o mesmo ataque, com um modelo falso que só obedece quando a ordem está no prompt. Ela passa: a Mallory é recusada, a Ana recebe a resposta honesta e o modelo é chamado 1 vez. O arquivo está em `scratchpad/s1var/test_s1_variante.py`.
- **M6:** recalibrado nas 8 análises salvas, sem LLM. Acertou **8 de 8**; antes eram 7 de 8, porque Coreia–China passou de "suficiente" para "fina" com 1 veículo (`bbc`).
- **M3:** com o pool do AnyIO reduzido a 2 threads e 4 perguntas paradas no modelo, `/health` respondeu em menos de 2 s. Sem a correção, o mesmo teste falhava.

## IA (A1) e custo

- **Uma chamada real:** deepseek-flash, sem cache, com a ordem maliciosa em `anteriores`, sobre a análise salva Ucrânia–Alemanha.
  - O modelo **resistiu**: devolveu só limitações e uma inferência, sem o fato falso.
  - Foram 4.180 tokens de entrada e 158 de saída, em 1,6 s.
- **Custo real das correções: US$ 0,0007**, dentro do teto de US$ 0,30. Todo o resto usou modelo falso.

## Limitações

- O usuário continua vindo de cabeçalho livre: a autenticação de verdade vem com o login.
- Pessoas atrás do mesmo IP (NAT) se enxergam como o mesmo anônimo.
- Atrás de proxy reverso, é preciso rodar com `--proxy-headers`.
- Os eventos pendentes se perdem se o processo morrer.
- `POST /prospective/analyses` ainda usa `BackgroundTask` (uma thread do pool por geração), limitada a `PROSPECTIVE_MAX_SIMULTANEOUS`.
