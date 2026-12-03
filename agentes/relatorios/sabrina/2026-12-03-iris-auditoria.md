**Veredito: aprovado com ressalvas.** Nenhum problema crítico. Há 6 médios para corrigir antes de publicar e 14 baixos.
Não achei segredo, `.env` nem HTML montado com texto de fora, e o site não tem nada de pagamento.

# Iris v3: auditoria antes de publicar (acessibilidade, SEO e segurança do front)

- **Data:** 03/12/2026 · **Quem:** Sabrina (QA e segurança)
- **Onde:** worktree `/home/user/iris-v3`, branch `iris/v3-redesign`, commit `54c8cf0`, pasta `Projetos/Iris/frontend`
- **Escopo:** itens C e D do `docs/redesign-v3/prd-completar-site.md`, mais a busca por pagamento (§7). Li também a
  `PASSAGEM.md`. Não mudei nenhuma linha da aplicação.

## 1. Como foi testado

| O quê | Como |
|---|---|
| Instalação | `npm ci` (152 pacotes, nenhum pacote novo) |
| Tipos e testes | `npm run typecheck` e `npm test` |
| Builds | `npm run build` (o build normal, com `BrowserRouter`) e `npm run build:previa` (o que vai para o GitHub Pages, com `MemoryRouter`) |
| Navegador | Playwright 1.63 (o global da máquina) com o Chrome do sistema. Não rodei `playwright install`. Servi `dist/` com `vite preview` (porta 4173) e `dist-previa/` com um servidor estático (porta 4174). |
| Telas | Landing; as quatro telas de conta (`/entrar`, `/criar-conta`, `/recuperar-senha` e `/redefinir-senha`, com e sem `?token=`); as dez telas da plataforma (`/app`, `/app/nova`, investigações, base, linha do tempo, monitoramento, notícias, ajuda, favoritos e configurações); e, na prévia, `#app`, `#investigacao` e `#cenario-a`. São 19 telas. |
| Acessibilidade | O `axe-core` não está nas dependências, então a conferência foi manual, com scripts meus. Em cada tela, nos dois temas: nome acessível de todo elemento interativo, rótulo dos campos, `alt`, ids duplicados, landmarks, h1, link de pular e tamanho dos alvos. O contraste foi calculado por WCAG em todo texto visível, com a cor convertida pelo canvas para funcionar com `oklch`. Na landing, que tem fundo em gradiente, medi o texto contra o fundo fotografado com o texto escondido. Para o teclado, percorri cada tela com Tab, uma parada por vez, e registrei o indicador de foco, se o foco estava visível ou coberto e se o ciclo voltava ao começo. Para o movimento, comparei as animações em curso com `reducedMotion: reduce` e sem ele. Testei também a validação dos formulários de conta (envio vazio e envio preenchido). |
| Capturas | 1280 nos dois temas para as 19 telas; 390 × 844, 1280 e 1920 nos dois temas para a landing, entrar, criar conta, `#app` e `#investigacao`; e o foco em cada passo crítico. Ficaram no scratchpad desta sessão, fora do repositório, em `/tmp/claude-0/-home-user-Projetos/a094813e-63a8-536d-b10b-cd6f71fc860f/scratchpad/out/capturas/` (73 arquivos). Os scripts estão na pasta irmã `auditoria/`. |
| Segurança | `git grep` e `git log -p --all` em `Projetos/Iris` (559 commits no repositório) com padrões de chave (AWS, OpenAI, Anthropic, GitHub, Google, Slack, chave privada e URL de banco com senha). Busquei `innerHTML`, `dangerouslySetInnerHTML`, `eval`, `target="_blank"`, scripts e domínios externos no código e no build, e rodei `npm audit`. |
| Publicado | `curl` no site publicado (só leitura) para conferir `robots.txt`, `sitemap.xml` e as rotas. |

## 2. Saída dos comandos

