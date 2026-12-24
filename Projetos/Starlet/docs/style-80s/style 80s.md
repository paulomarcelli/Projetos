# Style 80s

Estudo de três comerciais com cara de anos 80, quadro a quadro. Este arquivo tem o mesmo conteúdo do PDF, em texto. As medidas em dados estão em `style 80s.json`.

## Como usar

**O que já está decidido**

- TV antiga do primeiro ao último quadro, limpa, sem marca.
- Efeito de imagem de tubo (quadro 115 da FITA).
- Short vertical de até 30 segundos, sobre uma curiosidade “E se…?”.
- Voz de locutor dos anos 80, em português do Brasil. Voz própria, sem imitar a do vídeo.
- Juntar com o que já existe em animacoesemmovimento e com o jeito do vídeo dos 1000 anos.
- C++ nas partes pesadas, para ficar rápido.

**Como ler**

- DISCO, LIMÃO e FITA são os três vídeos. “DISCO 6” é o sexto plano do DISCO.
- A contagem de quadros começa no zero. DISCO tem 30 quadros por segundo, LIMÃO tem 24 e FITA tem 29,97.
- Porcentagem é sempre sobre a imagem 4:3 do vídeo original. Quando há pixel, a conta já está feita para 1080 × 1920.
- Tempo, tamanho, posição, cor, volume e curva foram medidos nos arquivos. Lente, posição da luz e papel do plano são leitura da imagem.

## Visão geral

|   | DISCO | LIMÃO | FITA |
|---|---|---|---|
| Ideia | Comercial de disco por telefone: cartela lisa, estúdio branco, letreiro e oferta no fim. | Comercial de cozinha com história: receita, tropeço, reação e pose final. | Fita VHS dentro da TV: aviso de locadora, macros difusos e vitrine com selo. |
| Tamanho | 30,1 s · 17 planos · 1,8 s por plano | 30,0 s · 14 planos · 2,1 s por plano | 30,0 s · 20 planos · 1,5 s por plano |
| Cor | Azul-royal liso contra branco azulado. Preto só na letra. | Tudo amarelo-creme: parede, móvel, roupa e luz. Preto só no forno. | Azul-petróleo no começo, laranja no produto, dourado nos macros. |
| Luz | Branca, enorme e macia, vinda do lado direito da câmera. | Quente e macia, do alto à esquerda. A sombra cai na parede, à direita. | Dura na fita, macia com difusão nos macros, degradê cinza na vitrine. |
| Câmera | No tripé, de frente, o tempo todo. | No tripé, com 2 exceções: um zoom de 8,4 vezes e um empurrão de 2,9 vezes. | No tripé. Quem se move é o assunto. |
| Letra | Itálico clássico na abertura, letra preta na grade, letreiro com contorno, nome gordo no fim. | Cursiva de neon com sombra dura e linha miúda sem serifa. | Itálico gordo com floreio, aviso em letra estreita, etiqueta e selo. |
| Marca do movimento | Portal que sai do rótulo e letreiro que nunca para. | Neon que se desenha e coração que fecha. | TV que liga, troca de canal e fusão lenta. |
| Som | 3 s só de voz grave; depois, canção a 104 batidas por minuto. | Sem locutor. Jingle cantado, a 108 batidas por minuto. | Quase silêncio por 2,5 s, clique da fita e narração calma, uma frase por imagem. |

### Doze regras que os três seguem

1. **Imagem de TV.** Quadro 4:3, canto arredondado e preto levantado: na cena filmada ele nunca chega a zero, fica de 11 para cima (em 255).
2. **A cor borra mais que a luz.** Em objeto nítido, a borda da cor chega a ser quase 8 vezes mais larga que a da luz.
3. **Um filme, uma cor.** Duas cores somam de 58 a 75% da tela, em média. Elas pintam cenário, roupa e luz.
4. **Cartela lisa.** Cor chapada, tudo centralizado, nenhuma textura no fundo.
5. **Sombra dura e curta na letra.** Sempre para a direita e para baixo, com 0,4 a 1% da largura da tela.
6. **Câmera no tripé.** Só 2 dos 51 planos têm movimento claro de câmera. Por isso o movimento vira acontecimento.
7. **Transição de máquina.** Portal, íris, coração, moldura, fusão e troca de canal. O truque aparece de propósito.
8. **Velocidade constante.** Portal, letreiro, íris e moldura andam sempre iguais, sem acelerar. É o jeito das máquinas da época.
9. **Luz de frente, grande e macia.** Rosto sem buraco escuro. A sombra cai de um lado só, no fundo.
10. **Produto parado, de frente.** Nome em cima, 3 a 4 segundos na tela, sem nada disputando.
11. **Voz primeiro, música depois.** Dois dos três seguram a música nos 3 primeiros segundos.
12. **Piada com cara séria.** Aviso oficial, selo e certificado dizem bobagem no tom mais sério possível.

## A TV

| Vidro apagado | Tela azul | Tela laranja |
|:---:|:---:|:---:|
| [![Vidro apagado](tv/exemplo-vertical-vidro-apagado.png)](tv/exemplo-vertical-vidro-apagado.png) | [![Tela azul](tv/exemplo-vertical-tela-azul.png)](tv/exemplo-vertical-tela-azul.png) | [![Tela laranja](tv/exemplo-vertical-tela-laranja.png)](tv/exemplo-vertical-tela-laranja.png) |

[Moldura vertical](tv/moldura-vertical-1080x1920.png) · [Moldura horizontal](tv/moldura-horizontal-1440x1080.png) · [Exemplo horizontal](tv/exemplo-horizontal-vidro-apagado.png)

A TV fica na tela do primeiro ao último quadro. Tudo acontece dentro do vidro. A moldura em `tv/` foi redesenhada a partir das medidas e não tem marca.

| Parte | Nome | O que é | Medida | Na vertical (1080 × 1920) | Cores |
|---|---|---|---|---|---|
| A | Gabinete | Plástico verde-oliva quase preto, em volta de tudo. | 2,9% da largura | 31 px | #21220F escuro, #373C20 claro |
| B | Aro | Fio claro de canto pequeno. Forte só no lado esquerdo. | 0,4% da largura | 4 px | #BEBCA3 esquerda, #7A786C direita, #777764 cima |
| C | Chanfro | Faixa inclinada entre o aro e o vidro. Dá a profundidade. | 4 a 4,5% da largura | 45 px | #88856F esquerda, #5D5B4D direita, #424227 cima, #817D74 baixo |
| D | Quina brilhante | Risco claro na diagonal: comprido embaixo à esquerda, curto em cima à esquerda, quase nada à direita. | 5% da largura | 54 px | #EAE8DC até 234 de 255 |
| E | Sombra do vidro | Linha escura onde o vidro encosta no plástico. | 0,3% da largura | 3 px | #625F47 linha |
| F | Vidro | Retângulo de lados abaulados. O topo é o lado mais curvo. | topo 2,8% da altura, base 1%, lados 0,8% da largura | 20, 8 e 6 px |  |
| G | Canto da tela | Bem fechado, quase quadrado. | raio de 3,8 a 5% da largura da tela | 43 px |  |
| H | Reflexo da sala | Dois pontos no alto à direita e um traço na borda direita. Não se mexem. | traço com 16% da altura da tela | parado | #F4F4EC branco a 45% |

**Margens da borda do quadro até o vidro, no original**

- Esquerda: 7,5%
- Direita: 7,7%
- Cima: 7,2% da altura (5,4% da largura)
- Baixo: 7,5% da altura (5,6% da largura)

**Vidro em 1080 × 1920:** x de 81 a 998, y de 60 a 1857 (918 × 1798 px). Canto com 43 px. Área livre para texto e assunto: x de 162 a 900, y de 250 a 1420.

### Regras da TV

- **Do primeiro ao último quadro.** A TV nunca sai. Abertura, cenas, letreiro e final acontecem dentro do vidro.
- **Limpa, sem marca.** Nenhum nome no gabinete. O logotipo do vídeo original não faz parte da peça.
- **Cravada.** A moldura fica no mesmo lugar nos 236 quadros em que aparece (medi todos; a diferença não passa de 1 pixel). Quem se move é a imagem de dentro.
- **O plástico reage à tela.** Com a tela azul, o chanfro de baixo vai para #72737D. Com a tela laranja, para #7F7966. São até 23 níveis em 255: pouco, mas prende a moldura à imagem.
- **Luz de cima, à esquerda.** Lado esquerdo claro, lado direito 30% mais escuro, topo na sombra, base clara.
- **Texto longe da borda.** No aviso, o texto fica entre 17 e 85% da largura: 9% de folga até o vidro.

### O que a tela mostra

| Quadro da FITA | Estado | Como é |
|---|---|---|
| 110 | Vidro apagado | Cinza-esverdeado, com grão leve. 1 a 2 quadros. |
| 112 | Tela azul | #0342FB no topo, #015FFF no meio. 3 quadros. |
| 115 | Imagem estourada | O efeito escolhido. 1 quadro. |
| 150 | Imagem assentada | O resto do tempo: degradê azul-acinzentado, linhas quase invisíveis. |
| 199 | Chuvisco | Pontos verdes sobre verde-escuro #2E452C. 2 a 3 quadros por vez. |
| 200 | Troca de canal | Faixa horizontal: em cima o novo, embaixo a imagem velha. 1 a 3 quadros. |
| 205 | Cartela falhando | O aviso já entrou, mas a imagem velha ainda aparece no quarto de baixo. 3 quadros. |
| 306 | Fantasma | A imagem anterior continua marcada no vidro. 5 quadros. |
| 320 | Tubo com linhas | Verde nas sombras, ciano nas luzes, linhas bem visíveis. |
| 350 | Entrar na TV | Fusão de cerca de 20 quadros em que a moldura some. No seu vídeo a TV fica; só a imagem de dentro troca. |

**A TV liga (FITA, quadros 108 a 116):** 108 busto com o controle, 109 imagem cortada, 110 vidro apagado, 111 azul entrando, 112 azul, 113 azul, 114 vidro apagado, 115 imagem estourada, 116 assentou.

## A imagem de tubo

| 115 · Estouro | 116 · Transição |
|:---:|:---:|
| [![115 · Estouro](tubo/quadro-115-estourado.jpg)](tubo/quadro-115-estourado.jpg) | [![116 · Transição](tubo/quadro-116-assentando.jpg)](tubo/quadro-116-assentando.jpg) |

| 150 · Imagem estável | 320 · Linhas |
|:---:|:---:|
| [![150 · Imagem estável](tubo/quadro-150-calmo.jpg)](tubo/quadro-150-calmo.jpg) | [![320 · Linhas](tubo/quadro-320-linhas.jpg)](tubo/quadro-320-linhas.jpg) |

É o efeito escolhido: quadro 115 da FITA (`tubo/quadro-115-estourado.jpg`). Dura um quadro só, quando a TV pega a imagem. Depois tudo assenta na versão calma (`tubo/quadro-150-calmo.jpg`).

| O que se vê | Medida no original | Em 1080 × 1920 |
|---|---|---|
| Linhas horizontais | uma a cada 2 pixels em 480 de largura; força de 0,9 a 1,5% da luz, maior nas áreas escuras do fundo | uma a cada 4 ou 5 px |
| Contorno claro | um fio branco-ciano em volta de cada objeto, com 0,6 a 1,2% da largura (lido na ampliação) | 7 a 13 px |
| Cor que escorre | a cor é 2 a 2,5 vezes mais borrada que a luz. Na imagem calma, o laranja ainda chega 0,8% atrasado para a direita | borda da cor com 12 a 16 px; atraso de 9 px |
| Dominante ciano | degradê do fundo: #67918E em cima, #72CDE2 no meio, #98EBFE embaixo | igual |
| Branco colorido | a letra creme vira #C6EBF6 | igual |
| Preto lavado | as tampas pretas ficam em verde-cinza, nunca em preto | piso de 50 em 255 |
| Luz cheia no centro | os cantos têm metade do brilho do meio | igual |
| Duração | 1 quadro no máximo do efeito, depois a versão calma | 1 a 3 quadros a cada ligada |

Depois do quadro 115 a imagem assenta: fundo #707B7D → #7F9FAC → #BEE3EF, letra #C7D2C4, contorno claro mais fino e linhas quase sumidas. No plano do cabelo (quadros 310 a 344) as linhas voltam, mais grossas: uma a cada 7 pixels, com 1,4 a 1,6% de força. Em 1080 de largura, uma a cada 16.

### Ordem das camadas, de baixo para cima (leitura)

1. Imagem em 4:3, com o preto levantado até perto de 50.
2. Banho de ciano, mais escuro em cima e mais claro embaixo.
3. Cor borrada (2 a 2,5 vezes mais que a luz) e levada 0,8% para a direita.
4. Contorno claro fino em volta dos objetos.
5. Linhas horizontais fracas, de 0,9 a 1,5%.
6. Cantos com metade da luz do centro.
7. Vidro por cima: dois pontos e um traço de reflexo, parados.
8. Moldura da TV por último, sempre no mesmo lugar.

## Cor

### DISCO

Azul nas pontas, branco no meio. A cor do começo volta no fim e fecha o vídeo.

| Cor | Nome | Onde | Quanto da tela |
|---|---|---|---|
| #1E37F6 | Azul-royal | cartelas de abertura e fim | 60 a 69% |
| #D3E1E9 | Branco azulado | estúdio | até 90% |
| #F8F8F9 | Branco de letra | casas da grade | 50% |
| #5D95DF | Azul do disco | objeto | 14% |
| #84DAFF | Azul-claro | mesa do produto | 28% |
| #BC463C | Vermelho batom | um único sinal | 5% |
| #171718 | Quase preto | só letras | 3% |

### LIMÃO

Um amarelo só, quebrado uma vez pelo escuro do forno, entre 5 e 8 s. Termina em creme liso.

| Cor | Nome | Onde | Quanto da tela |
|---|---|---|---|
| #C2B697 | Creme de parede | fundo de quase tudo | 46 a 91% |
| #BEA672 | Amarelo de móvel | cozinha | 29% |
| #C4A45D | Mostarda | piso | 62% |
| #CCBC9C | Creme de piso | piso | 34% |
| #8D6136 | Caramelo | massa e sombra | 8% |
| #1F1E21 | Preto do forno | um plano só | 30% |
| #FDE9B2 | Creme final | fechamento | 59% |

### FITA

