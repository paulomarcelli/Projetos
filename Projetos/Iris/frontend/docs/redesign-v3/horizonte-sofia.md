# Iris · Horizonte (Sofia, 04/12/2026)

Figma: https://www.figma.com/design/VIijbz0fIKE02WetjbjexC (arquivo "Iris · Horizonte (redesign v3, Sofia)")

## 1. Pedido

Refazer o redesign da Iris para que ela deixe de "parecer jornal" e fique bonita, elegante, de Relações Internacionais e
de futuro, estudando o guia visual do Gemini e o Galaxy AI. Tudo desenhado no Figma antes, depois implementado por cima
da 1ª passada Horizonte (que o Paulo aprovou: a direção foi mantida e refinada, sem troca de rumo).

## 2. A ideia

**A Iris é o horizonte visto de órbita.** A curva da Terra acendendo no amanhecer junta o círculo do Gemini, a luz que
atravessa o vidro do Galaxy AI e o tema da Iris: o futuro das Relações Internacionais é a linha onde o dia ainda vai
nascer. Esse arco virou a assinatura visual, uma vez por tela, atrás do conteúdo.

Partes da `design-skills` usadas: `figma-design-workflow`, `taste-skill` (direção de arte, pt-BR: regras da casa e leis
do ofício), `color-system`, `dark-mode-design` e `motion-system`. No Figma, a skill `figma-use`.

Ferramenta: **só o Figma**. É design system e telas que o código segue. Não houve arte nova de marca: a estrela é a logo
já aprovada. Por isso o Affinity não entrou.

## 3. O estudo (página 00 do Figma)

| Fonte | O que diz | O que a Iris toma |
|---|---|---|
| Gemini, "Illustrating the Gemini App" | O círculo é a forma de base. O gradiente é a presença da IA, com a ponta nítida e a cauda difusa, sempre para a frente. "Quando um sistema é difícil de abordar, o design precisa ser suave." O movimento tem começo e fim. | Pílulas, astros, órbitas e o arco. O gradiente só onde a IA está. A luz do arco nasce uma vez e para. |
| Gemini, pesquisa da centelha | A centelha é o sinal da IA. | A estrela da Iris (logo aprovada) é o avatar da IA e o estado de pensar. |
| One UI 7 / Galaxy AI | Profundidade por camadas translúcidas com desfoque, vidro colorido sobre o blur, círculo como base, brilho que atravessa a forma, landing com chips e cartões em carrossel. | Vidro em camadas sobre a noite com aurora. Chips de tema na landing. O amarelo-pálido do amanhecer na ponta do arco. |

O que a Iris **recusa**: as quatro cores do Google, o logo e as ilustrações deles (os desenhos do estudo foram feitos no
Figma, sem imagens das marcas). Recusa também o que dava cara de jornal:

- rótulo em caixa-alta espaçada ("CONCLUSÃO · O QUE ESTÁ EM JOGO");
- numeração 1 / 01 / 02;
- faixa lateral colorida nos cartões;
- títulos em peso 650.

A página do Galaxy AI (samsung.com) recusou a leitura automática (403). Usei o resumo do coordenador e a página de
design do One UI 7.

**Exceções à `taste-skill`, de propósito:** a skill proíbe gradiente, vidro e pílula. A referência que o Paulo pediu
(Gemini e Galaxy AI) é feita justamente disso. Por isso o limite fica no uso: o gradiente só aparece onde a IA está, o
vidro só sobre a aurora e com fallback na impressão. A regra "sem caixa-alta espaçada e sem numeração" foi aplicada.

## 4. O que tem no Figma

| Página | Conteúdo |
|---|---|
| 00 · Estudo | Três colunas: Gemini, Galaxy AI e o que a Iris toma ou recusa, com desenhos de estudo e as fontes. |
| 01 · Fundamentos | Cores escuro e claro com o contraste medido em cada amostra, tipografia, formas e raios, vidro, os dois gradientes e o movimento. |
| 02 · Componentes | Estrela, Marca, **Arco do horizonte**, Botão (Primário, Secundário, Fantasma), Chip de sugestão, Passo do método (Feito, Atual, Por vir), Caixa de pergunta (Repouso, Foco, Pensando), Cartão de cenário (A, B, C), Item de menu (Padrão, Ativo) e Campo. |
| 03 · Telas desktop | D1 Landing, D2 Início, D3 Investigação (conversa 40% e painel 60%), D4 Histórico e D5 Entrar, em escuro e claro. |
| 04 · Telas celular | M1 a M5, as mesmas telas em escuro e claro. |

**Variáveis.** Duas coleções:

- "Horizonte · cor" (24 cores, modos Escuro e Claro);
- "Horizonte · medidas" (14 medidas, modos Desktop e Celular).

**Estilos de texto.** São 10, todos em Inter. As telas claras são clones das escuras com o modo Claro.

## 5. Tokens (mesmos nomes no código)

| Figma | CSS | Escuro | Claro | Uso |
|---|---|---|---|---|
| fundo/base | `--color-v3-fundo` | #070a12 | #f5f7fc | A noite sobre o globo / o céu de manhã |
| vidro/preenchimento | `--hz-vidro` | #12182a a 58% | #fff a 70% | Vidro, com desfoque de 18 a 24 px |
| ia/1-azul | `--hz-ia-1` | #4c8dff | #3a72f5 | Gradiente da IA: ponta |
| ia/2-violeta | `--hz-ia-2` | #9a7bff | #7d5cf0 | Gradiente da IA: meio |
| ia/3-rosa | `--hz-ia-3` | #f08bb4 | **#c2427f** (era #e0699d) | Gradiente da IA: cauda |
| ia/amanhecer | `--hz-amanhecer` | #ffe3a3 | #f2b84b | Ponta de luz do arco (só decorativo) |
| cenario/a, b, c | `--color-v3-cenario-*` | #67d8c6 / #ab9fff / #ffa08a | #0d7466 / #5642d4 / #b0432a | Continuidade (referência), transformação, ruptura |

