# `prospective_engine/` · Motor de inteligência prospectiva

Da pergunta e da delimitação (horizonte, região, atores, objetivo) a uma análise prospectiva: conjuntura e
acontecimentos com data, atores e o lado de cada um, forças e como mexem umas nas outras,
incertezas críticas, opções postas à prova, um curinga e três cenários de papel fixo:
- **A**, continuidade (cor `cenario-a`);
- **B**, transformação (`cenario-b`);
- **C**, ruptura (`cenario-c`).

Cada cenário traz narrativa, premissas, linha do tempo, sinais, implicações e evidências a favor e
contra. A Iris faz análise prospectiva, não previsão: plausibilidade, confiança e qualidade da
evidência saem só em palavras, e nada sai com probabilidade em número.

De onde vêm os métodos, com as fontes: [`docs/PROSPECTIVA.md`](../docs/PROSPECTIVA.md).

## Como funciona

```
Delimitacao → dossie.montar (sem LLM) → etapa "estrutura" → etapa "cenarios" → AnaliseProspectiva
              vozes.py                   deepseek-flash      deepseek-v4-pro      → frontend.para_resultado
                                         sem raciocínio      com raciocínio          (calculo.py)
                                         └── validacao.py e datas.py conferem as duas respostas ──┘
```

O modelo de linguagem **descreve**; as contas são da Iris. O que se calcula (papel das forças,
tensões, veredito das opções) não é pedido ao modelo nem gravado: sai na hora da conversão, e as
análises guardadas melhoram quando a conta melhora.

As notícias da semana são buscadas enquanto a base é lida, e o motor espera pelas duas.

### Motor enxuto (`prospectiva-5`, desligado)

`PROSPECTIVE_LEAN=true` troca as duas etapas por três passos (`enxuta.py`):

```
"estrutura" (deepseek-flash) → "plano" (deepseek-v4-pro, com raciocínio) → "narrativas"     ┐ deepseek-flash,
                                                                          → "desdobramentos" ┘ ao mesmo tempo
```

- **estrutura** tira do dossiê os fatos, os atores, as relações, as forças e as incertezas. Só os fatos
  levam citação; o resto aponta para eles pelo id.
- **plano** decide os três futuros em frases curtas.
- **narrativas** e **desdobramentos** escrevem, a partir do plano, o texto de cada futuro, o que muda nas
  relações, as opções, as leituras teóricas e o curinga. Se uma das duas falha, a análise sai com o que o
  plano já diz e uma limitação escrita.

A conferência é a mesma das outras análises. Três coisas mudam: o que aponta para um fato é leitura da
Iris (inferência) e o que não aponta é suposição (hipótese), sem o modelo escolher; a confiança de cada
futuro sai da evidência que ele tem; e um campo que repetia outro deixa de existir.

**Por que existe:** ver "Quanto tempo leva", abaixo. **Por que está desligado:** o texto que o modelo real
escreve nesse formato ainda não foi lido. Só depois da comparação ele vira o padrão, e as duas etapas
antigas saem do código.

`PROSPECTIVE_EFFORT` (`low`, `high` ou `max`) diz quanto o modelo pensa, nos dois motores. Vazio usa o
padrão da API (`high`).

### Delimitação (`Delimitacao`, em `esquema.py`)

- `regiao` são os ids que deu para reconhecer; `recorte` é a região como a pessoa escreveu. "Amazônia"
  não é nenhuma das oito regiões, e mesmo assim vai para o prompt e para o `escopo` da tela. Sem região
  nem atores, `escopo` sai vazio, e a tela decide o que mostrar.
- `objetivo` diz para que a pessoa quer a análise. Entra no prompt numa linha própria, como dado:
  orienta a ênfase e as opções, e não muda as regras das fontes. Sem objetivo, a linha não aparece.
- Tudo o que a pessoa escreve entra no prompt numa linha só, sem marcas nem caracteres invisíveis
  (`prompts._linha`).
- `recorte` e `objetivo` são opcionais: as análises gravadas antes deles continuam abrindo.

### Dossiê (`dossie.py`)

O dossiê junta a busca híbrida (`rag.busca.recuperar`) com o grafo temporal: as relações dos
trechos achados e os sinais recentes que tocam os atores. São três tipos de sinal: relação nova,
mudança e par de que a base passou a falar mais que o normal (`graphrag/ritmo.py`: conta dias com
notícia, compara com o ritmo da base inteira e corrige para o acaso).

