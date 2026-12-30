# Prospectiva na Iris: o método e de onde ele vem

Estudo de 25/12/2026. Diz o que a análise prospectiva pede em Relações Internacionais (RI), o que a
Iris faz com cada pedido, o que ficou de fora e por quê. As fontes estão no fim.

## Em resumo

1. **Prospectiva não é previsão.** Previsão pergunta "vai acontecer?". Prospectiva pergunta "que
   futuros são possíveis, o que decide entre eles e como saber para qual estamos indo?".
2. **O modelo de linguagem descreve; a Iris confere e calcula.** Citação, data, contagem de fontes,
   papel das forças, coerência dos futuros e veredito das opções saem do código.
3. **Palavras, e não números.** Sem probabilidade em porcentagem. Quando uma conta depende do peso que
   alguém escolheu, a Iris não diz nada.
4. **O futuro termina em decisão.** Um trio de cenários sem opções é uma boa leitura e para por aí. A
   Iris passou a testar as opções nos três futuros.

## O caminho de uma análise

| Passo do método | O que a literatura pede | Na Iris |
|---|---|---|
| Delimitar | pergunta, horizonte, região e atores antes de qualquer cenário | `Delimitacao`: pergunta, horizonte, região (inclusive a que a pessoa escreveu), atores e o objetivo de quem pergunta; a pergunta com porcentagem é recusada |
| Varrer o horizonte | tendências, sinais e constantes, com fonte [1, 2] | dossiê: busca, grafo, relações novas, mudanças e pares de que se passou a falar mais. Notícias da semana, da imprensa, de órgãos oficiais e de centros de análise, entram como contexto e não valem como citação; se nenhuma chega, os limites da análise dizem por quê |
| Situar no tempo | fatos com data separados do que se espera | acontecimentos com data conferida na fonte (`datas.py`) |
| Mapear as forças | importância e certeza de cada uma [1] | impacto e incerteza em palavras |
| Ver como as forças se mexem | quem move quem, direta e indiretamente [3] | influências entre forças e papel de cada uma |
| Separar o que já está dado | o que é igual em todos os futuros não pode separar cenários [4] | tendência firme: mesmo rumo em A, B e C |
| Escolher as incertezas críticas | muito importantes, muito incertas e independentes entre si [1, 4] | duas ou três, ligadas às forças de onde saem; a conferência diz se uma decide a outra |
| Ouvir os atores | intenção **e** capacidade [2] | o lado de cada ator em cada incerteza, com a capacidade ao lado e o vazio dito |
| Escrever os futuros | poucos, bem diferentes, coerentes por dentro [4, 5] | A continuidade, B transformação, C ruptura; dois futuros iguais são recusados; as tensões de cada um aparecem |
| Vigiar | indicadores separados para cada futuro [6, 7] | sinais com prazo e com o que mostraria que não veio |
| Pensar no improvável | baixo indício e alto impacto [2, 6] | um curinga, fora dos três futuros e sem palpite de chance |
| Testar decisões | cada opção em cada futuro: robusta, supérflua ou a mudar [1, 2] | `opcoes` com veredito calculado |
| Discordar | outra leitura, separada da primeira [6] | leituras teóricas e, se ligado, o analista rival |

## O que a Iris calcula

**Papel das forças.** Uma força que move as outras e pouco se deixa mover é **motriz**; a que move e é
movida é **de ligação**; a que só é movida é **dependente**; a que fica à margem é **autônoma**. A
conta soma influência direta e indireta, em cadeias de até três passos, na linha do MICMAC [3].

**Tensões de um futuro.** Se o futuro diz que uma força sobe, mas tudo que age sobre ela a empurra para
baixo, há algo a explicar. A ideia é a do balanço de impactos cruzados [5]. A Iris não descarta o
futuro: ela mostra a tensão, porque a ruptura vive de contrariar a corrente.

**Veredito da opção.** Funciona nos três: **robusta**. Funciona ou pede ajuste: **ajustável**. Funciona
em uns e falha em outros: **condicional**. Só funciona em um: **aposta**. Não funciona em nenhum:
**descartada**.

**Voz independente.** Dez jornais com o mesmo despacho são uma confirmação. Textos quase iguais são
reconhecidos pela sobreposição de sequências de palavras [8] e pela agência creditada.

**Sinal fraco.** A ideia de responder a sinais antes que fiquem óbvios é antiga em estratégia [9], e a
de achá-los contando palavras em notícias também tem estrada [10]. A Iris conta dias com notícia de
cada par de atores, compara com o ritmo da base e corrige para o acaso [11], porque entre milhares de
pares alguns sempre dobram sem motivo.

**A regra das três escalas.** "Fraca, média, forte" precisa virar número para somar. Cada conta é
refeita com três jogos de peso (iguais; 1, 2, 3; 1, 3, 9) e só vale se os três concordam.

## O que é próprio de Relações Internacionais

- **Nível de análise** em cada força: indivíduo, Estado ou sistema.
- **Leituras teóricas** (realismo, institucionalismo, construtivismo) do mesmo caso, com o que cada uma
  deixa de fora. São comparação: nenhuma é declarada certa.
- **Precedentes** só com fato citado e ano escrito na fonte, no que se parecem e no que não se parecem.
- **Continuidade desconfortável.** O futuro A não é o "bom", e os polos das incertezas não são bom e
  ruim. O manual britânico pede o mesmo: não dar nome bonito ao cenário de que se gosta [1].
- **A área ainda usa pouco.** No Brasil, os estudos de cenários em RI se concentram no Sul e no Sudeste,
  e o ensino da técnica "ainda é tímido" [12]. Fora daqui, há quem defenda os cenários em RI como método
  complementar, "disciplinado e criativo" [13].

## O FutuRI Lab

