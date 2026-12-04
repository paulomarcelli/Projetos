# `optimizer/` · IRIS Optimizer (esqueleto)

Interfaces usadas pela camada de provedores (`shared/llm/provedores.py`). Fluxo de cada chamada: TokenGuard → cache → provedor → Monitor.

| Arquivo | O que faz |
|---|---|
| `cache.py` | Chave versionada (tarefa + modelo + versão do pipeline + SHA-256 do conteúdo); `CacheEmMemoria` (LRU) e `CacheNoBanco` (tabela `optimizer_cache`; falha do banco não derruba a chamada). |
| `token_guard.py` | Limites de entrada e saída por chamada e orçamento do processo; recusa antes de gastar. |
| `monitor.py` | Um evento por chamada: tokens, acertos de cache, custo estimado, duração, erro (sem texto). Memória, log ou composto. |
| `precos.py` | Tabela da DeepSeek (pico e fora do pico) e custo estimado; sem tabela, não inventa (devolve `None`). |

Próximas fases: cache semântico, orçamento por usuário e painel com o resumo do Monitor.
