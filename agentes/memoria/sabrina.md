# Memória da Sabrina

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

### Do que era coordenação
- **14/11/2026 · Design System primeiro.** Projeto com interface sempre começa com a tarefa da Sofia no Figma, e o
  front-end depende dela. O Escritório acrescenta essa tarefa sozinho se o plano esquecer.
- **14/11/2026 · Plano em `json`.** O Escritório só cria as tarefas se o plano vier no formato do arquivo do agente
  (`projeto`, `tarefas`, `chave`, `agente`, `dependeDe`, `tipo`).
- **15/11/2026 · Equipe de três.** Sofia (design), Karol (arquitetura, front-end, back-end, dados e IA) e Sabrina
  (coordenação, pesquisa, QA e segurança). Não crie tarefa para papel que não existe.

### Do que era pesquisa
- **14/11/2026 · Sofia Carson.** "SC2" e o single "Her" não tinham fonte confiável: ficaram fora do site.
- **Karol Sevilla × Samsung.** "Embaixadora oficial da Samsung" não foi confirmado em fonte oficial: não afirmar.
- **Leia a página, não o resumo.** O trecho da busca engana; abra a fonte e anote a data.
- **17/11/2026 · Roteiros "E se…?" (TikTok E Se, Hein?).** Os erros que mais aparecem:
  - número de divulgação convertido e arredondado ("abaixo de 0 °F" virou "uns −18 °C");
  - prazo mais longo do que as fontes dizem ("no primeiro dia a luz acende", quando as fontes falam em horas);
  - consequência de outro cenário entrando na história (parada permanente × "um segundo"; Sol sumir × Sol apagar).
  Sempre pergunte: "a fonte fala exatamente deste cenário?".
- **Física de "e se": refaça a conta.** Velocidade no Equador, antípoda, túnel pela Terra (PREM: 38 min,
  35.700 km/h) e recuo no pulo saem em minutos com um script, e a conta vale mais que um site de curiosidades.
  Confira também as hipóteses escondidas (túnel sem ar, Terra sem rotação).
- **Conte as palavras de novo.** A Gabriela errou uma contagem (93, não 90). Conto sem as marcações entre colchetes,
  separando por espaço, e a frase corrigida mantém o número de palavras da original.
- **Sites que bloqueiam leitura automática (403):** FSIS, FoodSafety.gov, IBGE e a página web da ONU. Para a ONU, o
  PDF abre. NASA (science.nasa.gov) e Live Science abrem com `curl`; a extração do texto da Live Science começa em
  `id="article-body"`.

### Do que era QA e segurança
- **14/11/2026 · Texto invisível.** No fã-site da Sofia Carson, dois textos estavam no código e não apareciam na tela;
  só a captura mostrou. Sempre confira com captura depois de rolar devagar, não só pelo DOM.
- **14/11/2026 · Console e build.** Toda revisão de interface inclui `npm run build`, console sem erros e capturas em
  390 × 844, 1280 e 1920.
- **Repositório público.** Procure e-mail, chave, `.env` e material pago em todo diff antes de liberar.
- **18/11/2026 · HELA: conferir a documentação do Claude Code pelo `.md`.** `code.claude.com/docs/en/<página>.md`
  abre em Markdown puro com `curl` (hooks, skills, mcp, settings, permissions, cli-reference). Mais rápido e completo
  que o WebFetch.
- **18/11/2026 · `claude -p` funciona aqui com `HOME` isolado.** `env -u CLAUDECODE HOME=<tmp> claude -p ...
  --settings <arquivo> --output-format json --debug-file <log>`. Nunca `--bare` (desliga hooks e MCP). O `usage` do
  `--output-format json` é o oráculo para a soma de tokens do transcript. Cada chamada curta custa de US$ 0,09 a 0,13.
- **18/11/2026 · Transcript: só a estrutura.** Para analisar `~/.claude/projects/*.jsonl` sem copiar conversa, um
  script que imprime chaves e tipos (nunca valores) e roda com `python3 -I`.