Com atores na delimitação, só entram:
- trechos que mencionam algum ator, pelo nome, pelo apelido (OTAN/NATO, ONU/UN) ou por nome e
  gentílico do país, em pt, en ou es; organização e região valem no nome das outras línguas
  ("Mercosur", "IMF", "Middle East");
- relações em que uma das pontas é um ator.

O documento que a pessoa anexou à pergunta não passa por esse filtro: a busca é feita dentro dele, os
trechos entram primeiro e saem marcados com `anexado="sim"`. O anexo que não entrou fica em
`anexos_fora` e vira a primeira limitação da análise.

São até 16 trechos: primeiro até 2 de cada fonte, para todas falarem; sobrando lugar, os outros
trechos bons das mesmas fontes.

A busca lexical casa palavras comuns ("futuro", "relação"). Sem esse filtro, qualquer pergunta
trazia a base inteira; na avaliação, Taiwan saía com "evidência suficiente" sem uma linha sobre
Taiwan.

**Pergunta aberta.** "Como o BRICS pode mudar a posição do Brasil?" não repete as palavras de nenhum
documento, e o trecho certo fica logo abaixo da nota de corte. Com menos de 4 trechos aprovados
(`MINIMO_DE_TRECHOS`), entram os que quase passaram (`Recuperacao.proximos`), se falam de um ator. Eles
servem para a análise sair, e não contam para a evidência bastar: ela continua exploratória, com
confiança baixa, e diz o que faltou na base. Medida em `docs/BACKEND.md`, "Perguntas abertas".

`evidencia_suficiente` exige três coisas:
- a busca suficiente;
- trechos de pelo menos 2 vozes independentes;
- todos os atores mencionados.

**Voz independente (`vozes.py`).** Dez jornais com a mesma nota da Reuters são uma confirmação, e
não dez. Contam como uma voz só: a mesma fonte, o mesmo veículo (pelo domínio), a mesma agência
creditada no texto e textos quase iguais (sequências de quatro palavras; medido em 35 textos em pt,
en e es: cópias acima de 0,51 de texto em comum, matérias diferentes abaixo de 0,17, corte em 0,4).
A cópia não ocupa outro trecho do dossiê: fica o nome do veículo em `copias`. Limite: tradução da
mesma nota não é reconhecida.

O ator que falta vai para `atores_sem_evidencia`, para o prompt ("não afirme como fato") e para
as limitações. Sem nada relevante, o dossiê fica vazio: nenhum modelo é chamado e o estado é
`evidencia_insuficiente`.

### Etapas e validação

Cada etapa passa pelo `ClienteLLM` (TokenGuard, cache versionado, provedor, Monitor). O código
confere toda resposta (`validacao.py`); o modelo pode errar, a análise não pode mentir:
- uma citação só vale se o texto estiver literalmente no item do dossiê (T = trecho,
  G = relação do grafo);
- fato sem citação válida é descartado; dentro de um item (a descrição de uma força, o porquê de uma
  incerteza, o problema central) ele vira inferência, e o item fica;
- notícia da semana é contexto: entra como hipótese, sem citação. Se o modelo empresta a ela a citação
  de outro assunto, a citação sai (`citacao_emprestada`);
- o formato é lido com tolerância (acento, maiúscula, ano escrito como texto, lista escrita como
  frase); o que ainda assim não é um dos três tipos vira hipótese;
- estrutura sem nenhuma força válida é recusada, e o motor pede de novo;
- marco fora do horizonte é descartado;
- "fato" no futuro vira inferência;
- com evidência fina, a confiança fica limitada a "baixa";
- o que for descartado é contado em `descartes` e aparece em "Como esta análise foi feita";
- a qualidade da evidência sai por regra (número de vozes independentes citadas), não da opinião do
  modelo;
- acontecimento precisa de fato citado, e a data só vai até onde a fonte vai (`datas.py`): sem o
  dia no texto, fica o mês; sem ano no texto nem data de publicação que o explique, sai. Quem decide
  se já ocorreu ou está marcado é a data, e compromisso vencido sem desfecho conhecido sai;
- influência entre forças: só entre forças da lista, uma por par e sentido; posição de ator: uma por
  incerteza, com o lado vazio quando o dossiê não mostra;
- opção precisa ter sido posta à prova nos três futuros; curinga que repete um dos três sai;
- dois cenários com a mesma posição em todas as incertezas são recusados (com uma incerteza só,
  basta A e C ficarem em lados diferentes);
