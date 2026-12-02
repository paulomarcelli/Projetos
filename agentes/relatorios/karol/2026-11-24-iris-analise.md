# Iris · Redesign da apresentação da análise prospectiva (24/11/2026)

Pedido do Paulo: transformar a página da investigação num painel de inteligência prospectiva em três camadas, com
indicadores de monitoramento, sem mexer no mapa, sem redesenhar a timeline e sem inventar dado analítico.

Skills da `superpowers` usadas: `writing-plans` (plano abaixo), `executing-plans` (uma tarefa por vez, conferindo),
`test-driven-development` (testes da nova estrutura escritos junto e rodados), `verification-before-completion`
(typecheck, testes e build rodados no fim, com a saída).

## 1. O que encontrei (análise antes de mudar código)

- **Como a análise é gerada.** Não é. O backend (`backend/`) só tem `/health` e `/documents`; o `prospective_engine/`
  é uma pasta com README ("ainda não implementado"); não há prompt de geração. O contrato da análise é o tipo
  `ResultadoDeInvestigacao` (`frontend/src/types/investigacao.ts`), que hoje só é preenchido pelo exemplo da prévia
  (`frontend/src/previa/investigacao-exemplo.ts`, modo `vite --mode previa`). Fora da prévia a página mostra o estado
  vazio honesto ("Investigação não encontrada").
- **Como é renderizada.** `pages/Analysis/PaginaAnalise.tsx` → `investigacao/ResultadoDaInvestigacao.tsx` (provedor
  de estado único `contexto.tsx`: seleção, cenário em vista, aba) → `CabecalhoDaInvestigacao` + `IndiceDaInvestigacao`
  (índice fixo, lê `secoes.ts`) + `AreaDeAnalise` (3 seções: Diagnóstico = manchete + parágrafo; Futuros = leque +
  cartões; Exploração = abas Mapa / Linha do tempo / Evidências) + `PainelContextual`. Comparação e Monitoramento
  estão prontos mas "em pausa" (fora da tela). Cada cenário abre `PaginaCenario` (Análise do Cenário).
- **Mapa e timeline.** `relations/MapaGeopolitico.tsx` (lê `selecao` e `vista` do contexto: selecionar um ator no
  contexto o destaca no mapa) e `timeline/AreaDaTimeline.tsx`. Os dois já compartilham o cenário em vista.
- **O que o contrato já traz** (e o exemplo preenche): pergunta, horizonte, manchete, síntese, aviso de contexto,
  incertezas críticas (com a principal), premissas, variáveis (estado atual + por que importa + direção por cenário),
  atores (papel, características, implicações por cenário), relações, cenários (ideia, impacto, condições, gatilhos,
  mecanismos, consequências, `estimativa?` opcional com método), sinais (nome, leitura, favorece/enfraquece, onde e
  quando acompanhar), evidências, fontes, limitações, métodos.
- **O que NÃO traz** (lacunas): grau de confiança da análise, conclusão principal como afirmação tipada, impacto
  geopolítico potencial, riscos e oportunidades (com beneficiados e prejudicados), relação entre os fatores,
  relevância de cada indicador, contexto histórico como texto próprio.
- **Ponto de atenção do design.** `--font-editorial` é usado também pelo mapa; trocar o token pela serifada mudaria o
  mapa. A Source Serif 4 não está instalada no projeto (só Inter e IBM Plex Mono).

## 2. Plano (tarefas numeradas)

1. Tokens: `--color-vinho` e `--color-vinho-suave` (escuro, claro e impressão) e `--font-serifa` (Source Serif 4 com
   reserva serifada), sem tocar em `--font-editorial` (o mapa usa).
2. Contrato: campos opcionais novos no tipo (`conclusaoPrincipal`, `impactoGeopolitico`, `confianca`, `riscos`,
   `oportunidades`, `relacoesEntreFatores`, `contextoHistorico`, `Sinal.relevancia`), sem mudar backend nem exemplo.
3. Peças: `CampoAusente` ("ainda não fornecido pela análise"), `CartaoEpistemico`, `Expansivel` (botão com
   `aria-expanded`, teclado nativo, movimento reduzido).
4. Seções novas em `secoes.ts`: 01 Visão executiva (camada 1) · 02 Análise estratégica (camada 2, blocos A–D) ·
   03 Indicadores de monitoramento · 04 Mapa e linha do tempo (a exploração atual, intacta) · 05 Evidências e
   aprofundamento (camada 3, recolhida).
