# Regra naval proposta para o War-Narnia

Versão para decisão do Paulo • 15/12/2026 • Sem implementação

## O que foi possível verificar

Consultei as páginas 7 e 8 de *WAR Vikings — Regras Avançadas* em duas reproduções do mesmo manual, no [Passei Direto](https://www.passeidireto.com/arquivo/150067579/war-vikings-regras-avancadas) e no [Scribd](https://pt.scribd.com/document/688027462/WAR-Vikings-Regras-Avancadas). São cópias de terceiros, com falhas na transcrição. Não encontrei uma edição hospedada pela Grow. A [Ludopedia](https://ludopedia.com.br/jogo/war-vikings) também lista o manual avançado.

O manual registra cinco embarcações por jogador, uma vaga por porto e bloqueio da rota defendida. A construção consome um exército do Valhalla. O duelo usa três dados por lado. O vencedor retorna à origem. O derrotado volta à reserva, salvo derrota por 3 a 0, que o retira da partida. A conquista terrestre permite converter os barcos do antigo dono se houver peças disponíveis.

Não confirmei no manual uma lotação de tropas, uma distância de transporte nem um custo em reforços comuns. Também não encontrei regra expressa para o destino dos demais barcos após conquista por outra rota marítima. As decisões abaixo resolvem essas lacunas para este mapa. Os valores ainda precisam de partidas de teste.

## Opção e mapa

O anfitrião ou a pessoa no solo escolhe **Navios** antes de iniciar. A opção começa desligada e fica fixa durante a partida. Uma partida salva sem esse campo mantém as regras anteriores. Desligada, a opção preserva a passagem normal pelas 13 conexões marítimas. Ligada, aplica as regras seguintes. As fronteiras terrestres permanecem iguais.

Cada ponta de uma rota marcada com âncora é um porto distinto. Há 26 portos em 12 territórios. Cada porto comporta um navio, que protege apenas aquela entrada. Galma, por exemplo, tem cinco entradas independentes. Um território litorâneo sem rota não permite construção.

| Rota | Pontas, nos dois sentidos |
|---|---|
| 1 | Ilhas Solitárias ↔ Felimath |
| 2 | Ilhas Solitárias ↔ Avra |
| 3 | Felimath ↔ Doorn |
| 4 | Avra ↔ Galma |
| 5 | Doorn ↔ Galma |
| 6 | Doorn ↔ Terebintia |
| 7 | Galma ↔ Terebintia |
| 8 | Galma ↔ Ilha Oriental |
| 9 | Terebintia ↔ Ilha Oriental |
| 10 | Baía dos Exilados ↔ Tashbaan |
| 11 | Fortaleza da Fronteira ↔ Avra |
| 12 | Campo Real ↔ Galma |
| 13 | Cidade Murada ↔ Ilha Oriental |

Fonte das rotas conferida em `packages/shared/src/map/narnia.ts`, nas 13 ligações do tipo `sea`. A numeração serve para leitura e desempate. O mapa do motor continua sendo a fonte das conexões.

## Turno com navios

1. **Reforçar.** Todos começam com cinco navios na reserva e nenhum no mapa. Depois das trocas obrigatórias, o jogador pode gastar dois reforços livres por navio, antes de encerrar o reforço. Pode construir vários, um por porto próprio vazio, até esgotar peças ou reforços livres. Reforços comuns e de trocas entram no saldo livre. Bônus regionais, bônus diretos de cartas e tropas já posicionadas ficam fora. A construção não remove guarnição. Na primeira rodada só se reforça e constrói.
2. **Disputar a rota.** A partir da segunda rodada, na fase de ataque, um porto inimigo com navio bloqueia o ataque terrestre por essa ligação. Para desbloquear, o atacante precisa de navio na ponta oposta. Pode duelar mesmo com uma única tropa em terra. Cada navio pode iniciar um duelo ou fazer um transporte por turno próprio, inclusive no turno de construção. Defender é automático, não consome a ação e continua possível após agir. Não há carga no duelo.
3. **Resolver o duelo.** O motor sorteia três dados de seis faces para cada lado, ordena cada trio do maior ao menor e compara os pares. Empates favorecem a defesa. Quem ganha pelo menos dois pares mantém o navio no porto original. Por 2 a 1, o perdedor volta à reserva e exige nova construção. Por 3 a 0, a peça sai da partida. A rota não muda de dono e a guarnição não sofre perdas. Se o atacante perder, o bloqueio continua. Se vencer, pode atacar pelo caminho liberado imediatamente.
4. **Atacar um porto livre.** Um ataque por uma entrada sem navio segue o motor terrestre, mesmo sem barco próprio. Isso mantém as ilhas alcançáveis quando a frota acaba. A origem conserva uma tropa. Cada rodada usa até três dados de cada lado, conforme as tropas disponíveis. São permitidos novos ataques enquanto válidos. Na conquista, deslocam-se de uma a três tropas, respeitando a guarnição mínima. O navio de origem fica onde estava. Uma entrada bloqueada não protege as demais nem impede ataque por terra.
5. **Resolver a troca de dono.** Em qualquer conquista, terrestre ou marítima, cada navio do antigo dono no território retorna à reserva dele. O vencedor coloca uma peça da própria reserva naquele porto sem custo, em ordem crescente das rotas. Se faltar peça, o porto fica vazio. Navios convertidos defendem imediatamente e só podem agir no próximo turno do vencedor. Nunca se recupera uma peça destruída. Aplique a eliminação e verifique a vitória antes de aceitar outra ação.
6. **Remanejar.** Entre dois territórios próprios com rota marítima, o transporte exige navio disponível na ponta de partida. Leva de uma a três tropas por uma única rota. A origem mantém pelo menos uma tropa. O navio desembarca as tropas e retorna à origem na mesma ação, mesmo com navio amigo na outra ponta. Só há uma viagem por navio por turno e não há viagem vazia, carga persistente ou mudança livre de porto. Aplique o limite de um remanejamento por tropa também nos trajetos combinados com terra. Não permita reembarque de tropas recém-remanejadas.

O transporte entre portos próprios é uma adaptação. A passagem ofensiva por uma entrada livre continua possível mesmo sem navio para evitar que a perda definitiva da frota impeça conquistar ilhas. Uma frota inimiga pode, porém, fechar todas as entradas de uma ilha. Para evitar um bloqueio permanente, se o jogador **não tiver nenhum navio no mapa nem na reserva**, ele pode, na fase de ataque, gastar a ação de ataque daquela rota para desafiar o bloqueio com um dado contra um dado. Exige pelo menos duas tropas na origem e permite uma tentativa por rota por turno. Se o atacante vencer, o navio defensor volta à reserva e o ataque comum fica liberado. Se perder ou empatar, perde uma tropa e o bloqueio continua. Essa exceção é exclusiva desta proposta.

**Frota presa em outra costa.** Antes de construir, o jogador pode recolher à reserva qualquer navio próprio. Não recebe reforços de volta. Recolocar a peça custa os dois reforços normais. Uma peça recolhida continua disponível na reserva e não libera a exceção de frota destruída.

## Cartas, objetivos e automação

- Apenas a conquista de território conta para a compra de uma carta no fim do turno, no máximo uma. Duelo, desbloqueio e transporte não dão cartas. Os navios não contam como tropas, territórios ou regiões.
- A perda do último território elimina o jogador. O conquistador recebe as cartas dele. A perda da frota sozinha não elimina. O motor mantém as trocas obrigatórias, a conversão de objetivos de cor e a vitória imediata pelas regras da partida.
- Os bots recebem a mesma visão do jogador. Podem considerar frota e portos públicos, tropas visíveis, cartas e objetivo próprios. Não consultam mãos, objetivos ou sorteios futuros de terceiros. Os três níveis obedecem aos mesmos custos, limites e bloqueios.
- Solo e sala usam a mesma regra em `packages/shared`. A sala valida tudo no servidor. O salvamento guarda a opção, as peças por porto, a reserva, as perdas permanentes, as ações usadas e as tropas ainda aptas a remanejar. Reconectar, acelerar ou trocar o jogador por bot não renova ações. Os dados exibem o resultado do motor.

## Verificação antes da entrega

Testar o modo desligado e a leitura de partidas antigas. Com navios, cobrir as 13 rotas nos dois sentidos, bloqueios independentes, primeira rodada, saldo insuficiente, bônus vinculados, empates, placares 2 a 1 e 3 a 0, conquista com reserva parcial, transporte após duelo, remanejamento repetido e retomada de partida. Conferir que a soma de reserva, navios em jogo e perdas permanentes permanece cinco por jogador ativo. Simular partidas com bots, inclusive a perda de toda a frota e uma ilha totalmente bloqueada.
