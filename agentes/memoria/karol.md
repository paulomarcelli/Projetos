# Memória da Karol

Leia inteira no começo de cada tarefa. No fim, acrescente o que aprendeu em **Regras aprendidas** e uma linha no
**Registro de tarefas**. Este repositório é **público**: nada de e-mail, telefone, senha, chave ou outro dado pessoal
aqui.

## O projeto

- Repositório **Projetos** do Paulo: um projeto por pasta em `Projetos/<nome>/`, cada um com `README.md` (alguns com
  `CLAUDE.md` e `docs/`). O repositório é **público**.
- **Publicação:** `.github/workflows/pages.yml` publica os sites no GitHub Pages a cada push na `main`. Projeto novo,
  ou pasta nova que um site carrega, precisa entrar na lista de cópia desse workflow.
- A equipe e as regras: `agentes/README.md` e `agentes/PROTOCOLO.md`. O painel da equipe é o Escritório do Paulo
  (`Projetos/Escritorio-do-Paulo/`), que roda só na máquina dele.
- `PARA-A-PROXIMA-IA.md` (na raiz) tem o contexto geral dos outros projetos.

## O Paulo

- Fala português (Brasil) e gosta de texto humano: frases curtas, sem fórmula.
- Gosta de ver o resultado: evidência (captura, saída de teste, link), não só descrição.
- Pediu para **não mexer no Notion** sem pedido explícito.

## Regras aprendidas

### Pedido do Paulo
- **Sempre a superpowers (2026-11-15).** O Paulo deu a skill `superpowers` para a Karol: toda tarefa começa por ela
  (ver a regra número 1 do `.claude/agents/karol.md`), e o relatório diz quais partes foram usadas.

### Do que era arquitetura
- **Padrão do repositório.** Vite sem framework, `base: './'` (o Pages publica em subpasta), dependências com versão
  travada.
- **14/11/2026 · Escritório do Paulo.** Servidor Node sem dependências, dados em arquivos JSON, eventos por SSE e
  execução dos agentes pelo `claude -p --agent`. Foi a escolha por rodar com um comando e sem instalar nada.
- **Workflow do Pages.** Já aconteceu de uma pasta que o site carrega ficar fora da lista de cópia (a `fases/` da
  Aurora). Confira a lista a cada pasta nova.

### Do que era front-end
- **14/11/2026 · Furo e camadas (modelo Lusco).** Contêiner que guarda o furo não pode ter `z-index`: a sombra do furo
  cobre o texto que vem antes. Deixou dois títulos invisíveis no fã-site da Sofia Carson.
- **14/11/2026 · Entradas por marco.** Para conferir com captura, role em passos (≈ 40 px) e espere ~2,5 s; pular com
  `scrollTo` engana o `IntersectionObserver`.
- **Responsivo.** Teste 320, 375, 390, 768, 1024, 1280, 1920 e 2560 px e o celular deitado.
- **Sem Design System, sem tela.** Interface nova só começa com o `design-system.md` da Sofia.
- **24/11/2026 · Iris, token compartilhado.** Antes de trocar um token global (ex.: `--font-editorial`), procurar quem
  o usa: o mapa da Iris usa o mesmo token e não pode mudar. Criar um token novo (`--font-serifa`) para as telas tocadas.
- **24/11/2026 · Capturas sem Playwright.** O Chrome sem janela tem largura mínima e corta a 390 px. Usar o protocolo
  de depuração do Chrome já instalado (Node 22 tem `WebSocket`): `Emulation.setDeviceMetricsOverride` com `mobile`,
  `setEmulatedMedia` para tema e movimento, e `captureScreenshot` com `captureBeyondViewport`. Medir
  `scrollWidth` x `clientWidth` em vez de confiar na imagem.
- **24/11/2026 · Foco corta rolagem suave.** Abrir um painel que pega o foco logo depois de `scrollIntoView({behavior:
  "smooth"})` cancela a rolagem. Selecionar primeiro e rolar depois. E um `setTimeout` desses vaza entre testes do
  Vitest: o teste tem que esperar o tempo, senão o seguinte fica instável.
- **24/11/2026 · Arquivos com CRLF.** No repositório (autocrlf), o Python não existe no PATH; para trocas exatas, um
  script Node que normaliza o fim de linha antes de procurar o trecho.

- **01/12/2026 · Iris v3, escopo de tokens.** Para redesenhar sem tocar nas áreas protegidas: tokens novos (`--color-v3-*`)
  sob `.iris-v3` na moldura da plataforma, os nomes antigos *apontando* para os v3 só dentro dela (as telas antigas
  herdam a paleta sem reescrever classe por classe) e `.escopo-mapa` devolvendo os valores antigos ao mapa embutido.
  O painel do mapa usa portal para o `body`: fica fora do escopo e continua idêntico.
- **01/12/2026 · CSS sem camada ganha das utilidades.** Classes próprias fora de `@layer components` venceram o
  `pl-11` do Tailwind (ícone em cima do placeholder). Componentes CSS vão sempre dentro de `@layer components`.
