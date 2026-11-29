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

- **18/11/2026 · Dado no canto (estilo realista).** Três armadilhas novas:
  - **rótulo ambíguo:** "POPULAÇÃO · 8,2 BILHÕES · AVENIDA PAULISTA" lê como a população da avenida. O número do mundo
    leva "DO MUNDO", e o lugar vai em outra linha;
  - **fonte de outro lugar:** usinas (EUA/Canadá) e metrô (Nova York) não viram fato de São Paulo. A fala geral fica,
    mas a cena e o dado não levam o nome do lugar. Proponha a troca da cena, não da fala;
  - **número da mesma fonte com dois sentidos:** a WNA diz 49 mil moradores e 45 mil retirados em Pripyat. Leia o
    parágrafo inteiro antes de copiar o número.
- **População mundial:** use a tabela da ONU (WPP 2024, CSV em `population.un.org/wpp/assets/Excel%20Files/...`),
  que baixa com `curl`. 2026 = 8,30 bilhões (1º/07). A API da ONU pede chave (401).
- **Mais sites bloqueados (403):** FDA às vezes abre (a de "Power Outages: Key Tips" abriu), CDC, ready.gov, USDA,
  Agência Brasil, Diário do Transporte, Gazeta SP e Band pelo `curl`. O Wayback Machine derruba a conexão. A ferramenta
  WebFetch abre Agência Brasil, Agência Gov e Diário do Transporte, mas devolve trechos, não a página: diga isso.

- **29/11/2026 · 7 roteiros "E se…?" em lugares do Brasil.** Os erros desta vez:
  - **número que varia entre fontes virou número único** ("umas seis vezes por ano" no Cristo, quando o INPE aparece com
    3 a 5 e com 6). Use a faixa ou "até";
  - **verbo mais forte que a fonte**: "passaram de 150 km/h" (fonte para em 150), "parou há 80 milhões" (80 é tempo
    ativo; o fim é ~64), "cada par é um ano" (o artigo diz que é ritmito, "provavelmente" lago);
  - **detalhe de turismo como fato** ("13 crateras" em Poços só em imprensa): corte e troque por um fato do artigo;
  - **mês copiado da imprensa** quando a NASA diz outro ("a partir de outubro" × "até dezembro a maioria seca").
- **Medição oficial divergente (Rio Negro 2024: porto 12,11 × SGB 12,26 × 12,13):** a fala usa a forma que vale para
  todos ("pouco mais de doze metros") e o canto mostra um número com o nome da régua.
- **Debate científico na fala:** em vez de esconder (Catarina, furacão ou ciclone), conte a dúvida da época numa frase.
- **Fontes que abrem bem:** PDF da Embrapa (Infoteca), Terræ Didatica, Geologia USP e páginas da NASA Earth Observatory
  com `curl`; o PDF do SGBeduca só pela ferramenta de leitura (ela salva o binário; depois `pdftotext`). Não abrem:
  ELAT/INPE, PDFs do SACE/SGB (404), rigeo (página em JavaScript), AccuWeather, NSC Total, Gazeta SP.
- **Notion com pedido explícito:** ao marcar Aprovado, troque também o aviso "aguardando a Sabrina" e as frases
  corrigidas no bloco do roteiro, para ninguém gravar a versão antiga. Tabelas de canto e legenda ficam com a Gabriela.

### Do que era QA e segurança
- **14/11/2026 · Texto invisível.** No fã-site da Sofia Carson, dois textos estavam no código e não apareciam na tela;
  só a captura mostrou. Sempre confira com captura depois de rolar devagar, não só pelo DOM.
- **14/11/2026 · Console e build.** Toda revisão de interface inclui `npm run build`, console sem erros e capturas em
  390 × 844, 1280 e 1920.
- **Repositório público.** Procure e-mail, chave, `.env` e material pago em todo diff antes de liberar.

## Registro de tarefas

Uma linha por tarefa. Resultado: **perfeito** (sem retrabalho), **com ajustes** (o Paulo pediu mudança) ou **falhou**.

| Data | Pedido | Resultado | Tempo | Custo | O que melhorar |
|---|---|---|---|---|---|
| 15/11/2026 | (criação da agente; nenhuma tarefa ainda) | — | — | — | — |
| 17-18/11/2026 | Conferência de fatos dos 5 roteiros do TikTok de 18 a 22/11 (Sol, Última pessoa, Terra para, Pulo, Buraco) | aguardando retorno do Paulo | cerca de 2 sessões (o limite de uso interrompeu antes de gravar) | não medido | Gravar o relatório mais cedo (por roteiro, começando pelo que vai ao ar primeiro), para não perder trabalho se a sessão parar. |
| 18/11/2026 | Dados do canto e 5 perguntas do vídeo "Última pessoa" no estilo realista (qui 19/11) | aguardando retorno do Paulo | 1 sessão | não medido | Gravei o relatório uma vez só, no fim; deu certo, mas num pedido maior vale gravar a tabela de vereditos primeiro. Conferir a ordem das colunas de gráfico em PDF antes de citar (quase troquei o gás pela solar no BEN). |
| 29/11/2026 | Fatos e dados do canto dos 7 roteiros do TikTok de 30/11 a 06/12 (Raio no Cristo primeiro); correções nos .roteiro.txt e Aprovado nas 7 páginas do Notion | aguardando retorno do Paulo | 1 sessão | não medido | Gravei o veredito do Raio cedo, mas o relatório inteiro só no fim; num lote de 7, gravar a tabela de vereditos a cada 2 vídeos. |
