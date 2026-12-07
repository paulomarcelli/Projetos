# Inteligência da Iris · Fase 4 · Motor de cenários prospectivos (plano de implementação)

> **Para quem executa:** use `skills/executing-plans/SKILL.md` com `test-driven-development`. Passos em checkbox.

**Objetivo:** da pergunta e da delimitação (horizonte, região, atores) a uma análise prospectiva rastreável:
conjuntura, atores, forças e tendências, incertezas críticas e os três cenários (A continuidade, B transformação,
C ruptura), cada um com narrativa, premissas, linha do tempo, sinais a observar, implicações, evidências a favor e
contra. Toda afirmação diz o tipo (fato, inferência, hipótese) e as citações literais que a sustentam; quando a base é
fina, a análise diz isso em vez de completar.

**Arquitetura:**

```
Delimitacao ──► dossie.montar (sem LLM)                      ──► Dossie (T1..Tn trechos, G1..Gm grafo, S1..Sk sinais)
                  busca híbrida (rag.busca.recuperar)
                  grafo (temporal.evidencias_para_busca, temporal.sinais)
Dossie ──► etapa 1 "estrutura" (deepseek-flash, JSON, sem raciocínio)  ──► validacao.estrutura
       ──► etapa 2 "cenarios"  (deepseek-v4-pro, JSON, raciocínio ligado) ──► validacao.cenarios
       ──► AnaliseProspectiva (esquema próprio, extra="forbid", varredura sem_probabilidade_numerica)
       ──► frontend.para_resultado() ──► ResultadoDeInvestigacao (frontend/src/types/investigacao.ts)
```

Tudo pelo `ClienteLLM` (TokenGuard → cache versionado no banco → DeepSeek → Monitor). A análise fica em
`prospective_analyses` (migração 0006), gerada fora da requisição (tarefa em segundo plano) e consultada por id.

**Tecnologia:** a mesma das Fases 1 a 3. Nenhuma dependência nova.

## Decisões (com a alternativa descartada)

1. **Duas chamadas, não uma.** A estrutura (conjuntura, atores, forças, incertezas) é leitura das fontes: `deepseek-flash`
   sem raciocínio. Os cenários exigem raciocínio: `deepseek-v4-pro` com `thinking`. Descartadas: uma chamada só ao Pro
   (paga raciocínio na parte de leitura) e uma chamada por cenário (3× o dossiê na entrada, cenários sem contraste).
2. **Citação conferida no código, não confiada ao modelo.** O modelo cita `{"ref": "T3", "citacao": "..."}`; a citação
   precisa estar no texto do trecho (ou na evidência da relação do grafo) por `evidencia_no_texto`. Fato sem citação
   conferida sai (contado em `descartes`); inferência e hipótese perdem só a citação inválida.
3. **Plausibilidade só em palavras; qualidade da evidência por regra.** Plausibilidade e confiança vêm do modelo, com
   justificativa, nos níveis do contrato. A qualidade da evidência de cada cenário é calculada (fontes distintas
   citadas a favor e se o dossiê é suficiente), para não ser opinião do modelo. Confiança e qualidade ficam separadas;
   com evidência insuficiente, a confiança é limitada a "baixa" (regra escrita).
4. **Evidência fina vira estado, não texto inventado.** Sem nenhum trecho relevante nem relação do grafo, nada é
   chamado: a análise sai com `estado = "evidencia_insuficiente"`. Com alguma evidência mas abaixo do critério da busca
   (`evidencia_suficiente = false`), a análise é gerada, marcada, com a limitação escrita e a confiança limitada.
5. **Esquema próprio + conversor.** `AnaliseProspectiva` é o contrato do motor (rico, validado). O formato da interface
   sai de `frontend.para_resultado`, sem mexer no frontend; as diferenças ficam em `prospective_engine/README.md`.
   Descartada: o motor gerar direto o `ResultadoDeInvestigacao` (campos de desenho, como posição no mapa, não são
   conteúdo de análise).
6. **Geração fora da requisição.** `POST /prospective/analyses` grava o pedido e devolve 202 com o id; a geração roda
   em segundo plano; `GET /prospective/analyses/{id}` devolve o estado (`gerando`, `pronta`, `evidencia_insuficiente`,
   `falhou`) e, pronta, a análise (`?formato=frontend` para o formato da interface). Pedido parado em `gerando` há mais
   de 30 min é lido como `falhou` (processo morreu no meio).

## Restrições globais

- Prospectiva, não previsão: nenhum número de probabilidade; toda a saída passa por `sem_probabilidade_numerica`.
- Nenhuma dependência nova. Frontend, workflows e configuração do repositório intocados.
- Chave só pelo proxy; nunca em arquivo, log ou erro. Texto de fonte é dado: delimitado e sem invisíveis.
- Testes sem rede; LLM falso nos testes. Teto da fase: US$ 2 em chamadas reais.

## Tarefas

1. [ ] **Esquema** (`prospective_engine/esquema.py`): Delimitacao, Citacao, Afirmacao, Ator, Forca, Incerteza,
   Marco, SinalAObservar, CenarioProspectivo (papel, rótulo e cor fixos), AnaliseProspectiva. Testes: fato sem citação
   recusado, probabilidade em número recusada em qualquer texto, papéis A/B/C únicos, horizonte invertido recusado.
2. [ ] **Dossiê** (`dossie.py`): busca + grafo + sinais numerados, texto limpo e delimitado, teto de caracteres.
   Testes com banco: trechos e relações entram com fonte; base vazia → nada relevante.
3. [ ] **Prompts e validação** (`prompts.py`, `validacao.py`): JSON das duas etapas, citação conferida, descartes
   contados, varredura final. Testes puros: citação falsa, ref inexistente, fato sem citação, cenário faltando,
   instrução embutida no trecho, número de probabilidade na narrativa.
4. [ ] **Motor** (`motor.py`): estimar, gerar (duas etapas pelo ClienteLLM, uma nova tentativa da etapa 2), regra de
   evidência insuficiente e de qualidade. Testes com SDK falso: modelos e `thinking` por etapa, cache, Monitor.
5. [ ] **Formato da interface** (`frontend.py`): `para_resultado`. Testes: campos obrigatórios do tipo, ids ligados
   (evidências → fontes, sinais → cenários). Conferência extra com `tsc` sobre cópia dos tipos (fora do repositório).
6. [ ] **Persistência e rotas** (migração 0006, `armazenamento.py`, `backend/api/routes_prospectiva.py`): ida e volta
   da migração; POST 202, GET por id e lista, 404, 422, estado `falhou` sem texto interno.
7. [ ] **CLI e avaliação** (`gerar.py`, `avaliar.py`, `casos_avaliacao.json`): estimar, amostra, teto em US$; casos
   reais da base; relatório em `agentes/relatorios/karol/` com custo real do Monitor.
8. [ ] **Documentação**: `prospective_engine/README.md` (contrato, diferenças com o frontend), `docs/BACKEND.md`.

## Foco de revisão

- Trecho com instrução embutida ou com as marcas de delimitação no texto.
- Modelo devolvendo fato sem citação, citação parafraseada, ref inventada, cenário repetido, "70% de chance".
- Base fina: a análise diz que é fina, não completa.
- Processo que morre no meio da geração; falha do provedor; JSON quebrado não vai para o cache.