- **18/11/2026 · Arquivo de teste com nome de pacote.** Um `attrs.py` na pasta do script sombreou o pacote `attrs` e
  derrubou o servidor MCP. Scripts de teste com nomes que não colidem, sempre `python -I`.
- **18/11/2026 · Chave falsa em teste.** Repositório público: montar a chave falsa em tempo de execução
  (`"AKIA" + "X" * 16`), nunca literal, para não cair na proteção de push do GitHub.
- **19/11/2026 · Revisar o commit publicado, não a árvore.** A Karol trabalha nos mesmos arquivos enquanto reviso.
  Extraio o commit com `git archive <sha> Projetos/HELA | tar -x -C <scratch>` e rodo o Python com `-I` e essa cópia na
  frente do `sys.path`. O scratchpad tem uma pasta `hela` de outra sessão que sombreia o pacote: scripts sempre numa
  subpasta minha.
- **19/11/2026 · Teste de ataque afirma o comportamento seguro.** Teste vermelho = defeito reproduzido. Fica num
  arquivo à parte, no scratchpad, nunca em `tests/` da dona.
- **19/11/2026 · SQLite multiprocesso: o que olhar.** Migração com a versão lida antes da trava, `PRAGMA journal_mode =
  WAL` sem espera, leitura que grava evento (perde o WAL), `COMMIT` sem `ROLLBACK` no erro, `purge`/checkpoint com
  leitor aberto e manutenção que grava a partir de uma leitura velha. Reproduzo com `multiprocessing` `spawn` e barreira.
- **19/11/2026 · Hook = processo novo.** Cache em memória não ajuda no hook; meço sempre na parede, com processo novo.
- **19/11/2026 · Regex de redação: medir o tempo com `"a." * n`.** Quantificador sem limite antes de alternância vira
  ReDoS. Stdout de script longo fica no buffer: `flush=True` e `timeout` por caso.
- **19/11/2026 · Skills de revisão.** `security-review` abre no diff da árvore de trabalho e pede subtarefas: aplico o
  método à mão. `code-review` precisa de diff: código novo inteiro vai com `git diff --no-index base-vazia head`.
- **19/11/2026 · No reteste, separar defeito de teste velho.** Três "vermelhos" da Fase 2 eram do meu arquivo
  (o contrato mudou: `quality` saiu da entrada pública). Ajusto o teste ao contrato novo sem afrouxar a afirmação e
  conto de novo.
- **19/11/2026 · Correção que fecha uma porta pode estar aberta em outra.** A-2 (a busca grava) voltou pelo Router;
  A-7 (ranking forjado) voltou pelo `feedback`. Ao conferir uma correção, procuro o mesmo efeito por todas as portas
  das 8 operações.
- **19/11/2026 · Campo de procedência declarado por quem chama não vale.** Origem, `source` e `label_source` têm que
  vir da porta (código), nunca do corpo; e comparação de origem com `casefold`.
- **05/12/2026 · Iris: cluster da colega parado.** O Postgres de teste da Karol (5544) não respondia. Não mexi nele:
  subi um cluster meu em `/var/tmp/sabrina-pg-revisao` (porta 5547, `initdb` como `postgres`; o scratchpad não serve
  porque o usuário `postgres` não entra nele). Venv do worktree com `uv sync --offline --frozen` (só o lockfile, do
  cache). O teste de "credencial errada" falha com `trust`: usar `scram-sha-256` e senha.
- **05/12/2026 · Teste de ataque com as fixtures da dona.** `PYTHONPATH=tests:. pytest -p conftest --rootdir=.
  <scratch>/test_x.py` usa as fixtures de `tests/` sem copiar nada para lá. Modelos do Hugging Face já em cache:
  `HF_HUB_OFFLINE=1` para o script de avaliação rodar sem rede.
- **05/12/2026 · Validador por regex: testar o sinônimo do domínio.** `sem_probabilidade_numerica` barrava
  "probabilidade de 0,3" mas deixava "plausibilidade de 70%". Sempre provar com a palavra do próprio método.
