# Iris v3 · Diagnóstico e plano do redesign (01/12/2026)

## 1. Arquitetura atual
- **Frontend:** React 19, React Router 8, Vite 8, Tailwind 4 (`@theme` em `src/styles/variaveis.css`), TypeScript 7 e Vitest.
  - Ícones: lucide-react, com Font Awesome em poucos pontos.
  - Mapa: d3-geo e topojson.
  - A landing e as telas de conta usam o Motion.
- **Temas:** `data-tema="claro"` no `<html>` troca só os valores dos tokens. O escuro é o padrão. A preferência fica em
  `src/store/preferencias.ts` (tema, tamanho de texto em 3 níveis, largura do menu). O `index.html` aplica a preferência
  antes da primeira pintura.
- **Backend real hoje:**
  - `/health` e prontidão.
  - Base de conhecimento: listar, obter, enviar e remover documentos, mais o resumo.
  - Conversa com a Iris: `perguntar()`, um gerador em streaming em `services/conversa.ts`.
  - A autenticação ainda não tem API (`services/autenticacao.ts` diz isso).
- **Sem API ainda:** investigações processadas, monitoramento, notícias e linha do tempo global.
  - Hoje as investigações vêm de três lugares: o exemplo da prévia (`src/previa/`, só no build `previa`), as conversas
    salvas no navegador e os rascunhos.
  - Pelo brief, essas telas ganham **estados vazios honestos**, nunca dados fictícios.

## 2. Rotas (`src/app/roteador.tsx`, `src/config/rotas.ts`)
| Rota | Tela | Situação no redesign |
|---|---|---|
| `/` | Landing | **PROTEGIDA** |
| `/entrar`, `/criar-conta`, `/recuperar-senha`, `/redefinir-senha` | Conta (usam peças da landing) | Só o painel do formulário; peças da landing intocadas |
| `/app` | Início (hoje: conversa nova) | Vira **Visão geral** (dashboard); a conversa nova vai para "Nova investigação" |
| `/app/nova` | Formulário com parâmetros | Vira a **Nova investigação conversacional** |
| `/app/conversas/:id` | Conversa | Redesenho (o motor e o histórico ficam) |
| `/app/investigacoes` | Minhas investigações | Redesenho |
| `/app/investigacoes/:id` | Análise | **Prioridade máxima**: 6 seções com navegação interna e chat lateral |
| `/app/investigacoes/:id/cenarios/:cenario` | Cenário | **Exploração por camadas** |
| `/app/relacoes/:id?` | Mapa de relações | **PROTEGIDA** (só o item do menu aponta para ela) |
| `/app/base-cientifica(/:id)` | Base de conhecimento | Redesenho |
| `/app/monitoramento`, `/app/noticias`, `/app/ajuda` | Módulos | Redesenho (vazios honestos) |
| `/app/configuracoes(/acervo)` | Configurações | Redesenho |
| `/app/design-system` | Vitrine do DS | Atualizar para o v3 |
| (nova) `/app/linha-do-tempo` | Linha do tempo | Nova tela, com vazio honesto até haver API |

## 3. Áreas protegidas (não editar)
**Mapa de relações:**
- `src/components/relations/**`: MapaGeopolitico, MapaMundo, Territorios, LegendaDoMapa, LeituraDoMapa, ListaDeRelacoes,
  Gramatica, apoioDoMapa e `geo/*`.
- `src/pages/Relations/PaginaRelacoes.tsx`.
- Scripts `gerar-mapa`, `gerar-regioes` e `gerar-globo`.
- Os tokens de cartografia (`--color-terra*`, `--color-no`, `--color-luz`, `--color-mapa-*`).
- As regras CSS do mapa em `globais.css` (`.no-pais` etc.).

**Onde o mapa aparece embutido** (o componente fica; a moldura nova não pode mudar o mapa):
- `analysis/secoes/SecaoExploracao.tsx`
- `analysis/conversa/resposta/Exploracao.tsx`
- `analysis/prospectiva/DetalheDoCenario.tsx` (MapaMundo)

**Landing:**
- `src/pages/Landing/PaginaLanding.tsx`.
- `src/components/landing/**` (inclui `landing.css`, que redefine os tokens dentro da landing, e `globo/`).

**Risco de efeito indireto:** o mapa e a landing leem os tokens globais (`bg-abismo`, `text-texto`, `border-linha`...).
- **Proteção técnica:** os tokens v3 entram com nomes novos, aplicados por escopo (`.iris-v3`).
- Os tokens antigos não mudam de valor.
- Onde o mapa é embutido, ele fica dentro de um invólucro `.escopo-mapa`, que devolve os valores antigos.
- A landing já tem escopo próprio.
- **Verificação:** capturas antes/depois da landing e de `/app/relacoes`, nos dois temas.

## 4. Peças que se reaproveitam
- **Lógica:**
  - `useInvestigacao`, o contexto `useResultado` e os tipos em `src/types/*`.
  - O motor da conversa (`conversa/motor.ts`, `services/conversa.ts`, `historico.ts`).
  - `useMinhasInvestigacoes` e `useRascunhos`.
  - O store de preferências (tema e texto), o `ProvedorDeNotificacoes` e `utils/*`.
- **Peças de UI:** EstadoVazio, Carregando, ErroDeCarregamento, Epistemico (rótulos fato/hipótese/incerteza), Origem,
  CartaoFonte e Evidencias. A pele muda; a lógica fica.
- **Dados de exemplo da prévia:** continuam só no build `previa`.

## 5. Decisões anteriores do Paulo e como ficam
- **Mapa e logo:** ficam como estão. A logo é decisão pendente dele.
- **Tipografia:** a Source Serif 4 nos títulos continua e combina com o "editorial analítico". O sans das telas é a Inter.
- **Cor:**
  - O ouro sai das telas analíticas.
  - A nova paleta-base é petróleo, ardósia, papel e areia.
  - O vinho/ameixa passa a ser opcional e só vira, no máximo, a cor semântica de um cenário. A Sofia decide e anota.
- **Linha do tempo:** a do Figma, já aprovada, é a base da tela de linha do tempo.

## 6. Plano de execução
1. **Sofia** (design, Figma + Affinity):
   - Design system v3: tokens claro/escuro, tipografia, espaçamento e componentes.
   - Telas-chave no Figma: shell, dashboard, nova investigação, análise (6 seções), cenários (3 camadas), chat lateral,
     monitoramento, linha do tempo, base de conhecimento e configurações.
   - Grafismos institucionais no Affinity.
   - Entrega a especificação em `docs/redesign-v3/design-system-v3.md`.
2. **Karol** (frontend), implementando nas etapas do brief:
   - Shell e sidebar; dashboard; nova investigação; análise; cenários; chat; impactos e referências.
   - Depois monitoramento, linha do tempo, base, configurações e as demais telas.
   - Tudo preservando a lógica e as integrações.
3. **Validação:**
   - `tsc`, `vitest` e `build`.
   - Capturas nos dois temas em 375/768/1280/1600.
   - Áreas protegidas iguais antes e depois.
   - Contraste AA e navegação por teclado.

**Backup** do `src/` anterior ao redesign: fora do repositório (pasta temporária da sessão). Nada é commitado.
