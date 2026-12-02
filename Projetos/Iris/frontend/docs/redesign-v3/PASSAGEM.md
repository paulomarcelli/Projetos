# Iris v3 · Passagem de trabalho (02/12/2026)

Documento para quem pegar o trabalho daqui (pessoa ou outra IA). Leia antes de mexer.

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
- **Publicado** (commit `743e186`, na `main`): redesign v3 completo, com a análise em 3 paradas (Entender, Futuros, Fundamentos), a exploração do cenário em módulos e o chat contextual lateral.
- **Pronto nesta branch, ainda não publicado:** entrada estilo chat com a **opção B** da Visão geral, aprovada pelo Paulo.
  - `/app` é só a entrada "Que futuro vamos investigar?".
  - A delimitação acontece em conversa (`NovaInvestigacaoConversacional.tsx`, `consulta/delimitacao.ts`), deduzindo horizonte e atores.
  - Termina num cartão-resumo.
  - O menu tem "Nova investigação" em pílula, 5 destinos e "Recentes".
  - "Em andamento" virou o filtro `?filtro=andamento` em Minhas investigações.
- **Em andamento:** a **análise no painel à direita** (§14, página 07 do Figma), aprovada pelo Paulo e só começada. Por enquanto há:
  - em `store/preferencias.ts`: `CONVERSA` (30–55%, padrão 40) e `ajustarConversa`;
  - em `store/interface.ts`: o estado `painel` e `definirPainel`.

  Nenhuma tela usa isso ainda.
- **Validação deste commit:** `npm run typecheck` sem erros, **113 testes** passando, `npm run build` e `npm run build:previa` ok.

## Próximo passo: implementar a análise no painel (§14)
1. **Depois de "Gerar":** a delimitação recolhe numa linha e a conversa mostra o progresso pelas etapas de `config/metodo.ts`, com estado honesto.
   - Fora da prévia, aparece o P2: "o motor ainda não está ligado… não vou inventar um resultado", com "Salvar como rascunho" e "Ver a análise de exemplo".
   - Na prévia, o progresso pode ser encenado só com dados do exemplo, marcado como demonstração.
2. **Mensagem de resultado:** o que está em jogo, as 2 incertezas, os 3 cartões de futuro e "Abrir análise". Os cartões levam o painel ao cenário.
3. **Painel à direita:**
   - As 3 paradas e a exploração do cenário, que já existem em `components/analysis/v3/`.
   - Cabeçalho com título, paradas compactas, "Como foi feita?", PDF, expandir e fechar.
   - O chip "Análise · <parada>" reabre o painel; a tela cheia tem "Mostrar conversa".
4. **Proporções:**
   - A partir de 1280 px: conversa com 40% (mín. 380 px) e painel com 60% (mín. 560 px). O divisor arrasta entre 30% e 55%, as setas mudam 5% e o duplo clique volta a 40%. A largura fica salva.
   - De 1024 a 1279 px: conversa com 380 px fixos.
   - Abaixo de 1024 px: o painel cobre a tela.
   - O menu recolhe sozinho para 72 px ao abrir o painel.
5. **Um chat só:** o `ChatContextual` deixa de ser peça separada.
   - A pergunta leva o contexto da parada aberta e a resposta traz referências [n].
   - O painel rola até o item citado e o destaca ("citado [n]").
   - Selecionar um trecho no painel oferece "Perguntar à Iris", e o trecho vira citação acima do campo.
6. **Celular:** a análise ocupa a tela e a conversa vira uma folha de baixo (recolhida, ~2/3 aberta, até 90%).
7. **Rota antiga:** `/app/investigacoes/:id` e `/cenarios/:cenario` abrem a mesma visão conversa + painel, respeitando `?parada=` e `?area=`. A prévia `#investigacao` e `#cenario-a` também passa a abrir essa visão.
8. **Ainda não desenhado** (fazer discreto e anotar para a Sofia revisar): Fundamentos dentro do painel, etapa que falha, aviso de "análise desatualizada" e a folha do tablet.

**Validar sempre:**
- typecheck, test, build e build:previa;
- capturas em 1440 e 390, claro e escuro;
- landing e mapa iguais ao original.

## Pendências fora do painel
- Revisão da Sofia dos desvios da Karol na entrada: exemplos reais no lugar dos fictícios, dedução sem recorte e "Seguir com a minha pergunta".
- Telas de conta (login) não redesenhadas.
- Teste com leitor de tela e em aparelho real.
- O backend ainda não tem API de investigações nem de monitoramento. Os pontos de entrada são `useInvestigacao` e `useResultados`.
- Processos de engenharia de IA sugeridos ao Paulo e ainda não feitos: CI de PR (typecheck, testes, build), eval de recuperação do RAG, schema da saída do motor com as regras do método validadas e prompts versionados.
