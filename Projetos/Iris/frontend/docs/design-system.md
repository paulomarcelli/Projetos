# Iris · Design System (rodada da auditoria de 24/11/2026)

> **Histórico.** Auditoria de novembro de 2026. O sistema em vigor é o
> [`redesign-v3/design-system-v3.md`](redesign-v3/design-system-v3.md).

> **Como ler este documento.** Cada item vem marcado:
> - **[No código]**: já existe em `src/styles/variaveis.css`, `globais.css` ou nos componentes (lido em 24/11/2026).
> - **[Proposta]**: desenhado no Figma nesta rodada, ainda **não implementado**. Quem implementa é a Karol, a partir daqui.
> - **[Decisão do Paulo]**: escolha que a Sofia preparou e recomendou, mas não tomou.
>
> **Figma (fonte de verdade do produto):** https://www.figma.com/design/Gz1yJcHJfCO3aAokAfm3t8
> O arquivo "Iris — Interface de análise" citado em `DESIGN.md` **não foi encontrado** (o repositório não traz o link), então esta rodada criou um arquivo novo, "Iris — Interface de análise (auditoria 24/11)". Se o Paulo achar o antigo, as páginas 01 a 06 podem ser copiadas para lá.
>
> **Dados de exemplo.** Valdora, Merea, Kasten e os demais nomes são fictícios. Nenhuma tela desta rodada afirma fato sobre pessoa, país ou empresa real.
>
> **Fora do escopo por pedido do Paulo:** a landing pública (`src/pages/Landing`, `src/components/landing`, prévia pública) e, por isso, o item 2 da auditoria (CTAs da prévia).

## 1. Decisões que cabem ao Paulo

| # | Decisão | Opções | Recomendação da Sofia | Onde ver |
|---|---|---|---|---|
| 1 | Tipografia | **Decidido (Paulo, 24/11): B.** Source Serif 4 nos títulos e na síntese, de 21 px para cima (pergunta, título de análise, síntese). Inter no resto: interface, tabelas, rótulos do mapa. | — | Figma página 02 |
| 2 | Papel do ouro | **Decidido (Paulo, 24/11): 1.** O ouro sai das telas analíticas e fica só como acento de marca na landing (que não muda). Motivo: ΔE 9 do âmbar no escuro e ΔE 13 no claro, parecem a mesma cor. | — | seção 4.3 |
| 3 | Vinho/ameixa como assinatura institucional | usar ou não usar | **Decidido (Paulo, 24/11): usar como assinatura institucional**, em detalhes editoriais pequenos (seção 4.4). | Figma página 07 |
| 4 | Logo | **Decidido (Paulo, 24/11): fica a atual.** Propostas A, B e C só como registro. | — | Figma página 06, `docs/logo-proposta/` |

## 2. O que o `DESIGN.md` diz e o código não faz mais

Conferido linha a linha em 24/11/2026. O `DESIGN.md` descreve os papéis certos, mas **quase todos os valores estão defasados** em relação ao CSS. Para o Figma e para a Karol, vale o CSS (coluna "No código" da seção 3).

| Ponto | `DESIGN.md` | CSS (vale) | Efeito |
|---|---|---|---|
| Fonte dos títulos | Source Serif 4 (§5, §3) | Inter; `--font-editorial` aponta para Inter | decisão 1 |
| `texto` escuro / claro | `#F3F6FA` / `#0B1220` | `#E3E8EF` / `#182234` | quem montar no Figma pelo documento erra a cor |
| `texto-2` | `#B4C1D3` / `#334256` | `#AAB5C5` / `#3A4759` | idem |
| `texto-3` | `#8797AE` / `#56647A` | `#94A0B4` / `#556276` | idem |
| Superfícies claras | `#F4F6F9`, `#FFFFFF`, `#E4E9F0`… | `#F1F3F6`, `#FAFBFC`, `#E5E9EF`… | idem |
| Cartografia escura | `terra #182536`, `no #0F1A2A`, `mapa #0F1D31` | `#121C29`, `#0A121C`, `#0B1522` | idem |
| Contrastes citados | 13,6:1 (`texto`), 4,9:1 (`texto-3`) | medidos agora: 15,9:1 e 7,4:1 sobre `abismo` | números do documento são de valores antigos |
| Ouro | "estrutura, sem significado" | o CSS diz "nunca em texto de conteúdo", mas `AnaliseDoCenario.tsx` usa `text-ouro` | regra e uso se contradizem |
| Pulsos do mapa | loops de 2,2 s e 2,4 s (§10) | — | sem controle de pausa por teclado (WCAG 2.2.2); a confirmar com o Paulo (backlog item 4) |