- **01/12/2026 · Cache do armazenamento local nos testes.** `useArmazenamentoLocal` guarda cache em memória:
  `localStorage.setItem` direto no teste não aparece. Gravar por `armazenamentoLocal.gravar`.
- **01/12/2026 · Comparar área protegida.** Captura do Chrome sem janela pega a landing no meio da animação (md5
  diferente à toa). Comparar com CDP, `prefers-reduced-motion`, mesmo tamanho de contêiner e diferença de pixels no
  canvas (`difpng.mjs`), escondendo barras fixas por cima.
- **01/12/2026 · Dado manda no rótulo.** No exemplo da Iris o cenário "Continuidade" é o A, não o B da spec: a
  interface segue o dado (referência = continuidade) e a pendência vai para a Sofia/Paulo.

- **04/12/2026 · PDF pelo navegador (Iris, policy brief).** O Chromium ignora o `size` de `@page` com nome: a regra
  `@page { size: A4 }` vai num `<style>` injetado só enquanto a visão de impressão está aberta (não muda a impressão
  normal). No Playwright, `emulateMedia({ media: "screen" })` continua valendo no `page.pdf()`: volte com
  `media: null` antes, senão o PDF sai com o CSS de tela (todas as páginas iguais).
- **04/12/2026 · Diálogo e Esc.** Clicar em texto não focável dentro de um diálogo leva o foco ao `body` e o Esc deixa
  de chegar: diálogo com `tabIndex={-1}` e Esc também no `document` quando o foco está no `body`. Portal do React
  propaga eventos sintéticos para os pais do React (o painel da análise fechava junto): `stopPropagation` no diálogo.
- **04/12/2026 · Exportar sem misturar.** Dado do aluno (delimitação) só entra no documento quando a análise é da
  própria conversa e não é demonstração; o exemplo da prévia não responde à pergunta dele.

### Do que era back-end e dados
- **14/11/2026 · Gravação segura.** No Escritório, cada arquivo de dados é gravado em um temporário e renomeado, para
  não corromper se o processo cair no meio.
- **Servidores do repositório.** A Luna usa Flask e roda fora do Pages (o Pages só serve arquivo estático); o endereço
  do servidor chega por variável.
- **Segredos.** Só em variável de ambiente. Nunca em arquivo versionado.
- **04/12/2026 · Reindexar não pode trocar ids.** Apagar e recriar trechos leva junto, por CASCADE, tudo o que aponta
  para eles (menções e relações do grafo, vetores). Conciliar: o mesmo texto na mesma posição mantém o id. Conferir
  o efeito da primeira indexação sobre dados MIGRADOS (sem hash, `pending`), não só sobre dados novos.
- **04/12/2026 · Alembic: `op.f()` no downgrade.** Com convenção de nomes, `drop_constraint("ck_x_...")` sem `op.f()`
  recebe o prefixo de novo e não acha a restrição. Testar ida e volta numa CÓPIA dos dados reais (checksums iguais).
- **04/12/2026 · Postgres de teste sem superusuário.** Criar papel no cluster principal foi negado: um cluster
  descartável próprio (`initdb` em outra porta, scram com senha) resolve sem mexer no do sistema; dados reais só por
  `pg_dump` de leitura.
- **04/12/2026 · Contexto ao rodar os comandos.** Script de correção com várias trocas e `assert` aplica pela metade se
  um `assert` falha no meio: gravar só no fim, ou conferir arquivo por arquivo.

### Do que era vídeo (Remotion)
- **17/11/2026 · E Se, Hein?** Remotion 4 + `@remotion/three`. Sem GPU, transcrição com `@remotion/install-whisper-cpp`
  (CPU, modelo `small`, ~40 s para 60 s de áudio); o `whisper-webgpu` da skill exige GPU. Downloads do Node atrás do
  proxy precisam de `NODE_USE_ENV_PROXY=1` (whisper e o navegador do Remotion).
- **Whisper estica palavras por cima das pausas.** Corrigir com o `silencedetect` do ffmpeg: o recomeço da fala é
  confiável. Cuidado com três casos (palavra dentro da pausa perto do início, perto do fim, e palavra que mal começou
  quando a pausa começa). Conferir comparando o início das palavras com o fim das pausas, não só olhando.
- **Enquadramento com legenda fixa.** Legenda a 68 % da altura cobre o rosto se a câmera olhar muito para cima;
  câmera na altura do personagem, quase reta, deixa a cabeça acima da legenda.
- **Rótulos 2D presos ao 3D:** projetar com uma `PerspectiveCamera` igual à do mundo, calculada pela mesma função
  pura do quadro. Sem drei.
