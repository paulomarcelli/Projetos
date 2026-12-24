# 🍋 Paulo Marcelli · Edição Limão

[![Portfólio com piso xadrez amarelo e o nome em neon dentro de um limão](../../docs/capas/portfolio.webp)](https://paulomarcelli.github.io/Projetos/Projetos/Portfolio/)

[Abrir o portfólio](https://paulomarcelli.github.io/Projetos/Projetos/Portfolio/) · [Entrar no túnel 3D](https://paulomarcelli.github.io/Projetos/Projetos/Portfolio/?versao=tunel)

A página é montada como um comercial dos anos 80, em cinco planos:

| Plano | O que acontece |
|---|---|
| **Abertura** | o piso começa cinza, um limão de neon se desenha, o nome se escreve e a cor chega |
| **Sobre** | o computador com limões no balcão da cozinha |
| **No ar** | uma TV de tubo com seis projetos; trocar de canal passa por chuvisco e tela azul |
| **Outros canais** | os 13 projetos, com filtro |
| **Contato** | a cartela final repete a abertura |

O contador no canto trata a página como uma fita de 30 segundos: descer toca, subir rebobina. O botão ao lado desliga a textura VHS e lembra da escolha. Quem pede menos movimento no aparelho vê tudo parado.

As cores, as letras e as peças vêm do [Estilo Limão](../Estilo-Limao/), feito para ser usado em outros projetos. A referência é o comercial Lemon Pie, de Sabrina Carpenter, estudado no [guia Style 80s](../Starlet/docs/style-80s/). O computador é uma imagem gerada com IA.

O arquivo `src/entrada.js` abre esta edição por padrão e guarda a experiência em Three.js no parâmetro `?versao=tunel`. O visual novo usa `src/limao.js` e `src/limao.css`.

## Versão 3D · Seções

| Seção | O que mostra |
|---|---|
| **Túnel de trabalhos** | 78 telas dos projetos nas paredes de um corredor 3D; F.R.E.Y.A., Iris, LUNA MIND e KFKA saem da parede e viram case |
| **Sobre** | Quem eu sou, com notas na margem ligadas ao texto por fios que se desenham com o scroll |
| **Como um projeto nasce aqui** | Pergunta, estrutura, interface e publicação, numa tira de filme que desliza com o scroll |
| **Todos os projetos** | Índice com filtros (IA, sites, jogos, faculdade); a tela do projeto segue o cursor |
| **Contato** | E-mail, GitHub e LinkedIn |

O layout parte do modelo **Margem**, da biblioteca de prompts da Profitize, adaptado para os meus projetos: tema escuro, porque as telas deles são escuras, e o vermelho da F.R.E.Y.A. como acento.

## 🛠️ Como rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/, que o GitHub Pages publica
```

## 📁 Estrutura

```text
Portfolio/
├── index.html
├── public/trabalhos/     as telas dos projetos (WebP)
└── src/
    ├── styles/           tokens.css (cores, fontes, tamanhos) e base.css
    ├── sections/         uma seção por arquivo (HTML + CSS)
    ├── motion/           o túnel (cena.js), a linha do tempo (percurso.js) e as animações
    ├── data/             os cases, o índice e as peças do túnel
    └── brand/            a assinatura "paulo marcelli"
```

Respeita `prefers-reduced-motion`: sem scroll suave, sem cursor e sem animações de entrada; o túnel continua respondendo ao scroll.
