# Iris v3 · Design system "Editorial analítico"

Fase 2 do redesign (só design). Sofia, 01/12/2026. Quem implementa: a Karol, a partir deste documento. O que não está
aqui não vai para o código sem passar pela Sofia.

- **Figma (fonte de verdade):** https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N
  Páginas: 00 Capa · 01 Fundamentos · 02 Componentes · 03 Telas desktop (1440) · 04 Telas celular (390) · 05 Marca nova
  e grafismos · 06 Entrada estilo chat (§13) · 07 Análise no painel (§14) · 08 Conta (§15) · 09 Estados revisados
  (§16) · 10 Landing v3 (§17). Link de um quadro: `https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N/?node-id=<id com hífen>`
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
| Cenários | **Referência = o tendencial** (continuidade das tendências), marcado pelo dado e nunca pela letra (no exemplo do Flávio, o A); os outros = alternativos que dizem **o que rompem**. Sem tendencial marcado, nenhum é referência. Origem = combinação de hipóteses sobre 2 incertezas críticas. | Regra do método. |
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
| `cenario-a` | `#566A2C` | `#BACB8C` | cor da letra A (musgo); não diz o papel do cenário | 4,96 / 8,10 |
| `cenario-a-suave` | `#EBECE3` | `#2C3B3C` | fundo suave da letra A (faixa e quadrante A) | 5,05 / 6,68 |
| `cenario-b` | `#4A5486` | `#B6BCE4` | cor da letra B (índigo-ardósia); não diz o papel do cenário | 5,97 / 7,62 |
| `cenario-b-suave` | `#E9E9EC` | `#2C3948` | fundo suave da letra B (faixa e quadrante B) | 5,97 / 6,33 |
| `cenario-c` | `#8A4B34` | `#E3A189` | cor da letra C (óxido); não diz o papel do cenário | 5,52 / 6,56 |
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
| **Cartão de cenário** | `3:80` | Referência, Alternativo (a letra só dá a cor) | Mesma estrutura nos três; cor só no fio, letra e rótulo. O cenário que o dado marca como tendencial diz "Cenário de referência · tendencial"; os outros dizem "Alternativo · <arquétipo>" e "Rompe com a referência". Sem tendencial marcado: todos "Cenário · <arquétipo>", sem "rompe". Plausibilidade em palavras. Chip Hipótese sempre. |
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
3. **Tendencial = referência** (continuidade das tendências pesadas), marcado pelo dado, seja qual for a letra.
   **Os outros = alternativos**, sempre com "o que rompe em relação ao tendencial". Sem tendencial marcado, nenhum é
   referência e nenhum "rompe".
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
| **2 · Futuros** (principal) | Etapas do método; "O que decide o rumo" (2 incertezas críticas com os polos); cenário de referência (o tendencial marcado pelo dado; no exemplo, o A) largo, com tendências pesadas, linha do tempo resumida e sinais; alternativos (os outros) com "gerado por" (hipóteses), "rompe com a referência", linha do tempo com inflexão/ruptura e contagem de sinais "reforçam/enfraquecem"; clique abre a exploração. | **maior peso visual**; é onde "Abrir análise" leva depois da síntese |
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
| Cenário de referência + chat (desenhado com o B; histórico, anterior a 01/12) | `11:991` | §7.1 com faixa "Cenário de referência" e chat aberto (camada 3) | Mensagem, Etapas do método | resultado + conversa (API) |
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
- Onde esta spec dizia "B · Tendencial", agora diz a regra geral (correção de 04/12/2026, abaixo).

## Correção 04/12/2026 · A/B (Paulo aprovou)
- Texto corrigido em §0, §1 (tokens `cenario-a/b/c` e `-suave`: só a cor da letra), §5 (Cartão de cenário), §6, §7 e §8.
  Os NOMES dos tokens não mudam.
