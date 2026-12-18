# Prompt para o Astra: correções, batalha naval, nitidez, tábua de cartas e som

Anexe, se tiver em mãos:
- as regras de navio do WAR Vikings (manual de regras avançadas, páginas 7 e 8);
- o mapa atual: `docs/referencias/mapa-war-narnia-v3.webp`, com o JSON de territórios, rotas e portos (`mapa-war-narnia-v3.json`);
- prints ou vídeo dos problemas (a tela preta, a tábua de cartas cortada, o cenário pixelado).

Cole o texto abaixo inteiro.

---

Astra, o jogo está muito bom. As telas e a interface ficaram ótimas, e o resultado passou do que eu esperava. Não quero que você refaça o que já funciona. Esta rodada é de acabamento: corrigir os bugs, deixar tudo mais fluido e nítido, refazer a tábua de cartas, implementar a batalha naval e colocar efeitos e som.

Trabalhe na versão atual do jogo, a mesma das suas últimas entregas. Antes de começar, suba no repositório o que ainda não subiu, para eu ter um ponto de volta. Faça um commit por item abaixo, com mensagem clara.

## Ordem de prioridade

1. A tela preta ao começar a batalha (bloqueia o jogo).
2. As travadas.
3. A nitidez de cenários e personagens.
4. A tábua de cartas.
5. A batalha naval.
6. Os efeitos de combate.
7. O som.

## 1. Bug: a batalha não começa e a tela fica preta

Ao iniciar uma batalha, a tela fica preta e nada acontece. Em umas 6 tentativas, só 1 batalha começou.

- Reproduza o erro antes de corrigir: rode 20 batalhas seguidas, com facções e territórios diferentes, e anote em quantas a tela fica preta e qual erro aparece no console.
- Ache a causa real. Suspeitas comuns: imagem, sprite ou modelo ainda carregando quando a cena começa; cena antiga que não foi destruída; um personagem, cenário ou território sem arte correspondente; erro numa promessa que ninguém trata; WebGL perdendo o contexto.
- Corrija a causa e não só o sintoma: a cena só começa quando tudo o que ela usa estiver carregado.
- Mostre uma tela de carregamento curta, no estilo do jogo, enquanto a batalha prepara.
- Se algo falhar, nunca deixe a tela preta: mostre a mensagem "Não foi possível abrir a batalha." com os botões "Tentar de novo" e "Voltar ao mapa", sem perder o estado da partida.
- Critério de pronto: 50 batalhas seguidas, de todos os pares de facções, em ataque e em defesa, sem nenhuma tela preta. Deixe esse teste automatizado no projeto.

## 2. Fluidez: o jogo dá travadas

O jogo dá umas leves travadas de vez em quando.

- Meça antes de mexer: grave um perfil de desempenho numa partida normal (mapa, abrir a tábua, batalha, voltar ao mapa) e ache os quadros que passam de 16 ms.
- Causas prováveis para olhar:
  - imagens decodificadas ou texturas enviadas à placa no meio da jogada, em vez de no carregamento;
  - criar e destruir objetos a cada quadro;
  - redesenhar o mapa ou a tábua inteiros quando só um marcador mudou;
  - salvar a partida de forma síncrona a cada ação;
  - sombras e pós-processamento caros;
  - animações CSS em propriedades que forçam layout, em vez de `transform` e `opacity`.
- Pré-carregue a arte da batalha enquanto o jogador ainda está no mapa.
- Critério de pronto: 60 quadros por segundo estáveis num notebook comum e num celular intermediário, sem quadro acima de 50 ms nas trocas de tela. Registre os números de antes e depois.

## 3. Nitidez: cenários e personagens estão pixelados

Os fundos das batalhas e os personagens estão pixelados, diferentes da arte que você fez.

- Descubra onde a qualidade se perde. Candidatos:
  - imagem pequena sendo ampliada;
  - jogo renderizando numa resolução baixa e esticando;
  - `devicePixelRatio` ignorado no canvas;
  - filtro "nearest" ou `image-rendering: pixelated` em arte que não é pixel art;
  - mipmaps ou compressão de textura fortes demais;
  - exportação com escala errada.