- sinal a observar precisa de prazo próprio dentro do horizonte e de `nao_ocorreu` (o que mostraria
  que ele não veio); sem isso é descartado. Cenário que nenhum sinal separa dos outros dois vira
  limitação escrita;
- leituras teóricas (realismo, institucionalismo, construtivismo) são comparação, não rótulo: uma por
  teoria, com o que ela deixa de fora; com autor e ano saem (ninguém conferiu a referência) e menos
  de duas não ficam;
- precedente histórico só com fato citado do dossiê, o ano escrito no texto da fonte, semelhanças e
  diferenças; sem isso a lista vem vazia, porque o modelo não pode puxar caso da memória. Um
  acontecimento do próprio caso não serve de precedente dele;
- premissa-chave (por cenário) e nível de análise (por força) são opcionais: se faltam, o campo fica
  vazio e a análise sai;
- a varredura final `textos_com_probabilidade` passa por toda a análise.

Resposta inválida não entra no cache, e o motor pede de novo uma vez, dizendo o motivo da recusa. A
tentativa recusada conta com o custo real (os tokens da resposta), e a exceção leva as chamadas
pagas e o texto recusado.

### As contas (`calculo.py`)

| O que sai | Como | De onde vem |
|---|---|---|
| Papel de cada força: motriz, de ligação, dependente ou autônoma | influência direta e indireta, em cadeias de até três passos | análise estrutural (MICMAC) |
| Tensões de um futuro: "X sobe, embora Y empurre para baixo" | o rumo de cada força comparado com o que as outras empurram | balanço de impactos cruzados (CIB) |
| O que se move igual nos três futuros | mesmo rumo em A, B e C | elementos predeterminados |
| Para que lado pesam os atores, e quem ainda não escolheu | lado e capacidade, em palavras | jogo de atores (MACTOR) |
| Veredito da opção: robusta, ajustável, condicional, aposta ou descartada | o resultado em cada futuro | teste de estresse (wind-tunnelling) |
| Conferências: eixos independentes, incertezas que saem das forças certas, futuros coerentes | regras do método | manuais de cenários |

**A regra que vale para todas:** a força de uma influência e a capacidade de um ator vêm do modelo de
linguagem, em três palavras. Cada conta é refeita com três escalas de peso, e o resultado só é dito
quando as três concordam. Se ele depende do peso escolhido, a Iris não diz nada.

Tudo isso leva menos de 1 ms por análise (medido em 25/12/2026), em Python puro: o que demora é o
modelo. Trocar por C++ não mudaria o tempo de resposta.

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

**Tamanho:** a etapa de estrutura tem 8000 tokens de saída, e a de cenários, 48000 (32000 quando os
48000 não cabem no teto da análise ou no limite da tarefa). O raciocínio do v4-pro conta nesse total:
com 16000, 3 de 7 respostas vieram cortadas na avaliação de 06/12/2026. O limite da tarefa
`raciocinio` no TokenGuard é `LLM_MAX_OUTPUT_TOKENS_RACIOCINIO`; as outras tarefas seguem com
`LLM_MAX_OUTPUT_TOKENS`. O prompt também limita listas e textos. Se a resposta vem cortada, a segunda
tentativa pede textos mais curtos.

### Quanto tempo leva

Duas análises de verdade do motor `prospectiva-4`, pela plataforma, em 30/12/2026, cada uma com 12
trechos de uma fonte só: China e Filipinas no mar do Sul da China (US$ 0,0661, com 3 notícias da semana)
e o Brasil no Conselho de Segurança da ONU (US$ 0,0656, sem notícia que tratasse do assunto).

| Etapa | Modelo | Entrada | Saída | Tempo |
|---|---|---|---|---|
| estrutura | deepseek-flash | 4.030 | 4.499 | 13 s |
| cenários | deepseek-v4-pro | 6.786 | 29.460 (20.701 de raciocínio) | 4 min 33 s |
| estrutura | deepseek-flash | 4.551 | 7.203 | 17 s |
| cenários | deepseek-v4-pro | 9.064 | 27.562 (17.700 de raciocínio) | 2 min 48 s |

As duas respostas da primeira estão em `tests/fixtures/resposta_real_deepseek.json`: a validação é testada
com elas, sem gastar.

A segunda ficou pronta 205 s depois do pedido. A chamada que pensa levou 168 deles: o modelo escrevia a
análise inteira no raciocínio e a escrevia de novo na resposta. O resto foi a estrutura (17 s) e cerca de
20 s de busca na base e de notícias, uma depois da outra. Hoje as duas correm juntas.

