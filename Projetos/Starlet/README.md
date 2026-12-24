# Starlet 0.8 🍋

Crie uma retrospectiva musical com estética de TV dos anos 80 e exporte um Story de 1080 × 1920. Combine oito modelos com as paletas Disco, Limão, Fita e Original.

[Baixar para Android 10+](https://github.com/paulomarcelli/Projetos/raw/refs/heads/main/Projetos/Starlet/baixar/Starlet-08.apk) · [Baixar para Windows x64](https://github.com/paulomarcelli/Projetos/raw/refs/heads/main/Projetos/Starlet/baixar/Starlet-08.exe) · [Verificar SHA-256](baixar/SHA256SUMS)

![Recibo, Ingresso, Rádio FM e VHS](docs/previas/Starlet-08-Estilos.jpg)

## Criar um Story

1. Entre com o Spotify, importe uma captura de tela ou preencha o ranking à mão. O reconhecimento de texto roda no dispositivo.
2. Escolha músicas, artistas ou álbuns no editor. Para semanas ou meses exatos e contagens, use uma captura ou edite os campos. O Spotify fornece músicas e artistas em períodos aproximados de quatro semanas, seis meses ou um ano. O modo de desenvolvimento limita o acesso às contas autorizadas. Consulte o [guia do Spotify](Spotify.md).
3. Escolha Vinil, Cassete, Walkman, CD, Recibo, Ingresso, Rádio FM ou VHS. No celular, deslize pelas miniaturas. Ajuste a textura e a assinatura. A paleta Original remove a moldura de TV.
4. Confira a prévia e salve o PNG ou compartilhe pelo Android. O Recibo soma reproduções quando todos os itens têm contagem. Nos outros casos, mostra a quantidade de itens. Os códigos de barras e a frequência da rádio são ilustrativos.

![Editor do Starlet](docs/previas/Starlet-08-Editor.png)

[Interface no celular](docs/previas/Starlet-08-Mobile.png) · [Exemplos em resolução original](docs/previas)

## Style 80s

| Disco | Limão | Fita |
|:---:|:---:|:---:|
| [![Disco](docs/style-80s/planos/disco-04-q168.jpg)](docs/style-80s/planos/disco-04-q168.jpg) | [![Limão](docs/style-80s/planos/limao-05-q224.jpg)](docs/style-80s/planos/limao-05-q224.jpg) | [![Fita](docs/style-80s/planos/fita-04-q080.jpg)](docs/style-80s/planos/fita-04-q080.jpg) |

[Explorar a galeria](docs/style-80s/README.md) · [Ver os 2.523 quadros](docs/style-80s/quadros/README.md)

O [guia de estilo](docs/style-80s/style%2080s.md) e os [dados em JSON](docs/style-80s/style%2080s.json) documentam a tipografia, as cores, a luz e o efeito de tubo. A [pasta completa](docs/style-80s/) inclui as molduras, os planos, as folhas de quadros e os estudos visuais do pacote original. O material de referência é separado do aplicativo.

## Código e compilação

O editor está em `web/`. O arquivo `editions.js` desenha os quatro modelos novos. O Android usa `Main.java`, o manifesto e os recursos em `res/`. O Windows abre o editor no navegador e usa um servidor local em 127.0.0.1. O processo encerra depois de 15 minutos de inatividade. O rascunho fica em `%APPDATA%/Starlet/draft.json` no Windows ou no armazenamento local do aplicativo no Android.

### Windows

Com Go 1.23, execute na pasta Starlet

```sh
GO111MODULE=off GOOS=windows GOARCH=amd64 go build -ldflags="-s -w -H windowsgui" -o Starlet.exe .
```

O recurso do ícone já está incluído. Para regenerá-lo, use `rsrc -arch amd64 -ico web/favicon.ico -o icon_windows_amd64.syso` com github.com/akavel/rsrc v0.10.2.

### Android

Use Java 21, Python 3, Android Build Tools 34 em `$TOOLS/android-14`, o android.jar da API 34 em `$TOOLS/android-34` e ECJ 3.38 em `$TOOLS/ecj.jar`. Defina TOOLS como caminho absoluto fora do repositório e STOREPASS como senha para sua chave local. O build cria uma chave de teste se necessário. Uma assinatura diferente impede atualizar a instalação existente.

```sh
mkdir -p ../shared
bash build.sh
```

### Testes

Em Linux com Python, Pillow, Playwright e Chromium em `/usr/bin/chromium`, execute

```sh
mkdir -p ../shared
go build -o /tmp/star-test main.go
python test-styles.py
python test-spotify.py
python test.py
```

Os testes usam respostas simuladas do Spotify. Os testes visuais gravam exemplos em `../shared`.

### Recursos locais

Tesseract.js 5.1.1 e modelo de português best_int para OCR. Fontes Allura, Bodoni Moda e DM Sans. Consulte as licenças em [web](web/).
