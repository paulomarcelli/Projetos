# Iris, Fase 5: IRIS Optimizer completo e conversa

Data: 06/12/2026. Branch `iris/inteligencia`. Pedido do coordenador:
- cache semântico;
- orçamento por usuário;
- painel/rota do Monitor;
- endpoint de conversa que `frontend/src/services/conversa.ts` possa usar no lugar de
  "indisponivel".

Teto de chamadas reais: US$ 2.

## Decisões

1. **Eventos do Monitor no banco** (`optimizer_events`, migração 0008). Cada evento guarda:
   - só números e rótulos: provedor, modelo, tarefa, tokens, custo, cache, sucesso, tipo do erro;
   - `usuario` e `origem` (a rota ou a CLI).

   Nunca guarda texto. `MonitorNoBanco` grava, e uma falha do banco não derruba a chamada (como o
   `CacheNoBanco`). A rota do Monitor e o orçamento leem daqui.
   Descartado: guardar só agregados. Agregado não deixa recortar por período nem por usuário depois.

2. **Orçamento por usuário, em US$ por dia (UTC)**, com reserva:
   - Antes de uma ação paga, `Orcamento.reservar(usuario, maximo)` confere que o gasto de hoje
     (eventos) mais as reservas abertas mais o máximo cabem no limite do usuário
     (`OPTIMIZER_USER_DAILY_USD`, padrão 1,00) e no limite global (`OPTIMIZER_DAILY_USD`, padrão
     5,00). A conferência roda sob trava consultiva do PostgreSQL, para duas requisições
     simultâneas não passarem juntas.
   - A reserva é liberada ao fim. Reserva com mais de 30 min não conta (o processo morreu).
   - Tabela `optimizer_reservations`.
   - **Usuário:** o cabeçalho `X-Iris-Usuario` (1–64 caracteres `[A-Za-z0-9_.-]`), "anonimo" sem
     ele. NÃO é autenticação: serve para repartir o orçamento enquanto a API roda em ambiente
     controlado. O limite global protege de quem trocar o cabeçalho.

3. **Cache semântico** (`optimizer/cache_semantico.py`, tabela `optimizer_semantic_cache`), só
   para as respostas da conversa.
   - **Chave de contexto:** tarefa + investigação + versão do prompt + assinatura da base
     (evidência nova invalida tudo).
   - **Busca:** compara a pergunta normalizada com as perguntas guardadas no mesmo contexto.
     - Com embeddings, vale cosseno ≥ 0,92.
     - Sem eles, conjunto de palavras (sem acento e sem palavras vazias) com Jaccard ≥ 0,85: só
       reformulações próximas.
   - Conservador de propósito: um acerto errado entrega a resposta de outra pergunta.
   - Casos de teste com pares que devem e que não devem casar.

   Descartado: pgvector com dimensão fixa. O backend de embeddings pode estar desligado ou trocar
   de modelo; vetor em JSONB e cosseno em Python sobre no máximo 200 candidatos do mesmo contexto
   basta.

4. **Rotas do Optimizer:**
   - `GET /optimizer/monitor` (agregados por `tarefa`, `modelo`, `dia`, `usuario` ou `origem`, com
     período);
   - `GET /optimizer/budget` (limites, gasto e reservas do usuário do cabeçalho).

   Só JSON: um painel visual é interface e depende do Design System da Sofia.

5. **Conversa:** `POST /conversation/ask` com Server-Sent Events. Cada `data:` é um
   `EventoDaPergunta` de `frontend/src/types/conversa.ts`.
   - **Sem `investigacaoId`, abre uma investigação:**
     - a delimitação sai da pergunta, do horizonte (`fim` = ano atual + horizonte), dos atores e do
       recorte (nome de região → id);
     - etapas `pergunta` → `evidencias` (dossiê montado) → `atores` (estrutura pronta) →
       `cenarios`;
     - grava em `prospective_analyses` e devolve
       `{tipo:"analise", investigacaoId, versao:1, cenarios:"prontos", demonstracao:false}`;
     - a interface lê o resultado em `GET /prospective/analyses/{id}?formato=frontend`;
     - com `evidencia_insuficiente`, a resposta é a análise sem cenários (a interface mostra as
       limitações).
   - **Com `investigacaoId`, complemento:**
     - classifica a intenção por regra (`brasil`, `interesses`, `alteracoes`, `historia`,
       `indicadores`, `livre`);
     - responde com o `deepseek-flash`, só a partir da análise gravada (com as citações dela);
     - passa pelo cache semântico;
     - devolve `{tipo:"complemento", investigacaoId, intencao, demonstracao:false, afirmacoes}`.
       `afirmacoes` é um campo a mais, proposto à Sofia: o tipo atual não tem texto.
   - **Erros viram `{tipo:"erro", mensagem}` fixa:**
     - orçamento acabado;
     - provedor fora;
     - resposta inválida.

     Sem chave de IA: `{tipo:"indisponivel"}`.
   - Toda saída passa por `sem_probabilidade_numerica`.

## Tarefas

1. Migração 0008, modelos, `MonitorNoBanco`, agregação.
2. `Orcamento` (reservar, liberar, situação), com teste de concorrência.
3. Cache semântico, com casos de acerto e de recusa.
4. Rotas `/optimizer/*`.
5. Progresso no motor (`ao_avancar`) e conversa: abrir investigação, SSE.
6. Complemento: intenção, prompt, validação das citações, cache semântico.
7. Avaliação real pequena:
   - uma conversa completa;
   - perguntas complementares repetidas e reformuladas, para medir os acertos do cache
     semântico.
8. Documentação (`optimizer/README.md`, `docs/BACKEND.md`, contrato para a Sofia), relatório e
   ENTREGA final.
