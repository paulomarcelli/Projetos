# War-Narnia • Direção de arte e interface

**Proposta da Sofia para escolha do Paulo · 15/12/2026**
Ainda não está no Figma. Este documento descreve a aparência e os estados previstos. Não houve modelagem, implementação ou medição de desempenho nesta etapa.

## 1. Três direções para a mesma partida

Recomendo a **maquete de campanha**. O acabamento fosco ajuda a separar as silhuetas. A nogueira enquadra o relevo e o latão marca a vez de jogar. Para comparar as propostas, use o mesmo recorte de Cair Paravel, o rio, Anvard e a costa, com uma frota ao largo. Mantenha câmera, quantidade de peças e fase iguais.

| Escolha | Tabuleiro e luz | Mar e peças | Interface e cartas |
|---|---|---|---|
| **1 · Maquete de campanha** | Base de nogueira com cantos encaixados e filete de latão. Luz quente lateral, montanhas esculpidas e copa das árvores pintada a pincel seco. | Esmalte azul, cristas curtas em marfim. Miniaturas de resina fosca com relevos claros nas dobras. | Placas escuras e título em marfim. A carta traz uma vinheta pintada e brasão em relevo. Reservar o metal para bordas e turno ativo. |
| **2 · Atlas de aquarela em relevo** | Folhas recortadas em camadas, curva de nível fina e pigmento acumulado nas margens. Luz difusa de janela. | Água azul diluída, profundidade marcada por lavagens sucessivas. Figuras de madeira clara com contorno de tinta. | Papel claro com títulos em tinta escura. Carta com paisagem que se dissolve no papel. Manter a fibra fora dos nomes e números. |
| **3 · Cristal e luar** | Ardósia azul, planos facetados e luz fria de recorte. Janelas quentes isoladas indicam os marcos. | Mar de obsidiana com reflexos interrompidos. Miniaturas opacas de pedra polida, facetas luminosas apenas na base. | Painel índigo sólido e título em prata. Carta com gravura de constelações no verso. Evitar transparência real e brilho sob texto. |

### Paleta proposta

| Direção | Painel | Texto | Ação principal | Texto da ação | Mar |
|---|---|---|---|---|---|
| Maquete | #291D18 | #FFF1D3 | #F0C576 | #291D18 | #235462 |
| Atlas | #FCF5E5 | #27271F | #234D46 | #FFFFFF | #80B7BF |
| Cristal | #101729 | #F0F5FF | #A2DEFA | #101729 | #172F49 |

## 2. Tabuleiro e quatro facções

Preservar o enquadramento útil de 2000 × 888 do mapa fornecido. Usar os 42 territórios e suas ligações de `packages/shared/src/map/narnia.ts`. O relevo baixa ao redor de cada contador. Nomes e totais ficam de frente para a câmera. Ao afastar, ocultar árvores pequenas e abreviar a decoração antes de reduzir os números.

Os marcos distinguem as seis regiões. No centro, Cair Paravel junto ao mar, a lanterna e a Mesa de Pedra. Ao norte, Harfang no gelo. A oeste, as torres de Telmar. A leste, Anvard e os vales de Arquelândia. Ao sul, Tashbaan e as dunas. Nas Ilhas Orientais, falésias, velas e o vulcão de Avra.

| Facção proposta | Silhuetas das miniaturas | Emblema e padrão |
|---|---|---|
| Nárnia de Aslan | Fauno de pernas curvas, centauro de perfil, cavaleiro de capa curta e animal falante | Leão em vermelho #B51E39 e nervuras |
| Exército da Feiticeira Branca | Anão compacto, lobo baixo, minotauro de ombros largos e ogro alto | Floco de neve em azul #1464B3 e losangos |
| Calormânia | Soldados do Tisroc com mantos em camadas e estandartes compridos | Sol em âmbar #A55D05 e pontos |
| Telmar | Soldados telmarinos com ombreiras quadradas e capas retas | Águia em verde #087153 e faixas diagonais |