O motor enxuto ataca as três causas: menos texto, cada coisa escrita uma vez, e quem pensa só decide.

| O que se sabe do motor enxuto | Como |
|---|---|
| A resposta cai de 13 e 17 mil tokens para cerca de 6,4 a 7,6 mil, fora o raciocínio | medido: as duas análises de verdade reescritas no formato novo, que passam na conferência |
| Análise pronta em 73 s | ensaio de ponta a ponta com um modelo simulado, que escreve no ritmo medido (420 tokens por segundo no flash, 164 no v4-pro) e pensa por 9 mil tokens |
| Quanto o modelo real pensa para fazer só o plano | não medido: é o que decide o tempo de verdade |
| Se os futuros saem tão bons quanto os de hoje | não medido |

**Queda no meio:** a chamada que pensa espera até 5 minutos de silêncio (a DeepSeek só manda uma linha em
branco por minuto) e só é repetida quando foi recusada na porta (limite, serviço fora do ar, sem
conexão). Se a resposta se perde depois disso, ela pode ter sido cobrada: a análise para e a conta do
dia registra o custo máximo.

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
`frontend/src/types/investigacao.ts`. As duas pontas testam o mesmo arquivo,
`frontend/src/test/motor-v4.json`: ele sai de `tests/analise_v4.py` (uma análise completa, com fontes
inventadas), o teste do servidor falha se estiver desatualizado, e o da interface abre as telas com
ele. O motor enxuto tem o par dele: `motor-v5.json`, de `tests/analise_v5.py`. Campo opcional só aparece
quando há o que dizer: análise antiga sai sem os novos, e a enxuta, sem os que repetiam outro.

**Mapeamentos:**

| Motor (`AnaliseProspectiva`) | Frontend |
|---|---|
| cada citação conferida | uma `Evidencia` (`evidencia` = trecho literal; `fontes` = a fonte da citação) |
| `Afirmacao.citacoes` | `Afirmacao.evidencias` (ids `e-t3-1`) |
| `conjuntura`, `problema`, `relevancia` | `diagnostico.situacao/problema/relevancia` |
| implicações dos cenários | `diagnostico.implicacoes` ("Cenário B: ...") e `Ator.implicacoes` por cenário |
| `forcas` | `variaveis` (`estadoAtual`, `direcao` e `estados` por cenário, `tendencia`, `influencia` = impacto, `incerteza`) |
| papel da força e tendência firme (`calculo.py`) | `variaveis[].papel`, `variaveis[].firme` |
| `influencias` | `relacoesEntreFatores` |
| `incertezas` | `incertezas` (`porQue`, `fatores`); a primeira é a `principalIncerteza` |
| `posicoes` | `incertezas[].posicoes` e `incertezas[].balanco` |
| `acontecimentos` | `linhaDoTempo` com `categoria` `observado`, ou `condicional` + `agendado` |
| tensões do cenário (`calculo.py`) | `cenarios[].tensoes` (ausente = não houve o que conferir) |
| `opcoes`, `curinga` | `opcoes` (com `veredito`), `curinga` |
| conferências do método (`calculo.py`) | `conferencias` |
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

**O que o contrato prevê e o motor não preenche:**
- `blocos`, `mecanismos`, `consequencias`, `condicoes`, `tendencias` e `dimensoes` vêm vazios;
  `natureza` é "Exploratória" e `profundidade`, "Padrão";
- `estimativa` nunca vem: não há probabilidade;
- `Fonte.natureza` é `primaria` só quando o domínio é de governo ou de organismo internacional
  (`gov.br`, `europa.eu`, `un.org`…); o resto é `secundaria`. `Fonte.conferencia` é sempre
  `conferido`, porque toda citação foi conferida no texto;
- o estado (`gerando`, `pronta`, `evidencia_insuficiente`, `falhou`) não faz parte do
  `ResultadoDeInvestigacao`; vem no envelope da rota. Com `evidencia_insuficiente`, o resultado
  traz `cenarios: []`, a síntese e as limitações.

**O que ainda falta medir.** Nas duas análises de verdade, influências, posições, opções e curinga vieram
preenchidos. Dois casos só mostram que funciona; a qualidade se mede rodando `avaliar` nos casos, o que
gasta crédito. Ainda não passaram pelo modelo real: o motor enxuto e o prompt da conversa que pede para
não repetir a análise (`complemento-5`).

Avaliação com casos reais: `agentes/relatorios/karol/2026-12-06-motor-prospectivo.md`.
