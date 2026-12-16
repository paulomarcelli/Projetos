# Duelo de Nárnia (protótipo)

Teste da cena de combate do jogo: o Cavaleiro de Nárnia e a Rainha Susana, com os sprites tirados dos GIFs,
os dados do War (vermelho no ataque, amarelo na defesa) e as animações de ataque, defesa, dano e queda.
Feito em Phaser 3 (carregado do CDN), sem build.

## Como abrir
```bash
cd Projetos/War-Narnia/prototipos/duelo
python3 -m http.server 8765
# abra http://localhost:8765
```
(Precisa de um servidor: o navegador não carrega os módulos abrindo o arquivo direto.)

Controles: **Espaço** ataca, **T** troca quem ataca, **R** começa de novo, **+/−** mudam os exércitos e
**Rápido** acelera as animações.

## De onde vêm os sprites
```bash
python3 -I ferramentas/gif_para_sprites.py CAVALEIRO.gif prototipos/duelo/sprites/cavaleiro \
  --acoes parado=0-11 defesa=12-19 ataque=20-29
python3 -I ferramentas/gif_para_sprites.py SUSANA.gif prototipos/duelo/sprites/susana \
  --acoes parado=0-11 ataque=12-29
```
O conversor tira o fundo liso (inclusive o que fica preso dentro do arco), recorta todos os quadros na
mesma caixa, reduz à metade para a grade de pixel, limita a paleta a 64 cores e grava a folha `.png`
com um `.json` (tamanho do quadro, âncora dos pés e do corpo, ações e tempos).

Para um personagem novo: um GIF com fundo escuro liso, o boneco parado no mesmo lugar e as ações em
sequência (parado, defesa, ataque). Veja os quadros, anote os intervalos de cada ação e rode o conversor.

## O que é código e o que é sprite
- Do GIF: parado, defesa (cavaleiro) e ataque (os dois), com os brilhos do golpe e da flecha.
- Em código: a defesa da Susana (recuo e clarão), o dano (pisca e recua), a queda (afunda e some), a
  flecha voando, a corrida do cavaleiro até o alvo, os dados e o cenário.

## Regras
`regras.js` repete a regra do motor (`packages/shared/src/engine/game.ts`): até 3 dados no ataque
(exércitos − 1), até 3 na defesa, compara do maior para o menor e empate é da defesa.
Teste: `node prototipos/duelo/regras.test.mjs`.