**Proposta:** reescrever §4.1 a §4.4 e §5 do `DESIGN.md` para apontar para este documento, em vez de repetir valores. Não foi feito aqui para não mexer num arquivo que a equipe de código mantém.

## 2.1 Mapa: fica o atual

**Atualização 24/11/2026.** O Paulo viu a proposta de mapa desta rodada e a descartou: os mapas que ele já montou na Iris já estavam ótimos. **O mapa atual fica como está e é a referência** (`MapaGeopolitico.tsx`, `LegendaDoMapa.tsx`, `Gramatica.tsx`; gramática em `DESIGN.md` §8). A proposta (atalhos de região, lista como leitura principal, legenda reagrupada, prioridade de rótulos, cartão de mapa no celular) está guardada no Figma na página "Descartado · mapa (Paulo, 24/11)" e **não é tarefa para a Karol**.

## 3. Tabela única de tokens de cor

Nome no Figma: `color/<nome>` (coleção **Cor**, modos **Escuro** e **Claro**). Nome no CSS: `--color-<nome>`. Mesmos nomes, mesmos valores. Todos **[No código]**; a coluna "Combinações" traz regras **[Proposta]** (marcadas com ◆).

| Token | Escuro | Claro | Função semântica | Quem usa (exemplos) | Combinações permitidas |
|---|---|---|---|---|---|
| `abismo` | `#080C12` | `#F1F3F6` | fundo da página, campos | `body`, `.campo`, botão primário (texto) | texto, texto-2, texto-3 (AA) |
| `mar` | `#0B1119` | `#E9EDF2` | alterna seções de conta e landing | telas de conta | idem |
| `institucional` | `#0F1620` | `#FAFBFC` | painéis, cartões | `.cartao`, painel contextual, cartão epistêmico | texto, texto-2, texto-3, ciano-texto, ambar, positivo, negativo |
| `grafite` | `#16202C` | `#E5E9EF` | hover, botão secundário, faixas, esqueleto | `.botao-secundario`, ficha de região | idem; ◆ no claro, ouro e ciano só como forma |
| `grafite-alto` | `#1D2836` | `#D9DFE7` | hover do secundário, 2º nível | `IndiceDaInvestigacao`, `SeletorTema`, mapa | texto, texto-2, texto-3; ◆ no claro, ciano (4,24:1) e ouro (3,78:1) só como forma |
| `texto` | `#E3E8EF` | `#182234` | texto principal | tudo | sobre qualquer superfície |
| `texto-2` | `#AAB5C5` | `#3A4759` | apoio, inferência, limitação | `.rotulo`, legendas | sobre qualquer superfície |
| `texto-3` | `#94A0B4` | `#556276` | auxiliar, metadados | 67 arquivos | sobre qualquer superfície (mín. 4,61:1) |
| `linha` | cinza-azul 14% | tinta 12% | divisórias finas | bordas de cartão | só como borda |
| `linha-forte` | cinza-azul 26% | tinta 22% | bordas de campo e ficha; ◆ borda de hipótese tracejada | `.campo`, `.ficha` | só como borda |
| `ciano` | `#52C7E8` | `#0A6F91` | ação, seleção, foco, conexão (borda, ícone, preenchimento do botão) | `.botao-primario`, foco, ligações do mapa | ◆ como **texto**, nunca: usar `ciano-texto` |
| `ciano-hover` | `#74D3EE` | `#085F7C` | hover do botão primário | `.botao-primario` | — |
| `ciano-suave` | ciano 12% | ciano 10% | fundo de seleção | `.ficha[aria-pressed]`, linha "nova" da comparação | texto `ciano-texto` ou `texto` |
| `ciano-texto` | `#8FDAF0` | `#075B78` | links, citações, ações em texto | `Evidencias`, `Monitoramento` | sobre qualquer superfície (≥ 5,64:1) |
| `ambar` | `#E9B45B` | `#8A5600` | hipótese, incerteza, horizonte, cenário condicional | 35 arquivos | texto e borda; ◆ sempre com rótulo ou forma (tracejado, losango) |
| `ambar-suave` | âmbar 12% | âmbar 12% | fundo de incerteza analítica | aviso `incerteza`, hipótese | texto `ambar` (≥ 5,0:1) ou `texto` |
| `ouro` | `#F2C45A` | `#8A6A00` | acento estrutural (versão em vigor, número de seção, passo concluído) | 13 arquivos | ◆ **só forma** (barra, ponto, numeral); nunca texto de conteúdo, nunca junto de glifo epistêmico; ver 4.3 |
| `vinho` **[Proposta]** | `#C78BB5` | `#7A2E5C` | assinatura institucional: detalhe editorial pequeno | cabeçalho da investigação, numeral de seção, "em vigor", rodapé de fontes, capa do relatório | texto e forma sobre abismo, institucional, grafite e grafite-alto (mín. 5,53:1 no escuro e 6,60:1 no claro); nunca em seleção, foco, hipótese, incerteza, sucesso, erro, mapa ou landing |
| `vinho-suave` **[Proposta]** | vinho 12% | vinho 10% | fundo opcional de selo institucional | — | texto `texto` ou `vinho` |
| `positivo` | `#6CCB9A` | `#1B6F45` | só estado real do sistema | `Aviso`, `StatusDocumento` | nunca para "cenário bom" |
| `positivo-suave` | 12% | 10% | fundo de estado positivo | `Aviso` | texto `positivo` |
| `negativo` | `#EF8A7C` | `#A8352A` | só erro real do sistema | `ErroDeCarregamento`, `PainelBase` | nunca para "cenário ruim", nunca para hipótese |
| `negativo-suave` | 12% | 8% | fundo de erro | `Aviso`, estado de erro | texto `negativo` ou `texto` |
| `terra` | `#121C29` | `#DDE4EC` | país no mapa | `Territorios.tsx` | — |
| `terra-envolvida` | `#1E2E41` | `#C9D4E1` | país da investigação | `MapaEscopo.tsx` | — |
| `terra-foco` | `#273B54` | `#B3C3D6` | país selecionado | `Territorios.tsx` | — |
| `no` | `#0A121C` | `#FFFFFF` | preenchimento do nó | `MapaGeopolitico.tsx` | contorno `ciano` |
| `luz` | `#F3FBFE` | `#0A6F91` | brilho da linha em foco | `MapaGeopolitico.tsx` | — |
| `mapa-centro` / `mapa-meio` / `mapa-borda` | `#0B1522` / `#080F19` / `#050A11` | `#F8FAFC` / `#EEF2F7` / `#E3E9F0` | vinheta do fundo do mapa (única exceção a "sem gradiente") | `.mapa` | — |