- **Folha de contato** (`scripts/quadros.sh`) acha defeito de enquadramento rápido; um quadro leva ~3 s.
- **17/11/2026 · Quadro vazio no @remotion/three.** Duas causas: (1) cena que depende de algo assíncrono (texturas)
  tem que esperar fora do `ThreeCanvas` e só criar o canvas com tudo pronto; (2) `EffectComposer` monta depois do
  primeiro desenho, então é preciso redesenhar com `advance()` num `useEffect` e segurar com `delayRender`. Para
  depurar, pôr um texto na tela (`COM TEX`) é mais rápido que procurar o `console.log`, que o `still` não mostra.
- **17/11/2026 · Custo sem GPU.** Por quadro, em 1080 × 1920: cena ~1,2 s, N8AO +1,8 s, MSAA 4× +1,1 s. Usar SMAA e
  deixar a oclusão desligada na nuvem. `--concurrency` maior que 1 não ajuda (o WebGL por software já usa os 4 núcleos).
- **17/11/2026 · Tone mapping.** O ACES lava as cores dos tokens (céu azul vira cinza); o `NEUTRAL` mantém o Design
  System.
- **17/11/2026 · Render com GPU (PC do Paulo, RTX 5050).** `--gl=angle` + `REMOTION_GPU=1`: 69 s para 2.075 quadros
  (~50× mais rápido que a nuvem). Confirmar a GPU com `nvidia-smi` durante o render (`chrome-headless-shell.exe` na
  lista); o `npx remotion gpu` falha (o headless não abre `chrome://gpu`). O aviso `X3595` no log é do compilador do
  Direct3D, sinal de que o ANGLE está na placa.
- **17/11/2026 · MSAA no espaço apaga o quadro.** Com `multisampling={4}` no EffectComposer, na GPU, parte dos quadros
  do espaço saía com o 3D todo preto (o quadro solto também, então não é corrida entre abas). Testar desligando um
  efeito por vez num `still` do quadro ruim; a primeira hipótese (N8AO com intensidade 0) estava errada. Solução:
  qualidade máxima só com `espaco <= 0.5`.
- **Folha de contato não basta.** Ela só mostra os quadros escolhidos. Depois de cada render, medir o brilho de todos
  os quadros (`signalstats` YAVG) e procurar quedas bruscas; as que sobram têm que ser passagens de cena, conferidas
  na imagem.
- **Ambiente do PC do Paulo.** O Node 22 e o ffmpeg vieram pelo `winget` (`OpenJS.NodeJS.22`, `Gyan.FFmpeg`). O app
  do Claude só vê o PATH novo depois de reiniciar; até lá, pôr `C:\Program Files\nodejs` e a pasta `bin` do ffmpeg
  (em `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_*`) no PATH do comando. No filtro do ffmpeg, um caminho
  com `C:` quebra a sintaxe: grave em caminho relativo.

- **18/11/2026 · HELA (Python + SQLite).** FTS5 com conteúdo externo precisa de rowid estável: `rid INTEGER PRIMARY
  KEY` + `id TEXT UNIQUE`. Apagar do FTS5 só grava uma marca; o termo some do disco com `optimize`, e o `-wal` só com
  `wal_checkpoint(TRUNCATE)` (`secure_delete` sozinho não basta: medido com sentinela nos bytes). Migração atômica:
  conexão em autocommit e o script inteiro entre `BEGIN IMMEDIATE` e `COMMIT`.
- **Mensagem do pydantic vaza a entrada.** `str(ValidationError)` traz `input_value=...`; para erro ao usuário, montar
  a mensagem só com `loc` e `msg`.
- **`pip install -e` cedo demais.** Instalar o pacote editável antes de existirem os `__init__.py` grava tudo como
  namespace, e o comando instalado quebra ("unknown location"). Reinstalar depois de criar os pacotes.
- **Scratchpad compartilhado.** Outras sessões deixam pastas lá (havia uma `hela/`), e o Python põe a pasta do script
  no `sys.path`: rodar script de medição numa subpasta própria, com `python -I`.
- **Repositório compartilhado em paralelo.** Com outras agentes escrevendo no mesmo projeto, `git add` só nos meus
  caminhos (nunca a pasta inteira), e conferir `git status` antes de cada commit.
- **19/11/2026 · HELA Fase 3.** Regex com `re.IGNORECASE` contamina padrões que dependem de maiúsculas (`\bE[A-Z]{3,}\b`
  para errno casava "esperar"): usar `(?-i:...)` no trecho. Achei pelo sintoma "frase repetida não sai"; olhar a
  classificação do segmento antes de mexer no deduplicador.
- **Limiar medido, não chutado.** Para "experiência insuficiente", medir a distribuição (relacionadas, sem relação e
  **iscas com uma palavra em comum**) antes de escolher: 0,30 deixava passar 6 de 10 iscas; 0,35, nenhuma. Resultado
  perfeito num conjunto escrito por mim é sinal para testar paráfrases difíceis (deram 2 de 10).
- **Exemplos de documentação saem de execução real.** Rodar as operações num banco temporário e copiar a saída achou
  dois defeitos (plural errado e "site" puxando WebFetch).