```text
npm run typecheck   → tsc -b · exit 0 (sem erros)
npm test            → Test Files 7 passed (7) · Tests 124 passed (124) · exit 0
                      (o stderr tem avisos do jsdom "Not implemented: Window's scrollTo()": ruído, não é falha)
npm run build       → ok · aviso: index-*.js com 790 kB (244 kB gzip), acima de 500 kB
npm run build:previa→ ok · o mesmo aviso de tamanho
npm audit           → 1 high: react-router 8.0.0–8.5.0
                      GHSA-2rq8-3rm6-2w8f (DoS na renderização SSR) e GHSA-qhgm-jj2j-75wj (prototype pollution no
                      desserializador turbo-stream). Correção: 8.5.1 ou mais nova. Instalado: 8.5.0.
```

Console do navegador: **zero erros** na prévia e nas telas de conta. Nas telas `/app` do build normal aparecem `502 Bad
Gateway`, que é o proxy do `vite preview` tentando chegar a uma API que não existe aqui. Isso é esperado, e a tela mostra
o estado vazio honesto.

## 3. O que passou

- **Teclado:** todas as telas fecham o ciclo de Tab, sem armadilha. Todo elemento focado tem indicador visível (contorno
  de 2 px ou sombra). Nas entradas de `/entrar`, o indicador é a troca da cor da borda (veja o B11). Nenhum foco fica
  coberto por cabeçalho fixo; dois casos que o script marcou em `#cenario-a` eram efeito da rolagem suave e sumiram
  quando esperei a rolagem terminar.
- **Link "Pular para o conteúdo"** na landing e na plataforma, visível ao receber foco (captura
  `foco-landing-0.png`). Na troca de rota, o foco vai para o `<main>` (`LayoutDoApp.tsx:109`) ou para o h1 nas telas de
  conta (`LayoutConta.tsx:36`).
- **Nomes acessíveis:** nenhum botão, link ou campo sem nome nas 19 telas. O único que o script apontou (o link da
  marca nas telas de conta) era falso positivo: o SVG tem `role="img"` e `aria-label="Iris"`.
- **Formulários de conta:** rótulo de verdade em todos os campos, `autocomplete` certo (`email`, `new-password` e
  `current-password`), erro com `aria-invalid` + `aria-describedby` + `role="alert"` e foco no primeiro campo com erro.
  O "indisponível" é honesto: o login nunca finge sucesso.
- **Contraste:** 0 falhas reais em 1.390 medições de texto nas telas de conta e da plataforma, somando os dois temas. As 4 marcadas são
  o mesmo botão desabilitado (B10), visto em duas telas e nos dois temas, e o WCAG isenta controle desabilitado. Na landing, medida contra o fundo real, todos os textos passam. Os
  "1,0" do script eram títulos em gradiente (`background-clip: text`), que na captura aparecem com contraste alto.
- **Movimento reduzido:** com `reduce`, as animações contínuas param (pulso, brilho, cursor, globo e faixa). Sobra só o
  esmaecer do globo da landing, que dura 1,6 s e acontece uma vez (a Motion com `reducedMotion="user"` tira o
  deslocamento e mantém a opacidade). A plataforma tem ainda a preferência "movimento reduzido" nas Configurações.
- **Landmarks:** a landing e a plataforma têm `main`, `nav` com nome e `aside`. As telas de conta, exceto `/entrar`,
  têm `main`.
- **Sem rolagem horizontal** em 390, 1280 e 1920.
- **Abas da análise** (`PainelDaAnalise.tsx`): `tablist`/`tab`/`tabpanel` com `aria-selected`, `aria-controls` válido
  e setas. O divisor tem `role="separator"` com valor, texto do valor e setas, Home e End.
- **Segurança:**
  - nenhuma chave no código, no build ou no histórico do front;
  - `.env` nunca foi versionado (só os `.env.example`, sem valor real, e o `.gitignore` cobre `.env` e `.env.*`);
  - nenhum `innerHTML` com texto de fora;
  - nenhum script ou fonte de terceiros: as fontes vêm do `@fontsource`, dentro do build, e o build não tem nenhum
    `<script src>` externo;
  - a imagem `plenario.webp` não tem EXIF;
  - os fixtures de desenvolvimento (`src/dev`) não entram em nenhum dos dois builds.
