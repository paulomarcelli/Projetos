# `prospective_engine/` · Motor de inteligência prospectiva (Fase 4)

Da pergunta e da delimitação (horizonte, região, atores) a uma análise prospectiva: conjuntura,
atores, forças e tendências, incertezas críticas e três cenários de papel fixo:
- **A**, continuidade (cor `cenario-a`);
- **B**, transformação (`cenario-b`);
- **C**, ruptura (`cenario-c`).

Cada cenário traz narrativa, premissas, linha do tempo, sinais, implicações e evidências a favor e
contra. A Iris faz análise prospectiva, não previsão: plausibilidade, confiança e qualidade da
evidência saem só em palavras, e nada sai com probabilidade em número.

## Como funciona

```
Delimitacao → dossie.montar (sem LLM) → etapa "estrutura" → etapa "cenarios" → AnaliseProspectiva
                                         deepseek-flash      deepseek-v4-pro      → frontend.para_resultado
                                         sem raciocínio      com raciocínio
```

### Dossiê (`dossie.py`)

O dossiê junta a busca híbrida (`rag.busca.recuperar`) com o grafo temporal: as relações dos
trechos achados e os sinais recentes (relação nova, mudança) que tocam os atores.

Com atores na delimitação, só entram:
- trechos que mencionam algum ator, pelo nome, pelo apelido (OTAN/NATO, ONU/UN) ou por nome e
  gentílico do país, em pt, en ou es;
- relações em que uma das pontas é um ator.

A busca lexical casa palavras comuns ("futuro", "relação"). Sem esse filtro, qualquer pergunta
trazia a base inteira; na avaliação, Taiwan saía com "evidência suficiente" sem uma linha sobre
Taiwan.

`evidencia_suficiente` exige três coisas:
- a busca suficiente;
- trechos de pelo menos 2 fontes;
- todos os atores mencionados.

O ator que falta vai para `atores_sem_evidencia`, para o prompt ("não afirme como fato") e para
as limitações. Sem nada relevante, o dossiê fica vazio: nenhum modelo é chamado e o estado é
`evidencia_insuficiente`.

### Etapas e validação

Cada etapa passa pelo `ClienteLLM` (TokenGuard, cache versionado, provedor, Monitor). O código
confere toda resposta (`validacao.py`); o modelo pode errar, a análise não pode mentir:
- uma citação só vale se o texto estiver literalmente no item do dossiê (T = trecho,
  G = relação do grafo);
- fato sem citação válida é descartado;
- marco fora do horizonte é descartado;
- "fato" no futuro vira inferência;
- com evidência fina, a confiança fica limitada a "baixa";
- o que for descartado é contado em `descartes` e aparece em "Como esta análise foi feita";
- a qualidade da evidência sai por regra (número de VEÍCULOS distintos citados: três matérias do
  mesmo jornal contam como um), não da opinião do modelo;
- dois cenários com a mesma posição em todas as incertezas são recusados (com uma incerteza só,
  basta A e C ficarem em lados diferentes);
- sinal a observar precisa de prazo próprio dentro do horizonte e de `nao_ocorreu` (o que mostraria
  que ele não veio); sem isso é descartado. Cenário que nenhum sinal separa dos outros dois vira
  limitação escrita;
- leituras teóricas (realismo, institucionalismo, construtivismo) são comparação, não rótulo: uma por
  teoria, com o que ela deixa de fora; com autor e ano saem (ninguém conferiu a referência) e menos
  de duas não ficam;
- precedente histórico só com fato citado do dossiê, o ano escrito no texto da fonte, semelhanças e
  diferenças; sem isso a lista vem vazia, porque o modelo não pode puxar caso da memória;
- premissa-chave (por cenário) e nível de análise (por força) são opcionais: se faltam, o campo fica
  vazio e a análise sai;
- a varredura final `textos_com_probabilidade` passa por toda a análise.

Resposta inválida não entra no cache, e o motor pede de novo uma vez, dizendo o motivo da recusa. A tentativa recusada conta
com o custo real (os tokens da resposta), e a exceção leva as chamadas pagas e o texto recusado.

**Teto por análise:** antes de cada etapa, o custo máximo (preço de pico, saída máxima) precisa
caber no teto (`PROSPECTIVE_MAX_USD`, padrão US$ 0,25).

**Segunda leitura (analista rival), opcional e desligada** (`PROSPECTIVE_RIVAL=true` liga no servidor;
`--rival` no `gerar` e no `avaliar`):

1. "rival" (raciocínio): recebe só o pedido e o dossiê, nunca a primeira análise nem a estrutura. Traz
   uma incerteza central e até 3 futuros, cada um com citação conferida a favor e contra;
2. "comparacao" (sem raciocínio): recebe as duas leituras e diz o que coincide e o que muda. Dizer
   que uma é melhor ou mais provável recusa a resposta.

Usa o mesmo teto da análise e nunca a derruba: se falha ou não cabe, a limitação diz por quê. Se só a
comparação falha, a leitura aparece sem conclusão. É o mesmo modelo nas duas: os erros podem ser os
mesmos, e concordância não é confirmação. Antes de ligar para todos, rodar `avaliar --rival` nos casos
e ler, uma a uma, as divergências (`rival` em cada resultado): elas ajudam ou só diferem?

