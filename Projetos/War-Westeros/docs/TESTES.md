# Testes da adaptação de Westeros

| Execução | Resultado observado |
|---|---|
| Motor em Node.js | Passou. Seis participantes, 180 turnos, controle de vez, almas, cartas, comércio, bloqueio, maioria, empate, naufrágio, transporte e ruptura. |
| Interface no Chromium | Passou. Dez cliques colocaram dez unidades, sem janela. Dez movimentos mantiveram uma na origem e nenhuma unidade recebida pôde andar novamente. Alvos SVG conferidos com a vizinhança e rota marítima tracejada. |
| Duelo terrestre | Passou. Clique duplo gerou um golpe. Dados 6, 4, 2 contra 5, 4, 1. O empate em 4 favoreceu a defesa. Sem faixa no meio da batalha. Vitória, ocupação com três e derrota em cenários controlados. |
| Naval | Passou. Clique duplo, três pares e um naufrágio. Perspectivas de vitória e derrota dos dois lados verificadas também na função de apresentação. |
| Repouso | Passou. 30 segundos reais para cada uma de três duplas e mais 30 no mar. Contadores, dados e tropas inalterados. |
| Opções e recuperação | Passou. Duas entradas de volume, redução de movimento, retomada local, falha provocada no atlas e nova tentativa bem-sucedida. |
| Tamanhos e toques | Passou. Chromium em 1280×720, 1920×1080 e 390×844. Dez toques no HTML autônomo. Dez requisições em fila com atraso simulado. |

Os testes usam estados controlados, Chromium emulado e persistência simulada para o servidor. Não cobrem aparelhos físicos, uma partida online inteira nem avaliação auditiva. A publicação anterior não foi substituída.

## Capturas

[Mapa](capturas/01-mapa.png) · [Repouso](capturas/02-repouso.png) · [Dados](capturas/03-dados.png) · [Vitória](capturas/04-vitoria.png) · [Derrota](capturas/05-derrota.png) · [Mar](capturas/06-mar.png) · [Naufrágio](capturas/07-naufragio.png) · [Celular](capturas/repouso-390.png)