- **Tempo da suíte oscila com cache frio** (22 s numa rodada, 4 s nas seguintes): repetir antes de caçar lentidão.
- **19/11/2026 · Revisão da Fase 2 (A-1 a A-7).** Regex com `[\w.\-]*?` antes de uma alternância é quadrática:
  procurar primeiro a palavra sensível. Conferir o tamanho **antes** de redigir. `PRAGMA journal_mode = WAL` não
  respeita o `busy_timeout`: ler o modo antes e tentar de novo. Migração concorrente: reler a versão e tolerar "já
  aplicada". `COMMIT` vai dentro do `try`. Invisíveis saem do texto **gravado**, não só da cópia do detector.
- **Script de edição com `assert` no fim pode gravar só metade.** Duas vezes o `assert` final barrou a gravação de um
  arquivo depois de outro já gravado. Conferir com `grep` depois, ou checar tudo antes de escrever.
- **Regra nova de redação quebra ids.** O hex solto pegou o uuid das memórias no export: rodar a suíte inteira, não só
  os testes do módulo, e excluir os formatos internos (uuid hex 32, commit 40).
- **19/11/2026 · Melhor esforço com gerenciador de contexto não funciona** se o `BEGIN` falhar antes do `yield`
  ("generator didn't yield"): usar uma função `try_write(fn)`. E procurar escritas escondidas em leituras (o
  `WeightStore.active()` gravava a versão 1 na primeira leitura e travava o `recall`).
- **A porta é do código, nunca do corpo.** `door=` no `Engine` para `learn`, `feedback` e `relationships`: origem,
  teto de qualidade e rótulo explícito dependem de quem chama, não do que o JSON diz.
- **18/11/2026 · Render com GPU virou rotina.** Vídeo de ~34 s: teste de 60 quadros em 10 s e render completo em
  38 s. Com isso, conferir tudo de uma vez depois do render: ffprobe, loudnorm, silencedetect contra a legenda,
  brilho de todos os quadros e tiras de quadros dos trechos duvidosos.
- **Analisar antes de "corrigir".** Uma dúvida de cena ("o Sol aparece aceso") pede tira de quadros em volta da
  palavra e leitura do código da cena (curva e duração). Se o efeito segue um token do Design System, a mudança é da
  Sofia, não da Karol.

### Do que era vídeo realista (Blender + Remotion, v2)
- **19/11/2026 · Blender sem janela, por código.** `blender -b --factory-startup -P blender/render.py -- <video>
  <plano>`. Cycles com OptiX na RTX 5050: 2 a 3,5 s por quadro em 1080 × 1920 com 24 amostras; o Blender MCP não
  precisa estar aberto. No Blender 5 as ações são em camadas (`layers → strips → channelbags → fcurves`), o EEVEE se
  chama `BLENDER_EEVEE` e o céu físico é `MULTIPLE_SCATTERING`: leia os enums em vez de chutar.
- **Mesma conta de quadros no Blender e no Remotion:** `round(fim·30) − round(início·30)` por plano. Um quadro a menos
  vira quadro preto no corte.
- **Conferência com o 2D por cima, sempre.** O 3D sozinho escondeu três defeitos (legenda em 3 linhas, texto sobre o
  personagem, bomba na faixa da interface). `scripts/conferencia-v2.mjs` faz isso em minutos.
- **Duas filas de render.** Com um processo, a GPU fica ociosa entre quadros (cena e gravação); dois processos em
  planos diferentes a mantêm em ~96% sem estourar os 8 GB. Mais de dois não ajuda.
- **Remotion e vídeo de entrada:** `OffthreadVideo` falhou com "No frame found at position" em MP4 feito de JPEG, mesmo
  sem quadro B e em `yuv420p`. Ler os JPEG direto (um `<Img>` por quadro) é mais firme e evita a segunda compressão.
- **Comando longo vai para segundo plano.** O render do Remotion passou de 10 min e o comando em primeiro plano foi
  morto; rode em segundo plano com o log num arquivo.
- **Graphify:** na Iris o grafo fica em `Projetos/Iris/graphify-out` (já no `.gitignore`). `graphify update .` monta o grafo de código sem LLM e sem crédito (pacote `graphifyy`); serve para
  provar dependência ou independência entre partes (`graphify path "A" "B"`).
- **Skills da Sofia para Blender** (`blender-director` e especializadas): ela sobe o acabamento sem mudar câmera nem
  tempo quando o pedido deixa isso escrito. Diga o que não pode mudar e o teto de tempo por quadro.

### Do que era IA
- **14/11/2026 · Agentes do Claude Code.** O arquivo fica em `.claude/agents/<nome>.md`; a `description` decide quando
  ele é chamado; um agente novo só carrega em sessão nova. Use a skill `criar-agente`.
- **14/11/2026 · Eventos de execução.** `claude -p --agent <nome> --output-format stream-json --verbose` devolve cada
  ferramenta usada, o resultado, o tempo e o custo; os ganchos (`SubagentStart`, `PreToolUse`…) trazem `agent_type`.
