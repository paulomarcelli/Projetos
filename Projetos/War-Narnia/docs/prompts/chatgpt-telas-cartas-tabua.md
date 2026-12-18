# Prompt para o ChatGPT: telas do jogo, cartas de território e tábua de cartas

Anexe, junto com o prompt:
- o mapa: `docs/referencias/mapa-war-narnia-v3.webp`;
- os personagens: `docs/referencias/telas-atuais/00-personagens.png`;
- as capturas das telas atuais: `docs/referencias/telas-atuais/01-menu.png` até `15-celular.png`.

Cole o texto abaixo inteiro.

---

Você vai redesenhar a interface do meu jogo "WAR: Crônicas de Nárnia". É um jogo de estratégia por turnos, como o War de tabuleiro, passado no mundo de As Crônicas de Nárnia, de C. S. Lewis. Até 4 jogadores no mesmo aparelho; cada um comanda um exército, conquista territórios no mapa, e cada ataque vira um duelo animado entre dois soldados.

Em anexo estão: o mapa do tabuleiro, a folha com os personagens e as capturas de todas as telas que o jogo tem hoje. As capturas mostram O QUE cada tela faz e quais informações ela precisa; o visual delas é provisório. Quero que você redesenhe todas, num visual só, e crie as cartas de território.

## 1. Direção de arte

- Use o estilo e os tons do mapa em anexo: pergaminho envelhecido, madeira entalhada, ornamentos dourados, hera nos cantos, traço de bico de pena com aquarela, tipografia serifada de livro antigo. Cores: bege de pergaminho, marrom de madeira, dourado envelhecido, verde-musgo, azul-acinzentado do gelo e do mar, lilás apagado.
- Os personagens ficam exatamente como na folha anexada: mesma pixel art, mesmas roupas, armas e cores. Não redesenhe nem troque por ilustração. Eles aparecem dentro da moldura pintada (no duelo, nas facções, nas invocações).
- Nada de neon, vidro, 3D liso ou cara de jogo genérico de celular.
- Todo texto em português do Brasil, escrito exatamente como estiver entre aspas neste prompt, legível e sem letras inventadas.
- Formato das telas: 16:9 (1920×1080). Faça também a versão de celular em pé (1080×1920) das telas 6 e 7, que são as mais usadas.
- Botões: placa de madeira ou pergaminho com borda dourada, todos do mesmo estilo. Ação principal em destaque dourado, as outras mais discretas. Botão desativado fica apagado, não some.

## 2. Exércitos e personagens

As 4 facções, cada uma com seu soldado e sua cor:
- "Nárnia": soldado Fauno lanceiro; cor dourado.
- "Feiticeira Branca": soldado Boggle; cor azul-gelo.
- "Telmarinos": soldado Telmarino de besta; cor vermelho-escuro.
- "Calormanos": soldado Calormano de cimitarra; cor laranja.

Heróis (as invocações, que vão ser compradas com almas): Aslam, Pedro, Susana, Edmundo, Lúcia e Jadis. Há também o Cavaleiro.

## 3. As telas (uma imagem para cada)