O [FutuRI Lab](https://futurilab.fecap.br/) é um projeto de extensão do curso de RI da FECAP: um
observatório de futuros, com ciclos de dois a três meses, chamadas temáticas e trabalhos de estudantes
validados por docentes. Publica policy briefs, dossiês e boletins de conjuntura, e pede uso ético e
transparente de IA. O site não descreve um método formal de cenários.

O que isso pede da Iris:

| O que o Lab faz | Como a Iris ajuda |
|---|---|
| Policy brief com problema, opções e recomendações | a exportação já traz as seções; agora as **opções** chegam testadas nos três futuros |
| Horizontes de cinco a dez anos | horizonte livre, com marcos e sinais datados dentro dele |
| Contrafactuais e pluralidade | três futuros, leituras teóricas, curinga e evidência contrária obrigatória |
| Referências em ABNT | lista pronta na exportação |
| Uso transparente de IA | "Como foi feita": o que foi citado, o que foi descartado e quais regras passaram ou não |
| Docente valida | tudo sai como proposta, com a fonte ao lado de cada fato |

A Iris não usa o nome, a marca nem as cores do Lab.

## O que ficou de fora, e por quê

- **Probabilidade em número.** Só faz sentido com como conferir depois, e a base é pequena. O custo é
  não medir a própria calibração; os sinais com prazo compensam em parte.
- **Matriz de hipóteses concorrentes (ACH) como selo de rigor.** O efeito contra o viés é misto nos
  estudos.
- **MACTOR completo.** A versão cheia pede matrizes de influência entre todos os atores e objetivos.
  Preenchidas por um modelo de linguagem, dariam falsa precisão. Ficou o essencial: lado e capacidade.
- **Agentes de IA debatendo entre si.** Mais custo, sem prova de ganho aqui.
- **C++ no motor.** As contas levam menos de 1 ms por análise, e a consulta à base, que era a parte
  lenta, caiu para menos de 1 ms com vetores. O que demora é o modelo de linguagem.

## Limites

- Influência, capacidade e resultado das opções são julgamentos do modelo. A Iris confere se são
  coerentes; se são verdadeiros, quem diz é quem lê.
- As conferências do método medem forma. Um futuro pode passar em todas e ser raso.
- Falta rodar os casos de avaliação com o modelo real (gasta crédito) e pedir a leitura às cegas de
  alguém de RI: qual versão ajuda mais a pensar?

## Fontes

1. Government Office for Science, Reino Unido. [The Futures Toolkit](https://www.gov.uk/government/publications/futures-toolkit-for-policy-makers-and-analysts/the-futures-toolkit-html), 2024.
2. Daniel e Ditrych. [Foresight in a state of war and geopolitical tensions: scenario-building methodology](https://re-engaging.eu/foresight-in-a-state-of-war-and-geopolitical-tensions-scenario-building-methodology/), RE-ENGAGE D5.2, 2024.
3. Godet e outros. [La caja de herramientas de la prospectiva estratégica](https://hal-lara.archives-ouvertes.fr/hal-02185401/document) (MICMAC e MACTOR).
4. Schwartz. *The Art of the Long View*, 1991. Consultado por resumo: [Mind Tools](https://www.mindtools.com/anntjcv/schwartzs-8-step-process/).
5. Weimer-Jehle. Cross-impact balances, *Technological Forecasting and Social Change* 73, 334–361, 2006. Apresentação do método: [ZIRIUS, Universidade de Stuttgart](https://www.zirius.uni-stuttgart.de/en/cib-lab/) e [propriedades formais](https://arxiv.org/pdf/0912.5352).
6. CIA. [A Tradecraft Primer](https://www.cia.gov/resources/csi/static/955180a45afe3f5013772c313b16face/Tradecraft-Primer-apr09.pdf), 2009.
7. Martín. [Scenario analysis in Europe's southern neighbourhood](https://media.realinstitutoelcano.org/wp-content/uploads/2021/10/ari133-2020-martin-scenario-analysis-in-europes-southern-neighbourhood-modern-crystal-ball-for-policy-makers.pdf), Real Instituto Elcano, ARI 133/2020.
8. Broder. [On the resemblance and containment of documents](https://www.cs.princeton.edu/courses/archive/spring13/cos598C/broder97resemblance.pdf), 1997.
9. Ansoff. [Managing Strategic Surprise by Response to Weak Signals](https://cmr.berkeley.edu/1975/02/18-2-managing-strategic-surprise-by-response-to-weak-signals), *California Management Review* 18(2), 1975.
10. Yoon. Detecting weak signals for long-term business opportunities using text mining of web news, *Expert Systems with Applications* 39, 12543–12550, 2012. Citado por referência, sem leitura do texto.
11. Benjamini e Hochberg. [Controlling the False Discovery Rate](https://cris.tau.ac.il/en/publications/controlling-the-false-discovery-rate-a-practical-and-powerful-app-2/), *Journal of the Royal Statistical Society B* 57(1), 289–300, 1995.
12. Oliveira. [A Análise de Conjuntura: mapeamento de construção de cenários em Relações Internacionais no Brasil](https://seer.ufrgs.br/RevistaPerspectiva/article/download/85678/52342), *Revista Perspectiva*, 2019.
13. Sus e Hadeed. [Resumo no repositório do EUI](https://cadmus.eui.eu/handle/1814/70697), 2020.

Também consultados: [Barma, Oxford University Press, 2016](https://blog.oup.com/2016/08/scenario-analysis-politics/), [Ipea, Brasil 2035](https://repositorio.ipea.gov.br/bitstream/11058/7910/1/Brasil%202035_cen%c3%a1rios%20para%20o%20desenvolvimento.PDF) e as páginas públicas do FutuRI Lab.
