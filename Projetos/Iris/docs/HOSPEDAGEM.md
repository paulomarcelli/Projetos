# Hospedagem da Iris no Render (Fase 6)

Tudo está **preparado** no repositório. Nada foi criado no Render nem no Google: os passos abaixo
são para o Paulo. Nenhuma chave vai para arquivo; todas ficam no painel do Render.

## Como fica

```
navegador ──HTTPS──▶ iris.seudominio.com.br (Render, serviço web "iris", Docker)
                       ├─ /            frontend (build do Vite, servido pela própria API)
                       ├─ /auth/*      login (e-mail e senha, Google)
                       └─ /documents, /news, /search, /graph, /prospective, /conversation, /optimizer
                     ──rede privada──▶ Postgres gerenciado "iris-db" (pgvector)
```

- **Um serviço, uma origem.** O frontend e a API saem do mesmo domínio: sem CORS, e o cookie de
  sessão é de primeira parte (`__Host-iris_sessao`, httpOnly, Secure, SameSite=Lax).
- **SSE sem buffer.** A conversa responde com `X-Accel-Buffering: no` e `Cache-Control: no-cache`.
- **Migrações no deploy.** O contêiner roda `alembic upgrade head` antes de subir a API
  (`infra/iniciar.sh`). Se a migração falhar, a API não sobe e o Render mantém a versão anterior.
  Todas as migrações só acrescentam.
- **Conferência de saúde:** `GET /health`.
- **Deploy manual por enquanto:** `autoDeploy: false` no `render.yaml`. Juntar na `main` não
  publica nada; o deploy é pelo botão **Manual Deploy** até o Paulo decidir.