**Medidas (coleção `Medidas`)**, **[No código]**: `radius/fino 3`, `radius/padrao 6`, `radius/painel 10` (`--radius-*`). `space/1,2,3,4,6,8` = 4, 8, 12, 16, 24, 32: **[Proposta]**, escala padrão do Tailwind 4 (`--spacing: 0.25rem`); no código use os utilitários (`p-1`, `gap-2`…), a sintaxe de código das variáveis `space/*` no Figma é só aproximada.

### 3.1 Estilos de texto no Figma

**[No código]** `Iris/micro 13/145%`, `rotulo 13 (500, +4%)`, `legenda 14`, `corpo 16`, `leitura 17`, `secao 21 (500)`, `titulo 30`, `manchete 40`, `dados` (IBM Plex Mono 13). Inter em tudo, como em `variaveis.css`. **[Proposta]** `Proposta B/titulo`, `sintese`, `manchete` em Source Serif 4, só se a decisão 1 for B.

## 4. Papéis das cores

### 4.1 Ciano, âmbar, verde e vermelho **[No código]**
Ciano = interação, seleção, foco, conexão, vínculo com fonte. Âmbar = hipótese, incerteza, horizonte, cenário condicional. Verde e vermelho = estado real do sistema (sucesso e erro). Seleção nunca é âmbar. Cenário nunca é verde nem vermelho.

