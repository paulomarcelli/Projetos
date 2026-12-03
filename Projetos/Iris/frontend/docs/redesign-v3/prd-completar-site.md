# PRD — Completar o site da Iris (v3)

> Etapa 1 da skill criar-sites-com-ia. Feito em 03/12/2026 a partir do código (mapa do graphify sobre `frontend/src`),
> da `PASSAGEM.md` e do `design-system-v3.md`. Itens marcados `[a definir]` dependem do Paulo.

## 1. Visão geral
- **O que é:** a Iris, plataforma de análise prospectiva: da pergunta do usuário a 3 futuros possíveis e aos sinais que os antecipam.
- **Para quem:** analistas, pesquisadores e jornalistas que acompanham política e geopolítica.
- **Objetivo principal:** o visitante entra pela landing, faz uma pergunta e segue para a análise na plataforma.
- **Tipo:** aplicação (React + Vite) publicada no GitHub Pages, com back-end em FastAPI ainda sem as APIs de investigação, monitoramento e conta.

## 2. Diferencial
Método prospectivo em tudo: futuros no centro, cenário de referência marcado pelo dado, plausibilidade só em palavras (nunca porcentagem) e indicadores ligados às variáveis. Sem dados inventados: o que não tem API vira estado vazio honesto.

## 3. Estado atual (mapa do graphify)
- 177 arquivos de código, 1.137 nós, 4.015 ligações, 49 comunidades. Núcleos mais conectados: `useResultado()`, `CenarioId`, `ROTAS`, `MapaGeopolitico()`, `NovaInvestigacaoConversacional()`.
- **Já no v3:** entrada estilo chat, análise no painel (§14), histórico, base científica, linha do tempo, monitoramento, notícias, ajuda, favoritos, configurações e acervo, sistema de design.
- **Fora do v3 de propósito (áreas protegidas):** landing (`pages/Landing`, `components/landing`) e mapa de relações (`pages/Relations`, `components/relations`).
- **Fora do v3 por pendência:** as 4 telas de conta em `pages/Autenticacao` (entrar, criar conta, recuperar senha, redefinir senha) e o `LayoutConta`. O serviço `services/autenticacao.ts` responde "indisponível": não existe back-end de conta.
- **Pagamento e assinatura:** não existem no site (conferido por busca no código). Continuam fora.

## 4. O que "completar" inclui (proposta)
| Item | O que fazer | Depende de |
|------|-------------|------------|
| A. Telas de conta no v3 | redesenhar as 5 telas com os tokens `--color-v3-*`, claro e escuro, celular e desktop, estado "indisponível" honesto (sem fingir login) | desenho da Sofia (Figma, página nova) |
| B. Revisão dos 6 estados feitos sem desenho | falha de etapa, "Análise desatualizada", folha do tablet, exemplo sob demanda, item citado no celular, Fundamentos no painel | Sofia |
| C. Acessibilidade | teste com leitor de tela e navegação por teclado nas telas do v3 | — |
| D. SEO e segurança antes de publicar | checklists da skill (title/description por rota, Open Graph, sitemap, robots; sem segredos no front, `rel="noopener"`, CSP básica) | — |
| E. Landing no v3 | liberada pelo Paulo em 03/12: trazer para o v3 com a logo nova aprovada, sem planos nem preços | Sofia + Karol |

## 5. Identidade visual
Segue o `design-system-v3.md`: tokens `--color-v3-*` sob `.iris-v3`, logo nova (3 estrelas, petróleo no app, papel no escuro), vinho/ameixa só em peças de marca.

## 6. Requisitos técnicos
- Stack atual: React + TypeScript + Vite + Tailwind; testes com Vitest (124 passando em 02/12).
- Validar sempre com `npm run typecheck`, `npm test`, `npm run build` e `npm run build:previa`.
- Repositório público: nada de dado pessoal, chave ou `.env`. Não instalar pacote sem perguntar.
- Publicação: GitHub Pages pela `main`, só com aprovação do Paulo.

## 7. Fora do escopo
- Pagamento, planos, assinatura, preços ou qualquer cobrança.
- Back-end de conta, de investigação e de monitoramento (o motor de análise ainda não existe).
- Mudanças no mapa de relações (continua protegido).

## 8. Decisões do Paulo (03/12/2026)
- Escopo aprovado: A (telas de conta), B (6 estados), C (acessibilidade), D (SEO e segurança) e E (landing no v3).
- A landing deixa de ser área protegida. O mapa de relações continua protegido.
- Trabalho na branch `iris/v3-redesign`; só vai para a `main` depois da aprovação do Paulo.
- Nada de pagamento, plano ou assinatura.
