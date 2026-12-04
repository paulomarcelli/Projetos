# `prospective_engine/` · Motor de inteligência prospectiva

> **O motor ainda não foi implementado** (próximas fases). Os contratos de dados já existem.

**O que vai fazer:** montar a investigação no formato `ResultadoDeInvestigacao`: diagnóstico, dinâmicas, cenários com premissas e gatilhos, e os sinais a monitorar. O contrato com a interface está em `frontend/docs/CONTRATO-CONVERSA.md`.

**O que já existe para ele:**

- `shared/esquemas/`: `Cenario` (papel A continuidade, B transformação, C ruptura; plausibilidade só em palavras; confiança da análise e qualidade da evidência separadas; horizonte), `RelacaoTemporal`, `RelacaoEntrePaises`, `Evidencia` e o validador `sem_probabilidade_numerica`. A Iris faz análise prospectiva, não previsão.
- `rag/busca.py`: recuperação adaptativa com `evidencia_suficiente`, para o motor dizer quando a base é fina em vez de completar.
- `shared/llm/`: tarefa `raciocinio` (DeepSeek V4 Pro com raciocínio ligado), com TokenGuard, cache e Monitor do `optimizer/`.
