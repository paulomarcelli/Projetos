# Westeros · Conselho das Seis Casas

## Abrir no navegador

Execute na pasta Projetos/War-Westeros com Node.js 22+ e Python 3.

```sh
node build.mjs
python3 offline.py
```

Abra **dist/Westeros.html** no navegador. O HTML contém imagens e motor local. O arquivo de origem index.html depende da montagem feita em build.mjs. A trilha original é criada por síntese no navegador.

## Jogar online

```sh
node build.mjs
node servidor.mjs
```

O servidor abre em http://localhost:3000 e usa só o que vem no Node.js 22.13 ou mais novo. As salas ficam em `dados/salas.sqlite` e sobrevivem a um reinício. `PORT` muda a porta e `WAR_DADOS` muda a pasta das salas. Pessoas na mesma rede entram pelo endereço do computador. Para jogar pela internet, o servidor precisa estar hospedado em um endereço público, de preferência com HTTPS. O passo a passo do Render está em [Hospedagem](docs/HOSPEDAGEM.md).

1. Quem abre a sala digita o nome e recebe um código de 5 caracteres e um link.
2. Os outros entram pelo link ou digitando o código, até 6 pessoas.
3. Na sala de espera cada um escolhe a casa e, se quiser, o comandante. Quem abriu a sala inicia, com 2 pessoas ou mais.
4. Os 36 territórios e a ordem dos turnos são sorteados entre quem entrou.

Recarregar a página volta para a mesma partida, no mesmo navegador. Quem cai perde a vez depois de 60 segundos e sai da partida depois de 10 minutos. Quem sai deixa as terras no mapa. Se todos caírem, a partida espera, e uma sala parada por 24 horas é apagada quando alguém abre outra.

O mesmo motor também roda como Worker: `dist/server/index.js` com uma base D1 no binding `DB`, as migrações de `drizzle` e os arquivos de `dist/client`. O arquivo `dist/Westeros.html` é só para jogar offline.

## Telas

O visual dos menus, da mesa e das janelas fica em `telas.css`, que a montagem coloca por último na página. No computador a mesa cabe em uma tela: casas à esquerda, mapa ao centro, conselho à direita e cartas na barra de baixo. A roda do mouse aproxima o mapa no ponto do cursor e arrastar move. No celular e no tablet a ordem é fase, mapa, ações, cartas e painéis.

## Jogar

Escolha Jogar offline e configure os participantes. Como jogar, no menu, resume o turno. Cada turno rende uma tropa a cada dois territórios, no mínimo três, e mais o bônus de cada região completa. Toque em território aliado para reforçar, ou coloque o restante de uma vez pelo botão da barra. Selecione uma origem e um destino destacado. Use Remanejar para mover uma unidade por clique. Para sair da seleção, toque outra vez na origem. Remanejar encerra os ataques daquele turno.

O fogo de dragão fica disponível na 5ª rodada. Ataques entre bots aparecem no mapa e na barra, sem abrir a batalha.

Cada baixa rende uma alma, até seis. Comprar permite construir por uma alma em porto próprio, um navio por porto, com cinco vagas por casa incluindo perdas definitivas. Uma vitória naval por maioria recolhe o navio adversário, uma vitória unânime o afunda. A frota esgotada pode romper o bloqueio uma vez por porto e turno. O transporte consome uma unidade por toque, até três por porto. Uma carta de evento sai a cada troca de cartas e a cada 3 rodadas (3, 6, 9...) e vale por uma volta na mesa. As cartas podem mudar essas regras. O evento de empate naval favorece o ataque e a névoa inverte a comparação. Em terra o empate sempre favorece a defesa.

## Verificações

Depois de gerar os arquivos, execute os comandos abaixo. Para os testes de navegador, instale o módulo Python playwright e o Chromium em /usr/bin/chromium. O teste online usa o playwright do Node.js.

```sh
node test.mjs
python3 testes/interface.py
python3 testes/repouso.py
python3 testes/extra.py
python3 testes/toque.py
node testes/online.cjs
node testes/telas.cjs
```

[Comparação com Nárnia](docs/COMPARACAO-NARNIA.md) · [Resultados](docs/TESTES.md)