- **Modelos e preços mudam.** Consulte a skill `claude-api` em vez de responder de memória.
- **04/12/2026 · BM25 em base pequena.** O IDF do Okapi (`rank_bm25`) zera ou fica negativo com 1 ou 2 documentos:
  nada é achado. Usar o IDF do Lucene, log(1 + (N − df + 0,5)/(df + 0,5)), e testar com base de 1 e 2 trechos.
- **04/12/2026 · Stopwords do spaCy têm conteúdo.** As listas pt/es trazem "acuerdo", "estado", "conselho": para busca,
  lista própria tirando as palavras de conteúdo.
- **04/12/2026 · Embeddings: medir com trecho longo.** Os modelos `paraphrase-*` cortam em 128 tokens: perfeitos com
  frases curtas, MRR 0,15 com o fato no fim de um trecho de PDF. Conjunto com distratores difíceis e modo longo.
- **04/12/2026 · Busca adaptativa: medir antes de confiar.** A primeira versão expandia sempre (critério impossível no
  conjunto) e a segunda perdia o relevante (janela de rerank pequena). Rodar o avaliador de ponta a ponta a cada
  mudança de critério; os números mostraram os dois defeitos.
- **04/12/2026 · DeepSeek.** Modelos pelo `GET /models` + documentação oficial (não de memória); `thinking` vem ligado
  por padrão (desligar explicitamente); chave injetada pelo proxy, no ambiente só `proxy-injected`.

- **05/12/2026 · FK com SET NULL por mais de um caminho.** Apagar uma notícia apagava trechos (CASCADE) e zerava
  `chunk_id`/`article_id` da relação (SET NULL): o Postgres conferiu a FK no meio da cascata e falhou. As FKs com
  SET NULL do grafo ficam `DEFERRABLE INITIALLY DEFERRED`, e há teste que apaga a fonte de verdade.
- **05/12/2026 · Unicidade do grafo inclui a fonte.** O mesmo texto em duas fontes virava uma relação só (hash do
  trecho igual). Chave: (origem, destino, predicado, fonte, hash do trecho).
- **05/12/2026 · Regex de "probabilidade" em tempo linear.** Repetição aninhada ("setenta e " × N) ficou quadrática:
  repetição com limite (`{0,3}`, janelas `{0,40}`) e um teste de tempo com entrada longa.
- **05/12/2026 · Nome na pergunta com pontuação.** "China?" não achava "china": tirar a pontuação antes de casar a
  palavra inteira.
- **05/12/2026 · Cluster local some no reinício da máquina.** A senha do cluster de teste estava só na memória da
  sessão; criei outro (5545) com a senha num arquivo do scratchpad. Guardar o acesso do cluster logo ao criar.
- **05/12/2026 · Fake de teste com valor inválido some calado.** O validador descarta o campo inválido (contador de
  descartes), então um fake com `confianca="media"` deu 0 relações sem falha. Conferir os descartes no teste.
- **05/12/2026 · Estimativa x real na DeepSeek.** Estimativa de pico sem cache saiu ~5× o real: fora do pico paga a
  metade e o prompt de sistema igual vira acerto de cache (66% da entrada). Estimar no pico continua certo como teto.
- **06/12/2026 · Raciocínio conta no `max_tokens`.** No `deepseek-v4-pro` com thinking, 16 mil de saída acabavam no
  raciocínio e o JSON vinha cortado (3 de 7 casos com exatamente 16.000). Pedir texto curto não bastou: teto de saída
  por tarefa (`raciocinio` = 32 mil) no TokenGuard. Desconfie de saída igual ao limite.
- **06/12/2026 · Dossiê filtrado por ator.** A busca lexical casava palavras genéricas e Taiwan saía "suficiente" sem
  falar de Taiwan. Trecho, relação e sinal só entram se nomeiam um dos atores; ator sem nada vira limitação.
- **06/12/2026 · Tentativa recusada tem custo real.** Prenda a resposta na exceção de validação (`erro.resposta`) para
  contar os tokens reais, não o máximo.
- **06/12/2026 · `read` sem `-r` no shell.** Estraga `\u00fa` e parece não determinismo do modelo. Sempre `read -r`.
- **06/12/2026 · Commit de uma fase com a seguinte já no disco.** `git stash push --keep-index -u` para testar só o
  índice; o `stash pop` depois de commitar dá conflito em tudo: resolver com `git checkout stash@{0} -- <arquivos>`.
  E o banco de teste migrado para a revisão nova quebra a suíte antiga ("No such revision"): voltar o banco de teste.
- **07/12/2026 · Trecho sem o nome do documento não é achado.** Na avaliação do acervo (30 perguntas), as 3 sobre a
  "Carta do Atlântico" falharam: o texto não diz "Atlantic Charter" e o título está em português. Pergunta em pt e
  texto em en: BM25 sozinho dá recall@4 0,13; híbrida + rerank, 0,83. Próximo passo: título na frente do trecho.
