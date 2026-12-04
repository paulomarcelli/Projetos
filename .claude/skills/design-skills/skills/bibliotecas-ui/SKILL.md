---
name: bibliotecas-ui
description: Catálogo das 10 bibliotecas de UI, motion e 3D para a web que a Sofia usa como repertório (React Bits, Magic UI, shadcn/ui, Animate UI, Motion Primitives, Origin UI/coss, Uiverse, Animata, Motion e Three.js). Diz para que serve cada uma, como trazer um componente para o projeto, a licença e qual sub-skill oficial ler. Use quando precisar de um componente pronto, um efeito, uma microinteração, um fundo animado ou uma cena 3D, ou para escolher entre essas bibliotecas.
---

# Bibliotecas de UI, motion e 3D

São 10 bibliotecas abertas, todas no GitHub. Quatro delas publicam uma skill oficial, que foi copiada para esta caixa de
ferramentas. Para essas, leia a skill oficial antes de usar (`skills/<nome>/SKILL.md`). Para as outras, a referência é
a documentação do site.

## Antes de usar qualquer uma

1. **Dependência nova só com autorização do Paulo.** Muitos componentes pedem pacotes (motion, gsap, three, ogl…).
   Confira o `package.json`: se o pacote não está lá, peça antes de instalar.
2. **Prefira copiar o código para o projeto** (modelo shadcn) a instalar um pacote inteiro. O código passa a ser do
   projeto, e você o adapta.
3. **Adapte aos tokens do projeto.** Troque cores, raios, fontes e durações pelas variáveis do Design System. Na Iris, os
   componentes shadcn já leem os tokens pela ponte `src/styles/shadcn.css`. Não traga cores novas.
4. **Movimento com propósito e com `prefers-reduced-motion`.** Antes de animar, leia `animate`. Para revisar, leia
   `review-animations`.
5. **Confira a licença** (tabela abaixo) e dê crédito quando a biblioteca pedir.

## As 10 bibliotecas

| # | Biblioteca | Para quê | Como trazer | Licença | Skill oficial |
|---|---|---|---|---|---|
| 1 | **React Bits** (reactbits.dev, DavidHDev/react-bits) | Efeitos visuais e texto cinético: split text, fundos animados (partículas, shaders, grades), cursores, cartões 3D. Cada componente tem quatro variantes: JS ou TS, CSS ou Tailwind. | `npx shadcn@latest add https://reactbits.dev/r/<Componente>-<LANG>-<STILO>`, jsrepo ou copiar da página. Tem servidor MCP. | MIT + Commons Clause | não (a doc para IA é `reactbits.dev/llms.txt`) |
| 2 | **Magic UI** (magicui.design) | Landing pages: bento grid, border beam, shimmer, meteoros, contadores de número. | Registro shadcn: `npx shadcn@latest add @magicui/<componente>` | MIT | **`magic-ui`** |
| 3 | **shadcn/ui** (ui.shadcn.com) | A base: componentes acessíveis e 100% editáveis (Radix ou Base UI + Tailwind), temas e registro de componentes. | `npx shadcn@latest add <componente>` | MIT | **`shadcn`** |
| 4 | **Animate UI** (animate-ui.com) | Componentes shadcn com animação (botões elásticos, switch, badge, menus, modais) e ícones animados. | Pacote `@animate-ui/react` ou o codemod `@animate-ui/cli` sobre componentes shadcn. | MIT + Commons Clause | **`animate-ui`** |
| 5 | **Motion Primitives** (motion-primitives.com) | Microinterações e transições: morphing dialog, text effect, revelações com física de mola. Projeto em beta. | Copiar da documentação (Motion + Tailwind). | MIT | não |
| 6 | **Origin UI, hoje coss UI** (coss.com/ui) | Centenas de inputs, selects, tabelas e partes de dashboard em Tailwind e React, sobre Base UI. | Registro coss (veja a skill). | MIT | **`coss`** e **`coss-particles`** |
| 7 | **Uiverse** (uiverse.io, uiverse-io/galaxy) | Mais de 3000 botões, cards, loaders e toggles em CSS puro ou Tailwind, feitos pela comunidade. | Copiar o HTML e o CSS do site. | MIT (crédito ao autor é bem-vindo) | não |
| 8 | **Animata** (animata.design) | Microanimações, marquees, cards 3D e flip cards para copiar e colar. | Copiar o código (Tailwind, Framer Motion opcional). | MIT | não |
| 9 | **Motion** (motion.dev, antigo Framer Motion) | O motor de animação: molas, gestos, layout, scroll e timelines. A Iris já usa (`motion`, com `LazyMotion` e `m`). | Pacote `motion`. | MIT | não para quem usa (para animar, leia `animate`, `motion-design` e `animation-performance`) |
| 10 | **Three.js** (threejs.org) | Cenas, shaders e câmera 3D no navegador (WebGL e WebGPU). | Pacote `three`. | MIT | não (a doc para IA é o `llms.txt` do repositório mrdoob/three.js). Para modelos 3D, veja `blender-threejs-export`. |

## Qual escolher

- **Componente de interface comum** (botão, diálogo, select, tabela, formulário): shadcn/ui, ou coss se o projeto usa
  Base UI.
- **O mesmo componente, com movimento:** Animate UI.
- **Seção de landing page** (bento, brilho de borda, números): Magic UI.
- **Texto ou fundo que chama atenção:** React Bits. Use com parcimônia, um destaque por página.
- **Microinteração pontual:** Motion Primitives ou Animata. Para escrever a animação do zero, use Motion.
- **Elemento só em CSS**, sem React: Uiverse.
- **3D de verdade:** Three.js.

Uma página não precisa de mais de uma ou duas dessas bibliotecas. Efeito demais vira poluição visual: antes de trazer
um efeito, pergunte o que ele explica ou orienta.

## Origem

Baixado em 04/12/2026 dos repositórios oficiais, a pedido do Paulo (vídeo "10 bibliotecas UI", @afcodehub):

| Sub-skill | Origem | Commit |
|---|---|---|
| `magic-ui` | github.com/magicuidesign/magicui, `skills/magic-ui` | 2ef6969 |
| `shadcn` | github.com/shadcn-ui/ui, `skills/shadcn` | 9c96bbc |
| `animate-ui` | github.com/imskyleen/animate-ui, `skills/animate-ui` | a878289 |
| `coss`, `coss-particles` | github.com/origin-space/originui, `apps/ui/skills` | 106c20b |

Cada pasta traz a licença original. Para atualizar, baixe de novo do mesmo caminho.
