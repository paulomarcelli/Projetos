# Iris v3 · Passagem de trabalho (02/12/2026)

Documento para quem pegar o trabalho daqui (pessoa ou outra IA). Leia antes de mexer.

## Estado de hoje (30/12/2026)

Esta parte vale sobre o resto do arquivo, que fica como histórico.

- **Lugar das coisas:** a conversa fica à esquerda e a análise, à direita. No celular e no tablet em pé, abas Conversa e
  Análise. O mapa vem depois dos futuros, dentro dos Fundamentos.
- **O motor existe e está ligado:** a tela conversa com a API (`services/conversa.ts`, `services/api/`). A prévia do Pages
  continua sem servidor, com uma análise de exemplo marcada como exemplo.
- **Notícias e fontes de RI** entram na análise pelo servidor, quando ela é criada.
- **Especificação atual:** `design-system-v3.md`, §21 em diante. As mais novas são §33 a §36.
- **Áreas protegidas:** só os valores de `variaveis.css` e a logo. O mapa e a landing foram refeitos em dezembro.
- **Publicação:** nada vai para a `main` nem para o Pages sem o ok do Paulo.

## Onde está tudo
- **Branch:** `iris/v3-redesign`. A `main` publica no GitHub Pages: https://paulomarcelli.github.io/Projetos/Projetos/Iris/. Só faça merge na `main` com aprovação do Paulo.
- **Brief do Paulo:** está nesta mesma conversa, resumido em `diagnostico.md`.
- **Diagnóstico:** `diagnostico.md` traz a arquitetura, as rotas, as áreas protegidas e o que tem ou não tem backend.
- **Especificação:** `design-system-v3.md`. Tokens, componentes, telas, §13 Entrada estilo chat e §14 Análise no painel.
- **Figma:** https://www.figma.com/design/SpinB5vppHHxBXrsev3b2N
  - página 06: entrada estilo chat;
  - página 07: análise no painel.
- **Capturas do design:** `capturas/` (`chat-*`, `painel-*` e as telas v3).
- **Marca:** `logo-nova/`, a logo aprovada, em petróleo no app e papel no escuro. A landing continua com a logo antiga.
- **Agentes:**
  - definições: `/.claude/agents/` (sofia, karol, sabrina, gabriela);
  - memórias: `/agentes/memoria/`.

## Atualização 03/12/2026 · direção v4 (Sofia)
- **Spec:** `design-system-v3.md` §18 (vale sobre §7, §13, §14, §15.2 e §17 onde conflitar). **Ainda não está no Figma.**
- **Commits locais (sem push):** `7c8527d`, `4d7310b` (análise/conversa), `87a7e2c`, `d511361` (conta, sobre o trabalho
  da Karol), `0ab70b5` (landing), `26d1985` (capturas) e o desta documentação.
- **Como ficou:** desktop com a análise à esquerda e a conversa à direita (divisor, `iris:conversa-v4`); celular e
  tablet com abas Análise/Conversa (sem folha); análise em leitura contínua com âncoras (`?parada=` rola); chips enviam
  direto; progresso em pílula + pipeline; serifa e fio vinho saíram do app; telas de conta em cartão sobre grade; landing
  com o horizonte de centelhas.
- **O que mudou em relação ao §14 acima:** o painel não fica mais à direita, não há paradas em abas, não há folha de
  baixo nem folha lateral, e o aviso "Menu recolhido" saiu.
- **Validação (03/12):** `npm run typecheck` ok, **142 testes** passando, `npm run build` e `npm run build:previa` ok;
  capturas `capturas/v4-antes-*` e `capturas/v4-depois-*` (1440/834/390, claro e escuro), 0 erro de console.
- **Pendências:** levar a §18 ao Figma; decidir a discrepância A/B (§18.10); landing nos tokens v3 (§17) segue por
  fazer; teste em aparelho real (teclado virtual e safe areas) e com leitor de tela.
- **Áreas protegidas agora:** só o mapa (`components/relations/**`, `pages/Relations/**`) e os valores de
  `variaveis.css`. A landing foi liberada pelo Paulo.

