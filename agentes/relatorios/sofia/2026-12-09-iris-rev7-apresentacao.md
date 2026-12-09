# Iris · rev7 para a apresentação às professoras (09/12/2026)

## 1. Pedido
Deixar pronto para apresentar: Monitoramento com hierarquia, login mais profissional (só Google), transições da landing e uma passada de bugs visuais.

## 2. A ideia
Monitoramento como "sala de vigia honesta": o que já existe (sinais reais das análises) em primeiro plano, o que ainda não existe dito com todas as letras, e o exemplo de formato sem nada inventado.
Ferramenta: só código (pedido explícito de não gastar créditos do Figma; o Affinity não se aplicava). Partes da `design-skills` usadas: `emil-design-eng` (stagger 30 a 80 ms, curva de saída, nada de scale(0)), `animate`, `loading-states`, `ui-ux-pro-max` (contraste, toque de 44 px, sem horizontal scroll), `visual-hierarchy`, e a `superpowers/verification-before-completion`.

## 3. O que mudou (branch iris/rev7-correcoes, em /home/user/iris-v3)
| Commit | O quê |
|---|---|
| 9696b72 | Monitoramento: resumo (investigações, sinais em N variáveis, fonte automática desligada), sinais por investigação com ↑ chip cheio e ↓ chip tracejado ligados ao cenário, estado "já funciona / ainda não", linha do tempo de exemplo de formato, entrada em sequência só com CSS, esqueleto e vazio |
| 2d5ab8a | Monitoramento: vazio sem repetição e sem "0 variáveis" |
| a91bf14 | Monitoramento: acabamento do esqueleto |
| fb2a431 | Conta: Google com o G oficial, divisor "ou", cartão, troca de tela mais suave; chip "Limitação" vazio no lado da marca corrigido (este commit também trazia a Apple) |
| b588e4f | Landing: revelação mais cedo (fim do cartão vazio no pé da tela), entradas mais curtas |
| 1b6f9ea | Passada visual: trilha da Ajuda, numeração 01/02 no método, cartão de investigação no celular |
| ea86b6c | Conta: Apple removida por completo (pedido do Paulo); serviço de autenticação idêntico ao original |
| 01be4d9 | Conta: o cartão não encolhe nem perde o foco na troca de tela |
| e758683 | docs/design-system.md, seção 12 (classes novas) |

Arquivos: `src/pages/Modulos/PaginasDosModulos.tsx`, `src/styles/v4.css`, `src/components/autenticacao/pecas.tsx`, `src/pages/Autenticacao/{LayoutConta,PaginaEntrar,PaginaCriarConta}.tsx`, `src/components/landing/{revela.ts,Metodo.tsx,Demonstracao.tsx}`, `src/components/layout/Cabecalho.tsx`, `src/components/v3/LinhaDeInvestigacao.tsx`, testes `src/test/{paginas,conta}.test.tsx`.

## 4. Capturas (em /tmp/claude-0/-home-user-Projetos/a094813e-63a8-536d-b10b-cd6f71fc860f/scratchpad/iris-capturas)
- Monitoramento antes: antes-monitoramento-1440-escuro.png, antes-monitoramento-390-escuro.png
- Monitoramento depois: depois-monitoramento-1440-escuro.png, depois-monitoramento-1440-claro.png, depois-monitoramento-768-claro.png, depois-monitoramento-390-claro.png, vazio-monitoramento-1440-escuro.png, depois-monitoramento-carregando-1440-claro.png, final-movimento-monitoramento-1440-escuro.png
- Login antes: antes-entrar-1440-claro.png; depois: depois-entrar-1440-claro.png, depois-entrar-1440-escuro.png, depois-criar-390-escuro.png, depois-sem-google-entrar-1440-claro.png, troca-conta-sequencia.png
- Landing: landing-antes-1440-escuro-q06b.png (cartão vazio) e landing-depois-1440-escuro-q06a.png / q07a.png; mosaico-landing-depois-390-claro.png
- Passada geral: mos-geral-{390,768,1440}-{claro,escuro}.png, geral2-ajuda-1440-claro.png, geral2-investigacoes-390-claro.png

## 5. Conferido em
`npx tsc -b` exit 0; `npm test` 24 arquivos, 287 testes passando; `npm run build` exit 0 (só o aviso de tamanho de chunk, que já existia). Chromium (Playwright) em 390, 768 e 1440, claro e escuro, com e sem movimento; console sem erros. Prévia (`vite --mode previa`) para dados de exemplo; dev normal para o vazio; `page.route` em `/auth/eu` para mostrar o Google.

## 6. Ficou de fora
- Figma: não atualizado (pedido). As classes estão no design-system.md.
- Data "27 de out de 2026" no painel da análise tira os pontos de propósito (`dataCurtaDaAnalise`), diferente da lista ("out."). Não mexi: é escolha antiga, não defeito.
- O histórico da branch mantém o commit fb2a431 com a Apple; o ea86b6c desfaz tudo. Se o Paulo quiser o histórico limpo, dá para juntar os dois antes do merge.
- Em dev, a primeira troca entre telas de conta mostra o esqueleto por um instante (o build carrega mais rápido).

## 7. Próximos passos
1. Paulo confere no ensaio da apresentação (Monitoramento e Entrar com o Google ligado no servidor).
2. Levar a seção 12 do design system para o Figma quando houver créditos/tempo.
3. Unificar o formato curto de data entre lista e painel.
