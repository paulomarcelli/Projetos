# IRIS: arquitetura do frontend

Como o frontend está organizado hoje (30/12/2026), por que, e onde ele encosta no servidor.
Tokens, telas e regras visuais: [`redesign-v3/design-system-v3.md`](redesign-v3/design-system-v3.md).

## Stack

React 19, TypeScript, Vite 8, Tailwind CSS 4, react-router, lucide-react (ícones), Motion e Animate UI (carregados sob
demanda), Vitest + Testing Library. A verificação estática é o `tsc -b`, com `noUnusedLocals` e `noUnusedParameters`.

## Estrutura

A regra: **páginas compõem, componentes sabem de um assunto, serviços falam com a rede.**

```
frontend/src/
├── app/            entrada, roteador, porta de entrada (login) e a plataforma (/app), com uma tela por arquivo
├── pages/          uma pasta por área; só juntam peças e carregam dados
│   ├── Landing/  Autenticacao/        fora da plataforma
│   ├── Research/                      início, conversa, histórico, base de conhecimento, documento, favoritos
│   ├── Analysis/                      a análise e a página de um cenário
│   ├── Relations/  LinhaDoTempo/  Monitoramento/
│   └── Ajuda/  Configuracoes/  SistemaDeDesign/
├── components/
│   ├── layout/         moldura, menu lateral, cabeçalho
│   ├── v3/  ui/  common/   peças genéricas (primitivos, caixa de pergunta, segmentado, painel lateral, avisos)
│   ├── analysis/
│   │   ├── v3/             a análise: Entender, Futuros, Fundamentos, cenário, sinais, conversa ao lado
│   │   ├── conversa/       motor da conversa (fora do React) e histórico deste navegador
│   │   ├── investigacao/   contexto compartilhado, estrutura e carregamento
│   │   └── exportacao/     policy brief
│   ├── relations/      motor/ (o mapa) e geo/ (cartografia)
│   ├── tempo/          linha do tempo
│   ├── research/       consulta/ (nova investigação), historico/, base-cientifica/
│   ├── autenticacao/   peças das telas de conta
│   └── landing/        seções da página inicial
├── services/       ÚNICO ponto de contato com a rede
├── lib/            policy brief (texto, ABNT, Markdown) e leituras teóricas
├── hooks/  store/  utils/  config/  types/  styles/
├── previa/         a análise de exemplo e a demonstração, só na prévia estática
├── dev/            dados de pior caso, só em desenvolvimento
└── test/
```

Não há biblioteca de estado nem de dados: o tema e o menu vivem em `store/preferencias.ts`, a análise aberta em
`analysis/investigacao/contexto.tsx`, e as leituras do servidor em `hooks/useDados.ts`.

## Endereços

As rotas estão em `config/rotas.ts` e a lista de telas em `app/Plataforma.tsx`. A inicial vem no primeiro arquivo; as
outras chegam depois, uma por arquivo.

- `/app` começa uma investigação; `/app/conversas/:id` é a conversa com a análise ao lado.
- `/app/investigacoes/:id` abre a análise (`?parada=entender|futuros|fundamentos` rola até a parte) e
  `/app/investigacoes/:id/cenarios/:letra`, um futuro.
- `/app/relacoes`, `/app/linha-do-tempo` e `/app/monitoramento` mostram uma análise, escolhida no alto (`?analise=`).
- `mapas`, `cenarios`, `sinais` e `noticias` são endereços antigos e redirecionam. A Central de notícias saiu em
  04/12/2026: as notícias entram dentro de cada análise.

## A conversa e a análise

1. `services/conversa.ts` manda a pergunta e lê os eventos do servidor (SSE). Na prévia, responde a demonstração.
2. `analysis/conversa/motor.ts` acompanha as etapas e grava as respostas fora do React: a primeira pergunta troca de
   página, e o processamento continua.
3. `analysis/conversa/historico.ts` guarda as conversas neste navegador, só com referências às análises. As análises
   ficam na conta, no servidor.
4. O resultado entra em `ProvedorDoResultado`, que monta os índices uma vez. As áreas consultam, não copiam.

A conversa fica à esquerda e a análise, à direita. Em tela estreita, abas Conversa e Análise.

## Integração com o servidor

| Servidor | Frontend |
|---|---|
| `/auth/*` | `services/autenticacao.ts`, `sessao.ts`, `csrf.ts`: conta, sessão por cookie e proteção de formulário |
| `POST /conversation/ask` | `services/conversa.ts`: cria a análise e responde às perguntas seguintes |
| `/prospective/analyses` | `services/analises.ts`: lista, abre e apaga as análises da conta |
| `GET /graph/countries` | `services/grafo.ts`: as relações de hoje no mapa |
| `/documents`, `/search` | `services/api.ts`: base de conhecimento, envio, leitura e busca nos textos |
| `/health/ready` | `services/api.ts`: estado do serviço no menu e em Configurações |

Em desenvolvimento, o Vite encaminha esses caminhos para `API_URL` (padrão `http://127.0.0.1:8000`). Nenhuma chave de
API existe no frontend.

O servidor tem mais do que a tela usa: exportar os dados e apagar a conta (`/auth/meus-dados`, `/auth/apagar-conta`), a
evolução e os sinais do grafo (`/graph/evolution`, `/graph/signals`), o catálogo de fontes de RI (`/fontes`) e o monitor de
gastos (`/optimizer/*`). Ver [`docs/BACKEND.md`](../../docs/BACKEND.md).

## O que ainda depende do servidor

- **Recuperar senha e confirmar e-mail:** respondem 503 até haver envio de e-mail. A tela diz isso.
- **Conferência automática dos sinais:** não existe. No Monitoramento, quem marca o que viu é a pessoa.
