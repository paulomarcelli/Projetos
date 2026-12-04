# Iris · correção A/B e landing refeita (04/12/2026)

## 1. Pedido
- Corrigir o A/B: a referência é o tendencial, marcado pelo dado e nunca pela letra.
- Refazer a landing inteira nos tokens v3, na direção do 21st.dev *sparkles*.

## 2. A ideia
Na landing: um título grande sobre o presente e os futuros, com o horizonte que se abre em centelhas logo abaixo. A pergunta fica no centro, e o resto da página fala a língua do app.

**Partes da `design-skills` usadas:**
- `taste-skill/SKILL.pt-BR.md` (direção de arte);
- `visual-hierarchy`, `responsive-design`, `typography-scale`, `dark-mode-design`;
- `accessibility-audit` (contraste, alvos de 44 px, foco, `forced-colors`);
- `animate` e `animation-performance` (canvas leve, pausa fora da tela, reduzir movimento);
- `ux-writing` (rótulos de exemplo honestos).

**Ferramenta:** só código. **Figma e Affinity não foram usados.** A §18 continua "Ainda não está no Figma", e isso ficou como pendência.

## 3. O que mudou
Tudo em `Projetos/Iris/frontend/`.

**A/B (commit `010deda`)**
- **Regra única no código.**
  - `src/components/analysis/v3/prospectiva.ts`: `cenarioDeReferencia` devolve só o cenário com arquétipo "Continuidade". Não cai mais no B nem no primeiro.
  - `papelDoCenario` mostra "Cenário · <arquétipo>" quando não há referência.
  - `src/components/research/historico/hooks/useMinhasInvestigacoes.ts` passou a usar a mesma função.
- **Telas sem referência marcada.**
  - `paradas.tsx`: a seção Futuros mostra o aviso "Nenhum cenário veio marcado como tendencial" e o título "Os futuros possíveis", sem cartão de referência e sem "rompe".
  - `ConversaDaInvestigacao.tsx`: os cartões não dizem "Rompe" quando não há referência.
  - `ExploracaoDoCenario.tsx`: título honesto quando não há tendencial marcado.
  - `respostaDoChat.ts`: as sugestões não deduzem mais "A" e "B".
- **Testes novos** (`src/test/analise-v3.test.tsx`): no exemplo do Flávio, A é a referência; sem tendencial, nenhuma referência, nenhum "rompe" e o aviso honesto na tela.
- **Docs** (`docs/redesign-v3/design-system-v3.md`):
  - corrigidas §0, §1 (os tokens `cenario-a/b/c` e `-suave` agora são "cor da letra"; os nomes ficaram), §5 (Cartão de cenário: regra geral), §6, §7 e §8;
  - nota datada "Correção 04/12/2026 · A/B";
  - §18.10 marcada como resolvida.

**Landing (commit `8564453`)**
- **Página:** `src/pages/Landing/PaginaLanding.tsx` foi reescrita sob `.iris-v3`, nos temas claro e escuro, com a logo nova.
  - Herói: selo → h1 → centelhas → texto → campo → CTA principal "Começar uma investigação" + "Ver como funciona".
  - Depois: temas, Como funciona, Recursos, Método, Estado do projeto, chamada final e rodapé.
- **Centelhas** (`src/components/landing/Centelhas.tsx`):
  - cores lidas dos tokens e relidas quando o tema muda;
  - densidade maior;
  - pausa fora da tela e com a aba oculta;
  - um quadro parado com "reduzir movimento".
- **Estilos** (`src/components/landing/landing.css`): os tokens `--lp-*` saíram. Ficaram só o palco, o título com gradiente, as centelhas, o cursor e a faixa.
- **Componentes refeitos em tokens v3:**
  - `Navegacao.tsx`: âncoras com `LinkDeSalto`, alvos de 44 px;
  - `CampoDeConvite.tsx`: a cápsula do app;
  - `Demonstracao.tsx`: janela parada, rotulada "Ilustração da interface" e "Dados de exemplo… Não é uma análise real.";
  - `Recursos.tsx`: SVG parado;
  - `Metodo.tsx`: Chip epistêmico e o grafismo com "Sem dados.".
- **Testes:** em `src/test/paginas.test.tsx`, dois testes da regra antiga (landing fora de `.iris-v3` e com a logo antiga) foram reescritos para a regra nova.
- **Saíram de uso, mas não foram apagados** (apagar pede aprovação): `components/landing/globo/*` e `components/landing/RedeIlustrativa.tsx`. Ninguém importa os dois.

**Documentos (commit `3a92384`)**
- §17.5 com a atualização de 04/12.
- §18.8 refeita.
- `PASSAGEM.md` atualizado.

## 4. Capturas
Em `Projetos/Iris/frontend/docs/redesign-v3/capturas/`, nos tamanhos 1440, 834 e 390, claro e escuro:
- **`v4b-antes-landing-*`** e **`v4b-depois-landing-*`**: o topo da página.
- **`v4b-antes-landing-inteira-*`** e **`v4b-depois-landing-inteira-*`**: a página inteira.
- **`v4b-antes-referencia-*`** e **`v4b-depois-referencia-*`**: a investigação de exemplo com o cartão "Cenário de referência · tendencial" no A.

## 5. Conferido em
- **Validação, saída real em 04/12:**
  - `npm run typecheck`: exit 0;
  - `vitest`: 10 arquivos, **145 testes passando**;
  - `npm run build`: ✓ built;
  - `npm run build:previa`: ✓ built.
- **Navegador:** Chromium (Playwright), 0 erro de console na landing nos 3 tamanhos e nos 2 temas.
- **Não conferido:** aparelho real, leitor de tela, Safari e Firefox. As capturas foram feitas com "reduzir movimento" ligado, por isso as centelhas aparecem paradas e menos densas.

## 6. Capturas históricas com "B = referência" (anteriores à decisão de 01/12)
Não foram refeitas, como pedido. Valem como registro:
- `docs/redesign-v3/capturas/a1-entender.png`, `a2-futuros.png` e `a3-fundamentos.png`: exemplo fictício Valdora–Merea, com o B como "Cenário de referência · tendencial";
- `d01-visao-geral-escuro.png` e `d07m-cenario-a.png`, da mesma rodada de 01/12;
- os quadros do Figma `3:80` (Cartão de cenário) e `11:991` ("Cenário B (referência) + chat").

## 7. Ficou de fora
- Levar a §18 ao Figma, incluindo a landing nova.
- O botão de tema na landing: o `BotaoTema` do app tem alvo de 40 px. A landing segue a preferência do app ou do sistema.
- Apagar os arquivos sem uso (globo, rede): pede aprovação.

## 8. Próximos passos, em ordem
1. O Paulo aprova a landing nova e decide se o "Começar" leva direto à plataforma, sem conta.
2. Levar a §18 ao Figma.
3. Testar em aparelho real e com leitor de tela.
4. Apagar `components/landing/globo/*` e `RedeIlustrativa.tsx`, se o Paulo autorizar.
5. A Sabrina revisa o código contra a §18.8.

## 9. Commits locais (sem push, merge ou deploy)
| Commit | O que entrou |
|---|---|
| `010deda` | Correção do A/B no código, nos testes e nas docs |
| `8564453` | Landing refeita |
| `690bdca` | Capturas `v4b-*` |
| `3a92384` | §17, §18.8 e passagem |
| *(último)* | Este relatório e a memória |

Também entrou um commit pequeno, de §18.10 no passado.