- **SEO básico do `index.html`:** `lang="pt-BR"`, `meta description`, `viewport` e `theme-color` nos dois temas. A
  landing tem um h1 só ("Entenda o presente. Explore os futuros."), e cada tela de conta e da plataforma tem o seu h1
  único. A exceção é o cenário (M6).

### Pagamento, plano, preço e assinatura: confirmado que não existe

Busquei em `src/`, `index.html` e `public/` por: pagamento, pagar, plano(s), preço(s), assinatura, assinante, checkout,
stripe, paypal, mercado pago, pix, cartão de crédito, billing, pricing, subscri, `R$`, premium, grátis/gratuito,
mensalidade e cobrança. Nenhuma ocorrência é de cobrança:

- "assinar" e "assinatura" aparecem como nome de função de inscrição em mudanças (`useSyncExternalStore`) e como
  "assinatura da marca";
- "plano" aparece nos dados de exemplo da prévia ("plano fiscal", "segundo plano").

A landing mostra o "Estado do projeto" (Disponível, Próxima fase, Planejada), sem preço. **Confirmado**: o front não
tem pagamento, plano, preço nem assinatura.

## 4. Problemas, por gravidade

Formato: **o que é**, onde (arquivo:linha), o risco em linguagem simples e a correção sugerida.

### Crítico

Nenhum.

### Médio

**M1. A versão publicada tem um endereço só: as telas de conta e da plataforma não têm URL.**
- **Onde:** `src/app/main.tsx:41` (`MemoryRouter` na prévia) e `.github/workflows/pages.yml:40-44` e `:81-83` (só a
  prévia vai para o GitHub Pages).
- **Comprovado no site:** `…/Projetos/Projetos/Iris/` responde 200 e `…/Projetos/Projetos/Iris/entrar` responde 404.
- **Risco:**
  - o Google só pode indexar a landing;
  - ninguém consegue mandar o link de "Entrar" ou de uma análise;
  - o botão Voltar do navegador sai do site em vez de voltar uma tela;
  - recarregar a página sempre volta para a landing.
- **Correção:** escolher com o Paulo entre duas opções.
  - (a) `HashRouter` na prévia (`#/entrar`): simples, mas o Google ignora o que vem depois do `#`;
  - (b) `BrowserRouter` com `basename` igual ao caminho do Pages, mais um `404.html` que devolve o app (o truque de SPA
    do GitHub Pages), e o `base` do Vite apontando para a subpasta.

  Para SEO, a (b) é a única que dá uma URL por tela.

**M2. O título da aba é o mesmo em todas as telas.**
- **Onde:** `index.html:20`. Nenhum `document.title` no `src/`.
- **Risco:** quem usa leitor de tela não ouve em que página entrou (WCAG 2.4.2), as abas e o histórico ficam todos
  iguais, e, com o M1 resolvido, cada rota apareceria no Google com o mesmo título.
- **Correção:** um hook `useTituloDaPagina("Entrar")` em cada página, no formato `"<Tela> · Iris"`, com o título da
  pergunta na análise.

**M3. Não há Open Graph, cartão do X nem `canonical`.**
- **Onde:** `index.html` (o `<head>`, linhas 3-21).
- **Risco:** o link compartilhado no WhatsApp, LinkedIn ou X aparece sem imagem e com texto genérico. Como a página é
  SPA, os robôs das redes sociais só leem o HTML estático, então a tag precisa estar no `index.html`.
- **Correção:**
  - colocar `og:title`, `og:description`, `og:type=website`, `og:url` (endereço absoluto do Pages), `og:image`
    (absoluta, 1200 × 630), `og:locale=pt_BR`, `twitter:card=summary_large_image` e
    `<link rel="canonical">`;
  - a imagem precisa ser desenhada (veja a parte da Sofia).