### 4.2 Distinção por forma, não só por cor **[No código]**
Fato = círculo cheio; inferência = círculo tracejado; hipótese = losango vazado âmbar; incerteza = duas ondas âmbar; evidência = ciano-texto. Reforçado no componente **Cartão epistêmico** (seção 6).

### 4.3 Ouro **[Decisão do Paulo]**
Medido: ouro × âmbar = ΔE 9,1 (escuro) e 13,3 (claro); razão de contraste entre os dois 1,15:1 e 1,21:1. Para a vista, são a mesma cor. O ouro hoje marca número de seção ("01"), "em vigor" no histórico, passo concluído, o botão de enviar, e aparece como `text-ouro` em "Análise aprofundada".
- **Opção 1 (recomendada):** o ouro sai das telas analíticas. Estrutura passa a usar `texto-2`/`ciano`; o ouro fica como acento de marca na landing (que esta rodada não toca).
- **Opção 2:** o ouro fica só como forma (barra, ponto, numeral grande), nunca em texto de conteúdo, nunca ao lado de glifo de hipótese ou incerteza, nunca tracejado. Um ajuste de matiz para afastá-lo do âmbar precisaria de teste; esta rodada não propõe valor novo.
No Figma, as telas desta rodada usam o ouro como hoje (números de seção, "em vigor") para mostrar o efeito; trocar é um ajuste de uma variável.

### 4.4 Vinho/ameixa **[Decidido (Paulo, 24/11): usar como assinatura institucional]**
Token novo **[Proposta]**: `--color-vinho` (Figma `color/vinho`, coleção Cor, modos Escuro e Claro) e `--color-vinho-suave`. Escuro `#C78BB5` (ameixa clara), claro `#7A2E5C` (ameixa funda). É a cor da casa, não de estado.

**Contraste (razão WCAG 2.x, script em Node):** sobre abismo / institucional / grafite / grafite-alto, escuro 7,27 / 6,74 / 6,10 / 5,53; claro 7,96 / 8,54 / 7,26 / 6,60. Passa como texto pequeno (AA) em todas.

**Distância de cor (ΔE CIE76) para não confundir:** vermelho de erro 38,0 (escuro) e 45,4 (claro); âmbar 68,6 e 65,5; ciano 54,9 e 55,2; ouro 76,7 e 74,4; verde 75,2 e 79,2. Matiz 318° (escuro) e 324° (claro), a 49° e 41° do vermelho de erro e a 80° e 73° do âmbar. O menor vizinho é o vermelho de erro; por isso o vinho nunca aparece em mensagem de estado.

**Onde usar (detalhe pequeno, nunca área grande):**
- fio de 40 × 3 px no alto do cabeçalho da investigação e marcador de 3 × 14 px antes do selo "Iris · Investigação prospectiva" (o texto do selo também em vinho);
- número das seções ("01 Síntese"), no lugar do ouro que saiu das telas analíticas;
- "em vigor" e a versão atual no histórico, também no lugar do ouro;
- rótulo e fio do rodapé de fontes (as citações [3], [5] continuam em `ciano-texto`);
- capa do relatório exportado (tema claro): faixa de 10 px no topo, fio e selo.

