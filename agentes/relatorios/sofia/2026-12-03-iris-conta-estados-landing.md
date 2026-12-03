# Iris v3 · Conta, estados revisados e landing (03/12/2026)

## 1. Pedido
Desenhar no Figma as telas de conta do v3 (página 08), revisar os 6 estados que a Karol fez sem desenho (página 09) e
trazer a landing para o v3 com a logo nova (página 10). No meio da tarefa, a coordenação acrescentou os itens da
auditoria da Sabrina: B10, B11, B12, B13, B14, M3 (imagem de compartilhamento) e M5 (ordem de leitura da conta).

## 2. A ideia
- **Conta:** a porta da Iris diz a verdade, e diz antes. Hoje não existem contas, então a tela avisa no topo. Depois do
  envio, ela diz o que **não** aconteceu e oferece a saída honesta.
- **Landing:** a porta da própria Iris. A pergunta sobre o futuro fica no centro e, logo abaixo, um presente que se
  abre em três futuros. Depois vêm o que ela faz, como separa fato de hipótese e o estado real de cada parte.

**Partes da `design-skills` usadas:** `figma-design-workflow` (fluxo no Figma), `form-design` (campos, validação,
ordem), `ux-writing` e `error-handling-ux` (mensagens de indisponível, de falha e de erro de campo) e `taste-skill`
em pt-BR (direção de arte da landing: uma ideia por página e uma única surpresa). Os scripts de sorteio da direção de
arte não foram usados, porque a direção já está decidida no Design System v3 (editorial analítico).

Do Figma, usei as skills `figma-use`, `figma-generate-design` e `figma-generate-library`.

## 3. O que mudou
**Figma** (https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N):

- **Página 08 · Conta** (`45:2`):
  - 6 componentes novos: Campo de senha, Regra da senha, Nota de acesso aberto, Resultado indisponível (4 telas),
    Grafismo "presente e três futuros" (ligado às variáveis) e Painel institucional;
  - 10 telas (E1–E5 em 1440 e M1–M5 em 390), em claro e em escuro;
  - o quadro com os estados das 4 telas (normal, erro de campo, carregando, indisponível e link inválido), em claro e
    em escuro.
- **Página 09 · Estados revisados** (`49:2`): 6 linhas de revisão e mais B10, B11 e B12. Cada linha traz o que está no
  código, os ajustes e o desenho certo, em claro e em escuro.
- **Componentes existentes atualizados:**
  - Etapa de progresso (`35:45`) ganhou os estados `Falhou` e `Não começou`.
  - O foco do Campo (`2:80`), da Caixa de pergunta (`28:71`) e do Campo de senha virou um anel único de 2 px,
    afastado 2 px (B11).
  - A variante Foco da Caixa de pergunta tinha uma sombra própria, que eu troquei pelo anel. Se a sombra tinha outro
    papel, ela precisa voltar.
- **Página 10 · Landing v3** (`52:2`):
  - desktop e celular, em claro e em escuro;
  - 2 estilos de texto novos: `v3/manchete-landing` (72) e `v3/manchete-landing-celular` (44);
  - a imagem de compartilhamento, 1200 × 630.

**Arquivos:**
- `Projetos/Iris/frontend/docs/redesign-v3/design-system-v3.md`: §15 Conta, §16 Estados revisados e auditoria, §17
  Landing v3, e a lista de páginas no topo.
- `Projetos/Iris/frontend/docs/redesign-v3/PASSAGEM.md`: nota de que a revisão foi feita.
- `Projetos/Iris/frontend/public/og-iris.png`: a imagem de compartilhamento (M3).
- `Projetos/Iris/frontend/docs/redesign-v3/capturas/`: `conta-*`, `estado-*`, `estado-karol-*` e `landing-*`
  (30 arquivos).

Não mexi em nenhum código de `src/`.

## 4. Capturas
Estão em `Projetos/Iris/frontend/docs/redesign-v3/capturas/`.