**M4. `react-router` 8.5.0 tem dois alertas de severidade alta no `npm audit`.**
- **Onde:** `package.json:27` (`"^8.5.0"`) e `package-lock.json`.
- **Risco:** **provável** que não seja explorável aqui. Os dois alertas tratam de renderização no servidor (SSR) e do
  desserializador de dados do modo framework, e a Iris roda só no navegador, em modo declarativo. Mesmo assim, o
  `npm audit` acusa "high", e não se publica com isso aberto. Li só o título dos alertas: a página completa não abriu
  daqui.
- **Correção:** subir para 8.5.1 ou mais nova (`npm install react-router@^8.5.1`). Fica dentro do intervalo que o
  `package.json` já permite, então não é pacote novo, mas muda o lockfile. Depois, rodar typecheck, testes e os dois
  builds.

**M5. `/entrar` não tem `<main>`, e o link da marca vem depois do formulário na ordem do Tab.**
- **Onde:** `src/components/common/sign-in-page.tsx:139-140` (a raiz é `div` e `section`) e
  `src/pages/Autenticacao/PaginaEntrar.tsx:69-71` (a marca e o "Voltar ao site" ficam depois do `SignInPage` no DOM).
- **Risco:** o leitor de tela não acha a região principal. Quem navega por teclado começa no e-mail e só chega à marca
  (que fica no topo da tela) no fim, uma ordem que não bate com o que se vê (WCAG 1.3.1 e 2.4.3). É a única tela de
  conta sem `main`.
- **Correção:** trocar a `section` do formulário por `<main>` (ou envolver a página) e mover o bloco da marca para
  antes do `SignInPage`, mantendo a posição absoluta.

**M6. A exploração do cenário não tem h1.**
- **Onde:** `src/components/analysis/v3/ExploracaoDoCenario.tsx:267`. O nome do cenário ("Pragmatismo alinhado") é
  `h2`, e o h1 da investigação some nessa visão.
- **Captura:** `previa-cenario-a-*-1280.png`.
- **Risco:** a página não tem título principal para o leitor de tela. A lista de títulos começa em "Conversa".
- **Correção:** o título do cenário vira `h1` nessa visão (mantendo o `tabIndex={-1}` e o `data-titulo-cenario`), ou
  entra um `h1` visualmente oculto com "Cenário A · Pragmatismo alinhado". Vale conferir também as paradas Futuros e
  Fundamentos, que não abri isoladas.

### Baixo

**B1. Não há `robots.txt` nem `sitemap.xml`, e na subpasta eles não funcionariam do jeito comum.**
- **Onde:** `public/`.
- **Situação no site:** `paulomarcelli.github.io/robots.txt` e `paulomarcelli.github.io/sitemap.xml` respondem 404.
- **Risco:** pequeno hoje, porque só existe uma URL (M1). O `robots.txt` só vale na raiz do domínio (Google: "must be
  located at the root of the site host", em developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt,
  lido em 03/12/2026). A raiz do domínio é outro repositório (`paulomarcelli.github.io`), fora deste. Um sitemap em
  subpasta só vale para o que está abaixo dela, a menos que seja enviado pelo Search Console (Google, mesma data, em
  .../sitemaps/build-sitemap).
- **Correção:** depois do M1, gerar um `sitemap.xml` em `public/` com a landing e as telas de conta e enviá-lo pelo
  Search Console. O `robots.txt` só no repositório da raiz, e com aprovação do Paulo.

**B2. Não há política de segurança de conteúdo (CSP).**
- **Onde:** `index.html`.
- **Risco:** pequeno, porque o site não tem script de terceiros nem HTML vindo de fora. Mas uma CSP seria a segunda
  barreira se algum dia entrar um. O GitHub Pages não deixa configurar cabeçalhos, então só a `<meta>` funciona, e ela
  não aceita `frame-ancestors` (proteção contra o site ser embutido em outro).
- **Correção:**
  - colocar `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-<hash do script de tema>'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' <API>; object-src 'none'; base-uri 'self'; form-action 'self'">`;
  - o script inline das linhas 12-19 precisa do hash;
  - o `style-src 'unsafe-inline'` cobre os estilos inline do React e o `<style>` da `sign-in-page`;
  - testar nos dois builds.