Azul e preto até os 6 s, laranja no aviso, dourado contínuo até os 26 s e cinza na vitrine.

| Cor | Nome | Onde | Quanto da tela |
|---|---|---|---|
| #304A55 | Azul-petróleo | sala | 19% |
| #212017 | Preto oliva | fundo da fita e do aparelho | 38 a 62% |
| #A56D22 | Laranja queimado | rótulo e produto | pouco |
| #96611C | Laranja de aviso | cartela | 45% |
| #B1D7E8 | Azul de tubo | imagem na TV | 24% |
| #947551 | Dourado | cabelo e pele | 35 a 64% |
| #F1E8B0 | Creme de letra | nome, etiqueta e selo | pouco |

### Regras de cor

- Cada filme escolhe a temperatura e fica nela. DISCO é frio, LIMÃO é quente, FITA começa fria e esquenta quando entra na TV.
- A cor forte vem de coisa pintada: parede, móvel, cartela. A pele continua natural.
- Cor de destaque aparece pouco e uma vez: batom no DISCO, rótulo laranja na FITA.
- O branco nunca é puro na cena filmada. No LIMÃO ele para em 185 a 200 de 255.
- Letra clara é creme ou branco azulado, puxando para a cor do filme.

## Letra

| Jeito | Uso | Medidas | Onde | Fonte livre parecida |
|---|---|---|---|---|
| Itálico clássico | Título de abertura, em cima e embaixo da cartela | Altura 5 a 6% da tela. Traço fino e grosso bem diferentes. Sombra de 0,5 a 0,6% só para a direita. | DISCO, quadro 30 | Playfair Display 700 itálico |
| Serifada de cantos redondos | Uma letra por casa, na grade | Altura 15 a 19% da tela. Traço de 17% da altura. Preto #121112 sobre #F8F8F9, sem sombra. | DISCO, quadro 180 | Besley 700 |
| Letreiro de contorno | Lista que sobe por cima da cena | Caixa alta larga, letra clara com contorno escuro mais grosso à esquerda e embaixo. Uma linha a cada 11% da altura. | DISCO, quadro 694 | Goldman 700 |
| Serifada gorda | Nome no cartão final | 82% da largura, 14,5% da altura. Traço de 22% da altura, letras quase encostadas. Sombra de 0,8% × 0,6%. | DISCO, quadro 870 | Shrikhand 400 |
| Cursiva de neon | Título que se escreve | 49% da largura. Traço fino de espessura igual, inclinada cerca de 10° para cima. Sombra oliva #756F5A, 0,5% × 0,7%. | LIMÃO, quadro 60 | Damion 400 |
| Sem serifa miúda | Assinatura embaixo do título | Altura 3,3% da tela, 39% da largura, caixa alta, sombra igual à do título. | LIMÃO, quadro 625 | Inter 700 |
| Itálico gordo com floreio | Nome do produto e frases curtas | Altura 8 a 9% da tela, 53 a 80% da largura. Primeira letra com voluta. Creme #EEE4CD, sombra marrom 0,5% × 1%. | FITA, quadro 645 | Sansita Swashed 800 |
| Aviso de locadora | Paródia de cartela oficial | Placas com letra larga, sigla enorme (16% da altura), título estreito de 4,9% e texto de 2 a 2,3%, tudo em caixa alta. | FITA, quadro 250 | Oswald 700 |
| Etiqueta e selo | Chamada final | Etiqueta: 25% × 9%, canto levemente redondo. Selo de 28 pontas, 14% da largura, girado perto de 11°. | FITA, quadro 870 | Besley 700 |
| Serifa de logotipo | Cartão de abertura | 44% da largura no centro. Linha de apoio larga e espaçada, 2,2% da altura. | FITA, quadro 10 | Playfair Display 700 |

### Onde a letra fica (em % da tela: x0, y0, x1, y1)

| Cena | Bloco | x0 | y0 | x1 | y1 |
|---|---|---|---|---|---|
| DISCO 1: abertura | título, 5% | 37 | 4.2 | 65.8 | 9.4 |
| DISCO 1: abertura | título, 6% | 34.5 | 88.5 | 69 | 94.6 |
| DISCO 17: cartela final | nome, 14,5% | 9.4 | 52.5 | 91.4 | 67 |
| DISCO 17: cartela final | linha de apoio | 14 | 69 | 86 | 72.4 |
| DISCO 17: cartela final | data, 7,4% | 37.5 | 76 | 62.5 | 83.4 |
| DISCO 17: cartela final | miúdos, 2% | 8.5 | 87.4 | 91.5 | 92.1 |
| LIMÃO 1 e 13: título | título em 2 linhas | 25.4 | 22.4 | 74.6 | 54.7 |
| LIMÃO 1 e 13: título | linha de apoio | 30.6 | 57.4 | 69.7 | 60.6 |
| FITA 12, 14 e 16: frase | frase, 8 a 9% | 17 | 42.8 | 84.3 | 51.9 |
| FITA 18: última frase | frase, 8% | 32.4 | 80.2 | 97.8 | 87.9 |
| FITA 19: vitrine | nome, 10% | 29.6 | 15.8 | 67.6 | 26 |
| FITA 19: vitrine | etiqueta | 7.9 | 80.8 | 33 | 89.9 |
| FITA 19: vitrine | selo | 78.5 | 72.2 | 93.1 | 86.9 |
| DISCO 1: abertura | sinal | 27 | 25 | 79 | 72 |
| FITA 19: vitrine | produtos | 14 | 33 | 84 | 82 |

### Tempo de cada texto, em quadros

| Texto | Entra | Parado | Sai | Quadros por segundo |
|---|---|---|---|---|
| Títulos do DISCO | já na tela | 87 | coberto pelo portal | 30 |
| Letras da grade (1ª vez) | corte | 37 · 22 · 11 | corte | 30 |
| Letras da grade (2ª vez) | corte | 14 · 18 · 21 | corte | 30 |
| Letreiro | sobe | 262 no total | sobe | 30 |
| Título cursivo, abertura | 11 | 61 | corte | 24 |
| Título cursivo, final | 13 | 56 | 12 | 24 |
| Frase de impacto 1 | 35 | 6 | 32 | 30 |
| Frase de impacto 2 | 14 | 28 | 27 | 30 |
| Frase de impacto 3 | 21 | 12 | 25 | 30 |
| Frase de impacto 4 | 27 | 62 | corte | 30 |
| Aviso | corte | 98 | corte | 30 |
| Etiqueta | 15 | 77 | corte | 30 |
| Selo | 6 | 37 | corte | 30 |

### Regras de letra

- Uma família manda em cada filme. O resto é apoio pequeno.
- Nome grande: 14 a 17% da altura. Frase: 8 a 9%. Apoio: 3 a 5%. Miúdo: 2%.
- Texto no centro ou alinhado ao eixo da cena. No canto, só marca, etiqueta e selo.
- Sombra curta, dura, para a direita e para baixo. Está lá para o texto se ler sobre a imagem.
- A letra entra de um jeito ligado à cena: escrita, fusão, corte ou subida.
- Frase de impacto fica de 1 a 3 segundos, contando entrada e saída.

## Luz

Quatorze esquemas. Posição e altura da luz são leitura das sombras.

### L1 · Estúdio branco sem canto (DISCO 2 a 15)

- **Principal.** Uma luz grande, alta, do lado direito da câmera.
- **Qualidade.** Macia. A sombra do corpo aparece larga e sem borda, no fundo à esquerda.
- **Preenchimento.** O branco em volta devolve luz por todos os lados.
- **Contraluz.** Nenhum. O cabelo brilha pela luz principal.
- **Fundo.** Piso e parede são uma curva só, sem linha de chão. Branco azulado #DAE2EB.
- **Temperatura.** Fria, perto de luz do dia.
- **Número.** Branco 246, preto 42. Diferença entre os lados do rosto: pequena.

### L2 · Mesa azul do produto (DISCO 16)

- **Principal.** Mesma luz grande, da direita.
- **Qualidade.** Macia; sombra clara à esquerda da capa.
- **Preenchimento.** Mesa e fundo claros devolvem azul.
- **Contraluz.** Nenhum.
- **Fundo.** Papel azul-claro contínuo, mais claro no meio: #84DAFF.
- **Temperatura.** Fria.
- **Número.** A mesa e o fundo têm a mesma cor; a emenda fica a 86% da altura.

### L3 · Piso visto de cima (LIMÃO 1, 10 e 12)

- **Principal.** Do alto, à esquerda.
- **Qualidade.** Macia, com sombra curta à direita do objeto.
- **Preenchimento.** O piso claro devolve luz por baixo.
- **Contraluz.** Nenhum.
- **Fundo.** Xadrez em losango: mostarda #C4A45D e creme #CCBC9C.
- **Temperatura.** Quente.
- **Número.** Branco 198 a 221.

### L4 · Objeto com parede desfocada (LIMÃO 2 e 3)

- **Principal.** De frente, um pouco à esquerda.
- **Qualidade.** Macia, quase sem sombra.
- **Preenchimento.** Forte: o objeto não tem lado escuro.
- **Contraluz.** Nenhum.
- **Fundo.** Papel de parede florido, fora de foco: #BBB09B.
- **Temperatura.** Quente.
- **Número.** Preto só nos riscos do mostrador (77).

### L5 · Dentro do forno (LIMÃO 4)

- **Principal.** Lâmpada do próprio forno, em cima, no centro.
- **Qualidade.** Pequena e quente, só no produto.
- **Preenchimento.** Nenhum: em volta é preto.
- **Contraluz.** A cozinha clara, atrás, recorta a cabeça e as luvas.
- **Fundo.** A janela do forno, com vidro embaçado que tira o contraste do rosto.
- **Temperatura.** Quente sobre preto.
- **Número.** 52% da imagem escura com a porta fechada, 8% com ela aberta.

### L6 · Cozinha de uma cor só (LIMÃO 5 a 9)

- **Principal.** Grande, do alto à esquerda.
- **Qualidade.** Macia, mas desenha a sombra do corpo na parede, à direita.
- **Preenchimento.** Muito: móveis e parede claros enchem as sombras de amarelo.
- **Contraluz.** Nenhum.
- **Fundo.** Parede florida perto do corpo, por isso a sombra aparece.
- **Temperatura.** Quente, entre 3000 e 4000 K (leitura da skill).
- **Número.** Rosto: 0,5 ponto de diferença entre os lados. Branco para em 186 a 198.

### L7 · Rosto com fundo longe (LIMÃO 11)

- **Principal.** Grande, de frente, um pouco acima dos olhos.
- **Qualidade.** Muito macia.
- **Preenchimento.** Os dois lados do rosto têm a mesma luz (0,03 ponto).
- **Contraluz.** Um brilho quente no ombro direito.
- **Fundo.** Parede e flores bem desfocadas.
- **Temperatura.** Quente.
- **Número.** Branco 196.

### L8 · Pose no chão (LIMÃO 13 e 14)

- **Principal.** Do alto, à esquerda e de frente.
- **Qualidade.** Macia.
- **Preenchimento.** O piso devolve amarelo por baixo do rosto.
- **Contraluz.** Nenhum.
- **Fundo.** Lambri amarelo, perto do corpo.
- **Temperatura.** Quente.
- **Número.** Branco 200. O brilho de estrela foi posto depois, como efeito.

### L9 · Sala azul (FITA 2)

- **Principal.** Da esquerda, raspando a parede.
- **Qualidade.** Macia, mas some antes de chegar à direita.
- **Preenchimento.** Quase nenhum. O lado direito vai ao preto.
- **Contraluz.** De trás, no cabelo, no vestido e no metal da poltrona.
- **Fundo.** Parede azul-petróleo: quase 2 pontos mais clara à esquerda.
- **Temperatura.** Fria. Parede, piso e luz no mesmo azul.
- **Número.** A TV acesa é a segunda fonte, em ciano.

### L10 · Luz dura no objeto (FITA 3 e 4)

- **Principal.** Pequena e forte, da direita.
- **Qualidade.** Dura: metade da mão estoura, a outra some.
- **Preenchimento.** Nenhum.
- **Contraluz.** A própria luz principal risca a borda da fita.
- **Fundo.** Azul-cinza escuro em degradê, preto à esquerda.
- **Temperatura.** Quente na pele, fria no fundo.
- **Número.** O rótulo acende e apaga conforme gira. O truque está no ângulo; a lâmpada fica igual.

### L11 · Busto escuro com pontos de brilho (FITA 5)

- **Principal.** De frente e de cima, um pouco à esquerda.
- **Qualidade.** Macia e baixa.
- **Preenchimento.** Pouco.
- **Contraluz.** Luz no topo do cabelo.
- **Fundo.** Cinza-azulado escuro. Duas peças de acrílico brilham dos lados e enquadram o rosto.
- **Temperatura.** Quente no rosto, neutra no fundo.
- **Número.** Lado esquerdo 1 ponto mais claro. Branco em 132: imagem escura de propósito.

### L12 · A tela como fonte de luz (FITA 6 a 11)

- **Principal.** A própria tela ilumina o quadro.
- **Qualidade.** Difusa.
- **Preenchimento.** Uma luz fraca de cima, à esquerda, desenha o plástico.
- **Contraluz.** Risco claro nas quinas do chanfro.
- **Fundo.** Gabinete quase preto.
- **Temperatura.** A cor da imagem.
- **Número.** O plástico muda até 23 níveis (em 255) conforme a cor da tela.

### L13 · Macro difuso (FITA 12 a 18)

- **Principal.** Grande, da esquerda e de cima.
- **Qualidade.** Macia, com filtro de difusão: as luzes têm um véu em volta.
- **Preenchimento.** Médio: 0,5 ponto de diferença no rosto.
- **Contraluz.** De trás, em fios de cabelo.
- **Fundo.** Verde-oliva quase preto #252825, muito desfocado.
- **Temperatura.** Quente.
- **Número.** Branco entre 133 e 169. Só a renda chega a 215.

### L14 · Vitrine em degradê (FITA 19)