5. Camada 1: cabeçalho com assinatura em vinho e título serifado; síntese serifada; quadro com conclusão, impacto,
   horizonte, confiança e principal incerteza; leitura rápida em quatro cartões epistêmicos montados das afirmações
   que já existem (o tipo vem da afirmação, nunca forçado).
6. Camada 2: A fatores (variáveis + incertezas, relação entre fatores como lacuna), B atores (papel, interesse,
   alianças e rivalidades em texto curto, "ver no mapa"), C cenários (o leque e os cartões atuais, com estado da
   probabilidade separado da confiança, condição necessária, consequência e comparação expansível), D riscos e
   oportunidades (interface pronta, estado de lacuna).
7. Indicadores: cada sinal com explicação, relevância (se vier), o que reforça e o que enfraquece, onde e quando.
8. Camada 3: contexto, premissas, incertezas e limitações, justificativas das projeções (mecanismos dos cenários) e
   evidências e fontes (leva à aba de evidências, sem duplicar).
9. Ouro fora das telas tocadas (numeral de seção em vinho; seção atual do índice em ciano).
10. Testes atualizados e novos; typecheck, testes e build; capturas em 390, 768 e 1280.

## 3. O que foi feito

Página `/app/investigacoes/:id`, de cima para baixo:

- **Cabeçalho:** fio de 40 × 3 px e marcador de 3 × 14 px em vinho, selo "Iris · Investigação prospectiva" em vinho,
  pergunta em serifada.
- **01 · Visão executiva (camada 1, sempre visível):** manchete e síntese na serifada (21 px); quadro executivo com
  Conclusão principal, Horizonte temporal (com o escopo), Impacto geopolítico potencial, Confiança na análise (com a
  nota "Não é a probabilidade de um cenário") e Principal incerteza (âmbar, com os dois polos); Leitura rápida com quatro
  cartões epistêmicos (fato: aviso de contexto; inferência: por que importa; hipótese: premissa principal; incerteza:
  pergunta da incerteza principal). O tipo vem da afirmação. Conclusão, impacto e confiança aparecem como "Ainda não
  fornecido pela análise".