**Onde nunca usar:** seleção e foco (ciano); hipótese e incerteza (âmbar); sucesso e erro (verde e vermelho); mapa (`MapaGeopolitico.tsx` e cia. ficam como estão); landing; texto corrido, links e citações; bordas de cartão ou de ficha (parece seleção).

Telas de antes e depois: Figma página 07 (`15:5`).

### 4.5 Dois temas **[No código]** (`:root` escuro e `[data-tema="claro"]`). No Figma, a coleção **Cor** tem os modos Escuro e Claro, e cada tela é um quadro com o modo fixado. Tinta e ciano da logo são valores fixos da marca, fora dos temas.

## 5. Tipografia **[Decisão do Paulo]**

Teste lado a lado no Figma (página 02): resumo de análise, página longa e rótulos do mapa, em desktop (640) e celular (390), escuro e claro, nas duas opções.
- **A · Inter em tudo [No código].** Consistente com a landing e com o produto publicado; uma fonte só. A hierarquia vem de tamanho, peso e espaço; título e síntese ficam com a mesma "voz" do resto.
- **B · Source Serif 4 em título e síntese.** A conclusão se separa visualmente da interface e do texto de apoio, que é o problema da auditoria (achar a conclusão rápido). Custo: reintroduz uma fonte que saiu em out/2026 (peso extra de carga) e diverge da landing.
- Rótulos do mapa: em 13 a 14 px a Inter lê melhor que a serifada sobre o fundo escuro do mapa. Por isso a recomendação limita a serifa a 21 px ou mais.
- **Limite honesto:** é uma comparação visual de uma designer, não um teste de leitura. Só um teste com leitores decide por legibilidade.

## 6. Componentes **[Proposta]** (todos no Figma, páginas 03 a 05)

| Componente | O que é | Variantes / estados | Acessibilidade |
|---|---|---|---|
| **Cartão epistêmico** (conjunto `7:28`) | cartão de leitura rápida: tipo + pergunta + resposta curta | `Tipo` = Fato, Inferência, Hipótese, Incerteza; propriedades de texto `Pergunta` e `Resposta`. Hipótese e incerteza: âmbar e traço tracejado | glifo + palavra, nunca só cor; sem barra, nota ou probabilidade |
| **Topo-síntese** | pergunta, horizonte, diagnóstico em uma frase, principal incerteza, sinal recente (com data do acontecimento ≠ data de verificação) | desktop 4 colunas; celular 1 coluna | cada campo com rótulo e tipo epistêmico em texto |
| **Camadas** | síntese → leitura rápida → aprofundamento | evidência recolhida/expandida (fonte, trecho, consequência, método, datas) | botão com `aria-expanded`; a conclusão nunca fica dentro de acordeão |
| **Matriz de cenários** | condições, atores, consequências, riscos, sinais que diferenciam; só texto | desktop tabela; celular um cartão por cenário | tabela semântica no desktop; sem barras, notas ou ranking |
| **Evento da timeline** | data + título como âncora; ator e resumo; expande para fonte, trecho, interpretação, consequência; datas separadas | passado, projetado (tracejado, âmbar, itálico), expandido | `aria-expanded`; projetado diz "hipótese" em texto |
| **Monitoramento** | três blocos: acontecimento observado / impacto avaliado (por cenário, rótulo + justificativa) / premissa revisada (antes → depois) | desktop 3 colunas; celular em sequência | sem soma, sem percentual |
| **Histórico e comparação** | data, tipo de mudança, evidência, versão resultante; comparação v-anterior × atual | versão em vigor, anterior; linha igual, removida (riscada), nova | marcadores "+ nova / − removida / = igual" com palavra; sem verde e vermelho |
| **Estados** | demonstração, carregamento, vazio, erro, análise longa (o estado "mapa denso" foi descartado junto com o mapa novo) | ver página 05 | `role="status"` (carregando), `role="alert"` (erro), próximo passo sempre dito |

**Tamanho de toque:** fichas de 36 px **[No código]** sobem para 44 px no celular **[Proposta]**.

## 7. Telas e protótipos (Figma)