**Tamanho:** a etapa de cenários tem 32000 tokens de saída. O raciocínio do v4-pro conta
nesse total: com 16000, 3 de 7 respostas vieram cortadas na avaliação real. É o teto da tarefa
`raciocinio` no TokenGuard (`LLM_MAX_OUTPUT_TOKENS_RACIOCINIO`); as outras tarefas seguem com
`LLM_MAX_OUTPUT_TOKENS`. O prompt também limita listas e textos.

## Uso

```bash
# API (gera em segundo plano)
curl -X POST localhost:8000/prospective/analyses -H 'content-type: application/json' -d '{
  "pergunta": "Como pode evoluir a guerra e a crise humanitária no Sudão?",
  "horizonte": {"inicio": 2027, "fim": 2028}, "regiao": ["africa"], "atores": ["Sudão", "ONU"]}'
# → 202 {"id": "...", "estado": "gerando", ...}
curl localhost:8000/prospective/analyses/<id>                    # AnaliseProspectiva
curl 'localhost:8000/prospective/analyses/<id>?formato=frontend'  # ResultadoDeInvestigacao

# Linha de comando
python -m prospective_engine.gerar --pergunta "..." --inicio 2027 --fim 2030 --ator Sudão --estimar
python -m prospective_engine.avaliar --estimar          # casos de casos_avaliacao.json
python -m prospective_engine.avaliar --teto-usd 1 --saida /tmp/avaliacao
```

O contrato das rotas está em `docs/BACKEND.md` ("Motor prospectivo").

## Compatibilidade com o frontend (`frontend.py`)

`para_resultado(analise)` devolve exatamente o `ResultadoDeInvestigacao` de
`frontend/src/types/investigacao.ts`, sem mudar o frontend. A saída é conferida com `tsc --strict`
contra uma cópia dos tipos.

**Mapeamentos:**

| Motor (`AnaliseProspectiva`) | Frontend |
|---|---|
| cada citação conferida | uma `Evidencia` (`evidencia` = trecho literal; `fontes` = a fonte da citação) |
| `Afirmacao.citacoes` | `Afirmacao.evidencias` (ids `e-t3-1`) |
| `conjuntura`, `problema`, `relevancia` | `diagnostico.situacao/problema/relevancia` |
| implicações dos cenários | `diagnostico.implicacoes` ("Cenário B: ...") e `Ator.implicacoes` por cenário |
| `forcas` | `variaveis` (`estadoAtual`, `direcao` por cenário, `tendencia`) |
| `incertezas` | `incertezas` (`porQue`); a primeira é a `principalIncerteza` |
| `sinais` | `sinais` (`variavel` = força; `nao_ocorreu` = `naoOcorreu`) |
| `descartes` | `descartes` (motivo em palavras e quantidade) |
| `forcas[].nivel` | `variaveis[].nivel` |
| cenário: `premissa_chave` | `premissaChave` (`texto`, `seCair`) |
| `leitura_rival` | `leituraRival` (só com o rival ligado) |
| `leituras_teoricas`, `precedentes` | `leiturasTeoricas`, `precedentes` (só quando existem) |
| cenário: `narrativa` | `sintese`; `ideia`; `impacto` = a primeira implicação |
| cenário: `evidencias_a_favor/contra` | `favoraveis` / `contrarias` |
| cenário: `qualidade_das_evidencias`, `confianca_da_analise` | `limitacoes` do cenário, em texto |
| cenário: sinais que o enfraquecem | `revisao` |
| `linha_do_tempo` (inferência/hipótese) | `linhaDoTempo` com `categoria` `inferido`/`projetado` |
| `limitacoes` | `limitacoes` (tipo `limitacao`); a primeira vira `avisoDeContexto` |
| confiança dos cenários | `confianca` da análise = a menor das três |

**Diferenças (o que o contrato prevê e a versão 1 do motor não preenche):**
- `relacoes`, `blocos`, `mecanismos`, `consequencias`, `condicoes` e `tendencias` vêm vazios;
- `dimensoes` vem vazio; `natureza` é "Exploratória"; `profundidade` é "Padrão";
- `estimativa` nunca vem: não há probabilidade;
- `pos` e `posRetrato` são esquemáticas (atores num círculo, na ordem); `mapa`, `coord` e
  `notaNoMapa` não vêm;
- **lacuna do contrato:** `GrupoRegional` não tem África. Países africanos e atores sem país vão
  para `multilateral`. Proposta à Sofia: acrescentar `africa`;
- `Fonte.natureza` é sempre `secundaria`: a base não distingue fonte primária. `Fonte.conferencia`
  é sempre `conferido`, porque toda citação foi conferida no texto;
- o estado (`gerando`, `pronta`, `evidencia_insuficiente`, `falhou`) não faz parte do
  `ResultadoDeInvestigacao`; vem no envelope da rota. Com `evidencia_insuficiente`, o resultado
  traz `cenarios: []`, a síntese e as limitações.

Avaliação com casos reais: `agentes/relatorios/karol/2026-12-06-motor-prospectivo.md`.
