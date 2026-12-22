# Westeros · Conselho das Seis Casas

## Abrir no navegador

Execute na pasta Projetos/War-Westeros com Node.js 22+ e Python 3.

```sh
node build.mjs
python3 offline.py
```

Abra **dist/Westeros.html** no navegador. O HTML contém imagens e motor local. O arquivo de origem index.html depende da montagem feita em build.mjs. A trilha original é criada por síntese no navegador.

Para servir a interface, use `python3 -m http.server 8080 --directory dist/client` e abra http://localhost:8080. O servidor estático não atende salas. Para salas, o Worker de dist/server/index.js requer a base D1 com binding DB e a migração em drizzle, além dos recursos estáticos de dist/client. Nenhuma credencial é incluída.

## Telas

O visual dos menus, da mesa e das janelas fica em `telas.css`, que a montagem coloca por último na página. No computador a mesa cabe em uma tela: casas à esquerda, mapa ao centro, conselho à direita e cartas na barra de baixo. A roda do mouse aproxima o mapa no ponto do cursor e arrastar move. No celular e no tablet a ordem é fase, mapa, ações, cartas e painéis.

## Jogar

Escolha Jogar offline e configure os participantes. Toque em território aliado para reforçar. Selecione uma origem e um destino destacado. Use Remanejar para mover uma unidade por clique. Para sair da seleção, toque outra vez na origem. Remanejar encerra os ataques daquele turno.

Cada baixa rende uma alma, até seis. Comprar permite construir por uma alma em porto próprio, um navio por porto, com cinco vagas por casa incluindo perdas definitivas. Uma vitória naval por maioria recolhe o navio adversário, uma vitória unânime o afunda. A frota esgotada pode romper o bloqueio uma vez por porto e turno. O transporte consome uma unidade por toque, até três por porto. As cartas podem mudar essas regras. O evento de empate naval favorece o ataque e a névoa inverte a comparação. Em terra o empate sempre favorece a defesa.

## Verificações

Depois de gerar os arquivos, execute os comandos abaixo. Para os testes de navegador, instale o módulo Python playwright e o Chromium em /usr/bin/chromium.

```sh
node test.mjs
python3 testes/interface.py
python3 testes/repouso.py
python3 testes/extra.py
python3 testes/toque.py
```

[Comparação com Nárnia](docs/COMPARACAO-NARNIA.md) · [Resultados](docs/TESTES.md)
