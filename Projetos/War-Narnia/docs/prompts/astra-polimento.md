# Prompt para o Astra: polimento (som da luta, batalha, marcadores, barcos, dados, objetivos e eventos)

Cole o texto abaixo inteiro.

---

Astra, a última rodada ficou muito boa. A ambientação está ótima e é para manter como está. Agora é polimento. Trabalhe em cima da branch `codex/narnia-duelos-navais`, a do jogo atual em `prototipos/duelo`. Antes de começar, suba o que ainda não subiu. Depois faça um commit por item abaixo, com mensagem clara.

Não refaça o que já funciona: menu, telas, mapa, regras do War, trocas, frota, salvamento e o carregamento seguro da batalha ficam como estão, salvo onde este pedido mandar mexer.

## 1. Som nas animações de luta

Hoje os efeitos são sintetizados em `som.js` e soam artificiais. Quero som de verdade, sincronizado com a animação.

- Troque os efeitos de combate por gravações reais com licença livre (CC0 ou equivalente). Anote a fonte e a licença de cada uma em `CREDITOS-SOM.md`. Nada de áudio dos filmes.
- Cada som toca no quadro exato da animação, não no começo da ação:
  - **espada**: o "shhh" do golpe e o choque metálico no impacto;
  - **escudo**: a pancada surda da arma no escudo quando a defesa segura o golpe;
  - **lança**: estocada e impacto;
  - **flecha e virote**: o disparo da corda, o assobio no ar e o impacto;
  - **magia**: carga, lançamento e explosão, com som próprio para cada herói (rugido e onda dourada de Aslam; gelo estalando e vento frio de Jadis; os outros com a sua magia);
  - **soldado caindo**, **grito de guerra**, **passos** (casco no fauno, bota de metal no boggle);
  - **alma subindo** para o contador.
- Varie um pouco o tom e o volume de cada toque (±5%), para o mesmo golpe não soar idêntico 3 vezes seguidas. Tenha 2 ou 3 gravações para os golpes mais comuns.
- No navio também: canhão ou balista, flechas, madeira rachando, respingo e o navio afundando, tudo no quadro certo.
- Mixagem: os efeitos de combate ficam acima da trilha. A trilha abaixa um pouco (ducking) no golpe forte e volta. Nenhum som estoura nem fica alto demais em relação aos outros.
- Mantenha os volumes separados de música e efeitos em Opções.

## 2. Interface da batalha

Hoje, ao entrar na batalha, aparecem "ver suas cartas" e "passar", e o jogador precisa procurar onde rolar os dados. Não pode ser assim.

- Assim que a batalha abre, a ação principal aparece pronta: o botão grande **"ROLAR DADOS"** (tecla Espaço), em destaque dourado, no centro de baixo.
- Ao lado, menor, o botão **"VER SUAS CARTAS"**, que abre a mão por cima da batalha sem sair dela.
- O botão de parar o ataque fica discreto num canto, com confirmação, e nunca no lugar onde o dedo vai para rolar.
- Os painéis de ataque e defesa ficam mais limpos e fáceis de ler:
  - facção e território;
  - exércitos e número de dados;
  - almas.
- Os dados aparecem grandes no centro. Os pares comparados ficam lado a lado, o vencedor de cada par acende (ataque em vermelho, defesa em amarelo), e o placar da rolada aparece por um instante: "Ataque perde 1 · Defesa perde 2".
- Depois da conquista, mostre "OCUPAR COM 1 / 2 / 3" em botões grandes e "VOLTAR AO MAPA".
- Funciona com mouse, toque e teclado, e no celular em pé.

## 3. Marcadores dos exércitos no mapa

Hoje cada território tem só uma bolinha com um número. Quero um marcador de exército de verdade.

- Um brasão pequeno na cor da facção, com um símbolo de guerreiro: duas espadas cruzadas, ou o elmo da facção.
- Em cima, um selo pequeno e bem legível com o número de exércitos.
- Cada facção com o seu símbolo, além da cor, para quem tem daltonismo distinguir:
  - Nárnia: leão;
  - Feiticeira Branca: floco de gelo;
  - Telmarinos: elmo;
  - Calormanos: cimitarra ou sol.