Sortear a facção junto com sua cor, mantendo o vínculo visual por toda a partida. A ordem de turno tem sorteio próprio. Repetir o emblema na base, na vela, na ficha de turno e na faixa de domínio junto à fronteira. Manter o terreno visível sob a cor. Dar a cada peça de **1, 5 ou 10** uma base de um, dois ou três níveis e valor gravado. Um único contador mostra o total por território.

## 3. Leitura da partida

- **Escala** — Georgia em títulos de 24 e 32 px. Arial em controles e corpo de 16 px, apoio de 14 px e contadores de 18 px em negrito. Espaços de 4, 8, 12, 16, 24 e 32 px. Ícones de 24 px, com área interativa mínima de 44 × 44 px.
- **Entrada** — Destacar Continuar quando houver partida salva. Exibir Jogar solo, Criar sala e Entrar com código. Na sala, mostrar quatro lugares, dificuldade dos bots, opção de navios e convite com código, cópia do link e confirmação.
- **Turno** — No topo, dono, rodada, fase e saldo. Reforçar → Atacar → Remanejar. Indicar o bloqueio de ataque na primeira rodada. Separar reforços livres dos regionais. Exibir Acelerar durante a vez dos bots.
- **Território** — Ao selecionar, abrir nome, dono, total e vizinhos disponíveis. Origem com anel duplo, destino permitido com cantos marcados, destino indisponível com motivo escrito. Antes de confirmar, exibir origem, destino e quantidade. Uma ação principal por vez.
- **Telas** — No computador, painel lateral recolhível de 320 px. No tablet e celular, gaveta inferior em retrato e lateral em paisagem. Reenquadrar a seleção para ficar visível. Girar e ampliar por gestos ou botões. Oferecer vista superior e lista pesquisável de territórios.

## 4. Cartas e resolução

Cartas verticais em proporção 5∶7, nome completo no alto, ilustração central e regra legível no rodapé. Reservar um canto para o símbolo da troca. Manter os **14 símbolos de cada tipo** previstos no mapa, mais dois coringas. Exibir seleção por contorno duplo e marca de escolha. Ao marcar três, mostrar o valor da troca e os territórios com reforço adicional. Com cinco cartas, explicar a obrigatoriedade da troca.

Nas cartas de objetivo, usar ilustrações originais de lugares, estandartes ou cenas de corte. Revelar a condição de vitória apenas ao dono. Usar as fotos como referência de composição. Os efeitos escritos nas fotos não acrescentam poderes ao motor.

**Poses** — Em repouso, peso num pé e rosto voltado ao centro. Na marcha, dois passos com balanço curto. No confronto, aproximação, pausa de leitura dos dados e recuo. Na perda, a peça se inclina e desaparece sobre a base. Manter números visíveis durante toda a sequência. Mostrar dados de cada lado em ordem decrescente, com pares alinhados e indicação de empate favorável à defesa. O motor decide o resultado.

**Mar** — Preservar as 13 ligações marítimas atuais. Rotas em traço interrompido, portos aprovados com anel e âncora. Com a opção naval ativa, mostrar vela do dono, emblema e carga. O casco segue a curva com esteira curta. Reservar custo, capacidade, deslocamento e perdas para a regra naval aprovada. Não presumir que todo litoral seja porto.

## 5. Critérios para aprovação

1. Reconhecer jogador, fase, origem, destino e total sem depender da cor. Conferir com simulação de daltonismo e em tons de cinza.
2. Garantir contraste mínimo de 4,5∶1 no texto comum e 3∶1 nos controles e indicadores. Foco com anel duplo claro e escuro. Tab percorre grupos, setas mudam a opção, Enter confirma e Esc retorna. Anunciar fase, totais e resultado em texto.
3. Com movimento reduzido, congelar ondas, remover deslocamentos de câmera e mostrar o resultado direto. Permitir mudo e volume. Toda informação sonora tem equivalente visual.
4. Conferir 390 × 844, 820 × 1180, 1280 e 1920 px, incluindo rotação nos dispositivos móveis. Validar no aparelho o toque nos arquipélagos.
5. Planejar vegetação em instâncias, sombras pintadas e materiais compartilhados. Medir 60 FPS nos aparelhos pedidos, menos de 150 chamadas de desenho no celular, 300 mil triângulos como limite superior exclusivo, texturas abaixo de 150 MB e pacote inicial abaixo de 15 MB. Medir abertura jogável em menos de 5 s no 4G.