- **07/12/2026 · Relações dentro da chamada de cenários não encareceram.** v4-pro: US$ 0,032 em 150 s (antes, sem
  relações, US$ 0,036); flash: US$ 0,008 em 55 s. O custo é o raciocínio (8 mil de 15 mil tokens de saída no pro).
- **30/12/2026 · Tirar uma dependência pode levar outra junto.** Ao sair o `langchain-postgres`, saiu o `pgvector`, e o
  ambiente de sempre escondeu. Montar um ambiente do zero pelo `uv.lock` e rodar a suíte nele.
- **30/12/2026 · Teste de custo fixa a hora.** O preço da DeepSeek cai pela metade fora do pico; o teste passa de manhã
  e falha à tarde. Trocar `optimizer.precos.em_horario_de_pico` no teste.
- **30/12/2026 · Junção sem conflito não prova nada.** Rodar a suíte inteira sobre o resultado.
- **30/12/2026 · Afrouxar um filtro só com a fotografia na mão.** Nas notícias, uma regra mais aberta trouxe Cuba para
  uma pergunta sobre a soja. Comparar o antes e o depois nas mesmas perguntas, sem rede, antes de ficar com a mudança.
- **30/12/2026 · FastAPI e `.env`.** O 422 padrão devolve o valor recebido, inclusive a senha. Variável em branco no
  `.env` chega como texto vazio, não como ausente.

## Registro de tarefas

Uma linha por tarefa. Resultado: **perfeito** (sem retrabalho), **com ajustes** (o Paulo pediu mudança) ou **falhou**.

