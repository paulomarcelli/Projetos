# Design System — WAR: Nocturne

> Figma: [WAR · Nocturne](https://www.figma.com/design/MjjiOsIVB2TCfczG7aSNmc) — páginas **Capa**, **Fundamentos**, **Componentes** e **Tabuleiro**.
> Tokens em código: `docs/tokens.css` (mesmos nomes das variáveis do Figma). Dados do mapa: `docs/MAP_DATA.md` e `docs/mapa-nocturne.json`.
> Versão 1 · 02/12/2026 · Sofia. Projeto de fã, sem vínculo com a Games Workshop.

## A ideia

O tabuleiro é Nocturne visto do alto no Time of Trial: placas de terra coloridas boiando sobre um abismo de lava, a lua Prometheus no canto, moldura de bronze com águias e caveiras. Cor forte só nas regiões; todo o resto é escuro, para os marcadores de exército saltarem.

## Tokens

Coleção de variáveis **Nocturne** (modo Padrão), 46 variáveis com escopo definido e sintaxe CSS.

### Cores das regiões

| Variável | Valor | Uso |
|---|---|---|
| `regiao/pyre-desert/base` · `claro` · `escuro` | `#D9A62A` · `#F2CD6B` · `#7A5A12` | Pyre Desert (Ásia, 12, +7) |
| `regiao/arridian-plain/base` · `claro` · `escuro` | `#3566B8` · `#8DB0EC` · `#1C3666` | Arridian Plain (América do Norte, 9, +5) |
| `regiao/mount-deathfire/base` · `claro` · `escuro` | `#C4372A` · `#F0897C` · `#6B1A13` | Mount Deathfire (Europa, 7, +5) |
| `regiao/tharken-delta/base` · `claro` · `escuro` | `#DD7420` · `#F5AE6E` · `#7A3B0B` | T'harken Delta (África, 6, +3) |
| `regiao/serpents-fang/base` · `claro` · `escuro` | `#2F8A45` · `#7FCB8E` · `#164A24` | Serpent's Fang (América do Sul, 4, +2) |
| `regiao/prometheus/base` · `claro` · `escuro` | `#8C939B` · `#C9CED4` · `#454A50` | Prometheus, a lua (Oceania, 4, +2) |

`base` pinta o território; `claro` é o nome da região no mapa e o contorno da massa de terra; `escuro` é o fundo da massa de terra e as curvas de relevo.

### Superfícies, texto, rotas e moldura

| Variável | Valor | Uso |
|---|---|---|
| `superficie/abismo` | `#0E0A08` | Fundo do tabuleiro |
| `superficie/pergaminho` | `#231A14` | Legenda, cartucho do título, documentação |
| `superficie/placa` | `#15100C` | Placa do rótulo de território (88% de opacidade) |
| `moldura/bronze` | `#A67C3D` | Moldura, águias, caveiras, bordas de painel |
| `moldura/bronze-claro` | `#E0BD76` | Título, bônus na legenda, contorno do marcador Ônix |
| `texto/claro` | `#F3E7CF` | Texto principal (15:1 sobre a placa) |
| `texto/suave` | `#BFAE90` | Prefixo do território, texto de apoio |
| `texto/escuro` | `#120D0A` | Número sobre marcador Ouro e Osso |
| `fronteira/linha` | `#120D0A` | Fronteira entre territórios |
| `rota/terra` | `#FF8A2A` | Rota terrestre (ponte de lava) |
| `rota/vazio` | `#F1E4C8` | Rota tracejada (mar, abismo, órbita) |
| `lava/brilho` | `#FF5A1F` | Rachaduras de lava no abismo |

### Jogadores

| Variável | Valor | Número |
|---|---|---|
| `jogador/1-carmesim` | `#B3262B` | claro |
| `jogador/2-cobalto` | `#2D5FB8` | claro |
| `jogador/3-jade` | `#2E8B57` | claro |
| `jogador/4-ouro` | `#E0B23A` | escuro |
| `jogador/5-onix` | `#1E1E1E` | claro, com contorno bronze claro |
| `jogador/6-osso` | `#E9E1CF` | escuro |

### Medidas

| Variável | Valor | Uso |
|---|---|---|
| `espaco/1` … `espaco/8` | 4, 8, 12, 16, 24, 32 | Espaçamento (base 4) |
| `raio/placa` | 4 | Canto da placa do rótulo |
| `raio/pilula` | 999 | Marcador redondo |
| `traco/fronteira` | 2,5 | Fronteira entre territórios |
| `traco/regiao` | 3 | Contorno da massa de terra (por fora) |

### Tipografia (estilos de texto)

| Estilo | Fonte | Uso |
|---|---|---|
| `Título/Display` | Grenze Gotisch Bold 64 | Título do jogo |
| `Título/Região` | Grenze Gotisch SemiBold 30 | Nome da região no mapa |
| `Título/Seção` | Grenze Gotisch Bold 22 | Título da legenda e de seções |
| `Território/Nome` | Barlow Condensed SemiBold 15 | Nome do território |
| `Território/Prefixo` | Barlow Condensed Medium 9, caixa alta, +10% | Lugar do lore nos nomes descritivos |
| `Exército/Número` | Barlow Condensed Bold 16 | Número de exércitos |
| `Legenda/Texto` | Barlow Condensed Medium 15 | Linhas da legenda |
| `Legenda/Apoio` | Barlow Condensed Medium 12, caixa alta | Cabeçalhos pequenos e subtítulos |
| `Doc/Corpo` | Barlow Regular 16 | Documentação |

Gótico só em títulos curtos. Nome de território sempre em Barlow Condensed, que lê bem em 15 px.

## Componentes

| Componente | Variantes e propriedades | Regra |
|---|---|---|
| **Exército** | `Jogador` = Carmesim, Cobalto, Jade, Ouro, Ônix, Osso, Vazio · texto `Número` | 32 px, redondo, sombra embaixo. "Vazio" é o espaço reservado no rótulo (anel tracejado bronze, sem número). |
| **Rótulo de território** | texto `Nome`, texto `Prefixo`, booleano `Mostrar prefixo` | Marcador Vazio em cima e placa com o nome. O centro do rótulo fica na âncora do MAP_DATA. Prefixo só nos nomes descritivos. |
| **Rota** | `Tipo` = Terra, Vazio, Saída orbital | Estique a largura e gire a instância. Terra: 5 px sólida com núcleo claro e brilho de lava. Vazio: 3 px tracejada (10/7). Saída orbital: tracejada com seta. |
| **Legenda / Região** | textos `Região`, `Territórios`, `Bônus` | 272 px de largura. Troque a cor do quadrado pela variável `regiao/<id>/base`. |
| **Ornamento / Águia** | — | Águia de uma cabeça, desenho próprio. Cantos da moldura (80%). |
| **Ornamento / Caveira** | — | Caveira estilizada, desenho próprio. Meio das bordas e cartucho do título. |

## Padrões do tabuleiro

- **Camadas, de baixo para cima:** abismo com vinheta → rachaduras de lava (45%) → cratera → regiões (massa de terra com brilho, territórios, relevo a 32%) → rotas → rótulos → nomes das regiões → moldura, título, legenda.
- **Território:** preenchimento `base`, fronteira `fronteira/linha` 2,5 px, sombra interna escura de 16 px (relevo).
- **Massa de terra:** contorno `claro` 3 px por fora e brilho de 22 px na cor `base` da região.
- **Fronteiras:** toda fronteira de terra visível tem 30 px ou mais; massas de terra ficam a 19 px ou mais umas das outras.
- **Rotas:** cada ponta entra 20 px no território e fica a 26 px ou mais de qualquer outro território, para não haver dúvida de destino.
- **Moldura:** borda bronze 4 px a 12 px da beira, linha fina a 24 px; nada do mapa passa de 36 px da beira.
- **Estados no jogo (para a interface):** território selecionado, alvo de ataque e bloqueado ainda **não** estão desenhados (ver pendências).

## Acessibilidade

- Texto do rótulo: `texto/claro` sobre `superficie/placa` ≈ 15:1.
- Cor nunca é a única pista: cada região tem nome no mapa e na legenda; o marcador sempre mostra o número.
- Marcadores escuros (Ônix) têm contorno claro; marcadores claros (Ouro, Osso) usam número escuro.

## O que ainda falta

1. Estados de interação do território (selecionado, origem, alvo, sem ação) e do marcador (em movimento, perdendo exército).
2. Cartas de território (triângulo, quadrado, círculo e coringa) com a mesma linguagem.
3. Versão para celular (o tabuleiro hoje é só 1920 × 1080).
4. Conferir na Lexicanum os 13 nomes marcados "confirmado (2d4chan)" e os fatos da seção 2 do MAP_DATA.
5. A águia está correta mas simples; pode ganhar mais detalhe heráldico numa segunda passada.