| Tela | Página | Quadros |
|---|---|---|
| Tokens (dois temas) e contraste | 01 | `3:2` escuro, `3:181` claro |
| Teste de tipografia | 02 | `6:2` a `6:222` (A e B × desktop escuro, celular, desktop claro) |
| Leitura: topo-síntese, camadas, matriz | 03 | `7:29` desktop, `7:161` celular |
| Timeline, monitoramento, histórico com comparação | 04 | `8:89`, `8:157`, `8:202` |
| Mapa novo (**descartado pelo Paulo em 24/11**; guardado, não vale) | página "Descartado · mapa (Paulo, 24/11)" | `8:2`, `11:65`, `11:56` |
| Estados, cartões de celular, acessibilidade | 05 | `11:2`, `11:65`, `11:95`, `11:115`, `11:137`, `11:162` |
| Logo (atual + A, B, C) | 06 | `5:3` |
| Vinho/ameixa: antes e depois (leitura desktop e celular, rodapé de fontes, capa do relatório, token) | 07 | `15:5` |

Esta rodada entrega **telas estáticas com os estados desenhados**. **Não há protótipo clicável** (fluxos e conexões entre quadros): fica como pendência.

## 8. Consulta ao 21st.dev

Consultado o endereço principal (https://21st.dev e a listagem https://21st.dev/community/components) para ver categorias de padrões: tabelas (313), cartões (1780), estados vazios (77), abas (239), alertas (240), menus de navegação (477). **Nenhum componente foi usado como base nem copiado**: a Iris tem linguagem própria (epistêmica) e a página não mostra licença nem por componente nem no geral. Regra mantida: se a Karol quiser partir de código de lá, conferir a licença na página daquele componente e registrar o link aqui antes.

## 9. Checagem de acessibilidade (resumo; detalhe no Figma, página 05)

- **Conferido por ferramenta:** contraste nos dois temas (script próprio, fórmula WCAG 2.x), 9 cores × 3 superfícies. Resultado: tudo passa em 4,5:1 como texto, exceto ouro (3,78:1) e ciano (4,24:1) sobre `grafite-alto` no claro, que só servem como forma. O texto `texto-3` fica em 4,61:1 no pior caso.
- **Só especificado (não testado):** foco e ordem de tabulação, zoom de 200 a 400%, movimento reduzido, alternativa textual.
- **Não feito:** teste com pessoas, leitor de tela, aparelho real. **Esta rodada não testou com alunos.**

## 10. Backlog para a Karol (em ordem)

1. Corrigir `DESIGN.md` §3 a §5 apontando para este documento (valores defasados).
2. Decidir e aplicar a fonte (decisão 1); se B, carregar Source Serif 4 só para `--font-editorial` e trocar o token.
3. Decidir o ouro (decisão 2); se Opção 1, trocar `text-ouro`/`bg-ouro` das telas analíticas por tokens neutros.
4. **A confirmar com o Paulo (não é tarefa):** os pulsos do mapa (loops de 2,2 s e 2,4 s, DESIGN.md §10) não têm pausa por teclado (WCAG 2.2.2). Não redesenha o mapa; só vale se o Paulo quiser tratar.
5. Implementar o **Cartão epistêmico** e o **Topo-síntese** (maior ganho de leitura).
6. Matriz de cenários em texto; celular em cartões, sem rolagem horizontal obrigatória.
7. Timeline **(aprovada pelo Paulo em 24/11; seguir o Figma, página 04, quadro `8:89`)**: data do acontecimento ≠ data de verificação; expansão para fonte, trecho, consequência.
8. Monitoramento em três blocos; histórico com comparação.
9. Estados: demonstração, carregamento, vazio, erro, análise longa (sem o estado "mapa denso").
10. Fichas de 44 px no celular.
11. **Vinho/ameixa:** criar `--color-vinho` e `--color-vinho-suave` em `variaveis.css` (escuro e claro, valores da seção 4.4); aplicar só nos pontos listados (fio e selo do cabeçalho, numeral de seção e "em vigor" no lugar do ouro, rodapé de fontes, capa do relatório exportado); conferir que nenhum `vinho` apareça em estado, seleção, foco, mapa ou landing.
12. Capa do relatório exportado (PDF, sempre no tema claro): seguir o Figma, página 07, quadro da capa.
13. Conferir o produto contra o Figma e testar em dispositivos e com leitor de tela.

## 11.1 Logo nova com estrela (pedido do Paulo, 24/11/2026)

Paulo pediu uma logo nova, inspirada no motivo de estrela de quatro pontas (referência Samsung Ai, só o princípio: nada de geometria, arranjo, gradiente ou cor deles). Três conceitos feitos no Affinity, em `docs/logo-proposta/estrelas/` (SVG, PNG, `iris-logo-estrelas.afdesign`) e no Figma, página 08: **1 Brilho no anel** (atual com o nó virando estrela), **2 Olho-estrela**, **3 Estrela do norte** (pupila em vinho). Recomendação: conceito 1 (lê bem em 16 px e mantém a identidade); o 2 é o mais novo, mas um olho lembra o ícone de "mostrar senha"; o 3 perde força em 16 px. **A logo atual continua em uso; nada foi trocado.**

## 11.2 Logo no estilo estrela macia com gradiente (pedido do Paulo, 24/11/2026)

O Paulo gosta do estilo (estrela de quatro pontas macia, com gradiente) e pediu a Iris assim, em outra cor. Copiar a marca da Samsung Ai (nem só trocando a cor) não pode. Duas propostas originais, feitas no Affinity, em `docs/logo-proposta/estrelas-gradiente/` (SVG e PNG de símbolo com gradiente, símbolo de uma cor para 16 px e horizontal, escuro e claro, mais `iris-logo-estrela-gradiente.afdesign`) e no Figma, página 09, com a referência e a atual ao lado: **Proposta 1 · Estrela no anel** (anel aberto da íris com a estrela macia como pupila e uma estrela menor onde estava o nó) e **Proposta 2 · Olho-estrela**. Gradiente ciano para vinho (escuro `#52C7E8` para `#C78BB5`; claro `#0A6F91` para `#7A2E5C`); uma cor só em 16 px (ciano). Diferenças para a Samsung: estrela única, dentro de anel ou olho, mais larga e inclinada, sem o aglomerado de quatro estrelas, sem azul e verde-água. Recomendação: Proposta 1. **A logo atual continua em uso.** Nota: o gradiente no vinho é um uso novo do vinho (assinatura institucional); precisa do OK do Paulo.

## 11.3 Logo só com estrelas (pedido do Paulo, 24/11/2026: sem olho e sem anel)

Três propostas feitas no Affinity, em `docs/logo-proposta/so-estrelas/` (SVG e PNG de símbolo com gradiente, uma cor para 16 px e horizontal, escuro e claro, mais `iris-logo-so-estrelas.afdesign`) e no Figma, página 10 (com a atual, o teste em 16, 32 e 64 px e a comparação com as referências de IA, que ficam só no Figma): **1 Estrela-guia** (uma estrela, vertical bem mais longa que a horizontal, inclinada 8°; risco baixo), **2 Par** (grande inclinada e pequena girada 45°, em outra escala e posição; risco médio, é a mais parecida com o ícone genérico de sparkles de IA), **3 Estrela no horizonte** (a estrela cruza uma linha de horizonte e desce abaixo dela; risco baixo). Gradiente ciano para vinho; uma cor só (ciano) em 16 px. **A logo atual continua em uso.**

## 11. Logo **[Decidido: fica a atual (Paulo, 24/11/2026)]**

**Decisão:** a logo atual fica como está, sem mudança no desenho. As propostas A, B e C abaixo ficam só como registro
e não devem ser implementadas.

Atual (código): `src/config/marca-geometria.ts`, `src/components/common/Marca.tsx`, `public/recursos/icones/marca/`. **Nada foi substituído.** Propostas em `docs/logo-proposta/` (SVG, PNG, e o arquivo editável do Affinity `iris-logo-propostas.afdesign`):
- **Atual:** traço 2,6, pupila 3,8 (a 1,72 unidades do terminal do anel), nó 2,6, vão 54°. Em 16 px a pupila quase encosta no terminal do anel, o traço fica com 1,3 px e o nó com 2,6 px, e o conjunto lê como um relógio.
- **A · Refinada:** traço 3,0, pupila 3,6 mais recuada (folga 2,34), nó 3,0, vão 62°. Mesma ideia (anel que olha para fora), mais robusta; wordmark Source Serif 4 igual.
- **B · Mestre de tamanho pequeno:** traço 3,6, nó 3,4, vão 68°, para 16 a 24 px.
- **C:** símbolo de A com "IRIS" em Inter SemiBold, para o caso de a Inter ser a fonte única.
Tinta e ciano ficam como hoje (escuro `#F3F6FA` / `#52C7E8`; claro `#0B1220` / `#0A6F91`); o ouro não entra na logo.
Observação para a Karol: `Marca.tsx` usa `var(--color-abismo)` como tinta do "tom claro"; no tema claro `abismo` é `#F1F3F6`, claro sobre claro. Conferir onde `tom="claro"` é usado.

## 12. rev7 · Monitoramento, conta e movimento (Sofia, 09/12/2026)

Feito direto no código, sem Figma (pedido: não gastar créditos). Tokens só `--color-v3-*`; `variaveis.css` intacto.
Classes novas em `src/styles/v4.css`:

| Classe | Uso |
|---|---|
| `.v4-surge` + `--i` | Entrada em sequência só com CSS (opacidade e 8 px, 420 ms, `--ease-saida`, 55 ms por item, teto de 440 ms). Desligada com reduzir movimento. É o stagger da plataforma, que não carrega o Motion. |
| `.v4-painel-resumo`, `.v4-grade-resumo`, `.v4-numero-resumo` | Faixa de resumo com números inteiros (nunca porcentagem). No celular, dois números lado a lado e o terceiro embaixo. |
| `.v4-ponto-desligado` | Estado "desligado": círculo vazio, neutro (não é erro nem atenção). |
| `.v4-cartao-estado` | Estado honesto de recurso que ainda não existe: recuo + fio, com "Já funciona" e "Ainda não". |
| `.v4-grupo-sinais`, `.v4-linha-sinal`, `.v4-impactos` | Sinais agrupados por investigação; de 1100 px em diante, os impactos numa coluna de 15 rem. |
| `.v4-chip-impacto` (`data-sentido`) | ↑ reforça: chip cheio (cor suave do cenário). ↓ enfraquece: só contorno tracejado. A cor é sempre a do cenário; seta e palavra (no `aria-label`) dizem o sentido. |
| `.v4-selo-exemplo`, `.v4-trilho-exemplo`, `.v4-no-exemplo`, `.v4-especime`, `.v4-especime-bloco` | Linha do tempo de FORMATO (acontecimento → impacto → premissa revisada), tracejada e marcada "Exemplo de formato". Nunca com acontecimento inventado. |
| `.v4-cartao-conta` | Cartão das telas de conta do tablet em diante (superfície, fio, sombra elevada, 18 px de raio). No celular, o formulário fica solto. |
| `.v4-botao-provedor`, `.v4-provedor-google` | "Continuar com o Google": G oficial nas quatro cores, cores do Google por tema (claro `#FFF`/fio `#747775`/texto `#1F1F1F`; escuro `#131314`/`#8E918F`/`#E3E3E3`). Só com `google: true` em `/auth/eu`. Sem Apple (decisão do Paulo, 09/12). |
| `.v4-divisor-ou` | Divisor "ou" entre o provedor e o formulário. |

Landing (`components/landing/revela.ts`): revelação com 15% visível e 8% de folga no pé; `BLOCO()` para cartões que
escalonam os filhos (a moldura entra junto, nada de cartão vazio); título 18 px/0,75 s, texto 12 px/0,5 s, quadro de
foto 20 px/0,9 s.
