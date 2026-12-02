---
name: "criar-sites-com-ia"
description: Fluxo completo para criar sites com IA — briefing/PRD, protótipo de telas (Google Stitch ou similar), referências visuais, geração do código com Claude Code no VS Code (ou Framer), SEO, revisão de segurança e publicação. Use esta skill sempre que o usuário quiser criar, planejar, prototipar ou publicar um site, landing page, portfólio ou site vitrine com ajuda de IA, mesmo que ele não cite o fluxo, o Stitch ou o Claude Code — por exemplo "quero fazer um site", "monta uma landing page", "me ajuda a criar meu portfólio", "como eu faço um site com o Claude".
---

# Criar sites com IA

Fluxo em 6 etapas para sair de uma ideia e chegar a um site publicado, usando IA em cada etapa. A ordem importa: cada etapa produz o material de entrada da próxima. Pular o briefing gera telas genéricas; pular referência gera visual "cara de IA"; pular SEO e segurança é onde a maioria erra.

Conduza o usuário **uma etapa por vez**. Ao fim de cada etapa, entregue o artefato dela, diga qual é o próximo passo e espere ele confirmar antes de avançar. Escreva sempre em português, a menos que o usuário use outro idioma.

## Etapa 1 — Briefing e PRD

Objetivo: transformar a ideia solta em um documento claro que qualquer ferramenta (Stitch, Claude Code, Framer) consiga seguir.

1. Entreviste o usuário com poucas perguntas por vez (no máximo 3). Cubra:
   - **Propósito:** pra que serve o site, quem é o público, qual ação o visitante deve tomar (comprar, contatar, ver projetos).
   - **Diferencial:** o que diferencia esse site/negócio dos outros.
   - **Estrutura:** quais telas/seções vão existir (home, sobre, projetos, contato…).
   - **Visual:** cores, fontes, estilo (minimalista, retrô, corporativo…), sites de que ele gosta.
   - **Tipo de site:** vitrine (estático, só apresenta) ou aplicação (login, banco de dados, formulários que salvam dados). Isso muda muito as etapas 5 e 6.
2. Preencha o modelo em `assets/prd-template.md` com as respostas. Não invente informações que o usuário não deu: marque como `[a definir]` e pergunte.
3. Entregue o PRD e peça confirmação.

## Etapa 2 — Referências visuais

É aqui que a maioria erra: sem referência, a IA gera um visual genérico.

- Peça ao usuário 2 a 4 referências: prints de sites, pins do Pinterest, Dribbble, ou links. Pergunte o que ele gosta em cada uma (cor, layout, tipografia, animação).
- Resuma as referências em uma seção "Referências" do PRD, descrevendo o que aproveitar de cada uma — não copie marcas, logos ou conteúdo protegido, só o estilo.
- Se o usuário tiver uma skill de design instalada (por exemplo a UI UX Pro Max, do GitHub), sugira usá-la para refinar paleta, tipografia e componentes.

## Etapa 3 — Protótipo das telas

Gere um **prompt pronto para colar no Google Stitch** (ou outra ferramenta de UI que o usuário use), baseado no PRD + referências. O prompt deve descrever cada tela, a paleta, as fontes, o estilo e o público. Formato:

```
Crie [N] telas para um site de [tipo/propósito] voltado a [público].
Estilo: [estilo]. Paleta: [cores com hex]. Fontes: [títulos] / [texto].
Tela 1 — [nome]: [seções e conteúdo]
Tela 2 — [nome]: [...]
Referências de estilo: [descrição do que aproveitar]
```

Oriente o usuário a:
1. Colar no Stitch, gerar as telas e pedir ajustes até ficar bom.
2. Exportar/baixar as telas em `.zip`.

Se ele não quiser usar o Stitch, pule para a Etapa 4 usando só o PRD.

## Etapa 4 — Gerar o site

Há dois caminhos; pergunte qual o usuário prefere.

### Caminho A — VS Code + Claude Code (mais controle)

1. Monte a estrutura de pastas do projeto:
   ```
   meu-site/
   ├── CLAUDE.md          → contexto do projeto (gerar a partir do PRD)
   ├── docs/prd.md        → o PRD da etapa 1
   ├── prototipo/         → o .zip do Stitch, já extraído
   └── (o código do site será gerado aqui)
   ```
2. Gere o `CLAUDE.md` curto (menos de 200 linhas): objetivo do site, stack escolhida, estrutura de pastas, convenções de código e **limites** (o que nunca alterar, nunca colocar chaves de API no código).
3. Entregue o prompt para o Claude Code, por exemplo:
   > Leia o CLAUDE.md, o docs/prd.md e as telas em prototipo/. Gere o site fiel ao protótipo, responsivo, com HTML semântico. Comece pela home, me mostre, e só depois faça as outras páginas.
4. Para sites vitrine, prefira stack simples (HTML + CSS + JS, ou um framework leve). Não adicione backend se o site não precisa.

**Modo aprendizado:** se o usuário disser que está aprendendo a programar, peça ao Claude Code (ou faça você) para comentar o código linha por linha e gerar em partes (estrutura HTML → estilo CSS → interatividade JS), explicando cada uma antes de seguir.

### Caminho B — Framer conectado ao Claude (mais rápido, menos código)

O usuário conecta o Claude ao Framer e pede as alterações em linguagem natural; edita como se estivesse no Figma/Wix. Use o PRD e as referências como base dos pedidos. Bom para sites vitrine sem lógica própria.

## Etapa 5 — SEO

- **Site vitrine sem foco em busca:** checklist básico basta (veja `references/seo.md`, seção "Essencial").
- **Site que precisa aparecer no Google:** crie um agente/revisor dedicado a SEO — um arquivo `agents/seo.md` com as instruções de `references/seo.md` — e rode uma revisão completa antes de publicar.

## Etapa 6 — Segurança e publicação

Antes de subir o site, faça uma revisão de segurança. Para isso, crie um agente de segurança dentro do projeto (`agents/seguranca.md`) usando o checklist de `references/seguranca.md`, e peça ao Claude Code para rodar a revisão no código todo e listar os problemas por gravidade.

Só depois da revisão:
1. Suba o código no GitHub com um README (o que é o site, tecnologias, como rodar).
2. Publique: GitHub Pages, Vercel ou Netlify para sites vitrine; o Framer publica direto.
3. Confira o site no ar pelo celular e pelo computador.

## Princípios

- Uma etapa por vez, sempre com um artefato concreto no fim (PRD, prompt, estrutura, checklist).
- O usuário decide; a IA propõe. Peça confirmação antes de avançar.
- Nunca coloque chaves de API, senhas ou tokens no código do front-end ou no repositório.
- Prefira a solução mais simples que atende ao objetivo.
