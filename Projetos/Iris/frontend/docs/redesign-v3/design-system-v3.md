# Iris v3 · Design system "Editorial analítico"

Fase 2 do redesign (só design). Sofia, 01/12/2026. Quem implementa: a Karol, a partir deste documento. O que não está
aqui não vai para o código sem passar pela Sofia.

- **Figma (fonte de verdade):** https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N
  Páginas: 00 Capa · 01 Fundamentos · 02 Componentes · 03 Telas desktop (1440) · 04 Telas celular (390) · 05 Marca nova
  e grafismos. Link de um quadro: `https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N/?node-id=<id com hífen>`
  (ex.: `21:2446` → `node-id=21-2446`).
- **Ferramentas usadas:** Figma (variáveis, componentes, telas) e Affinity (logo nova e grafismos, exportados em SVG/PNG).
  21st.dev não foi usado nesta rodada; a regra de licença do `design-system.md` continua valendo.
- **Capturas:** `docs/redesign-v3/capturas/` (A1, A2, A3, D07m, D01 escuro, marca e grafismos).
- **Áreas protegidas (não mudam):** landing e mapa de relações. Detalhes em `diagnostico.md` §3.

## 0. Decisões desta rodada (resumo)

| Tema | Decisão | Por quê |
|---|---|---|
| Direção | Editorial analítico: papel e tinta petróleo, serifa nos títulos, fios finos, pouca cor. | Brief do Paulo. Lê como publicação de análise, não como painel. |
| Escuro | "Noite petróleo" (#0F1B24), não preto; o botão primário vira **areia**. | Escuro desenhado, não invertido: o petróleo do claro vira fundo, a areia vira ação. |
| Arquitetura da análise | **3 paradas: Entender → Futuros → Fundamentos.** Futuros é a principal. Sem barra de 6 abas. | Pedido do Paulo (01/12): abas pouco intuitivas; "o foco é a análise prospectiva". |
| Método | Toda a análise segue o **método prospectivo** (`src/config/metodo.ts`) e a interface mostra isso. | Regra do Paulo (01/12). |
| Cenários | B = **referência** (continuidade das tendências); A e C = alternativos que dizem **o que rompem**. Origem = combinação de hipóteses sobre 2 incertezas críticas. | Regra do método. |
| Números | Nada de probabilidade ou porcentagem. Plausibilidade, confiança e incerteza em **palavras** (baixa, moderada, alta). | Brief + método. |
| Cores de cenário | A musgo, B índigo-ardósia, C óxido; só em fio, letra e rótulo. | Discretas e distintas entre si e dos estados (ΔE medido, §1.3). |
| Ouro | Fora das telas analíticas (decisão de 24/11, mantida). | Confundia com o âmbar. |
| Vinho/ameixa | **Fica, como acento editorial pequeno** (fio 24×3 do cabeçalho e numeral). Nunca estado, cenário, foco ou seleção. Se a logo roxa for aprovada, ver §9.4. | Assinatura aprovada em 24/11; brand não pode significar "adverso". |
| Tipografia | Source Serif 4 (títulos, síntese, nome de cenário, ≥ 21 px), Inter (interface e texto), IBM Plex Mono (datas, códigos, numerais). | Decisão do Paulo (24/11), mantida. |
| Logo | Proposta nova no Affinity (§9). **A landing e o app continuam com a logo atual até o Paulo decidir.** | Pedido do Paulo via coordenação (01/12). |

## 1. Tokens de cor

**Nomes novos, escopo novo.** Os tokens v3 têm prefixo `--color-v3-*` e valem só dentro de `.iris-v3` (e
`.iris-v3[data-tema="claro"]` / `:root[data-tema="claro"] .iris-v3`). Os tokens antigos (`--color-abismo`, `--color-texto`…)
**não mudam de valor**: a landing e o mapa continuam lendo os antigos. Onde o mapa aparece embutido, ele fica dentro de
`.escopo-mapa`, que não usa nenhum token v3.

No Figma: coleção **v3 · Cor** (modos **Claro** e **Escuro**), variáveis `color/v3/<nome>`, com a sintaxe de código
`var(--color-v3-<nome>)` já preenchida. Coleção **v3 · Medidas** para espaço, raio e layout.

### 1.1 Tabela

Contraste = razão WCAG 2.x **no pior caso** entre as superfícies `fundo`, `superficie`, `elevada` e `recuo`
(script Node, fórmula WCAG; claro / escuro). Texto pede 4,5:1; componente de interface e forma pedem 3:1.

| Token | Claro | Escuro | Uso | Contraste mín. (claro / escuro) |
|---|---|---|---|---|
| `fundo` | `#F5F4F0` | `#0F1B24` | página (papel / noite petróleo) | — |
| `superficie` | `#FBFAF7` | `#15242F` | cartões, painéis, sidebar, chat | — |
| `elevada` | `#FFFFFF` | `#1B2D3A` | campos, menus, chat sobreposto, folhas | — |
| `recuo` | `#ECE9E2` | `#0B151C` | hover, item ativo, esqueleto, trecho citado, cabeçalho de tabela | — |
| `areia` | `#D6D0C4` | `#3B4A52` | fios editoriais e grafismos; **nunca texto** | 1,27 / 1,54 (decorativo) |
| `linha` | `#DEDAD1` | `#24363F` | divisória decorativa | decorativo |
| `linha-forte` | `#C4BDB0` | `#33474F` | contorno de chip, cartão em foco | decorativo |
| `linha-campo` | `#7E8A91` | `#6B7F89` | borda de campo, botão secundário, checkbox | 3,22 sobre `fundo`, 3,39 `superficie` (claro) · 3,39 (escuro). Não pôr campo sobre `recuo` no claro (2,92) |
| `texto` | `#172B3A` | `#ECE9E2` | texto principal | 12,00 / 11,68 |
| `texto-2` | `#344D5B` | `#BAC3C7` | apoio, descrições | 7,34 / 7,90 |
| `texto-3` | `#5B6A73` | `#97A3A9` | metadados, rótulos | 4,61 / 5,48 |
| `acao` | `#1D5E7E` | `#86C7DE` | links, seleção, ações em texto, referências [n] | 5,86 / 7,58 |
| `acao-hover` | `#164A64` | `#A6D6E7` | hover de link | 8,68 / 11,14 (sobre fundo) |
| `acao-suave` | `#E5EAEB` | `#253B48` | fundo de seleção (linha escolhida para o chat, chip de ator) | `acao` sobre ele 5,86 / 6,25 |
| `primario` | `#172B3A` | `#D6D0C4` | botão primário, parada ativa, segmentado ativo | forma 13,22 / 11,37 |
| `primario-hover` | `#22394B` | `#E4DFD5` | hover do primário | — |
| `sobre-primario` | `#F5F4F0` | `#172B3A` | texto sobre o primário | 13,22 / 9,48 |
| `atencao` | `#895700` | `#E3B566` | hipótese, incerteza, alerta, projeção | 5,05 / 7,46 |
| `atencao-suave` | `#F0EADE` | `#323837` | fundo de hipótese e de alerta | `atencao` sobre ele 5,12 / 6,30 |
| `cenario-a` | `#566A2C` | `#BACB8C` | cenário A · favorável (musgo) | 4,96 / 8,10 |
| `cenario-a-suave` | `#EBECE3` | `#2C3B3C` | fundo de "rompe com a referência" (A), quadrante A | 5,05 / 6,68 |
| `cenario-b` | `#4A5486` | `#B6BCE4` | cenário B · tendencial/referência (índigo-ardósia) | 5,97 / 7,62 |
| `cenario-b-suave` | `#E9E9EC` | `#2C3948` | faixa "cenário de referência" | 5,97 / 6,33 |
| `cenario-c` | `#8A4B34` | `#E3A189` | cenário C · adverso (óxido) | 5,52 / 6,56 |
| `cenario-c-suave` | `#F0E9E4` | `#32363C` | fundo de ruptura (C), quadrante C | 5,57 / 5,63 |
| `sucesso` | `#276B45` | `#86CFA1` | **só** estado real do sistema (envio concluído, documento indexado) | 5,29 / 7,72 |
| `sucesso-suave` | `#E6ECE5` | `#253C3F` | fundo de sucesso | 5,34 / 6,37 |
| `erro` | `#AE2234` | `#F2888F` | **só** erro real do sistema | 5,63 / 5,86 |
| `erro-suave` | `#F3E4E4` | `#34323C` | fundo de erro | 5,53 / 5,21 |
| `vinho` | `#7A2E5C` | `#C78BB5` | assinatura editorial pequena (fio 24×3 do cabeçalho, numeral da etapa) | 7,30 / 5,25 |
| `foco` | `#1D5E7E` | `#86C7DE` | anel de foco 2 px | 5,86 / 7,58 |
| `veu` | `#172B3A` 40% | `#000000` 60% | véu atrás de gaveta, folha e painel | — |

### 1.2 Regras de uso

- **Forma + palavra, nunca só cor.** Fato = círculo cheio; inferência = círculo tracejado; hipótese = losango âmbar;
  incerteza = duas ondas âmbar; alerta = triângulo âmbar. Cenário = letra A/B/C + nome + fio.
- **Cor de cenário só em fio, letra e rótulo** (e nos fundos `-suave` da faixa de ruptura/referência). Nunca preencher o
  cartão inteiro, nunca usar em texto corrido.
- **Verde e vermelho só para estado do sistema.** Cenário favorável não é verde, adverso não é vermelho.
- **Âmbar = hipótese/incerteza/alerta.** O ouro não entra nas telas analíticas.
- **Vinho:** no máximo um detalhe por tela. Nunca em estado, seleção, foco, cenário, mapa ou landing.
- **Campos:** borda `linha-campo` sobre `fundo`, `superficie` ou `elevada`. Campo desabilitado usa `recuo` + opacidade
  (isento de contraste pela WCAG).

### 1.3 Distâncias de cor conferidas (ΔE CIE76)

Claro / escuro. Cenário C × erro 31,1 / 21,4 · cenário A × sucesso 21,2 / 21,4 · cenário B × ação 19,6 / 21,2 ·
A × B 67,5 / 55,0 · B × C 56,4 / 45,8 · vinho × erro 41,3 / 29,6 · vinho × cenário C 39,5 / 36,6. A primeira
paleta (B azul-ardósia, A sálvia) tinha B × ação 6,5 e A × sucesso 12,7: por isso B foi para o índigo e A para o musgo.
Hipótese e "alerta" ficavam a ΔE 8: viraram um token só (`atencao`), separados pela forma.

### 1.4 CSS para colar (Karol)

```css
/* src/styles/v3.css — importar depois de variaveis.css. Não altera nenhum token antigo. */
.iris-v3 {
  --color-v3-fundo:#0F1B24; --color-v3-superficie:#15242F; --color-v3-elevada:#1B2D3A; --color-v3-recuo:#0B151C;
  --color-v3-areia:#3B4A52; --color-v3-linha:#24363F; --color-v3-linha-forte:#33474F; --color-v3-linha-campo:#6B7F89;
  --color-v3-texto:#ECE9E2; --color-v3-texto-2:#BAC3C7; --color-v3-texto-3:#97A3A9;
  --color-v3-acao:#86C7DE; --color-v3-acao-hover:#A6D6E7; --color-v3-acao-suave:#253B48;
  --color-v3-primario:#D6D0C4; --color-v3-primario-hover:#E4DFD5; --color-v3-sobre-primario:#172B3A;
  --color-v3-atencao:#E3B566; --color-v3-atencao-suave:#323837;
  --color-v3-cenario-a:#BACB8C; --color-v3-cenario-a-suave:#2C3B3C;
  --color-v3-cenario-b:#B6BCE4; --color-v3-cenario-b-suave:#2C3948;
  --color-v3-cenario-c:#E3A189; --color-v3-cenario-c-suave:#32363C;
  --color-v3-sucesso:#86CFA1; --color-v3-sucesso-suave:#253C3F; --color-v3-erro:#F2888F; --color-v3-erro-suave:#34323C;
  --color-v3-vinho:#C78BB5; --color-v3-foco:#86C7DE; --color-v3-veu:rgb(0 0 0 / .6);
  --shadow-v3-cartao:0 1px 2px rgb(0 0 0 / .25); --shadow-v3-elevada:0 1px 2px rgb(0 0 0 / .25), 0 12px 28px -14px rgb(0 0 0 / .6);
  color-scheme: dark; background: var(--color-v3-fundo); color: var(--color-v3-texto);
}
:root[data-tema="claro"] .iris-v3 {
  --color-v3-fundo:#F5F4F0; --color-v3-superficie:#FBFAF7; --color-v3-elevada:#FFFFFF; --color-v3-recuo:#ECE9E2;
  --color-v3-areia:#D6D0C4; --color-v3-linha:#DEDAD1; --color-v3-linha-forte:#C4BDB0; --color-v3-linha-campo:#7E8A91;
  --color-v3-texto:#172B3A; --color-v3-texto-2:#344D5B; --color-v3-texto-3:#5B6A73;
  --color-v3-acao:#1D5E7E; --color-v3-acao-hover:#164A64; --color-v3-acao-suave:#E5EAEB;
  --color-v3-primario:#172B3A; --color-v3-primario-hover:#22394B; --color-v3-sobre-primario:#F5F4F0;
  --color-v3-atencao:#895700; --color-v3-atencao-suave:#F0EADE;
  --color-v3-cenario-a:#566A2C; --color-v3-cenario-a-suave:#EBECE3;
  --color-v3-cenario-b:#4A5486; --color-v3-cenario-b-suave:#E9E9EC;
  --color-v3-cenario-c:#8A4B34; --color-v3-cenario-c-suave:#F0E9E4;
  --color-v3-sucesso:#276B45; --color-v3-sucesso-suave:#E6ECE5; --color-v3-erro:#AE2234; --color-v3-erro-suave:#F3E4E4;
  --color-v3-vinho:#7A2E5C; --color-v3-foco:#1D5E7E; --color-v3-veu:rgb(23 43 58 / .4);
  --shadow-v3-cartao:0 1px 2px rgb(23 43 58 / .06); --shadow-v3-elevada:0 1px 2px rgb(23 43 58 / .06), 0 12px 28px -14px rgb(23 43 58 / .18);
  color-scheme: light;
}
.iris-v3 {
  --space-v3-1:4px; --space-v3-2:8px; --space-v3-3:12px; --space-v3-4:16px; --space-v3-5:20px; --space-v3-6:24px;
  --space-v3-8:32px; --space-v3-10:40px; --space-v3-12:48px; --space-v3-16:64px;
  --radius-v3-fino:2px; --radius-v3-padrao:4px; --radius-v3-painel:8px; --radius-v3-pilula:999px;
  --layout-v3-conteudo:1200px; --layout-v3-leitura:720px; --layout-v3-sidebar:264px; --layout-v3-sidebar-recolhida:72px;
  --layout-v3-chat:360px; --layout-v3-toque:44px;
}
/* O mapa embutido fica fora do v3: */
.iris-v3 .escopo-mapa { color-scheme: inherit; } /* usa só os tokens antigos, sem nenhuma var v3 dentro */
```

No Tailwind 4, expor como utilitários com o mesmo nome (`bg-v3-fundo`, `text-v3-texto`…) num bloco `@theme inline`
apontando para as variáveis acima, para que as classes antigas (`bg-abismo`…) continuem existindo.

## 2. Tipografia

Estilos de texto no Figma com prefixo `v3/`. Base 16 px; todos multiplicados por `--escala-texto` (preferência
"Tamanho do texto": padrão, confortável, ampliada); títulos crescem pela metade (`--escala-titulo`), como hoje.
Nada abaixo de 13 px. Números tabulares em dados (`font-variant-numeric: tabular-nums`).

| Estilo | Família / peso | Tamanho / entrelinha / espaçamento | Uso |
|---|---|---|---|
| `v3/manchete` | Source Serif 4 SemiBold | 40 / 110% / −1% | pergunta prospectiva no topo da análise, boas-vindas |
| `v3/manchete-celular` | Source Serif 4 SemiBold | 30 / 115% / −0,5% | idem no celular |
| `v3/titulo` | Source Serif 4 SemiBold | 30 / 120% / −0,5% | título de página, nome do cenário aberto |
| `v3/secao` | Source Serif 4 SemiBold | 22 / 130% | título de seção, nome de cenário no cartão |
| `v3/sintese` | Source Serif 4 Regular | 21 / 145% | conclusão central, trecho citado (itálico 17) |
| `v3/subtitulo` | Inter Semi Bold | 18 / 140% / −0,5% | subtítulos de bloco |
| `v3/leitura` | Inter Regular | 17 / 165% | texto analítico corrido (coluna ≤ 720 px) |
| `v3/corpo` | Inter Regular | 16 / 155% | interface e texto denso |
| `v3/corpo-forte` | Inter Semi Bold | 16 / 150% | botões, títulos de item |
| `v3/legenda` | Inter Regular | 14 / 150% | metadados, apoio |
| `v3/legenda-forte` | Inter Medium | 14 / 150% | links de ação, valores curtos |
| `v3/rotulo` | Inter Medium, caixa alta | 13 / 140% / +4% | rótulos de campo e de bloco |
| `v3/dados` | IBM Plex Mono Regular | 13 / 145% | datas, coordenadas, códigos, "Hoje · 1 dez 2026" |
| `v3/numeral` | IBM Plex Mono Medium | 13 / 140% / +2% | numerais (01, V1, letras A/B/C) |

## 3. Espaço, raios, sombras e layout

- **Espaço:** escala de 4 px (`space/v3/1…16` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64). Dentro de componente 8–16; entre
  blocos 24–48; topo de página 36–48.
- **Raios:** fino 2 (chips quadrados), padrão 4 (botão, campo), painel 8 (cartões, painéis), pílula 999 (chips, filtros).
- **Sombras:** só duas (`v3/sombra-cartao`, `v3/sombra-elevada`). A separação vem da borda fina; sombra elevada só para
  menu, gaveta, folha e painel sobreposto.
- **Layout:** conteúdo máx. 1200 px; coluna de leitura 720 px; sidebar 264 px (recolhida 72); chat 360 px; alvo de toque
  44 px (no celular, todos os controles).

### 3.1 Responsivo

| Faixa | Sidebar | Chat | Navegação da análise |
|---|---|---|---|
| ≥ 1440 (desktop) | fixa 264, recolhível para 72 | painel lateral 360, empurra o relatório | segmentado das 3 paradas no topo, fixo ao rolar |
| 1024–1439 (notebook) | fixa, recolhida por padrão abaixo de 1280 | painel lateral 360; abaixo de 1280 abre **sobreposto** | idem |
| 768–1023 (tablet) | gaveta sobreposta com véu (botão de menu na barra) | folha/painel sobreposto | segmentado no topo |
| < 768 (celular) | gaveta sobreposta (M01) | folha de baixo, 75% da altura (M06) | **barra fixa embaixo** com as 3 paradas (M11, M12) |

Gaveta e folha: foco preso dentro, `Esc` fecha, toque no véu fecha, o foco volta ao botão que abriu.

## 4. Movimento

Rápido, curto e com motivo. Curvas atuais mantidas (`--ease-saida`, `--ease-gaveta`).

| Interação | Movimento | Duração |
|---|---|---|
| Hover/pressão | só cor e borda | 140 ms |
| Abrir/fechar chat e sidebar | largura/translação, o relatório se reacomoda | 240 ms, `--ease-gaveta` |
| Trocar de parada (Entender/Futuros/Fundamentos) | esmaecer + 8 px de subida do conteúdo novo | 180 ms |
| Expandir evidência, consequência, bloco de Fundamentos | altura + opacidade | 180–240 ms |
| Resposta do chat em streaming | texto por blocos, sem cursor piscando | — |
| Carregando | esqueleto parado; giro só no ícone pequeno | 1 volta/s |

Com `prefers-reduced-motion: reduce` (ou a preferência "Reduzir sempre" em Configurações): sem translação nem esmaecimento,
troca direta; o ícone de carregando não gira (vira o texto "Carregando…").

## 5. Componentes (Figma, página 02)

| Componente | Nó | Variantes / estados | Regras |
|---|---|---|---|
| **Botão** | `2:50` | Tipo = Primário, Secundário, Fantasma × Estado = Padrão, Hover, Foco, Desabilitado, Carregando | 44 px de altura. Uma ação primária por tela. Foco: anel 2 px `foco`, fora. Desabilitado: opacidade 45% + `aria-disabled`. Carregando: ícone girando + "Processando…", `aria-busy`. |
| **Campo** | `2:80` | Vazio, Preenchido, Foco, Erro, Desabilitado | Rótulo sempre visível; ajuda em `legenda texto-3`; erro com ícone e texto, `aria-describedby`. |
| **Item de menu** | `2:116` | Padrão, Hover, Ativo, Recolhido, Recolhido ativo; propriedades Ícone (troca) e Rótulo | Ativo: fundo `recuo` + traço 3 px `texto` + semibold + `aria-current="page"`. Recolhido: tooltip e `aria-label`. |
| **Sidebar** | `6:340` | Expandida (264), Recolhida (72) | 7 destinos + Configurações embaixo + prontidão real (`/health`, ponto + texto). Logo atual (recorte do símbolo quando recolhida). |
| **Chip epistêmico** | `2:130` | Fato, Inferência, Hipótese, Incerteza | Forma + palavra (§1.2). |
| **Cartão de cenário** | `3:80` | A · Favorável, B · Tendencial, C · Adverso | Mesma estrutura nos três; cor só no fio, letra e rótulo. B diz "Cenário de referência"; A e C dizem "Rompe com o tendencial". Plausibilidade em palavras. Chip Hipótese sempre. |
| **Cartão de variável estratégica** | `3:81` | — | Tendência (seta + palavra), influência (3 marcas + palavra), incerteza (ondas + palavra), relações (códigos clicáveis). Escalas ordinais. |
| **Indicador de confiança e horizonte** | `3:154` | Confiança = Baixa, Moderada, Alta | 3 segmentos + palavra; horizonte em mono; "Por quê?" abre os critérios. Nunca porcentagem. Some se a análise não traz confiança. |
| **Item de linha do tempo** | `3:222` | Fato, Hipótese, Fato expandido | Padrão aprovado em 24/11: data e "verificado em" à esquerda, título como âncora, expansão para fonte, trecho, interpretação, consequência. Hipótese: losango, tracejado, intervalo de anos, "projeção". |
| **Mensagem do chat** | `3:239` | Pessoa, Iris | Iris sem balão, com chip de contexto (seção/cenário/elemento), referências numeradas, "Aprofundar" e "Ver evidências"; `aria-live="polite"`. A cor do chip de contexto é a do cenário quando o contexto é um cenário; senão, neutra. |
| **Estado** | `3:274` | Vazio, Carregando, Erro | Vazio honesto (o que falta + próximo passo), carregando `role="status"`, erro `role="alert"` com o que foi preservado e a ação. |
| **Aviso** | `3:289` | Alerta, Informação | Alerta: âmbar + triângulo. Informação: ação + círculo i. |
| **Etapas do método** | `17:287` | Etapa atual = Pergunta, Evidências, Sistema, Fatores de mudança, Cenários, Indicadores | Faixa discreta; ponto cheio + semibold na etapa atual (`aria-current="step"`); "Como foi feita?" abre o painel do método. |
| **Indicador de alerta antecipado** | `17:310` | Efeito = Reforça, Enfraquece | Sinal observável + onde verificar + a incerteza/variável a que se liga + efeito em palavra e seta ("↑ Reforça o cenário A", contorno cheio; "↓ Enfraquece", tracejado). |
| **Paradas da análise** | `21:176` | Parada = Entender, Futuros, Fundamentos | Segmentado de 3 itens com descrição curta (`role="tablist"`). Ativa em `primario`. No celular vira barra fixa embaixo. |
| **Marca · atual** | `6:136` | Tema = Claro, Escuro | Logo em uso hoje, sem mudança. |
| **Mapa de relações · ATUAL** | `6:137` | — | Bloco intocado (captura de 17/11). No código, o componente real dentro de `.escopo-mapa`. |
| **Ícones** | `6:19` | 31 ícones | Desenho no padrão lucide (a lib que o app já usa), traço 1,75, 20 px na interface. |

Estados de interação comuns: hover = `recuo` ou `primario-hover`; foco = anel 2 px `foco` com 2 px de afastamento
(`:focus-visible`), visível nas duas superfícies; ativo/selecionado = `acao-suave` + borda `acao` (nunca âmbar);
desabilitado = 45%; carregando = `aria-busy` + esqueleto com a forma do conteúdo.

## 6. Regra do método prospectivo (Paulo, 01/12/2026)

Toda a análise, e os cenários em especial, segue o método de `src/config/metodo.ts`: pergunta prospectiva → evidências →
sistema (atores e relações) → fatores de mudança (tendências pesadas, variáveis-chave, mecanismos, incertezas críticas,
fatos portadores de futuro, rupturas possíveis) → cenários construídos a partir das incertezas (premissas, condições,
evidências contrárias) → indicadores e revisão. A interface mostra isso assim:

1. **Onde o leitor está no método:** componente *Etapas do método*, discreto, na parada Futuros e no cenário aberto; em
   Fundamentos cada bloco diz a sua etapa ("Etapa 3 · Sistema").
2. **Cada cenário mostra de onde vem:** combinação de hipóteses sobre as incertezas críticas (matriz 2×2 ou eixos),
   premissas, condições/gatilhos, rupturas e pontos de inflexão na linha do tempo, evidências contrárias.
3. **Tendencial = referência** (continuidade das tendências pesadas). **Favorável e Adverso = alternativos**, sempre com
   "o que rompe em relação ao tendencial".
4. **Plausibilidade, não previsão:** "Plausibilidade: moderada", "Grau de incerteza: alto". Nunca número.
5. **Indicadores de alerta** ligados a uma incerteza/variável e a um cenário, com "reforça" ou "enfraquece".
6. **"Como esta análise foi feita"**: painel curto e didático, aberto por "Como foi feita?" (6 etapas, o que foi feito em
   cada uma nesta investigação, estado real "Feito"/"Planejado", e um glossário de 4 termos). Figma: quadro `20:2348`
   (o painel vale; a tela de fundo é a versão antiga de abas).

## 7. Arquitetura da análise: 3 paradas (Paulo, 01/12/2026)

Substitui as 6 abas do brief e as 5 abas de hoje (Visão, Análise, Indicadores, Mapa e tempo, Evidências).
**Compreender → explorar → investigar**, com os futuros no centro.

| Parada | O que tem | Peso |
|---|---|---|
| **1 · Entender** | A pergunta prospectiva como título; "O que está em jogo até 2030" (conclusão em termos prospectivos: tendência, incertezas que decidem o rumo, horizonte); os 3 futuros em uma linha; confiança e horizonte; 3–4 descobertas com evidência inline; alertas; botão "Ver os futuros possíveis →". Lê-se em menos de 1 minuto. | porta de entrada |
| **2 · Futuros** (principal) | Etapas do método; "O que decide o rumo" (2 incertezas críticas com os polos); cenário de referência (B) largo, com tendências pesadas, linha do tempo resumida e sinais; alternativos (A, C) com "gerado por" (hipóteses), "rompe com a referência", linha do tempo com inflexão/ruptura e contagem de sinais "reforçam/enfraquecem"; clique abre a exploração. | **maior peso visual**; é onde "Abrir análise" leva depois da síntese |
| **3 · Fundamentos** | "Por que chegamos aqui": blocos expansíveis, fechados por padrão, com linha de resumo e "Serve aos cenários: …": Sistema e atores (com o mapa atual intocado), Fatores de mudança, Indicadores, Referências e método. | sustenta a prospectiva; nada de contexto solto |

- **Impactos ficam dentro de cada cenário** (módulo "Consequências por dimensão"), não numa aba.
- **Evidências inline** ("Ver evidência" ao lado de cada afirmação, expansível); a lista completa só em Fundamentos.
- **Variação para comparar** (quadro `21:2890`): passo-a-passo leve só com texto e traço. Recomendo o segmentado.
- Rotas: `/app/investigacoes/:id` (Entender por padrão na primeira visita; depois abre em Futuros), `?parada=futuros|fundamentos`;
  exploração do cenário em `/app/investigacoes/:id/cenarios/:cenario`.

### 7.1 Exploração do cenário (camadas 2 e 3)

Módulos na ordem do método: **Origem** (combinação de hipóteses + mini-matriz) → **O que se rompe** em relação ao
tendencial (no B: "Tendências pesadas que continuam") → **Premissas** → **Condições e gatilhos** → **Como acontece**
(linha do tempo hipotética com *ponto de inflexão* e *ruptura*) → **Consequências por dimensão** (política, economia,
diplomacia, segurança, regional e global; principal visível, secundárias expansíveis) → **Atores** (quando houver) →
**Indicadores de alerta** (reforça/enfraquece) → **Evidências** (a favor e contrárias, lado a lado). Barra de módulos
fixa ao rolar. Camada 3: clicar numa linha (ator, fator, sinal, evidência) ou selecionar um trecho põe o elemento como
contexto do chat (pill com X para limpar; barrinha "Perguntar à Iris · Copiar com fonte" sobre o trecho).

## 8. Telas

Dados reais hoje (diagnóstico §1): **base de conhecimento** (listar, obter, enviar, remover, resumo), **conversa**
(`perguntar()` em streaming) e **prontidão** (`/health`). O resto vem da **investigação aberta** (resultado salvo,
conversas e rascunhos no navegador) ou é **estado vazio honesto**. Exemplos nos quadros são fictícios (Valdora, Merea, Kasten).

| Tela | Figma | Arquitetura | Componentes | Dados que alimentam |
|---|---|---|---|---|
| Shell + sidebar | `6:340`, em todas as telas | sidebar fixa recolhível · barra superior (trilha, busca na base, tema, chat) · conteúdo ≤ 1200 | Sidebar, Item de menu, Campo (busca) | prontidão `/health`; busca = API da base |
| Visão geral (claro / escuro) | `7:2` / `7:243` | boas-vindas editoriais (sem nome: não há auth) · pergunta inicial → Nova investigação · exemplos · Em andamento (vazio honesto) · Recentes **pelo eixo prospectivo** (pergunta, horizonte, 3 futuros) · Monitoramento (vazio) · Base (contagem real) · Atividade | Estado/Vazio, Botão, cartões | conversas e rascunhos locais; resumo da base (API) |
| Nova investigação | `8:233` | conversa progressiva (questão, recorte, atores, horizonte, objetivo), 1 pergunta por vez, "Pular" nas opcionais · resumo à direita que se monta e se edita · "Gerar análise" só com questão, recorte e horizonte | Mensagem, Campo, chips de ator, Botão | parâmetros atuais de `/app/nova`; rascunho a cada resposta (`useRascunhos`); conversa (API) |
| Minhas investigações | `22:2518` | lista pelo eixo prospectivo: pergunta, horizonte, fontes, 3 futuros em uma linha; filtros | filtros, linhas | `useMinhasInvestigacoes`, `useRascunhos`, resultado salvo |
| **Análise · 1 Entender** | `21:2235` | §7 | Paradas, Chip, Indicador de confiança, Aviso, Botão | resultado da investigação (`useResultado`) |
| **Análise · 2 Futuros** | `21:2446` | §7 | Paradas, Etapas do método, cartões de futuro, Chip | resultado da investigação |
| **Análise · 3 Fundamentos** | `21:2720` | §7 | Paradas, blocos expansíveis, Mapa atual | resultado + documentos da base (API) |
| Variação da navegação | `21:2890` | segmentado × passo-a-passo | Paradas | — |
| Cenário A (alternativo) | `20:1880` | §7.1 | Etapas do método, Indicador de alerta, Chip, tabelas | resultado (`CONTRATO-ANALISE-DO-CENARIO.md`) |
| Cenário B (referência) + chat | `11:991` | §7.1 com faixa "Cenário de referência" e chat aberto (camada 3) | Mensagem, Etapas do método | resultado + conversa (API) |
| Painel "Como esta análise foi feita" | `20:2348` | §6 item 6 | painel sobreposto | `src/config/metodo.ts` + etapas da investigação |
| Monitoramento | `13:1119` | vazio honesto ("ainda não está ligado") · como cada atualização vai aparecer (acontecimento / impacto / premissa) · sinais já definidos nas análises | Estado, Indicador de alerta | **sem API**; só os sinais das análises salvas |
| Linha do tempo | `13:1277` | filtro por investigação · Tudo/Fatos/Hipóteses · ano · marcador "Hoje" · projeções em intervalo | Item de linha do tempo, Chip | eventos das investigações salvas; sem nenhuma, vazio honesto |
| Base de conhecimento | `14:1337` | busca · facetas (só as que a API devolve) · lista editorial (título, autoria, ano, temas, uso, Indexado/Processando) · Enviar documento | Campo, Botão, Estado/Erro | **API completa da base** |
| Configurações | `14:1552` | tema (claro/escuro/sistema), tamanho do texto com prévia, movimento, menu lateral, chat por padrão, acervo, conta (sem API: dito assim) | segmentado, interruptor | `src/store/preferencias.ts` (+ movimento e chat por padrão) |
| Celular | `15:2` (menu), `15:139`, `15:206`, `23:2868` (Entender), `23:2931` (Futuros), `15:348`, `15:454` (chat em folha), `15:511`, `15:558`, `15:620`, `15:673` | uma coluna, 16 px de margem, alvos de 44 px; análise com barra fixa das 3 paradas | os mesmos | os mesmos |

**Quadros substituídos (só registro, não implementar):** `10:306`, `10:547`, `10:771`, `11:724`, `12:979`, `12:1203`,
`18:1709` e `15:265` têm a barra de 6 abas, marcada no nome como `[SUBSTITUÍDA pelas 3 paradas]`. O conteúdo deles
(matriz de fatores de mudança, matriz de impactos, lista de referências, eixos de incerteza) é reaproveitado dentro das
3 paradas: fatores e referências nos blocos de Fundamentos; impactos dentro de cada cenário; eixos em Futuros.

## 9. Marca (proposta nova, Affinity)

**Estado:** proposta. **A landing (área protegida) e o app continuam com a logo atual até o Paulo decidir.** Nada em `src/`.

### 9.1 O desenho

A partir da referência escolhida pelo Paulo (`logo-nova/referencia-paulo.webp`, raster de baixa definição), redesenhei
em vetor, sem decalcar:

- estrelas de quatro pontas com **lados côncavos** e **pontas arredondadas** por curva tangente (sem ponta de agulha);
  a estrela grande é mais alta que larga (eixo vertical 218, horizontal 152 num quadro de 512), como uma estrela-guia;
- a estrela média encaixa na grande por um **recorte de espessura constante** (13/512): o recorte é o contorno da grande
  deslocado por normais (não uma escala), subtraído da média por operação booleana no Affinity;
- **três estrelas, não quatro**: grande, média (inclinada −8°) e uma pequena no alto à direita. O recorte segue o flanco
  inferior esquerdo da grande, não a ponta.
- **Distância da Galaxy AI (Samsung):** a composição deles é um aglomerado de quatro estrelas, com duas pequenas em
  diagonal oposta e a média abraçada pela ponta da grande. A proposta tem outro número de estrelas, outra posição da
  pequena, outra proporção (estrela-guia alta) e o encaixe pelo flanco. O risco de lembrar "ícone de sparkles de IA"
  existe em qualquer estrela solta (registro de 24/11); por isso a versão de produto recomendada é a monocromática.
- Geometria gerada por script (`logo-geo2.mjs`, na pasta temporária da sessão) e montada no Affinity; script salvo na
  biblioteca do Affinity: "Iris · montar logo de estrelas a partir de geo.json".

### 9.2 Versões entregues (`docs/redesign-v3/logo-nova/`, SVG + PNG transparente 512 px)

| Arquivo | Cor | Uso |
|---|---|---|
| `iris-simbolo-roxo-gradiente` | gradiente sutil `#6E52B8 → #48307F` | marca em superfícies de marca (landing futura, ícone do app, capa) |
| `iris-simbolo-roxo-solido` | `#5A3E9E` (6,62:1 no pior fundo claro) | uma cor, impressão, favicon colorido |
| `iris-simbolo-roxo-para-fundo-escuro` | gradiente `#C3B4F2 → #9C86E0` | marca sobre noite petróleo |
| `iris-simbolo-petroleo` | `#172B3A` (13,22:1 sobre papel) | **produto, tema claro (recomendada)** |
| `iris-simbolo-papel` | `#F5F4F0` (15,87:1 sobre noite) | **produto, tema escuro (recomendada)** |
| `iris-simbolo-pequeno-{roxo,petroleo,papel}` | idem | **16 a 24 px**: sem a estrela pequena, recorte mais largo (28/512) |
| `iris-lockup-{roxo-gradiente,roxo-solido,petroleo,papel}` | idem | símbolo + "IRIS" (o wordmark atual, Source Serif 4 em caixa alta espaçada, sem mudança) |
| `teste-tamanhos.png` | — | teste em 16, 24, 32 e 64 px (ampliado e real) |

**Tamanhos:** em 16 e 24 px a estrela pequena da versão completa vira um ponto sujo; a simplificada fica limpa.
Regra: **simplificada até 24 px** (favicon 16 e 32, item recolhido do menu), **completa a partir de 32 px** de altura
no layout. O teste foi feito reduzindo o PNG com interpolação bicúbica; falta conferir no navegador e no favicon real.

### 9.3 Recomendação de cor

Recomendo **petróleo/papel no produto** e **roxo só como cor de marca** (landing, ícone do app, capa, login). Motivos:
o roxo saturado da referência (#7B3FE4) briga com a paleta mineral do v3; refinado (#5A3E9E) ele combina, mas na
interface ficaria a ΔE 32 (claro) e 22 (escuro) do índigo do cenário B, e os dois apareceriam como fios de 3 px lado a
lado. Na tela de análise a cor tem que significar alguma coisa; a marca não pode competir com o cenário.

### 9.4 O roxo pede ajuste na paleta?

Só se o Paulo aprovar a logo roxa. Nesse caso: criar `--color-v3-marca` (`#5A3E9E` claro / `#B4A2EC` escuro;
6,62 e 6,28:1) para superfícies de marca **fora das telas analíticas**, e o **vinho sai** (dois acentos de marca
seriam demais). Dentro da análise, o fio do cabeçalho passa a `texto-3` e o numeral da etapa a `texto`. O cenário B
continua índigo. Sem essa aprovação, nada muda: fica o vinho.

## 10. Grafismos institucionais (Affinity)

`docs/redesign-v3/grafismos/`, SVG e PNG, versões claro e escuro (tokens correspondentes, não inversão). Figma, página 05.

| Arquivo | Medida | Uso |
|---|---|---|
| `grafismo-cabecalho-coordenadas-*` | 1200 × 160 | fundo quase imperceptível do cabeçalho editorial (Visão geral, topo da análise): meridianos projetados, três paralelos e três nós |
| `grafismo-estado-vazio-*` | 160 × 96 | ilustração dos estados vazios: linhas de caderno que encurtam e o ponto que falta |
| `grafismo-cenarios-*` | 320 × 120 | vazio da parada Futuros e material didático: um presente contínuo (fato) que se abre em três caminhos tracejados (hipóteses A, B, C) |

Nenhuma imagem de banco. Para usar no código, a Karol pode trocar as cores fixas por `currentColor`/variáveis v3.

## 11. Acessibilidade (resumo)

- Contraste: tabela §1.1, todos os textos ≥ 4,5:1 nos dois temas; formas ≥ 3:1. Medido por script, não visualmente.
- Foco visível em todas as superfícies; ordem de tabulação = ordem visual; segmentado e abas com setas do teclado.
- Nada só por cor (§1.2). Regiões vivas: chat `aria-live="polite"`, carregando `role="status"`, erro `role="alert"`.
- Reduzir movimento (§4) e tamanho de texto em 3 níveis.
- **Não testado:** leitor de tela, zoom 200–400%, aparelho real, pessoas (alunos do FuturiLab).

## 12. O que falta

1. Protótipo clicável no Figma (as telas são estáticas).
2. Tema escuro desenhado para todas as telas: no Figma, o escuro está em D01 e nos fundamentos; as outras telas trocam
   pelo modo da coleção (`setExplicitVariableModeForCollection`) sem redesenho, mas não foram conferidas uma a uma.
3. Telas de conta (entrar, criar conta) e Ajuda/Notícias: não desenhadas nesta rodada (usam peças da landing).
4. Decisão do Paulo sobre a logo (§9) e, se aprovada, o ajuste do §9.4.
5. Teste com alunos e com leitor de tela.

## Decisão 01/12/2026 · cenário de referência
O cenário de referência é o **tendencial** (continuidade), qualquer que seja a letra. No exemplo do Flávio 2026 é o **A**, por decisão do Paulo.
- A interface marca a referência pelo dado (o arquétipo continuidade), e não pela letra.
- A cor continua presa à letra: A musgo, B índigo, C óxido.
- Onde esta spec diz "B · Tendencial", leia "o tendencial, seja qual for a letra".