- **05/12/2026 · Proteção da camada nova vale em todas as portas?** O TokenGuard e o cache só estavam no
  `ClienteLLM`; as chamadas reais (grafo, resumo, /news/ask) saem pelo `criar_chat` da LangChain, sem eles.

- **06/12/2026 · Iris F3: migração em cópia de dado real.** Restaurei o `pg_dump` 0004 da colega num banco meu,
  comparei os dados (`pg_dump --data-only --inserts`, ordenado) antes e depois da subida, copiei o grafo do `iris_dev`
  e fiz retenção + descida + subida. Mais forte que o teste sintético; nunca escrevo no banco da colega.
- **06/12/2026 · Regra escrita na docstring é teste pronto.** "No mesmo dia não é mudança" estava escrito e o código
  comparava o instante. Leio as regras do cabeçalho e transformo cada uma num teste de unidade.
- **06/12/2026 · Filtro da busca vale para tudo que a resposta junta.** O `grafo=true` só herdava o período; tipo,
  país, idioma e credibilidade ficavam de fora. Ao revisar um anexo novo da resposta, testo cada filtro nele.
- **06/12/2026 · Concordância com a avaliação da colega.** Peço a lista item a item antes; sem ela só dá para dar
  faixa (9/10 nos itens conhecidos, 45 a 75% no total).

- **06/12/2026 · Iris F4/F5: chave de cache = tudo que entra no prompt.** O cache semântico ignorava `anteriores`
  (que entram no prompt): virou envenenamento entre usuários. Ao revisar um cache, listo cada parte do prompt e confiro
  se está na chave; e testo pares de sentido oposto (direção invertida, com/sem, mais/menos).
- **06/12/2026 · Limite contado fora da trava é corrida.** "Conta e depois cria" sem a mesma trava deixou 8 de 8
  passarem com limite 2. Teste: `threading.Barrier` + `TestClient` por thread + modelo falso lento.
- **06/12/2026 · Orçamento falha aberto?** Preço `None` virou custo NULL e o `sum` ignorou. Sempre testar com um nome de
  modelo fora da tabela de preços.
- **06/12/2026 · Teste da dona que afirma o defeito.** `evidencias_contra == []` estava num teste verde. Leio as
  asserções dos testes da colega contra as regras do produto.
- **06/12/2026 · DoS em rota síncrona:** uvicorn real em thread (porta livre em 127.0.0.1), N pedidos com modelo falso
  lento e a latência de `/health`. Injeção real custa < US$ 0,001 com o flash: vale para confirmar.

- **07/12/2026 · Ponta a ponta: conferir o proxy do dev antes de culpar o backend.** Rota nova no backend e o
  `vite.config.ts` sem proxy dela = 404 no próprio Vite. Contorno sem editar código: config de teste fora do repo
  (`vite --config <scratch>/x.mjs` importando a do repo). Teto de custo no próprio servidor (`OPTIMIZER_DAILY_USD`).
- **07/12/2026 · Teste com modelo falso em fila engana.** Quando uma correção faz um pedido parar antes do modelo, a
  resposta da fila sobra para o próximo. Variante: modelo falso que responde pelo conteúdo do prompt.

- **07/12/2026 · Revisão jurídica: começar pelo que está no ar.** Separar o que já está publicado (prévia estática) do
  que está só preparado (backend): muda a gravidade. Achado de LGPD em backend que não está no ar = "alta latente".
- **07/12/2026 · Licença de pacote: ler o arquivo, não só o campo.** `@animate-ui/react` é "MIT + Commons Clause";
  `world-countries` é ODbL (dados derivados no repo pedem atribuição); modelos spaCy: pt CC BY-SA 4.0, es GPL-3.0
  (metadados no cache do uv, `~/.cache/uv/archive-v0/*/<pacote>.dist-info/METADATA`). Componente "copiado como veio"
  do 21st.dev/Aceternity em repo público é redistribuição: procurar autor e licença.