## Atualização 04/12/2026 · A/B e landing (Sofia)
- **A/B resolvido:** a referência é o tendencial marcado pelo dado (arquétipo "Continuidade"), nunca a letra. Sem
  tendencial marcado, nenhum é referência e Futuros diz isso. Código: `prospectiva.ts`, `useMinhasInvestigacoes.ts`,
  `respostaDoChat.ts`, `paradas.tsx`, `ConversaDaInvestigacao.tsx`, `ExploracaoDoCenario.tsx`; testes em
  `analise-v3.test.tsx`. Docs corrigidas com a nota "Correção 04/12/2026 · A/B" no `design-system-v3.md`.
- **Landing refeita** nos tokens v3 (claro e escuro) com o horizonte de centelhas (§18.8). Testes de landing atualizados
  (agora é `.iris-v3` e usa a logo nova).
- **Validação (04/12):** typecheck ok, **145 testes**, build e build:previa ok; capturas `capturas/v4b-*`.
- **Commits locais:** `010deda`, `8564453`, `690bdca` e os de documentação. Sem push.
- **Decisões do Paulo (04/12):** a landing não tem caixa de texto (`CampoDeConvite` e `RedeIlustrativa` apagados,
  `857991a`, 144 testes); **"Começar" leva direto à plataforma (`/app`), sem conta**, por enquanto. O globo foi apagado (04/12, ok do Paulo).

## Atualização 04/12/2026 · Notícias sob demanda (Fase 3)
- **A Central de notícias saiu** (decisão do Paulo): `/app/noticias` redireciona para as investigações. As notícias são
  buscadas só quando uma análise é criada, sobre o tema dela (`POST /news/context`, ver `docs/NOTICIAS.md` na raiz da
  Iris). Cliente em `src/services/noticias.ts` (`buscarNoticiasDoTema`), testes em `src/test/noticias.test.ts`. A tela
  de análise passa a chamá-lo quando o motor de análise for ligado ao servidor (hoje a conversa é demonstração).

## Regras que não mudam
1. **Áreas protegidas** (não editar):
   - `src/components/relations/**` e `src/pages/Relations/**` (o mapa de relações);
   - `src/pages/Landing/**` e `src/components/landing/**`;
   - os valores atuais de `src/styles/variaveis.css`.

   O mapa embutido fica dentro de `.escopo-mapa`. A plataforma usa os tokens `--color-v3-*` sob `.iris-v3`.
2. **Método prospectivo em tudo:** futuros no centro. O cenário de referência é o tendencial, marcado pelo dado e não pela letra; no exemplo do Flávio é o A. Plausibilidade só em palavras, **nunca probabilidade numérica**. Indicadores sempre ligados às variáveis, com reforça/enfraquece.
3. **Sem dados inventados:** o que não tem API vira estado vazio honesto. O motor de análise ainda não existe.
4. **Repositório público:** nada de dado pessoal, chave ou `.env`. Não instalar pacote sem perguntar ao Paulo.

## Estado
- **Publicado** (commit `743e186`, na `main`): redesign v3 completo, com a análise em 3 paradas (Entender, Futuros, Fundamentos) e a exploração do cenário em módulos.
- **Pronto nesta branch, ainda não publicado** (local, sem push):
  - entrada estilo chat com a **opção B** da Visão geral (commit `68ae1e1`), aprovada pelo Paulo;
  - **análise no painel à direita** (§14, página 07 do Figma), commits `ebd7b4b` a `413a34b`.
