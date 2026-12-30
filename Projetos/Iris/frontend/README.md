# Iris: interface

Interface web da Iris: React 19, Vite, TypeScript e Tailwind CSS 4.

- **Como o código está organizado e onde encosta no servidor:** [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md)
- **Sistema visual e regras das telas:** [`docs/redesign-v3/design-system-v3.md`](docs/redesign-v3/design-system-v3.md)
- **Servidor, rotas e limites:** [`../docs/BACKEND.md`](../docs/BACKEND.md)

## Telas e endereços

| Endereço | Tela |
|---|---|
| `/` | Página inicial |
| `/entrar`, `/criar-conta` | Conta com e-mail e senha ou Google |
| `/recuperar-senha`, `/redefinir-senha` | Prontas, à espera do envio de e-mail no servidor; a tela diz isso |
| `/app` | Início: a pergunta sobre um futuro |
| `/app/nova` | A pergunta com parâmetros; também retoma um rascunho (`?rascunho=`) |
| `/app/conversas/:id` | A conversa à esquerda e a análise à direita |
| `/app/investigacoes` | Análises da conta, conversas e rascunhos |
| `/app/investigacoes/:id` | A análise: Entender, Futuros e Fundamentos (`?parada=`) |
| `/app/investigacoes/:id/cenarios/:letra` | Um futuro, por inteiro |
| `/app/relacoes` | Mapa de relações: Hoje, A, B e C; mapa, comparação ou tabela |
| `/app/linha-do-tempo` | O que já aconteceu e os três futuros, ano a ano |
| `/app/monitoramento` | Os sinais a observar, em ordem de prazo |
| `/app/base-cientifica`, `/app/base-cientifica/:id` | Base de conhecimento e leitor do documento |
| `/app/favoritos`, `/app/ajuda`, `/app/configuracoes` | Páginas de apoio |
| `/app/configuracoes/acervo` | Envio e remoção de documentos |
| `/app/design-system` | Referência visual |

## O que é real e o que não existe

| Área | Situação |
|---|---|
| Análise, conversa, cenários, sinais, mapa e linha do tempo | **Reais**, com a API e uma chave de IA no servidor. Sem a chave, a tela avisa antes de a pessoa escrever e guarda o rascunho |
| Conta, análises guardadas e apagar análise | **Reais** |
| Base de conhecimento: envio, leitura e busca nos textos | **Real** |
| Relações de hoje no mapa | **Reais**: a análise somada à base de relações do servidor |
| Conversas, rascunhos, favoritos e marcas nos sinais | Ficam **neste navegador** |
| Conferência automática dos sinais | Não existe: quem marca é a pessoa |
| Recuperar senha por e-mail | Não existe envio de e-mail no servidor |
| Exportar os dados e apagar a conta | Existem na API; a tela ainda não tem o botão |

Nada na interface mostra probabilidade em número. Todo fato leva à fonte.

## Executar

Pré-requisito: a API rodando em `http://127.0.0.1:8000` (veja o README da raiz).

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (as chamadas à API passam pelo proxy do Vite)
```

Para outra porta ou máquina da API: `API_URL=http://host:porta npm run dev`.

Build de produção (`dist/`):

```bash
npm run build
npm run preview        # serve o build em http://localhost:4173, com o mesmo proxy
```

Prévia estática (sem servidor, para mostrar a interface):

```bash
npm run build:previa   # gera dist-previa/ com caminhos relativos e HashRouter
```

A prévia usa `src/previa/`: documentos de exemplo e **uma análise de exemplo**, um contrafactual elaborado com IA a partir de
fontes reais lidas na íntegra. Ela aparece marcada como exemplo e não responde à pergunta digitada. O envio e a remoção de
documentos ficam desativados. O build normal não inclui nada disso.

### Como a versão publicada chega à API

A interface chama a API por caminhos relativos (`/conversation/ask`, `/prospective/analyses/{id}`, `/graph/countries`,
`/documents`…) prefixados por `VITE_API_BASE` (`src/config/env.ts`). Há dois jeitos, e a hospedagem ainda não foi
decidida (Render ou domínio próprio):

1. **Mesma origem (recomendado, e o que o `Dockerfile` faz):** `VITE_API_BASE` vazio; a própria API entrega o `dist/`
   (`IRIS_FRONTEND_DIST`). Não precisa de CORS. Se houver um proxy na frente, atenção: a conversa usa Server-Sent Events, e o proxy não pode guardar a resposta em
   buffer (no nginx, `proxy_buffering off`; a API já manda `X-Accel-Buffering: no`).
2. **Outra origem:** `VITE_API_BASE=https://api.exemplo` no build. **Hoje não funciona**: a API não tem CORS. Exige
   liberar a origem da interface na API antes.

A prévia publicada (`build:previa`) não chama API nenhuma.

## Testes e verificações

```bash
npm test               # vitest
npm run typecheck
```

### Dados de pior caso (só em desenvolvimento)

Com `npm run dev`, um alternador no rodapé troca a fonte dos documentos entre:

- **API real**;
- **Pior caso**: 1.284 documentos, títulos de 180 caracteres, nomes compostos, árabe, chinês e
  vietnamita, arquivos sem título, falhas e um documento de 1.284 páginas;
- **Vazio**;
- **Um item**.

Também funciona pela URL: `?dados=pior`, `?dados=vazio` ou `?dados=um`. Esses dados não entram no
build de produção.