**Referências locais** — `docs/referencias/mapa-narnia-original.webp`, `cartas-territorio.jpg`, `cartas-herois.jpg`, `docs/MAP_DATA.md` e `packages/shared/src/engine/rules-config.ts`. Partes consultadas da design-skills incluem visual-hierarchy e accessibility-audit. O Affinity está instalado no computador. Estas propostas foram feitas sem usar o Affinity e sem conexão ao Figma. A escolha da direção e das facções precede a arte final.


## 6. A mesa e os três enquadramentos

As imagens do Monopoly Online enviadas por Paulo orientam o ponto de vista. O tabuleiro preserva a geografia do projeto. Os detalhes abaixo são propostas para avaliar em cena.

- **Abertura** — Câmera em perspectiva inclinada a 45° acima da mesa. Deixar visíveis a borda da maquete, os dados e os versos dos baralhos, com o ambiente doméstico desfocado. Não mostrar a frente das cartas privadas na mesa compartilhada.
- **Jogada** — Aproximar o mapa e deixar o contexto da sala fora do quadro. Na vista de estratégia, usar projeção ortográfica. Ajustar o ângulo entre 50° e 90° para afastar as torres das rotas e dos marcadores. Fixar os totais de tropas na tela.
- **Batalha** — Oferecer câmera baixa opcional a 15° sobre a mesa. Preparar o enquadramento antes do primeiro confronto, conservar a orientação entre ataques consecutivos e voltar ao recorte anterior quando a seleção terminar. Se faltar espaço, manter a câmera de estratégia. Dados, perdas e ocupação vêm do motor. O defensor pode se recompor e o atacante recuar mesmo quando ambos sofrem perdas.
- **Rotas marítimas** — No repouso, ondas pequenas e velas oscilando. Um bloqueio deixa o navio na ponta da rota. Mostrar a ida e a volta do transporte com um rastro curto. Uma derrota por 3 a 0 recebe indicação diferente do retorno à reserva.

As pranchas são conceitos estáticos gerados com ImageGen. Variam a quantidade e a posição das peças. A geografia ilustrada, os símbolos e as faces dos dados ainda serão conferidos contra o motor e a identidade aprovada. Não são capturas de um protótipo 3D.

## 7. Identificação e sigilo

Ancorar o brasão e o total de tropas acima de cada grupo. Manter os marcadores voltados para a câmera. Afastar rótulos sobrepostos e priorizar o selecionado. Em vista distante, recolher o nome e preservar número e símbolo. Repetir o brasão na bandeira de cada mastro e na área da frota. No protótipo visual, os navios decorativos da ilustração recebem uma sobreposição indicativa. Na cena final, a bandeira será parte da peça.

Durante a partida, exibir publicamente apenas o verso e a contagem de cartas de cada adversário. Oferecer Minhas cartas e Meu objetivo em painel individual, fechado por padrão. Fechar ao perder foco, esconder a aba ou alternar de cadeira. Na modalidade local compartilhada, interpor uma tela de passagem antes de cada jogador ver sua mão. Não exibir objetivos na mesa compartilhada. O objetivo do vencedor pode aparecer apenas no encerramento, como previsto no motor.

## Leitura da maquete

A vista Territórios usa uma linha clara sobre uma base escura para separar neve, água, mata e areia. As placas têm fundo escuro e texto marfim. Selecionar um nome destaca seus vizinhos. A lista alfabética e o zoom ajudam a navegar em telas pequenas. Ver tropas devolve o espaço aos brasões e quantidades.

As três cartas de exemplo usam recortes da mesma arte. Na versão 3D, gerar a frente de cada carta a partir da malha e dos materiais do território, preservando o ângulo, os marcos e a iluminação. Desativar tropas, bandeiras de posse e contadores na captura para evitar informação desatualizada.