- **Antes**, o que está no código: `estado-karol-1-fundamentos-*`, `estado-karol-4-tablet-*` e
  `estado-karol-6-citado-*`, tiradas da prévia no Chromium a 1×.
- **Depois**, o desenho: `estado-1` a `estado-6`, `estado-b10`, `estado-b11` e `estado-b12`, além de `conta-*` e
  `landing-*`.

## 5. Conferido em
- **Figma:** captura de cada componente, tela e linha depois de montar, em claro e em escuro. Corrigi o que apareceu:
  - o texto de erro que vazava do Campo de senha;
  - a tela de criar conta, que cortava o título a 900 px;
  - a nota repetida no estado indisponível;
  - o texto que saía da folha do tablet;
  - o "Como foi feita?" que saía da tela no celular;
  - o balão da pessoa cortado e o ponto do grafismo grande demais na landing;
  - a lista de recursos esmagada no celular;
  - os cartões apertados no B10.
- **Contraste**, medido com um script em Node (fórmula WCAG 2.x). Todos os pares novos passam. Os números estão em
  §15.6, §16.7, §16.8 e §17.3.
- **Código:** capturas da prévia (`dist-previa`, servida pelo próprio Playwright) a 1440 × 900, 820 × 1100 e 390 × 844,
  em claro e em escuro, sem erro no console.
- **Não conferido:** navegador real das telas novas (elas ainda não existem no código), leitor de tela e aparelho real.

## 6. Ficou de fora
- **3 estados não foram capturados no código:** a falha de etapa, a análise desatualizada e o exemplo sob demanda.
  Eles precisam de um motor que falha, de um rascunho mais novo ou do build normal com uma pergunta nova. Revisei pelo
  código.
- **Sucesso das telas de conta** ("Conta criada" e outros): não desenhei, porque esse estado não existe hoje.
- **Roxo da logo na landing:** deixei de fora. A landing usa petróleo e papel, como o app, e não precisa de token
  novo. Se o Paulo quiser o roxo como cor de marca, ver §9.4.
- **Protótipo clicável:** não foi feito.
- **Push:** não foi feito.

## 7. Próximos passos
1. **Paulo:** aprovar a landing v3 (página 10), as telas de conta (página 08) e a saída do "Manter conectado".
2. **Karol:** implementar o `LayoutConta` único, com `<main>` e a marca antes do formulário (§15). Depois:
   - os ajustes de §16;
   - o anel de foco único (§16.8);
   - os alvos e o puxador do divisor (§16.9);
   - a landing v3 (§17);
   - as tags Open Graph com `og-iris.png` (§17.4).
3. **Sabrina:** refazer a auditoria (B10–B14, M3 e M5) quando o código estiver pronto.
4. **Sofia:** capturas reais em 390, 768, 1280 e 1920 depois da implementação, e o protótipo clicável.

```text
ENTREGA
Resumo: Figma com 3 páginas novas: 08 Conta (6 componentes, 10 telas e quadro de estados, claro e escuro), 09 Estados
revisados (6 estados e os itens B10, B11 e B12 da auditoria, e mais 2 estados na Etapa de progresso e o anel de foco
único nos campos) e 10 Landing v3 (desktop e celular, claro e escuro, e a imagem de compartilhamento). design-system-v3.md
§15–§17 com as especificações para a Karol.
Arquivos: https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N (páginas 08 45:2, 09 49:2, 10 52:2);
Projetos/Iris/frontend/docs/redesign-v3/design-system-v3.md; PASSAGEM.md; capturas/conta-*, estado-*, landing-*;
Projetos/Iris/frontend/public/og-iris.png.
Conferido: captura de cada tela no Figma nos dois temas, contraste medido em Node, capturas da prévia no Chromium.
Pendências: 3 estados não capturados no código (revisados pelo código); leitor de tela e aparelho real; protótipo
clicável; decisão do Paulo sobre a landing e o "Manter conectado"; sem push.
Próximo: Karol implementa §15–§17 (LayoutConta com <main>, foco único, alvos, landing e Open Graph); depois a Sabrina
refaz a auditoria.
```
