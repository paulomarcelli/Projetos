# `optimizer/` · IRIS Optimizer

Interfaces usadas pela camada de provedores (`shared/llm/provedores.py`). Fluxo de cada chamada: TokenGuard → cache →
provedor → Monitor. A conversa (Fase 5) põe na frente o orçamento por usuário e o cache semântico.

| Arquivo | O que faz |
|---|---|
| `cache.py` | Chave versionada (tarefa + modelo + versão do pipeline + SHA-256 do conteúdo); `CacheEmMemoria` (LRU) e `CacheNoBanco` (tabela `optimizer_cache`; falha do banco não derruba a chamada). |
| `cache_semantico.py` | Reaproveita a resposta de uma **reformulação próxima** da mesma pergunta, no mesmo contexto (tarefa, investigação, versão do prompt, versão da análise). Sem embeddings: Jaccard ≥ 0,85 das palavras sem acento, sem palavras vazias e cortadas em 5 letras; com embeddings: cosseno ≥ 0,92. Conservador: na dúvida, chama o modelo. Em memória, por processo. |
| `token_guard.py` | Limites de entrada e saída por chamada (com teto próprio por tarefa: `raciocinio` = `LLM_MAX_OUTPUT_TOKENS_RACIOCINIO`, porque o raciocínio conta na saída) e orçamento do processo; recusa antes de gastar. |
| `monitor.py` | Um evento por chamada: tokens, acertos de cache, custo estimado, duração, erro (sem texto). Memória, log ou composto. |
| `monitor_bd.py` | `MonitorNoBanco`: o mesmo evento na tabela `optimizer_events`, com usuário e origem; `agregar` soma por tarefa, modelo, usuário, origem ou dia. |
| `orcamento.py` | Orçamento diário (dia UTC) por usuário e global. Antes de uma ação paga, **reserva** o custo máximo (trava consultiva do PostgreSQL: pedidos simultâneos não passam juntos do limite); ao terminar, libera. Reserva aberta há mais de 30 min não conta. |
| `precos.py` | Tabela da DeepSeek (pico e fora do pico) e custo estimado; sem tabela, não inventa (devolve `None`). |

Tabelas `optimizer_events` e `optimizer_reservations`: migração `0008` (só cria).

Configuração (`.env`):
- `OPTIMIZER_USER_DAILY_USD` (padrão 1,00): por usuário, por dia;
- `OPTIMIZER_DAILY_USD` (padrão 5,00): todos juntos, por dia.

**Usuário** = cabeçalho `X-Iris-Usuario` (1–64 caracteres entre letras, números, `_ . -`; sem ele, `anonimo`). Não é
autenticação: só reparte o orçamento. O limite global protege de quem troca o cabeçalho.

Rotas (`backend/api/routes_conversa.py`), só JSON:
- `GET /optimizer/monitor?por=tarefa|modelo|usuario|origem|dia&desde&ate&usuario`: período [desde, ate) com fuso,
  padrão últimas 24 h, no máximo 366 dias;
- `GET /optimizer/budget`: gasto, reservado e disponível hoje para o usuário do cabeçalho, e o global.

Só a conversa e `POST /prospective/analyses` gravam no banco e reservam orçamento. `/news/ask` e a extração do grafo
seguem com o Monitor do processo (memória e log).