Os demais tokens v3 continuam os mesmos (`horizonte.css`).

## 6. Contraste (WCAG 2, medido)

Os números estão sobre o fundo; superfície e elevada estão na página 01 do Figma.

**Escuro, sobre o fundo #070a12:**

| Texto | Contraste |
|---|---|
| principal | 17,5:1 |
| secundário | 10,7:1 |
| terciário | 7,3:1 |
| link | 9,5:1 |
| cenário A | 11,5:1 |
| cenário B | 8,6:1 |
| cenário C | 10,0:1 |

**Claro, sobre o fundo #f5f7fc:**

| Texto | Contraste |
|---|---|
| principal | 17,1:1 |
| secundário | 9,1:1 |
| terciário | 5,4:1 |
| link | 5,2:1 |
| cenário A | 5,3:1 |
| cenário B | 6,3:1 |
| cenário C | 5,3:1 |

O pior caso no claro é a superfície elevada (#eceff8): link 4,8:1, cenário A 4,9:1 e cenário C 5,0:1. Todos passam AA.

**Botão primário** (branco sobre o gradiente forte #2f63e6 → #6a48df → #a23fae): 5,2, 5,8 e 5,4:1.

**Gradiente como texto** (só em título grande, a partir de 24 px):

- escuro: de 6,2:1 para cima;
- claro: 4,0, 4,2 e 4,5:1, depois de trocar o rosa claro, que estava em 2,9:1.

## 7. O que mudou no código

Tudo foi feito por cima da 1ª passada. O herói IRIS com centelhas, do coordenador, não foi tocado.

- `src/styles/horizonte.css`:
  - títulos em peso 440 e −3%;
  - rótulo sem caixa-alta;
  - `--hz-amanhecer` e o rosa claro novo;
  - `.hz-astro`, `.hz-cartao-futuro` (vidro) e `.hz-chip`;
  - o **arco do horizonte** (planeta, borda de luz, brilho, atmosfera e a luz que nasce uma vez);
  - títulos de seção da landing mais leves;
  - "reduzir movimento" e "Reduzir sempre" param o arco, o orbe e a estrela.
- `src/components/common/Horizonte.tsx` (novo): `ArcoDoHorizonte`.
- `NovaInvestigacaoConversacional.tsx`: o arco sob a pergunta inicial. No celular, `overflow-x-clip` corrige um
  transbordo lateral antigo, que vinha do orbe e escondia a caixa de pergunta fixa.
- `LayoutConta.tsx`: o arco no lugar do grafismo de linhas, com a legenda atualizada.
- `PainelDaAnalise.tsx`: o número da seção virou um astro.
- `paradas.tsx`: os achados ficam sem "01" e em vidro.
- `ConversaDaInvestigacao.tsx`: os cartões de futuro saem da faixa lateral e vão para o vidro.
- `LinhaDeInvestigacao.tsx` (histórico): as linhas viram cartões de vidro.
- `landing/Metodo.tsx`: as camadas e o estado do projeto ficam sem "01" e em vidro.
- `PaginaLanding.tsx`: os temas viram chips de vidro (lista semântica) e o arco entra na chamada final.

Regras de método mantidas:

- plausibilidade só em palavras;
- o rótulo "Continuidade · referência" segue o dado;
- A, B e C com cor fixa;
- nenhum dado novo.

## 8. Capturas

- App: `capturas/horizonte-sofia/app/hz-<tela>-<desktop|celular>-<escuro|claro>.jpg`. São 5 telas × 2 tamanhos × 2
  temas, mais a landing inteira (`hzfull-*`).
- Figma: `capturas/horizonte-sofia/figma/` (estudo, componentes, telas desktop e telas celular).
- Antes: as capturas `antes-*` e `h3-*` da 1ª passada ficaram fora do repositório, na pasta temporária da sessão do
  coordenador.

## 9. Conferido em

- 1440 × 900 e 390 × 844 (Chromium, celular com toque), escuro e claro, sem erro de página.
- O arco medido no navegador: é um círculo, não cobre texto e não gera rolagem lateral (390 px).
- `npx tsc -b`, `npx vitest run` (147 testes), `npm run build` e `npm run build:previa`: tudo passou.
- **Não conferi** 768 e 1920, Safari e Firefox.

## 10. Ficou de fora

**Visual**

- O carrossel de recursos da landing e as órbitas do método estão desenhados no Figma, mas não foram implementados. A
  landing atual mantém o grid de recursos e o grafismo de três futuros.
- O passo do método em órbita (Entender, Explorar futuros, Sinais) também está só no Figma. O código usa o astro no
  título de cada seção.

**Código**

- O cabeçalho de parte antigo (`conversa/resposta/partes.tsx`, com "01" e fonte editorial) ficou como estava. Pertence
  à rota antiga.
- Os ícones do trilho no Figma são marcadores. O código usa os ícones lucide.

**Conteúdo**

- A legenda da tela de entrada diz agora "a curva da Terra ao amanhecer". Vale confirmar o texto com o Paulo.

## 11. Próximos passos

1. Karol: implementar o carrossel de recursos (com setas e rolagem por toque) e as órbitas do método na landing, a
   partir do D1 e do M1.
2. Karol: o passo do método em órbita no topo do painel da análise (componente "Passo do método").
3. Sofia: conferir em 768 e 1920, e no Safari (vidro e `mask` do arco).
4. Sofia: protótipo clicável no Figma (início → pensando → análise aberta).