- Estados claros:
  - território que pode atacar, com brilho;
  - alvo possível, com borda pulsando;
  - território selecionado;
  - territórios que recebem reforço, com um "+1" subindo.
- O marcador não tampa o nome do território. Se tampar, suba o marcador ou desloque o nome.
- Fica nítido em 1080p, 1440p e no celular, sem pixelar.

## 4. Ícones dos barcos

Os portos estão bons; o que precisa melhorar são os barcos.

- Cada facção tem o seu barco, com o mesmo traço do mapa:
  - casco e vela na cor da facção;
  - o símbolo da facção na vela;
  - estandarte no mastro.
- Tamanho bom para clicar, com uma sombra leve na água e um balanço suave.
- Estados:
  - navio pronto para agir;
  - navio que já agiu no turno (apagado);
  - navio bloqueando a rota (corrente ou âncora destacada);
  - navio escolhido.
- Nítido em todas as telas.

## 5. Dados: confirme que são realmente aleatórios

Quero ter certeza de que os dados não estão viciados nem previsíveis.

- Use `crypto.getRandomValues` com amostragem por rejeição, para cada face de 1 a 6 ter a mesma chance (sem o viés de `% 6`). Use a mesma função em todo lugar que sorteia: dados da batalha em terra, duelo naval, cartas, quem começa e facções.
- Tire os números da animação: o resultado sai do motor primeiro, e os dados animados só mostram esse resultado.
- Crie um teste automatizado com estes pontos:
  - rolar 600.000 dados e conferir que cada face fica entre 16,4% e 16,9%, com teste de qui-quadrado;
  - conferir que pares seguidos não se repetem mais que o esperado;
  - conferir a taxa de vitória da defesa em 3 contra 3, comparada com a teoria do War;
  - conferir que recarregar a página não repete a mesma sequência.
- No online, quem rola é sempre o servidor, nunca o navegador do jogador.
- Escreva o resultado do teste em `VALIDACAO.md`.

## 6. Interface em geral

Passe o olho em todas as telas, com esta lista:
- O mesmo botão, painel, moldura e fonte em todas as telas.
- Hierarquia clara: só uma ação principal em destaque por tela.
- Nenhum texto cortado, sobreposto ou pequeno demais. Contraste bom no pergaminho.
- Transições suaves entre as telas, sem piscar preto.
- Botão desativado fica apagado e diz por quê ao passar o mouse.
- Teste em 1280×720, 1920×1080, 2560×1440 e no celular em pé e deitado.

## 7. Cartas de objetivo

As cartas de objetivo precisam ser claras e seguir o modelo do War. O texto da carta tem que dizer exatamente o que fazer, inclusive a alternativa quando o objetivo não pode ser cumprido.

Tipos de objetivo e o texto exato:

1. **Eliminar um exército**:
   "Elimine o exército da Feiticeira Branca. Se esse exército for o seu, ou se outro jogador o eliminar antes, conquiste 15 territórios."
   Faça uma carta para cada facção: Nárnia, Feiticeira Branca, Telmarinos e Calormanos. Se a facção não estiver na partida, o objetivo já começa na alternativa.
2. **Duas regiões**:
   "Conquiste o Norte Gelado e o Leste Marítimo."
3. **Duas regiões e mais territórios**:
   "Conquiste o Norte Gelado e o Leste Marítimo e mais 7 territórios à sua escolha."
4. **Duas regiões e mais uma à escolha**:
   "Conquiste o Oeste Selvagem e o Subterrâneo e mais uma região à sua escolha."
5. **Territórios**:
   "Conquiste 22 territórios."
6. **Territórios guarnecidos**:
   "Conquiste 18 territórios e mantenha pelo menos 2 exércitos em cada um."

As regiões são:

| Região | Bônus | Territórios |
|---|---|---|
| Norte Gelado | +4 | 7 |
| Oeste Selvagem | +3 | 7 |
| Nárnia Central | +5 | 7 |
| Sul Dourado | +7 | 7 |
| Leste Marítimo | +4 | 7 |
| Subterrâneo | +3 | 7 |

Monte as combinações de regiões de modo que nenhuma carta fique fácil ou difícil demais: uma região de bônus alto, como o Sul Dourado, combina com uma de bônus baixo.