- **07/12/2026 · Leis e termos que abrem.** Planalto abre pelo WebFetch (curl leva "empty reply"). DeepSeek: termos da
  Open Platform abrem com curl no cdn.deepseek.com. Bloqueados: BBC, state.gov (403), gov.br (captcha), un.org pelo
  WebFetch (curl abre). Arquivo ignorado só por `.git/info/exclude` não protege outro clone: sugerir `.gitignore`
  genérico.

- **07/12/2026 · Upload de arquivo compactado: testar a bomba de zip com teto de memória.** EPUB de 299 KB levou o
  processo a 5,2 GB (sem limite, matou a sessão). Rodar esses testes sempre em subprocesso com `ulimit -v` e `timeout`.
- **07/12/2026 · "Texto só para o dono" vale em todas as portas?** O `/pages` estava fechado, mas a busca devolvia
  100% do texto em 12 consultas. Medir quanto outro usuário remonta pela busca.
- **07/12/2026 · Corrida de fetch abortado no React.** Abort durante `resposta.json()` engolido pelo `catch` vira
  "resposta inválida" e o item some para sempre. Repetir a abertura 10x e contar; semear o histórico com
  `addInitScript` + localStorage e uma análise inexistente (404) para provocar.
- **07/12/2026 · Teto de custo é do coordenador.** Subir o teto do servidor para a reserva caber foi negado: com teto
  baixo, testar a integração com análises gravadas no banco local (US$ 0).

## Registro de tarefas

Uma linha por tarefa. Resultado: **perfeito** (sem retrabalho), **com ajustes** (o Paulo pediu mudança) ou **falhou**.