**B3. Os links que abrem em nova aba não avisam isso.**
- **Onde:**
  - `src/components/analysis/evidencias/Evidencias.tsx:80`
  - `src/components/analysis/evidencias/CartaoFonte.tsx:14`
  - `src/components/analysis/v3/pecas.tsx:218`
  - `src/components/analysis/v3/paradas.tsx:532`
  - `src/pages/Research/PaginaDocumento.tsx:357` e `:416`
- **Risco:** quem usa leitor de tela é levado para outra aba sem aviso. Sobre o `rel`: todos têm `rel="noreferrer"`, que
  já implica `noopener` pela especificação HTML, então **não há** o risco de *tabnabbing*.
- **Correção:** acrescentar `<span className="sr-only">(abre em nova aba)</span>`. Por uniformidade, usar também
  `rel="noopener noreferrer"` nos quatro primeiros.

**B4. O `href` vem do dado da fonte, sem conferir o protocolo.**
- **Onde:** os mesmos `href={f.url}`, `href={fonte.url}` e `href={d.source_url}` do B3.
- **Risco:** hoje é contido, porque o React 19 bloqueia `javascript:` em `href`. Conferi a mensagem "React has blocked
  a javascript: URL" no `react-dom-client.production.js` instalado. Quando o motor e a API trouxerem URLs de documentos
  e notícias, uma URL `data:` ou malformada ainda passaria.
- **Correção:** uma função `urlSegura(u)` que só aceita `http:` e `https:` (com `new URL`) e mostra o texto sem link no
  resto.

**B5. Formulário de `/entrar` com mensagens do navegador.**
- **Onde:** `src/components/common/sign-in-page.tsx:162` e `:179` (`required`).
- **Risco:** com o campo vazio, aparece o balão nativo, que no navegador em inglês diz "Please fill out this field". As
  outras telas de conta mostram erro próprio, em português, ligado ao campo.
- **Correção:** usar `noValidate` e a mesma validação do `Campo` (`components/autenticacao/pecas.tsx`). Isso cabe junto
  com o redesenho do item A.

**B6. Vários `role="alert"` ao mesmo tempo em "Criar conta".**
- **Onde:** `src/components/autenticacao/pecas.tsx:50`.
- **Risco:** ao enviar o formulário vazio, quatro alertas disparam juntos e o leitor de tela lê tudo em sequência. O
  foco já vai para o primeiro campo com erro, que anuncia o próprio erro.
- **Correção:** um resumo só ("3 campos precisam de ajuste") em `role="alert"`; nos campos, o erro fica só no
  `aria-describedby`.

**B7. Token de redefinição de senha na URL (para quando houver back-end).**
- **Onde:** `src/pages/Autenticacao/PaginaRedefinirSenha.tsx:20-21`.
- **Risco:** hoje é nulo, porque não há back-end. Com back-end, o token fica no histórico e pode vazar pelo
  `Referer`.
- **Correção:** ler o token e tirá-lo da barra com `history.replaceState`, e colocar
  `<meta name="referrer" content="strict-origin-when-cross-origin">` (ou `no-referrer` só nessa tela).

**B8. O título e a descrição do `index.html` podem melhorar.**
- **Onde:** `index.html:8` e `:20`.
- **Risco:** "R.I." é sigla que o buscador e a pessoa leem mal. A descrição tem 72 caracteres, e o Google mostra até
  uns 150.
- **Correção:** um texto como "Iris · Análise prospectiva em Relações Internacionais", com uma descrição que diga o que
  a pessoa faz no site. O texto final é do Paulo.

**B9. O pacote principal tem 790 kB.**
- **Onde:** saída do build, `index-*.js`.
- **Risco:** a primeira pintura fica mais lenta no celular, o que pesa no SEO (Core Web Vitals). O
  `investigacao-exemplo` e o mapa já são carregados sob demanda.
- **Correção:** separar mais rotas com `lazy` (base, linha do tempo e configurações) e conferir com
  `vite build --report` ou o visualizador do rolldown.