- Os números acima são o ponto de partida. Calibre com as simulações de partidas que você já roda com os bots: cada tipo de objetivo deve ser vencido numa fração parecida das partidas, e nenhum deve ser cumprido antes da 6ª rodada na média. Ajuste os números conforme o número de jogadores (2, 3 ou 4). Mostre a tabela de resultados.
- Os números ficam num só arquivo de configuração.
- O motor confere o objetivo a cada conquista e no fim de cada turno, e declara a vitória na hora.
- Cada jogador vê só o próprio objetivo, num botão "MEU OBJETIVO" sempre à mão, e nunca o dos outros. No fim da partida, todos os objetivos são revelados.
- Design da carta de objetivo:
  - mesmo formato das cartas de território;
  - moldura de pergaminho com lacre de cera vermelho e a faixa "OBJETIVO";
  - um ícone grande do tipo de objetivo (espadas cruzadas para eliminar, mapa com as regiões marcadas para regiões, bandeiras para territórios);
  - o texto em letra boa de ler;
  - quando houver regiões, um minimapa com elas pintadas;
  - progresso visível ao abrir a carta: "Norte Gelado 5/7 · Leste Marítimo 7/7 · territórios extras 3/7".

## 8. Cartas de evento

As cartas de evento estão feias e fracas. Quero cartas bonitas e eventos bons de jogar.

**Design**
- Mesmo formato das outras cartas.
- Moldura própria (madeira escura com ornamento prateado) e a faixa "EVENTO".
- Uma ilustração grande no estilo do mapa.
- O nome do evento, o texto do efeito curto e direto, e uma frase de ambientação em itálico, menor.
- Ao sair, o evento aparece grande no centro com uma animação e um som próprio, e fica um ícone pequeno no painel enquanto durar.

**Regras dos eventos**
- Cada efeito cabe em uma ou duas frases e diz quanto tempo dura ("neste turno", "até o fim da rodada").
- Nenhum evento decide a partida sozinho.
- Metade ajuda, metade atrapalha. Nenhum favorece sempre a mesma facção.
- Os efeitos passam pelo motor das regras e têm testes.

Exemplos do tom que quero (ajuste os números com a simulação):
- **Inverno Eterno**: "Até o fim da rodada, os territórios do Norte Gelado defendem com +1 no maior dado." *Sempre inverno, nunca Natal.*
- **Aslam está a caminho**: "O jogador da vez recebe 3 exércitos extras em Nárnia Central, se tiver algum território lá." *Aslam está a caminho, dizem por aí.*
- **Degelo**: "Cancela o Inverno Eterno. Os rios do Norte Gelado ficam intransitáveis neste turno: não se ataca entre o Norte Gelado e Nárnia Central."
- **Tempestade no Mar Oriental**: "Nesta rodada, nenhum navio pode atacar nem transportar tropas."
- **Vento a favor**: "Neste turno, seus navios podem fazer duas ações."
- **Caravana de Tashbaan**: "Quem tiver mais territórios no Sul Dourado ganha 1 carta de território."
- **Traição Telmarina**: "Escolha um território inimigo com 4 exércitos ou mais: ele perde 1 exército."
- **Os gigantes despertam**: "Neste turno, os territórios do Subterrâneo atacam com +1 no maior dado."
- **Mesa de Pedra**: "Quem perder mais exércitos nesta rodada ganha 1 alma a mais por exército perdido."
- **Chifre de Susana**: "Escolha um território seu atacado neste turno: ele recebe 2 exércitos antes da defesa."

Faça pelo menos 16 eventos, com todas as regiões e todas as facções aparecendo em algum.

## 9. Antes de me entregar

- Rode todos os testes, os antigos e os novos, e diga o que passou e o que falhou, com o motivo.
- Mande capturas antes e depois de: tela da batalha, marcadores no mapa, barcos, uma carta de objetivo e duas de evento.
- Grave um vídeo curto de uma batalha com som, para eu ouvir a sincronia.
- Mande a tabela das simulações de objetivos e eventos e o resultado do teste dos dados.
- Liste o que ficou de fora ou pela metade, sem esconder.
