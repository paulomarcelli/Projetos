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

Os testes usam estados controlados, Chromium emulado e persistência simulada para o servidor. Não cobrem aparelhos físicos nem avaliação auditiva. A publicação anterior não foi substituída.

## Capturas

[Mapa](capturas/01-mapa.png) · [Repouso](capturas/02-repouso.png) · [Dados](capturas/03-dados.png) · [Vitória](capturas/04-vitoria.png) · [Derrota](capturas/05-derrota.png) · [Mar](capturas/06-mar.png) · [Naufrágio](capturas/07-naufragio.png) · [Celular](capturas/repouso-390.png)

## Celular e tablet

Execute `python3 testes/responsivo.py` após o build. O teste usa toque emulado no Chromium e alterna entre 320×568, 390×844, 844×390, 768×1024, 1024×768, 820×1180, 1180×820 e 1280×720. Foram conferidos o zoom, a largura do mapa, a abertura das duas arenas e a visibilidade dos botões com a faixa de resultado e as opções de ocupação. A altura final da batalha em 1280×720 foi ajustada e testada novamente. O teste de toque no arquivo autônomo também passou.

## Telas de dezembro de 2026

Os cinco testes de navegador e o do motor passaram depois da reforma das telas. Também foram conferidos no HTML autônomo: mesa sem rolagem em 1101×700, 1280×720, 1440×900 e 1920×1080, zoom no cursor, arrasto sem reforçar por engano, tela de vitória depois de uma conquista real e uma rodada completa contra dois bots.

A batalha mostra dados 3D, vermelhos no ataque e amarelos na defesa, que rolam e param no resultado sorteado pelo motor. As esperas de `interface.py` cresceram para acompanhar a animação, e `repouso.py` passou a aceitar os dados parados antes da rolagem. O botão Invocações abre a janela das cartas, ainda vazia: elas entram na lista `invocacoes` de `partida.js`, e o efeito na batalha ainda precisa ser criado.

## Revisão de todas as telas

`testes/telas.cjs` (Playwright do Node.js) percorre oito tamanhos, de 360×640 a 1920×1080: guia, preparo, mesa, reforço, evento, batalha e vitória. Ele falha se um botão sair da tela, se uma janela não couber, se peças ou nomes do mapa se cobrirem, se a casa lutar com o soldado errado ou se o derrotado voltar a aparecer. `test.mjs` confere o reforço mínimo e o bônus das regiões. Os testes em Python não foram executados nesta revisão.

## Online de 2 a 6 pessoas

`test.mjs` usa um banco SQLite em memória e um relógio simulado: sala, casas repetidas, sétima pessoa recusada, segredo das cartas e dos objetivos, jogadas em série com 2, 3, 4, 5 e 6 pessoas, vez pulada em 60 segundos, saída em 10 minutos e duas jogadas ao mesmo tempo.

`testes/online.cjs` sobe o servidor e abre seis navegadores separados, um deles com tamanho de celular e outro de tablet: convite por link e por código, escolha de casa, reforço e ataque vistos por todos, recarga da página, reinício do servidor, clique durante uma consulta lenta, saída no meio e vitória. Batalha naval e fogo de dragão foram conferidos entre dois navegadores. Tudo rodou no mesmo computador: falta jogar pela internet, com aparelhos reais.