1. **Menu**: título "WAR: Crônicas de Nárnia" e os botões "CONTINUAR PARTIDA" (só aparece se houver partida salva), "JOGAR OFFLINE", "BATALHA RÁPIDA", "JOGAR ONLINE" com um selo "EM BREVE", e "OPÇÕES". Embaixo, pequeno: "Jogar offline: até 4 jogadores no mesmo aparelho, cada um com um exército. Batalha rápida: só o duelo, para treinar."
2. **Online**: título "JOGAR ONLINE", o aviso "Em breve. As partidas vão ser em salas com código de convite, cada jogador no seu navegador." e o botão "← MENU".
3. **Opções**: título "OPÇÕES"; linhas "Tamanho da letra" (pequena, média, grande), "Batalha" (dados automáticos ligado/desligado, velocidade) e "Tela" (botão "TELA CHEIA"); o rodapé "As opções ficam salvas neste navegador." e o botão "← MENU".
4. **Nova partida**: título "NOVA PARTIDA"; escolher 2, 3 ou 4 jogadores; para cada jogador, um campo de nome e a escolha da facção (as 4 acima, ou "Sortear"), com o retrato do soldado e a cor da facção; botões "SORTEAR OS TERRITÓRIOS" (destaque) e "← MENU".
5. **Sorteio dos territórios**: título "SORTEIO DOS TERRITÓRIOS"; as 42 cartas de território sendo distribuídas, cada jogador com a sua pilha e a contagem; o texto "As 42 cartas foram embaralhadas e distribuídas. Cada carta é um território seu no mapa, com 1 exército."; botão "IR PARA O MAPA".
6. **Mapa (a tela principal da partida)**:
   - O mapa anexado ocupa a maior parte da tela. Sobre cada território, um marcador redondo com a cor do dono e o número de exércitos.
   - Ao lado, o painel da vez: "VEZ DE [nome]", a facção e a rodada; as 3 fases numeradas "1 REFORÇAR", "2 ATACAR", "3 REMANEJAR", com a atual acesa; uma caixa de dica (ex.: "Coloque 7 exércitos. Clique nos seus territórios."); o botão "PRÓXIMA FASE ▶" e um botão "☰" pequeno de menu.
   - Abaixo do painel, a lista de jogadores: nome, facção, territórios, exércitos, cartas e as "ALMAS" em 6 casinhas.
   - Embaixo de tudo, a tábua de cartas (item 7), fechada.
   - Mostre também uma variação na fase de ataque: o território que ataca destacado e linhas até os vizinhos que ele pode atacar.
7. **Tábua de cartas (a mão do jogador)**: uma tábua de madeira comprida, presa na parte de baixo da tela, como se as cartas estivessem na mesa, na frente do jogador. Nada de abas.
   - À esquerda: "Mão de [nome]".
   - Dois montes de cartas que se clicam: "TERRITÓRIO" (com o número de cartas) e "INVOCAÇÕES" (com o número de cartas). Ao clicar num monte, as cartas dele se abrem em leque em cima da tábua.
   - À direita: "PRÓXIMA TROCA +4", o botão "TROCAR 3", "BARALHO 44", "ALMAS 3/6" e o botão "COMPRAS".
   - Faça 3 estados: tábua fechada; monte de território aberto, com 5 cartas em leque e 3 delas marcadas para troca (levantadas e com brilho dourado); monte de invocações aberto, com as cartas dos heróis.
   - Texto de ajuda pequeno: "Marque 3 cartas: 3 símbolos iguais ou 3 diferentes. Território seu na carta ganha +2 exércitos nele."
   - Quando não há carta: "Nenhuma carta ainda. Conquiste pelo menos um território no seu turno e, quando passar a vez, você ganha 1 carta do baralho."
8. **Compras** (janela sobre o mapa): título "COMPRAS"; o texto "Cada exército perdido em batalha vira uma alma (até 6). As almas pagam as compras."; a seção "Barcos" e a seção "Invocações", com as cartas dos heróis, o custo em almas e o selo "EM BREVE"; botão "FECHAR".
9. **Nova carta** (janela): título "NOVA CARTA!", a carta ganha em tamanho grande no centro e o botão "GUARDAR NA MÃO".
10. **Duelo**: os dois soldados frente a frente num cenário pintado (a cor do céu e o fundo combinam com o território atacado). No alto, dois painéis: "ATAQUE · [facção]" e "DEFESA · [facção]", cada um com o território, os exércitos, o número de dados, os ícones de exército e as "ALMAS". Embaixo, o botão "ROLAR DADOS (ESPAÇO)". Mostre também o fim do duelo, com os botões "OCUPAR E VOLTAR AO MAPA ▶" e "PARAR O ATAQUE E VOLTAR AO MAPA".
11. **Batalha rápida**: título "BATALHA RÁPIDA"; dois cartões, "ATACANTE" e "DEFENSOR", cada um com "Quem ataca"/"Quem defende" e os exércitos com botões − e +; botões "TROCAR OS LADOS", "COMEÇAR BATALHA" (destaque) e "← MENU".