- **Como ficou o §14:**
  - **Depois de "Gerar":** a delimitação recolhe numa linha ("Ver" / "Ajustar e gerar de novo"). A conversa mostra o progresso pelas 5 etapas do método (feita, em andamento, aguardando, falhou), em palavras e nunca em porcentagem. Há "Parar análise".
    - Fora da prévia, aparece o P2 ("não vou inventar um resultado"), com "Salvar como rascunho" e "Ver a análise de exemplo". O exemplo abre marcado como exemplo da prévia, que não responde à pergunta.
    - Na prévia, o progresso é encenado com os dados do exemplo e marcado como demonstração.
  - **Mensagem de resultado:** o que está em jogo, as 2 incertezas, os 3 cartões de futuro e "Abrir análise". Com o painel aberto, o botão vira "Aberta ao lado".
  - **Painel** (`PainelDaAnalise.tsx`): cabeçalho com título, paradas compactas (tablist), "Como foi feita?", Imprimir/PDF, Expandir/"Mostrar conversa" e Fechar. Fechado, a barra superior mostra o chip "Análise · <parada>", que reabre onde estava.
  - **Proporções:**
    - A partir de 1280 px: o divisor (`separator`) arrasta entre 30% e 55%; as setas mudam 5%; Home/End vão aos limites; o duplo clique volta a 40%. A largura fica salva em `iris:conversa-pct`.
    - De 1024 a 1279 px: conversa com 380 px.
    - O menu recolhe sozinho com o aviso "Menu recolhido para caber a análise" e volta ao fechar.
  - **Um chat só** (`ConversaDaInvestigacao.tsx`): o chat lateral separado saiu.
    - A pergunta leva o contexto da parada ou do cenário aberto.
    - A resposta traz referências [n]. Clicar leva o painel ao item, com o destaque "citado [n]" (`visao.tsx`).
    - Selecionar um trecho no painel oferece "Perguntar à Iris" (vira citação acima do campo) e "Copiar com fonte".
  - **Celular e tablet:**
    - No celular, a análise ocupa a tela e a conversa é uma folha de baixo: recolhida, ~2/3 aberta, arrastável até 90%, Esc fecha. O X do painel volta à conversa em tela cheia.
    - No tablet, a conversa abre numa folha lateral.
  - **Rotas:**
    - `/app/investigacoes/:id`, `/cenarios/:cenario`, `?parada=` e `?area=` abrem a mesma visão.
    - A prévia `#investigacao` e `#cenario-*` também.
    - A impressão sai com as 3 paradas.
- **Validação (02/12/2026):**
  - `npm run typecheck` sem erros, **124 testes** passando, `npm run build` e `npm run build:previa` ok.
  - Capturas P1–P7 e C1–C3 em 1440 e 390, claro e escuro, conferidas com a página 07.
  - Landing igual ao original: 0,000% de diferença em 1440 e 390, claro e escuro.
  - Mapa: o código e o CSS do mapa estão iguais ao original, e o desenho também. A diferença de pixels, de 0,3% no escuro a 13% no claro, vem do enquadramento da projeção conforme o tamanho do contêiner, que agora é o painel.

## Para a Sofia revisar (estados feitos sem desenho, de forma discreta)
> **Revisado em 03/12/2026:** os 6 estados têm desenho e ajustes no `design-system-v3.md` §16 (Figma, página 09). As
> telas de conta estão no §15 (página 08) e a landing v3 no §17 (página 10).

1. Fundamentos dentro do painel: usa os mesmos blocos da página antiga; o mapa fica embutido em "Sistema e atores".
2. Etapa que falha no progresso: ícone X, a palavra "falhou" e "Parou aqui. O que já foi feito não se perdeu.", com "Tentar de novo" na conversa.
3. Aviso "Análise desatualizada" (`role="note"`): aparece quando há um rascunho mais novo com delimitação diferente.
4. Folha lateral do tablet (768–1023 px).
5. "Ver a análise de exemplo" no build normal: carrega o exemplo da prévia sob demanda, marcado como exemplo.
6. No celular, o item citado rola para o topo do painel, para ficar acima da folha. A lista de referências mostra 4 e oferece "Mais N referências".

## Notas de engenharia
- O commit da etapa (e) tem só testes e ajustes de rota/impressão, porque boa parte dela entrou junto com (a–c).
- A página do mapa (`/app/relacoes`, protegida) redireciona para `?area=relacoes`. Com isso, o mapa agora aparece dentro do painel, em Fundamentos.
- Para comparar o mapa em pixels, fixe o contêiner `[data-mapa-protegido]` no topo da tela. A captura por seletor dentro do painel rolável sai cortada.

## Pendências fora do painel
- Revisão da Sofia dos estados acima e dos desvios da Karol na entrada: exemplos reais no lugar dos fictícios, dedução sem recorte e "Seguir com a minha pergunta".
- Telas de conta (login) não redesenhadas.
- Teste com leitor de tela e em aparelho real.
- O backend ainda não tem API de investigações nem de monitoramento. Os pontos de entrada são `useInvestigacao` e `useResultados`.
- Processos de engenharia de IA sugeridos ao Paulo e ainda não feitos: CI de PR (typecheck, testes, build), eval de recuperação do RAG, schema da saída do motor com as regras do método validadas e prompts versionados.
