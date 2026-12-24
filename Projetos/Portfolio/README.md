# 🍋 Paulo Marcelli · Edição Limão

[![Portfólio em amarelo-limão e vermelho-cereja](../../docs/capas/portfolio.webp)](https://paulomarcelli.github.io/Projetos/Projetos/Portfolio/)

[Abrir o portfólio](https://paulomarcelli.github.io/Projetos/Projetos/Portfolio/) · [Entrar no túnel 3D](https://paulomarcelli.github.io/Projetos/Projetos/Portfolio/?versao=tunel)

A abertura combina uma fotografia de estúdio gerada com IA, letreiros de época e textura VHS. Selecione um dos seis canais na TV ou filtre os 13 projetos no catálogo. A moldura de tubo vem do [guia Style 80s](../Starlet/docs/style-80s/). O site acompanha a preferência do dispositivo por movimento reduzido.

O arquivo `src/entrada.js` carrega a edição Limão por padrão e preserva a experiência em Three.js no parâmetro `?versao=tunel`. O novo visual usa `src/limao.js` e `src/limao.css`. Os recursos locais e as licenças de Fraunces, DM Sans e Allura estão em `public/limao/`.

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