## 4. As cartas de território (44 cartas)

Todas com o MESMO desenho. Só mudam o nome, a imagem do território, a região e o símbolo.

Modelo da carta (formato de carta de baralho, 2,5 × 3,5, em pé):
- Moldura na cor da região (abaixo), com cantos ornamentados.
- No topo, a faixa "TERRITÓRIO".
- Uma plaquinha com o nome do território.
- No meio, a imagem do território, recortada do próprio mapa anexado, no mesmo estilo e com o território no centro.
- No rodapé, à esquerda, o nome da região; à direita, o símbolo num selo redondo.

Os 3 símbolos, desenhados no mesmo estilo e do mesmo tamanho, fáceis de distinguir de longe: **espada**, **escudo** e **lampião** (o poste de luz de Nárnia).

Cores da moldura por região:
- Norte Gelado: azul-gelo
- Oeste Selvagem: lilás
- Nárnia Central: verde
- Sul Dourado: dourado
- Leste Marítimo: azul do mar
- Subterrâneo: marrom

As 42 cartas, com 14 espadas, 14 escudos e 14 lampiões:

**Norte Gelado**
- Ermo do Norte: espada
- Castelo da Feiticeira Branca: escudo
- Campos de Gelo: lampião
- Penhascos do Norte: espada
- Passagem do Norte: escudo
- Ettinsmoor: lampião
- Ruínas de Harfang: espada

**Oeste Selvagem**
- Ermo do Lampião: escudo
- Grandes Bosques: lampião
- Charneca Ocidental: espada
- Passagem do Oeste: escudo
- Terras do Oeste: lampião
- Montanhas Ocidentais: espada
- Campina Ocidental: escudo

**Nárnia Central**
- Lantern Waste: lampião
- Bosque entre os Mundos: espada
- Rio Shribble: escudo
- Colinas de Arquelândia: lampião
- Cair Paravel: espada
- Planícies de Nárnia: escudo
- Ponte de Beruna: lampião

**Sul Dourado**
- Calormânia: espada
- Tashbaan: escudo
- Deserto do Sul: lampião
- Costa Dourada: espada
- Terras do Sul: escudo
- Floresta Selvagem: lampião
- Montanhas do Sul: espada

**Leste Marítimo**
- Galma: escudo
- Terebintia: lampião
- Ilhas Solitárias: espada
- Mar Oriental: escudo
- Ilha de Ramandu: lampião
- Arquipélago da Manhã: espada
- Fim do Mundo: escudo

**Subterrâneo**
- Sob a Terra: lampião
- Bismo: espada
- Cavernas Profundas: escudo
- Reino de Harfang: lampião
- Vale dos Gigantes: espada
- Poço das Sombras: escudo
- Porta Subterrânea: lampião

Mais **2 coringas**, no mesmo modelo: faixa "CORINGA", moldura roxa, um navio no lugar da imagem do território, os 3 símbolos juntos no rodapé e o texto "vale qualquer símbolo".

Faça também o **verso**, igual para todas: madeira escura com o escudo do leão dourado e "WAR Nárnia".

Entregue as cartas em pranchas organizadas por região, 7 por prancha, com a mesma escala e o mesmo espaço entre elas. Os coringas e o verso vão numa prancha à parte.

## 5. Cartas de invocação

No mesmo formato, com moldura roxa e a faixa "INVOCAÇÃO": Aslam, Pedro, Susana, Edmundo, Lúcia e Jadis, cada uma com o personagem da folha anexada (a mesma pixel art), o nome e, no rodapé, o custo em almas com um "?" (os custos ainda não foram definidos).

## 6. Ordem da entrega

1. Uma prancha de estilo: cores, botões (normal, destaque e desativado), painéis, molduras, os 3 símbolos e a fonte.
2. As telas, de 1 a 11, com as variações pedidas.
3. As cartas de território (6 pranchas por região, mais a prancha dos coringas e do verso).
4. As cartas de invocação.

Mantenha tudo consistente entre si: mesma moldura, mesma tipografia, mesmos botões e mesmas cores em todas as imagens.