- Renderize na resolução real da tela, respeitando o `devicePixelRatio`, até 2×.
- Use a arte na resolução original. Gere versões em 1×, 2× e para celular, e carregue a que serve para a tela.
- Arte pintada usa filtro suave. Só a arte que for de fato pixel art usa filtro "nearest", e então só em escala inteira (2×, 3×), nunca em 1,5×.
- Personagens, cenários, mapa, cartas e ícones devem ficar nítidos em 1080p, 1440p e no celular.
- Critério de pronto: capturas lado a lado, antes e depois, de cada cenário de batalha e de cada personagem, em tamanho real.

## 4. Tábua de cartas (a mão do jogador)

A tábua de madeira com as cartas está feia: as cartas ficam para baixo, cortadas, e não dá para ver direito. O resto da interface está ótimo, então mexa só aqui.

Como quero:
- A tábua fica na parte de baixo da tela, como as cartas na mesa, na frente do jogador. Nada de abas.
- Fechada, ela mostra os montes "TERRITÓRIO" e "INVOCAÇÕES" com o número de cartas de cada um, mais "PRÓXIMA TROCA", "TROCAR 3", "BARALHO", "ALMAS" e "COMPRAS".
- Ao clicar num monte, as cartas abrem em leque, inteiras e por cima da tábua. Nenhuma carta pode ficar cortada pela borda da tela nem escondida atrás da madeira.
- Com 1 a 5 cartas, todas aparecem inteiras. Com mais de 5, o leque aperta as cartas, sem rolagem horizontal escondida.
- Ao passar o mouse ou tocar, a carta sobe um pouco e cresce, para dar para ler o nome e o símbolo.
- A carta marcada para troca sobe e ganha um brilho dourado. A troca só acende quando as 3 marcadas formam uma troca válida.
- Num toque longo ou no botão "ver", a carta abre grande no centro da tela.
- Clicar fora ou no monte de novo fecha o leque, com animação suave.
- O mapa continua visível e clicável com a tábua fechada. Aberta, a tábua não cobre o painel da vez nem o botão de próxima fase.
- Funciona em 16:9 e no celular em pé. No celular, o leque vira uma fileira que dá para arrastar para o lado, com as cartas inteiras.
- Critério de pronto: capturas dos estados fechada, território aberto com 5 cartas, 3 cartas marcadas para troca, invocações abertas, carta ampliada e o celular.

## 5. Batalha naval (regras de barco do WAR Vikings)

Implemente as batalhas de barco seguindo as regras de navio do WAR Vikings (manual de regras avançadas, páginas 7 e 8). Se eu anexar o manual, ele vale mais que este resumo. Você já tem o resumo das regras e a proposta para este mapa em `docs/PROPOSTA_NAVAL.md`. Use esse documento como base e ajuste as rotas para o mapa atual.

Pontos das regras do WAR Vikings:
- Cada jogador tem 5 navios.
- Cada porto comporta 1 navio, e o navio protege só aquela entrada.
- Um porto inimigo com navio bloqueia o ataque por aquela rota.
- Para desbloquear, o atacante precisa de um navio na ponta oposta da rota e vence um duelo naval.
- O duelo naval usa dados: 3 dados de cada lado, comparados do maior para o menor, e o empate favorece a defesa.
- Quem ganha pelo menos 2 dos 3 pares vence. O vencedor volta ao porto de origem.
- Derrota por 2 a 1: o navio perdedor volta para a reserva do dono.
- Derrota por 3 a 0: o navio perdedor sai da partida.

Onde a proposta já decidiu algo que o manual não diz (custo de construção, transporte, conversão de navios na conquista), siga a proposta. Deixe esses valores num só arquivo de configuração, para eu poder mudar depois.

As rotas do mapa atual são 7, cada uma com um porto nas duas pontas (estão no JSON do mapa):
- Passagem do Norte ↔ Terebintia
- Terebintia ↔ Ilha de Ramandu
- Ilhas Solitárias ↔ Arquipélago da Manhã
- Arquipélago da Manhã ↔ Fim do Mundo
- Ilha de Ramandu ↔ Fim do Mundo
- Costa Dourada ↔ Sob a Terra
- Montanhas do Sul ↔ Reino de Harfang

