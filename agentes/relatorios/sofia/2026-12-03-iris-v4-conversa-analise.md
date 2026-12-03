# Iris v4 · análise e conversa lado a lado, leitura contínua, conta e landing (03/12/2026)

## 1. Pedido
Melhorar todo o design e a hierarquia da Iris (celular, tablet e desktop), com a análise como área principal e a
conversa ao lado, a análise em leitura contínua, chips que enviam direto, direção de produto de IA e o 21st.dev como
referência de padrões. Depois, também a landing e o login.

## 2. A ideia
A análise é o documento; a conversa é a ferramenta ao lado. No celular, as duas são abas da mesma área de trabalho.

**Partes da `design-skills` usadas:** `taste-skill/SKILL.pt-BR.md` (direção de arte), `visual-hierarchy`,
`responsive-design`, `mobile-native` (dvh, safe areas, teclado), `navigation-patterns` (controle segmentado),
`loading-states` (pipeline e esqueletos parados), `feedback-patterns`, `form-design` (conta), `accessibility-audit`
(foco, alvos de 44 px, contraste, leitor de tela), `animate` e `review-animations` (feixe, brilho, centelhas, tudo
com reduzir movimento).

**Ferramenta:** só código. **Figma e Affinity não foram usados nesta rodada.** O briefing pedia implementação. A §18 está
marcada "Ainda não está no Figma", e levá-la para lá ficou como pendência.

## 3. O que mudou
Tudo no worktree `/home/user/iris-v3`, branch `iris/v3-redesign`, em `Projetos/Iris/frontend/`.

**Análise e conversa**
- **Workspace.** O arquivo `src/components/analysis/v3/AnaliseDaInvestigacao.tsx` foi reescrito.
  - No desktop, a análise fica à esquerda e a conversa à direita, com divisor acessível e a largura salva em `iris:conversa-v4`.
  - No celular e no tablet, abas Análise/Conversa com o estado preservado.
  - A análise abre sozinha quando fica pronta.
- **Painel.** `PainelDaAnalise.tsx` não tem mais tablist: três seções numeradas, `?parada=` rola até a âncora e a barra mostra a seção à vista. Mais `AnaliseEmPreparo`, com o pipeline ou um estado vazio honesto.
- **Novo `progresso.tsx`:** a pílula "Criando a análise", a lista de etapas e o pipeline do método.
- **Conteúdo.** Em `paradas.tsx` e `blocos.tsx`, a conclusão ganhou destaque e o cartão de incerteza foi refeito. As incertezas aparecem só em Futuros.
- **Conversa.** Em `ConversaDaInvestigacao.tsx`, os chips enviam direto, a conversa tem os modos página, coluna e aba, e o progresso aparece em pílula.
- **Campo de pergunta.** `components/v3/CaixaDePergunta.tsx` virou uma cápsula com feixe na borda durante o processamento.
- **Estilos e layout.**
  - `src/styles/v3.css`: raios 4/10/14, títulos em Inter, sem serifa no app e classes novas (§18.6).
  - O fio vinho saiu dos cabeçalhos.
- **Menu.** `LayoutDoApp.tsx` não mostra mais o aviso "Menu recolhido". Novo `definirAreaCheia` em `store/interface.ts`.

**Conta, construída sobre o trabalho não commitado da Karol (§15)**
- **Trabalho dela preservado:** `pecas.tsx`, `LayoutConta.tsx`, `PaginaEntrar.tsx`, `GrafismoFuturos.tsx` e `conta.test.tsx`. Nada foi descartado, sem checkout nem stash.
- **O que completei:**
  - Criar conta, Recuperar e Redefinir usavam o `Retorno` antigo, que ela tinha removido. Passaram a usar `ResultadoIndisponivel`, `ResultadoErro` e `ResumoDeErros`.
  - Criei `AUTENTICACAO_DISPONIVEL = false` em `services/autenticacao.ts`, que a `PaginaEntrar` dela já importava.
  - Coloquei a rota Entrar dentro do `LayoutConta` (`app/roteador.tsx`), como o teste dela já esperava.
- **Visual v4:**
  - `LayoutConta` virou um cartão centrado sobre grade com pontos de luz, em CSS.
  - O grafismo ficou ao fundo, com a legenda "Sem dados.".
  - Os campos ganharam ícone (prop `icone` no `Campo`).
- **Testes.**
  - Em `conta.test.tsx` (dela) mudei uma linha: `getAllByRole("textbox")` virou `queryAllByRole`. A tela de redefinir não tem campo de texto, e a versão anterior quebrava ali.
  - Em `paginas.test.tsx` saíram os testes antigos da conta (h1 "Boas-vindas", `required`, aviso que fecha), que contradiziam a §15. Os de landing e de rotas ficaram.

**Landing**
- Novo `components/landing/Centelhas.tsx` com `landing.css`: um fio de luz e centelhas em canvas leve sob o título.
  - Pausa fora da tela.
  - Fica parado com "reduzir movimento".
- Fora isso, a landing não mudou, e `variaveis.css` não foi tocado.

**Docs**
- §18 em `docs/redesign-v3/design-system-v3.md`.
- Atualização em `docs/redesign-v3/PASSAGEM.md`.