| Data | Pedido | Resultado | Tempo | Custo | O que melhorar |
|---|---|---|---|---|---|
| 15/11/2026 | (criação da agente; nenhuma tarefa ainda) | — | — | — | — |
| 17/11/2026 | Base do projeto de vídeo E Se, Hein? + vídeo da Lua | a avaliar | ~3 h | sem crédito pago | Estilo mudou no meio (referência da grua): fazer o mundo contínuo desde o início quando houver referência de câmera |
| 17/11/2026 | Vídeo da Lua v2: realismo ligado ao mundo, enquadramentos pelo storyboard, render final (continuação, outra sessão) | a avaliar | ~1 h + 1 h de render | sem crédito pago | Conferir a folha de contato contra o storyboard antes de cada render longo |
| 17/11/2026 | Render final da Lua v2 no PC do Paulo com GPU: Node e ffmpeg instalados (com aprovação), teste de 60 quadros, render, conferência e folha Q1–Q8 contra o storyboard | a avaliar | ~40 min (2 renders de 70 s) | sem crédito pago | O caminho com GPU nunca tinha rodado: renderizar e varrer o brilho de todos os quadros já no teste, não só 60 quadros do começo (o defeito estava no espaço, aos 42 s) |
| 18/11/2026 | HELA Fase 2 (Cognitive Core): pacote, SQLite WAL com esquema completo, segurança, Memory Engine com busca híbrida, grafo, consolidação, export/import, Engine e CLI; reforços do seguranca.md | a avaliar | ~5 h (com uma pausa pelo limite de uso) | sem crédito pago | Commitei a pasta inteira e levei arquivos da Sabrina pela metade: só os meus caminhos daqui em diante. Testes de segurança: escrever e ver falhar antes, ou fazer mutação logo |
| 18–19/11/2026 | HELA Fase 3 (Intelligence): classificador (regras + Naive Bayes só com rótulos humanos), ranker (Wilson + custos), feedback, evolução (replay Brier, snapshot, rollback), router (9 passos, limiar medido), otimizador, execution intelligence, 8 operações do Engine, `docs/api.md` | a avaliar | ~6 h em duas sessões (pausa pelo limite de uso) | sem crédito pago | O conjunto-ouro foi escrito por mim: na Fase 7, medir com consultas reais. Mutação logo depois de cada teste de proteção funcionou bem (classificador e aprovação) |
| 19/11/2026 | HELA: correção dos achados altos A-1 a A-7 da revisão da Fase 2 (migrações concorrentes, COMMIT, busca só leitura, ReDoS, lacunas da redação, injeção invisível, import e campos de confiança) | a avaliar | ~1,5 h | sem crédito pago | Os médios ficaram para depois (15 testes de ataque ainda vermelhos) |
| 19/11/2026 | HELA: backup assinado (HMAC-SHA256, `--trusted` só no terminal e só na CLI) e revisão da Fase 3 (F3-A1, F3-A3, parte do F3-A4) | a avaliar | ~1,5 h | sem crédito pago | Parei antes da Fase 4 pelo tamanho da sessão: começar a Fase 4 numa sessão nova, pelo hook leve (F3-A2) |
| 18/11/2026 | Render final do vídeo do Sol no PC do Paulo com GPU, conferência do MP4 e análise do "apaga" e do fechamento | a avaliar | ~25 min (render de 38 s) | sem crédito pago | Nenhum defeito; deixar pronto um script único de conferência (formato, LUFS, sincronia, brilho, folha) em vez de montar os comandos a cada vídeo |
| 19 a 21/11/2026 | Primeiro vídeo no estilo realista ("Última pessoa"): 7 planos no Blender por código, camadas 2D da v2, conferência com antes e depois, acabamento da Sofia, graphify, render com GPU em duas filas | com ajustes (o Paulo pediu Sofia e personagem depois da folha) | ~2 dias de sessão (render de 84 min) | sem crédito pago | Chamar a Sofia para o acabamento 3D antes da primeira folha, não depois; testar o vídeo do Blender dentro do Remotion num trecho curto antes do render longo |
| 24/11/2026 | Iris: análise prospectiva em três camadas (visão executiva, análise estratégica A–D, indicadores, mapa e tempo intactos, aprofundamento recolhido), lacunas do contrato como estado honesto, vinho e serifada, ouro fora | a avaliar | ~2 h | sem crédito pago | Fonte Source Serif 4 depende de pacote não instalado; pedir antes de começar quando a decisão de design exige dependência nova |
| 01/12/2026 | Iris v3 (fase 3): shell e sidebar, Visão geral, Nova investigação conversacional, análise em 3 paradas, exploração do cenário, chat contextual com o motor real, monitoramento, linha do tempo, base, configurações, logo nova em petróleo/papel no app | a avaliar | ~1 dia de sessão (com pausa de limite) | sem crédito pago | Medir as áreas protegidas com diferença de pixels desde o início, não só no fim |
| 04/12/2026 | Iris: exportar policy brief (gerador puro, ABNT, .md, visão de impressão A4 com window.print, botão na barra da análise) + delimitação com horizonte em intervalo, região e atores como tags (sugestões só com confirmação) + vocabulário de RI no brief | a avaliar | ~3 h | sem crédito pago | Conferir o PDF gerado logo no primeiro teste: o defeito do PDF era do script (emulateMedia), não do CSS |
| 04/12/2026 | Iris, inteligência Fases 1 e 2 (worktree iris-int, branch iris/inteligencia): base documental única (migração 0004 reversível), DeepSeek + OpenAI em shared/llm, IRIS Optimizer (cache, TokenGuard, Monitor), esquemas sem probabilidade numérica, BM25 + e5-base + RRF + rerank mmarco, filtros, adaptativa, GET /search, avaliação pt/en/es | a avaliar | ~1 dia de sessão (com troca de contexto) | 1 chamada real DeepSeek (US$ 0,000002) | Dois defeitos achados só pelos números (BM25 em base pequena; adaptativa) e um pela leitura da FK (CASCADE do grafo): rodar o avaliador e olhar as FKs logo no começo |
| 05/12/2026 | Iris, inteligência Fase 3 (worktree iris-int, branch iris/inteligencia): correções da revisão da Sabrina (I-1 a I-5, M-2, M-3); grafo temporal sobre PDFs e notícias (migração 0005, predicados fechados, asserção e vigência, ISO3, retrato da fonte, incremental), mudanças no tempo, consultas e rotas /graph, /search?grafo, coletor, CLI graphrag.extrair; execução real em 132 trechos | a avaliar | ~1 dia de sessão (com troca de contexto) | US$ 0,021 (DeepSeek, Monitor) | Avaliação manual de 20 relações só por mim (60% certas): pedir segunda avaliadora e conjunto-ouro antes de mexer no prompt |
| 06/12/2026 | Iris, inteligência Fase 4 (motor de cenários: API /prospective/analyses, formato do frontend, CLIs gerar/avaliar, 8 casos reais) + `fontes` em /graph/countries | a avaliar | ~1 dia de sessão (com troca de contexto) | ≈ US$ 0,68 (teto conservador 0,96) | Rodar 1 caso real cedo com o teto de saída de verdade: o corte do JSON só apareceu na avaliação completa |
| 06/12/2026 | Iris, inteligência Fase 5 (conversa POST /conversation/ask em SSE, complemento com afirmações, cache semântico, orçamento por usuário com reserva, Monitor no banco, /optimizer/monitor e /optimizer/budget) | a avaliar | ~3 h | US$ 0,038 | Separar a fase seguinte em outro worktree enquanto a anterior não está commitada, para não precisar de stash |
| 06/12/2026 | Iris: iris_dev reprocessado com o extrator v2 (backup pg_dump conferido, migração 0005→0008, 132 trechos, 0 órfãos) | a avaliar | ~1 h | US$ 0,0154 | Restaurar o backup numa base temporária antes de apagar qualquer coisa |
| 06–07/12/2026 | Iris: os 16 achados da revisão das Fases 4 e 5 (A1–A4, M1–M6, B1–B6) + configuração no avaliacao.json; migração 0009 (dono e IP); anônimo = anonimo@ip | a avaliar | ~1 dia (com pausa de limite) | US$ 0,0007 (1 chamada para o A1) | Mudança de autorização (B3) quebra ataques que usam fila de modelo falso (S1): escrever a variante com modelo que depende do prompt |
| 07/12/2026 | Iris: provedor NVIDIA por tarefa com reserva DeepSeek; avaliação DeepSeek x Nemotron/Kimi/Mistral | a avaliar | ~2 h | US$ 0,0448 (DeepSeek) + créditos de teste NVIDIA | Ler os termos antes de avaliar: catálogo NVIDIA é só teste e usa os dados (§1.2, §1.4, §3.3) |
| 07/12/2026 | Iris Fase 6 (worktree iris-login, branch iris/login): login e-mail/senha (Argon2id) e Google (PKCE, sem google-auth), sessão em cookie __Host-, CSRF, limite de tentativas, dono real (R2), IRIS_EXIGIR_LOGIN em todas as rotas; frontend ligado; Dockerfile + render.yaml + HOSPEDAGEM.md | a avaliar | ~1 dia (com troca de contexto) | US$ 0 | Construir e rodar a imagem Docker de verdade (dockerd sobe na sessão; build com --network host e CA do proxy só num Dockerfile de teste): achou que documentos/busca/grafo ficavam abertos com login exigido |

