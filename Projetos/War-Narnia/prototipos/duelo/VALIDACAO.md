# Rodada naval

O ponto de volta é c16c385. A versão deste diretório é o protótipo local. Abra Jogar.html ou sirva index.html com os arquivos ao lado. Para recompilar, execute `python empacotar.py`.

Em Jogar offline, marque Navios e bloqueios marítimos antes do sorteio. Abra Frota no reforço. Uma construção consome dois reforços livres. No ataque, selecione uma entrada protegida no painel. No remanejamento, escolha a carga. Batalha rápida permite experimentar as embarcações dos exércitos escolhidos. Os valores ajustáveis ficam em NAVAL, em partida.js. O mapa v3 tem sete rotas e a frota não é ativada em saves antigos.

## Resultados no Chromium desta sessão

- Abertura do duelo original em 20 tentativas normais, sem tela preta ou exceção. Ao bloquear a imagem do fauno, a versão original falhou com imagem inválida e animação sem duração. Essa é uma causa reproduzida em laboratório. A causa no equipamento do jogador continua sem diagnóstico conclusivo. O jogo atualizado mostrou o aviso e recuperou após liberar a imagem e tentar novamente.
- 50 aberturas consecutivas, zero falhas e zero erros de console. Quatro facções, 12 pares ordenados e nove fundos, com verificação do canvas e das duas texturas. Nas 12 primeiras aberturas a automação também rolou os dados e esperou o ataque terminar. As demais verificaram o início. Não são 50 partidas completas.
- Perfil requestAnimationFrame em 1440 × 900, com mapa, mão, duelo e retorno. Antes, 136 intervalos acima de 16 ms, 5 acima de 50 ms, pico 133,4 ms, média 48,6 FPS. Depois, 133 acima de 16 ms, 1 acima de 50 ms, pico 83,3 ms, média 57,4 FPS. Um intervalo de 60 Hz dura 16,67 ms. São amostras individuais sujeitas à carga da máquina virtual. A meta de 60 FPS estáveis não foi atingida. Faltam medições em dispositivos físicos.
- Os quatro arquivos de testes Node passaram, incluindo sete casos navais. O teste no mapa construiu um navio, desafiou, rolou e confirmou a saída de um dos dois navios no salvamento. O teste de interface incluiu leque e lupa, dois pares de navios e os quatro desenhos. A lupa e a colisão de identificadores entre o painel e as linhas do mapa foram corrigidas após os primeiros testes.
- O Chromium bloqueia navegação file nesta máquina. O teste lê o HTML independente por HTTP local, desliga a rede após recarregar, confere os volumes persistidos, abre o mar e roda uma batalha em terra com Jadis. A síntese não foi avaliada em alto-falantes físicos.

## Repetição

Na pasta do protótipo, use Node, Python com Pillow e Playwright e Chromium em /usr/bin/chromium.

    node --test *.mjs
    node naval.test.mjs
    python testes/navegador.py 50 /tmp/duelos
    python testes/falha.py 1 /tmp/falha
    python testes/interface.py 1 /tmp/interface
    python testes/portos.py 1 /tmp/frota
    python testes/offline.py 1 /tmp/pacote
    python testes/artes.py 1 /tmp/artes

## Limites

Os sprites usam três variantes. Os cenários usam 640, 960 e 1280 pixels de largura a partir da arte disponível. A resolução de renderização acompanha o DPR até 2, com o limite de detalhe das fontes. Mapa, cartas e ícones reaproveitam a arte disponível. O mar usa o fundo das ilhas e água desenhada por código. Os efeitos de voz e instrumentos são sintéticos. A defesa usa o movimento existente e um arco de luz, a conquista usa uma faixa na cor da facção. A queda completa ocorre na derrota final e as baixas intermediárias usam fumaça e almas. O modo online já era uma tela de espera neste protótipo. Não houve trabalho no servidor ou validação multijogador online.
