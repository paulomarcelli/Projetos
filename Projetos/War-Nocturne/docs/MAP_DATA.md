# Dados do mapa — WAR: Nocturne

> Dona do desenho: Sofia (design). Fonte única dos dados: `docs/mapa-nocturne.json` (polígonos, âncoras, rotas e a lista de fronteiras do War).
> Figma: [WAR · Nocturne](https://www.figma.com/design/MjjiOsIVB2TCfczG7aSNmc), página **Tabuleiro**, quadro `Tabuleiro 1920×1080`.
> Captura: `docs/tabuleiro-nocturne.png` (exportada do Figma, 1920 × 1080).
> Conferência: `python3 docs/geracao/verificar_mapa.py docs/mapa-nocturne.json` (resultado "tudo certo" em 02/12/2026).

## 1. Fonte e método

- **Estrutura:** a do War tradicional (equivalente ao War Grow): 42 territórios em 6 regiões, com a mesma quantidade por região, os mesmos bônus e as **mesmas 79 fronteiras**. Cada território tem uma coluna "Equivale a (War)".
- **Arte de referência:** uma imagem gerada por IA (pergaminho escuro, regiões em cores fortes, rotas brilhantes, águias nos cantos). Usada só como direção de arte, não como dado: os textos dela estavam corrompidos e os nomes dela (Caldera Crags, Obsidian Ridge, Promethean Works, Skaross Bastion, Ashen Flats, Drakwald, "Forge World") **não são de Nocturne** e foram descartados.
- **Desenho:** diferente da referência (círculos em fatias), os territórios são áreas de terreno com fronteiras próprias que se tocam, como no War. A geometria foi gerada por script (`docs/geracao/`): uma massa de terra por região com contorno irregular; dentro dela, células de Voronoi com pesos, distorcidas por ruído; um otimizador mexeu nas sementes até que **cada região tivesse exatamente as fronteiras internas do War**, sem fronteira sobrando, sem toque de canto e com pelo menos 30 px de fronteira visível. Depois, as fronteiras foram simplificadas mantendo a topologia (as duas margens de uma fronteira são a mesma linha).
- **Ligações sem terra:** toda ligação que não é fronteira de terra virou rota desenhada. As rotas foram calculadas como o menor segmento livre entre os dois territórios, sem cruzar outro território nem outra rota, com cada ponta entrando 20 px no território certo e ficando a 26 px ou mais de qualquer outro.
- **Âncora (x, y):** centro do rótulo no tabuleiro 1920 × 1080 (o centro do maior círculo que cabe no território; em Eye of Vulkan e Chalice of Fire o rótulo foi deslocado para os dois não se encostarem). Todas as âncoras ficam dentro do próprio território.

## 2. Nomes: o que é lore e o que é descritivo

**Fonte consultada:** 2d4chan (wiki de fãs), página "Nocturne". **A Lexicanum bloqueou o acesso** durante a pesquisa e **não foi consultada**: todos os nomes marcados "confirmado (2d4chan)" devem ser conferidos nela antes de qualquer publicação (pendência para a Sabrina).

Fatos usados (segundo a 2d4chan): Nocturne é um *death world*, planeta natal do Capítulo Salamanders, um deserto de cinzas com muitos vulcões ativos. A lua **Prometheus** abriga a fortaleza-mosteiro do Capítulo, com o Hall of Relics, o Teleportarium, o Chalice of Fire e o Eye of Vulkan. Mount Deathfire é a cadeia vulcânica do "coração" do planeta; o Pyre Desert é o grande deserto de cinzas; Cindara Plateau fica no Pyre Desert; o Acerbian Sea fica ao norte do Pyre Desert; o Gey'sarr Ocean fica a leste; o T'harken Delta, junto ao Gey'sarr, faz divisa com Clymene e Skarokk; os Themian Ash Ridges ficam acima de Themis; Themis fica no Arridian Plain.

Regras aplicadas:

1. **Só nomes que existem no lore.** Nada de nome próprio inventado.
2. **Quando falta nome próprio, o nome é descritivo:** um lugar real do lore + uma descrição em português (ex.: "Pyre Desert · Dunas do Noroeste"). No tabuleiro, o lugar aparece pequeno em cima e a descrição embaixo.
3. **Posição no mapa é escolha de design.** A fonte não traz um mapa de Nocturne; onde a geografia é citada (Acerbian Sea ao norte do Pyre Desert, Gey'sarr a leste, Themian Ash Ridges acima de Themis, o delta encostado em Clymene e Skarokk), o tabuleiro respeita. O resto (em que região fica cada cidade, Ignea sob o vulcão) é decisão de jogo.
4. **Não usados:** Hesiod, Aethon e Heliosa (citadas como Sanctuary Cities em outras fontes, mas não confirmadas).
5. **Iconografia:** nenhum símbolo dos Salamanders nem marca da Games Workshop. A águia (de uma cabeça) e as caveiras são desenhos próprios. O tabuleiro traz o aviso "Projeto de fã · sem vínculo com a Games Workshop".

## 3. Regiões

| id | Nome | Equivale a | Territórios | Bônus | Cor (variável) | Fonte do nome |
|---|---|---|---|---|---|---|
| `pyre-desert` | Pyre Desert | Ásia | 12 | +7 | `#D9A62A` amarelo (`regiao/pyre-desert/base`) | confirmado (2d4chan) |
| `arridian-plain` | Arridian Plain | América do Norte | 9 | +5 | `#3566B8` azul (`regiao/arridian-plain/base`) | confirmado (2d4chan) |
| `mount-deathfire` | Mount Deathfire | Europa | 7 | +5 | `#C4372A` vermelho (`regiao/mount-deathfire/base`) | confirmado (2d4chan) |
| `tharken-delta` | T'harken Delta | África | 6 | +3 | `#DD7420` laranja (`regiao/tharken-delta/base`) | confirmado (2d4chan) |
| `serpents-fang` | Serpent's Fang | América do Sul | 4 | +2 | `#2F8A45` verde (`regiao/serpents-fang/base`) | confirmado (2d4chan) |
| `prometheus` | Prometheus (a lua) | Oceania | 4 | +2 | `#8C939B` cinza (`regiao/prometheus/base`) | confirmado (2d4chan) |

Total: 42 territórios. Disposição como no mundo do War: Arridian Plain no alto à esquerda, Serpent's Fang abaixo dela, Mount Deathfire no alto ao centro, T'harken Delta abaixo, Pyre Desert ocupando a direita e Prometheus, a lua, embaixo à direita.

## 4. Territórios

Símbolos das cartas equilibrados: **14 triângulos, 14 quadrados e 14 círculos**, alternados na ordem da tabela.

| id | Nome | Região | Equivale a (War) | Âncora (x, y) | Símbolo | Fonte |
|---|---|---|---|---|---|---|
| `arridian-extremo-oeste` | Arridian Plain · Extremo Oeste | Arridian Plain | Alasca | 121, 256 | triângulo | descritivo |
| `themian-ash-ridges` | Themian Ash Ridges | Arridian Plain | Mackenzie | 239, 225 | quadrado | confirmado (2d4chan) |
| `arridian-planalto-nordeste` | Arridian Plain · Planalto Nordeste | Arridian Plain | Groenlândia | 546, 165 | círculo | descritivo |
| `arridian-campos-de-caca` | Arridian Plain · Campos de Caça | Arridian Plain | Vancouver | 170, 377 | triângulo | descritivo |
| `themis` | Themis | Arridian Plain | Ottawa | 353, 318 | quadrado | confirmado (2d4chan) |
| `arridian-margem-leste` | Arridian Plain · Margem Leste | Arridian Plain | Labrador | 492, 343 | círculo | descritivo |
| `arridian-vale-sudoeste` | Arridian Plain · Vale Sudoeste | Arridian Plain | Califórnia | 245, 492 | triângulo | descritivo |
| `epimethus` | Epimethus | Arridian Plain | Nova York | 403, 458 | quadrado | confirmado (2d4chan) |
| `arridian-passagem-sul` | Arridian Plain · Passagem Sul | Arridian Plain | México | 344, 565 | círculo | descritivo |
| `fang-picos-do-norte` | Serpent's Fang · Picos do Norte | Serpent's Fang | Venezuela | 479, 712 | triângulo | descritivo |
| `fang-vertente-leste` | Serpent's Fang · Vertente Leste | Serpent's Fang | Brasil | 564, 803 | quadrado | descritivo |
| `fang-vertente-oeste` | Serpent's Fang · Vertente Oeste | Serpent's Fang | Peru | 442, 824 | círculo | descritivo |
| `fang-picos-do-sul` | Serpent's Fang · Picos do Sul | Serpent's Fang | Argentina | 505, 922 | triângulo | descritivo |
| `deathfire-ilhota-vulcanica` | Mount Deathfire · Ilhota Vulcânica | Mount Deathfire | Islândia | 670, 194 | quadrado | descritivo |
| `deathfire-encosta-oeste` | Mount Deathfire · Encosta Oeste | Mount Deathfire | Inglaterra | 808, 289 | círculo | descritivo |
| `dragonspire-ridge` | Dragonspire Ridge | Mount Deathfire | Suécia | 955, 232 | triângulo | confirmado (2d4chan) |
| `deathfire-encosta-leste` | Mount Deathfire · Encosta Leste | Mount Deathfire | Moscou | 1029, 331 | quadrado | descritivo |
| `ignea` | Ignea | Mount Deathfire | Alemanha | 877, 383 | círculo | confirmado (2d4chan) |
| `deathfire-encosta-sul` | Mount Deathfire · Encosta Sul | Mount Deathfire | Polônia | 973, 432 | triângulo | descritivo |
| `deathfire-sope-sudoeste` | Mount Deathfire · Sopé Sudoeste | Mount Deathfire | Portugal | 792, 418 | quadrado | descritivo |
| `tharken-margem-oeste` | T'harken Delta · Margem Oeste | T'harken Delta | Argélia | 811, 651 | círculo | descritivo |
| `clymene` | Clymene | T'harken Delta | Egito | 973, 628 | triângulo | confirmado (2d4chan) |
| `tharken-foz` | T'harken Delta · Foz | T'harken Delta | Sudão | 983, 754 | quadrado | descritivo |
| `skarokk` | Skarokk | T'harken Delta | Congo | 850, 797 | círculo | confirmado (2d4chan) |
| `tharken-margem-sul` | T'harken Delta · Margem Sul | T'harken Delta | África do Sul | 895, 929 | triângulo | descritivo |
| `geysarr-fumarolas` | Gey'sarr Ocean · Fumarolas | T'harken Delta | Madagascar | 1072, 902 | quadrado | descritivo |
| `pyre-dunas-noroeste` | Pyre Desert · Dunas do Noroeste | Pyre Desert | Omsk | 1242, 290 | círculo | descritivo |
| `acerbian-costa-oeste` | Acerbian Sea · Costa Oeste | Pyre Desert | Dudinka | 1459, 233 | triângulo | descritivo |
| `acerbian-costa-leste` | Acerbian Sea · Costa Leste | Pyre Desert | Sibéria | 1650, 220 | quadrado | descritivo |
| `pyre-escarpa-leste` | Pyre Desert · Escarpa Leste | Pyre Desert | Vladivostok | 1774, 296 | círculo | descritivo |
| `scorian-plane` | Scorian Plane | Pyre Desert | Aral | 1266, 472 | triângulo | confirmado (2d4chan) |
| `cindara-plateau` | Cindara Plateau | Pyre Desert | Mongólia | 1405, 342 | quadrado | confirmado (2d4chan) |
| `pyre-planalto-norte` | Pyre Desert · Planalto Norte | Pyre Desert | Tchita | 1606, 355 | círculo | descritivo |
| `pyre-trilha-burning-walk` | Pyre Desert · Trilha do Burning Walk | Pyre Desert | China | 1518, 494 | triângulo | descritivo |
| `geysarr-arquipelago-norte` | Gey'sarr Ocean · Arquipélago Norte | Pyre Desert | Japão | 1774, 555 | quadrado | descritivo |
| `pyre-fronteira-oeste` | Pyre Desert · Fronteira Oeste | Pyre Desert | Oriente Médio | 1200, 575 | círculo | descritivo |
| `pyre-ermo-do-sul` | Pyre Desert · Ermo do Sul | Pyre Desert | Índia | 1355, 605 | triângulo | descritivo |
| `pyre-dunas-sudeste` | Pyre Desert · Dunas do Sudeste | Pyre Desert | Vietnã | 1536, 654 | quadrado | descritivo |
| `teleportarium` | Teleportarium | Prometheus | Sumatra | 1654, 931 | círculo | confirmado (2d4chan) |
| `hall-of-relics` | Hall of Relics | Prometheus | Bornéu | 1754, 808 | triângulo | confirmado (2d4chan) |
| `chalice-of-fire` | Chalice of Fire | Prometheus | Nova Guiné | 1828, 892 | quadrado | confirmado (2d4chan) |
| `eye-of-vulkan` | Eye of Vulkan | Prometheus | Austrália | 1752, 965 | círculo | confirmado (2d4chan) |

Contagem por fonte: 13 confirmados (2d4chan) e 29 descritivos.

## 5. Conexões (79: 58 por terra + 21 por rota)

Iguais às do War, uma a uma (conferido por script, seção 7). "Fronteira de N px" é o comprimento da fronteira desenhada; a menor tem 31 px.

| # | A | B | Equivalente no War | Tipo | Detalhe |
|---|---|---|---|---|---|
| 1 | `arridian-extremo-oeste` | `themian-ash-ridges` | Alasca – Mackenzie | terra | fronteira de 135 px |
| 2 | `arridian-extremo-oeste` | `arridian-campos-de-caca` | Alasca – Vancouver | terra | fronteira de 98 px |
| 3 | `themian-ash-ridges` | `arridian-campos-de-caca` | Mackenzie – Vancouver | terra | fronteira de 83 px |
| 4 | `themian-ash-ridges` | `themis` | Mackenzie – Ottawa | terra | fronteira de 230 px |
| 5 | `arridian-campos-de-caca` | `themis` | Vancouver – Ottawa | terra | fronteira de 82 px |
| 6 | `arridian-campos-de-caca` | `arridian-vale-sudoeste` | Vancouver – Califórnia | terra | fronteira de 156 px |
| 7 | `themis` | `arridian-margem-leste` | Ottawa – Labrador | terra | fronteira de 202 px |
| 8 | `themis` | `arridian-vale-sudoeste` | Ottawa – Califórnia | terra | fronteira de 56 px |
| 9 | `themis` | `epimethus` | Ottawa – Nova York | terra | fronteira de 112 px |
| 10 | `arridian-margem-leste` | `epimethus` | Labrador – Nova York | terra | fronteira de 135 px |
| 11 | `arridian-vale-sudoeste` | `epimethus` | Califórnia – Nova York | terra | fronteira de 92 px |
| 12 | `arridian-vale-sudoeste` | `arridian-passagem-sul` | Califórnia – México | terra | fronteira de 85 px |
| 13 | `epimethus` | `arridian-passagem-sul` | Nova York – México | terra | fronteira de 144 px |
| 14 | `fang-picos-do-norte` | `fang-vertente-leste` | Venezuela – Brasil | terra | fronteira de 140 px |
| 15 | `fang-picos-do-norte` | `fang-vertente-oeste` | Venezuela – Peru | terra | fronteira de 137 px |
| 16 | `fang-vertente-leste` | `fang-vertente-oeste` | Brasil – Peru | terra | fronteira de 68 px |
| 17 | `fang-vertente-leste` | `fang-picos-do-sul` | Brasil – Argentina | terra | fronteira de 95 px |
| 18 | `fang-vertente-oeste` | `fang-picos-do-sul` | Peru – Argentina | terra | fronteira de 107 px |
| 19 | `deathfire-encosta-oeste` | `dragonspire-ridge` | Inglaterra – Suécia | terra | fronteira de 130 px |
| 20 | `deathfire-encosta-oeste` | `ignea` | Inglaterra – Alemanha | terra | fronteira de 76 px |
| 21 | `deathfire-encosta-oeste` | `deathfire-sope-sudoeste` | Inglaterra – Portugal | terra | fronteira de 76 px |
| 22 | `dragonspire-ridge` | `deathfire-encosta-leste` | Suécia – Moscou | terra | fronteira de 137 px |
| 23 | `deathfire-encosta-leste` | `deathfire-encosta-sul` | Moscou – Polônia | terra | fronteira de 148 px |
| 24 | `ignea` | `deathfire-encosta-sul` | Alemanha – Polônia | terra | fronteira de 123 px |
| 25 | `ignea` | `deathfire-sope-sudoeste` | Alemanha – Portugal | terra | fronteira de 143 px |
| 26 | `deathfire-encosta-sul` | `deathfire-sope-sudoeste` | Polônia – Portugal | terra | fronteira de 32 px |
| 27 | `tharken-margem-oeste` | `clymene` | Argélia – Egito | terra | fronteira de 116 px |
| 28 | `tharken-margem-oeste` | `tharken-foz` | Argélia – Sudão | terra | fronteira de 31 px |
| 29 | `tharken-margem-oeste` | `skarokk` | Argélia – Congo | terra | fronteira de 157 px |
| 30 | `clymene` | `tharken-foz` | Egito – Sudão | terra | fronteira de 154 px |
| 31 | `tharken-foz` | `skarokk` | Sudão – Congo | terra | fronteira de 163 px |
| 32 | `tharken-foz` | `tharken-margem-sul` | Sudão – África do Sul | terra | fronteira de 45 px |
| 33 | `skarokk` | `tharken-margem-sul` | Congo – África do Sul | terra | fronteira de 133 px |
| 34 | `pyre-dunas-noroeste` | `acerbian-costa-oeste` | Omsk – Dudinka | terra | fronteira de 104 px |
| 35 | `pyre-dunas-noroeste` | `scorian-plane` | Omsk – Aral | terra | fronteira de 241 px |
| 36 | `pyre-dunas-noroeste` | `cindara-plateau` | Omsk – Mongólia | terra | fronteira de 152 px |
| 37 | `pyre-dunas-noroeste` | `pyre-trilha-burning-walk` | Omsk – China | terra | fronteira de 39 px |
| 38 | `acerbian-costa-oeste` | `acerbian-costa-leste` | Dudinka – Sibéria | terra | fronteira de 133 px |
| 39 | `acerbian-costa-oeste` | `cindara-plateau` | Dudinka – Mongólia | terra | fronteira de 156 px |
| 40 | `acerbian-costa-oeste` | `pyre-planalto-norte` | Dudinka – Tchita | terra | fronteira de 93 px |
| 41 | `acerbian-costa-leste` | `pyre-escarpa-leste` | Sibéria – Vladivostok | terra | fronteira de 169 px |
| 42 | `acerbian-costa-leste` | `pyre-planalto-norte` | Sibéria – Tchita | terra | fronteira de 136 px |
| 43 | `pyre-escarpa-leste` | `pyre-planalto-norte` | Vladivostok – Tchita | terra | fronteira de 152 px |
| 44 | `pyre-escarpa-leste` | `pyre-trilha-burning-walk` | Vladivostok – China | terra | fronteira de 48 px |
| 45 | `scorian-plane` | `pyre-trilha-burning-walk` | Aral – China | terra | fronteira de 47 px |
| 46 | `scorian-plane` | `pyre-fronteira-oeste` | Aral – Oriente Médio | terra | fronteira de 188 px |
| 47 | `scorian-plane` | `pyre-ermo-do-sul` | Aral – Índia | terra | fronteira de 104 px |
| 48 | `cindara-plateau` | `pyre-planalto-norte` | Mongólia – Tchita | terra | fronteira de 37 px |
| 49 | `cindara-plateau` | `pyre-trilha-burning-walk` | Mongólia – China | terra | fronteira de 102 px |
| 50 | `pyre-planalto-norte` | `pyre-trilha-burning-walk` | Tchita – China | terra | fronteira de 221 px |
| 51 | `pyre-trilha-burning-walk` | `pyre-ermo-do-sul` | China – Índia | terra | fronteira de 206 px |
| 52 | `pyre-trilha-burning-walk` | `pyre-dunas-sudeste` | China – Vietnã | terra | fronteira de 169 px |
| 53 | `pyre-fronteira-oeste` | `pyre-ermo-do-sul` | Oriente Médio – Índia | terra | fronteira de 130 px |
| 54 | `pyre-ermo-do-sul` | `pyre-dunas-sudeste` | Índia – Vietnã | terra | fronteira de 133 px |
| 55 | `teleportarium` | `eye-of-vulkan` | Sumatra – Austrália | terra | fronteira de 233 px |
| 56 | `hall-of-relics` | `chalice-of-fire` | Bornéu – Nova Guiné | terra | fronteira de 72 px |
| 57 | `hall-of-relics` | `eye-of-vulkan` | Bornéu – Austrália | terra | fronteira de 144 px |
| 58 | `chalice-of-fire` | `eye-of-vulkan` | Nova Guiné – Austrália | terra | fronteira de 144 px |
| 59 | `arridian-margem-leste` | `arridian-planalto-nordeste` | Labrador – Groenlândia | rota tracejada | ilha / platô isolado |
| 60 | `arridian-passagem-sul` | `fang-picos-do-norte` | México – Venezuela | rota terrestre (ponte de lava) | entre regiões |
| 61 | `arridian-planalto-nordeste` | `deathfire-ilhota-vulcanica` | Groenlândia – Islândia | rota tracejada | ilha / platô isolado |
| 62 | `arridian-planalto-nordeste` | `themian-ash-ridges` | Groenlândia – Mackenzie | rota tracejada | ilha / platô isolado; desenhada com dobra (2 trechos) |
| 63 | `clymene` | `deathfire-encosta-sul` | Egito – Polônia | rota tracejada | entre regiões |
| 64 | `clymene` | `deathfire-sope-sudoeste` | Egito – Portugal | rota tracejada | entre regiões |
| 65 | `clymene` | `pyre-fronteira-oeste` | Egito – Oriente Médio | rota terrestre (ponte de lava) | entre regiões |
| 66 | `deathfire-encosta-leste` | `pyre-dunas-noroeste` | Moscou – Omsk | rota terrestre (ponte de lava) | entre regiões |
| 67 | `deathfire-encosta-leste` | `pyre-fronteira-oeste` | Moscou – Oriente Médio | rota terrestre (ponte de lava) | entre regiões |
| 68 | `deathfire-encosta-leste` | `scorian-plane` | Moscou – Aral | rota terrestre (ponte de lava) | entre regiões |
| 69 | `deathfire-encosta-oeste` | `deathfire-ilhota-vulcanica` | Inglaterra – Islândia | rota tracejada | ilha / platô isolado |
| 70 | `deathfire-encosta-sul` | `pyre-fronteira-oeste` | Polônia – Oriente Médio | rota terrestre (ponte de lava) | entre regiões |
| 71 | `deathfire-sope-sudoeste` | `tharken-margem-oeste` | Portugal – Argélia | rota tracejada | entre regiões |
| 72 | `fang-vertente-leste` | `tharken-margem-oeste` | Brasil – Argélia | rota tracejada | entre regiões |
| 73 | `geysarr-arquipelago-norte` | `pyre-escarpa-leste` | Japão – Vladivostok | rota tracejada | ilha / platô isolado |
| 74 | `geysarr-arquipelago-norte` | `pyre-trilha-burning-walk` | Japão – China | rota tracejada | ilha / platô isolado |
| 75 | `geysarr-fumarolas` | `tharken-foz` | Madagascar – Sudão | rota tracejada | ilha / platô isolado |
| 76 | `geysarr-fumarolas` | `tharken-margem-sul` | Madagascar – África do Sul | rota tracejada | ilha / platô isolado |
| 77 | `hall-of-relics` | `pyre-dunas-sudeste` | Bornéu – Vietnã | rota tracejada | liga a lua |
| 78 | `pyre-ermo-do-sul` | `teleportarium` | Índia – Sumatra | rota tracejada | liga a lua |
| 79 | `arridian-extremo-oeste` | `pyre-escarpa-leste` | Alasca – Vladivostok | rota orbital (dá a volta no mapa) | sai pela borda esquerda e entra pela direita |

## 6. Decisões de desenho que mexem com a leitura

| Situação | Por que | Como ficou |
|---|---|---|
| **Cratera no meio de Mount Deathfire** | No War, Suécia não encosta em Alemanha nem em Polônia, e Inglaterra não encosta em Moscou. Numa massa de terra só, isso força quatro territórios a se tocarem num ponto. | Uma cratera de lava no centro do vulcão separa Dragonspire Ridge de Ignea e da Encosta Sul. Combina com o lore (Mount Deathfire é a cadeia vulcânica). |
| **Planalto Nordeste isolado** (Groenlândia) | Mesmo caso: Groenlândia encosta em Mackenzie e Labrador, que não se encostam, e Ottawa encosta nos dois. | O Planalto Nordeste é um platô separado por abismo, ligado por rotas tracejadas a Themian Ash Ridges, Margem Leste e Ilhota Vulcânica (como no War, onde a Groenlândia é ilha). A rota até Themian Ash Ridges tem uma dobra para entrar longe da ponta de Themis. |
| **Ilhas** | Islândia, Japão e Madagascar são ilhas no War. | Ilhota Vulcânica, Arquipélago Norte e Fumarolas são ilhas, com rotas tracejadas. |
| **A lua como Oceania** | Prometheus é a lua de Nocturne. | Disco cinza no canto, ligado ao planeta por duas rotas tracejadas (Índia–Sumatra e Vietnã–Bornéu). Dentro dela, as fronteiras do War: Teleportarium só encosta em Eye of Vulkan. |
| **Rota orbital** (Alasca–Vladivostok) | No War, a ligação dá a volta no mundo. | Sai pela borda esquerda (Extremo Oeste) e entra pela direita (Escarpa Leste), com setas nas duas pontas. |
| **Rota terrestre × tracejada** | Distinguir o que no mundo real seria passagem por terra. | Ponte de lava (sólida, laranja): México–Venezuela, Moscou–Omsk, Moscou–Aral, Moscou–Oriente Médio, Polônia–Oriente Médio, Egito–Oriente Médio. As outras 15 são tracejadas. Para o jogo, os dois tipos valem igual. |

## 7. Conferência

Rodar da raiz do repositório:

```bash
python3 Projetos/War-Nocturne/docs/geracao/verificar_mapa.py Projetos/War-Nocturne/docs/mapa-nocturne.json
```

O script confere: 42 territórios; 12/9/7/6/4/4 por região; ids e nomes sem repetição; cada território do War aparece uma vez; símbolos 14/14/14; lista do War simétrica; fronteiras de terra com 30 px ou mais; nenhuma rota cruzando outro território; pontas de rota dentro dos dois territórios; e **conexões do mapa = conexões do War** (79 = 79). Resultado em 02/12/2026: tudo certo. Precisa de `shapely` (`pip install shapely`).

## 8. Como trocar a arte ou regenerar

- `docs/geracao/data.py` tem regiões, territórios, sementes iniciais, a lista de fronteiras do War e o contorno base de cada massa de terra.
- `gen.py <semente> <região>` otimiza as sementes de uma região; `build.py` monta os polígonos e as rotas a partir de `sementes.json` (precisa de `numpy`, `scipy`, `rasterio`, `shapely`).
- A rota Planalto Nordeste → Themian Ash Ridges foi ajustada à mão depois do `build.py` (dois trechos); ela está assim no `mapa-nocturne.json` e no Figma.
- Se a arte mudar a posição de algo, atualize a âncora no JSON e rode o `verificar_mapa.py` de novo. Se mudar alguma fronteira, o script acusa.