- Código: `cenarioDeReferencia` (`prospectiva.ts`) e `useMinhasInvestigacoes.ts` não caem mais no B nem no primeiro
  cenário; sem tendencial marcado pelo dado, nenhum é referência e a parada Futuros diz isso ("Nenhum cenário veio
  marcado como tendencial"). Testes em `analise-v3.test.tsx`.
- Capturas e quadros do Figma desenhados antes de 01/12 com "B = referência" são **históricos** (lista no relatório
  `agentes/relatorios/sofia/2026-12-04-iris-landing-ab.md`).

## 13. Entrada estilo chat (Paulo, 01–02/12/2026 · proposta, só design)

Pedido do Paulo: "talvez a pergunta deva ser assim, como uma IA normal". Referência: a tela inicial de um assistente de IA
(saudação centralizada, uma caixa de pergunta em pílula, nada competindo; no menu, ações e conversas recentes). Usamos o
**padrão**, não a marca: nenhum brilho, logo, texto ou cor de terceiros. A identidade continua a da Iris v3 (papel/petróleo,
Source Serif na saudação, logo nova aprovada em petróleo, papel no escuro).

**A ideia em uma frase:** a investigação começa como uma conversa: uma pergunta sobre o futuro, e a Iris delimita o resto
dentro da conversa, uma coisa por vez, até um cartão-resumo com "Gerar análise prospectiva".

Substitui, **se aprovado**, a tela Nova investigação de §8 (`8:233`: stepper "Etapa 1 de 5", campo grande e painel lateral
fixo) e o topo da Visão geral. Os parâmetros continuam os mesmos (questão, recorte, atores, horizonte, objetivo), assim como
o rascunho a cada resposta (`useRascunhos`). Nada foi implementado; `src/` não foi tocado.

- **Figma:** página **06 · Entrada estilo chat** (`28:2`):
  https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N/?node-id=28-2
- **Capturas:** `docs/redesign-v3/capturas/chat-*.png` (24 arquivos, 1×).

### 13.1 Componentes novos (página 06)

| Componente | Nó | Variantes / propriedades | Regras |
|---|---|---|---|
| **Marca nova · lockup** | `28:11` | — | Logo nova aprovada (vetor do Affinity), cor ligada a `color/v3/texto`: petróleo no claro, papel no escuro. 30 px de altura no menu. |
| **Marca nova · símbolo** | `28:16` | — | Símbolo só, mesma cor por variável. 24 px no menu recolhido; 20 px no autor "Iris". |
| **Chat · Caixa de pergunta** | `28:71` | Tamanho = Desktop (720), Celular (358) × Estado = Vazio, Preenchido, Foco | Pílula de 64 px, fundo `elevada`, borda `linha-campo` 1 px. Dentro: **Anexar da base** (44×44, ícone documento, `aria-label="Usar documento da base"`; só aparece se a base tiver documentos) e **Enviar** (44×44, `primario`, ícone `sobre-primario`; vazio = 45% + `aria-disabled`). Foco = borda 2 px `foco` (`:focus-within`). Enter envia, Shift+Enter quebra linha; cresce até 6 linhas e o raio vira 24. Placeholder: "Pergunte sobre um futuro: o que pode mudar, para quem e até quando?" (celular: "Pergunte sobre um futuro…"). |
| **Chat · Sugestão (chip)** | `28:78` | Estado = Padrão, Selecionado, Foco; texto `Rótulo` | 44 px de altura, pílula, borda `linha-forte`, texto `legenda-forte texto-2`. Selecionado = `acao-suave` + borda `acao`. Toque envia o texto como mensagem da pessoa. Grupo com `role="group"` e `aria-label`. |
| **Chat · Autor Iris** | `29:20` | — | Símbolo 20 px + "Iris". A Iris não tem balão: o texto vai direto na página. |
| **Chat · Mensagem da pessoa** | `29:33` | Tamanho = Desktop, Celular; texto `Texto` | Balão à direita, `elevada` + fio `linha-forte`, raio 20 (canto de cima à direita 6). Largura máx. 480 / 260; texto curto encolhe o balão. |
| **Chat · Item deduzido** | `29:50` | Tamanho = Desktop (560), Celular; textos `Rótulo`, `Valor`, `Nota` | O que a Iris tirou da pergunta e só confirma ("HORIZONTE 2030 · estava na pergunta · Corrigir"). Traço de "certo" em `texto-2`, nunca verde (não é estado do sistema). "Corrigir" (44 px) reabre aquele item na conversa. No celular a nota some. |
| **Chat · Resumo da delimitação** | `29:137` | Tamanho = Desktop (720), Celular (358) | Cartão `superficie`, borda `linha-forte`, raio 8. Fio vinho 24×3 + "DELIMITAÇÃO PRONTA"; pergunta em `v3/secao`; linhas Recorte, Atores, Horizonte ("deduzido da pergunta"), Objetivo ("opcional"), cada uma com **Editar** (em linha; Enter salva, Esc cancela); faixa `recuo` com o próximo passo do método; **Gerar análise prospectiva** (Botão Primário, a única ação primária da tela) + "Continuar ajustando" (Fantasma). `role="region" aria-label="Resumo da delimitação"`. |
| **Chat · Item recente** | `28:111` | Densidade = Desktop (36 px), Celular (44 px) × Tipo = Investigação, Conversa, Rascunho × Estado = Padrão, Ativo; texto `Título` | Título em 1 linha com reticências (nome inteiro no `title`/`aria-label`). Investigação sem marca; conversa e rascunho com a palavra em mono `texto-3` (forma + palavra). Ativo = `recuo` + semibold + `aria-current="page"`. |
| **Chat · Menu lateral com Recentes** | `30:322` | Estado = Expandida (264), Recolhida (72), Gaveta celular (304) | Lockup novo + recolher · **Nova investigação** em pílula (leva à entrada vazia) · 5 destinos (Minhas investigações, Mapa de relações, Monitoramento, Linha do tempo, Base de conhecimento) · **RECENTES** (até 8, mais recentes primeiro, investigações, conversas e rascunhos misturados) · "Ver todas" → Minhas investigações · Configurações · prontidão `/health`. Recolhido: só ícones com tooltip; **a lista some**. Gaveta: alvos de 44, véu atrás, Esc ou toque no véu fecha, foco preso e devolvido ao botão. |

Os componentes de §5 continuam valendo (Botão, Item de menu, Ícones). A "Mensagem do chat" de §5 (`3:239`) continua no
painel de chat da análise; as de cima são as da entrada, na coluna de 720.

### 13.2 Telas (página 06)

| Quadro | Claro | Escuro | O que mostra |
|---|---|---|---|
| D1 · Entrada | `31:167` | `31:851` | Fio vinho, saudação "Que futuro vamos investigar?" (Source Serif 40, `h1`), caixa de 720, 3 exemplos ("E se Kasten fechar o porto de Merea?", "Valdora depois das eleições de 2027", "A aliança regional até 2035") e uma linha: "Método prospectivo: da sua pergunta a 3 futuros possíveis e aos sinais que os antecipam. **Como funciona?**" (abre o painel do método `20:2348`). Sem stepper, sem painel lateral. |
| D2 · Delimitação em andamento | `31:288` | `31:876` | A pergunta vira balão; a Iris confirma o que deduziu (horizonte 2030, atores) e pergunta **uma coisa**: o recorte, com chips. Depois, o objetivo (opcional, chip "Pular"). Campo fixo embaixo + "Rascunho salvo neste navegador a cada resposta." Recentes marcam o rascunho atual como ativo. |
| D3 · Delimitação pronta | `31:455` | `31:907` | Cartão-resumo dentro da conversa com "Gerar análise prospectiva". |
| D4 · Validação | `31:638` | `31:930` | "Como está a eleição em Valdora?" → a Iris diz, como mensagem (não erro), que a pergunta é sobre o presente e oferece 2 reformulações em chips; "Para saber o que já aconteceu, a Base de conhecimento responde melhor." |
| D5 · Menu recolhido | `31:764` | `31:953` | Entrada com menu de 72 px: sem Recentes. |
| M1 · Entrada (390) | `32:1241` | `33:1451` | Saudação em 30 px, exemplos empilhados, **caixa fixa embaixo** (alcance do polegar). |
| M2 · Horizonte em chips | `32:1286` | `33:1475` | Pergunta sem prazo → "Até quando você quer olhar?" com **2027 · 2030 · 2035 · Outro ano**. |
| M3 · Cartão pronto | `32:1338` | `33:1498` | O cartão ocupa a tela; enquanto o botão do cartão está fora da vista, "Gerar análise prospectiva" fica **preso acima do campo** (mesma ação, não um segundo primário). |
| M4 · Menu com Recentes | `32:1414` | `33:1514` | Gaveta de 304 px sobre véu. |

### 13.3 Comportamento da delimitação

1. **Primeiro envio:** a pergunta vira mensagem, a tela passa a ser a conversa (`/app/nova` com o rascunho) e o rascunho
   entra nos Recentes.
2. **Validação:** se a pergunta não fala do futuro (sem possibilidade, sem horizonte, sem "e se"), a Iris responde com
   reformulações em chips. Nunca bloqueia nem pinta de vermelho: é conversa.
3. **Deduz e só confirma:** horizonte ("até 2030"), atores e recorte que já estão na pergunta aparecem como *Item
   deduzido* com "Corrigir". A Iris não pergunta o que já sabe.
4. **Uma coisa por vez**, na ordem recorte → atores → horizonte → objetivo (pulando o que foi deduzido). Até 4 respostas
   rápidas em chips; a pessoa também pode escrever. Opcionais têm "Pular".
5. **Chips só na última mensagem:** respondida a pergunta, ela perde os chips; fica a resposta no balão.
6. **Cartão-resumo** quando questão, recorte e horizonte estão definidos. "Editar" em linha; "Continuar ajustando" põe o
   foco no campo; "Gerar análise prospectiva" leva à análise (Entender, §7).
7. **Campo fixo embaixo** durante a conversa, com placeholder conforme a etapa.
8. **Acessibilidade:** coluna com `role="log"`, mensagens da Iris `aria-live="polite"`; ao chegar pergunta nova o foco fica
   no campo; chips navegáveis por Tab; saudação é o `h1`.
9. **Movimento:** mensagem nova entra com esmaecimento + 8 px (180 ms); com "reduzir movimento", troca direta.

### 13.4 Visão geral: duas opções (decisão do Paulo)

Nas duas, **Nova investigação e Visão geral viram a mesma tela de entrada** (o logo e "Nova investigação" levam até ela) e
o item "Visão geral" sai do menu.

| Opção | Quadros (claro / escuro) | Como fica |
|---|---|---|
| **A** · entrada + painel abaixo da dobra | desktop `33:1541` / `34:1853`; celular `34:1944` / `34:2016` | A primeira tela é só a entrada. Rolando, em linhas de texto e sem cartões: Em andamento, Monitoramento (vazio honesto), Base (contagem real) e Atividade. |
| **B** · só a entrada (**recomendada**) | desktop `33:1693` / `34:1919`; celular `34:2075` / `34:2099`; notas `33:1718` | A Visão geral é a entrada e nada mais. Em andamento → Minhas investigações (filtro "Em andamento" aberto); Monitoramento → a página dele, e **uma linha** acima da saudação só quando houver sinal novo de verdade; Base → a página dela e a lista do "Anexar da base"; Atividade → os **Recentes** do menu. |

**Recomendação: B.** É o padrão que o Paulo pediu (uma pergunta, nada competindo), cada bloco já tem casa própria e a
Atividade repete os Recentes. A opção A só vale se ele quiser ver o estado do trabalho ao abrir o app, sem clicar.

### 13.5 Contraste medido (Node, WCAG 2.x; claro / escuro)

Placeholder `texto-3`/`elevada` 5,59 / 5,48 · balão `texto`/`elevada` 14,55 / 11,68 · chip `texto-2`/`fundo` 8,09 / 9,74 ·
Recentes `texto-2`/`superficie` 8,53 / 8,84 · item ativo `texto`/`recuo` 12,00 / 15,22 · marca mono `texto-3`/`superficie`
5,36 / 6,13 · links `acao`/`superficie` 6,81 / 8,48 · borda da caixa `linha-campo`/`fundo` 3,22 / 4,18 · foco/`fundo`
6,46 / 9,34 · ícone de enviar 13,22 / 9,48 · faixa do método `texto-2`/`recuo` 7,34 / 10,30. Alvos do celular ≥ 44 px.

### 13.6 O que falta (entrada estilo chat)

1. Decisão do Paulo: aprovar a entrada estilo chat e escolher A ou B.
2. Desenhar a linha de "sinal novo" da opção B e a caixa com documento anexado da base.
3. Estados de carregando e erro da conversa (Iris pensando; falha ao salvar rascunho) e a caixa com várias linhas.
4. Protótipo clicável D1 → D2 → D3; teste com leitor de tela e com alunos.
5. Implementação (Karol), depois da decisão. A sidebar antiga (`6:340`) e a tela `8:233` ficam até lá.

> Atualização 02/12: o Paulo aprovou a entrada estilo chat e a **opção B**; a Karol já implementou.

## 14. Análise no painel (Paulo, 02/12/2026 · proposta, só design)

Decisão do Paulo: depois de "Gerar análise prospectiva", a análise abre num **painel à direita**, ao lado da conversa, e é
**um chat só**: o chat contextual da análise (§5 "Mensagem do chat", §7.1 camada 3, telas `11:991` e `15:454`) deixa de ser
uma peça separada. Usamos o padrão de layout "conversa à esquerda + área de trabalho à direita", sem marca ou visual de
terceiros. A ideia em uma frase: **a conversa conduz e o painel mostra; os dois apontam um para o outro.**

- **Figma:** página **07 · Análise no painel** (`35:2`): https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N/?node-id=35-2
- **Capturas:** `docs/redesign-v3/capturas/painel-*.png` (22 arquivos, 1×).
- Exemplo usado: a investigação da prévia (Flávio 2026), com A = continuidade = **referência**, B e C alternativos.

### 14.1 Componentes novos (página 07)

| Componente | Nó | Variantes | Regras |
|---|---|---|---|
| **Análise · Etapa de progresso** | `35:45` | Estado = Feita, Em andamento, Aguardando, Próxima fase, Planejada; textos `Etapa`, `Achado` | Uma linha por etapa do método, com estado em forma + palavra: feita = círculo cheio; em andamento = ícone girando em `acao` (parado com "reduzir movimento"); aguardando = círculo vazio; próxima fase / planejada = tracejado (os estados de `src/config/metodo.ts`). Uma linha do que foi encontrado. **Nunca porcentagem nem barra de progresso inventada.** `role="list"`, etapa atual com `aria-current="step"`, mudanças por `aria-live="polite"`. |
| **Análise · Cartão de futuro (pequeno)** | `35:130` | Cenário = A, B, C × Estado = Padrão, Destacado, Foco | Fio, letra e rótulo na cor do cenário; nome; uma linha. Referência = **tendencial pelo dado** ("CONTINUIDADE · REFERÊNCIA"); alternativos dizem "Rompe: …". Clicável (`role="link"`): abre o painel no cenário. Destacado = citado pela conversa (`acao-suave` + borda `acao` 2 px + "citado [n]"). Plausibilidade só em palavras e só se a análise trouxer (o exemplo não traz, então não aparece). |
| **Painel · Paradas (compacto)** | `35:161` | Parada = Entender, Futuros, Fundamentos | As 3 paradas de §7 na largura do painel: 44 px, sem a descrição (vai no `title`). `role="tablist"`. |
| **Painel · Barra da seleção** | `35:162` | — | Aparece sobre um trecho selecionado no painel: "Perguntar à Iris" e "Copiar com fonte" (44 px). Teclado: Shift+F10 abre; Esc fecha. |
| **Chat · Citação do painel** | `35:172` | textos `Origem`, `Trecho` | O trecho vai para cima do campo como citação (origem + trecho em 2 linhas + X de 44 px). Enviado, vira citação dentro do balão da pessoa. |

Reaproveitados: Caixa de pergunta, Chip, Mensagem da pessoa, Autor Iris, Menu com Recentes (§13), Botão (§5).

### 14.2 Telas (claro / escuro)

| Quadro | Claro | Escuro | O que mostra |
|---|---|---|---|
| P1 · Gerar: trabalho visível | `36:7` | `40:1209` | Na conversa (centrada), a delimitação recolhe numa linha e a Iris mostra o **progresso pelo método**: evidências (feita, "38 trechos de 14 documentos…"), sistema e atores (feita), fatores de mudança (em andamento), cenários e indicadores (aguardando). "Parar análise". Dá para continuar conversando. Os números do exemplo são ilustrativos: na tela vêm do motor. |
| P2 · Motor ainda não existe | `36:237` | `40:1239` | O caso real de hoje fora da prévia: "O motor que faz a análise ainda não está ligado nesta versão, e eu não vou inventar um resultado." As etapas aparecem com o estado de `metodo.ts` (Pergunta feita; Evidências próxima fase; o resto planejado). **Salvar como rascunho** (primário) e "Ver a análise de exemplo". |
| P3 · Resultado + painel em Entender | `37:347` | `40:1271` | Mensagem de resultado compacta (o que está em jogo, as 2 incertezas críticas, os 3 futuros em cartões, referência marcada). O painel abre sozinho em Entender, deslizando da direita; o menu recolhe. Com o painel aberto, o botão do resultado vira "Aberta ao lado". |
| P4 · Pergunta destaca no painel | `37:618` | `40:1379` | "E se o STF ceder?" → resposta com [1] [2] [3] e lista de referências; o painel (Futuros) rola até o cenário C e o sinal citados e os destaca. Sugestões de Futuros. |
| P5 · Cenário no painel + seleção | `39:619` | `40:1518` | Cenário C aberto no painel (trilha "← Futuros", barra de módulos, premissas, evidências a favor e contrárias). Trecho selecionado → barra "Perguntar à Iris" → citação acima do campo. Sugestões do cenário C. |
| P6 · Painel fechado | `39:956` | `40:1646` | A conversa volta ao centro (720) com o menu expandido; os cartões ficam lado a lado; chip **"Análise · Futuros"** na barra reabre o painel onde estava; clicar numa referência [n] reabre o painel já no item. |
| P7 · Painel em tela cheia | `39:1126` | `40:1678` | "Expandir" esconde a conversa; conteúdo em coluna de 1000; "Mostrar conversa" desfaz. |
| C1 · Resultado (390) | `40:941` | `40:1771` | Resultado na conversa, cartões empilhados, "Abrir análise" na largura toda. |
| C2 · Análise + folha recolhida | `40:1017` | `40:1800` | A análise ocupa a tela (X volta à conversa, Imprimir/PDF, paradas). Embaixo, a **folha da conversa recolhida**: puxador, última linha e o campo. |
| C3 · Folha aberta | `40:1100` | `40:1847` | A folha sobe (≈ 2/3, arrastável até 90%) com a pergunta e a resposta; acima dela a análise já rolada até o cartão C destacado. "Recolher", toque no véu ou Esc recolhem. |
| Notas | `40:1884` | — | Proporções, menu e rota antiga (abaixo). |

### 14.3 Proporções e comportamento do painel

- **≥ 1280:** conversa **40%** (mín. **380 px**) · divisor de 9 px · painel **60%** (mín. **560 px**). Em 1440 com o menu
  recolhido: 540 + 9 + 819. O divisor arrasta entre 30% e 55% da conversa (`role="separator"`, `aria-valuenow`; setas ← →
  mudam 5%; duplo clique volta a 40%). A largura escolhida fica salva por pessoa.
- **1024–1279:** conversa fixa em 380, painel no resto, menu sempre recolhido.
- **768–1023:** o painel cobre a tela e a conversa vira folha lateral sobreposta (mesma lógica do celular).
- **Abrir:** desliza da direita (240 ms, `--ease-gaveta`); sem movimento com "reduzir movimento". Abre sozinho quando a
  análise termina; depois, por "Abrir análise", por um cartão de futuro, por uma referência [n] ou pelo chip "Análise".
- **Cabeçalho do painel:** "ANÁLISE" + título da investigação; Imprimir/PDF (imprime só o painel); Expandir (tela cheia,
  `aria-pressed`); Fechar (Esc). Segunda linha: paradas + "Como foi feita?". Faixa do método no topo de Futuros; a
  exploração do cenário (§7.1) em módulos, com a barra de módulos fixa ao rolar.
- **Fechar:** a conversa volta ao centro, e o chip "Análise · <parada>" na barra superior reabre onde estava.
- **Menu lateral:** ao abrir o painel, recolhe sozinho para 72 px, com aviso curto ("Menu recolhido para caber a
  análise"). Ao fechar o painel, volta ao estado anterior. Se a pessoa expandir o menu com o painel aberto, o painel
  encolhe até 560 e depois passa a cobrir a conversa.

### 14.4 Conversa ↔ painel

1. **Uma pergunta só.** A conversa da investigação é o único chat; o painel lateral de chat antigo sai.
2. **Contexto automático.** A Iris recebe a parada e o item abertos no painel (chip "Contexto: Futuros").
3. **Referências [n] destacam.** Cada [n] da resposta e a lista "Referências" são links: o painel rola até o cenário,
   sinal ou evidência e o destaca (`acao-suave` + borda `acao` + "citado [n]") até a próxima pergunta. Com o painel fechado,
   o link o abre já no item.
4. **Seleção vira citação.** Selecionar um trecho no painel mostra "Perguntar à Iris · Copiar com fonte"; perguntar põe a
   citação acima do campo (com origem) e o foco no campo.
5. **Sugestões prospectivas mudam com a parada:** Entender ("O que mais pode mudar o rumo até 2030?"); Futuros ("O que
   separa A de B?", "Que sinal aparece primeiro?", "O que tornaria C menos plausível?"); cenário aberto ("O que impediria a
   crise institucional?", "Que sinal antecipa C?"); Fundamentos ("Que evidência contraria a referência?").
6. **Cartões de futuro** na conversa levam o painel até o cenário (Futuros → exploração).

### 14.5 Celular

A análise ocupa a tela, e a conversa é uma **folha que sobe de baixo**. Recolhida: puxador (alvo de 44), "CONVERSA" + a
última linha e o campo, para perguntar sem abrir. Aberta: cerca de 2/3 (arrastável até 90%), com véu sobre a análise,
foco preso, Esc ou "Recolher". Quando a resposta cita algo, a análise rola até o item antes de a folha subir, para que o
destaque fique visível acima dela. As paradas ficam no topo da análise, e a barra fixa embaixo das 3 paradas (M11/M12) sai,
porque o lugar é da folha. X volta à conversa em tela cheia (C1).

### 14.6 A página antiga `/app/investigacoes/:id`

**Recomendação:** deixa de ser uma página separada. A rota abre a **mesma visão conversa + painel**, com a conversa daquela
investigação à esquerda e o painel na parada pedida (`?parada=`; Entender na 1ª visita, Futuros depois).
`/cenarios/:cenario` abre o painel no cenário. Investigação antiga sem conversa salva abre com uma mensagem da Iris que
resume a análise (o mesmo bloco de resultado). Minhas investigações e os Recentes levam para essa rota.

### 14.7 Contraste medido (Node, WCAG 2.x; claro / escuro)

Destaque: `texto-3` sobre `acao-suave` 4,61 / 4,52 · `texto-2` sobre `acao-suave` 7,33 / 6,52 · rótulo C sobre `acao-suave`
5,52 / 5,41 · borda de destaque `acao` sobre `superficie` 6,81 / 8,48. Rótulos A e B sobre `superficie` 5,76 / 9,06 e 6,93 / 8,53.
Puxador `linha-campo` 3,39 / 3,79 (forma ≥ 3:1). Os demais pares estão em §1.1 e §13.5. Alvos do celular ≥ 44 px.

### 14.8 O que falta (análise no painel)

1. Decisão do Paulo sobre as proporções e o recolhimento automático do menu.
2. Parada Fundamentos dentro do painel (os blocos de §7 cabem a 820, mas não foram redesenhados).
3. Estado de erro no meio do progresso (uma etapa falha) e "análise desatualizada" quando a delimitação muda.
4. Folha lateral do tablet (768–1023) desenhada; protótipo clicável P1 → P3 → P4; teste com leitor de tela.
5. Implementação (Karol), depois da decisão.

> Atualização 03/12: os itens 2, 3 e 4 foram desenhados no §16 (página 09).

## 15. Conta: entrar, criar conta, recuperar e redefinir senha (03/12/2026)

Escopo A do `prd-completar-site.md`. **A ideia em uma frase:** a porta da Iris diz a verdade, e diz antes: hoje não
existem contas, então a tela avisa no topo e, depois do envio, diz o que **não** aconteceu e oferece a saída honesta.

- **Figma:** página **08 · Conta** (`45:2`): https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N/?node-id=45-2
- **Capturas:** `capturas/conta-*.png` (telas E1–E3 e M2–M3, quadro de estados claro e escuro).
- **Unifica as duas linguagens (B14 da auditoria):** `/entrar` deixa o `sign-in-page.tsx` (foto gerada por IA, pílula
  branca "Cristal", tokens próprios `--sip-*`) e passa a usar o mesmo `LayoutConta` e as mesmas peças das outras três
  telas. A `RedeIlustrativa` (peça da landing antiga) sai do painel institucional.

### 15.1 Componentes novos (página 08)

| Componente | Nó | Variantes | Regras |
|---|---|---|---|
| **Conta · Campo de senha** | `45:40` | Estado = Vazio, Preenchido, Foco, Erro | O Campo (`2:80`) com o olho dentro: botão de 44 px, `aria-label` "Mostrar a senha"/"Esconder a senha", `aria-pressed`. `autocomplete` `current-password` (entrar) ou `new-password` (criar, redefinir). Foco como em §16.8. |
| **Conta · Regra da senha** | `45:51` | Estado = Pendente, Cumprida | Uma linha por regra de `REGRAS_SENHA` (10 caracteres; letras e um número). Forma + palavra: círculo vazio + "falta" / traço de certo + "ok". **Nunca verde**: não é estado do sistema. A lista entra no `aria-describedby` do campo, `aria-live="polite"`. |
| **Conta · Nota de acesso aberto** | `45:52` | — | Faixa `recuo`, raio 4, círculo i em `acao` + "Contas ainda não existem nesta versão: nenhuma senha é verificada e o acesso à plataforma é aberto." + link "Ir para a plataforma →" (`ROTAS.inicio`). `role="note"`. Aparece **antes** do envio, enquanto `autenticacao.ts` responder `indisponivel`; some quando a autenticação existir. Some também depois do envio (o resultado abaixo a substitui, para não repetir). |
| **Conta · Resultado indisponível** | `45:96` | Tela = Entrar, Criar conta, Recuperar, Redefinir | O Aviso alerta (`3:289`) com o botão secundário "Continuar para a plataforma" nas 4 telas (antes só em 2). Fica **logo abaixo do botão de enviar**, na coluna (não é toast fixo no pé da tela, como hoje em `/entrar`). `role="alert"`, só depois do envio. Textos abaixo. |
| **Grafismo · presente e três futuros** | `45:97` | — | Vetor ligado às variáveis: o presente é fato (linha cheia `texto-2` + ponto `texto` + "HOJE"); três futuros tracejados (6/6) com a cor do cenário só no fio e na letra. A (continuidade, referência) é a reta. `aria-hidden="true"` + legenda visível "Ilustração… Sem dados." Usado no painel da conta, na landing e na imagem de compartilhamento. |
| **Conta · Painel institucional** | `45:111` | — | Coluna de 600 px do desktop (≥ 1024): lockup novo, fio vinho 24×3 (o único da tela), o conceito de `MARCA.conceito` em `v3/titulo`, o grafismo e a legenda; embaixo, o descritor em `texto-3`. Fundo `superficie`, fio à direita `linha`. Fica montado entre as telas (rota-pai). |

### 15.2 Layout comum (`LayoutConta`) e ordem de leitura (M5 da auditoria)

- **Desktop (≥ 1024):** `aside` institucional 600 px + `main` com a barra do topo (80 px, "← Voltar ao site" à direita)
  e a coluna do formulário de **400 px**, centrada; altura mínima 900, a página cresce se o formulário crescer (criar
  conta com erro chega a 976).
- **Tablet e celular (< 1024):** o `aside` sai. Barra do topo de 64 px: lockup (24 px de altura, link para a landing) à
  esquerda, "← Voltar ao site" (alvo 44) à direita; formulário com 16 px de margem.
- **Ordem no DOM = ordem visual:** `header` (marca e "Voltar ao site") → `main` (h1, nota, `form`, resultado, rodapé do
  formulário). **Toda tela de conta tem `<main>`**, inclusive `/entrar` (hoje é `div` + `section`). A marca vem antes do
  formulário no Tab.
- Na troca de tela, só a coluna do formulário troca (8 px + opacidade, 160/220 ms; com "reduzir movimento", só
  opacidade) e o foco vai para o h1 (já é assim).
- Cores: os tokens `--color-v3-*` sob `.iris-v3`, claro e escuro pelo tema do app. Nada de `--sip-*`.

### 15.3 As quatro telas

| Tela | h1 / texto | Campos | Ação primária | Rodapé |
|---|---|---|---|---|
| Entrar | "Entrar" / "Entre para continuar as suas investigações." | E-mail; Senha (com olho); link "Esqueci a senha" à direita | "Entrar" (largura toda) | "Novo por aqui? Criar conta" |
| Criar conta | "Crie a sua conta" / "Só o necessário para começar: nome, e-mail e senha." | Nome; E-mail; Senha + 2 regras; Confirmar senha | "Criar conta" | "Já tem conta? Entrar" |
| Recuperar a senha | "Recuperar a senha" / "Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha." | E-mail | "Enviar link de recuperação" | "← Voltar para a entrada" |
| Redefinir a senha | "Crie uma nova senha" / "Escolha uma senha que você não use em outros serviços." | Nova senha + 2 regras; Confirmar a nova senha | "Salvar nova senha" | "← Voltar para a entrada" |

- **"Manter conectado" sai** de Entrar: não existe sessão no servidor, então a caixa prometeria algo que não acontece
  (e era um alvo de 20 × 20, B12). Volta quando a sessão existir.
- **Sem login com Google** (como hoje).
- Validação própria em português, `noValidate` no `form` (B5 da auditoria): nada de balão do navegador em inglês.

### 15.4 Estados (quadro "Estados dos formulários de conta", claro `48:424` e escuro `48:1482`)

| Estado | Como fica |
|---|---|
| **Normal** | Nota de acesso aberto no topo; campos vazios com placeholder de exemplo ("nome@instituicao.org"). Em criar/redefinir, a senha aparece com foco e as regras marcando enquanto se digita. |
| **Erro de campo** | Campo em Erro (borda `erro`, triângulo + mensagem embaixo, `aria-invalid`, `aria-describedby`); foco vai ao primeiro campo inválido. Mensagens: "Digite um e-mail válido, como nome@instituicao.org.", "As duas senhas precisam ser iguais.", "A senha ainda não atende às regras indicadas." Os valores digitados ficam. |
| **Carregando** | Botão primário em Carregando ("Entrando…", "Criando a conta…", "Enviando…", "Salvando…"), `aria-busy`, sem duplo envio. Os campos continuam legíveis. |
| **Indisponível (hoje)** | A nota do topo some; abaixo do botão, o **Resultado indisponível** da tela: "Login ainda não disponível · A autenticação ainda não existe no servidor, então nenhuma senha foi verificada. Nesta versão, o acesso à plataforma é aberto." / "Cadastro ainda não disponível · … nenhuma conta foi criada e nenhum dado foi enviado…" / "Recuperação ainda não disponível · … nenhuma mensagem foi enviada." / "Redefinição ainda não disponível · … a senha não foi alterada." Sempre com "Continuar para a plataforma". |
| **Link inválido** (redefinir) | Sem formulário: ícone de link em `acao`, h1 "Link inválido ou incompleto", o texto de hoje e o botão secundário "Pedir um novo link" (largura toda). |
| **Sucesso** (futuro) | Só com `ok` do servidor, como no código de hoje ("Confirme o seu e-mail", "Conta criada", "Verifique o seu e-mail", "Senha alterada"). Não desenhado nesta rodada: não existe hoje. |

### 15.5 Telas no Figma

| Quadro | Claro | Escuro |
|---|---|---|
| E1 · Entrar · normal (1440) | `47:26` | `48:1225` |
| E2 · Entrar · indisponível | `47:101` | `48:1251` |
| E3 · Criar conta · erro de campo | `47:185` | `48:1278` |
| E4 · Recuperar · indisponível | `47:287` | `48:1308` |
| E5 · Redefinir · normal | `47:363` | `48:1334` |
| M1 · Entrar · normal (390) | `47:453` | `48:1364` |
| M2 · Entrar · indisponível | `47:506` | `48:1388` |
| M3 · Criar conta · erro de campo | `47:568` | `48:1413` |
| M4 · Recuperar · carregando | `47:648` | `48:1441` |
| M5 · Redefinir · link inválido | `47:692` | `48:1464` |

### 15.6 Contraste (Node, WCAG 2.x; claro / escuro)

Nota: `texto-2`/`recuo` 7,34 / 10,30 · link `acao`/`recuo` 5,86 / 9,87. Resultado: os pares do Aviso alerta (§1.1). Regras:
`texto-2`/`fundo` e `texto-3`/`fundo` (§1.1). Anel de foco: §16.8. Alvos: botões e olho 44 px; links do rodapé com 24 px
de altura mínima.

## 16. Estados revisados e itens da auditoria (03/12/2026)

Escopo B do PRD (os 6 estados que a Karol fez sem desenho, listados na `PASSAGEM.md`) e os itens B10–B12 da auditoria da
Sabrina (`agentes/relatorios/sabrina/2026-12-03-iris-auditoria.md`).

- **Figma:** página **09 · Estados revisados** (`49:2`): https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N/?node-id=49-2.
  Cada linha tem a revisão (o que está no código e os ajustes) e o desenho certo em claro e escuro.
- **Capturas:** do código (prévia, 1×) em `capturas/estado-karol-*.png`; do desenho em `capturas/estado-*.png`.
- **Não capturados no código:** a falha de etapa, a análise desatualizada e o exemplo sob demanda precisam de um motor
  que falha, de um rascunho mais novo ou do build normal com pergunta nova. Revisei pelo código
  (`ConversaDaInvestigacao.tsx`, `AnaliseDaInvestigacao.tsx`).

| # | Estado | Veredito | Linha no Figma |
|---|---|---|---|
| 1 | Fundamentos dentro do painel | aprovado com ajustes | `49:4` |
| 2 | Etapa que falha | aprovado com ajustes (estado novo no componente) | `49:153` |
| 3 | "Análise desatualizada" | aprovado com ajustes | `49:243` |
| 4 | Folha lateral do tablet | refeito | `50:96` |
| 5 | Exemplo sob demanda | aprovado com ajustes | `50:259` |
| 6 | Item citado no celular | aprovado com ajustes | `50:353` |
| B10 | "Aberta ao lado" | novo desenho | `51:270` |
| B11 | Foco dos campos | componentes atualizados | `51:339` |
| B12 | Alvos de 24 px e divisor | novo desenho | `51:382` |

### 16.1 Fundamentos dentro do painel

- Os 5 blocos viram **linhas com fio em cima**, sem cartão nem borda em volta (16 px de respiro vertical): cabem acima da
  dobra em 900 px.
- Cada linha: rótulo da etapa (`v3/rotulo texto-3`, "ETAPA 3 · SISTEMA"), título (`corpo-forte`), resumo (`legenda
  texto-2`) e "SERVE AOS CENÁRIOS" (rótulo `texto-3`) + o texto em `texto-2`. **Sai a cor `acao`** desse texto: parecia link.
- A linha inteira é o botão (`aria-expanded`); a seta à direita tem 44 px.
- Aberto: o conteúdo entra abaixo, sem moldura nova. O mapa protegido entra como está, dentro de `.escopo-mapa`.

### 16.2 Etapa que falha

- **Componente `35:45` ganhou dois estados:** `Falhou` (X e a palavra "falhou" em `erro`: é erro real do sistema, o único
  caso em que o vermelho entra, §1.2) e `Não começou` (círculo vazio esmaecido; as etapas depois da falha não dizem
  "aguardando", porque nada vai continuar sozinho).
- Mensagem: "A análise parou em <etapa>." (`role="alert"`, só esta frase) + "O que já foi feito não se perdeu: a
  delimitação, as evidências e o mapa de atores ficam nesta conversa." A linha da etapa que falhou traz o motivo curto do
  servidor ("Parou aqui: o serviço não respondeu a tempo.").
- Ações: "Tentar de novo" (secundário) e "Salvar como rascunho" (fantasma), com a legenda "Tentar de novo roda a análise
  outra vez, com a mesma delimitação."

### 16.3 "Análise desatualizada"

- Na conversa: faixa `atencao-suave` com fio de 3 px `atencao`, **triângulo âmbar** + "Análise desatualizada"
  (`legenda-forte texto`) + o que mudou ("Você mudou a delimitação depois que esta análise foi feita (recorte: Mercosul →
  América do Sul).", quando o rascunho disser qual campo mudou) + link em linha própria "Ver a delimitação nova e gerar
  de novo". `role="note"`.
- No cabeçalho do painel: chip "Desatualizada" (pílula com borda `atencao`, triângulo + palavra, `title` com a explicação)
  ao lado de "ANÁLISE", para quem chega pelo painel.

### 16.4 Folha lateral do tablet (768–1023)

- A conversa abre por cima do painel, da esquerda: **400 px** (mín. 360, máx. 50% da tela), fundo `elevada`, sombra
  elevada, fio à direita, véu sobre o painel.
- Cabeçalho da folha (64 px): "Conversa" (`v3/subtitulo`) + X de 44 px "Fechar a conversa". Esc, toque no véu e o X
  fecham; o foco volta ao botão que abriu. `role="dialog"`, `aria-modal="true"`, `aria-label="Conversa"`, foco preso.
- O botão do resultado vira **"Ver a análise"** (secundário, com a legenda "Fecha a conversa e mostra o painel.").
- O cabeçalho do painel ganha o botão "Abrir a conversa" (ícone de balão, 44 px), ao lado de Imprimir/PDF e Fechar.
- O botão de tema sai da folha (fica nas Configurações e no menu).

### 16.5 "Ver a análise de exemplo" fora da prévia

- Rótulo do cabeçalho do painel curto: **"ANÁLISE · EXEMPLO"** (hoje corta no meio).
- Logo abaixo das paradas, faixa de informação (`acao-suave`, círculo i em `acao`): "Exemplo da prévia, não a sua análise"
  + "Esta é a análise de exemplo (Flávio 2026). Ela mostra como a Iris apresenta uma investigação, mas não responde à sua
  pergunta." + "Voltar ao meu rascunho" (fecha o painel e volta à conversa). `role="note"`.
- Carregando: na conversa, "Abrindo a análise de exemplo…" com o ícone girando, `role="status"`. Falha: "Não consegui
  abrir o exemplo. Tente de novo." (`erro`, `role="alert"`).

### 16.6 Item citado no celular e "Mais N referências"

- `scroll-margin-top` do item citado = altura do cabeçalho fixo do painel + 16 px (hoje o destaque encosta no cabeçalho
  e perde o fio de cima). Com "reduzir movimento", rolagem direta.
- "Mais N referências" vira botão de 44 px: "Mostrar mais 5 referências" + seta (aberto: "Mostrar menos";
  `aria-expanded`).
- A folha recolhida mostra a última pergunta ("CONVERSA · Que sinal aparece primeiro?").
- No celular, "Como foi feita?" quebra para a linha de baixo das paradas (`flex-wrap`), em vez de sair da tela.

### 16.7 B10 · "Aberta ao lado"

- **Painel fechado:** botão secundário "Abrir análise" + "Os cartões também abrem o painel no cenário."
- **Painel aberto:** não há botão. Rótulo de estado: ícone do painel (`texto-2`) + **"Aberta ao lado"** em
  `legenda-forte texto` (13,22 / 14,40) + "· os cartões levam o painel até o cenário" em `texto-3` (5,08 / 6,76). Sem
  borda, sem fundo, sem foco. No tablet e no celular, vira "Ver a análise" (§16.4).

### 16.8 B11 · Um anel de foco só, para todos os campos

- **Regra (revista em 30/12/2026):** campo com foco = **um contorno só**, de 2 px, na cor `foco`, no lugar da borda. Sem
  afastamento, sem halo e sem brilho. Vale também com erro: enquanto a pessoa digita, o contorno é o de foco; a mensagem
  de erro continua embaixo.
- Antes, o anel ficava 2 px afastado e a borda aparecia por dentro: eram dois contornos.
- Contraste do anel: 6,46 / 9,34 sobre `fundo`; 7,11 / 7,58 sobre `elevada`.
- Componentes atualizados: Campo `2:80` (Foco), Caixa de pergunta `28:71` (as duas variantes Foco) e Conta · Campo de
  senha `45:40` (Foco). No Figma o anel é desenhado por duas sombras (4 px `foco` + 2 px `fundo`).

### 16.9 B12 · Alvos mínimos e o divisor sem arraste

- **Links de texto soltos** ("Ver evidência", "Como foi feita?", "Esqueci a senha"): `inline-flex`, `min-height: 24px`,
  `padding-block: 2px`. No celular, 44.
- **"Fechar notificação":** botão de 32 × 32 (ícone 16) no desktop, 44 no celular.
- **"Manter conectado":** sai (§15.3).
- **Divisor da conversa:** continua arrastável e com as setas. Ganha um **puxador visível** de 24 × 48 no meio do fio
  (pílula `elevada`, borda `linha-campo`, 6 pontos; 3,54 / 3,39). Clique ou Enter abre o menu **"Largura da conversa"**
  (`role="menu"`, itens `menuitemradio`): Mais larga · 55%, Equilibrada · 40%, Mais estreita · 30%. É a alternativa de
  um clique pedida pelo WCAG 2.5.7. O duplo clique continua voltando a 40%.

## 17. Landing v3 (03/12/2026)

Escopo E do PRD: o Paulo liberou a landing (deixa de ser área protegida; o mapa continua protegido). **A ideia em uma
frase:** a landing é a porta da própria Iris: a pergunta sobre o futuro no centro e, logo abaixo, um presente que se abre
em três futuros; depois, o que ela faz, como separa fato de hipótese e o estado real de cada parte.

- **Figma:** página **10 · Landing v3** (`52:2`): https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N/?node-id=52-2
  · desktop claro `52:5`, escuro `52:617` · celular claro `52:308`, escuro `52:761` · imagem de compartilhamento `52:1195`.
- **Capturas:** `capturas/landing-desktop-{claro,escuro}.png`, `landing-celular-{claro,escuro}.png`, `landing-og-iris.png`.
- **Textos:** os de `components/landing/conteudo.ts` e das seções atuais, sem número de marketing nem promessa. **Sem
  planos, preços, pagamento ou assinatura.**

### 17.1 O que muda em relação à landing de hoje

| Hoje (v5, out/2026) | v3 |
|---|---|
| Só escuro, azul-noite com ouro, títulos em gradiente (B13) | Tokens `--color-v3-*` sob `.iris-v3`, **claro e escuro pelo tema do sistema** (e pela preferência, se houver). O `landing.css` com tokens próprios sai. |
| Logo antiga | **Logo nova** (lockup 3 estrelas), petróleo no claro e papel no escuro, pela variável `texto`. O roxo continua fora (só ícone do app e peças de marca impressas, se o Paulo quiser). |
| Globo em canvas com rotas acendendo | **Grafismo "presente e três futuros"** (`45:97`, aqui com os nomes: "A · Continuidade (referência)", "B · Transformação", "C · Ruptura"), estático, `aria-hidden`, com legenda "Ilustração… Sem dados." É a única surpresa da página. |
| Faixa de temas em letreiro que corre | Lista estática numa linha só, separada por " · " (`legenda-forte texto-2`). Sem movimento contínuo. |
| Encenação animada na janela | A mesma janela, **parada**, montada com componentes do app (Mensagem da pessoa, Etapa de progresso, Cartão de futuro), com o selo "Ilustração da interface · dados de exemplo". |
| Cartões com ícone em Recursos | Lista editorial em duas colunas com fio em cima e numeral mono (01–05). |
| Camadas com fio de ouro animado | Três colunas com o **Chip epistêmico** (Fato, Inferência, Hipótese) e fio `linha-forte`. |
| Estado do projeto em cartões com pulso dourado | Lista com o componente **Etapa de progresso** (disponível = círculo cheio, próxima fase e planejada = tracejado), lida de `config/metodo.ts`. |
| Botão dourado | Botão primário do v3 (`primario`). |
| Vinho | **Nenhum** (regra §1.2: vinho nunca na landing). |

### 17.2 Estrutura (desktop 1440; celular 390 empilha tudo à esquerda)

1. **nav** (72 px; 64 no celular), fixa, com fio embaixo: lockup → âncoras (Como funciona, Recursos, Método, Projeto;
   somem no celular) → "Entrar" (link, alvo 44) → "Começar" (primário).
2. **Herói:** rótulo "INTELIGÊNCIA ARTIFICIAL PARA RELAÇÕES INTERNACIONAIS" (celular: "IA PARA…") → h1 em **dois
   estilos novos**: `v3/manchete-landing` (Source Serif 4 SemiBold 72 / 104% / −1,5%) e `v3/manchete-landing-celular`
   (44 / 108% / −1%), "Entenda o presente. / Explore os futuros." → texto (`v3/leitura texto-2`, 640) → Caixa de
   pergunta (`28:71`, 720; celular 358) com o placeholder "Pergunte sobre uma questão internacional…" → 3 chips
   (Mercosul e UE, China na África, ONU e guerras; o toque preenche a pergunta inteira de `PERGUNTAS_CURTAS`) → "Projeto
   em desenvolvimento: a interface está pronta; o motor de investigação é a próxima fase." O placeholder não digita
   sozinho (era movimento sem motivo e atrapalha o leitor de tela).
3. **Grafismo** (1200 × 382; celular 358 × 114) + legenda + temas.
4. **#demonstracao · Como funciona** — "Uma pergunta. Uma investigação inteira." + janela (1040; `superficie`, borda, sombra cartão).
5. **#recursos** — "Análise e prospectiva na mesma resposta." + lista 01–05.
6. **#metodo** — "Cada afirmação sabe o que é." + três camadas.
7. **#projeto** — "O que já existe e o que vem a seguir." + 6 etapas com estado.
8. **Chamada final** — "Faça a primeira pergunta." + caixa + "Começar uma investigação" (primário) + "Entrar" (secundário).
9. **footer** — lockup, "Inteligência estratégica e prospectiva em Relações Internacionais. Projeto em desenvolvimento.",
   nav do rodapé (Começar, Entrar, Criar conta; alvos 44) e "© <ano> Iris".

Seções: fio `linha` em cima, 112 px de respiro (64 no celular), conteúdo até 1200. Títulos de seção em `v3/manchete`
(celular `v3/titulo`), centrados no desktop e à esquerda no celular.

### 17.3 Movimento e acessibilidade

- Entrada única do herói (esmaecer + 8 px, 180 ms); seções entram ao chegar (uma vez). Nada em laço. Com "reduzir
  movimento", tudo já nasce no lugar.
- "Pular para o conteúdo" continua; `main` único; um h1; h2 por seção com `aria-labelledby`.
- Contraste: h1 13,22 / 14,40; texto da janela 8,53 / 8,84; os demais pares em §1.1 e §13.5.

### 17.4 Imagem de compartilhamento (M3 da auditoria)

- **Arquivo:** `frontend/public/og-iris.png`, 1200 × 630, PNG (exportado do quadro `52:1195`).
- Fundo papel, lockup petróleo grande, "Entenda o presente. / Explore os futuros." (72 px), "Análise prospectiva em
  Relações Internacionais: da pergunta a três futuros possíveis, com fontes." (28 px) e o grafismo embaixo; fio de 8 px
  `texto` na base. Lê em miniatura (o título ocupa um terço da altura).
- As tags (`og:image` absoluta, `og:image:width` 1200, `og:image:height` 630, `og:image:alt` "Iris: entenda o presente,
  explore os futuros.", `twitter:card=summary_large_image`) ficam com a Karol no `index.html` (M3).

### 17.5 O que falta

> **Atualização 04/12/2026:** a landing nos tokens v3 foi implementada pela Sofia, com a direção do 21st.dev *sparkles*
> pedida pelo Paulo. O que mudou em relação a §17.1–17.3 está em §18.8 (o globo e a encenação saíram; o herói ganhou
> o horizonte com centelhas, única animação contínua, que para fora da tela e com "reduzir movimento").

1. ~~Decisão do Paulo sobre a landing v3~~ (decidida em 04/12). Continua aberto: o "Começar" ir direto para a
   plataforma (sem conta).
2. Implementação: landing feita (04/12, §18.8) e `LayoutConta` único feito (03/12, §18.7). Faltam os ajustes de §16 que
   a Karol não fez e conferir as tags de §17.4.
3. Protótipo clicável e teste com leitor de tela (continua pendente desde §11).
4. Revisão do código pronto contra este documento (Sabrina) e capturas reais da landing em 390, 768, 1280 e 1920.

## 18. Direção v4: análise e conversa lado a lado, produto de IA (Sofia, 03/12/2026)

> **Ainda não está no Figma.** Esta rodada foi feita direto no código (worktree `/home/user/iris-v3`, branch `iris/v3-redesign`),
> a pedido do Paulo. As decisões abaixo **valem sobre** as das §7, §13, §14, §15.2 e §17 onde houver conflito. Levar
> para o Figma é pendência (página 11, a criar).

**A ideia em uma frase:** a análise é o documento principal; a conversa é a ferramenta ao lado, e no celular as duas
são abas de uma mesma área de trabalho.

### 18.1 Desktop (≥ 1024 px): conversa à esquerda, análise à direita
- Paulo, 04/12/2026: **a análise fica na direita** (desktop e celular).
- `AnaliseDaInvestigacao.tsx`: a análise ocupa a área principal, à direita (mín. 520 px), e a conversa fica numa coluna à
  esquerda (`<aside id="area-conversa">`), mais estreita, com largura salva em `iris:conversa-v4` (padrão 32%, entre 25% e 45%).
- **Divisor** (`role="separator"`, `aria-controls="area-conversa"`): arrasta; → aumenta a conversa 5%, ← diminui;
  Home/End vão aos limites; duplo clique volta ao padrão. Fio de 1 px com alça; foco visível.
- Enquanto a análise está sendo criada, a área principal mostra o **pipeline do método** (§18.4) e a conversa mostra o
  progresso. Quando a análise fica pronta, **ela aparece sozinha** (uma vez; não reabre se a pessoa fechou).
- Referência [n] na conversa → rola a análise até o trecho e o destaca ("citado").
- Saiu o aviso "Menu recolhido para caber a análise" (cobria o campo de pergunta). O menu recolhe em silêncio.

### 18.2 Celular e tablet (< 1024 px): área de trabalho com abas
- Sem colunas e **sem folha de baixo**. No topo, um controle segmentado fixo **Conversa / Análise** (a análise à direita) (`role="tablist"`,
  abas `aba-analise` e `aba-conversa`, setas trocam; alvo ≥ 44 px). Os dois painéis ficam montados (`hidden`), então o
  texto digitado, a rolagem e a seção à vista **se preservam** ao trocar.
- Altura `100dvh` menos a barra; rodapé do campo com `env(safe-area-inset-bottom)`; o teclado virtual empurra só o
  campo (a rolagem é da área, não da página).
- A aba **Análise abre sozinha** quando a análise fica pronta; enquanto é criada, a aba mostra um spinner. Resposta nova
  na Conversa acende um ponto de "novidade" na aba.
- Referência [n] ou "Perguntar sobre esta incerteza" troca de aba sozinha (para a Análise ou para a Conversa).

### 18.3 Leitura contínua (substitui as 3 paradas em abas da §7)
- O tablist Entender / Futuros / Fundamentos **saiu**, sem outra forma de abas. A análise é uma página só, com três
  seções numeradas: **1 · Entender: o que está em jogo**, **2 · Futuros possíveis**, **3 · Fundamentos: por que estes
  futuros**. A barra do topo mostra a seção à vista (IntersectionObserver), em texto, não como abas.
- `?parada=entender|futuros|fundamentos` (e `?bloco=`, `/cenarios/:id`) **rola até a âncora** `#secao-<parada>`.
- **Sem duplicação:** as incertezas críticas aparecem só em Futuros (Entender não as repete; Fundamentos aponta para
  Futuros com um botão). Entender = conclusão + confiança/horizonte + "O que isso muda no futuro" + alertas.
- **Destaques:** conclusão num cartão com fio de 3 px em gradiente de `acao` (`.v3-destaque-conclusao`); incerteza
  crítica num cartão com a pílula `≈ I1 · incerteza crítica` (atenção), os dois polos em caixas com "ou", porquê,
  chip epistêmico e evidência; cenários e sinais como estavam (§7), com raios novos.

### 18.4 Progresso da análise (`progresso.tsx`)
Um dado só (as etapas do motor), três formas, sempre em palavras, nunca em porcentagem:
- **Pílula "Criando a análise · <etapa>"** na conversa, com "N de 5 etapas" e a lista que abre e fecha (padrão
  21st.dev *thinking-prompt-input*, reescrito). Texto com brilho que corre; parado com reduzir movimento.
- **Lista de etapas** com trilho e glifos de 24 px (feita, em andamento, aguardando, falhou).
- **Pipeline do método** na área da análise enquanto ela não existe: 5 nós ligados por fio pontilhado; um ponto corre
  só até a etapa em andamento (padrão 21st.dev *ai-agent-pipeline*, reescrito). Esqueletos **parados** abaixo.
- Sem análise e sem processamento: estado vazio honesto ("Esta conversa ainda não tem análise") + "Ir para a conversa".

### 18.5 Conversa e campo de pergunta
- **Sugestões (chips) enviam direto**, sem sobreposição: a mensagem aparece como da pessoa e o processamento começa.
  No celular, os chips rolam na horizontal acima do campo. Grupo "Sugestões de perguntas", rótulo "Perguntar sobre X:".
- **Campo** (`CaixaDePergunta`): cápsula com raio 32 (24 multilinha), sombra elevada, contorno de foco no conjunto
  (`.v3-composer:focus-within`) e, durante o processamento, um feixe de luz que percorre a borda (`.v3-feixe`; padrão
  21st.dev *handoff-beam*, reescrito em CSS). Enviar = seta para cima.
- Balão da pessoa `rounded-[20px]` com canto de 6 px; a Iris continua sem balão.

### 18.6 Tokens e tipografia (mudanças no escopo `.iris-v3`; `variaveis.css` intocado)
| Token / classe | v3 | v4 | Uso |
|---|---|---|---|
| `--radius-v3-fino` / `padrao` / `painel` | 2 / 4 / 8 | **4 / 10 / 14** | menos "papel", mais produto |
| `--font-editorial` | serifa | **= Inter** (`--font-interface`) | títulos sem serifa |
| `v3-manchete` | serifa | Inter 1,75 rem (2,25 rem ≥ md), peso 650, tracking negativo | pergunta da análise |
| `v3-titulo` / `v3-secao` / `v3-sintese` | serifa | Inter 1,5 / 1,25 / 1,25 rem | |
| `v3-rotulo` | | 0,75 rem, peso 600, 0,06 em | rótulos em caixa alta |
| `v3-fio` (fio vinho) | em todo título | **removido** das páginas do app | `CabecalhoEditorial` tem `fio=false` por padrão |
| `.v3-feixe`, `.v3-brilho-texto`, `.v3-trilho`, `.v3-fio-pipeline`, `.v3-fio-ativo`, `.v3-sugestao`, `.v3-segmentado-area`, `.v3-destaque-conclusao`, `.v3-fundo-conta`, `.v3-cartao-conta`, `.v3-campo-com-icone` | — | novas | ver §18.4–18.7 |
Todas as animações novas param com `prefers-reduced-motion` e com a preferência "Reduzir sempre".

### 18.7 Telas de conta (sobre a §15 da Karol)
- A moldura de 2 colunas (aside de 600 px) virou **cartão centrado** (440 px, raio 20, borda `linha-forte`, sombra
  elevada, fundo translúcido) sobre uma **grade fina com pontos de luz** em CSS (`.v3-fundo-conta`, máscara radial;
  padrão 21st.dev *login-signup*, reescrito). O grafismo "presente e três futuros" fica ao fundo (16% de opacidade, só
  ≥ 1024 px), com a legenda "Sem dados." visível abaixo do cartão.
- **Entrar entra na moldura comum** (antes era página própria com foto): as 4 telas trocam só o conteúdo do cartão.
- Campos com ícone decorativo à esquerda (`icone`: Mail, Lock, User); o `<label>` continua sendo o nome.
- Mantido da §15: nota de acesso aberto, resultado indisponível honesto, resumo único de erros, sem Google, sem
  "Manter conectado".

### 18.8 Landing (refeita em 04/12/2026; pedido do Paulo, referência 21st.dev *sparkles*)
**A ideia em uma frase:** um título grande sobre o presente e os futuros, com o horizonte que se abre em centelhas logo
abaixo, e o convite para começar; o resto da página fala a língua do app.
- **Tokens v3 sob `.iris-v3`**, claro e escuro pelo tema (preferência do app ou sistema). Os tokens `--lp-*` (azul-noite
  e ouro) saíram de `landing.css`; `variaveis.css` não mudou. Logo nova (`MarcaDaPlataforma`).
- **Herói** (`.lp4-palco`: no escuro, de `recuo` para `fundo` com uma luz baixa de `acao`; no claro, de `superficie`
  para `fundo`): selo → h1 "Entenda o presente. / Explore os futuros." (`.lp4-titulo`, Inter 650, até 100 px,
  "futuros." em gradiente `acao` → `cenario-b`, cor sólida com contraste forçado) → **horizonte com centelhas** →
  texto → CTA principal **"Começar uma investigação"** (primário) e "Ver
  como funciona" (secundário) → nota do estado do projeto.
- **Centelhas** (`Centelhas.tsx`): fio de luz em CSS (`cenario-b` largo e desfocado, `acao` fino) + pontos em
  `<canvas>` (~1/700 px², máx. 260; cores lidas dos tokens e relidas quando o tema troca; DPR ≤ 2), mascarados em
  elipse. Para fora da tela e com a aba oculta; com reduzir movimento, um quadro parado. Única animação contínua.
- **Seções** com cabeçalho único (rótulo `acao`, h2 `.lp4-secao-titulo`, apoio), alternando fundo e faixa
  `superficie`: temas (linha estática) → Como funciona (janela PARADA, rotulada "Ilustração da interface" e "Dados de
  exemplo… Não é uma análise real.", com a referência = Continuidade) → Recursos (5 cartões de 16 px, SVG parado em
  tokens) → Método (Chip epistêmico do app + grafismo "presente e três futuros" com legenda "Sem dados.") → Estado do
  projeto (forma + palavra, de `config/metodo.ts`) → chamada final → rodapé.
- **Saíram:** o globo em canvas, a encenação em laço, o letreiro de temas, os brilhos/pulsos em CSS e o ouro.
- **Acessibilidade:** alvos ≥ 44 px (âncoras, botões, chips, links do rodapé); âncoras e "Pular para o conteúdo" com
  `LinkDeSalto` (antes, `<a href="#…">` trocava a rota no HashRouter da prévia); um h1; foco do app.
- **SEO/OG:** sem mudança (index.html e roteador).
- Capturas: `capturas/v4b-antes-landing-*` e `capturas/v4b-depois-landing-*` (topo e página inteira).
- **04/12, decisão do Paulo:** a landing não tem caixa de texto. Saíram o campo de pergunta e os chips do herói e da
  chamada final (`CampoDeConvite.tsx` apagado, com `PERGUNTAS_DIGITADAS`/`PERGUNTAS_CURTAS`); a pergunta se faz no app,
  pelo "Começar uma investigação". `RedeIlustrativa.tsx` (sem uso) também foi apagado. Capturas sem o campo: `capturas/v4c-landing-*`; as `v4b-depois-*`
  ainda mostram o campo. **"Começar" leva direto à plataforma (`/app`), sem pedir conta** (por enquanto; decisão do
  Paulo, 04/12).

### 18.9 Referências 21st.dev (só inspiração)
handoff-beam (isaiahbjork), ai-agent-pipeline (monolythdev), thinking-prompt-input (dhxwhy), sparkles (manuarora700),
login-signup (lyanchouss). **Licença não confirmada** nas páginas: usados só como referência de padrão; nenhum código
copiado, nenhum pacote instalado (framer-motion, radix etc. não foram necessários).
**Correção 07/12/2026 (revisão jurídica, M5):** dois desses tinham sido copiados como vieram (`ui/sparkles.tsx` e
`ui/thinking-prompt-input.tsx`). Saíram e viraram código próprio: `landing/PoeiraDeLuz.tsx` e `v3/CriandoAnalise.tsx`
(§26).

### 18.10 Discrepância A/B (resolvida em 04/12/2026; ver "Correção 04/12/2026 · A/B")
A regra (§6, decisão de 01/12) diz: **referência = tendencial, marcada pelo dado** (no exemplo, o **A**). Até 03/12, diziam
"B = referência": §0 (linha da tabela "Cenários"), §1 token `cenario-b` ("tendencial/referência") e `cenario-b-suave`
("faixa cenário de referência"), §5 Cartão de cenário ("B · Tendencial … B diz Cenário de referência"), §7 Futuros
("cenário de referência (B) largo") e §8 ("Cenário B (referência) + chat"). No código, `cenarioDeReferencia`
(`prospectiva.ts`) e `useMinhasInvestigacoes.ts` usam o arquétipo "Continuidade" e só **caem no B** se ele faltar.

## 19. Horizonte (Sofia, 04/12/2026)

A camada visual atual é a Horizonte: espaço profundo com aurora, vidro, pílulas, o gradiente reservado à IA e o **arco do
horizonte** como assinatura (uma vez por tela). Figma: https://www.figma.com/design/VIijbz0fIKE02WetjbjexC (estudo,
fundamentos com contraste, componentes e telas desktop/celular em escuro e claro). Tokens em `src/styles/horizonte.css`;
decisões, contraste e capturas em `docs/redesign-v3/horizonte-sofia.md`. Regras novas: rótulo sem caixa-alta, títulos em
peso 440, sem numeração 1/01 (no lugar, o astro `.hz-astro`), cartões em vidro (`.hz-cartao-futuro`) sem faixa lateral.

## Bibliotecas de UI (04/12/2026)

Polimento com as bibliotecas novas da Sofia, sem pacote novo: o código foi copiado e reescrito com o que o projeto já
tem (CSS, tokens v3, lucide-react). Ainda não está no Figma: falta levar os quatro itens para a página de componentes.

| Componente | Arquivo | Origem | O que faz |
|---|---|---|---|
| Indicador deslizante | `src/components/ui/indicador-deslizante.tsx` | Animate UI, receita *indicator* (MIT + Commons Clause) | Uma superfície só desliza entre as opções do segmentado (Conversa \| Análise no celular, segmentados das Configurações), na mola `spring.selection` em `linear()` (`--hz-mola-selecao`, 536 ms). Nada se move ao carregar; movimento reduzido salta. |
| Caixa de marcar | `src/components/ui/checkbox.tsx` | Checkbox do coss UI e do shadcn/ui (MIT) + receita *press* do Animate UI | `<input type="checkbox">` nativo com aparência própria: borda `linha-campo`, preenchimento `primario` que cresce de 70%, marca `sobre-primario` que se desenha. Filtros da Base. |
| Seletor nativo | `src/components/ui/native-select.tsx` | Native Select do coss UI (MIT) | `<select>` do sistema sem a seta do navegador, seta lucide por cima, mesma cara do campo v3. Linha do tempo. |
| Pressão | `styles/horizonte.css` | Animate UI, receita *press* | Pílulas, sugestões e o botão de enviar encolhem para 0,97 ao toque. |
| Expansível | `styles/horizonte.css` | Animate UI, receita *disclosure* (CSS de `<details>`) | `.v3-expansivel` abre crescendo a altura com esmaecer e blur de 2 px (350 ms, `ease.soft`); a seta gira no mesmo tempo. Navegador sem suporte abre de uma vez. |

Regras: um efeito por tela continua valendo (o arco do horizonte); estas são respostas a um gesto, não enfeite. Sem cor
nova. Tudo respeita `prefers-reduced-motion` e a preferência "Reduzir sempre".

## 20. v4 · Noite clara (Sofia, 04/12/2026)

Pedido do Paulo: "melhore o design da Iris, a landing page, as análises, a biblioteca de arquivos, o login; vamos para a
v4, melhore cores e etc". **A ideia:** a noite fica, mas a cor só aparece quando significa alguma coisa.

- **Figma:** arquivo Horizonte, página **05 · v4 Noite clara** (https://www.figma.com/design/VIijbz0fIKE02WetjbjexC?node-id=11-25)
  e a coleção de variáveis **v4 · cor** (22 variáveis `color-v3/*`, modos Escuro e Claro). As telas das páginas 03 e 04
  ainda usam a coleção do Horizonte (pendência).
- **Código:** `src/styles/v4.css`, importado por último em `globais.css`. Redefine os valores de `--color-v3-*` (fora de
  camada) e o acabamento dos componentes (em `@layer components`). Não toca em `variaveis.css` nem no mapa.

### 20.1 Tokens de cor (CSS = Figma)

| Token | Escuro | Claro | Uso | Contraste (pior superfície) |
|---|---|---|---|---|
| `--color-v3-fundo` | #0b0e14 | #f5f6f8 | Fundo da página | — |
| `--color-v3-superficie` | #11151d | #ffffff | Cartões, painéis, menu lateral | — |
| `--color-v3-elevada` | #171c26 | #ffffff | Caixa de pergunta, menus | — |
| `--color-v3-recuo` | #151a23 | #eef0f3 | Hover, trilhos, chips | — |
| `--color-v3-linha` | #1f2530 | #e4e7ec | Fio de 1 px | — |
| `--color-v3-linha-forte` | #2d3441 | #ccd2db | Borda de cartão, botão secundário | — |
| `--color-v3-linha-campo` | #5f6a7d | #7b8494 | Borda de campo | 3,35 / 3,49 (≥ 3:1) |
| `--color-v3-texto` | #eceef3 | #0e131c | Texto principal | 14,7 / 16,3 |
| `--color-v3-texto-2` | #b4bccb | #3a4352 | Apoio | 8,9 / 8,7 |
| `--color-v3-texto-3` | #8f99ab | #596272 | Auxiliar | 5,9 / 5,4 |
| `--color-v3-acao` | #8fb5ff | #2856d8 | Links e ação | 8,3 / 5,4 |
| `--color-v3-acao-suave` | #182235 | #e8eefc | Fundo de selo de ação | ação sobre ela: 7,8 / 5,3 |
| `--color-v3-primario` | #3563e6 | #2856d8 | Botão primário, texto branco | branco: 5,2 / 6,2 |
| `--color-v3-primario-hover` | #2c58d6 | #1d44b5 | Hover do primário | branco: 6,0 / 8,3 |
| `--color-v3-atencao` | #f0c36d | #8a5700 | Hipótese, incerteza | 10,4 / 5,3 |
| `--color-v3-cenario-a` | #5ed1bd | #0b6e60 | **A · continuidade** | 9,2 / 5,4 |
| `--color-v3-cenario-b` | #ada2ff | #5440cc | **B · transformação** | 7,6 / 6,2 |
| `--color-v3-cenario-c` | #ff9f87 | #ad3f26 | **C · ruptura** | 8,6 / 5,2 |
| `--color-v3-sucesso` | #7bd8a4 | #1d7547 | Estado real: ok | 9,9 / 5,0 |
| `--color-v3-erro` | #ff8f98 | #bb2335 | Estado real: falha | 7,8 / 5,4 |
| `--color-v3-vinho` | #c78bb5 | #7a2e5c | Assinatura (volta ao valor decidido em 24/11) | 6,3 / 7,8 |
| `--color-v3-foco` | #8fb5ff | #2856d8 | Anel de foco | — |

Medido com a fórmula WCAG 2.x sobre fundo, superfície, elevada e recuo; a coluna mostra o pior dos quatro. Os cenários
A, B e C mudam de tom (verde-água, violeta, coral) mas mantêm o significado e a letra; não dependem só da cor.

### 20.2 Regras de uso

1. **Uma cor de ação, sólida.** Botões primários, o botão de enviar e os links usam `primario`/`acao`. Nada de gradiente
   em botão.
2. **O gradiente da IA (`--hz-ia-1/2/3`) só em três lugares:** a estrela da marca, o arco do horizonte e o estado
   "a Iris está pensando" (borda que gira, texto que brilha). E na palavra de destaque do título inicial quando não há
   animação.
3. **Superfícies chapadas.** Cartão = `superficie` + fio `linha` + sombra curta. Sem vidro desfocado nos cartões, sem
   aurora no fundo do app; o palco da landing guarda uma luz baixa (`--v4-luz-palco`).
4. **Um destaque animado por tela.** Início: o título de partículas (a estrela parou de "respirar"). Análise: só o
   "pensando". Landing: as centelhas do IRIS. Tudo para com `prefers-reduced-motion` e "Reduzir sempre".
5. **Foco:** anel de 2 px `foco` só para o teclado. Alvos de foco programático (`main`, `[tabindex="-1"]`) não desenham
   anel (antes um retângulo azul cercava a análise inteira ao abrir).
6. **Campo:** borda `linha-campo` (3:1). A caixa de pergunta em foco tem uma borda só, na cor de ação, com halo colado.
7. **Medida de leitura:** a conclusão fica em `--v4-leitura` (68ch).

### 20.3 O que mudou em cada tela

| Tela | Mudança |
|---|---|
| Todas (/app) | Paleta v4, superfícies chapadas, menu lateral chapado, botões sólidos, borda de campo com contraste, sem anel no `main`. |
| Análise | Número da parte neutro (sem gradiente); conclusão com fio sólido de ação e medida de leitura; "Aberta ao lado" virou um selo quieto (antes, botão apagado que parecia quebrado). |
| Biblioteca (Base de conhecimento) | Resumo em quatro números reais (indexados, em processamento, com falha, sem texto extraível); lista em colunas (documento, ano, idioma, páginas, situação) com cabeçalho; ícone em quadrado (âmbar quando falta texto); "Limpar filtros". |
| Gestão do acervo | O envio vem em cima e a tabela ganha a largura toda (o título não corta mais em duas linhas); o painel de envio só fica ao lado em telas muito largas (2xl). |
| Login e contas | Tela dividida no desktop: à esquerda a marca (conceito + as três camadas Fato, Inferência, Hipótese) com o arco no pé; à direita o formulário solto, sem cartão nem grade de fundo. No celular, só o formulário. |
| Landing | Temas viram uma linha de texto (sem nuvem de pílulas); cabeçalho das seções em duas colunas no desktop; botões sólidos; luz do palco nova. |
| Início | Título "O que vamos explorar com prospectiva?" com o efeito de partículas (`src/components/ui/particle-title.tsx`). |

### 20.4 Componente novo: título de partículas

`ParticleTitle` (`src/components/ui/particle-title.tsx`), a partir do código que o Paulo trouxe, sem dependência nova
(React + canvas). Props: `text`, `destaque` (palavra em gradiente quando não há animação), `as` (padrão h1),
`classeTitulo` (padrão `v3-manchete`; a fonte, o tamanho e o espaçamento do canvas saem dela), `pausado`.

- O h1 real fica no DOM (escondido visualmente só quando o canvas está ativo).
- Tema por `data-tema`; cores = tokens v4 (tinta `texto`, poeira no gradiente da IA). As manchas de brilho do original
  **não** são desenhadas (seriam um orbe esbranquiçado).
- Quebra em duas linhas no celular; altura de 7 rem (7,5 no desktop).
- Para no texto enquanto a pessoa escreve (`pausado`), fora da tela e com a aba escondida.
- Sem animação (movimento reduzido, sem canvas, sem observadores): só o texto, com `prospectiva` em gradiente.

## 21. Análise para quem escreve o policy brief (FutuRI Lab · Sofia, 04/12/2026)

Público: graduação em RI (FutuRI Lab, FECAP), grupos de 4 a 5 com um docente, ciclos de 2 a 3 meses. Eles **leem para
escrever** um policy brief (sumário executivo, contexto, contrafactuais, projeções, referências ABNT). A identidade
continua a v4 "Noite clara": nada das cores, da serifa ou da marca do FutuRI. O ajuste é de clareza e de conteúdo.

Figma: página **06 · Análise FutuRI** (`12:2`) do arquivo Iris · Horizonte, com o cartão de cenário e a barra nos
modos Escuro (`12:3`) e Claro (`12:39`), ligados às variáveis `color-v3/*`.

### 21.1 Ordem de leitura

1. **Conclusão** (o único destaque: fio de ação, medida de leitura). Vira o sumário executivo.
2. **Conjuntura e atores** (em Entender): o aviso de contexto com a fonte, os 3 acontecimentos verificados mais
   recentes e os 5 atores mais envolvidos (os de mais relações, não "os mais importantes"), com um link para os
   atores e o mapa em Fundamentos. Nenhum dado novo: tudo vem do resultado.
3. **O que isso muda no futuro**: as implicações, com a fonte. Quando todas são inferências, o tipo é dito uma vez,
   no apoio do bloco, e não em cada item.
4. **Futuros possíveis: cenários (contrafactuais)**: o que decide o rumo (as incertezas), A (referência) e então B e C,
   em sequência, um embaixo do outro.
5. **Fundamentos**: contexto, sistema e atores, fatores, indicadores, referências (fontes) e método.

### 21.2 Cartão de cenário (a mesma anatomia para A, B e C)

| Parte | Conteúdo | Origem |
|---|---|---|
| Papel | letra + "Cenário de referência · tendencial" ou "Alternativo · arquétipo"; à direita, a plausibilidade **em palavras** (só se vier) | `papelDoCenario`, `plausibilidade` |
| Nome e narrativa | h3 + a síntese do cenário | `nome`, `sintese` |
| Por que este caminho | A: "Tendências pesadas que continuam"; B e C: "Rompe com a referência: elemento → hipótese" | `tendencias`, `rompeComReferencia` |
| Sinais a observar | até 3 sinais que reforçam o cenário (o citado na conversa sempre entra, destacado) | `sinais[].favorece` |
| Implicações | o impacto em uma frase + até 3 consequências por região | `impacto`, `consequencias` |
| Rodapé | "Explorar este futuro" (abre o cenário no painel) | |

Saíram do cartão: o selo de hipótese (a legenda da seção já diz "caminhos possíveis, não previsões"), a linha do
tempo (mora no cenário aberto), a borda colorida da referência, a caixa colorida do "rompe" e as setas dos sinais.

### 21.3 O que saiu (poluição visual)

| Onde | Saiu | Por quê |
|---|---|---|
| Cabeçalho das 3 partes | número num círculo | competia com o título; a ordem já se lê na rolagem |
| Cabeçalho da análise | pílula "Investigação prospectiva" | vira texto na linha do horizonte |
| Barra da análise | selo "exemplo" | repetia a faixa da prévia e o aviso sob a pergunta |
| O que isso muda | letras A/B em círculo | o texto já cita o cenário |
| Incertezas | selo âmbar "I1 · incerteza crítica", chip de tipo, bordas dos polos | o código fica como texto quieto; os polos em fundo `recuo` |
| Fundamentos | "Etapa N ·" em cada bloco; cinco caixas | o número da etapa não ajuda quem lê; vira lista com fios |
| Cenário aberto | faixa das etapas do método com "Como foi feita?", traço colorido, selo de hipótese, caixa colorida do papel | o "Como foi feita?" já está na barra; o papel vira uma frase com fio neutro |
| Conversa (com a análise ao lado) | lista de incertezas e cartões longos | o painel já mostra; fica a conclusão e uma linha por cenário. Sem o painel à vista (aba Conversa no celular), a mensagem continua completa |

### 21.4 Lugar do "Exportar policy brief"

`SlotExportarPolicyBrief` (`PainelDaAnalise.tsx`, `data-slot="exportar-policy-brief"`), na barra da análise, depois
de "Como foi feita?" e antes do "PDF". Sem filho, não ocupa espaço. O botão da Karol (`BotaoPolicyBrief`) entra como
filho no merge. Estilo: botão quieto da barra, igual ao "PDF" (ícone de 17 px, texto a partir de xl, `aria-label`
"Exportar policy brief"); nada de cor de ação cheia.

### 21.5 Vocabulário de RI (com parcimônia)

"Cenários (contrafactuais)" no título de Futuros; "Conjuntura e atores" em Entender; "Referências (fontes) e método"
em Fundamentos. O resto continua na língua da Iris.

## 22. Cenário aberto, Figma e legado (Sofia, 04/12/2026)

### 22.1 Os 9 módulos do cenário aberto (a regra do §21)

- **Cabeçalho único de módulo:** um h2 (`v3-secao`), uma frase de apoio (`v3-legenda texto-3`, até 62ch) e um fio
  `linha` em cima de cada módulo. Sem número. Premissas e Condições, antes lado a lado, ficam numa coluna como os
  demais. A barra de módulos e as perguntas sugeridas continuam proibidas.
- **Tipo dito uma vez:** quando todas as afirmações de um módulo têm o mesmo tipo (premissas, tendências, evidências,
  encadeamentos), o apoio ou o rótulo diz "Todas são hipóteses" (ou fatos, inferências) e o selo sai dos itens. Com
  tipos misturados, o selo fica em cada item.
- **Linha do tempo neutra** (`LinhaDeMarcos`): fio vertical `linha-forte`, ponto vazado por marco (cheio no ponto de
  inflexão), ano em `v3-dados texto-3`. Saíram as caixas tracejadas em âmbar; cada marco ainda diz "Projeção da
  análise" ou "Condicional".
- **Sinais** (`IndicadorDeAlerta`, também em Fundamentos): linha de lista com fio, sem caixa nem ícone de alerta; o
  efeito ("Reforça o cenário B") é texto com seta; variável, período e onde verificar numa linha `texto-3`.
- **Evidências e limites:** listas com fio; as contrárias se distinguem pelo rótulo "Contrariam", não por caixa âmbar.
- **Mini-matriz:** células vazias em `recuo`, sem tracejado; a do cenário na cor dele.

### 22.2 Figma

- Páginas **03 · Telas desktop** e **04 · Telas celular**: as 969 ligações de cor saíram de "Horizonte · cor" e foram
  para **v4 · cor** (cada quadro com o modo Escuro ou Claro). Mapa: fundo/base → fundo; fundo/superficie e
  vidro/preenchimento → superficie; vidro/borda → linha; linha/forte → linha-forte; texto/principal, secundario,
  terciario → texto, texto-2, texto-3; acao/link → acao; acao/suave e ia/amanhecer → acao-suave; ia/1-azul →
  primario; ia/2-violeta → acao; ia/3-rosa → vinho; estado/atencao → atencao; cenários → cenario-a/b/c. As pílulas
  "Exemplo" e "Rascunho" ganharam fundo a 16% (o texto sumia). As composições dessas páginas ainda são as do Horizonte.
- Página **05 · v4 Noite clara**: novos quadros **v4 · Entrar (dividido)** e **v4 · Base de conhecimento (colunas)**,
  1440 × 900, Escuro e Claro (`14:2`, `14:45`, `14:150`, `14:193`).

### 22.3 Legado migrado

`EnvioDeDocumento.tsx` e `ListaDeDocumentos.tsx` não usam mais `botao`, `campo`, `numeros`, `ciano`, `grafite`,
`abismo`, `rounded-padrao`, `text-corpo/legenda/micro` nem `Esqueleto`: usam `v3-botao`, `v3-campo`, `v3-dados`,
`v3-corpo`, `v3-legenda`, `v3-link`, `v3-esqueleto`, `v3-entra` e os tokens `v3-*`. O favorito tem alvo de 44 px.

## 23. Mapa de relações entre países no painel (Sofia, 06/12/2026)

Pedido do Paulo (fases da evolução da Iris): o "Geopolitical Visualization Engine" mora **dentro do painel da
análise**, onde ela fala de atores e relações, e não numa página separada. **A ideia:** quem lê a análise vê, no mesmo
lugar, quem se relaciona com quem hoje e em cada futuro, e chega à fonte com um toque.

- **Figma:** arquivo Iris · Horizonte, página **07 · Mapa de relações (painel)** (`16:6`):
  https://www.figma.com/design/VIijbz0fIKE02WetjbjexC?node-id=16-6. Componentes (`16:7`): 6 traços (`Mapa/Traço/*`) e
  o conjunto **Mapa/Opção de filtro** (7 estados). Quadros: D1 Hoje (`17:35` escuro, `17:226` claro), D2 cenário B
  (`17:101`, `17:279`), M1 celular 390 (`17:160`, `17:332`). Variáveis novas em **v4 · cor**: `color-v3/areia` e
  `color-v3/cenario-a|b|c-suave` (os valores já existiam no CSS).
- **Código:** `src/components/relations/motor/` (`MapaDeRelacoes.tsx`, `dados.ts`, `layout.ts`,
  `useRelacoesEntrePaises.ts`, `mapa-relacoes.css`), `src/services/grafo.ts`, `src/types/grafo.ts`,
  `src/previa/grafoDeExemplo.ts`, `scripts/gerar-paises-iso3.mjs` → `geo/paises-iso3.json`. Entra em
  `ParadaEntender › ConjunturaEAtores` (carregado sob demanda). O mapa detalhado antigo (blocos, hachura, `/app/relacoes`)
  continua igual em Fundamentos › Sistema e atores; o link virou "Ver os N atores e o mapa detalhado".

### 23.1 Dados

| Vista | De onde vem | Formato |
|---|---|---|
| Hoje | `GET /graph/countries?desde&ate` (Karol, contrato estável em `docs/BACKEND.md`) | `RelacaoEntrePaises`: ISO alfa-3, `tipo`, `intensidade` e `confianca` em palavras, `direcao`, `evidencias` |
| A, B, C | os cenários da própria análise (`r.relacoes[].cenarios`), convertidos para o mesmo formato | intensidade parte da de hoje: reforçada sobe um degrau, enfraquecida desce, nova começa baixa, mudança de natureza fica moderada; confiança pelas fontes do cenário (sem fonte = baixa) |

- **Fontes:** campo opcional `fontes` (citação, veículo, data, título, url). A rota ainda só manda os ids das
  afirmações; sem `fontes`, o detalhe diz quantas afirmações a base tem. **Pedido à Karol:** acrescentar `fontes`
  (o contrato permite campo opcional novo).
- **Prévia:** sem servidor, a resposta é montada do próprio exemplo (só pares de países com fonte; confiança pela regra
  do backend; intensidade ilustrativa, com o motivo anotado no código) e a tela diz "Dados de exemplo".
- Nunca número de plausibilidade, intensidade ou confiança. Os únicos números são contagens e o que a fonte cita.

### 23.2 Gramática

| O que | Como |
|---|---|
| Tipo de relação | traço: cooperação contínuo · competição `7 5` · conflito `12 3 2 3` · dependência contínuo + seta · influência `6 4` + seta · fluxo pontilhado `0.1 6` |
| Intensidade | espessura: baixa 1,4 · moderada 2,4 · alta 3,8 px |
| Vista | cor: Hoje `texto-2`; A `cenario-a`; B `cenario-b`; C `cenario-c` (as cores mantêm o significado) |
| Sentido | seta no destino quando `direcao` não é bidirecional |
| País | ponto `texto` (5,5 px o país em foco, 4,5 os outros) com contorno `superficie`; nome em Inter 12,5/500 `texto-2` com halo `superficie`; fora do recorte: ponto a 40%, nome em `texto-3` (continua AA) |
| Terra | `recuo` (claro: `areia`); países envolvidos `areia` (claro: `linha-forte`); escolhido com 28% de `acao` |
| Seleção | halo `acao` a 20% sob a ligação; anel `acao` em volta do país; o resto apaga |
| Foco do teclado | anel `foco` desenhado no SVG (`.mapa-rel-anel`); o retângulo global de `:focus-visible` fica desligado no `<g>` |

Contraste medido (WCAG 2.x): linhas sobre terra ≥ 3,9:1 nos dois temas; botões de cenário (cor sobre o suave)
5,2 a 8,3:1; texto-3 6,2 a 6,4:1.

### 23.3 Comportamento

- **Filtros:** Vista (Hoje, A, B, C; no celular só a letra, o nome vai no `aria-label`), Período (só em Hoje: "Todo o
  período" e os anos com fonte; em cenário, a linha "projeção da análise para 2027 a 2030, não previsão") e Tipo
  (só os tipos presentes; ligado neutro, desligado risca). Botões de 44 px no toque, 36 com mouse.
- **Quadro sem zoom nem arraste:** o mapa se enquadra sozinho (`layout.ts`). Abaixo de 560 px de largura, só a região do
  país em foco entra no quadro; os outros viram marca na borda (círculo tracejado + "China →"), ainda tocáveis. Não há
  gesto próprio: `touch-action: pan-y` deixa a página rolar. Altura: 320 px no celular; metade da largura (300 a 440)
  no resto.
- **Toque/clique:** num país, o detalhe lista as relações dele; numa ligação, só ela. Cada relação: par, tipo,
  "Intensidade alta · confiança moderada", o que muda no cenário, o texto e as fontes (citação entre aspas, veículo
  com link, data "out. 2026"). Tocar de novo ou "Fechar" desfaz.
- **Alternativa em texto:** "Ver as N relações em lista" (`<details>`), com o mesmo item e as fontes.
- **Movimento:** as ligações aparecem por opacidade (200 ms) ao trocar de vista; nada com "reduzir movimento" (mídia
  do sistema ou `data-movimento="reduzido"`).
- **Estados:** carregando, erro com "Tentar de novo", vazio ("A base não registra relações entre países neste
  período", "O cenário X não traz relações entre países", "Nenhum tipo de relação marcado").

### 23.4 O que falta

- `fontes` na rota `/graph/countries` (Karol) e o teste com a API de verdade (o backend não está hospedado).
- Rótulos colidem quando a base trouxer dezenas de países: a colocação gulosa esconde o nome que não cabe (continua no
  leitor de tela, no detalhe e na lista); avaliar com dados reais.
- Figma: o estado de seleção e o detalhe com fontes estão só no código; desenhar na página 07.

## 24. Conversa com o servidor: afirmações e o tipo "limitação" (Sofia, 06/12/2026)

Fase 5 da Karol (`POST /conversation/ask`, Server-Sent Events). **A ideia:** a resposta a uma pergunta seguinte chega
afirmação por afirmação, cada uma com o seu tipo e a sua fonte. Quando a base não sustenta a resposta, a Iris diz isso
com calma: é até onde as fontes vão, não um erro.

- **Figma:** arquivo Iris · Horizonte, página **08 · Conversa: afirmações e limitação** (`19:2`):
  https://www.figma.com/design/VIijbz0fIKE02WetjbjexC?node-id=19-2. Conjunto **Afirmação/Chip epistêmico** (`19:28`),
  com 5 tipos (Limitação é novo); quadros C1 resposta com afirmações (`20:20` escuro, `20:59` claro), C2 só limitação
  (`20:98`, `20:117`) e M1 celular 390 (`20:136`, `20:175`).
- **Código:** `src/services/conversa.ts` (o fluxo SSE), `src/types/conversa.ts` (`AfirmacaoDaResposta`, campo
  `afirmacoes` no complemento), `src/components/v3/primitivos.tsx` (estatuto e glifo `limitacao`),
  `src/components/analysis/v3/ConversaDaInvestigacao.tsx` (`RespostaComAfirmacoes`), `src/components/v3/CaixaDePergunta.tsx`
  (`maxLength` 500), `src/components/analysis/conversa/motor.ts` (interrompe ao sair da página).

### 24.1 O tipo "limitação"

| | Como |
|---|---|
| Sentido | A base desta análise não sustenta este ponto. Não é erro nem alerta. |
| Chip | Fundo `recuo`, borda `linha-forte` sólida, rótulo "Limitação" em `texto-2` (8,7:1 a 9,1:1). Nem âmbar (hipótese e incerteza = atenção) nem vermelho (erro). |
| Glifo | "Fim da base": uma barra (até onde a base vai) e três pontos (o que fica além), em `texto-2`. Forma própria: o tipo não depende só da cor. |
| Texto da afirmação | `texto-2`. Sem fonte ligada, a linha "A base não tem fonte para este ponto." (`texto-3`, ≥ 5,4:1). |
| Resposta só com limitações | Frase em `texto`: "A base desta análise não sustenta uma resposta a esta pergunta."; as limitações numa caixa `recuo` (raio 10, 16 px); legenda `texto-3`: "A pergunta vai além das fontes reunidas nesta análise, e a Iris não preenche a lacuna com suposições." Sem ícone de erro, sem `role="alert"`. |

Antes, `limitacao` caía no estatuto "incerteza" (âmbar tracejado). Agora tem o seu, e as limitações de Fundamentos
também passam a usá-lo.

### 24.2 Afirmações na conversa

- Cada item: chip do tipo, o texto e, com evidência, **"Ver fonte e trecho [n]"** (o mesmo `VerEvidencia` da análise:
  o que a fonte mostra, o trecho, veículo e data). Sem evidência: "Sem fonte ligada" (ou a frase da limitação).
- Segunda trava no navegador (o servidor já faz a primeira): fato sem evidência e probabilidade em número não entram.
- Sem `afirmacoes` (a demonstração da prévia), a resposta continua montada com os campos da análise, como antes.

### 24.3 O fluxo e os erros

| Situação | O que a pessoa vê |
|---|---|
| Etapas (pergunta → evidências → atores → cenários) | As mesmas etapas do progresso de antes. |
| 404, 405 ou 501 (servidor sem a rota) e `{"tipo":"indisponivel"}` | "A conversa com a Iris ainda não está ligada no servidor…" |
| 422 em JSON antes do fluxo | "O servidor recusou a pergunta." e o motivo, quando vem em texto; sem motivo: "Confira se ela tem entre 3 e 500 caracteres." |
| 503 em JSON | "O servidor da Iris está fora do ar agora:" e o motivo. |
| 2xx em JSON, fora do SSE | Lido como resposta; fora do contrato, "O servidor mandou uma resposta que a interface não reconhece. Nada foi mostrado, para não exibir dado errado." |
| Sem rede | "Não foi possível falar com o servidor da Iris. Confira a conexão e tente de novo." |
| Sem cabeçalhos em 30 s / sem evento por 3 min | "não respondeu a tempo" / "ficou mais de três minutos sem dar sinal…; se a análise já tinha começado, o servidor a termina e guarda". |
| Fluxo termina sem resposta | "A conexão caiu antes da resposta." |
| A pessoa interrompe ou fecha a página | "A pergunta foi interrompida antes da resposta." (a leitura para pelo `AbortController`). |

Todos com "Tentar de novo" e "A pergunta ficou guardada.". Limites do servidor respeitados antes de enviar: pergunta até
500 caracteres (o campo mostra "N de 500 caracteres" a partir de 420), só as **50 perguntas anteriores mais recentes**,
rótulos e textos até 500.

### 24.4 O que falta

- A resposta "analise" do servidor traz um `investigacaoId` novo, e a interface ainda só sabe carregar a investigação de
  exemplo: ler `GET /prospective/analyses/{id}?formato=frontend` fica para a próxima fase.
- Teste com o servidor de verdade (não está hospedado): os testes usam um `fetch` falso com o formato do contrato.

## 25. Abrir a análise real do servidor (Sofia, 06/12/2026)

Quando a conversa responde "analise", a interface abre o `investigacaoId` real com
`GET /prospective/analyses/{id}?formato=frontend` (`src/services/analises.ts`; o envelope traz o estado, e `analise` é o
`ResultadoDeInvestigacao`). Quem consome é `useInvestigacao` (página da análise, do cenário e a visão conversa + painel).
A prévia continua abrindo o exemplo. Figma: página 08, quadros E1 em geração (`21:93` escuro, `21:104` claro,
`21:127` celular) e E2 não encontrada (`21:115`, `21:121`, `21:138`); a variável `color-v3/atencao-suave` entrou em
v4 · cor e está ligada aos chips de Hipótese e Incerteza.

| Estado | Quando | O que a pessoa vê (`EstadoDaAnalise.tsx`) |
|---|---|---|
| Carregando | primeira consulta | "Abrindo a análise" (`role="status"`). |
| Em geração | envelope `gerando` | "A análise ainda está sendo gerada", desde que horas, "Ela abre sozinha quando ficar pronta", **Conferir agora** e "Próxima conferência em N s; o intervalo cresce até 1 min.". Consulta de novo em 3, 5, 8, 13, 21, 34 s e depois a cada 60 s; com a aba escondida, espera a pessoa voltar; depois de 35 min, para e diz que a geração passou de meia hora. Sem contagem regressiva ao vivo. |
| Não encontrada | 404 `analysis_not_found` (inclusive análise de outra pessoa) ou id inválido (422) | "Análise não encontrada": "o link pode estar incompleto, a análise foi removida ou pertence a outra pessoa." |
| Sem motor | 404 sem código, 405, 501 (servidor sem a rota) | O texto antigo: "o motor de investigação não está ligado no servidor". |
| Sem evidência | `evidencia_insuficiente` sem resultado | Neutro, sem cara de erro: a base não tem fontes sobre a pergunta; nenhum modelo foi chamado. (Com resultado, a análise abre.) |
| Não terminou | `falhou` | Erro com a mensagem fixa do servidor e "Para gerar outra, faça a pergunta de novo." |
| Erro de consulta | rede, 5xx, envelope fora do contrato | "Não foi possível abrir a análise agora", o motivo e **Tentar de novo**. |

Na conversa, os mesmos estados aparecem compactos dentro da mensagem da Iris (sem moldura).

## 26. Auditoria, arco largo, mapa sem cortes e página de relações (Sofia, 07/12/2026)

Figma: página **09 · Página de relações** (R1 desktop escuro e claro, R2 celular, R3 sem análise).

### 26.1 Arco do horizonte em qualquer largura

- No início (chat), o arco ocupa **a área de conteúdo inteira** (a janela menos o menu e o chat), não a coluna de
  1200 px. O `LayoutDoApp` passa `--hz-largura-area`; a coluna do layout corta a sobra (`overflow-x: clip`).
- O círculo segue 2,6× a largura (a mesma curva em qualquer tela); a altura do arco é
  `max(240px, 120px + 10% da largura)`, para a curva chegar às bordas. A luz vai quase até a borda
  (`--hz-arco-borda: 5%`; nas outras telas, 18%). A atmosfera ocupa a largura toda.
- Conferido em 390, 834, 1440, 1920×1080, 2560×1440 e 3440×1440, nos dois temas.

### 26.2 Mapa de relações: quadro sem cortes nem sobras

- Na caixa larga (560 px ou mais), o quadro abraça o **território principal** de cada país (o maior polígono do
  contorno: o Alasca e as ilhas distantes não puxam o quadro), não só o ponto. EUA, China e a ponta da Argentina
  aparecem inteiros.
- Sem sobra: o zoom nunca fica menor do que o que cobre a caixa com o mapa-múndi, e o quadro não passa da borda do
  mundo. Proporção sempre 1:1 (sem distorção). No celular, continua a região do país em foco com marcas na borda.
- Atribuição no rodapé do mapa: "Mapa: Natural Earth · países: mledoze/countries (ODbL 1.0)". Créditos completos em
  `CREDITOS-DE-TERCEIROS.md`.

### 26.3 Página Mapa de relações (`/app/relacoes/:id?`)

- Só o mapa novo (o mesmo de Conjuntura, com o título em h2). No topo, `SeletorNativo` "Análise: <pergunta>".
- As análises vêm de `useResultados`, agora **ligado ao histórico de conversas**: cada conversa do histórico com
  `investigacaoId` traz a sua análise pronta; excluir a conversa tira a análise do seletor (e da Linha do tempo). O
  chat lateral de uma análise não conta. Na prévia, o exemplo entra sempre.
- Sem análise: `EstadoV3` "O mapa se monta a partir das suas análises", com "Começar uma investigação".
- O mapa detalhado antigo (`MapaGeopolitico` e as peças só dele) e o `.fundo-cartografico` saíram. `.escopo-mapa`
  continua só no mapa-múndi do detalhe do cenário (`MapaMundo`).

### 26.4 Conta, aviso de IA e código próprio

- Criar conta com a sessão aberta leva direto para `/app` (como Entrar). A tela "Confirme o seu e-mail" fica só
  quando o servidor pede confirmação.
- Configurações › Conta mostra quem entrou (nome e e-mail do servidor) e **Sair**; sem sessão, "Entrar"; sem
  servidor, diz isso.
- Aviso de IA (`v3/avisoDeIA.tsx`): "Texto gerado com IA a partir das fontes citadas; pode conter erros. Confira as
  fontes." Uma linha `v3-legenda texto-3`: no cabeçalho da análise, no fim do cenário aberto e sob o campo da
  conversa (também em "Criando a análise").
- `CriandoAnalise` é código próprio: balão da pergunta, `PilulaPensando` com as etapas, tempo, "Interromper a
  análise" e a `CaixaDePergunta`. `PoeiraDeLuz` (canvas próprio) substitui o sparkles na landing; o fio do horizonte
  usa `--hz-ia-1` e `--hz-ia-2`. Saíram `@tsparticles/*` e o Font Awesome (sem uso).

### 26.5 O que falta

- Origem e licença do código-base do `ui/particle-title.tsx` (trazido pelo Paulo).
- Avisos de licença no build (`THIRD-PARTY-NOTICES`) e a licença do projeto.
- `analysis/conversa/Conversa.tsx`, `Turno.tsx` e `resposta/Exploracao.tsx` não são usados por nenhuma tela (código
  morto antigo); ficaram, com o mapa trocado para o novo, até alguém decidir removê-los.


## 27. Landing v5: problema e solução (Sofia, 07/12/2026)

**A ideia:** "veja de onde vem cada resposta". O herói mantém o IRIS grande e as centelhas; logo depois a página
mostra a dor (análise sem fonte, previsão com cara de certeza) e a resposta da Iris, com miniaturas da interface.

**Figma:** Iris · Horizonte (`VIijbz0fIKE02WetjbjexC`), página "10 · Landing: problema e solução": as 3 opções de
herói (a escolhida marcada), L1 (1440, herói, problema e solução) e L2 (390, herói e problema), com variáveis v3.

**Herói (opção 3, escolhida):** "Pergunte sobre o mundo. Veja *de onde vem* cada resposta." (o trecho em itálico vai
em `.lp4-titulo-futuros`). Opções descartadas: "O futuro em hipóteses, com a fonte de cada frase." (abstrata no
tamanho grande) e "Análise internacional que mostra o caminho." (genérica). A escolhida tem verbo de ação e uma
promessa que dá para conferir na tela.

**Ordem das seções:** herói → temas → problema (`#problema`) → ponte (linha `.lp6-ponte` + `EstrelaIris` 40) →
solução (`#solucao`) → como funciona (`#demonstracao`, faixa) → método (`#metodo`, 4 marcas) → projeto (`#projeto`)
→ chamada final com o arco → rodapé. A navegação mostra as 5 âncoras só a partir de `lg` (em 834 não cabem).

**Componentes novos (src/components/landing):**

| Componente | O que é | Movimento |
|---|---|---|
| `Problema` | 4 cartões `.lp6-problema` (superfície chapada, fio no topo, ícone lucide em caixa de 44 px). Textos em `PROBLEMAS` (conteudo.ts). | Entram uma vez ao rolar (opacidade + 16 px, stagger 90 ms). |
| `Solucao` | Grade de 5 cartões `.hz-cartao-futuro` com palco `.lp6-palco` (recuo + brilho `--hz-ia-2` no canto): frases com `ChipEpistemico` e a fonte com o trecho; 3 caminhos A/B/C a partir de "hoje"; mapa + linha do tempo; conversa; acervo com as 3 licenças. | Uma vez ao entrar na tela (`whileInView`, `once`): marcas e barras, `pathLength` dos caminhos, bolhas da conversa. Com "reduzir movimento", nasce no estado final (`useReducedMotion`). |
| `EstadoDoProjeto` | Agora lê `ESTADO_PROJETO` (conteudo.ts), tirado do README: Pronto ×4, Desligado por enquanto, Preparada, A fazer. `config/metodo.ts` segue só para o app. | Nenhum. |

**Regras:** as miniaturas usam linhas neutras, sem fato inventado; nenhum cenário tem chance em número; as cores
A/B/C mantêm o significado. `Camadas` ganhou a Limitação (4 colunas no `lg`); o `GrafismoFuturos` saiu do método
porque os três caminhos já aparecem na solução. `Recursos.tsx` ficou sem uso (apagar depende de aprovação).

## 28. Landing v6: frase de prospectiva, mais movimento e o mapa do app (Sofia, 07/12/2026)

**Frase do herói (opção 3, escolhida):** "Pense *o amanhã em cenários*, a partir dos sinais de hoje." Subtítulo: "Faça
uma pergunta sobre Relações Internacionais. A Iris reúne os sinais nas fontes e desenha três futuros possíveis, como
hipóteses, com a marca e a fonte de cada frase." Descartadas: "Leia os sinais de hoje. Explore os futuros possíveis."
(perto demais da frase antiga) e "Três futuros possíveis para cada pergunta." (fala da quantidade, não do método).
Figma: página 10, quadro "Hero v6 · 3 opções de prospectiva"; L1 e L2 com a frase nova.

**Movimento (base em `components/landing/revela.ts`):** tudo toca uma vez ao entrar na tela (`whileInView`, `once`),
só com transform, opacidade e `pathLength`. `useInicial()` devolve o estado final com "reduzir movimento" (página
parada). Curva: `CURVA_SAIDA`; entradas de 0,35 a 0,7 s.

| Onde | O que acontece |
|---|---|
| Cabeçalho de cada seção | rótulo + título e o texto de apoio sobem em sequência (16 px) |
| Temas | aparecem um a um (só opacidade) |
| Problema | cartões sobem escalonados; o ícone chega com um giro curto |
| Ponte | a linha desce (scaleY) e a estrela da Iris acende com um giro |
| Solução · frases | frase a frase: a marca assenta, a barra cresce, a nota [n] aparece; depois a fonte |
| Solução · cenários | os ramos A, B e C se desenham a partir de "hoje" |
| Solução · mapa | o mapa de Conjuntura (mesma base e gramática): os países aparecem e as linhas ligam uma a uma; a linha do tempo se desenha embaixo |
| Solução · conversa | a pergunta chega, três pontos "digitando" (pulsam duas vezes e somem) e a resposta marcada |
| Solução · acervo | os documentos deslizam e as licenças assentam |
| Como funciona | a pergunta chega, as cinco etapas se marcam uma a uma com a barra de progresso enchendo, as linhas ganham as marcas e os cenários entram pela direita |
| Método e Projeto | cartões sobem escalonados |
| Chamada final | título, apoio e botões em sequência |
| Hover (cartões, só mouse) | sobe 4 px (Motion `whileHover`) e uma sombra violeta em camada própria muda de opacidade |

**Mapa (`MapaVitrine.tsx`, carregado com `lazy`):** usa a base e as funções do `MapaDeRelacoes` (geo/mundo,
`montarQuadro`, `arco`, `TRACO`, `ESPESSURA`, `.mapa-rel-terra`, `.mapa-rel-rotulo`), com quatro relações de exemplo
da pergunta da demonstração (EUA × China competição; Brasil–China e Brasil–EUA fluxo; Brasil–Argentina cooperação).
O componente inteiro não entrou: ele busca a API (sem hospedagem, mostraria erro no build normal) e o exemplo da
prévia é um caso real com nomes de pessoas, que a landing não mostra. No celular, países distantes viram marca na
borda, como no app. O cartão do mapa é largo (2 colunas e 2 linhas no desktop).

## 29. Landing v7: tom editorial e fotos de RI (Sofia, 08/12/2026)

**A ideia:** a página tem o tom de um centro de estudos de relações internacionais. Os lugares onde a política
internacional acontece aparecem em fotos reais, e a interface da Iris aparece em recortes. Figma: página 10, quadro
"L3 · Landing v7 · 1440 · Escuro · herói editorial", com a foto e as regras abaixo dele.

**O que saiu (a "cara de IA"):** degradê no texto (IRIS, "o amanhã em cenários", "de onde veio") e no fundo do herói;
a poeira de luz e o fio de luz sob o IRIS; o arco luminoso da chamada; a estrela da ponte; o selo em pílula
"Inteligência artificial para…"; o rótulo azul acima de cada título; os cartões de vidro com desfoque; a sombra
violeta e a subida no hover; os ícones de linha do problema; os cartões iguais do método e do estado do projeto.

**O que entrou:**

| Peça | Regra |
|---|---|
| Tipografia | Source Serif 4 (já no projeto, `--font-serifa`) nos títulos: IRIS `clamp(6.5rem, 15vw, 13.5rem)`, peso 600, entrelinha 0,8; títulos de seção `clamp(2rem, 3.6vw, 3.25rem)`, peso 500; subtítulos 1,375rem. Inter no texto: apoio 1,125rem na tinta cheia, corpo 1rem em `texto-2`, nota e legenda em `texto-3`. |
| Moldura | `.lp7-moldura`: 1280 px de conteúdo e margens de 16 px (celular) ou 32 px. Grid de 12 colunas, assimetria dentro dele. Seções a `clamp(5rem, 9vw, 8.5rem)`. |
| Cor | Tokens v3 sem valor novo. Campo alternado com `superficie` (degrau de tom, sem fio nem sombra). Azul só na ação. Véu chapado `rgb(7 10 20 / 0.66)` sob o texto da chamada. |
| Botão | `.lp7-botao`: chapado, canto de 2 px, 48 px de altura; `.lp7-botao-claro` sobre foto. A ação secundária é um link sublinhado (`.lp7-link`). |
| Fotos | `Figura` (WebP em 3 larguras, `srcset` + `sizes`, lazy fora do topo, `aspect-ratio` fixo, recorte 3/2 abaixo de 1024 px) com `Legenda` (o que é + autor e licença com link). Lista e licenças: `docs/creditos-imagens.md`; dados: `components/landing/fotos.ts`. |
| Herói | Texto à esquerda (5 de 12), a Assembleia Geral até a borda direita (7 de 12), altura da tela menos a barra. No celular, a foto vem depois do texto. |
| Problema | Bandeiras (4/5) à esquerda; título, apoio e as quatro dores em lista de duas colunas (título em serifa e uma frase). |
| Solução | Os cinco recortes da interface (`data-ui`) em peças chapadas `fundo` sobre o campo `superficie`, cantos de 6 px; o mapa de Conjuntura segue no cartão largo. |
| Como funciona | Título e o porto lado a lado; a janela de demonstração embaixo (canto de 6 px, sem sombra). |
| Método | As quatro marcas como lista de definição (chip à esquerda, sentido à direita) ao lado do mapa de Ortelius. |
| Pausa | O Itamaraty em 21/9, a única imagem sem texto ao lado. |
| Projeto | Duas colunas, "Pronto" e "Ainda não", em linhas de tabela. |
| Chamada | O Conselho de Segurança em tela cheia, véu chapado, título em serifa branco e o botão claro. |
| Rodapé | O nome volta grande em serifa; links simples; os créditos de todas as fotos. |

**Movimento (mais sóbrio):** títulos e blocos sobem 16 px e aparecem; as fotos assentam (escala 1,03 → 1, 0,9 s); as
miniaturas da solução e da demonstração continuam como na v6. Saíram o hover com subida e a ponte. Tudo para com
"reduzir movimento" (`useInicial`).

**Peso das imagens (medido):** desktop 1440 (DPR 1): 256 KB na abertura e 802 KB com a página toda rolada; celular
390 (DPR 2): 333 KB na abertura e 777 KB no total.

**Sem uso agora (apagar depende de aprovação):** `Recursos.tsx`, `PoeiraDeLuz.tsx`.

### 29.1 Herói da v6 de volta (Sofia, 08/12/2026, pedido do Paulo)

O topo voltou a ser o da v6: o selo, o IRIS centralizado em degradê com o fio de luz e a poeira de luz (PoeiraDeLuz), a
frase com "o amanhã em cenários" em degradê, o apoio, os dois botões arredondados e a nota honesta; a barra do topo
voltou aos botões da v6. As classes `.lp4-palco`, `.lp4-titulo-futuros`, `.lp5-*` e `.poeira-de-luz` voltaram ao
landing.css, só para o herói. A Assembleia Geral saiu do herói e virou uma faixa larga (21/8) logo abaixo dele, com a
legenda e o crédito: é ela que faz a passagem do palco escuro da v6 para a parte editorial. O resto da v7 fica igual.
Com "reduzir movimento", a poeira de luz não aparece e ficam só os fios.

## 30. Landing v8: a língua visual do app e um sistema de movimento (Sofia, 08/12/2026)

**Pedido do Paulo.** "Deixe mais animada, coloque motion… profissional." No meio da rodada, a correção: "Eu não quero
tom editorial, eu quero o tom do website… Tem que ser original da Iris, do novo modelo, do V4."

**A ideia.** A landing é a porta do app e fala a mesma língua visual dele (v4). Quem sai dela e entra em `/app` vê o
mesmo produto: fundo escuro azulado, Inter, cartões chapados de 22 px, pílulas, marcas epistêmicas, cores dos cenários,
botões arredondados e o arco do horizonte. O movimento segue uma curva e quatro durações.

**O que saiu da v7 (tom editorial).** A serifa nos títulos, os cantos retos das fotos, o botão chapado de canto reto, o
link sublinhado como ação secundária, a lista "Pronto / Ainda não" em tabela, o IRIS gigante em serifa no rodapé e a
chamada sobre a foto com véu.

**O que entrou (`landing.css`, sem tocar em variaveis.css).**

| Peça | Como ficou | Classe / token |
|---|---|---|
| Títulos | Inter 560, `clamp(2rem, 3.6vw, 3rem)`, -0,032em (como `.lp4-secao-titulo` da v4) | `.lp7-titulo` |
| Rótulo de seção | a pílula do app com o ponto na cor de ação, com o mesmo nome da âncora da barra | `.v3-pilula.lp7-rotulo` |
| Cartões | superfície, fio de 1 px, raio do painel do app (22 px), sombra de cartão; o fio escurece no hover | `.lp7-peca`, `--lp7-raio` |
| Recorte dentro do cartão | recuo, 14 px | `.lp7-palco`, `--lp7-raio-palco` |
| Fotos | dentro de um cartão do app (22 px, fio), com sombra de tom no pé (fundo a 38%) | `.lp7-quadro` |
| Legenda | ícone de câmera, texto-3, crédito com link de sublinhado suave | `.lp7-legenda` |
| Temas | pílulas do app, como as sugestões da tela de início | `.v3-pilula` |
| Problema | quatro cartões com o número de parte da análise (círculo com a borda no gradiente da IA) | `.hz-numero-secao` |
| Método | as quatro marcas num cartão, uma por linha | `.lp7-peca` |
| Estado do projeto | cartões com a pílula do estado; verde (sucesso) só no que está pronto; 4 + 3 no desktop | `.lp7-estado(-pronto)` |
| Pausa | Itamaraty e Conselho de Segurança lado a lado (16/10) | `Figura` |
| Chamada | a caixa de pergunta do app (leva a `/app`) sobre o arco do horizonte, que só nasce quando a seção chega à tela | `.lp7-pergunta`, `ArcoDoHorizonte` |
| Rodapé | a marca, o descritor, links do app (sem sublinhado) e os créditos | `.lp7-rodape`, `.lp7-link` |
| Seção de destaque | a luz baixa do palco (`--v4-luz-palco`) atrás do cabeçalho, sem faixa de cor | `.lp7-campo` |

**Sistema de movimento.** Uma curva (`--lp8-curva` = `cubic-bezier(0.23, 1, 0.32, 1)`, a `CURVA_SAIDA` do app) e quatro
durações, iguais no CSS e no `revela.ts` (`DUR`):

| Token CSS | `DUR` | Uso |
|---|---|---|
| `--lp8-dur-micro` | `micro` 0,18 s | cor de link, hover |
| `--lp8-dur-curta` | `curta` 0,35 s | seta, traço da navegação, borda de cartão |
| `--lp8-dur-media` | `media` 0,6 s | legenda, texto |
| `--lp8-dur-longa` | `longa` 0,9 s | títulos, fio de luz do herói |

| Onde | O que acontece | Como |
|---|---|---|
| Herói | entra em sequência: selo, IRIS, fio de luz que se abre do centro, frase, apoio, botões, nota | `SEQ(0.12, 0.1)` + `.lp8-abre` (scaleX) |
| Títulos | sobem 28 px e aparecem, um pouco depois do rótulo | variante `TITULO` |
| Fotos | abrem como cortina de cima para baixo; a legenda entra 0,7 s depois; a foto desliza ±5% com a rolagem | `CORTINA` (clip-path), `DEPOIS_DA_FOTO`, `useScroll` + `useTransform` (y) |
| Cartões | sobem em sequência ao entrar | `SURGE` dentro de `SEQ` |
| Como funciona | a janela cresce de 94% para 100% enquanto sobe até o terço de baixo da tela; dentro, as etapas se marcam e a barra enche | `useScroll` (scale) |
| Mapa | as relações se desenham (v6) e o Brasil marca a presença com três ondas | `pathLength`, `.lp8-pulso` |
| Estado do projeto | o ponto da pílula assenta depois do cartão | `ASSENTA` |
| Navegação | ganha fundo ao sair do topo; a âncora da seção no meio da tela ganha um traço (`aria-current="location"`) | IntersectionObserver, `.lp8-ancora` |
| Botões | a seta anda 3 px no hover (só mouse); apertar afunda para 97% | `.lp8-seta`, `:active` |

**Regras.** Só `transform`, `opacity` e `clip-path` se movem (60 fps); nada muda de tamanho depois de carregar (CLS
zero); a foto do topo continua com `fetchpriority="high"`. Com "reduzir movimento" (sistema ou "Reduzir sempre") tudo
nasce pronto: sem cortina, sem parallax, sem pulso, sem fio que se abre, sem poeira de luz. Com isso a página fica
parada e completa. Sem números de marketing nem probabilidade.

**Figma.** Página "10 · Landing: problema e solução", quadro "Landing v8 · tom do app + movimento (08/12/2026)", com as
capturas da página inteira nos dois temas e a nota dos tokens de movimento.

## 31. Hierarquia e densidade em todas as telas (Sofia, 22/12/2026)

**Ideia.** Os futuros comandam a leitura; o resto recua. A direção "Noite clara/Horizonte" e as cores não mudam.
**Ainda não está no Figma:** esta rodada foi feita só no código.

**Barra da análise (decisão do Paulo, 22/12/2026).** Só informa: "Análise / seção à vista" no desktop e a seção no
celular, com "Como foi feita?" por extenso. Sem índice, abas ou menu das partes, em nenhum tamanho.

**Escala na análise.** Pergunta 36/28 → seção 30/26 → **nome do cenário 24** (`.hz-nome-cenario`, peso 560) → bloco 20 →
leitura 17 → corpo 16 → legenda 14. O título que só reúne cenários ("Se as tendências continuarem") usa
`TituloDeBloco discreto`: 16 px, na linha do apoio. Conteúdo é 16 px em `texto`; 14 px fica para apoio e metadado.

| Peça | O que é | Estados e larguras |
|---|---|---|
| `Polo` (em `CartaoIncerteza`) | o polo e, embaixo, as letras dos cenários que nascem dele | sem cenário: só o texto; cenário que ignora a incerteza: frase embaixo |
| `ComparacaoPorRegiao` + `.hz-comparacao` | os cenários lado a lado, por região (só regiões citadas por 2 ou mais) | contêiner até 639 px: um bloco por linha, com as letras; sem dado: "A análise não diz."; sem região em comum: não aparece, e os cartões voltam a listar os efeitos |
| `.hz-comparacao` em "O que se rompe" | a mesma tabela, com a coluna da referência em `texto-2` | não rola mais de lado no celular |
| `.hz-linha-par` | data ou ator à esquerda, texto à direita | até 639 px: empilha |
| `AfirmacaoComEvidencia emLinha` | a evidência à direita da frase | sem espaço: desce |
| `.hz-alvo` | link curto com 24 px de altura; no toque, mais 10 px de área acima e abaixo | hover e foco do `v3-link` |
| `.hz-topo-alinhado` | a trilha começa na mesma linha do conteúdo | abaixo de 1024 px: margem da página |

**Outras telas.** Linha do tempo: o resumo abre pelos números e o desenho ocupa a largura. Base: a busca é a peça
principal, "Enviar documento" é secundário e contagens em zero não aparecem. Minhas investigações: filtro só quando
separa alguma coisa, com a contagem. Configurações: três grupos. Landing: menos vazio entre seções; o herói não mudou.

**Movimento.** Só se move o que diz algo: saíram os três pontos pulsantes de "Hoje" e o ponto do cabeçalho da linha do
tempo. Destaque nunca é borda grossa de um lado só.

## 32. Futuros antes do mapa, conta, IA desligada e busca única (22/12/2026)

- **Ordem da análise** (muda §21.1 e §23): o mapa "Relações entre países" saiu de Conjuntura e atores e abre
  **Fundamentos**. No exemplo, a 1440 px, os futuros começam em 1.757 px (antes 2.644). O componente do mapa não mudou.
- **Minhas investigações:** com conta, lista também as análises guardadas nela, de qualquer aparelho. O item da conta
  confirma com "A análise sai da conta, sem volta." e "Apagar da conta"; se o servidor recusar, o item fica e a linha diz
  por quê. Sem conta, a página diz que tudo fica só neste navegador.
- **IA desligada:** faixa `atencao-suave` acima da caixa e no resumo, antes de a pessoa responder qualquer coisa; no menu,
  "Sem IA: só leitura e busca". Gerar não envia e o rascunho fica.
- **Base:** um campo só. A lista filtra na hora; "Dentro dos textos" vem logo abaixo, 0,6 s depois de a pessoa parar de
  escrever (mínimo de 3 letras). Não há mais o botão "Buscar nos textos".

## 33. Mapa de relações e linha do tempo refeitos (25/12/2026)

- **Mapa** (`relations/motor/MapaDeRelacoes.tsx`): o mesmo componente na página e nos Fundamentos. Vistas Hoje, A, B e C;
  três jeitos de ver a rede (mapa, comparar, tabela). Hoje junta a análise e a base de relações do servidor; se a base
  não responde, segue só com a análise e avisa.
- **Cor:** em A, B e C só o que muda ganha a cor do cenário; o resto apaga. Cada família de relação tem símbolo próprio,
  então a cor nunca diz nada sozinha. A legenda é o filtro.
- **Detalhe:** ao lado do mapa quando há largura; embaixo no estreito. Cada relação diz o porquê e leva à fonte.
- **Quadro inicial:** quem decide são os países. A sede de uma organização longe dali (a ONU em Nova York, num caso do Mar
  do Sul da China) não abre o mapa para o mundo: vira marca na borda, com o nome e a seta. Escolher a relação voa até
  mostrar as duas pontas. Ninguém começa embaixo dos controles, e todo ator tem nome (30/12/2026: 16 redes típicas em 7
  tamanhos de caixa, em `test/mapa-geometria.test.ts`).
- **Linha do tempo** (`tempo/LinhaDoTempo.tsx`): os fatos chegam até Hoje, e de Hoje saem os três futuros. Três arranjos
  pela largura da caixa: para a direita, desce com os três lado a lado, ou desce com um futuro por vez. Cada marco tem
  44 px de área de toque.

## 34. Análise: a matriz é a figura principal (25/12/2026)

- **Matriz de futuros** (`MatrizDeFuturos.tsx`): as duas incertezas são os eixos, e cada futuro mora no quadrante que o
  gera. A partir de 640 px o quadrante traz tudo; abaixo, letra e nome, com as ideias numa legenda. Quadrante vazio diz
  que está vazio.
- **Linhas × futuros** (`PorFuturo.tsx`): opções e forças usam a mesma peça. À esquerda, o que é; depois, uma palavra por
  futuro; a linha abre no lugar.
- **Página de um futuro** (`ExploracaoDoCenario.tsx`): como acontece, o que muda, do que depende, o que observar,
  evidências. O que se repete em toda linha não é escrito em toda linha.
- **Sinais** (`Sinais.tsx`): uma linha por sinal; aberta, diz como ler, onde verificar, até quando e o que conta como
  "não ocorreu".
- **Papel:** cada futuro e os Fundamentos começam numa folha; o título de uma seção não fica sozinho no pé da página.

## 35. Páginas de apoio (26/12/2026)

- **Monitoramento:** a agenda de sinais de uma análise, em ordem de prazo. A Iris ainda não confere os sinais sozinha: a
  página diz isso, e a pessoa marca o que viu. Sem placar por cenário, que pareceria confirmar um futuro.
- **Configurações:** cada escolha vale na hora, e a página é a prévia dela. O estado do sistema é uma frase, com detalhe
  para quem quiser.
- **Base de conhecimento:** a busca é a peça principal; Favoritos acende o mesmo item do menu.

## 36. Acertos de 30/12/2026

- **Conversa:** quando a resposta chega, a última pergunta vai ao alto da lista (16 px) e a resposta começa à vista.
  Enquanto a Iris escreve, a lista acompanha o fim. Dicas curtas no campo: "Sobre a análise…", "Sobre os futuros…",
  "Sobre o cenário B…".
- **Aviso, citação e referência** não levam borda grossa de um lado. Vale para todo bloco.
- **Página inicial:** os temas são uma linha de texto (não parecem mais botões), e os problemas não têm número.
- **Matriz no celular:** a seta fica no canto do cartão e não corta o nome do futuro.
- **Mapa em 1024 px:** a barra de vistas quebra antes de encostar na borda.
- **Letra do cenário:** o raio do quadrado é um terço do lado, em todos os tamanhos.
- **Policy brief:** a impressão mostra a folha inteira. Fonte sem veículo não deixa parênteses nem vírgula soltos.
- **Como funciona** (`Demonstracao.tsx`; Figma `62:2`): a janela mostra a interface de hoje, a conversa à esquerda e os
  três futuros à direita. Saem as cinco etapas em caixas e o "Sem probabilidade" repetido. Continua ilustração: linhas no
  lugar do texto, os dois avisos e nenhum botão de verdade.
- **Seus dados** (`SeusDados.tsx`; Figma `58:2`): baixar os dados e apagar a conta, em Configurações, abaixo de "Conta".
  "Apagar a conta" é texto cinza, mais quieto que "Sair". A confirmação abre na própria página, com o foco em "Cancelar",
  e o vermelho aparece só em "Apagar de vez".
- **320 px:** o crédito das fotos quebra a linha, e a página inicial não rola mais para o lado.