- **02 · Análise estratégica (camada 2):** A fatores (cartão por variável: estado atual com tipo e citação, por que
  importa, "Em cada cenário" recolhido; relação entre fatores como lacuna); B atores (os 6 com mais relações, com
  papel, interesse principal tipado, relações agrupadas por natureza e "Ver <ator> no mapa"); C cenários (o leque e os
  cartões de antes, agora com condição necessária, consequência principal e "Sem estimativa fundamentada de
  probabilidade", mais a comparação lado a lado recolhida); D riscos e oportunidades (interface pronta, hoje lacuna).
- **03 · Indicadores de monitoramento:** um cartão por sinal (nome, explicação, fator acompanhado, "Se ocorrer,
  reforça / enfraquece" com as letras dos cenários, ou "Não separa os cenários", onde e quando acompanhar, e "Na linha
  do tempo" quando um evento cita o sinal). Relevância por indicador: lacuna.
- **04 · Mapa, linha do tempo e fontes:** a seção de exploração de antes, intacta, com uma linha de introdução. O mapa
  e a timeline não foram tocados.
- **05 · Evidências e aprofundamento (camada 3, recolhida):** Fontes (lista numerada com rodapé em vinho e o caminho
  para a rastreabilidade completa na aba de evidências), Contexto histórico (aviso de contexto + lacuna + caminho para a
  linha do tempo), Premissas, Incertezas e limitações, Justificativas das projeções (cadeias condição → mecanismo →
  consequência de cada cenário, com tipo e citações, e o caminho para os métodos).
- **Ouro:** saiu das seções tocadas; numeral de seção em vinho; seção atual no índice em ciano; numeral da Análise do
  Cenário em vinho.

Arquivos criados: `frontend/src/components/analysis/camadas/` (`pecas.tsx`, `VisaoExecutiva.tsx`,
`AnaliseEstrategica.tsx`, `IndicadoresDeMonitoramento.tsx`, `Aprofundamento.tsx`).
Alterados: `AreaDeAnalise.tsx`, `blocos.tsx`, `cenario/AnaliseDoCenario.tsx` (só o numeral), `investigacao/`
(`CabecalhoDaInvestigacao.tsx`, `IndiceDaInvestigacao.tsx`, `secoes.ts`), `secoes/` (`RotuloDeSecao.tsx`,
`SecaoCenarios.tsx`, `SecaoExploracao.tsx`), `styles/variaveis.css`, `styles/globais.css`, `types/investigacao.ts`,
`types/evento.ts`, `test/investigacao.test.tsx`.
Não tocados: mapa (`relations/`), timeline (`timeline/`), landing e prévia pública, backend, `docs/`.

## 4. Lacunas do backend e proposta (precisam de aprovação do Paulo)

Hoje não existe motor nem prompt: a proposta é para o contrato `ResultadoDeInvestigacao` (que o
`prospective_engine` deve cumprir) e para o prompt quando ele existir. Todos os campos já estão no tipo como opcionais.

| Campo | Proposta para o motor / prompt |
|---|---|
| `conclusaoPrincipal: Afirmacao` | Uma frase com a conclusão estratégica, tipada (normalmente inferência) e com evidências. |
| `impactoGeopolitico: Afirmacao` | Quem é afetado e com que alcance; tipo hipótese ou inferência, nunca fato. |
| `confianca: { nivel, justificativa, criterio? }` | Nível (baixa/moderada/alta) com critério explícito (diversidade e natureza das fontes, conferência dos trechos, métodos aplicados vs. não aplicados). Proibir número. Separado da probabilidade. |
| `riscos[]`, `oportunidades[]` | Texto tipado, cenários em que valem, ids de atores beneficiados e prejudicados, evidências. |
| `relacoesEntreFatores[]` | Influência entre variáveis (de, para, texto, tipo). Exige análise estrutural; se não aplicada, omitir. |
| `Sinal.relevancia` | Por que o indicador importa para a investigação (uma frase). |
| `contextoHistorico: Afirmacao[]` | Antecedentes com fonte, sem repetir os eventos da linha do tempo. |
| `Cenario.estimativa` (já existia) | Só com método e limitações; o prompt deve proibir percentual sem método. |

## 5. Conferido

- `tsc -b`: sem erros. `vitest run`: 102 testes passando (eram 94; 11 testes novos ou reescritos para a nova
  estrutura), em quatro rodadas seguidas. `vite build` e `vite build --mode previa`: ok.
- Um teste ficou instável no meio do caminho: o `setTimeout` do "Ver no mapa" vazava para o teste seguinte e roubava o
  foco. O teste agora espera o tempo; a causa foi conferida rodando o teste sozinho (passa) e a suíte (falhava).
- Navegador (prévia `vite --mode previa`, exemplo existente): capturas pelo Chrome já instalado, via protocolo de
  depuração (o Playwright não está instalado), em 390, 768 e 1280 px, temas claro e escuro, na pasta
  `2026-11-24-iris-analise/`. `scrollWidth = clientWidth` nas seis combinações (sem rolagem lateral). Console sem erros.
  "Ver no mapa" abre o mapa com o ator selecionado e rola até lá; "Na linha do tempo" abre a timeline. Corrigido no
  caminho: o "Ver no mapa" não rolava, porque o foco do painel cortava a rolagem suave.
- Nas capturas de página inteira, o menu lateral e o índice fixo aparecem no meio da imagem: é efeito da captura além
  da tela, não da página.

## 6. Pendências

- **Fonte:** a Source Serif 4 não está no projeto. Os títulos usam o token novo `--font-serifa`, que hoje cai na serifada
  do sistema (Georgia). Para a fonte certa falta o pacote `@fontsource-variable/source-serif-4` (precisa de aprovação
  para instalar) e um `import` em `main.tsx`. O `--font-editorial` não mudou, porque o mapa o usa.
- **Ouro na conversa** (`conversa/Processando`, `Turno`, `Trilha`, `Prospectiva`, `CampoDePergunta`): não mexi, fora
  da tela desta tarefa.
- `secoes/SecaoDiagnostico.tsx` ficou sem uso; apagar precisa de aprovação.
- No mapa, a 1280 px, a linha da legenda passa da borda ("Lis…"): é do componente do mapa, que não foi tocado.
- Sem teste com leitor de tela nem em aparelho real. A Sofia deve revisar as telas contra o Figma (página 03).
- Nada commitado.
