# Estilo Limão

Cores, letras, cenários e textura de TV de tubo para usar em qualquer projeto. A base é o plano Limão do [guia Style 80s](../Starlet/docs/style-80s/), com referência no comercial Lemon Pie, de Sabrina Carpenter. Quem já usa: o [Portfólio](../Portfolio/).

## Como usar

1. Copie esta pasta ou importe direto dela.
2. Ligue o `limao.css` na página.
3. Importe do `limao.js` só o que for usar.

```js
import '../Estilo-Limao/limao.css'
import { ligarVHS, limaoNeon, trocarCanal } from '../Estilo-Limao/limao.js'

ligarVHS() // borda do tubo, linhas, grão e faixa de tracking
```

O [`exemplo.html`](exemplo.html) mostra a abertura e a TV funcionando. Abra com um servidor local (por exemplo, `python3 -m http.server` na raiz do repositório).

## Cores

| Variável | Cor | Onde entra |
|---|---|---|
| `--lm-mostarda` | `#d9ac4a` | casa escura do piso |
| `--lm-piso-claro` | `#f0e2b8` | casa clara do piso |
| `--lm-parede` | `#eedfae` | parede da cozinha |
| `--lm-manteiga` | `#fde9b2` | cartela, selo e fundo de lista |
| `--lm-creme` | `#f6eccb` | letra clara |
| `--lm-tinta` | `#3a2114` | texto |
| `--lm-caramelo` | `#7a4f25` | texto secundário |
| `--lm-cereja` | `#a42420` | nome de projeto e botão principal |
| `--lm-forno` | `#1f1e21` | o plano escuro |
| `--lm-oliva` | `#756f5a` | sombra da letra de neon |

## Letras

| Letra | Uso |
|---|---|
| Damion | título de neon, sempre com sombra oliva e inclinado 9° |
| Fraunces | nome de seção e de projeto |
| DM Sans | texto e botões |

As três são livres (SIL Open Font License). As licenças estão em `fontes/`.

## Peças

| Classe | O que é |
|---|---|
| `lm-piso` + `lm-piso__plano` | piso xadrez em perspectiva; `--lm-casa` muda o tamanho da casa |
| `lm-cor-chega` | o cenário começa cinza e ganha cor |
| `lm-abre` | faz o neon se desenhar e o título se escrever |
| `lm-parede`, `lm-forno` | parede de limõezinhos e plano escuro |
| `lm-titulo`, `lm-nome`, `lm-escorre` | letra de neon, letra de nome e a cor que escorre da fita |
| `lm-tv` | TV de tubo; `trocarCanal(tv, mudar)` faz chuvisco, tela azul e imagem nova |
| `lm-botao`, `lm-selo`, `lm-quadro` | botão, selo de 28 pontas e foto com borda de filme |

## Regras

- Um amarelo manda na página. O cereja aparece só em nome e botão.
- Um único plano escuro por página, no meio, para dar contraste.
- O neon e a cor que chega acontecem uma vez, na abertura.
- A forma de neon é um limão. O coração e o batom são sinais da artista e ficam no estudo.
- Todo projeto com a fita ligada tem um botão para desligar: basta pôr `sem-vhs` no `<html>`.
- Quem pede menos movimento no aparelho vê tudo parado.