- **Principal.** Do alto, à esquerda.
- **Qualidade.** Média: a sombra da mão cai à direita com borda visível.
- **Preenchimento.** A mesa clara devolve luz por baixo.
- **Contraluz.** Reflexo comprido na lateral das embalagens.
- **Fundo.** Cinza: escuro em cima (#63615B), claro embaixo (#D5C7C3). São cerca de 2 pontos.
- **Temperatura.** Neutra, produto quente.
- **Número.** Branco 223, preto 40.

### Regras de luz

- Uma luz principal só. Nenhum dos 14 esquemas depende de duas luzes fortes.
- Ela fica alta e do lado da câmera. A sombra do nariz é curta e cai sempre para o mesmo lado.
- No rosto, a diferença entre os lados vai de 0 a 1 ponto. Nunca há metade preta.
- A sombra do corpo existe, mas aparece no fundo, de um lado só.
- A cor da luz é a cor do cenário: azul na sala azul, amarela na cozinha.
- O escuro é guardado para um plano que precisa dele: forno, sala azul, fita na mão.
- A luz também atua. A porta do forno abre, o rótulo acende, a TV liga.

## Câmera

| Posição | Vídeo e quadro | Para que serve |
|---|---|---|
| De frente, na altura do peito | DISCO, 118 | O padrão dos três. Dá cara de vitrine. |
| Grade frontal | DISCO, 192 | Vários tamanhos ao mesmo tempo, sem cortar. |
| De cima, perto de 40° | LIMÃO, 26 | Transforma o chão em estampa. |
| Zoom relâmpago | LIMÃO, 107 | O único zoom dos três vídeos. |
| De dentro para fora | LIMÃO, 130 | A câmera ocupa o lugar do objeto. |
| De lado, corpo inteiro | LIMÃO, 224 | Conta a ação como em história em quadrinhos. |
| Frontal simétrico | LIMÃO, 258 | Cenário inteiro, fogão no centro. |
| No nível do chão | LIMÃO, 342 | O pé vira personagem. |
| Contra a parede | LIMÃO, 376 | Objeto voando, sem referência de chão. |
| Plano geral com vazio | FITA, 50 | Muito ar em volta do corpo. |
| Macro | FITA, 61 | Só a mão e o objeto. |
| Rosto inclinado | FITA, 480 | O rosto entra torto, cerca de 25°. |

- Tripé em 49 dos 51 planos. O corte faz o trabalho que hoje a câmera faria.
- Altura da câmera segue o assunto: peito no estúdio, objeto no macro, piso nos pés.
- Quase tudo é de frente para a parede do fundo. Linhas do cenário ficam retas.
- Lentes (leitura pela perspectiva): normal no estúdio, um pouco aberta na cozinha e na sala azul, longa nos rostos e macro no cabelo e na fita.
- Fundo desfocado só quando importa o rosto: LIMÃO 11 e os macros da FITA.
- Primeiro plano com objeto (forno, controle, restos da torta) dá profundidade sem mover a câmera.

### Os dois únicos movimentos de câmera

- **Zoom relâmpago** (LIMÃO 3, quadros 102 a 112): corte para longe, dois quadros de espera, disparo com borrão e batida no zero. Cresce 8,4 vezes em 10 quadros. Depois a imagem treme de 1 a 2%.
- **Empurrão** (LIMÃO 6, quadros 268 a 290): começa quando a artista se vira e acaba antes de ela parar. Partida e chegada suaves, sem recuo. O cenário cresce 2,9 vezes.

## Movimento

“q” é quadro. As curvas ponto a ponto estão em `style 80s.json`, em `curvas`.

| Movimento | Onde | Quadros | Como anda | Tempo |
|---|---|---|---|---|
| Voo do objeto | DISCO 1 | 54 q | Curva em S no espaço; cresce 4 vezes e para de frente | 1,8 s |
| Portal | DISCO 2 | 18 q | Reta: +4,4% da largura por quadro | 0,6 s |
| Troca da grade | DISCO 3 a 5 | 37·22·11 q | Corte seco que acelera | 2,3 s |
| Letreiro | DISCO 12 a 15 | sem parar | Reta: 25% da altura por segundo | 8,7 s |
| Moldura que encolhe | DISCO 16 | 82 q | Reta: −0,9% da largura por quadro | 2,7 s |
| Traço de neon | LIMÃO 1 | 27 q | Desenha no sentido do relógio, a partir do topo | 1,1 s |
| Cor que chega | LIMÃO 1 | 27 a 35 q | Reta, do cinza à cor cheia | 1,3 s |
| Zoom relâmpago | LIMÃO 3 | 10 q | Curva em S: 8,4 vezes; depois treme 1 a 2% | 0,4 s |
| Porta que abre | LIMÃO 4 | 20 q | Desce e a luz entra | 0,8 s |
| Empurrão | LIMÃO 6 | 22 q | Curva em S: 2,9 vezes, sem recuo | 0,9 s |
| Queda | LIMÃO 10 | 9 q + 4 q | Acelera, bate e racha. A sombra chega 7 quadros antes | 0,5 s |
| Coração que fecha | LIMÃO 14 | 20 q | Rápido no começo, lento no fim (potência 2,8) | 0,8 s |
| Íris que abre | FITA 2 | 15 q | Reta: +6,8% da largura por quadro | 0,5 s |
| TV que liga | FITA 6 | 7 q | Cortada, cinza, azul (3), cinza, estourada | 0,2 s |
| Troca de canal | FITA 8 a 11 e 20 | 1 a 3 q | Faixa horizontal com a imagem velha embaixo | 0,1 s |
| Fusão | FITA 12 a 18 | 17 a 25 q | Curva em S | 0,6 a 0,8 s |
| Etiqueta que salta | FITA 19 | 15 q | Passa 14% do tamanho no 9º quadro e assenta | 0,5 s |
| Selo que salta | FITA 19 | 6 q | Passa cerca de 10% no 4º quadro e assenta no 6º | 0,2 s |

- Transição de máquina anda reto: portal, íris, letreiro e moldura não aceleram nem freiam.
- Movimento de câmera e fusão têm partida e chegada suaves.
- Selo e etiqueta passam do tamanho e voltam: 10 a 14% a mais, em 6 a 15 quadros.
- Duração típica: 10 a 25 quadros. Mais longo que isso, só quando o movimento é a cena.
- Antes e depois de um movimento forte, a imagem fica parada.

## Componentes

| Componente | Onde | O que é | Medida |
|---|---|---|---|
| Moldura de TV | FITA 6 a 11 | Gabinete oliva, aro, chanfro e vidro abaulado. Escolhida para o vídeo todo. | Margens de 7,5% dos lados. Aro a 2,9% da borda. Parada o vídeo todo. |
| Imagem de tubo | FITA 6 | Linhas, contorno claro, cor escorrida, ciano. Escolhida. | Linhas a cada 0,4% da largura. Contorno claro de 0,6 a 1,2%. Pico de 1 quadro. |
| Chuvisco | FITA 8, 10 e 20 | Pontos verdes, 2 a 8 quadros, entre um assunto e outro. | Fundo #2E452C. No som, um chiado fraco. |
| Tela azul | FITA 6 e 8 | 1 a 3 quadros. Diz “sem sinal”. | #0342FB no topo, #015FFF no meio. |
| Faixa de troca | FITA 6, 8, 9 e 20 | Corte horizontal a 70% da altura, com a imagem velha embaixo. | Dura de 1 a 3 quadros. |
| Fantasma | FITA 10 | Imagem anterior apagada sobre o chuvisco. | 5 quadros, logo depois da cartela. |
| Cartela lisa | DISCO 1 | Fundo chapado, sinal no centro, títulos em cima e embaixo. | #1E37F6 em 60 a 69% da tela. Sinal com 52% da largura. |
| Objeto que voa | DISCO 1 | Gira em 3D, faz sombra na cartela e para de frente. | 54 quadros de voo. Cresce 4 vezes e fica parado 32. |
| Cartão preto | FITA 1 | Logotipo pequeno e silêncio. | Preto em 14 de 255. Logotipo com 44% da largura. |
| Piso xadrez | LIMÃO 1, 10 e 12 | Losangos vistos de cima. Serve de fundo para título e para queda. | #C4A45D e #CCBC9C, com a câmera a cerca de 40°. |
| Forma de neon | LIMÃO 1 | Contorno que se desenha, com brilho em volta. No original é um coração. | 69% da largura. Desenha em 27 quadros. |
| Marca-d’água | LIMÃO 2 a 12 | Forma e nome em traço fino, 13% da largura, no canto. | Fica do plano 2 ao 12, sempre no mesmo lugar. |
| Portal | DISCO 2 | Círculo que sai de um objeto redondo e vira a próxima cena. | Nasce com 21% da largura e cresce 4,4% por quadro. |
| Grade 3 × 3 | DISCO 3 a 5 e 9 a 11 | Letras em xadrez com vídeo nas outras casas. | Letra com 15 a 19% da altura. Trocas de 37, 22 e 11 quadros. |
| Mosaico de tamanhos | DISCO 6 a 8 | Close na diagonal, corpo inteiro no resto, centro com fio branco. | Cerca de 1,9 s por mosaico. |
| Letreiro | DISCO 12 a 15 | Lista que sobe sem parar, por cima dos cortes. | Uma linha a cada 11% da altura. Sobe 25% por segundo. |
| Moldura de forma | DISCO 16 | Borda branca grossa que encolhe e vira logotipo. | Encolhe até 38,75% da largura, em 82 quadros. |
| Cartela final | DISCO 17 | Logotipos em cima, nome enorme, data e miúdos. | Nome com 14,5% da altura, data 7,4%, miúdos 2%. Parada 2,2 s. |
| Quadro dentro do quadro | LIMÃO 4 | Janela do forno, TV ou porta emoldurando o rosto. | Janela de x 12 a 84% e y 10 a 51%. |
| Relógio com alarme | LIMÃO 2 e 3 | Contagem que chega ao zero e dispara a história. | 44% da largura no close; 14% antes do zoom. |
| Cenário de uma cor | LIMÃO 5 a 9 | Móvel, parede, louça e fruta no mesmo amarelo. | #C2B697 em 46 a 91% da tela. |
| Brilho de estrela | LIMÃO 13 e 14 | Oito pontas finas no produto. Acende junto com o coração. | Cerca de 1 s. Some depois do coração. |
| Íris de forma | LIMÃO 14 | A forma do título fecha no produto e sobra a cor lisa. | 20 quadros. Centro em 47% da largura e 70% da altura. |
| Íris redonda | FITA 2 | Círculo que abre do centro do cartão preto. | 15 quadros, 6,8% da largura por quadro. |
| Objeto da época | FITA 3 e 4 | Fita, videocassete, controle: fazem a história começar. | 1 s na tela, somando os dois planos. |
| Aviso de locadora | FITA 9 | Selo de classificação e texto sério com piada. | Sigla com 16% da altura, texto com 2 a 2,3%. Fica 3,3 s. |
| Frase de impacto | FITA 12, 14, 16 e 18 | Duas ou três palavras sobre o macro, com sombra dura. | 8 a 9% da altura, 53 a 80% da largura, no meio da tela. |
| Vitrine | FITA 19 | Produtos em linha, nome em cima, degradê cinza. | Produtos de x 14 a 84%. Nome com 10% da altura. Fica 3,2 s. |
| Etiqueta | FITA 19 | Placa creme que salta no canto de baixo. | 25% × 9% da tela. Salta até 114% e assenta em 15 quadros. |
| Selo estrelado | FITA 19 | Estrela de muitas pontas com a última piada. | 28 pontas, 14% da largura, girado 11°. Assenta em 6 quadros. |

## Textura

| Plano | Preto / branco (0 a 255) | Borda da luz / da cor (% da largura) | Canto ÷ centro |
|---|---|---|---|
| DISCO · letras da grade | 15 / 255 | 0,75% / 2,27% | 1,27 |
| DISCO · letreiro | 36 / 245 | 2,18% / 2,36% | 1,44 |
| DISCO · produto | 47 / 217 | 0,22% / 1,68% | 1,78 |
| DISCO · cartela final | 22 / 255 | 0,61% / 2,12% | 0,79 |
| LIMÃO · cozinha | 66 / 186 | 3,29% / 2,53% | borda preta |
| LIMÃO · pose final | 70 / 200 | 3,88% / 2,42% | borda preta |
| FITA · sala azul | 11 / 206 | 3,59% / 3,18% | 0,65 |
| FITA · produto na TV | 29 / 237 | 0,72% / 2,25% | 0,49 |
| FITA · aviso | 29 / 219 | 1,65% / 0,84% | 0,73 |
| FITA · cabelo | 53 / 203 | 4,50% / 3,44% | 0,82 |
| FITA · rosto | 34 / 164 | 4,73% / 3,74% | 0,92 |
| FITA · vitrine | 32 / 234 | 1,48% / 1,72% | 0,99 |

- Preto nunca chega a zero na cena filmada: fica entre 11 e 86 (de 255), conforme o filme.
- O branco também é segurado: de 185 a 200 no LIMÃO, quase sempre abaixo de 215 na FITA. Só o estúdio branco, a letra e a cartela chegam perto de 255.
- A luz é um pouco macia; a cor é bem mais. Onde a luz é nítida, a cor borra de 2 a 8 vezes mais.
- Grão e tremor quase não existem nos três (grão até 0,5 nível, tremor até 0,15 pixel). Exagerar nisso é o erro mais comum de efeito VHS.
- Canto de fora: o LIMÃO tem borda preta redonda com 2 a 3% da largura de raio. A FITA usa a TV.
- Linhas horizontais só aparecem quando a imagem está dentro da TV.

## Som e ritmo

|   | DISCO | LIMÃO | FITA |
|---|---|---|---|
| Quem fala | Voz grave, perto do microfone | Ninguém. Canção responde pela narração | Voz calma, média, 158 a 218 Hz |
| Altura da voz | cerca de 110 a 150 Hz | canto em torno de 250 Hz | 170 a 180 Hz no meio |
| Ritmo da fala | 4,5 sílabas por segundo | — | 3,3 a 4,7 sílabas por segundo |
| Quando fala | 0,2 a 3,2 s · 22,7 a 27,6 s · 27,9 a 29,3 s | canta de 4,4 a 11 s e de 23,6 a 29 s | 8 blocos, com pausas de 0,26 a 1,13 s |
| Música | entra aos 3,0 s com o portal; 104 bpm, fá maior | desde o início; 108 bpm, dó maior | por baixo da voz; cerca de 86 bpm, fá maior |
| Volume final | −14,4 LUFS | −14,3 LUFS | −15,0 LUFS |
| Voz contra música | voz 4,6 dB abaixo na média do filme | voz 5,3 dB abaixo | voz 2,3 dB acima |
| Cortes na batida | 38% | 25% | 44% |
| Cortes na pausa da fala | 71% | — | 73% |
| Efeitos | quase nenhum | sino aos 20,4 s | clique aos 2,67 s, batida aos 2,94 s, estalo aos 10,26 s |

### A narração, bloco por bloco

| Vídeo | Quando | O que o bloco faz | Palavras por segundo | Volume da voz (dB) |
|---|---|---|---|---|
| DISCO | 0,2 a 3,2 s | Diz quem é e o nome do disco | 2,0 | −21,0 |
| DISCO | 22,7 a 27,6 s | Diz o que vem dentro: quantas faixas e qual é o sucesso | 2,0 | −20,8 |
| DISCO | 27,9 a 29,3 s | Fecha a venda em três palavras | 2,1 | −19,0 |
| FITA | 3,8 a 11,1 s | Aviso em tom oficial, em dois blocos, sobre o produto e a cartela | 2,7 | −18,9 |
| FITA | 12,0 a 14,8 s | Promessa 1 | 2,1 | −17,3 |
| FITA | 15,9 a 18,6 s | Promessa 2 | 1,8 | −18,0 |
| FITA | 19,8 a 22,3 s | Promessa 3 | 2,0 | −16,1 |
| FITA | 23,4 a 25,7 s | Promessa 4: a mais lenta e a mais forte | 1,3 | −13,7 |
| FITA | 26,7 a 28,0 s | Nome do produto, rápido | 3,1 | −16,6 |
| FITA | 28,5 a 29,7 s | Piada final | 2,4 | −16,8 |

### Regras de som

- A frase acaba e a imagem troca. Isso acontece em 7 de cada 10 cortes com voz.
- A voz ocupa o começo e o fim. O meio é da música.
- Silêncio também é recurso: a FITA segura 2,5 s quase muda e estoura no primeiro corte depois do clique.
- O tom é de quem vende com carinho: sorriso na voz, frase curta, última palavra apoiada.
- Na FITA a voz sobe 5 dB e fica mais lenta até a quarta promessa. Depois relaxa.

### O ritmo de cada vídeo

**DISCO**

- 0 s: objeto já voando e nome na tela.
- 3 s: portal, música e rosto, tudo junto.
- 4 a 6,3 s: três palavras em ritmo cada vez mais rápido.
- 12 a 13,8 s: repete o nome.
- 13,8 a 24 s: o letreiro puxa o olho enquanto o corpo dança.
- 24 s: oferta. 27,9 s: cartela parada para ler.

**LIMÃO**

- 0 s: neon desenhando, sem cor.
- 2 s: a cor chega.
- 4,3 s: zoom no alarme. Começa a história.
- 6,9 s: a porta abre e a luz entra.
- 13,6 a 17 s: escorrega, voa e cai.
- 18,3 s: reação. 22,5 s: assume a bagunça. 28,3 s: fecha em coração.

**FITA**

- 0 s: cartão mudo.
- 1,9 a 2,9 s: fita, clique, corte. Três planos em 1 s.
- 3,6 s: a TV liga.
- 6,8 s: aviso falso. A piada segura 3,3 s.
- 11,5 s: entra na TV.
- 12 a 26,6 s: quatro promessas, uma por imagem. 26,6 s: vitrine, selo e chuvisco.

### O que segura a atenção

- **Movimento antes da explicação.** Nos três, algo já se mexe ou intriga no primeiro meio segundo.
- **Uma virada nos 5 primeiros segundos.** Portal aos 3,0 s, zoom aos 4,3 s, TV ligando aos 3,6 s.
- **Informação nova a cada 1,5 a 2 s.** É a duração média dos planos: 1,8, 2,1 e 1,5 s.
- **Corte curto cercado de corte longo.** DISCO acelera até um plano de 11 quadros; mais tarde segura um de 4 s. O contraste acorda.
- **Um fio que atravessa os cortes.** Letreiro, marca no canto, narração. Algo continua enquanto a imagem muda.
- **Promessa e pagamento.** O relógio promete o alarme; o limão no chão promete o tombo; o aviso promete a cena proibida.
- **Pausa para ler no fim.** A cartela final fica parada 2,2 s. A vitrine, 3,2 s.
- **Fim que serve de começo.** A FITA acaba em chuvisco: o vídeo pode recomeçar sem emenda.

## Medidas em 1080 × 1920, 30 quadros por segundo

A largura de 100% vale o vidro da TV, com 918 px. O LIMÃO tem 24 quadros por segundo, então os tempos dele crescem 25%.

| Letra | No original | No vertical |
|---|---|---|
| Nome grande | 82% da largura, 14,5% da altura | 750 px de largura, 100 px de altura |
| Frase de impacto | 53 a 80% da largura, 8 a 9% da altura | 490 a 735 px, com 55 a 62 px de altura |
| Título cursivo | 49% da largura | 450 px |
| Linha de apoio | 39% da largura, 3,3% da altura | 360 px, com 23 px de altura |
| Miúdos | 2% da altura | 14 px: ilegível no celular |
| Sombra da letra | 0,4 a 1% da largura | 4 a 9 px |
| Etiqueta | 25% da largura | 230 px |
| Selo | 14% da largura | 130 px |
| Marca no canto | 13% da largura | 120 px |

| Movimento | Vídeo | No original | A 30 por segundo |
|---|---|---|---|
| Neon que se desenha | LIMÃO | 27 | 34 |
| Título que se escreve | LIMÃO | 11 a 13 | 14 a 16 |
| Cor que chega | LIMÃO | 27 a 35 | 34 a 44 |
| Zoom relâmpago | LIMÃO | 10 | 13 |
| Empurrão | LIMÃO | 22 | 28 |
| Porta que abre | LIMÃO | 20 | 25 |
| Queda, depois racha | LIMÃO | 9 + 4 | 11 + 5 |
| Coração que fecha | LIMÃO | 20 | 25 |
| Portal | DISCO | 18 | 18 |
| Moldura que encolhe | DISCO | 82 | 82 |
| Letreiro | DISCO | 25% da altura por segundo | 0,83% por quadro |
| Íris redonda | FITA | 15 | 15 |
| TV que liga | FITA | 7 | 7 |
| Troca de canal inteira | FITA | 8 | 8 |
| Fusão | FITA | 17 a 25 | 17 a 25 |
| Etiqueta que salta | FITA | 15 | 15 |
| Selo que salta | FITA | 6 | 6 |

| Som e ritmo | Nos três vídeos |
|---|---|
| Volume final | −14,3 a −15,0 LUFS |
| Voz | 2 a 3 palavras por segundo; a frase mais importante desce para 1,3 |
| Pausa entre frases | 0,26 a 1,13 s |
| Música | 86 a 108 batidas por minuto |
| Duração do plano | 1,5 a 2,1 s em média, de 0,2 a 5,8 s |

| Cor | Função |
|---|---|
| #1E37F6 | cartela |
| #F8F8F9 | letra na cartela |
| #121112 | letra preta |
| #F1E8B0 | letra creme, etiqueta e selo |
| #C2B697 | cenário quente |
| #C4A45D | piso |
| #304A55 | sala fria |
| #96611C | aviso |
| #947551 | macro dourado |
| #2E452C | chuvisco |
| #015FFF | tela sem sinal |
| #72CDE2 | tubo estourado |
| #7F9FAC | tubo calmo |
| #21220F | gabinete da TV |

## Decupagem: os 51 planos

### DISCO

#### DISCO 1 · Abertura com o disco voando

Quadros 2 a 88 · 0,07 a 2,97 s · dura 2,90 s · papel: gancho

- **Plano.** Cartela
- **Quadro.** Simetria total: título em cima (y 4 a 9%), marca de batom no centro (x 27 a 79%), título embaixo (y 88 a 95%).
- **Ângulo.** Frontal, sem perspectiva. Só o disco tem profundidade.
- **Câmera.** Parada.
- **Luz.** Cor lisa, sem luz de cena. O disco tem brilho próprio e uma sombra azul-escura macia, para baixo e para a esquerda.
- **Letra.** Dois títulos em itálico clássico, na tela desde o primeiro quadro.
- **Ação.** O disco entra pequeno no alto à esquerda, faz uma curva, escapa um pouco pela direita e volta de frente. Cresce 4 vezes em 54 quadros e fica parado 32.
- **Entrada.** Começa já em movimento, 2 quadros depois do preto.
- **Som.** Só a voz grave, sem música. Diz quem é e o que é em 3 segundos.
- **Cores.** #1E37F6 (69%), #5D95DF (14%), #BC463C (5%), #A14268 (4%), #3A3AC0 (3%), #694396 (3%). Preto 63, branco 187 (de 255).

| Quadro 4 | Quadro 32 | Quadro 60 |
|:---:|:---:|:---:|
| [![Quadro 4](planos/disco-01-q004.jpg)](planos/disco-01-q004.jpg) | [![Quadro 32](planos/disco-01-q032.jpg)](planos/disco-01-q032.jpg) | [![Quadro 60](planos/disco-01-q060.jpg)](planos/disco-01-q060.jpg) |


#### DISCO 2 · Portal no centro do disco

Quadros 89 a 119 · 2,97 a 4,00 s · dura 1,03 s · papel: contexto

- **Plano.** Plano médio
- **Quadro.** Busto centralizado, mãos na cintura. Topo da cabeça a 8% da borda, olhos a 35% da altura.
- **Ângulo.** Frontal, na altura do peito.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** Os títulos somem, cobertos pelo círculo.
- **Ação.** O rótulo do disco vira uma janela. O círculo cresce sempre na mesma velocidade (4,4% da largura por quadro) e toma a tela em 18 quadros.
- **Entrada.** Portal circular a partir do rótulo, que tem 21% da largura.
- **Som.** A música entra junto com o portal, aos 3,0 s.
- **Cores.** #1F37F5 (38%), #E6F4FD (25%), #AF9170 (10%), #5185D4 (9%), #CCC0A5 (8%), #8EB9E3 (5%). Preto 64, branco 247 (de 255).

| Quadro 92 | Quadro 104 | Quadro 118 |
|:---:|:---:|:---:|
| [![Quadro 92](planos/disco-02-q092.jpg)](planos/disco-02-q092.jpg) | [![Quadro 104](planos/disco-02-q104.jpg)](planos/disco-02-q104.jpg) | [![Quadro 118](planos/disco-02-q118.jpg)](planos/disco-02-q118.jpg) |


#### DISCO 3 · Grade de letras: palavra 1

Quadros 120 a 156 · 4,00 a 5,23 s · dura 1,23 s · papel: informação

- **Plano.** Grade 3 × 3
- **Quadro.** Letras nas casas 1, 3, 5, 7 e 9. Corpo inteiro nas casas 2, 4, 6 e 8.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto. As casas de letra são branco puro; as de vídeo, branco azulado.
- **Letra.** Uma letra preta por casa, com 15 a 19% da altura da tela.
- **Ação.** A mesma dança roda nas 4 casas, cada uma um pouco atrasada. Parece coreografia, mas é repetição.
- **Entrada.** Corte seco.
- **Som.** Canção com batida forte a cada 1,16 s.
- **Cores.** #F8F8F9 (50%), #D1DEE7 (40%), #171718 (3%), #676461 (3%), #A6ABAD (3%). Preto 15, branco 255 (de 255).

| Quadro 121 | Quadro 138 | Quadro 156 |
|:---:|:---:|:---:|
| [![Quadro 121](planos/disco-03-q121.jpg)](planos/disco-03-q121.jpg) | [![Quadro 138](planos/disco-03-q138.jpg)](planos/disco-03-q138.jpg) | [![Quadro 156](planos/disco-03-q156.jpg)](planos/disco-03-q156.jpg) |


#### DISCO 4 · Grade de letras: palavra 2

Quadros 157 a 178 · 5,23 a 5,97 s · dura 0,73 s · papel: informação

- **Plano.** Grade 3 × 3
- **Quadro.** Uma letra só, na casa do centro. Dança nas outras 8.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** Letra e apóstrofo no centro.
- **Ação.** 8 cópias da dança, cada uma em um momento diferente.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #D1DFE8 (77%), #F5F5F6 (12%), #C4C5BC (4%), #8D908E (3%), #504C47 (3%), #C3AF87 (2%). Preto 77, branco 250 (de 255).

| Quadro 158 | Quadro 168 | Quadro 178 |
|:---:|:---:|:---:|
| [![Quadro 158](planos/disco-04-q158.jpg)](planos/disco-04-q158.jpg) | [![Quadro 168](planos/disco-04-q168.jpg)](planos/disco-04-q168.jpg) | [![Quadro 178](planos/disco-04-q178.jpg)](planos/disco-04-q178.jpg) |


#### DISCO 5 · Grade de letras: palavra 3

Quadros 179 a 189 · 5,97 a 6,33 s · dura 0,37 s · papel: informação

- **Plano.** Grade 3 × 3
- **Quadro.** Volta o desenho da primeira grade, com outras letras.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** Cinco letras, no mesmo lugar das primeiras.
- **Ação.** Fica só 11 quadros. A troca acelera: 37, 22 e 11 quadros.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #F8F8F8 (52%), #D1DFE8 (39%), #BCBFBE (3%), #191919 (2%), #8A8986 (2%), #595552 (2%). Preto 22, branco 255 (de 255).

| Quadro 180 | Quadro 184 | Quadro 189 |
|:---:|:---:|:---:|
| [![Quadro 180](planos/disco-05-q180.jpg)](planos/disco-05-q180.jpg) | [![Quadro 184](planos/disco-05-q184.jpg)](planos/disco-05-q184.jpg) | [![Quadro 189](planos/disco-05-q189.jpg)](planos/disco-05-q189.jpg) |


#### DISCO 6 · Mosaico com o rosto

Quadros 190 a 249 · 6,33 a 8,33 s · dura 2,00 s · papel: clima

- **Plano.** Grade 3 × 3
- **Quadro.** Rosto em close nas casas 1, 5 e 9 (a diagonal). Corpo inteiro nas outras 6.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto. A casa do centro tem fio branco em volta e mais contraste que as vizinhas.
- **Letra.** Nenhuma.
- **Ação.** O rosto olha para os lados enquanto os corpos dançam. Dois tamanhos na mesma grade.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #D4E1E9 (75%), #D9C29F (13%), #B68E60 (7%), #A0A5A4 (2%), #695E52 (2%). Preto 86, branco 248 (de 255).

| Quadro 192 | Quadro 220 | Quadro 248 |
|:---:|:---:|:---:|
| [![Quadro 192](planos/disco-06-q192.jpg)](planos/disco-06-q192.jpg) | [![Quadro 220](planos/disco-06-q220.jpg)](planos/disco-06-q220.jpg) | [![Quadro 248](planos/disco-06-q248.jpg)](planos/disco-06-q248.jpg) |


#### DISCO 7 · Mosaico só de corpo

Quadros 250 a 305 · 8,33 a 10,20 s · dura 1,87 s · papel: clima

- **Plano.** Grade 3 × 3
- **Quadro.** 9 corpos inteiros; a casa do centro é destacada.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto. Centro mais claro e mais contrastado, com fio branco.
- **Letra.** Nenhuma.
- **Ação.** A dança continua. É o respiro entre dois closes.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #D3E1E9 (90%), #B2B7B6 (4%), #C7B28B (2%), #82817C (2%), #58514A (2%). Preto 80, branco 248 (de 255).

| Quadro 251 | Quadro 280 | Quadro 304 |
|:---:|:---:|:---:|
| [![Quadro 251](planos/disco-07-q251.jpg)](planos/disco-07-q251.jpg) | [![Quadro 280](planos/disco-07-q280.jpg)](planos/disco-07-q280.jpg) | [![Quadro 304](planos/disco-07-q304.jpg)](planos/disco-07-q304.jpg) |


#### DISCO 8 · Mosaico com os pés

Quadros 306 a 360 · 10,20 a 12,03 s · dura 1,83 s · papel: clima

- **Plano.** Grade 3 × 3
- **Quadro.** Pés em close nas casas 1, 5 e 9. Corpo inteiro nas outras 6.
- **Ângulo.** Frontal; o close dos pés é visto um pouco de cima.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** Nenhuma.
- **Ação.** Pés em ponta giram no lugar. Mesma diagonal do mosaico do rosto.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #D2DEE5 (80%), #B0B5B5 (6%), #2D2B2C (5%), #494542 (4%), #7C7975 (3%), #C6B591 (2%). Preto 37, branco 238 (de 255).

| Quadro 308 | Quadro 334 | Quadro 358 |
|:---:|:---:|:---:|
| [![Quadro 308](planos/disco-08-q308.jpg)](planos/disco-08-q308.jpg) | [![Quadro 334](planos/disco-08-q334.jpg)](planos/disco-08-q334.jpg) | [![Quadro 358](planos/disco-08-q358.jpg)](planos/disco-08-q358.jpg) |


#### DISCO 9 · Grade de letras: palavra 1, de novo

Quadros 361 a 374 · 12,03 a 12,50 s · dura 0,47 s · papel: informação

- **Plano.** Grade 3 × 3
- **Quadro.** Igual ao plano 3.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** As mesmas cinco letras.
- **Ação.** A repetição fixa o nome. Agora o ritmo é parelho: 14, 18 e 21 quadros.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #F8F8F9 (50%), #D1DFE8 (39%), #CCCDC8 (3%), #615E5A (3%), #171617 (2%), #969A9B (2%). Preto 15, branco 255 (de 255).

| Quadro 362 | Quadro 368 | Quadro 374 |
|:---:|:---:|:---:|
| [![Quadro 362](planos/disco-09-q362.jpg)](planos/disco-09-q362.jpg) | [![Quadro 368](planos/disco-09-q368.jpg)](planos/disco-09-q368.jpg) | [![Quadro 374](planos/disco-09-q374.jpg)](planos/disco-09-q374.jpg) |


#### DISCO 10 · Grade de letras: palavra 2, de novo

Quadros 375 a 392 · 12,50 a 13,10 s · dura 0,60 s · papel: informação

- **Plano.** Grade 3 × 3
- **Quadro.** Igual ao plano 4.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** Letra e apóstrofo no centro.
- **Ação.** 18 quadros.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #D1DFE7 (78%), #F5F5F6 (12%), #A9B1B4 (3%), #C3B18D (3%), #76726C (3%), #413C38 (2%). Preto 76, branco 249 (de 255).

| Quadro 376 | Quadro 384 | Quadro 392 |
|:---:|:---:|:---:|
| [![Quadro 376](planos/disco-10-q376.jpg)](planos/disco-10-q376.jpg) | [![Quadro 384](planos/disco-10-q384.jpg)](planos/disco-10-q384.jpg) | [![Quadro 392](planos/disco-10-q392.jpg)](planos/disco-10-q392.jpg) |


#### DISCO 11 · Grade de letras: palavra 3, de novo

Quadros 393 a 413 · 13,10 a 13,80 s · dura 0,70 s · papel: informação

- **Plano.** Grade 3 × 3
- **Quadro.** Igual ao plano 5.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** As mesmas cinco letras.
- **Ação.** 21 quadros. Fecha o bloco das grades.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #F8F7F8 (51%), #D1DFE7 (41%), #9DA1A3 (2%), #615D59 (2%), #19191A (2%). Preto 21, branco 255 (de 255).

| Quadro 394 | Quadro 404 | Quadro 413 |
|:---:|:---:|:---:|
| [![Quadro 394](planos/disco-11-q394.jpg)](planos/disco-11-q394.jpg) | [![Quadro 404](planos/disco-11-q404.jpg)](planos/disco-11-q404.jpg) | [![Quadro 413](planos/disco-11-q413.jpg)](planos/disco-11-q413.jpg) |


#### DISCO 12 · Corpo inteiro com letreiro

Quadros 414 a 537 · 13,80 a 17,93 s · dura 4,13 s · papel: informação

- **Plano.** Plano inteiro
- **Quadro.** O corpo ocupa 85% da altura, um pouco à direita do centro (54%). Muito branco em volta.
- **Ângulo.** Frontal, na altura da cintura.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto. Dá para ver a sombra grande e macia do corpo no fundo, à esquerda.
- **Letra.** O letreiro começa a subir 1,2 s depois do corte. Uma linha a cada 11% da altura.
- **Ação.** Dança no lugar, de braços abertos.
- **Entrada.** Corte seco.
- **Som.** Canção.
- **Cores.** #DAE2EB (85%), #95A1B5 (5%), #5B6173 (3%), #BCAD90 (2%), #312B2B (2%), #7F6945 (2%). Preto 42, branco 246 (de 255).

| Quadro 416 | Quadro 470 | Quadro 535 |
|:---:|:---:|:---:|
| [![Quadro 416](planos/disco-12-q416.jpg)](planos/disco-12-q416.jpg) | [![Quadro 470](planos/disco-12-q470.jpg)](planos/disco-12-q470.jpg) | [![Quadro 535](planos/disco-12-q535.jpg)](planos/disco-12-q535.jpg) |


#### DISCO 13 · Detalhe do figurino, com letreiro

Quadros 538 a 600 · 17,93 a 20,03 s · dura 2,10 s · papel: informação

- **Plano.** Close
- **Quadro.** Quadril e pernas, centralizados.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** O letreiro continua subindo por cima do corte, sem pular.
- **Ação.** Balanço da dança, visto de perto.
- **Entrada.** Corte seco por baixo do letreiro.
- **Som.** Canção.
- **Cores.** #D8DFE6 (33%), #A1B6D1 (17%), #5B452C (14%), #878E9E (12%), #332C2D (10%), #57586A (9%). Preto 33, branco 236 (de 255).

| Quadro 540 | Quadro 570 | Quadro 599 |
|:---:|:---:|:---:|
| [![Quadro 540](planos/disco-13-q540.jpg)](planos/disco-13-q540.jpg) | [![Quadro 570](planos/disco-13-q570.jpg)](planos/disco-13-q570.jpg) | [![Quadro 599](planos/disco-13-q599.jpg)](planos/disco-13-q599.jpg) |


#### DISCO 14 · Detalhe do tronco e do braço, com letreiro

Quadros 601 a 665 · 20,03 a 22,20 s · dura 2,17 s · papel: informação

- **Plano.** Close
- **Quadro.** O tronco enche o quadro; no fim, só o braço cruza da direita.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto.
- **Letra.** O letreiro continua: 25% da altura por segundo, sempre igual.
- **Ação.** Ela gira e o braço passa.
- **Entrada.** Corte seco por baixo do letreiro.
- **Som.** Canção.
- **Cores.** #DFE8F0 (49%), #8597AD (18%), #A8C0DD (17%), #535D74 (6%), #A69180 (4%), #90703F (3%). Preto 49, branco 245 (de 255).

| Quadro 603 | Quadro 635 | Quadro 664 |
|:---:|:---:|:---:|
| [![Quadro 603](planos/disco-14-q603.jpg)](planos/disco-14-q603.jpg) | [![Quadro 635](planos/disco-14-q635.jpg)](planos/disco-14-q635.jpg) | [![Quadro 664](planos/disco-14-q664.jpg)](planos/disco-14-q664.jpg) |


#### DISCO 15 · Rosto

Quadros 666 a 720 · 22,20 a 24,03 s · dura 1,83 s · papel: clima

- **Plano.** Primeiro plano
- **Quadro.** O rosto enche a tela. Olhos na metade da altura.
- **Ângulo.** Frontal, na altura dos olhos.
- **Câmera.** Parada.
- **Luz.** L1, Estúdio branco sem canto. Lado direito do rosto mais claro; sombra curta do nariz para a esquerda.
- **Letra.** As últimas linhas do letreiro saem por cima.
- **Ação.** Olha para os dois lados, abre a boca, faz graça.
- **Entrada.** Corte seco por baixo do letreiro.
- **Som.** A voz volta aos 22,7 s, por cima da canção.
- **Cores.** #E5EDF7 (44%), #CCB194 (17%), #DACFB9 (15%), #AD8D67 (12%), #856136 (7%), #8D92A1 (2%). Preto 59, branco 246 (de 255).

| Quadro 668 | Quadro 694 | Quadro 718 |
|:---:|:---:|:---:|
| [![Quadro 668](planos/disco-15-q668.jpg)](planos/disco-15-q668.jpg) | [![Quadro 694](planos/disco-15-q694.jpg)](planos/disco-15-q694.jpg) | [![Quadro 718](planos/disco-15-q718.jpg)](planos/disco-15-q718.jpg) |


#### DISCO 16 · Produto e moldura que encolhe

Quadros 721 a 835 · 24,03 a 27,87 s · dura 3,83 s · papel: oferta

- **Plano.** Produto
- **Quadro.** Capa e disco em pé, lado a lado, ocupando 80% da largura.
- **Ângulo.** Frontal.
- **Câmera.** Parada. Quem se move é a moldura.
- **Luz.** L2, Mesa azul do produto.
- **Letra.** A cartela final já está pronta por trás da moldura.
- **Ação.** Uma moldura de coração entra pelas bordas e encolhe reto (0,9% da largura por quadro) até virar logotipo no canto.
- **Entrada.** Corte seco.
- **Som.** A voz lista o que comprar.
- **Cores.** #84DAFF (28%), #293CFA (17%), #6898DC (16%), #3E61BB (14%), #D18E59 (9%), #734E32 (9%). Preto 49, branco 255 (de 255).

| Quadro 724 | Quadro 770 | Quadro 800 |
|:---:|:---:|:---:|
| [![Quadro 724](planos/disco-16-q724.jpg)](planos/disco-16-q724.jpg) | [![Quadro 770](planos/disco-16-q770.jpg)](planos/disco-16-q770.jpg) | [![Quadro 800](planos/disco-16-q800.jpg)](planos/disco-16-q800.jpg) |


#### DISCO 17 · Cartela final parada

Quadros 836 a 901 · 27,87 a 30,07 s · dura 2,20 s · papel: chamada

- **Plano.** Cartela
- **Quadro.** Coração no alto à esquerda, assinatura no alto à direita, nome enorme no meio (82% da largura), data e miúdos embaixo.
- **Ângulo.** Frontal, sem perspectiva.
- **Câmera.** Parada, por 66 quadros (2,2 s).
- **Luz.** Cor lisa com sombra curta nas letras.
- **Letra.** Quatro tamanhos: nome 14,5% da altura, data 7,4%, apoio 3,2%, miúdos 2%.
- **Ação.** Nada se move. É para dar tempo de ler.
- **Entrada.** A moldura assenta no lugar.
- **Som.** Última frase da voz e fim seco da música.
- **Cores.** #283CFC (60%), #5261AE (10%), #909ABA (10%), #E8ECF0 (9%), #313BBD (7%), #C48959 (2%). Preto 58, branco 255 (de 255).

| Quadro 836 | Quadro 870 | Quadro 900 |
|:---:|:---:|:---:|
| [![Quadro 836](planos/disco-17-q836.jpg)](planos/disco-17-q836.jpg) | [![Quadro 870](planos/disco-17-q870.jpg)](planos/disco-17-q870.jpg) | [![Quadro 900](planos/disco-17-q900.jpg)](planos/disco-17-q900.jpg) |


**O que levar do DISCO**

- Cartela de uma cor, com o assunto no meio, abre e fecha o vídeo.
- O objeto da cena vira porta para a cena seguinte.
- O letreiro anda por cima dos cortes: a lista segue enquanto a imagem troca.
- A mesma grade volta depois e fixa o nome.

### LIMÃO

#### LIMÃO 1 · Piso, neon e título

Quadros 0 a 88 · 0,00 a 3,71 s · dura 3,71 s · papel: gancho

- **Plano.** Cartela filmada
- **Quadro.** Piso xadrez em losango enche a tela. Coração de neon com 69% da largura e o título dentro dele.
- **Ângulo.** De cima, perto de 40° (leitura).
- **Câmera.** Parada.
- **Luz.** L3, Piso visto de cima. Começa em preto e branco. A cor entra entre os quadros 48 e 75.
- **Letra.** Título cursivo com sombra dura, subindo da esquerda para a direita; embaixo, uma linha miúda sem serifa.
- **Ação.** O neon se desenha em 27 quadros, o título se escreve em 11, a cor chega e um limão rola do fundo.
- **Entrada.** Abre direto no piso.
- **Som.** Música instrumental.
- **Cores.** #BCBCBC (50%), #B4A688 (17%), #C8C2B1 (15%), #A2A2A1 (14%), #797569 (2%), #514E46 (2%). Preto 79, branco 221 (de 255).

| Quadro 10 | Quadro 26 | Quadro 60 |
|:---:|:---:|:---:|
| [![Quadro 10](planos/limao-01-q010.jpg)](planos/limao-01-q010.jpg) | [![Quadro 26](planos/limao-01-q026.jpg)](planos/limao-01-q026.jpg) | [![Quadro 60](planos/limao-01-q060.jpg)](planos/limao-01-q060.jpg) |


#### LIMÃO 2 · Cronômetro

Quadros 89 a 101 · 3,71 a 4,25 s · dura 0,54 s · papel: contexto

- **Plano.** Close de objeto
- **Quadro.** Objeto centralizado; o mostrador tem 44% da largura.
- **Ângulo.** Frontal, na altura do objeto.
- **Câmera.** Parada.
- **Luz.** L4, Objeto com parede desfocada.
- **Letra.** Marca-d’água de coração no alto à direita, daqui até o plano 12.
- **Ação.** O mostrador gira até o zero.
- **Entrada.** Corte seco.
- **Som.** Música instrumental.
- **Cores.** #BBB09B (59%), #C1AE7D (23%), #CABE99 (7%), #B59654 (5%), #947A56 (4%), #5B5345 (2%). Preto 77, branco 190 (de 255).

| Quadro 89 | Quadro 95 | Quadro 101 |
|:---:|:---:|:---:|
| [![Quadro 89](planos/limao-02-q089.jpg)](planos/limao-02-q089.jpg) | [![Quadro 95](planos/limao-02-q095.jpg)](planos/limao-02-q095.jpg) | [![Quadro 101](planos/limao-02-q101.jpg)](planos/limao-02-q101.jpg) |


#### LIMÃO 3 · Zoom relâmpago

Quadros 102 a 117 · 4,25 a 4,92 s · dura 0,67 s · papel: virada

- **Plano.** Aberto para muito fechado
- **Quadro.** O mesmo cronômetro, agora pequeno (14% da largura), no centro.
- **Ângulo.** Frontal.
- **Câmera.** Zoom de 8,4 vezes em 10 quadros, com borrão. Depois a imagem treme 1 a 2%, como o alarme.
- **Luz.** L4, Objeto com parede desfocada.
- **Letra.** Só o que está escrito no objeto.
- **Ação.** O tempo acabou: o zoom bate no zero.
- **Entrada.** Corte seco para longe, para o zoom ter de onde sair.
- **Som.** Começa a parte cantada, aos 4,4 s.
- **Cores.** #C1B69D (57%), #C4B181 (22%), #B89E61 (15%), #AE872C (3%), #685B44 (2%). Preto 70, branco 188 (de 255).

| Quadro 102 | Quadro 107 | Quadro 114 |
|:---:|:---:|:---:|
| [![Quadro 102](planos/limao-03-q102.jpg)](planos/limao-03-q102.jpg) | [![Quadro 107](planos/limao-03-q107.jpg)](planos/limao-03-q107.jpg) | [![Quadro 114](planos/limao-03-q114.jpg)](planos/limao-03-q114.jpg) |


#### LIMÃO 4 · De dentro do forno

Quadros 118 a 202 · 4,92 a 8,46 s · dura 3,54 s · papel: contexto

- **Plano.** Plano médio com objeto na frente
- **Quadro.** Produto na metade de baixo, centralizado. Rosto ao fundo, dentro da janela do forno: um quadro dentro do quadro.
- **Ângulo.** Câmera dentro do forno, na altura do produto, olhando para fora.
- **Câmera.** Parada.
- **Luz.** L5, Dentro do forno. Porta fechada: 52% da imagem é escura. Porta aberta: 8%.
- **Letra.** Só a marca-d’água.
- **Ação.** Espia pelo vidro, abre a porta (quadros 165 a 185) e comemora com as luvas.
- **Entrada.** Corte seco.
- **Som.** Jingle cantado.
- **Cores.** #1F1E21 (30%), #B8AE92 (22%), #483A32 (12%), #A48A68 (11%), #8D663A (9%), #CCAF62 (8%). Preto 21, branco 191 (de 255).

| Quadro 120 | Quadro 172 | Quadro 200 |
|:---:|:---:|:---:|
| [![Quadro 120](planos/limao-04-q120.jpg)](planos/limao-04-q120.jpg) | [![Quadro 172](planos/limao-04-q172.jpg)](planos/limao-04-q172.jpg) | [![Quadro 200](planos/limao-04-q200.jpg)](planos/limao-04-q200.jpg) |


#### LIMÃO 5 · Cozinha de lado

Quadros 203 a 251 · 8,46 a 10,50 s · dura 2,04 s · papel: contexto

- **Plano.** Plano inteiro
- **Quadro.** Corpo de perfil, à direita do centro; a bancada foge em perspectiva pela esquerda.
- **Ângulo.** De lado, na altura da cintura.
- **Câmera.** Parada.
- **Luz.** L6, Cozinha de uma cor só.
- **Letra.** Só a marca-d’água.
- **Ação.** Tira a torta, vira e fecha o forno com o pé.
- **Entrada.** Corte seco.
- **Som.** Jingle cantado.
- **Cores.** #B5A075 (49%), #B9AD94 (19%), #AE8E4C (12%), #C3BAAF (10%), #997048 (8%), #534637 (3%). Preto 63, branco 193 (de 255).

| Quadro 204 | Quadro 224 | Quadro 250 |
|:---:|:---:|:---:|
| [![Quadro 204](planos/limao-05-q204.jpg)](planos/limao-05-q204.jpg) | [![Quadro 224](planos/limao-05-q224.jpg)](planos/limao-05-q224.jpg) | [![Quadro 250](planos/limao-05-q250.jpg)](planos/limao-05-q250.jpg) |


#### LIMÃO 6 · Cozinha de frente, com empurrão

Quadros 252 a 302 · 10,50 a 12,62 s · dura 2,12 s · papel: informação

- **Plano.** Plano inteiro para plano médio
- **Quadro.** Cenário simétrico, fogão no centro. Termina em busto, olhos a 24% da altura e produto na base.
- **Ângulo.** Frontal.
- **Câmera.** Anda para a frente: o cenário cresce 2,9 vezes em 22 quadros, com partida e chegada suaves. Depois fica parada.
- **Luz.** L6, Cozinha de uma cor só.
- **Letra.** Só a marca-d’água.
- **Ação.** Vira para a câmera e mostra o produto. O empurrão começa quando ela vira.
- **Entrada.** Corte seco.
- **Som.** Jingle cantado.
- **Cores.** #BFB59B (46%), #BAA577 (15%), #B3924E (13%), #B17D59 (9%), #8D6136 (8%), #AF9981 (7%). Preto 66, branco 186 (de 255).

| Quadro 254 | Quadro 279 | Quadro 294 |
|:---:|:---:|:---:|
| [![Quadro 254](planos/limao-06-q254.jpg)](planos/limao-06-q254.jpg) | [![Quadro 279](planos/limao-06-q279.jpg)](planos/limao-06-q279.jpg) | [![Quadro 294](planos/limao-06-q294.jpg)](planos/limao-06-q294.jpg) |


#### LIMÃO 7 · Cozinha de frente, aberta

Quadros 303 a 325 · 12,62 a 13,58 s · dura 0,96 s · papel: contexto

- **Plano.** Plano inteiro
- **Quadro.** Corpo menor, com piso e geladeira à vista.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L6, Cozinha de uma cor só.
- **Letra.** Só a marca-d’água.
- **Ação.** Caminha para a esquerda, confiante. Prepara a queda.
- **Entrada.** Corte seco.
- **Som.** Instrumental.
- **Cores.** #BFB192 (42%), #BEA672 (29%), #B69655 (16%), #9D774E (8%), #544736 (3%), #C1B6AB (3%). Preto 65, branco 187 (de 255).

| Quadro 304 | Quadro 314 | Quadro 324 |
|:---:|:---:|:---:|
| [![Quadro 304](planos/limao-07-q304.jpg)](planos/limao-07-q304.jpg) | [![Quadro 314](planos/limao-07-q314.jpg)](planos/limao-07-q314.jpg) | [![Quadro 324](planos/limao-07-q324.jpg)](planos/limao-07-q324.jpg) |


#### LIMÃO 8 · Pés no nível do chão

Quadros 326 a 355 · 13,58 a 14,83 s · dura 1,25 s · papel: virada

- **Plano.** Close
- **Quadro.** Só pernas e sapatos; um limão espera na frente, à esquerda.
- **Ângulo.** No nível do piso, a poucos centímetros do chão.
- **Câmera.** Parada.
- **Luz.** L6, Cozinha de uma cor só.
- **Letra.** Só a marca-d’água.
- **Ação.** Pisa no limão e escorrega.
- **Entrada.** Corte seco.
- **Som.** Instrumental.
- **Cores.** #C0AF87 (50%), #B2945B (28%), #A57352 (11%), #C3BEBA (6%), #5E4A39 (5%). Preto 66, branco 198 (de 255).

| Quadro 328 | Quadro 342 | Quadro 354 |
|:---:|:---:|:---:|
| [![Quadro 328](planos/limao-08-q328.jpg)](planos/limao-08-q328.jpg) | [![Quadro 342](planos/limao-08-q342.jpg)](planos/limao-08-q342.jpg) | [![Quadro 354](planos/limao-08-q354.jpg)](planos/limao-08-q354.jpg) |


#### LIMÃO 9 · Voo em câmera lenta

Quadros 356 a 398 · 14,83 a 16,62 s · dura 1,79 s · papel: virada

- **Plano.** Objeto em movimento
- **Quadro.** Parede vazia. O objeto cruza da esquerda para a direita.
- **Ângulo.** De lado, contra a parede.
- **Câmera.** Parada.
- **Luz.** L6, Cozinha de uma cor só. A sombra do objeto acompanha pela parede.
- **Letra.** Só a marca-d’água.
- **Ação.** A torta gira no ar e o produto se solta dela.
- **Entrada.** Corte seco.
- **Som.** Instrumental.
- **Cores.** #C2B697 (91%), #C7A64F (2%), #AD821A (2%), #C4AA6F (2%), #5E594B (2%). Preto 83, branco 185 (de 255).

| Quadro 360 | Quadro 376 | Quadro 394 |
|:---:|:---:|:---:|
| [![Quadro 360](planos/limao-09-q360.jpg)](planos/limao-09-q360.jpg) | [![Quadro 376](planos/limao-09-q376.jpg)](planos/limao-09-q376.jpg) | [![Quadro 394](planos/limao-09-q394.jpg)](planos/limao-09-q394.jpg) |


#### LIMÃO 10 · Queda no piso

Quadros 399 a 439 · 16,62 a 18,33 s · dura 1,71 s · papel: virada

- **Plano.** Objeto
- **Quadro.** Piso vazio por 2 quadros. A torta cai no centro.
- **Ângulo.** De cima, perto de 40° (leitura).
- **Câmera.** Parada.
- **Luz.** L3, Piso visto de cima. A sombra aparece no piso 7 quadros antes do objeto.
- **Letra.** Só a marca-d’água.
- **Ação.** Cai em 9 quadros e racha em 4. Farelos ficam em volta. O produto continua em pé.
- **Entrada.** Corte seco.
- **Som.** Instrumental.
- **Cores.** #C4A45D (62%), #CCBC9C (34%), #604730 (3%), #8B5920 (2%). Preto 60, branco 198 (de 255).

| Quadro 400 | Quadro 411 | Quadro 430 |
|:---:|:---:|:---:|
| [![Quadro 400](planos/limao-10-q400.jpg)](planos/limao-10-q400.jpg) | [![Quadro 411](planos/limao-10-q411.jpg)](planos/limao-10-q411.jpg) | [![Quadro 430](planos/limao-10-q430.jpg)](planos/limao-10-q430.jpg) |


#### LIMÃO 11 · Reação

Quadros 440 a 484 · 18,33 a 20,21 s · dura 1,88 s · papel: clima

- **Plano.** Primeiro plano
- **Quadro.** Rosto centralizado, olhos a 33% da altura. Flores desfocadas atrás.
- **Ângulo.** Frontal, na altura dos olhos.
- **Câmera.** Parada (deslocamento medido menor que 0,4 pixel).
- **Luz.** L7, Rosto com fundo longe.
- **Letra.** Só a marca-d’água.
- **Ação.** Três caras em 1,9 s: olha para baixo, faz careta, olha para o lado.
- **Entrada.** Corte seco.
- **Som.** Instrumental.
- **Cores.** #C8C1A8 (43%), #B67E5B (26%), #BE9C76 (9%), #B09788 (8%), #C0A45B (5%), #704E33 (5%). Preto 67, branco 196 (de 255).

| Quadro 442 | Quadro 462 | Quadro 482 |
|:---:|:---:|:---:|
| [![Quadro 442](planos/limao-11-q442.jpg)](planos/limao-11-q442.jpg) | [![Quadro 462](planos/limao-11-q462.jpg)](planos/limao-11-q462.jpg) | [![Quadro 482](planos/limao-11-q482.jpg)](planos/limao-11-q482.jpg) |


#### LIMÃO 12 · O estrago visto de cima

Quadros 485 a 539 · 20,21 a 22,50 s · dura 2,29 s · papel: clima

- **Plano.** Close
- **Quadro.** Sapatos à esquerda, restos no centro.
- **Ângulo.** De cima, perto de 50° (leitura).
- **Câmera.** Parada.
- **Luz.** L3, Piso visto de cima.
- **Letra.** Só a marca-d’água.
- **Ação.** Os pés entram pela esquerda e param.
- **Entrada.** Corte seco.
- **Som.** Um sino marca a parada, aos 20,4 s.
- **Cores.** #D0C09B (25%), #C6AE7D (24%), #BA934E (22%), #CDAC60 (17%), #C2BAB0 (6%), #98643E (4%). Preto 82, branco 200 (de 255).

| Quadro 488 | Quadro 505 | Quadro 536 |
|:---:|:---:|:---:|
| [![Quadro 488](planos/limao-12-q488.jpg)](planos/limao-12-q488.jpg) | [![Quadro 505](planos/limao-12-q505.jpg)](planos/limao-12-q505.jpg) | [![Quadro 536](planos/limao-12-q536.jpg)](planos/limao-12-q536.jpg) |


#### LIMÃO 13 · Pose final e título

Quadros 540 a 677 · 22,50 a 28,25 s · dura 5,75 s · papel: oferta

- **Plano.** Plano inteiro deitado
- **Quadro.** Corpo na horizontal, cerca de 90% da largura. Rosto no terço esquerdo, produto na frente.
- **Ângulo.** No nível do piso, em três quartos.
- **Câmera.** Parada.
- **Luz.** L8, Pose no chão.
- **Letra.** O título da abertura volta e se escreve em 13 quadros. Sai apagando em 12.
- **Ação.** Assumiu a bagunça: posa com o garfo. No último quadro, um brilho de estrela acende no produto.
- **Entrada.** Corte seco.
- **Som.** Volta a parte cantada, dos 23,6 aos 29 s.
- **Cores.** #C0AC7E (44%), #B6A488 (15%), #B18762 (11%), #9E6945 (11%), #B6964E (9%), #C9C0B5 (5%). Preto 70, branco 200 (de 255).

| Quadro 545 | Quadro 625 | Quadro 670 |
|:---:|:---:|:---:|
| [![Quadro 545](planos/limao-13-q545.jpg)](planos/limao-13-q545.jpg) | [![Quadro 625](planos/limao-13-q625.jpg)](planos/limao-13-q625.jpg) | [![Quadro 670](planos/limao-13-q670.jpg)](planos/limao-13-q670.jpg) |


#### LIMÃO 14 · Coração que fecha

Quadros 678 a 719 · 28,25 a 30,00 s · dura 1,75 s · papel: chamada

- **Plano.** Transição final
- **Quadro.** Máscara de coração fecha em cima do produto, a 47% da largura e 70% da altura.
- **Ângulo.** Igual ao anterior.
- **Câmera.** Parada.
- **Luz.** L8, Pose no chão. Vira cor lisa: creme claro.
- **Letra.** O título termina de apagar nos primeiros quadros.
- **Ação.** O coração fecha rápido no começo e devagar no fim, em 20 quadros. Sobra a estrela e depois o creme.
- **Entrada.** Íris de coração por cima da cena.
- **Som.** O volume cai 9 dB: final manso.
- **Cores.** #FDE9B2 (59%), #C0AB7E (17%), #A7744F (8%), #AA9070 (6%), #C4B7A5 (4%), #BA9B52 (3%). Preto 86, branco 225 (de 255).

| Quadro 680 | Quadro 688 | Quadro 698 |
|:---:|:---:|:---:|
| [![Quadro 680](planos/limao-14-q680.jpg)](planos/limao-14-q680.jpg) | [![Quadro 688](planos/limao-14-q688.jpg)](planos/limao-14-q688.jpg) | [![Quadro 698](planos/limao-14-q698.jpg)](planos/limao-14-q698.jpg) |


**O que levar do LIMÃO**

- Uma cor manda no cenário, na roupa e na luz.
- Causa e efeito em cinco planos: limão no chão, escorregão, voo, queda e reação.
- Só dois movimentos de câmera, cada um numa virada.
- A sombra chega 7 quadros antes do objeto e cria expectativa.
- O título da abertura volta no fim.

### FITA

#### FITA 1 · Cartão preto

Quadros 0 a 20 · 0,00 a 0,70 s · dura 0,70 s · papel: gancho

- **Plano.** Cartela
- **Quadro.** Logotipo pequeno no centro (44% da largura).
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** Preto levantado (14 de 255), nunca zero.
- **Letra.** Nome em serifa fina e uma linha miúda bem espaçada.
- **Ação.** Nada se move. O silêncio chama atenção.
- **Entrada.** Abre direto no cartão.
- **Som.** Quase silêncio (−35 dB).
- **Cores.** #121212 (96%). Preto 14, branco 166 (de 255).

| Quadro 0 | Quadro 10 | Quadro 20 |
|:---:|:---:|:---:|
| [![Quadro 0](planos/fita-01-q000.jpg)](planos/fita-01-q000.jpg) | [![Quadro 10](planos/fita-01-q010.jpg)](planos/fita-01-q010.jpg) | [![Quadro 20](planos/fita-01-q020.jpg)](planos/fita-01-q020.jpg) |


#### FITA 2 · Sala azul

Quadros 21 a 57 · 0,70 a 1,94 s · dura 1,23 s · papel: contexto

- **Plano.** Plano geral
- **Quadro.** Poltrona de lado, TV ao fundo, muito espaço vazio.
- **Ângulo.** Frontal, um pouco abaixo da altura dos olhos.
- **Câmera.** Parada.
- **Luz.** L9, Sala azul.
- **Letra.** O logotipo encolhe para o canto de cima à esquerda e fica até o fim.
- **Ação.** Ela segura a fita e olha para ela.
- **Entrada.** Íris circular: abre em 15 quadros, sempre na mesma velocidade.
- **Som.** Som de ambiente, baixo.
- **Cores.** #131414 (51%), #233136 (24%), #304A55 (19%), #545044 (2%). Preto 15, branco 178 (de 255).

| Quadro 26 | Quadro 32 | Quadro 50 |
|:---:|:---:|:---:|
| [![Quadro 26](planos/fita-02-q026.jpg)](planos/fita-02-q026.jpg) | [![Quadro 32](planos/fita-02-q032.jpg)](planos/fita-02-q032.jpg) | [![Quadro 50](planos/fita-02-q050.jpg)](planos/fita-02-q050.jpg) |


#### FITA 3 · Fita na mão

Quadros 58 a 74 · 1,94 a 2,50 s · dura 0,57 s · papel: contexto

- **Plano.** Macro
- **Quadro.** A fita atravessa o quadro em diagonal.
- **Ângulo.** Na altura do objeto.
- **Câmera.** Parada.
- **Luz.** L10, Luz dura no objeto. O rótulo acende em laranja quando pega a luz e apaga quando gira.
- **Letra.** O nome está no rótulo da fita.
- **Ação.** A mão gira a fita. O adesivo metálico muda de cor.
- **Entrada.** Corte seco.
- **Som.** Quase silêncio (−38 dB).
- **Cores.** #2F3535 (43%), #212017 (38%), #825F53 (6%), #4D3F16 (6%), #E2AF92 (4%), #A56D22 (3%). Preto 20, branco 208 (de 255).

| Quadro 58 | Quadro 64 | Quadro 73 |
|:---:|:---:|:---:|
| [![Quadro 58](planos/fita-03-q058.jpg)](planos/fita-03-q058.jpg) | [![Quadro 64](planos/fita-03-q064.jpg)](planos/fita-03-q064.jpg) | [![Quadro 73](planos/fita-03-q073.jpg)](planos/fita-03-q073.jpg) |


#### FITA 4 · Videocassete

Quadros 75 a 87 · 2,50 a 2,94 s · dura 0,43 s · papel: contexto

- **Plano.** Macro
- **Quadro.** Boca do aparelho no centro; botões em linha embaixo.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L10, Luz dura no objeto. Quase tudo preto; um risco de luz no metal.
- **Letra.** O nome na lombada da fita.
- **Ação.** A mão empurra a fita para dentro.
- **Entrada.** Corte seco.
- **Som.** Clique da fita, aos 2,67 s.
- **Cores.** #1B1A12 (62%), #454439 (24%), #875D39 (6%), #4A3717 (3%), #735C11 (3%), #777368 (2%). Preto 14, branco 115 (de 255).

| Quadro 75 | Quadro 80 | Quadro 87 |
|:---:|:---:|:---:|
| [![Quadro 75](planos/fita-04-q075.jpg)](planos/fita-04-q075.jpg) | [![Quadro 80](planos/fita-04-q080.jpg)](planos/fita-04-q080.jpg) | [![Quadro 87](planos/fita-04-q087.jpg)](planos/fita-04-q087.jpg) |


#### FITA 5 · Busto com o controle

Quadros 88 a 108 · 2,94 a 3,64 s · dura 0,70 s · papel: virada

- **Plano.** Plano médio
- **Quadro.** Rosto centralizado, olhos a 35% da altura. O controle vem para a frente da câmera.
- **Ângulo.** Frontal, na altura dos olhos.
- **Câmera.** Parada.
- **Luz.** L11, Busto escuro com pontos de brilho.
- **Letra.** Só o logotipo.
- **Ação.** Aponta o controle para quem assiste e aperta.
- **Entrada.** Corte seco.
- **Som.** Batida exata no corte, aos 2,94 s.
- **Cores.** #333530 (30%), #262617 (22%), #805F3C (18%), #604320 (16%), #635239 (9%), #776E66 (5%). Preto 27, branco 132 (de 255).

| Quadro 89 | Quadro 97 | Quadro 107 |
|:---:|:---:|:---:|
| [![Quadro 89](planos/fita-05-q089.jpg)](planos/fita-05-q089.jpg) | [![Quadro 97](planos/fita-05-q097.jpg)](planos/fita-05-q097.jpg) | [![Quadro 107](planos/fita-05-q107.jpg)](planos/fita-05-q107.jpg) |


#### FITA 6 · A TV liga

Quadros 109 a 115 · 3,64 a 3,87 s · dura 0,23 s · papel: virada

- **Plano.** Tela de TV
- **Quadro.** A TV enche o quadro; a tela tem 85% da largura.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L12, A tela como fonte de luz.
- **Letra.** Nenhuma na tela.
- **Ação.** Sete quadros: imagem cortada, cinza, azul (3), cinza e uma imagem estourada em ciano.
- **Entrada.** Corte seco, já com defeito.
- **Som.** Começa a narração, aos 3,8 s.
- **Cores.** #4E5F4F (35%), #2F3326 (16%), #0653F7 (12%), #0236FE (12%), #6B756E (11%), #4D5A38 (10%). Preto 28, branco 134 (de 255).

| Quadro 109 | Quadro 112 | Quadro 114 |
|:---:|:---:|:---:|
| [![Quadro 109](planos/fita-06-q109.jpg)](planos/fita-06-q109.jpg) | [![Quadro 112](planos/fita-06-q112.jpg)](planos/fita-06-q112.jpg) | [![Quadro 114](planos/fita-06-q114.jpg)](planos/fita-06-q114.jpg) |


#### FITA 7 · Produto na TV

Quadros 116 a 195 · 3,87 a 6,54 s · dura 2,67 s · papel: informação

- **Plano.** Tela de TV
- **Quadro.** Quatro embalagens em linha, x 21 a 78%. Nome em cima.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L12, A tela como fonte de luz.
- **Letra.** Logotipo e nome gordo com floreio.
- **Ação.** Quase parada. É a imagem dentro da TV.
- **Entrada.** A imagem assenta em 1 quadro.
- **Som.** Narração.
- **Cores.** #B1D7E8 (24%), #5C6869 (18%), #323727 (14%), #819AA4 (14%), #717465 (13%), #C9A566 (11%). Preto 31, branco 231 (de 255).

| Quadro 116 | Quadro 150 | Quadro 194 |
|:---:|:---:|:---:|
| [![Quadro 116](planos/fita-07-q116.jpg)](planos/fita-07-q116.jpg) | [![Quadro 150](planos/fita-07-q150.jpg)](planos/fita-07-q150.jpg) | [![Quadro 194](planos/fita-07-q194.jpg)](planos/fita-07-q194.jpg) |


#### FITA 8 · Chuvisco

Quadros 196 a 203 · 6,54 a 6,81 s · dura 0,27 s · papel: clima

- **Plano.** Tela de TV
- **Quadro.** Só a TV.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L12, A tela como fonte de luz.
- **Letra.** Nenhuma.
- **Ação.** Chuvisco verde, um quadro azul, chuvisco, imagem cortada e tela escura.
- **Entrada.** Troca de canal.
- **Som.** Chiado curto por baixo da narração.
- **Cores.** #24311F (35%), #32482D (21%), #1F5CB9 (13%), #0E3AB6 (11%), #767A70 (10%), #4E5344 (7%). Preto 21, branco 132 (de 255).

| Quadro 196 | Quadro 197 | Quadro 201 |
|:---:|:---:|:---:|
| [![Quadro 196](planos/fita-08-q196.jpg)](planos/fita-08-q196.jpg) | [![Quadro 197](planos/fita-08-q197.jpg)](planos/fita-08-q197.jpg) | [![Quadro 201](planos/fita-08-q201.jpg)](planos/fita-08-q201.jpg) |


#### FITA 9 · Cartela de aviso

Quadros 204 a 301 · 6,81 a 10,08 s · dura 3,27 s · papel: informação

- **Plano.** Tela de TV
- **Quadro.** Duas colunas: selo grande à esquerda, texto à direita.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L12, A tela como fonte de luz.
- **Letra.** Paródia de aviso de locadora, em creme sobre laranja queimado.
- **Ação.** Parada por 98 quadros. No começo falha por 3 quadros.
- **Entrada.** Troca de canal com faixa cortada.
- **Som.** Narração em tom de aviso sério.
- **Cores.** #96611C (45%), #7A735E (14%), #AF7F34 (14%), #2F301E (7%), #534A2C (7%), #B08B60 (7%). Preto 32, branco 198 (de 255).

| Quadro 205 | Quadro 206 | Quadro 250 |
|:---:|:---:|:---:|
| [![Quadro 205](planos/fita-09-q205.jpg)](planos/fita-09-q205.jpg) | [![Quadro 206](planos/fita-09-q206.jpg)](planos/fita-09-q206.jpg) | [![Quadro 250](planos/fita-09-q250.jpg)](planos/fita-09-q250.jpg) |


#### FITA 10 · Chuvisco com fantasma

Quadros 302 a 309 · 10,08 a 10,34 s · dura 0,27 s · papel: clima

- **Plano.** Tela de TV
- **Quadro.** Só a TV.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** L12, A tela como fonte de luz.
- **Letra.** A cartela anterior, apagada, por 5 quadros.
- **Ação.** A imagem velha fica impressa no chuvisco.
- **Entrada.** Troca de canal.
- **Som.** Estalo na troca, aos 10,26 s, e chiado fraco.
- **Cores.** #273725 (51%), #3E4126 (33%), #777361 (11%), #5A5A4B (4%). Preto 31, branco 130 (de 255).

| Quadro 302 | Quadro 305 | Quadro 309 |
|:---:|:---:|:---:|
| [![Quadro 302](planos/fita-10-q302.jpg)](planos/fita-10-q302.jpg) | [![Quadro 305](planos/fita-10-q305.jpg)](planos/fita-10-q305.jpg) | [![Quadro 309](planos/fita-10-q309.jpg)](planos/fita-10-q309.jpg) |


#### FITA 11 · Cabelo na TV

Quadros 310 a 344 · 10,34 a 11,51 s · dura 1,17 s · papel: clima

- **Plano.** Tela de TV
- **Quadro.** O cabelo atravessa a tela.
- **Ângulo.** Frontal.
- **Câmera.** Parada. A TV não sai do lugar.
- **Luz.** L12, A tela como fonte de luz. Linhas horizontais bem visíveis.
- **Letra.** Só o logotipo.
- **Ação.** O cabelo balança em câmera lenta.
- **Entrada.** Troca de canal.
- **Som.** Narração e música.
- **Cores.** #A2AA88 (17%), #353823 (16%), #5C614B (16%), #7E826F (14%), #B9CAB4 (14%), #81845D (13%). Preto 33, branco 231 (de 255).

| Quadro 311 | Quadro 320 | Quadro 338 |
|:---:|:---:|:---:|
| [![Quadro 311](planos/fita-11-q311.jpg)](planos/fita-11-q311.jpg) | [![Quadro 320](planos/fita-11-q320.jpg)](planos/fita-11-q320.jpg) | [![Quadro 338](planos/fita-11-q338.jpg)](planos/fita-11-q338.jpg) |


#### FITA 12 · Entra na TV

Quadros 345 a 444 · 11,51 a 14,85 s · dura 3,34 s · papel: prova

- **Plano.** Macro
- **Quadro.** O cabelo enche tudo.
- **Ângulo.** Na altura do cabelo.
- **Câmera.** Parada; o assunto passa.
- **Luz.** L13, Macro difuso.
- **Letra.** Frase de impacto 1, no centro.
- **Ação.** A moldura some numa fusão: a câmera “entrou” na TV.
- **Entrada.** Fusão de cerca de 20 quadros.
- **Som.** Narração, uma frase para esta imagem.
- **Cores.** #766649 (30%), #AB9468 (19%), #927952 (17%), #5B5038 (14%), #918766 (12%), #ACA88B (9%). Preto 62, branco 167 (de 255).

| Quadro 350 | Quadro 385 | Quadro 430 |
|:---:|:---:|:---:|
| [![Quadro 350](planos/fita-12-q350.jpg)](planos/fita-12-q350.jpg) | [![Quadro 385](planos/fita-12-q385.jpg)](planos/fita-12-q385.jpg) | [![Quadro 430](planos/fita-12-q430.jpg)](planos/fita-12-q430.jpg) |


#### FITA 13 · Rosto difuso

Quadros 445 a 500 · 14,85 a 16,72 s · dura 1,87 s · papel: clima

- **Plano.** Primeiríssimo plano
- **Quadro.** Rosto inclinado cerca de 25°, olhos no terço de cima.
- **Ângulo.** Na altura dos olhos.
- **Câmera.** Parada.
- **Luz.** L13, Macro difuso.
- **Letra.** Só o logotipo. A frase anterior termina de apagar.
- **Ação.** Desliza a mão no cabelo e olha para a câmera.
- **Entrada.** Fusão de 25 quadros.
- **Som.** Música; a frase acabou de sair.
- **Cores.** #947551 (35%), #5E4D35 (19%), #9C8C6A (16%), #7A5A3D (13%), #7A6A4F (12%), #403626 (5%). Preto 44, branco 150 (de 255).

| Quadro 456 | Quadro 480 | Quadro 496 |
|:---:|:---:|:---:|
| [![Quadro 456](planos/fita-13-q456.jpg)](planos/fita-13-q456.jpg) | [![Quadro 480](planos/fita-13-q480.jpg)](planos/fita-13-q480.jpg) | [![Quadro 496](planos/fita-13-q496.jpg)](planos/fita-13-q496.jpg) |


#### FITA 14 · Renda

Quadros 501 a 567 · 16,72 a 18,95 s · dura 2,24 s · papel: prova

- **Plano.** Primeiríssimo plano
- **Quadro.** Boca no alto, roupa de renda à esquerda, cabelo à direita.
- **Ângulo.** Na altura do ombro.
- **Câmera.** Parada.
- **Luz.** L13, Macro difuso. É o macro mais claro (branco em 215).
- **Letra.** Frase de impacto 2, no centro.
- **Ação.** Quase parado.
- **Entrada.** Fusão de 19 quadros.
- **Som.** Narração, uma frase.
- **Cores.** #7C5D3F (25%), #9B7653 (19%), #CABFA9 (14%), #948267 (13%), #796D57 (12%), #B49F7F (11%). Preto 55, branco 215 (de 255).

| Quadro 508 | Quadro 536 | Quadro 560 |
|:---:|:---:|:---:|
| [![Quadro 508](planos/fita-14-q508.jpg)](planos/fita-14-q508.jpg) | [![Quadro 536](planos/fita-14-q536.jpg)](planos/fita-14-q536.jpg) | [![Quadro 560](planos/fita-14-q560.jpg)](planos/fita-14-q560.jpg) |


#### FITA 15 · Boca e mão

Quadros 568 a 618 · 18,95 a 20,65 s · dura 1,70 s · papel: clima

- **Plano.** Primeiríssimo plano
- **Quadro.** Boca no terço da direita, mão embaixo à esquerda.
- **Ângulo.** Na altura da boca.
- **Câmera.** Parada.
- **Luz.** L13, Macro difuso. Fios de luz na borda do cabelo.
- **Letra.** Só o logotipo. A frase anterior termina de apagar.
- **Ação.** Os dedos entram no cabelo.
- **Entrada.** Fusão de 18 quadros.
- **Som.** Música.
- **Cores.** #8E6B4C (42%), #6D553B (20%), #B68C68 (13%), #3A3A34 (9%), #6F6655 (9%), #9D8970 (8%). Preto 49, branco 162 (de 255).

| Quadro 576 | Quadro 595 | Quadro 612 |
|:---:|:---:|:---:|
| [![Quadro 576](planos/fita-15-q576.jpg)](planos/fita-15-q576.jpg) | [![Quadro 595](planos/fita-15-q595.jpg)](planos/fita-15-q595.jpg) | [![Quadro 612](planos/fita-15-q612.jpg)](planos/fita-15-q612.jpg) |


#### FITA 16 · Cabelo e brilho

Quadros 619 a 666 · 20,65 a 22,26 s · dura 1,60 s · papel: prova

- **Plano.** Macro
- **Quadro.** O cabelo enche tudo, em curvas.
- **Ângulo.** Na altura do cabelo.
- **Câmera.** Parada.
- **Luz.** L13, Macro difuso.
- **Letra.** Frase de impacto 3, no centro.
- **Ação.** O cabelo escorre.
- **Entrada.** Fusão de 23 quadros.
- **Som.** Narração, uma frase.
- **Cores.** #937853 (64%), #776042 (19%), #5D4A31 (12%), #4A4337 (4%), #C7BAA1 (2%). Preto 59, branco 169 (de 255).

| Quadro 626 | Quadro 645 | Quadro 662 |
|:---:|:---:|:---:|
| [![Quadro 626](planos/fita-16-q626.jpg)](planos/fita-16-q626.jpg) | [![Quadro 645](planos/fita-16-q645.jpg)](planos/fita-16-q645.jpg) | [![Quadro 662](planos/fita-16-q662.jpg)](planos/fita-16-q662.jpg) |


#### FITA 17 · Vento

Quadros 667 a 710 · 22,26 a 23,72 s · dura 1,47 s · papel: clima

- **Plano.** Close
- **Quadro.** Cabelo no ar, rosto embaixo, muito fundo escuro.
- **Ângulo.** De lado.
- **Câmera.** Parada.
- **Luz.** L13, Macro difuso. Luz de cima e de trás; o fundo é o mais escuro dos macros.
- **Letra.** Só o logotipo. A frase anterior termina de apagar.
- **Ação.** O cabelo voa, em câmera lenta.
- **Entrada.** Fusão de 17 quadros.
- **Som.** Música.
- **Cores.** #6A5C43 (42%), #88795B (21%), #282A26 (19%), #504532 (18%). Preto 35, branco 133 (de 255).

| Quadro 674 | Quadro 690 | Quadro 706 |
|:---:|:---:|:---:|
| [![Quadro 674](planos/fita-17-q674.jpg)](planos/fita-17-q674.jpg) | [![Quadro 690](planos/fita-17-q690.jpg)](planos/fita-17-q690.jpg) | [![Quadro 706](planos/fita-17-q706.jpg)](planos/fita-17-q706.jpg) |


#### FITA 18 · Boca e última frase

Quadros 711 a 797 · 23,72 a 26,63 s · dura 2,90 s · papel: prova

- **Plano.** Primeiríssimo plano
- **Quadro.** Boca à direita do centro; o texto desce para a base (y 80 a 88%).
- **Ângulo.** Na altura da boca.
- **Câmera.** Parada.
- **Luz.** L13, Macro difuso.
- **Letra.** Frase de impacto 4, embaixo à direita, com asterisco e linha miúda.
- **Ação.** Quase parada.
- **Entrada.** Fusão de 25 quadros.
- **Som.** Narração, uma frase.
- **Cores.** #645138 (41%), #8A7655 (21%), #4B4131 (15%), #7E5B3E (14%), #A57A59 (8%). Preto 53, branco 168 (de 255).

| Quadro 720 | Quadro 745 | Quadro 790 |
|:---:|:---:|:---:|
| [![Quadro 720](planos/fita-18-q720.jpg)](planos/fita-18-q720.jpg) | [![Quadro 745](planos/fita-18-q745.jpg)](planos/fita-18-q745.jpg) | [![Quadro 790](planos/fita-18-q790.jpg)](planos/fita-18-q790.jpg) |


#### FITA 19 · Vitrine final

Quadros 798 a 892 · 26,63 a 29,80 s · dura 3,17 s · papel: oferta

- **Plano.** Produto
- **Quadro.** Quatro embalagens em linha, x 14 a 84%. Nome no topo.
- **Ângulo.** Frontal, um pouco de cima.
- **Câmera.** Parada.
- **Luz.** L14, Vitrine em degradê.
- **Letra.** Nome gordo, etiqueta da loja embaixo à esquerda e selo estrelado à direita.
- **Ação.** A etiqueta salta, o selo salta, a mão entra pela direita e pousa no pote.
- **Entrada.** Corte seco.
- **Som.** Narração: nome e piada final.
- **Cores.** #605D57 (26%), #CBBCB6 (24%), #908882 (18%), #8F5F2F (15%), #9C7958 (8%), #DF8D4D (5%). Preto 40, branco 223 (de 255).

| Quadro 800 | Quadro 846 | Quadro 870 |
|:---:|:---:|:---:|
| [![Quadro 800](planos/fita-19-q800.jpg)](planos/fita-19-q800.jpg) | [![Quadro 846](planos/fita-19-q846.jpg)](planos/fita-19-q846.jpg) | [![Quadro 870](planos/fita-19-q870.jpg)](planos/fita-19-q870.jpg) |


#### FITA 20 · Chuvisco final

Quadros 893 a 899 · 29,80 a 30,03 s · dura 0,23 s · papel: chamada

- **Plano.** Tela cheia
- **Quadro.** Sem moldura: o chuvisco enche o quadro.
- **Ângulo.** Frontal.
- **Câmera.** Parada.
- **Luz.** Verde-escuro.
- **Letra.** Nenhuma.
- **Ação.** No primeiro quadro, a imagem velha ainda aparece embaixo.
- **Entrada.** Troca de canal.
- **Som.** Chiado fraco; o vídeo corta nele.
- **Cores.** #273927 (89%), #5A5D52 (6%), #48422B (5%). Preto 36, branco 94 (de 255).

| Quadro 893 | Quadro 895 | Quadro 898 |
|:---:|:---:|:---:|
| [![Quadro 893](planos/fita-20-q893.jpg)](planos/fita-20-q893.jpg) | [![Quadro 895](planos/fita-20-q895.jpg)](planos/fita-20-q895.jpg) | [![Quadro 898](planos/fita-20-q898.jpg)](planos/fita-20-q898.jpg) |


**O que levar da FITA**

- A TV é o palco. Dentro dela a imagem falha, liga e troca de canal.
- Silêncio e clique antes da voz.
- O aviso sério com texto de brincadeira segura 3,3 s sem nada se mexer.
- Uma frase por imagem, no mesmo lugar da tela.
- O chuvisco do fim emenda com o começo.

## Todos os quadros

[Abrir as 14 folhas com os 2.523 quadros](quadros/README.md)

Os 2.523 quadros estão em 14 folhas, na pasta `quadros/`. A borda laranja marca o começo de um plano. Embaixo de cada quadro: número e tempo.

## Limites

- Medido: tempos, tamanhos, posições, cores, volume, altura da voz, curvas de movimento e contorno da TV. Vem dos próprios arquivos.
- Leitura minha: tipo de lente, ângulo em graus, posição das luzes e nome dos papéis de cada plano. Está marcado como leitura quando o número é aproximado.
- As fontes originais não foram identificadas. As fontes livres são parecidas, não iguais.
- A skill juntou alguns planos (cronômetro com zoom; busto com a TV ligando). A lista de 51 foi conferida quadro a quadro.
- A skill viu câmera andando em 65% do DISCO, 83% do LIMÃO e 31% da FITA. O que se move é o corpo. Em 11 planos filmados deu para medir o fundo, e ele não saiu do lugar (no máximo 1 pixel). Nos outros, com fundo liso ou desfocado, câmera parada é leitura.
- A skill também marcou como 3D sete planos que são filmados (os pés, o voo, a queda, os restos no chão, o videocassete, o vento e a boca). Fiquei com a imagem.
- A altura da voz do DISCO pode variar uma oitava entre medidores. Use “grave” como guia.

### De onde veio cada parte

- **Skill rea-video.** Rodou nos três vídeos: achou cortes, separou voz e música, mediu ritmo da fala, volume e batida, e leu cor e luz por plano. Rodou aqui dentro, sem serviço pago e sem mandar os vídeos para fora.
- **Medidas feitas à parte.** Moldura da TV, imagem de tubo, letras, sombras, paletas, textura e curvas de movimento saíram de programas escritos para este estudo.
- **Olho, quadro a quadro.** A lista de 51 planos, os papéis, a luz, as lentes e os ângulos foram lidos nas folhas com os 2.523 quadros.

### Fica nos vídeos de referência

Estes itens estão aqui só para estudo. O vídeo novo usa os próprios:

- Rosto, nome, voz e coreografia da artista.
- Marcas, logotipos, embalagens e música dos comerciais.
- O coração e o batom, que são sinais dela. O canal precisa da própria forma.
- Os textos dos anúncios.