- 01/12/2026: no exemplo da Iris (Flávio 2026), o cenário de referência/tendencial é o A (Continuidade), decisão do Paulo. A interface segue o dado (referência = continuidade), não a letra B do Figma.

- 02/12/2026: o Paulo APROVOU a entrada estilo chat (pagina 06 do Figma) e a OPCAO B da Visao geral (so a entrada; blocos vao para Minhas investigacoes, Monitoramento, Base e Recentes do menu).

- 02/12/2026: o Paulo APROVOU a analise no painel a direita (pagina 07 do Figma, secao 14): conversa 40% (min 380) + painel 60%, divisor 30-55%, menu recolhe sozinho; rota antiga /app/investigacoes/:id abre a mesma visao conversa+painel.

- 02/12/2026 · Iris v3, análise no painel (§14): implementada em 6 commits na branch iris/v3-redesign, trabalhando num worktree próprio (C:\Users\Pichau\Projetos-iris) com node_modules por junção. Um commit por etapa, só caminhos da Iris; o push fica com a sessão principal. Ao trocar o contêiner do mapa (painel), a diferença de pixels vem do enquadramento da projeção, não do componente: comparar o código e o CSS, não só a imagem.

- 07/12/2026: regras das correções da revisão F4/F5 seguem valendo: teto por tarefa (US$ 0,30 nas correções, 0,50 na avaliação NVIDIA), modelo falso nos testes, sem push, chave só como 'proxy-injected'. Cluster de teste 5545 para quando a sessão pausa: subir com pg_ctl -D /var/lib/postgresql/karol-iris-f3 (usuário postgres). Os bancos da Sabrina (iris_rev3_*, iris_rev45_*) nunca são tocados.

- 07/12/2026 · reteste F4/F5 (commit 98ecf93): R1 corpo da conversa limitado em fluxo; R3 menos de 2 itens citáveis = evidência insuficiente sem chamar o modelo; F3 interpretação por afirmação (vazia no fato). R2 (cabeçalho trocado) fica para o login. Lição: rodar os ataques da Sabrina depois de qualquer patch que mexa em objetos de resposta (o NVIDIA quebrou C1/C2 com `r.provedor`).

- 07/12/2026 · Fase 6: o render.yaml da RAIZ é da Luna; o da Iris fica em Projetos/Iris/render.yaml (Blueprint path). Testes usam make_settings com iris_frontend_dist inexistente (senão o fallback do SPA muda 404 em 200). Frontend da Iris precisa de `npm ci` no worktree (node_modules não vem).
- 07/12/2026 · rev6 da Fase 6 (c89d492): S1 derrubar sessões ao ligar o Google; S2 IP pelo último salto do XFF (IRIS_PROXY_SALTOS; nunca FORWARDED_ALLOW_IPS=*, que no uvicorn 0.54 pega o PRIMEIRO item, o do cliente); S3 gravar a tentativa antes do Argon2 com pg_advisory_xact_lock; M2 limite por e-mail+IP. Lição: limite de tentativa = contar e gravar na mesma transação travada, nunca contar antes e gravar depois.
- 07/12/2026 · Fase 7 (iris/acervo, commits 8dd14d8..ab4154f, sem push): acervo pelo upload e CLI (formatos, origem/licença, quarentena, dono, A1), grafo --so-com-atores (US$ 0,646 → 0,072 estimado), notícias recentes na análise, relações Hoje/A/B/C, avaliação da busca (tests/fixtures/avaliacao_acervo.json, scripts/avaliar_acervo.py), jurídico M1/M2/M3 e baixos. 905 testes no back, 290 no front. Gasto real de LLM ~US$ 0,08.
| 30/12/2026 | Iris: assunto das notícias, busca de documentos, região e objetivo na análise, segurança da API, código morto e documentação do servidor | a avaliar | 6 partes | sem crédito pago | Nada foi testado com modelo de verdade; o prazo da GDELT (10 s) precisa ser revisto no servidor |