**B10 a B14** dependem de desenho e estão na parte da Sofia, abaixo.

**Informativo, sem prioridade:** `src/components/analysis/conversa/resposta/Prospectiva.tsx:87-107` tem abas sem setas.
Pelo que rastreei, esse componente só é usado pela `Conversa.tsx` antiga, que nenhuma rota do v3 renderiza. Vale apagar
o código antigo (com aprovação do Paulo) para ele não voltar por engano. O stderr dos testes tem avisos `scrollTo` do
jsdom: um `window.scrollTo = vi.fn()` no `src/test/setup.ts` limparia a saída.

## 5. A Karol corrige no código

| # | Gravidade | Arquivo:linha | Resumo |
|---|---|---|---|
| M1 | médio | `src/app/main.tsx:41`, `vite.config.ts:11`, `.github/workflows/pages.yml:40-83` | Dar uma URL por tela no Pages (decisão do Paulo entre hash e `BrowserRouter` + `404.html`) |
| M2 | médio | `index.html:20` e páginas | Título por rota (`useTituloDaPagina`) |
| M3 | médio | `index.html:3-21` | Open Graph, cartão do X e `canonical` (a imagem vem da Sofia) |
| M4 | médio | `package.json:27`, lockfile | `react-router` ≥ 8.5.1 |
| M5 | médio | `sign-in-page.tsx:139-140`, `PaginaEntrar.tsx:69-71` | `<main>` e a marca antes do formulário no DOM |
| M6 | médio | `ExploracaoDoCenario.tsx:267` | h1 na exploração do cenário |
| B1 | baixo | `public/` | `sitemap.xml` depois do M1; `robots.txt` só na raiz (outro repositório) |
| B2 | baixo | `index.html` | CSP por `<meta>` com hash do script de tema |
| B3 | baixo | 6 links listados acima | "(abre em nova aba)" e `noopener noreferrer` |
| B4 | baixo | os mesmos `href` | Aceitar só `http(s)` |
| B5 | baixo | `sign-in-page.tsx:162,179` | Validação própria em português (junto com o item A) |
| B6 | baixo | `components/autenticacao/pecas.tsx:50` | Um alerta-resumo só |
| B7 | baixo | `PaginaRedefinirSenha.tsx:20-21` | Tirar o token da URL e definir a política de referrer (quando houver back-end) |
| B8 | baixo | `index.html:8,20` | Título e descrição melhores (texto aprovado pelo Paulo) |
| B9 | baixo | build | Dividir o pacote de 790 kB |

## 6. Depende do desenho da Sofia

| # | Gravidade | Onde | O que precisa de decisão de desenho |
|---|---|---|---|
| M3 (parte) | médio | `public/` | Imagem de compartilhamento 1200 × 630 com a logo nova (petróleo ou papel), que precisa ser legível em miniatura |
| B10 | baixo | botão "Aberta ao lado" (`v3-botao-secundario` desabilitado), na mensagem de resultado | Contraste de 3,89:1 no escuro e 2,62:1 no claro. O WCAG isenta controle desabilitado, mas o botão comunica um estado ("a análise já está aberta"). Melhor mostrar como rótulo de estado legível do que como botão apagado. |
| B11 | baixo | `sign-in-page.tsx:370` (`.sip-field:focus-within`) e o campo da conversa no celular | Em `/entrar`, o foco do campo é só a troca da cor da borda de 1 px (captura `foco-entrar-0.png`). No campo da conversa no celular aparecem dois anéis, um dentro do outro (`folha-390.png`). Definir um anel de foco único do DS para campos. |
| B12 | baixo | Alvos pequenos: "Ver evidência" e "Como foi feita?" (21 px de altura), "Fechar notificação" (22 × 22, em `ProvedorDeNotificacoes.tsx:94`), a caixa "Manter conectado" (20 × 20) e o divisor da conversa (9 px de largura, em `AnaliseDaInvestigacao.tsx:141-150`) | O WCAG 2.5.8 pede 24 × 24 ou espaço em volta. O divisor é só de arrastar: o WCAG 2.5.7 pede uma alternativa de um clique (por exemplo, botões "conversa mais larga/estreita" ou um menu de larguras); o teclado já tem setas. |
| B13 | baixo | Landing: tem só o tema escuro (as capturas claro e escuro saem idênticas) e usa a logo antiga | Já está no item E do PRD. Decidir se a landing do v3 segue o tema do sistema. |
| B14 | baixo | Telas de conta: `/entrar` (foto, botão branco arredondado) e as outras três (ilustração, tokens do app) usam duas linguagens visuais | Já está no item A do PRD. Ao desenhar, prever `<main>`, h1, o erro ligado ao campo e o anel de foco do B11. |