| Data | Pedido | Resultado | Tempo | Custo | O que melhorar |
|---|---|---|---|---|---|
| 15/11/2026 | (criação da agente; nenhuma tarefa ainda) | — | — | — | — |
| 17-18/11/2026 | Conferência de fatos dos 5 roteiros do TikTok de 18 a 22/11 (Sol, Última pessoa, Terra para, Pulo, Buraco) | aguardando retorno do Paulo | cerca de 2 sessões (o limite de uso interrompeu antes de gravar) | não medido | Gravar o relatório mais cedo (por roteiro, começando pelo que vai ao ar primeiro), para não perder trabalho se a sessão parar. |
| 18/11/2026 | HELA: preparar a Fase 7 (referência do Claude Code conferida e testada, modelo de ameaças, plano de testes, teste do `claude -p` com HOME isolado) | aguardando retorno | 1 sessão | cerca de US$ 0,34 em 3 chamadas de `claude -p` de teste | Conferir antes quantos arquivos a entrega pede e o nome de cada um. |
| 18-19/11/2026 | HELA: revisão de segurança e de código da Fase 2 (`docs/revisoes/2026-11-18-fase2.md`): 43 testes de ataque (39 defeitos), concorrência multiprocesso, desempenho com 10 mil memórias, veredito do `--trusted` | aguardando retorno | 2 sessões (o limite de uso interrompeu uma vez) | não medido | Escrever o relatório por partes, para não perder trabalho se o limite de uso cortar a sessão. |
| 19/11/2026 | HELA: reteste dos 43 ataques (31/12, os 7 altos corrigidos) e revisão da Fase 3 (`docs/revisoes/2026-11-19-fase3.md`): 20 ataques novos, 4 altos, hook medido em 297 a 391 ms | aguardando retorno | 1 sessão | não medido | Rodar a `code-review` na Fase 3 também (desta vez ficou só a revisão manual). |
| 05/12/2026 | Iris: revisão das Fases 1 e 2 da inteligência (base única, migração 0004, provedores, Optimizer, busca híbrida, GET /search) | aguardando retorno | 1 sessão | sem custo de API (modelos locais em cache, nenhuma chamada à DeepSeek/OpenAI) | Medir cobertura de linhas (não havia `coverage` no lockfile); pedir à Karol para incluir. |
| 06/12/2026 | Iris: revisão da Fase 3 (grafo temporal; migração 0005, unicidade e mudanças, rotas /graph e /search?grafo, regra da Iris, ataques, 50 relações julgadas) | aguardando retorno | 1 sessão | sem custo de API | Pedir a avaliação item a item da colega antes de medir concordância. |
| 06/12/2026 | Iris: revisão das Fases 4 e 5 (motor de cenários, conversa SSE, Optimizer, fontes no mapa) | aguardando retorno | 1 sessão | US$ 0,00083 (3 chamadas ao flash) | Registrar a configuração da avaliação da colega antes de tentar reproduzir o dossiê. |
| 07/12/2026 | Iris: reteste F4/F5 (28 ataques) e ponta a ponta no navegador | aguardando retorno | 1 sessão | US$ 0,027 | Rodar o caminho de dev do frontend logo no começo (o proxy faltando só apareceu no navegador). |
- 2026-12-07 (Iris rev45, rodada 3): reteste final. Veredito: pode publicar o frontend (bac5f45) e pode juntar o backend (98ecf93), aguardando o Paulo. F1–F4, R1, R3 e F3 conferidos por conta própria. Custo US$ 0,00145. Lições: "Ver evidência" fica em <details> fechado (abrir antes de clicar). Para testar "fora do ar" sem religar a API, sirva o JSON da análise com page.route e deixe a /conversation bater no proxy morto (502). Não conte com o cache semântico para repetir uma pergunta de graça (N1: falhou entre curl e navegador).
- 2026-12-07 (Iris Fase 6, login): reprovado para juntar até 3 correções. S1: pré-sequestro, a sessão do atacante sobrevive ao login Google. S2: FORWARDED_ALLOW_IPS=* deixa forjar o IP (o uvicorn usa o 1º XFF). S3: corrida no limite por e-mail. Custo US$ 0, banco iris_rev6_test. Lições: sempre testar se a mudança de dono derruba as sessões antigas; os limites de tentativa precisam de teste paralelo (ThreadPool com TestClient); com proxy, ler o código do ProxyHeaders da versão instalada. No httpx, um cookie posto com domain="testserver" convive com o do servidor (testserver.local): a falha de fixação era artefato.
- 2026-12-07 (Iris Fase 6, reteste c89d492): pode juntar. S1, S2, S3 e B1–B4 confirmados. As 3 falhas que sobraram nos ataques (A2, A12, A14) são esperadas e estão explicadas. CSP sem violação no navegador, servindo o build pelo backend. Lições: limite por IP com XFF se testa com "forjado, real" e IRIS_PROXY_SALTOS; para o teto global, mandar chutes paralelos de muitos IPs; para conferir o hash da CSP, ver se o script em linha rodou (data-tema no <html>) e escutar securitypolicyviolation num addInitScript; buildar o frontend com --outDir no scratchpad, sem mexer no repo.
- 2026-12-07 (Iris, revisão de direitos autorais, licenças e LGPD, 93dc1bb): aprovado com ressalvas; 3 altas latentes (base de PDFs compartilhada, sem política/termos, transferência à DeepSeek sem base do art. 33), 5 médias, 8 baixas; lista de 16 fontes para o RAG. Só leitura, custo US$ 0. Relatório no scratchpad (juridico/relatorio.md). Melhorar: vários termos de veículos ficaram sem leitura por bloqueio; pedir ao Paulo cópia ou tentar outro caminho antes.
- 2026-12-07 (Iris rev7, Fase 7 + design, 27e7c0e/5a90c1f): prévia pode publicar; backend público não (D1 bomba de zip ALTA, D2 busca entrega texto inteiro, D3 corrida no useResultados, D4 robots 5xx/redirecionamento; A2/A3 jurídicos abertos). Suítes: 905 backend, 287 frontend. Custo US$ 0. A sessão caiu uma vez no teste da bomba (sem ulimit). Melhorar: testes de DoS sempre com ulimit desde a primeira rodada.