Interface e animação:
- Cada facção tem o seu navio, com a cor, a vela e o estandarte dela (isso você já está fazendo).
- Os navios aparecem nos portos do mapa, e um porto bloqueado fica marcado.
- Na fase certa do turno, o jogador constrói navios, escolhe o navio, escolhe a rota e vê o desafio, sem precisar ler regra.
- A cena da batalha naval tem:
  - os dois navios frente a frente no mar agitado, balançando nas ondas;
  - os dados rolando;
  - tiros de flecha e de balista;
  - fumaça e respingos d'água;
  - o navio derrotado adernando e afundando (no 3 a 0) ou recuando (no 2 a 1);
  - o vencedor voltando ao porto.
- A batalha naval usa o mesmo carregamento seguro da batalha em terra: nunca tela preta.
- O resultado vem do motor das regras, e a animação só mostra o que o motor decidiu.
- Testes do motor:
  - bloqueio e desbloqueio;
  - 2 a 1 e 3 a 0;
  - empate;
  - limite de 5 navios;
  - 1 navio por porto;
  - conquista de território com navio no porto;
  - partida salva antes dos navios continuando a funcionar.

## 6. Efeitos de combate

Os efeitos de combate precisam de mais impacto, sem atrapalhar a leitura.

- Ataque: avanço do personagem, rastro da arma, faísca no choque das lâminas e um leve tremor de câmera no golpe forte.
- Defesa: o escudo levanta e solta faísca; o golpe defendido empurra o atacante para trás.
- Flechas e virotes: trajetória visível e impacto com poeira ou lascas.
- Perda de exército: o soldado cai e se desfaz em fumaça. A alma sobe brilhando até o contador de almas (até 6).
- Dados: rolam com peso, quicam e param. O par vencedor acende (ataque em vermelho, defesa em amarelo), e o resultado aparece grande por um instante.
- Vitória e conquista: estandarte da facção, brilho dourado e transição suave de volta ao mapa.
- Aslam e Jadis, quando entrarem: um efeito próprio (rugido com onda de luz dourada; gelo se espalhando pelo chão).
- Respeite a opção do sistema "reduzir movimento": menos tremor, menos partículas e transições mais curtas.

## 7. Som

Implemente o som do jogo inteiro. Só use sons originais ou com licença livre (CC0 ou equivalente). Anote a fonte e a licença de cada um num arquivo de créditos. Nada de áudio dos filmes.

- Interface: clique de botão, abrir e fechar a tábua, virar e marcar carta, troca de cartas, carta nova.
- Mapa: tambores e trombeta no começo do turno, som de tropa colocada, trombeta de ataque.
- Combate em terra:
  - espadas se chocando;
  - escudo defendendo;
  - flecha e virote;
  - lança;
  - grito de batalha;
  - soldado caindo;
  - dados rolando e parando.
- Personagens: rugido de Aslam, gelo e vento de Jadis, passos de fauno com casco.
- Naval: ondas, madeira rangendo, vela ao vento, balista, flecha, respingos, sino do navio e casco afundando.
- Trilha: uma música no menu, uma calma no mapa e uma de batalha, com transição suave entre elas.
- Controles em "Opções": volume da música e volume dos efeitos, separados. O jogo começa com o som mudo até o primeiro clique, por causa da regra dos navegadores.
- Pré-carregue os sons curtos e não deixe o mesmo som tocar 10 vezes no mesmo quadro.

## 8. Antes de me entregar

- Rode os testes que já existem e os novos, e diga quais passaram e quais falharam, com o motivo.
- Rode o teste das 50 batalhas e os testes da batalha naval.
- Mande capturas antes e depois de: tábua de cartas, um cenário de batalha, um personagem, a batalha naval e o desempenho medido.
- Liste o que ficou de fora ou pela metade, sem esconder.
- Não quebre o que está funcionando: menu, telas, mapa, regras do War, trocas, salvamento e o modo online.