## 7. O que não foi testado

- **Leitor de tela de verdade** (NVDA, VoiceOver ou TalkBack) e **aparelho real**. Conferi a estrutura que o leitor usa
  (nomes, papéis, landmarks e regiões `aria-live`), não a fala. Continua pendente, como diz a `PASSAGEM.md`.
- **Zoom de 200 % e 400 %, espaçamento de texto (WCAG 1.4.12) e modo de alto contraste do Windows.** A largura de 390
  sem rolagem horizontal é um bom sinal para o *reflow*, mas não substitui o teste.
- **Folha lateral do tablet (768 a 1023 px), folha da conversa no celular aberta e arrastada, impressão e as paradas
  Futuros e Fundamentos isoladas.** Só conferi que o campo da folha recebe foco, com anel visível, e que o Esc não
  quebra.
- **Mapa de relações:** área protegida, fora do escopo.
- **Alertas do `react-router`:** li o título e a faixa de versões pelo `npm audit`. A página completa do GitHub não
  abriu daqui (a API de advisories está bloqueada nesta sessão).
- **Histórico do Git:** fiz a busca por padrões em `Projetos/Iris`, não no repositório inteiro. Os únicos casos foram
  valores falsos de teste do back-end (`sk-CHAVE-SECRETA` e URL de banco com senha fictícia na porta 1).

## 8. Fontes consultadas

- Google Search Central, "Create and submit a robots.txt file":
  https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt (lido em 03/12/2026).
- Google Search Central, "Build and submit a sitemap":
  https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap (lido em 03/12/2026).
- Alertas do `npm audit`: https://github.com/advisories/GHSA-2rq8-3rm6-2w8f e
  https://github.com/advisories/GHSA-qhgm-jj2j-75wj (título, faixa e correção, pela saída do `npm audit` em 03/12/2026).
- WCAG 2.2 (critérios 1.3.1, 1.4.3, 2.4.2, 2.4.3, 2.4.7, 2.5.7 e 2.5.8): https://www.w3.org/TR/WCAG22/.

## ENTREGA

```text
ENTREGA
Resumo: Auditoria de acessibilidade, SEO e segurança do front da Iris v3 (19 telas, dois temas, três larguras).
  Veredito: aprovado com ressalvas. 0 crítico, 6 médios (URL única no Pages, título fixo, sem Open Graph,
  react-router 8.5.0 com alerta high, /entrar sem main e com a ordem do Tab trocada, cenário sem h1) e 14 baixos.
  Sem segredo, sem .env, sem innerHTML com texto de fora, sem script de terceiros e sem pagamento.
Arquivos: agentes/relatorios/sabrina/2026-12-03-iris-auditoria.md; agentes/memoria/sabrina.md.
Conferido: typecheck ok; 124/124 testes; os dois builds ok; npm audit (1 high); Playwright com scripts próprios
  (sem axe-core) e capturas no scratchpad; curl no site publicado.
Pendências: leitor de tela real e aparelho real; zoom de 400 %; tablet; paradas isoladas; a página completa dos
  alertas do GitHub.
Próximo: a Karol corrige M1 a M6 e B1 a B9 (o M1 e o B8 precisam de decisão do Paulo); a Sofia desenha a imagem de
  Open Graph e resolve B10 a B14 (dentro dos itens A e E). Depois eu refaço o teste.
```