## 4. Capturas
`Projetos/Iris/frontend/docs/redesign-v3/capturas/`:
- **`v4-antes-*.png` (30):** investigação, investigação rolada, entrada, landing e login, em 1440, 834 e 390, claro e escuro.
- **`v4-depois-*.png` (34):** as mesmas 30, mais `investigacao-conversa-{tablet,celular}-{claro,escuro}`, a aba Conversa.

## 5. Conferido em
- **Validação, saída real em 03/12:**
  - `npm run typecheck`: exit 0;
  - `npx vitest run`: 10 arquivos, **142 testes passando**;
  - `npm run build`: ✓ built;
  - `npm run build:previa`: ✓ built.
- **Capturas:** Chromium (Playwright), 1440 × 900, 834 × 1112 e 390 × 844, claro e escuro, com **0 erro de console** nas 30 combinações.
- **Não conferido:** aparelho real (teclado virtual e safe areas de verdade), leitor de tela, Safari e Firefox.

## 6. Conflitos com specs antigas (a §18 vale sobre elas)
| Spec antiga | v4 |
|---|---|
| §14: painel da análise à direita, conversa 40% ao centro | Análise à esquerda (principal), conversa à direita (25–45%) |
| §7 e §14: 3 paradas em tablist (Entender/Futuros/Fundamentos) | Leitura contínua com 3 seções e âncoras; sem abas |
| §14: no celular, folha de baixo; no tablet, folha lateral | Abas Análise/Conversa em tela cheia; sem folhas |
| §2/§13: direção editorial (serifa, fio vinho, raios 2/4/8) | Inter nos títulos, sem fio vinho no app, raios 4/10/14 |
| §14: aviso "Menu recolhido para caber a análise" | Removido (cobria o campo) |
| §15.2: aside de 600 px na conta; Entrar como página à parte | Cartão centrado sobre grade; Entrar dentro da moldura |
| §17: landing nos tokens v3, sem animação contínua | Ainda não feito; a landing atual ganhou as centelhas (animação leve, pausável). Decidir se a §17 segue |

## 7. Discrepância A/B (reportada, não corrigida em silêncio)
**A regra:** referência = tendencial, marcada pelo dado. No exemplo, é o A (Continuidade). Ela está certa no código das telas e nas capturas novas: o A aparece como "Cenário de referência · Tendencial".

**Onde ainda aparece "B = referência":**
- **`design-system-v3.md`:**
  - §0, linha "Cenários";
  - §1, tokens `cenario-b` ("tendencial/referência", ~l. 70) e `cenario-b-suave` (~l. 71);
  - §5, Cartão de cenário ("B · Tendencial … B diz Cenário de referência", ~l. 218);
  - §7 ("cenário de referência (B) largo");
  - §8 ("Cenário B (referência) + chat").
- **Código:** `src/components/analysis/v3/prospectiva.ts` (`cenarioDeReferencia`) e `src/components/research/historico/hooks/useMinhasInvestigacoes.ts`. Os dois procuram o arquétipo "Continuidade" e, **se ele faltar, caem no B**. Sugestão: trocar o fallback pelo primeiro cenário marcado como referência no dado, ou por nenhum. Precisa do ok do Paulo e da Karol.
- **`src/previa/investigacao-exemplo.ts`:** sem problema, o A é a Continuidade.
- **Capturas antigas do §14:** feitas com A = referência. Não conferi as capturas anteriores ao §14.

## 8. Dependências desejadas
Nenhuma instalada e nenhuma indispensável. Os efeitos do 21st.dev foram refeitos sem pacote:
- **Feixe, brilho, trilho, pipeline e grade da conta:** CSS.
- **Centelhas:** canvas.

As referências do 21st.dev têm **licença não confirmada** e foram usadas só como inspiração: handoff-beam, ai-agent-pipeline, thinking-prompt-input, sparkles e login-signup.

## 9. Ficou de fora e pendências (em ordem)
1. Levar a §18 ao Figma (página 11): workspace, abas, pipeline, composer e conta.
2. Decidir a discrepância A/B (§7) e corrigir docs e fallback.
3. Testar em aparelho real (teclado virtual, safe areas e rolagem das abas) e com leitor de tela.
4. Decidir se a landing segue a §17 (tokens v3) ou fica na v5 com as centelhas.
5. **Sinal visual a investigar:** no desktop, há um fio em cor de ação à esquerda do conteúdo. Já existia antes, e é provavelmente o indicador do menu.
6. Linha do tempo dos cenários no padrão pipeline: não revisei nesta rodada.

## 10. Commits locais (sem push, merge ou deploy)
| Commit | O que entrou |
|---|---|
| `7c8527d` | Análise à esquerda e conversa à direita, leitura contínua e abas no celular |
| `4d7310b` | Barra da análise no celular, cartão de incerteza e sem o aviso de menu recolhido |
| `87a7e2c` | Telas de conta em cartão sobre grade, sobre a §15 da Karol (inclui os arquivos dela) |
| `d511361` | Entrar dentro da moldura comum |
| `0ab70b5` | Landing com o horizonte de centelhas |
| `26d1985` | Capturas antes e depois |
| `9eb7c72` | §18 e passagem |
| *(último)* | Este relatório e a memória |