- **Cabeçalhos de segurança** em toda resposta: HSTS, CSP (`script-src 'self'` mais o hash do
  script do tema, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `nosniff` e
  `Referrer-Policy`. `/docs` e `/openapi.json` ficam fechados em produção.
- Arquivos: `Dockerfile`, `.dockerignore`, `infra/iniciar.sh` e `render.yaml` (nesta pasta; o
  `render.yaml` da raiz do repositório é o da Luna e não muda).

Conferido aqui: a imagem foi construída e rodada contra um Postgres 16 com pgvector. As 10
migrações passaram, `/health` respondeu 200, `/` e `/app` devolveram o HTML do frontend, e os
arquivos de `/assets` saíram com cache imutável. Também funcionaram o cadastro, `/auth/eu` com e
sem sessão, a recusa de pedido de outra origem e a do POST sem CSRF, o 401 sem login,
`X-Accel-Buffering: no` na conversa e a saída da conta. A memória parada ficou em 162 MiB, com
embeddings desligados. Isso foi antes das correções da revisão rev6, que não foram reconstruídas
em Docker: só os testes rodaram.

## Passo a passo (Paulo)

### 1. Conta no Render

1. Crie a conta em render.com (pode entrar com o GitHub).
2. Autorize o Render a ler o repositório `Projetos`.

### 2. Criar o serviço pelo Blueprint

1. No painel: **New → Blueprint**, escolha o repositório e a branch `main` (depois de juntar a
   `iris/login`).
2. Em **Blueprint path**, informe `Projetos/Iris/render.yaml`.
3. O Render mostra o que vai criar: o serviço web `iris` (plano `0.5c-512mb`) e o banco `iris-db`
   (plano `0.1c-256mb`, Postgres 16), ambos em `virginia`. Confira os preços na tela antes de
   aceitar: os dois são pagos.
4. Ele pede os valores marcados como `sync: false`:
   - `DEEPSEEK_API_KEY`: a chave da DeepSeek.
   - `IRIS_URL_PUBLICA`: o endereço final, com `https://` e sem barra no fim (ex.:
     `https://iris.seudominio.com.br`). Se o domínio ainda não estiver pronto, use o endereço
     `https://iris-xxxx.onrender.com` que o Render mostrar e troque depois.
   - `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`: do passo 4 (podem ficar vazios no começo; o botão
     do Google só aparece quando os dois existem).
5. `IRIS_SESSION_SECRET` e `OPTIMIZER_ADMIN_TOKEN` são gerados pelo próprio Render. Não precisa criar.

### 3. Domínio próprio

1. No serviço `iris`: **Settings → Custom Domains → Add**, digite `iris.seudominio.com.br`.
2. No provedor do domínio, crie o registro que o Render indicar (para subdomínio, um `CNAME`
   apontando para `iris-xxxx.onrender.com`).
3. Espere o Render mostrar o domínio como verificado e o certificado HTTPS emitido.
4. Ajuste `IRIS_URL_PUBLICA` para o domínio final, se ainda estiver com o `onrender.com`.

### 4. Cliente OAuth do Google

1. Em console.cloud.google.com, crie um projeto (ex.: "Iris").
2. **APIs e serviços → Tela de consentimento OAuth** (Google Auth Platform):
   - tipo **Externo**;
   - nome "Iris", e-mail de suporte e domínio autorizado `seudominio.com.br`;
   - escopos: só `openid`, `email` e `profile` (não exigem verificação do Google);
   - enquanto estiver em **Teste**, só os e-mails cadastrados como testadores entram. Para abrir a
     todos, publique o app.
3. **Credenciais → Criar credenciais → ID do cliente OAuth → Aplicativo da Web**.
4. **Origens JavaScript autorizadas:**
   - `https://iris.seudominio.com.br`
   - `http://localhost:5173` (desenvolvimento)
5. **URIs de redirecionamento autorizados**, exatamente assim:
   - `https://iris.seudominio.com.br/auth/google/retorno`
   - `http://localhost:5173/auth/google/retorno` (desenvolvimento com o Vite)
   - `http://localhost:8000/auth/google/retorno` (opcional: a imagem Docker rodando na máquina)
   - se for testar antes do domínio: `https://iris-xxxx.onrender.com/auth/google/retorno`
6. Copie o **ID do cliente** e a **chave secreta do cliente** para `GOOGLE_CLIENT_ID` e
   `GOOGLE_CLIENT_SECRET` no Render (**Environment**). Salvar reinicia o serviço.

O endereço de retorno é `IRIS_URL_PUBLICA + /auth/google/retorno`. Sem `IRIS_URL_PUBLICA`, vale o
endereço pelo qual o pedido chegou. Se o Google mostrar `redirect_uri_mismatch`, o endereço não
bate letra por letra (`https`, barra no fim, `www`).

### 5. Conferir depois do primeiro deploy

1. `https://iris.seudominio.com.br/health` responde `{"status":"ok"}`.
2. A página abre, **Criar conta** funciona e a conta aparece logada.
3. **Entrar com o Google** leva ao Google e volta para `/app`.
4. Uma pergunta na conversa chega aos poucos (SSE), não toda de uma vez no fim.
5. **IP do cliente** (os limites por IP dependem dele). A API usa o **último** item do
   `X-Forwarded-For`, que é o que o Render acrescenta (`IRIS_PROXY_SALTOS=1`). Os itens à esquerda
   vêm do cliente e não valem; o uvicorn roda com `--no-proxy-headers`. Para conferir, mande seis
   logins errados para o mesmo e-mail, cada um com um `X-Forwarded-For` falso diferente:
   `curl -H 'X-Forwarded-For: 10.0.0.N' -H 'Content-Type: application/json' -d '{"email":"teste@exemplo.org","senha":"x"}' https://iris.seudominio.com.br/auth/entrar`.
   A 6ª deve dar **429**. Se der 401, o Render pôs mais de um salto à frente (por exemplo, uma CDN):
   suba `IRIS_PROXY_SALTOS` para 2 e repita.

## Variáveis

| Variável | Onde | Para quê |
|---|---|---|
| `DATABASE_URL` | gerada do banco | conexão pela rede privada |
| `IRIS_SESSION_SECRET` | gerada | assina o cookie do fluxo do Google |
| `OPTIMIZER_ADMIN_TOKEN` | gerada | cabeçalho `X-Iris-Admin` do administrador: aprova documento em revisão, vê o gasto de todos e manda coletar notícias |
| `IRIS_URL_PUBLICA` | painel | endereço de retorno do Google e origem aceita |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | painel | login com o Google |
| `DEEPSEEK_API_KEY` | painel | conversa, análises, resumos |
| `IRIS_EXIGIR_LOGIN=true` | render.yaml | sem sessão, tudo menos `/health`, `/auth` e o frontend dá 401; `/docs` e `/openapi.json` fechados |
| `IRIS_COOKIE_SEGURO=true` | render.yaml | cookies `Secure` com prefixo `__Host-` |
| `IRIS_PROXY_SALTOS=1` | render.yaml | IP do cliente = último item do `X-Forwarded-For` (o do Render) |
| `APP_ENV=production` | render.yaml | exige `IRIS_URL_PUBLICA` (sem ela, a API não sobe) e fecha `/docs` |
| `EMBEDDINGS_BACKEND`, `RERANK_BACKEND` = `desligado` | render.yaml | busca só BM25 (ver abaixo) |

## Limites e decisões em aberto

- **Embeddings e rerank locais estão desligados.** Os modelos têm cerca de 1,1 GB e 0,5 GB e não
  foram medidos em 512 MB. Para ligar, use um plano com mais memória (ex.: `1c-2g`), mude as duas
  variáveis para `local` e meça a memória no painel. Sem disco persistente, os modelos são
  baixados de novo a cada deploy.
- **PDFs enviados somem a cada deploy.** O disco do serviço é efêmero. Para guardar uploads, crie
  um **Persistent Disk** montado em `/app/data`; ele é pago e só existe em planos pagos.
- **O coletor de notícias** (`python -m daily_intelligence.worker`) não roda no serviço web. Ele
  seria um **Background Worker** à parte, com a mesma imagem e as mesmas variáveis.
- **A base de documentos é compartilhada.** Com login, qualquer conta pode enviar e apagar
  documentos. Antes de abrir o cadastro ao público, decida se só administradores enviam e apagam.
- **Recuperação de senha e confirmação de e-mail** respondem "indisponível" até haver um serviço
  de envio de e-mail.
- **O cadastro ainda revela se o e-mail existe** (M3 da rev6, limitação conhecida). A resposta é
  a mesma (`{"ok": true}`), mas só a conta nova recebe a sessão. Não dá para esconder isso sem
  mentir ("conta criada" sem conta) ou sem confirmar por e-mail. O que contém a enumeração é o
  limite por IP (20 em 15 min), que agora vale de verdade (S2). Isso se fecha com o envio de
  e-mail: os dois casos responderiam "confira o seu e-mail".
- **Limites de login:** 5 por e-mail **vindo do mesmo IP** (quem erra de outro IP não tranca o
  dono, M2), 50 por e-mail somando todos os IPs, e atraso crescente a partir da 6ª tentativa no
  total (até 3 s). Quem divide o IP com o atacante (mesma rede, NAT) ainda pode ser trancado por
  15 minutos.

## Rodar a imagem na máquina (opcional)

```bash
cd Projetos/Iris
docker build -t iris .
docker run --rm -p 8000:8000 \
  -e DATABASE_URL=postgresql+psycopg://iris:SENHA@host.docker.internal:5432/iris \
  -e IRIS_SESSION_SECRET="$(openssl rand -base64 32)" \
  -e IRIS_URL_PUBLICA=http://localhost:8000 \
  -e IRIS_COOKIE_SEGURO=false -e EMBEDDINGS_BACKEND=desligado -e RERANK_BACKEND=desligado \
  iris
```

Em `http://` (sem TLS), use `IRIS_COOKIE_SEGURO=false`, senão o navegador descarta os cookies.
