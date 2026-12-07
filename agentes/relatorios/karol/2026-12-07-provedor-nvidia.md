# Iris: provedor NVIDIA por tarefa e avaliação pequena

Data: 07/12/2026.

Partes da `superpowers` usadas:
- test-driven-development: 12 testes com SDK falso;
- systematic-debugging: conflito com o A2;
- verification-before-completion.

## O que foi feito (commit 202c836)

- **Provedor NVIDIA** compatível com a OpenAI (`https://integrate.api.nvidia.com/v1`), roteado **por tarefa** com `NVIDIA_MODEL_<TAREFA>`.
  - Tarefa sem modelo NVIDIA fica na DeepSeek.
  - Não há dependência nova: usa o SDK `openai`, que já era dependência.
- **Reserva:** quando a NVIDIA dá 429, 5xx ou tempo esgotado (`NVIDIA_TIMEOUT_SECONDS`, padrão 120 s, sem nova tentativa), a chamada cai na DeepSeek. A resposta diz quem respondeu (`provedor`).
  - Pedido recusado (4xx) não cai na reserva.
- **Raciocínio:**
  - no Nemotron, por `chat_template_kwargs.enable_thinking`;
  - no Kimi e no Mistral, por `reasoning_effort` "low" ou "high". O Mistral recusa "none" (400).
  - Resposta só com raciocínio vira texto vazio, e o validador recusa.
- **TokenGuard, cache, Monitor e orçamento** valem igual para a NVIDIA. O cache é separado por modelo.
- **Preço:** a NVIDIA não publica preço por token (o catálogo usa créditos de teste). Não inventei preço: para o orçamento, a chamada conta pelo **pior preço da tabela** (regra do A2), nunca US$ 0.
- **Chave:** `NVIDIA_API_KEY` recebe só o marcador `proxy-injected`, e o proxy injeta a chave. As duas chaves coladas no chat não foram usadas nem copiadas.

## Termos e limites (verificados no texto dos termos de teste, de 07/10/2025)

- **§1.2 e §1.4:** só para teste e avaliação. Nas palavras dos termos: "for limited trial purposes only and without use of the API Service or Generated Content in production" e "you may only use the API Service for internal testing and evaluation purposes, not in production". Para usar em produção, é preciso assinar.
- **§3.3 (iv):** a NVIDIA coleta "User Content and Generated Content to improve NVIDIA products and services". As perguntas e trechos enviados vão para ela.
- **Limite de requisições:** não é publicado por modelo. Fóruns citam 40 por minuto; isso não está documentado.

## Avaliação (1 rodada, mesmos insumos para todos, sem reserva para medir cada modelo sozinho)

Insumos:
- 2 trechos reais para a extração;
- 1 pergunta de complemento sobre a análise Ucrânia–Alemanha;
- o motor inteiro (estrutura e cenários) sobre o dossiê Mercosul–UE, na base `iris_karol_f3b`.

Regras conferidas: JSON válido pelo validador do Iris, fato com evidência e nenhuma probabilidade em número.

| | Extração (2) | Complemento | Cenários |
|---|---|---|---|
| DeepSeek (flash / v4-pro) | 2 de 2; 1 relação; 1,0–1,2 s | ok; 6 afirmações (1 fato com evidência); 2,0 s | **pronta, 3 cenários**, sem probabilidade em número; 130 s |
| Nemotron 3.5 Super | 2 de 2; **0 relações**; 0,7–0,8 s | ok; 5 afirmações (2 fatos com evidência); 1,9 s | **falhou**: indisponível ou sem resposta a tempo (169 s) |
| Kimi K3.1 Pro | 1 de 2 (503 na segunda); 0 relações; 16 s | ok; 5 inferências; 62 s | **falhou**: indisponível (120 s) |
| Mistral Large 4 | 0 de 2 (120 s cada) | falhou (120 s) | falhou (120 s) |

Quando o modelo respondeu, nenhum fato saiu sem evidência, nenhum número de probabilidade apareceu e nenhuma resposta teve descarte.

**Custo real:** US$ 0,0448 na DeepSeek, dentro do teto de US$ 0,50. A NVIDIA usou créditos de teste, sem preço em dólar.

## Recomendação

- **Produção: só a DeepSeek, em todas as tarefas.** Os termos da NVIDIA proíbem produção sem assinatura e usam os dados para treinar os produtos dela.
  - Além disso, na rodada os três modelos falharam nos cenários e o Mistral não respondeu nada em 120 s.
- **Teste e avaliação: o Nemotron só para extração e complemento**, se o Paulo quiser comparar mais.
  - É rápido (menos de 1 s na extração) e seguiu as regras.
  - Nos 2 trechos, porém, extraiu menos que a DeepSeek: 0 relações contra 1.
  - Com 1 rodada e 2 trechos, isso não basta para decidir; seria preciso uma amostra maior.
- **Kimi e Mistral:** não usar. Estavam instáveis (503, fila e tempo esgotado) e lentos.
- **Se ativar:** a reserva para a DeepSeek já cobre a instabilidade. Cada queda custa até 120 s de espera antes da reserva; nos cenários, baixe `NVIDIA_TIMEOUT_SECONDS`.

## Limitações

- Foi uma rodada só: a disponibilidade da NVIDIA varia com a hora e a fila.
- A amostra é pequena (2 trechos, 1 pergunta, 1 dossiê). Os números indicam uma tendência, não medem qualidade com precisão.
