"""IRIS Optimizer (esqueleto da Fase 1; regras finas na Fase 4).

- `cache`: registro de cache com versão (hash do conteúdo + versão do pipeline + modelo + tarefa).
- `token_guard`: limite de tokens por chamada e orçamento acumulado, conferido ANTES de chamar.
- `monitor`: eventos de cada chamada (tokens, acertos de cache, duração, custo estimado), sem texto.
- `precos`: tabela de preços consultada na documentação oficial, com data e link.

A camada de provedores (`shared/llm`) usa os três; outras partes (embeddings) usam o cache.
"""
