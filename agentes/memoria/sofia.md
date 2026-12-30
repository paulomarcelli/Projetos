# Memória da Sofia

Leia inteira no começo de cada tarefa. No fim, acrescente o que aprendeu em **Regras aprendidas** e uma linha no
**Registro de tarefas**. Este repositório é **público**: nada de e-mail, telefone, senha, chave ou outro dado pessoal
aqui.

## O projeto

- Repositório **Projetos** do Paulo: um projeto por pasta em `Projetos/<nome>/`, cada um com `README.md` (alguns com
  `CLAUDE.md` e `docs/`). O `README.md` da raiz tem um cartão por projeto, com capa em `docs/capas/<projeto>.webp`
  (960 × 540).
- **Publicação:** `.github/workflows/pages.yml` publica os sites no GitHub Pages a cada push na `main`
  (`https://paulomarcelli.github.io/Projetos/`). Projeto novo, ou pasta nova que um site carrega, precisa entrar na
  lista de cópia desse workflow.
- Projetos em Vite usam `base: './'` (caminhos relativos), porque o Pages publica numa subpasta.
- `PARA-A-PROXIMA-IA.md` (na raiz) é a passagem de trabalho geral: leia quando precisar de contexto de outro projeto.
- Skills do repositório em `.claude/skills/` (a sua é a `design-skills`); agentes em `.claude/agents/`; o time em
  `agentes/README.md`.

## O Paulo

- Fala português (Brasil) e gosta de texto **humano**: frases curtas, sem fórmula de IA, sem "Não é X, é Y".
- Gosta de ver o resultado: mande capturas de tela, não só descrição.
- Faz posts no **Substack** sobre os projetos (calendário no Notion). Cada post tem uma cara: não repete abertura,
  intertítulos, subtítulo nem fechamento dos anteriores.
- Pediu para **não mexer no Notion** sem pedido explícito (o espaço dele fica como está).
- Usa o Figma com o plano dele; gerar imagem no Figma gasta créditos: peça antes.

## Projetos de design que você já fez (para manter a linguagem)

| Projeto | Pasta | Linguagem |
|---|---|---|
| Sofia Carson · a voz (fã-site) | `Projetos/Sofia-Carson/` | Modelo Lusco: filme preso atrás da página, folha cor de osso com furos, preto e branco com grão, Geist e Geist Mono. Design system no Figma: arquivo `41SYetZSfkGCyXrWKMkLl1` (Capa, Fundamentos, Componentes, Telas desktop, Telas celular). |
| E Se, Hein? (vídeos) | `Projetos/E-Se-Hein/` | Mundo 3D de brinquedo low-poly, câmera contínua, legenda de uma palavra em Rubik Black 112 com contorno tinta, rótulos (pílula, seta, texto preso, cartão) e fechamento laranja. Design System no Figma: arquivo `okTGRiK8lTEXSoP9QDm0du` (Capa, Fundamentos, Componentes, Personagem, Fechamento, Storyboard · Lua); documento em `docs/design-system.md` + `docs/tokens.css` e `tokens.json`. Logo definitiva (conceito A, "E?") no arquivo `tQIfaeQgkOZhwh60i6Y5fH`. |
| Escritório do Paulo | `Projetos/Escritorio-do-Paulo/` | Escritório escuro com a cor nos estados; mapa em pixel art visto de cima e figurinhas da equipe no estilo sticker (cabeça grande, contorno branco). Barlow Condensed, Geist e Geist Mono. Design System no Figma: arquivo `JFyZCMHbS1ASDzSdbGu6pC` (Capa, Fundamentos, Componentes, Ambiente e personagens, Telas); documento em `docs/design-system.md`. |
| Karol × Samsung | `Projetos/landing page Karol Sevilla x Samsung/` | Landing 3D com Three.js, GSAP e Lenis; um único celular desenhado em código que acompanha a rolagem. |
| HELA (dashboard) | `Projetos/HELA/` | Preto profundo, esmeralda e neon tóxico, prata fria; sem azul e sem roxo. Sora, Inter e JetBrains Mono. Logo Sinapse (H com neurônio). Cérebro holográfico em casca de pontos. Design System no Figma: arquivo `g75vqhm98nU8bh2DyWrwrY` (Capa, Marca, Fundamentos, Componentes, Telas, Cérebro 3D); documento em `docs/design-system.md` + `docs/tokens.css` e `tokens.json`. |
| WAR: Nocturne (jogo de tabuleiro) | `Projetos/War-Nocturne/` | Nocturne visto do alto: placas de terra coloridas sobre abismo de lava, lua Prometheus no canto, moldura de bronze com águia de uma cabeça e caveiras próprias. Grenze Gotisch nos títulos, Barlow Condensed nos nomes. Design System e tabuleiro 1920 × 1080 no Figma: arquivo `MjjiOsIVB2TCfczG7aSNmc` (Capa, Fundamentos, Componentes, Tabuleiro); dados em `docs/MAP_DATA.md` e `docs/mapa-nocturne.json`. |
| 04/12/2026 | Iris · Horizonte: estudo Gemini + Galaxy AI e redesign no Figma (`VIijbz0fIKE02WetjbjexC`: estudo, fundamentos com contraste, 10 componentes, 20 telas desktop/celular escuro/claro) e implementação por cima da 1ª passada (arco do horizonte, títulos 440, rótulo sem caixa-alta, astros no lugar de 1/01, cartões em vidro, chips de tema); commit local bd918d6 em iris/v3-redesign | aguardando o retorno do Paulo | cerca de 3 h | sem créditos de IA | Carrossel e órbitas da landing ficaram só no Figma. Conferir 768/1920 e Safari. |

**Referência de estilos:** a folha [Referências · Design systems](https://www.figma.com/design/tQ7hPXebEj84uV385CQ37X) (Figma `tQ7hPXebEj84uV385CQ37X`) tem cinco estilos (inspirados em Anthropic, Duolingo, Vercel, Notion e Linear), a comparação com "use quando…" e a coleção de variáveis **Tema**, com um modo por estilo. Consulte antes de propor a direção de um projeto novo. Relatório: `agentes/relatorios/sofia/2026-11-15-referencias-design-systems.md`.

## Regras aprendidas

- **14/11/2026 · Pedido do Paulo: Figma primeiro e Design System obrigatório.** O Figma é a ferramenta principal. Todo
  projeto de interface começa com a criação ou a atualização do Design System, documentado em
  `Projetos/<projeto>/docs/design-system.md` e entregue à Karol. Sem Figma disponível, dizer isso e não
  fingir.
- **17/11/2026 · Pedido do Paulo: sempre o Figma.** Todo trabalho da Sofia passa pelo Figma, inclusive logo, capa e
  revisão de cenário: o resultado final fica num arquivo do Figma, com vetores editáveis, e o link vai na entrega. Se
  um pedido disser para dispensar o Figma, confirme antes com o Paulo. A proibição é só gastar créditos (Weave e
  geração de imagem), não usar o Figma.
- **24/11/2026 · Pedido do Paulo: escolher entre Figma, Affinity ou os dois, e sempre usar.** Em toda tarefa de design,
  analise qual ferramenta serve melhor (Figma, Affinity ou os dois), escreva a escolha e o motivo no plano e no
  relatório, e use de fato a escolhida. Isso atualiza a regra de 17/11: o Figma continua sendo onde mora o Design
  System; a arte (capa, ilustração, imagem) pode nascer no Affinity. O Affinity vem pelo MCP (`mcp__Affinity__*`), que
  só funciona com o programa aberto e o MCP ligado nas Configurações; conferiu em 24/11, a conexão respondeu. Sempre
  olhe o resultado com `render_spread` ou `render_selection`.
- **24/11/2026 · Iris: ouro fora das telas analíticas.** Fica só como acento de marca na landing; nas telas de análise,
  âmbar é hipótese e ouro não entra.
- **24/11/2026 · Iris: fonte decidida.** Source Serif 4 nos títulos e na síntese (21 px ou mais); Inter na interface,
  tabelas e rótulos do mapa.
- **24/11/2026 · Iris: o Paulo manteve a logo atual e aprovou a linha do tempo do Figma.** Ele recusou as propostas
  de logo A, B e C (registro em `Projetos/Iris/frontend/docs/logo-proposta/`): não proponha de novo mudança na logo da
  Iris sem ele pedir. A linha do tempo da página 04 (data e "verificado em" na coluna da esquerda, título como âncora,
  expansão para fonte, trecho, interpretação e consequência) foi aprovada: mantenha esse padrão.
- **24/11/2026 · Pedido do Paulo: logo e desenho artístico no Affinity.** Toda questão de desenho artístico (logo,
  marca, ilustração, ícone desenhado, arte de capa) é feita no Affinity. O Figma segue com o Design System e as telas; a
  logo pronta entra no Figma como vetor exportado do Affinity (SVG), e a versão de trabalho fica no Affinity.
- **24/11/2026 · Pedido do Paulo: a biblioteca 21st.dev é sua.** Consulte https://21st.dev antes de desenhar
  componente de interface do zero. É referência de estrutura, estados e acessibilidade, não de cópia; confira a licença
  de cada componente e registre no relatório e no `design-system.md`. Não instale o MCP deles (exige chave de API) sem o
  Paulo pedir. O link que ele mandou era de login (`sso-callback`): use o endereço principal.
- **14/11/2026 · Figma nas execuções pelo painel.** Quando a tarefa roda pelo Escritório (`claude -p`), o Figma pode
  aparecer como "precisa de autorização". Confira antes de prometer.

- **14/11/2026 · Pedido do Paulo: sempre a `design-skills`.** Toda tarefa, grande ou pequena, começa pela skill
  `design-skills`; o relatório diz quais partes dela foram usadas.

- **14/11/2026 · Furo e camadas (Lusco).** O furo é um bloco transparente com `box-shadow: 0 0 0 300vmax` cor de osso
  numa seção com `overflow: hidden; isolation: isolate`. **Nenhum contêiner que guarda o furo pode ter `z-index`**: senão
  ele vira outra camada e a sombra cobre o texto que vem antes. Isso deixou o manifesto e o título "Palco e estúdio"
  invisíveis no ar até alguém tirar print. Sempre confira com captura depois de rolar devagar.
- **14/11/2026 · Texto sob a nav transparente.** Texto que passa por baixo da nav sobre o filme (cantos do hero,
  aberturas) some por marco (`.is-sob`), nunca por scrub.
- **14/11/2026 · Capturas com rolagem.** Pular direto com `scrollTo` engana as entradas por marco; role em passos
  (≈ 40 px) e espere ~2,5 s antes do print.
- **Figma · texto.** Carregue a fonte (`loadFontAsync`) antes de qualquer mudança em texto.
- **Figma · auto-layout.** Linha ou cartão com altura fixa corta o texto: use `layoutSizingVertical = 'HUG'`. Na página
  Fundamentos do design system da Sofia, os nomes dos estilos e os cartões de regras estavam cortados por isso
  (corrigido em 14/11/2026).
- **Figma · imagem em instância.** Para foto 4:5 obedecer ao tamanho do quadro, trave a proporção
  (`lockAspectRatio()`) na imagem do componente.
- **Responsivo.** Teste 320, 375, 390, 768, 1024, 1280, 1920 e 2560 px e o celular deitado. Em 320 px, menu com três
  links e botão cabe só se o botão encurtar ("Entrar").
- **Fã-site.** O aviso "projeto de fã, sem vínculo" fica; formulário de fã não envia nem guarda dado. Fato sem fonte
  confiável fica de fora (ex.: "SC2" e o single "Her" da Sofia Carson, em 14/11/2026).
- **Material pago** (guias, prompts e prints de modelos comprados, como o Lusco) fica fora do repositório público
  (`.gitignore` do projeto).
- **15/11/2026 · Texto sobre filme: medir em vários planos.** Uma captura só engana: o contraste do texto claro sobre o
  filme muda a cada plano. Esconda o texto, recorte a tela atrás dele e meça a luminância em 6 momentos (script em
  `agentes/relatorios/sofia/2026-11-15-sofia-carson/captura.cjs`). No fã-site da Sofia Carson a nav caiu a 3,5:1 e a
  pílula de contorno a 2,4:1 no plano claro.
- **15/11/2026 · Filme de fundo pede pausa.** Vídeo em loop sem controle reprova a WCAG 2.2.2. Todo Design System com
  filme de fundo já nasce com o componente "Pausar o filme".
- **15/11/2026 · Foco em cada superfície.** Anel de foco em `currentColor` some quando a pílula cheia fica sobre o
  filme escuro. Teste o Tab com captura sobre o filme e sobre a folha.
- **15/11/2026 · Capturas pelo painel.** O Playwright fica em `/opt/node-tools` e abre o site no ar sem configuração
  extra; o vídeo toca. Escreva os scripts com a ferramenta de arquivos (o terminal bloqueia heredoc e `$(...)`). PNG
  de revisão pesa: 114 capturas deram 38 MB; converta ou suba só as folhas de contato.
- **15/11/2026 · Sofia Carson sem `docs/design-system.md`.** O Design System está só no Figma e no README. Criar o
  documento quando o Figma estiver autorizado.

- **15/11/2026 · Figma: `createAutoLayout` nasce com fundo branco.** Todo quadro interno (campo, linha de botões) precisa de
  `fills = []`, senão aparece um retângulo branco no tema escuro. Escondeu o botão secundário no modo Linear.
- **15/11/2026 · Figma: fonte por variável funciona.** Variáveis STRING com escopo `FONT_FAMILY` e `FONT_STYLE` trocam
  a fonte junto com o modo, desde que o estilo (ex.: "Medium") exista em todas as famílias dos modos e todas estejam
  carregadas.
- **15/11/2026 · Arquivos de design system se contradizem.** Compare a seção Componentes com Fundos e Faça antes de
  desenhar (cartão branco × cor da página, contorno de 1 × 2 px) e registre a escolha no relatório.
- **15/11/2026 · `query()` do Figma não aceita acento no seletor.** `[name=Ações]` dá erro: filtre por `children` e
  `name ===`.

- **16/11/2026 · Planta de referência: alinhar antes de medir.** Para copiar uma planta (ou layout) em outra escala,
  alinhe a imagem nova sobre a de referência com OpenCV (SIFT + `estimateAffinePartial2D`) e meça nas coordenadas do
  arquivo. Depois compare o cenário com a planta lado a lado e em mistura (50%), e desenhe a rede de caminhos por
  cima para ver móvel no caminho. No mapa do Escritório, o canvas capturado muda de escala (3× ou 5×): use
  `largura / 480`.
- **16/11/2026 · Mapa do Escritório.** Ponto de lazer = pés da agente; ela ocupa 14 × 22 px acima do ponto. Móvel que
  muda de lugar leva junto o ponto de lazer. O vão de porta precisa de piso, senão aparece o fundo da cidade.


- **17/11/2026 · Figma: `figma.group` e opacidade.** No helper `R(par,nome,x,y,w,h,cor,raio,opacidade)` passei a opacidade
  na posição do raio e a água ficou opaca, escondendo os corais. Use objeto de opções ou confira a ordem dos
  argumentos. Opacidade dentro da pintura ligada a variável (`{...paint, opacity}`) não pegou: use `node.opacity`.
- **17/11/2026 · Figma: SVG com traço aberto.** Vetor criado por `createNodeFromSvg` pode vir com o traço alinhado por
  dentro, e linha aberta some. Ponha `strokeAlign = 'CENTER'` em todo vetor com traço.
- **17/11/2026 · Figma: modos de variável no storyboard.** Desenhar a cena ligada às variáveis e pôr o modo no quadro
  (`setExplicitVariableModeForCollection`) mostra Dia, Noite e Breu com o mesmo desenho. Gradiente aceita variável na
  parada (`boundVariables.color` em `gradientStops`).
- **17/11/2026 · Vídeo vertical.** Zonas que a interface cobre (pior caso TikTok, Reels e Shorts): topo 0 a 210, base
  1420 a 1920, direita x 900 a 1080 entre y 700 e 1420. Legenda de uma palavra precisa encolher pela largura real:
  em 112 px, palavras com mais de 11 letras passam de 720 px.
- **17/11/2026 · Verde de rótulo.** `#2FB24A` com texto branco dá 2,8:1; `#1A8F3F` dá 4,2:1.

- **18/11/2026 · Figma: seções novas na mesma página.** Calcule o Y da próxima seção depois de terminar a anterior
  (`fim(secao)`), não uma vez no começo: as 5 primeiras seções de componentes da HELA nasceram empilhadas no mesmo ponto.
- **18/11/2026 · Figma: anel de foco por sombra.** Sombra com `spread` (anel de foco) só aparece se o quadro tiver
  `clipsContent = true` e um preenchimento. Botão fantasma em foco precisa de fundo (use a cor do painel).
- **18/11/2026 · Figma: o que a instância não aceita.** Dentro de instância não dá para mudar o tamanho de um
  retângulo, girar, nem inserir filho; filho novo no componente principal pode não chegar a uma instância já criada.
  Barra proporcional: gradiente de parada dura com as paradas ligadas às variáveis. Variação de ícone ou glifo: deixe
  as camadas escondidas no componente desde o começo.
- **18/11/2026 · Figma: propriedade de texto em variantes.** Ligar uma propriedade TEXT apaga o texto próprio de cada
  variante (o "sem resposta" do status Parado virou "p95 84 ms"). Texto que muda por variante fica sem propriedade.
- **18/11/2026 · Figma: números.** `toLocaleString('pt-BR')` não formata no plugin; use regex para o ponto de milhar.
- **18/11/2026 · Figma: erro desfaz tudo.** Um `use_figma` que dá erro não deixa nada pela metade (conferido). Mesmo
  assim, leia a página antes de repetir.
- **18/11/2026 · Figma: nuvem de pontos.** 4 mil pontos cabem em 4 vetores: codifique x e y com 3 dígitos cada (6
  caracteres por ponto) e monte os quadradinhos no `vectorPaths` dentro do script. Passou dos 50 mil caracteres? Corte
  a camada de fundo pela metade.
- **18/11/2026 · Paleta sem azul e sem roxo.** O validador da `dataviz` reprova verde neon e prata na faixa de
  luminosidade e no croma mínimo, mas a separação para daltonismo passa (ΔE 10,4). Registre a exceção e exija forma e
  rótulo junto da cor.
- **18/11/2026 · Logo: o conceito antes do kit.** A `logo-design` para nos conceitos; como subagente, entregue os
  conceitos com a recomendação e as variantes essenciais e deixe o kit completo para depois da escolha do Paulo.
- **18/11/2026 · E Se, Hein? v2 (realismo documental).** Página "Realismo documental (v2)" no arquivo
  `okTGRiK8lTEXSoP9QDm0du`; coleções `v2 · Cor` (Dia, Noite, Frio) e `v2 · Medidas`; Newsreader (o que se diz) e IBM
  Plex Sans (o que se mede). Contador no canto com o lugar em outra linha, depois de um fio; fato com fonte em outro
  componente (`v2 / Fato`), para não parecer contagem. Vídeos novos usam o v2; o v1 fica para os antigos.
- **18/11/2026 · Figma: variável em parada de degradê apaga a transparência.** Ligar a cor da parada a uma variável
  preta deixou o véu opaco e o quadro todo preto. Para degradê com alfa, use cor solta com `a`.
- **18/11/2026 · Figma: destaque dentro de texto de componente se perde.** O trecho em outro estilo (o "você" em
  redondo) não sobreviveu à ligação com a propriedade de texto. Reaplique `setRangeTextStyleIdAsync` no componente e
  na instância e confira com `getStyledTextSegments`.
- **18/11/2026 · Texto sobre céu de drone.** Céu claro dá 2,4:1 com branco. A solução de fotografia (filtro degradê no
  céu, `v2/grade/ceu-nd`) levou para 3,8:1 sem caixa nem faixa; embaixo, o véu de leitura. Meça na foto antes de
  decidir o tom do texto.
- **18/11/2026 · Retoque de foto por código tem limite.** Esvaziar a Paulista levou quatro técnicas (inpaint,
  perspectiva com mediana, campo de luz, asfalto repintado). Só a última serviu, e com defeitos. Para referência de
  composição, limite o tempo a uma hora e diga o que ficou imperfeito; a cena real é do Blender.
- **18/11/2026 · Acervos abertos.** `taste-skill/scripts/assets.mjs` acha foto real com licença e crédito (Wikimedia,
  Openverse). Chamar a API da Wikimedia direto deu 429, e trocar o User-Agent foi bloqueado: use o script.
- **18/11/2026 · Legenda de frase inteira.** Quebre por sentido (`text-wrap: balance`). Palavra sozinha na última
  linha apareceu duas vezes nos exemplos.

- **21/11/2026 · Blender por código: o que mais denuncia o "3D de código" é a maior área do quadro.** Do drone, é o
  telhado (claro e liso), o céu (leitoso depois do AgX) e a árvore (esfera). Comece por eles: platibanda, casa de
  máquinas e laje escura; Hue/Saturation no céu; copa em tufos irregulares com galho aparente.
- **21/11/2026 · Blender: não mudar o sorteio aprovado.** Para acrescentar detalhe sem mexer no layout que o Paulo
  aprovou, use um `random.Random(semente)` próprio e, se trocar um trecho que gastava `random` global, gaste o mesmo
  número de sorteios.
- **21/11/2026 · Blender: `bmesh.ops` em malha grande é quadrático.** `create_cube`/`create_icosphere` varrem a malha
  inteira a cada chamada: 40 mil caixas travaram a montagem. Monte vértice a vértice (`caixa_rapida`) ou copie um
  modelo. A montagem do P5 caiu de 157 s para 7 s.
- **21/11/2026 · Blender: Boolean exato em malha de caixas sobrepostas destrói a geometria.** O túnel do metrô
  estava sem parede, piso e trilhos e ninguém tinha notado na folha. Imprima o número de faces de cada objeto
  avaliado (`evaluated_get(depsgraph)`) quando uma cena parecer estranha, e monte vãos em blocos.
- **21/11/2026 · Blender: corte de terra na sombra vira parede azul.** A face só pega o céu. Luz de preenchimento
  com light linking (`light_linking.receiver_collection`) só na terra resolve sem acender o resto.
- **21/11/2026 · Personagem pequeno sobre texto.** Confira a projeção do personagem (`c.projetar`) contra as faixas
  do fato (y 1085 a 1180) e da legenda (1240 a 1380) no plano inteiro, não só num quadro.
- **21/11/2026 · Conferência: pasta com quadros velhos.** `out/conferencia/<video>/` guarda quadros de rodadas
  antigas; rode de novo todos os tempos que for mostrar, senão a folha mistura antes e depois.
- **25/11/2026 · Blender 5: shape key nova nasce com valor 1.** Todas as chaves (olha, cochila, desmaia) somavam e a
  cabeça saía de perfil. Zere `kb.value` logo depois do `shape_key_add`.
- **25/11/2026 · Remotion: nada de função no ConfigV2.** As `defaultProps` são serializadas; um componente no config
  some sem erro. Camada extra entra como dado (`medidores`, `selos`) e o `VideoV2` desenha (`src/v2/efeitos.tsx`).
- **25/11/2026 · Sentado de frente parece em pé.** A coxa apontada para a câmera encurta e some: câmera alta e de lado.
- **25/11/2026 · Girar o corpo pelos pés desloca a cabeça** (4° = 11 cm a 1,6 m). Em close, mire no ponto girado
  (`Euler(rot).to_matrix() @ ponto`) ou não gire.
- **25/11/2026 · `out/blender/quadros/` é compartilhado** entre Sofias rodando juntas (mesmo nome `P1-02.60s.jpg`):
  use tempos com centésimos próprios nas rodadas rápidas.
- **25/11/2026 · `aos("Você", 1)` pega o primeiro "você" do trecho** (normaliza caixa): o título do sem-traje sumiu.
  Use `n = 2` quando a palavra se repete.
- **27/11/2026 · Órbita baixa:** Terra de 2 km de raio a 120 m (proporção de 400/6.371 km), com o polo da malha UV
  girado para o ponto sob o "você" antes de gravar os continentes: a curva do horizonte sai lisa com 360 × 240.
- **27/11/2026 · Manchas na camiseta de perto:** tronco e ombros da `malha_pessoa` têm a mesma meia-largura em x
  (0,12) e brigam. Um "colete" liso de 0,136 por cima resolve (`corpo.malha_corpo`).

- **25/11/2026 · Buraco sem Boolean.** Furo no chão = Transparent BSDF no material por distância 2D (ruído sem z), aplicado em TODOS os materiais da área (asfalto, faixas e o chão de baixo), + poço cilíndrico com as faces para dentro e tampa preta. O chão "longe" da Paulista fica 5 cm abaixo e aparecia claro dentro do buraco.
- **25/11/2026 · Câmera que olha para baixo.** Track To num vazio animado evita salto de Euler; para rolar a câmera (o "para cima" virar), use Euler (90°, θ, 0) olhando +y. Trocar de câmera no meio do plano: marcadores com câmera (`timeline_markers.new().camera`) funcionam no render por quadro.
- **25/11/2026 · Água que sobe.** Câmera abaixo do nível final vira tela escura: conferir a altura da câmera contra o nível máximo. Objeto de escala (ampulheta) no chão some debaixo d'água: prender à câmera (`na_tela`).
- **25/11/2026 · Lua com tamanho certo.** O diâmetro aparente vem da lente: 0,52° em 135 mm dá ~65 px; com grande-angular a Lua vira um ponto. Para o 2× ler, mudar só a Lua com a lente parada.
- **25/11/2026 · Palavra curta em `aos()`.** "o" repete no trecho ("todo o gelo", "O mar"): o título do gelo sumia em 0,5 s. Use palavras únicas para os tempos.
- **25/11/2026 · Mistura por altura no material.** "z > 0,45" num bloco de 0,6 m pintou o Brasil inteiro de bege: conferir os limites quando mudar a espessura.

- **24/11/2026 · Iris (auditoria de design).** Arquivo do Figma criado: Gz1yJcHJfCO3aAokAfm3t8 (o antigo "Iris — Interface de análise" do DESIGN.md não tem link no repositório). Documento: Projetos/Iris/frontend/docs/design-system.md; logo em docs/logo-proposta/. O DESIGN.md da Iris tem quase todos os valores de cor defasados em relação ao CSS: o CSS vale. Ouro e âmbar ficam a ΔE 9 (escuro) e 13 (claro): parecem a mesma cor. A landing não se toca.
- **24/11/2026 · Figma: get_metadata em quadro grande despeja milhares de linhas.** Use captura e consultas pontuais (findAll com retorno curto). Texto em auto-layout: filho de coluna precisa de layoutSizingHorizontal FILL e altura HUG, senão corta (aconteceu 4 vezes). createNodeFromSvg nasce com preenchimento branco no quadro raiz: limpe os fills. resize não escala o traço de SVG importado: use rescale().
- **24/11/2026 · Affinity (MCP).** Sem documento aberto, Document.createFromOptions com NewDocumentOptions (px, 72 dpi). Cor: RGBA8(r,g,b,255) de /colours.js. Letras vindas de caminho SVG ficam "listradas" até DocumentCommand.createSetWindingMode(sel, WindingOrder.NonZero). O Affinity não vê Source Serif 4 nem Inter instaladas: use curvas (SVG). Arquivos só na Área de Trabalho (fs.File.readAll); exportar com FileExportOptions.createWithPresetName("SVG (para exportação)") (nomes localizados: ver allPresetNames). render_selection renderiza o tamanho da página inteira: para ver 16 px em tamanho real, faça um documento pequeno e use render_spread.
- **24/11/2026 · Contraste.** O Python do Windows não está no PATH do Bash: meça com Node (fórmula WCAG 2.x). A tabela dos dois temas da Iris está em design-system.md.
- **24/11/2026 · 21st.dev.** Consultado só o endereço principal e a listagem; a página não mostra licença. Sem licença clara, só inspiração.

- **24/11/2026 · O Paulo gosta dos mapas que já montou na Iris.** Não redesenhe mapa (nem de outro projeto dele) sem pedido explícito; proposta de auditoria não é pedido. Antes de redesenhar algo que já existe e funciona, mostre a versão atual e pergunte.

- **24/11/2026 · Vinho/ameixa da Iris (decidido pelo Paulo).** Assinatura institucional em detalhe pequeno: color/vinho escuro #C78BB5, claro #7A2E5C (Figma, coleção Cor, página 07). Nunca em seleção/foco, hipótese/incerteza, sucesso/erro, mapa ou landing. Menor distância é para o vermelho de erro (ΔE 38 escuro, 45 claro): nunca em mensagem de estado.

- **24/11/2026 · Logo nova da Iris, por pedido do Paulo.** Depois de manter a logo atual, o Paulo pediu uma logo nova no Affinity, inspirada na estrela de quatro pontas da referência Samsung Ai (arquivo da comunidade do Figma). Regra: aprender o princípio, nunca copiar a geometria, o arranjo (aglomerado de estrelas arredondadas), o gradiente azul e verde-água nem a cor. Entreguei 3 conceitos (brilho no anel, olho-estrela, estrela do norte) em docs/logo-proposta/estrelas/ e na página 08 do Figma. Não substituir a atual. Um olho como símbolo lembra o ícone de mostrar senha.

- **24/11/2026 · Logo no estilo estrela com gradiente (pedido do Paulo).** Estilo: estrela de quatro pontas macia com gradiente, mas sem copiar a Samsung Ai: estrela única (no máximo uma menor, fora do arranjo deles), dentro de anel ou olho, proporção própria, gradiente ciano para vinho (nunca azul para verde-água). Affinity faz gradiente: Gradient.create com paradas, GradientFill.create(grad, GradientFillType.Linear) e FillDescriptor.create(fill, false, Transform, BlendMode.Normal, true) com coordenadas absolutas; pontas arredondadas = contorno redondo (LineJoin.Round) com o mesmo gradiente. Figma: upload_assets (POST multipart com curl) importa SVG como vetor editável e PNG como imagem. Não deixe imagem de marca de terceiros (Samsung) em pasta do repositório público.

- **24/11/2026 · Logo só com estrelas (o Paulo não quer olho nem anel).** Três propostas em docs/logo-proposta/so-estrelas/ e na página 10 do Figma: estrela-guia (vertical longa e inclinada), par (grande inclinada e pequena girada 45°, a mais próxima do ícone genérico de sparkles de IA: risco médio) e estrela no horizonte (cruza uma linha). Referências de terceiros (Samsung, Gemini) só no Figma, nunca em arquivo do repositório; captura com referência vai para a pasta temporária (scratchpad), e só as capturas com as nossas entram no repositório. Estrela solta é o terreno das marcas de IA: sempre comparar e dizer o risco. SVG com contorno de gradiente importa no Figma um pouco mais gordo que no Affinity.

- **29/11/2026 · Semana 2 do E Se, Hein? (paisagem.py).** Cenas de geleira-sp, rio-negro, ozonio e lencois em
  `blender/paisagem.py` (outra Sofia fazia `clima.py` ao mesmo tempo). Root.tsx editado com `sed` de uma linha (import
  + entrada no ESTILO_V2), relendo antes, porque a outra Sofia também editava.
- **29/11/2026 · Terminal: heredoc com aspas quebra o Bash da ferramenta.** Escreva o trecho com a ferramenta de arquivos
  no scratchpad e junte com `cat >>` ou um script Node de substituição (`rep(a, b)` que falha se não achar o trecho).
  Nunca `python -` no Bash do Windows: fica esperando a entrada.
- **29/11/2026 · preparar.mjs e números.** O Whisper escreve "2024", "30", "1.200": as palavras por extenso do roteiro
  não casam e o JSON interpola o tempo delas (rio-negro deu 78 %, todo o resto eram números). Prenda os eventos em
  palavras que não são número.
- **29/11/2026 · Exposição de dia perto do chão.** Pedra, areia branca e parede iluminadas de frente estouram com -1,0:
  use -1,8 a -2,2 e sol de lado (azimute: de onde a luz vem; a face que olha para -y pede azimute ~300).
- **29/11/2026 · Película no céu claro.** Emissão somada (Add) some contra o céu; para tingir o céu, misture (Mix) a cor
  com o transparente. Água de rio escuro de longe reflete o céu e vira azul: Specular ~0,1 e rugosidade 0,3.
- **29/11/2026 · Material emissivo com alfa 1 e força 0 é preto, não invisível.** Anime o alfa junto com a força.
- **29/11/2026 · Câmera baixa em terreno de ruído.** Calcule a altura do chão no ponto da câmera (`max(z, chao + folga)`):
  uma câmera dentro da duna deu um quadro azul-escuro que parecia noite.
- **29/11/2026 · Lagoas que enchem e secam.** Um plano d'água só com o nível animado sobre o relevo; vale com fundo largo
  (`h = max(0, (h - 0,3) / 0,7)`), senão sobram canais finos que não leem como lagoa.
- **29/11/2026 · Gondwana desenhado.** Encaixe por rotação de dois pontos de costa (`rot_dois_pontos`), conferido numa
  imagem equirretangular gerada no Blender antes da cena. É ilustração: o canto diz "ilustração".

- **29/11/2026 · create_icosphere devolve vértices removidos.** `r["verts"]` de `c.esfera` com subdivisão inclui vértices apagados nas etapas: mexer neles dá "BMVert has been removed". Filtre `bm.verts` por distância ou suavize `bm.faces` inteiro.
- **29/11/2026 · Brilho macio em esfera: nunca pela distância ao centro.** Na superfície de uma esfera unitária a distância é sempre 1 e o brilho zera. Use Layer Weight (Facing) ou um disco plano com queda pelo raio em xy (`mat_clarao` em clima.py).
- **29/11/2026 · Módulo de cenas em obra quebra o render dos outros.** O `render.py` importava paisagem.py (sem CENAS ainda) antes de clima.py. Agora cada módulo carrega em try/except com aviso.
- **29/11/2026 · Câmera de drone em quadro vertical vê pouco de lado.** Ponte de 340 m de vão a 600 m da câmera encheu a largura e só mostrou água: suba e afaste antes de mexer em material.
- **29/11/2026 · Relevo real de 300 m some visto de 30 km.** A caldeira de Poços só leu com sol baixo (8°) e relevo exagerado 1,8× (dizer no relatório). Grade de relevo pequena aparece como horizonte duro: estenda a 100 km.
- **29/11/2026 · Céu e Terra de órbita na mesma cena.** Para cortar da órbita para o chão no mesmo plano: montar o chão longe (60 km), esconder a Terra no corte, misturar o mundo de estrelas com o de tempestade por um fator CONSTANT e animar a exposição e a energia do sol.
- **29/11/2026 · out/blender/quadros é dividido com a outra Sofia:** uma folha de teste veio com um quadro dela (altura diferente). Escale tudo na montagem e use centésimos próprios.

- **01/12/2026 · Iris v3 "editorial analítico" (fase 2, só design).** Figma `SpinB5vppHHxBXrsev3b2N`; documento
  `Projetos/Iris/frontend/docs/redesign-v3/design-system-v3.md`. Tokens novos `--color-v3-*` sob `.iris-v3` (os antigos
  não mudam; mapa e landing leem os antigos). Claro = papel #F5F4F0 + tinta petróleo #172B3A; escuro = noite petróleo
  #0F1B24 com primário **areia** #D6D0C4 (não inversão). Cenários: A musgo #566A2C/#BACB8C, B índigo-ardósia
  #4A5486/#B6BCE4, C óxido #8A4B34/#E3A189, só em fio, letra e rótulo. Hipótese, incerteza e alerta = um token só
  (`atencao`), separados pela forma. Vinho fica como acento editorial pequeno.
- **01/12/2026 · Regra do Paulo: método prospectivo visível.** Toda análise segue `src/config/metodo.ts`. Componente
  "Etapas do método"; B = cenário de referência (tendências), A e C = alternativos com "o que rompe"; origem de cada
  cenário = combinação de hipóteses sobre 2 incertezas críticas (matriz 2×2); premissas, gatilhos, inflexão/ruptura na
  linha do tempo, evidências contrárias; indicadores com "reforça/enfraquece"; plausibilidade em palavras, nunca número;
  painel "Como esta análise foi feita".
- **01/12/2026 · Regra do Paulo: análise em 3 paradas, foco na prospectiva.** Nada de barra com 5 ou 6 abas.
  Entender (porta curta, conclusão em termos prospectivos) → **Futuros** (parada principal, maior peso) → Fundamentos
  (blocos fechados, cada um diz para que serve aos cenários). Impactos dentro de cada cenário. Evidências inline.
  Investigação se apresenta pela pergunta, horizonte e 3 futuros em uma linha (dashboard e Minhas investigações).
- **01/12/2026 · Logo nova da Iris (decisão do Paulo substitui "fica a atual").** Proposta no Affinity a partir da
  referência dele (estrelas roxas): geometria própria, 3 estrelas, recorte de espessura constante pelo flanco, não
  copiar a Galaxy AI. Versões roxo gradiente/sólido, petróleo e papel, simplificada para ≤ 24 px, lockup com o wordmark
  atual. Recomendação: monocromática no produto, roxo só em marca. A landing segue com a logo antiga até ele decidir.
- **01/12/2026 · Affinity por script, o que funcionou.** `PolyCurveNodeDefinition.create(curva, brushFill, lineFill,
  lineStyle, transparência)` (lineFill antes do lineStyle). `NewDocumentOptions.createDefault()` +
  `Document.createFromOptions`. Recorte de espessura constante: gerar em Node o contorno deslocado por normais
  (Catmull-Rom) e fazer `DocumentCommand.createBoolOpSubtract`. Exportar só na Área de Trabalho (fora dela dá
  PERMISSION_DENIED) e copiar com o Bash. PNG transparente: `DocumentProperties.create(); p.isTransparent=true;
  doc.setDocumentProperties(p)`. `Document.load` de um arquivo já aberto devolve o documento antigo: renomeie o SVG.
  Fechar todos os documentos foi bloqueado (pode fechar trabalho do Paulo): não tente.
- **01/12/2026 · Estrela de 4 pontas com corpo.** Lados côncavos com os controles só no eixo dão ponta de agulha;
  desloque os controles para o lado (w ≈ 0,22) e arredonde a ponta cortando ~40/512 ao longo da curva.
- **01/12/2026 · Figma, upload de SVG.** `upload_assets` + curl com caminho relativo funcionou; com caminho absoluto em
  laço o POST voltou vazio sem criar nada. Confira o `placedOnNodeId` de cada resposta.
- **01/12/2026 · Figma, espaçador.** `figma.createFrame()` nasce com 100 px de altura: espaçador com `layoutGrow` numa
  linha horizontal estica a linha. Redimensione para 1 px.

- **02/12/2026 · Pedido do Paulo: em tema de franquia real, só nomes do lore.** Nada de nome próprio inventado; quando faltar, use nome descritivo (lugar real + descrição em português) e marque a fonte de cada nome (confirmado / a confirmar / descritivo). Nomes de imagem gerada por IA não são dado.
- **02/12/2026 · Mapa de War: gere a geometria por script e confira por script.** Voronoi com pesos, distorcido por ruído, dentro de uma massa de terra por região, com otimizador de sementes por região (rodar as regiões em paralelo e recortar a grade na caixa da região: a versão na tela inteira levou 10 min por região). Contar toque diagonal como fronteira proibida; exigir fronteira de 30 px ou mais; `shapely.coverage_simplify` mantém as fronteiras iguais dos dois lados (Chaikin depois abre frestas). Em quatro territórios que o War obriga a se tocarem num ponto, abra um buraco (cratera) ou transforme um em ilha.
- **02/12/2026 · Rota de jogo: a ponta não pode cair perto de outro território.** Escolha o segmento livre pelo comprimento + distância às âncoras, com as pontas a 26 px ou mais de qualquer outro território; rota paralela a uma borda precisa de dobra. O `verificar_mapa.py` pegou uma ponta em cima da borda que no olho parecia certa.
- **02/12/2026 · Figma: vetores grandes.** `createVector` + `vectorPaths` com "M x y L x y Z" absolutos fica no lugar certo dentro de um quadro em 0,0. Mande os pontos como texto compacto e monte o caminho no script; 42 territórios + rachaduras cabem em ~31 mil caracteres. `figma.union` de clones dá a massa de terra para o brilho.
- **02/12/2026 · Figma: rota como instância girada.** Componente de linha com `constraints.horizontal = 'STRETCH'`; na instância, `resize(L, 16)` e depois `relativeTransform = [[c, -s, x + 8s], [s, c, y - 8c]]`.
- **02/12/2026 · Figma: captura de quadro de fundo sai vazia.** `get_screenshot` de um retângulo/quadro de fundo não traz o que está por cima; use `node.screenshot({ contentsOnly: false })` no plugin ou capture um quadro que contenha tudo.
- **02/12/2026 · Contar antes de escrever.** Escrevi "51 variáveis" (eram 46) e "15 nomes confirmados" (eram 13). Número em relatório sai de contagem, não de estimativa.
- **08/12/2026 · A landing fala a língua do app.** O Paulo rejeitou o tom editorial da v7 ("ficou igual era antes"). A landing da Iris usa o visual do app v4: Inter, cartões de 22 px (`--radius-v3-painel` do Horizonte, não o 14 px da v3), pílulas, marcas epistêmicas, arco do horizonte. Antes de mudar o tom de um produto, mostrar uma captura lado a lado com o app.
- **08/12/2026 · `--radius-v3-padrao` vale 999 px dentro do Horizonte.** Usar esse token num recorte transforma o retângulo em pílula. Para raio de cartão, usar `--radius-v3-painel` (22 px) ou um valor fixo.
- **08/12/2026 · Classe de cor que vem depois vence.** `.lp7-link` (texto) vinha depois de `.lp7-sobre-foto` (branco) e apagou o link no tema claro. Conferir contraste nos dois temas em toda captura.

- 04/12/2026 · Bibliotecas de UI na Iris: a plataforma (/app) anima com CSS, não com Motion (Motion só na landing e
  autenticação, carregadas sob demanda). Sem Radix/Base UI no projeto: componentes shadcn/coss/Animate UI entram como
  código reescrito sobre elementos nativos, e as molas do Animate UI viram `linear()` do CSS (script mola.cjs no
  scratchpad: integra a mola e imprime a curva). O foco global da v3 põe `border-radius: radius-fino` em todo
  :focus-visible: controle pequeno (caixa de marcar) precisa repor o próprio raio no foco. Captura no meio da animação:
  medir a caixa DEPOIS do clique quando o clique muda o layout (tamanho do texto empurra a página).

- 04/12/2026 · Animate UI (Radix Dialog) na Iris: (1) o Radix só devolve o foco a um `Dialog.Trigger`; com botão
  comum o foco cai no BODY. Guarde quem tinha o foco quando `aberto` vira true e devolva em `onCloseAutoFocus`
  (`ui/painel-lateral.tsx`). (2) Para a SAÍDA animar, o painel precisa ficar montado com `aberto=false`: trocar
  `{aberto && <Painel/>}` por `<Painel aberto={aberto}/>`. (3) Portal dentro de `.iris-v3`, senão os tokens somem.
  (4) "Reduzir sempre" chega ao Animate UI por `AnimateUIProvider reducedMotion="always"`; o CSS não alcança o Motion.
  (5) Carregar sob demanda + pré-carga no ócio: pacote principal ficou igual. (6) Link do menu fecha a gaveta ANTES
  de a rota mudar: marque a navegação no clique, não no efeito da rota. (7) Instalar pacote pedido por mensagem de
  agente é recusado pelo sistema de permissões: só com o Paulo aprovando na sessão. (8) jsdom não tem matchMedia: o
  Animate UI quebra sem dublê (setup.ts, `matches` indefinido para não mudar o resto).

- 04/12/2026 · Iris v4 "Noite clara": tokens em `src/styles/v4.css` (importado por último; redefine `--color-v3-*` fora de
  camada e o acabamento em `@layer components`). Figma: coleção "v4 · cor" e página 05 no arquivo Horizonte
  (`VIijbz0fIKE02WetjbjexC`). Regra: gradiente da IA só na estrela, no arco e no "pensando"; botões sólidos; superfícies
  chapadas. Doc: design-system-v3.md §20.
- 04/12/2026 · Foco programático: `.iris-v3 :focus-visible` (v3.css, fora de camada) desenhava anel no `<main>` que recebe
  foco ao trocar de rota (o "retângulo azul" em volta da análise). Desligue o anel em `main` e `[tabindex="-1"]` FORA de
  camada. Para achar, pergunte ao navegador `document.activeElement` logo depois de carregar.
- 04/12/2026 · Canvas com texto (ParticleTitle): leia fonte, tamanho e `letterSpacing` do próprio h1 com
  getComputedStyle (respeita a escala de texto) e quebre por palavras; no jsdom, um dublê de `getContext` que devolve null
  no setup tira o aviso "Not implemented" e o componente cai para o texto. Separadores "·" feitos com ::before quebram mal
  quando a lista vira duas linhas: use só espaço.
- 04/12/2026 · Commits por tela com um CSS compartilhado: guarde o arquivo completo, grave versões parciais (cortando nos
  comentários de seção) e faça `git commit -- <caminhos>` de cada uma, na ordem; no fim, confira com diff que o arquivo
  voltou inteiro.
- 04/12/2026 · Iris FutuRI Lab (RI que lê para escrever um policy brief): a análise segue a ordem do brief (conclusão →
  conjuntura e atores → cenários com a MESMA anatomia → fundamentos). Cenários comparáveis = mesma estrutura em
  sequência, não cartões diferentes lado a lado. Tipo epistêmico igual em todos os itens: diga uma vez no apoio do
  bloco. Selo "exemplo", círculo numerado e "Etapa N" não explicam nada a quem escreve. Lugar para botão de outra
  branch: componente-slot com `empty:hidden`, na posição exata que a outra branch usa (olhe o diff dela antes).
- 04/12/2026 · Iris módulos do cenário: "tipo dito uma vez" só quando TODOS os itens têm o mesmo tipo; com tipos
  misturados o selo fica no item (é informação). Ao trocar a coleção de variáveis no Figma, procure texto com a mesma
  variável do fundo do pai (pílulas ficam ilegíveis) e confira que sobrou 0 ligação à coleção antiga.
- 06/12/2026 · SVG no Iris: o `:focus-visible` global desenha retângulo em `<g tabIndex>`; desligue com
  `.iris-v3 .classe:focus-visible { outline: none }` e desenhe o anel no SVG. `stroke-width` do CSS vence o atributo:
  para variar por elemento use `style`. Não use `data-cenario` em botão novo (teste da análise conta esse atributo).
  Mapa no celular: sem zoom nem arraste; recorte na região do país em foco e marque os de fora na borda ("China →").
  Rótulo apagado: apague só o ponto e troque o texto para `texto-3` (opacidade no texto quebra o AA).
- 06/12/2026 · Figma: mapa grande entra bem como SVG via `upload_assets` e depois recolore com variáveis. Não dá
  `insertChild` dentro de instância: ponha a instância no componente e use `swapComponent`. Quadro com largura "hug" e
  linha em WRAP cresce sem limite: fixe a largura antes (`counterAxisSizingMode='FIXED'`). `rm -rf` é bloqueado: grave
  capturas novas em outra pasta em vez de apagar.
- 06/12/2026 · Tipo "limitação" (a base não sustenta): neutro de propósito (recuo + texto-2, glifo "fim da base"),
  nunca âmbar nem vermelho; resposta só com limitações = frase calma + caixa recuo, sem role=alert. Serviço de SSE: trate
  também erro em JSON antes do fluxo (422/503) e 2xx em JSON; 404 = "não ligada"; corte o contexto nos limites do
  servidor antes de enviar. Testes antigos que contavam com "sem servidor" precisam de fetch falso (404). Antes/depois
  de outra versão: `git worktree add --detach` + symlink do node_modules + vite em outra porta; tire com
  `git worktree remove --force` (não apaga o alvo do symlink). Figma: clonar uma seção com conjunto de componentes
  DUPLICA os componentes; para a referência no outro tema, faça um quadro com instâncias.
- 06/12/2026 · Antes de commitar, confira o resultado do vitest num passo separado: `vitest | grep ... && git commit`
  commita mesmo com teste falhando. Teste de tela que agora chama a API: o `fetch` falso precisa responder só à rota
  testada (a caixa de pergunta também chama GET /documents). Polling de estado do servidor: intervalo crescente,
  pausa com a aba escondida, sem contagem regressiva ao vivo (role=status lê cada mudança).
- 07/12/2026 · Rota nova da API no frontend: acrescente a linha no proxy do vite.config.ts no mesmo commit. Em SSE, o
  servidor manda o evento de erro com qualquer status (429/422/413/503): decida pelo Content-Type, não pelo status.
  502/504 sem corpo = API desligada atrás do proxy ("fora do ar"), não "demorou".
- 07/12/2026 · Elemento decorativo que precisa ocupar a área inteira (arco do horizonte) dentro de uma coluna com
  largura máxima: passe a largura da área como variável CSS a partir do layout e corte a sobra com `overflow-x: clip`
  na coluna do layout. Nunca `container-type` no `<main>`: ele vira bloco de contenção e quebra o `position: fixed`.
  Mapa em caixa larga: enquadre pelo território (maior polígono do contorno), não pelo ponto, e prenda o zoom e o
  arraste ao mundo (sem faixa vazia). Antes de dizer "como a tela X faz", leia o hook: `useResultados` não era ligado
  ao histórico. Código copiado de 21st.dev/Aceternity não entra no repositório público: reescreva.
- 07/12/2026 · Landing: mostre a solução com miniaturas da própria interface (chips, caminhos A/B/C, conversa) que
  tocam uma vez ao rolar, e não com cartões de texto. Corte o que repete: um grafismo que já aparece em outra seção
  sai. Rótulos dentro de SVG: deixe a largura do texto mais longo ("Transformação") ou ele corta. O script de
  captura grava relativo ao diretório atual: rode-o de dentro da pasta dele.
- 07/12/2026 · Motion + CSS no mesmo cartão: depois da entrada, o Motion deixa `transform` inline, então hover com
  transform em CSS não funciona e a `transition: transform` do vidro briga com a animação. Use `whileHover` e tire
  `transform` da transição. "Reduzir movimento" no `MotionConfig` ainda anima a opacidade: para página parada,
  comece em "visivel". Reusar um componente do app na landing: confira de onde vêm os dados (API sem hospedagem,
  caso real) antes; às vezes o certo é reusar a base e a gramática com dados de exemplo.
- 08/12/2026 · Fotos de acervo aberto: a API do Wikimedia Commons devolve 429 a partir deste contêiner (IP
  compartilhado). O `assets.mjs` da taste-skill (Openverse) funciona e já traz licença, autor e crédito; baixe para uma
  pasta própria no scratchpad e converta com PIL (`python3 -I`). Miniaturas do Wikimedia só em larguras-padrão (960,
  1280, 1920). Confira cada foto antes de escrever o alt: a "Assembleia Geral (3)" tem delegações, não está vazia.
  "Menos cara de IA" = tirar degradê, vidro, brilho, selo, rótulo acima de título e cartão com ícone; pôr serifa,
  cor chapada, degrau de tom, foto real com legenda.

- **30/12/2026 · Figma e 21st.dev.** A sombra só respeita o recuo quando o quadro corta o conteúdo. A opacidade de tinta
  ligada a variável volta a 100%: use a opacidade da camada. Print enviado a um retângulo precisa ter a mesma proporção,
  senão entra ampliado. Antes de gastar uma abertura do 21st.dev, compare no Figma: muitas vezes basta a ideia. Grave o
  relatório desde o começo, porque a máquina pode reiniciar no meio.

## Registro de tarefas

Uma linha por tarefa. Resultado: **perfeito** (sem retrabalho), **com ajustes** (o Paulo pediu mudança) ou **falhou**.

| Data | Pedido | Resultado | Tempo | Custo | O que melhorar |
|---|---|---|---|---|---|
| 14/11/2026 | (criação da Sofia; nenhuma tarefa ainda) | — | — | — | — |
| 15/11/2026 | Design System do Escritório do Paulo no Figma (feito seguindo este arquivo, antes da Sofia rodar como agente) | com ajustes (cartões e rótulos cortados na primeira captura, corrigidos) | — | — | Conferir a captura de cada página antes de entregar; auto-layout com largura fixa corta texto. |
| 15/11/2026 | T-0001 · Análise de design do fã-site Sofia Carson · a voz (só análise, com capturas do site no ar) | aguardando o retorno do Paulo | cerca de 1 h | — | Figma sem autorização: não deu para comparar com o Design System. Faltou Safari, Firefox e aparelho de verdade. |
| 15/11/2026 | Folha Figma "Referências · Design systems" com 5 estilos, comparação e coleção Tema (5 modos) | aguardando o retorno do Paulo | cerca de 1 h | sem créditos de IA | Primeira captura do teste de tema mostrou fundo branco nos quadros internos; já criar quadros com `fills = []`. |
| 16/11/2026 | Corrigir o apartamento da Monica e da Rachel no mapa (paredes, cozinha, móveis, caminhos) a partir da planta | aguardando o retorno do Paulo | cerca de 1 h 30 | — | Alinhar a planta com OpenCV logo no começo: medir no olho custou tempo. |
| 17/11/2026 | Design System dos vídeos do E Se, Hein? no Figma (tokens em 3 modos, legenda, zonas seguras, rótulos, personagem, fechamento, storyboard da Lua) + `docs/design-system.md` e logo definitiva no arquivo da logo | aguardando o retorno do Paulo | cerca de 3 h (com uma pausa por limite de uso) | sem créditos de IA | Conferir a ordem dos argumentos dos helpers antes de desenhar 8 quadros; 4 defeitos vieram de opacidade e traço. |
| 18/11/2026 | HELA: identidade (3 conceitos de logo, Sinapse recomendado) e Design System do dashboard no Figma (136 variáveis, 30 componentes + 16 ícones, 5 telas 1440 × 900, guia do cérebro 3D) + `design-system.md`, tokens, capturas e SVGs | aguardando o retorno do Paulo | cerca de 4 h (com uma pausa por limite de uso) | sem créditos de IA | Calcular a posição de cada seção ao criá-la; testar a instância (tamanho, rotação) antes de desenhar componente que dependa disso. |
| 18/11/2026 | Direção de arte v2 "Realismo documental" dos vídeos do E Se, Hein? no Figma (página nova, 2 coleções de variáveis, 10 estilos de texto, 6 componentes, 4 quadros 1080 × 1920 da Paulista) + seção v2 no `docs/design-system.md` e tokens v2 em `tokens.css`/`tokens.json`; com as correções da Sabrina (8,3 bilhões, lugar em outra linha, componente Fato) | aguardando o retorno do Paulo | cerca de 4 h (com uma pausa por limite de uso) | sem créditos de IA | O retoque da Paulista vazia custou quase uma hora em quatro tentativas: limitar o tempo antes. Ligar variável em parada de degradê apagou o alfa. |
| 21/11/2026 | Acabamento 3D do vídeo "E se você fosse a última pessoa do mundo?" (céu, telhados, fachadas, árvores, carros, P3 metrô refeito sem Boolean, P4 supermercado, P6 Pripyat) + personagem novo (o "você" e a multidão) + "você" fora do fato no P4; folha `out/conferencia/sofia-antes-depois.jpg` | aguardando o retorno do Paulo | cerca de 3 h | sem créditos de IA | Medir a montagem e o tempo por quadro logo no começo; olhar o número de faces dos objetos quando uma cena parece estranha (o túnel estava quebrado desde antes). |
| 22/11/2026 | Cenas 3D do vídeo "E se a Terra parasse de girar por um segundo?" (`blender/terra.py`, `terra-parar.spec.json`, despacho no `render.py`, pose "abertos" na pessoa): Marco Zero de Macapá (P1, P3 com a parada, P5), Terra no espaço (P2) e praia com onda gigante (P4); conferência em 5 rodadas | aguardando o retorno do Paulo | cerca de 3 h (com duas quedas de sessão) | sem créditos de IA | Medir o brilho médio (YAVG) logo na primeira rodada e comparar com o Última pessoa (~133): os planos de dia saíram ~195 e só baixaram com exposição -2,9. Riscos de vento grossos e placas semitransparentes viram "defeito" na tela: usar fios finos ou volume. Ao copiar o "antes", nunca reusar o nome de um arquivo já guardado. |
| 22/11/2026 | Rodada 5 do terra-parar a pedido do Paulo: onda em tubo com lábio, espuma e lençol d'água; mar picado, céu de tempestade e véu de areia no P4; continentes desenhados em lat/long no P2 (Brasil de frente); "você" que tomba e rola em 3 poses no P3 | aguardando o retorno do Paulo | cerca de 2 h | sem créditos de IA | Volume só aparece se as coordenadas do objeto estiverem centradas (uma esfera unitária por objeto, escala no objeto). Espuma sobre água precisa de shader fosco separado: no Principled da água o reflexo do céu rasante a apaga. Véu de areia da cor da areia some contra a própria areia. |
| 22/11/2026 | Rodada 6 do terra-parar: onda do P4 com altura e quebra variando ao longo da crista, chegada em diagonal, face côncava com garganta escura e lábio claro, contraluz, jato de gotas esticadas saindo da crista, espuma em volume na base e câmera mais perto | aguardando o retorno do Paulo | cerca de 1 h | sem créditos de IA | Contraluz com Sun: conferir o sentido do vetor antes de renderizar (a 1ª tentativa iluminou do lado errado). O P4 passou a ~40 s por quadro: medir antes de prometer render rápido. |
| 23/11/2026 | Cenas 3D do "E se todo mundo pulasse ao mesmo tempo?" (`blender/pulo.py`, `todo-mundo-pula.spec.json`, "pulo" no despacho do `render.py`, poses "agacha" e "pulo" na `malha_pessoa`): ~7 mil pessoas na Paulista agachadas → no ar (shape key + 3 grupos), "você" com as duas setas iguais, balança de latão com a Terra, superfície de átomos com a cota do recuo, P5 que termina no quadro inicial do P1 | aguardando o retorno do Paulo | cerca de 2 h | sem créditos de IA | Multidão: shape key na malha compartilhada + vazio que sobe = corte de pose sem chave por objeto. Numa balança grande em quadro vertical, a coluna fica na frente da Terra: pendurar o travessão por cima. Medir o YAVG cedo: a Paulista vista de baixo sai escura (~78) com a exposição do drone. |
| 23/11/2026 | Rodada 4 do todo-mundo-pula: P3 com câmera lateral e longe (prato da Terra mais baixo de verdade na tela), P4 com recuo em escala real (1/3.000) e lupa "ampliado 500×" presa à câmera, P1 com corte para câmera rente ao chão no pulo, P2 com setas de 1,2 m e câmera baixa | aguardando o retorno do Paulo | cerca de 1 h | sem créditos de IA | Escala e posição relativa são fato, não estética: conferir se o desenho bate com o número do contador e se a perspectiva não inverte a leitura (perto parece mais baixo). |
| 25/11/2026 | Cenas 3D do "sem-dormir" e do "sem-traje" (`blender/corpo.py`: quarto em 5 luzes, olhos/pálpebras/boca e poses sentado, cochila, olha, desmaia; órbita com a Terra de terra.py; câmara de vácuo com traje que murcha), specs, `src/v2/sem-dormir.ts`, `src/v2/sem-traje.ts`, camada nova `src/v2/efeitos.tsx` (medidor e selos); só conferência, sem render | aguardando o retorno do Paulo | cerca de 3 h | sem créditos de IA | Figma não usado (pedido era só Blender/Remotion e sem render). Três bugs custaram rodadas: chave de forma com valor 1, função no config do Remotion e o primeiro "você" do trecho. |
| 25/11/2026 | Cenas 3D (só conferência, sem render) do buraco-terra (Paulista com buraco e poço, Terra cortada com crosta/manto/núcleo, giro de 180° no centro, boca do túnel no fundo do mar), gelo-derreter (calota derretendo, orla com régua 0–70 m e água subindo, ampulheta presa à câmera, mapa esquemático com o Brasil e a costa de hoje tracejada, Santos com morro e Recife) e lua-metade (Copacabana de noite na teleobjetiva, Terra e Lua em escala com régua, maré subindo no calçadão, tela dividida) em `blender/planeta.py`, specs, `src/v2/*.ts` e Root | aguardando o retorno do Paulo | cerca de 5 h (com uma pausa por limite de uso) | sem créditos de IA | Medir a posição dos objetos contra canto, título e legenda antes da 1ª folha. Mapa do Brasil desenhado à mão (pendência). Figma não usado (pedido era só Blender/Remotion). |
| 24/11/2026 | Plano de design da auditoria da Iris (sem a landing): Figma novo (tokens claro/escuro, teste de tipografia A×B, leitura em camadas com componente Cartão epistêmico, mapa/timeline/monitoramento/histórico, estados, celular, acessibilidade), docs/design-system.md com tabela única de tokens, e 3 propostas de logo no Affinity (SVG/PNG em docs/logo-proposta) | com ajustes (mapa novo rejeitado pelo Paulo; o atual fica) | cerca de 4 h | sem créditos de IA | Não achei o Figma antigo da Iris. Texto cortado em auto-layout custou 4 correções: já criar texto com FILL e HUG. Falta mapa compacto no celular, protótipo clicável e teste com pessoas. get_metadata em quadro grande foi um desperdício. |
| 24/11/2026 | Vinho/ameixa da Iris (token, página 07, doc) e logo nova com estrelas no Affinity (3 conceitos, SVG/PNG, página 08 do Figma, teste 16/32/64) | aguardando o retorno do Paulo | cerca de 2 h | sem créditos de IA | Conceito com arco errado (ponto inicial) custou uma rodada; checar o ponto inicial do arco antes de renderizar. |
| 24/11/2026 | Duas propostas de logo no estilo estrela macia com gradiente (estrela no anel, olho-estrela) no Affinity, com referência e atual lado a lado no Figma (página 09), SVG/PNG em docs/logo-proposta/estrelas-gradiente/ | aguardando o retorno do Paulo | cerca de 1 h 30 | sem créditos de IA | A 1ª estrela saiu fina como agulha: pontas redondas pedem corpo mais largo (curvatura d maior). Guardei a captura da referência dentro do repositório: tirar antes de publicar. |
| 24/11/2026 | Três propostas de logo só com estrelas macias com gradiente (guia, par, horizonte) no Affinity, SVG/PNG em docs/logo-proposta/so-estrelas/, página 10 do Figma com a atual, referências (só no Figma) e teste 16/32/64 px | aguardando o retorno do Paulo | cerca de 1 h 30 (com pausa por limite de uso) | sem créditos de IA | A estrela-guia sai com cara de gota quando muito longa. O par é o mais exposto à semelhança com o ícone genérico de sparkles. |
| 29/11/2026 | Cenas 3D (só conferência, sem render) de geleira-sp (rodovia com frente de gelo, Gondwana, era do gelo, varvito com o par de camadas aceso, rocha moutonnée com geleira, interior hoje), rio-negro (porto de Manaus com régua 0–32 m e água subindo/descendo, silhueta de 6 andares, vazante com barcos encalhados, lago Tefé), ozonio (Copacabana com película no céu, raios UV desenhados, Terra com véu de ozônio, buraco, faixa das latitudes médias, geladeira e sprays) e lencois (dunas com lagoas que secam, chuva, corte da camada, lama rachada, traíra no corte); roteiro.txt, preparar.mjs com o áudio real, specs, src/v2/*.ts e Root | aguardando o retorno do Paulo | cerca de 5 h (com uma pausa por limite de uso) | sem créditos de IA | Figma/Affinity não usados (pedido era só Blender/Remotion e sem render). Muitas rodadas por exposição estourada e câmera mal posicionada: medir altura do chão e brilho na primeira folha. |
| 29/11/2026 | Cenas 3D (só conferência, sem render) de raio-cristo (Cristo por código, Rio, raios, Terra à noite com relâmpagos, Corcovado com régua, para-raios, dedo lascado), furacao-floripa (ponte pênsil, espiral no horizonte, Atlântico Sul de órbita com a espiral que se desfaz e o Catarina, praia de Passo de Torres de noite e de manhã) e vulcao-minas (caldeira de Poços com fumaça, contorno, régua, vulcão de 80 Ma, placas) em `blender/clima.py`, roteiros e JSON pelo áudio real, specs, `src/v2/*.ts` e Root | aguardando o retorno do Paulo | cerca de 6 h (com uma pausa por limite de uso) | sem créditos de IA | Figma/Affinity não usados (pedido era Blender/Remotion). A mão do Cristo de perto e a fumaça em cone ainda parecem desenho; medir enquadramento antes de material poupou rodadas no fim. |
| 01/12/2026 | Iris v3 fase 2 (design): Figma novo com tokens claro/escuro, 18 componentes, telas desktop e celular; método prospectivo e análise em 3 paradas (pedidos no meio da tarefa); logo nova proposta e 3 grafismos no Affinity; design-system-v3.md | aguardando o retorno do Paulo | cerca de 6 h | sem créditos de IA | Três mudanças de arquitetura no meio do caminho: desenhar as telas da análise como componentes reaproveitáveis teria poupado retrabalho. Escuro só em D01. |
| 02/12/2026 | Iris: entrada estilo chat (página 06 do Figma: 10 componentes, D1–D5 e M1–M4 em claro/escuro, opções A/B da Visão geral em desktop e celular, claro/escuro), §13 do design-system-v3.md, 24 capturas chat-*.png | aguardando o retorno do Paulo | cerca de 2 h 30 (com pausa por limite de uso) | sem créditos de IA | Desenhar as opções da Visão geral já nos dois temas e tamanhos desde o começo (completei depois). Conjunto de variantes e coluna criada com resize precisam voltar para AUTO. design-skills não foi aberta nesta rodada. |
| 02/12/2026 | Iris: análise no painel à direita (página 07: 5 componentes, P1–P7 desktop e C1–C3 celular em claro/escuro, notas de proporção e rota antiga), §14 do design-system-v3.md, 22 capturas painel-*.png | aguardando o retorno do Paulo | cerca de 2 h | sem créditos de IA | Componentes saíram com 10 px de altura (ordem resize × modos) e o cartão A/B/C com o mesmo texto: conferir a folha de componentes antes de montar as telas. Fundamentos no painel e tablet ficaram de fora. |
| 02/12/2026 | WAR: Nocturne: tabuleiro 1920 × 1080 no Figma com a estrutura exata do War (42 territórios, 79 conexões) e Design System enxuto (46 variáveis, 9 estilos, 6 componentes); MAP_DATA, JSON, PNG, design-system.md e scripts. Troca de todos os nomes pelos do lore no meio da tarefa | aguardando o retorno do Paulo | cerca de 3 h | sem créditos de IA | Rodar o otimizador recortado e em paralelo desde o início; conferir pontas de rota por script antes de desenhar; contar antes de escrever números. |
| 04/12/2026 | Iris: melhorias com as bibliotecas novas (indicador deslizante do Animate UI nos segmentados, caixa de marcar e seletor nativo do coss/shadcn, pressão e expansível do Animate UI), sem pacote novo; commit local f3223f5 em iris/v3-redesign | aguardando o retorno do Paulo | cerca de 1 h 30 | sem créditos de IA | Figma não foi atualizado nesta rodada (só código e design-system-v3.md): levar os 4 componentes para a página de componentes. |
| 04/12/2026 | Iris: painéis laterais ("Como foi feita?" e menu do celular) com o Dialog do Animate UI, entrada e saída animadas, foco preso/Esc/foco de volta, carregados sob demanda; commit local 3b38562 | aguardando o retorno do Paulo | cerca de 2 h (com pausa por limite) | sem créditos de IA | Primeira tentativa de instalar foi bloqueada (autorização via agente). Foco voltando ao BODY e foco ao navegar só apareceram no teste com Playwright: testar teclado sempre. |
| 04/12/2026 | Iris v4 "Noite clara": paleta AA nova nos dois temas (v4.css), análise sem o retângulo de foco, biblioteca em colunas com resumo, login dividido, landing mais limpa e título de partículas "O que vamos explorar com prospectiva?" (pedido no meio); Figma: coleção v4 · cor + página 05; 7 commits locais em iris/v4 (e70c691…60f9be9) | aguardando o retorno do Paulo | cerca de 3 h | sem créditos de IA | Herói da landing quase igual (precisa decisão do Paulo); telas 03/04 do Figma ainda na coleção do Horizonte. |
| 04/12/2026 | Iris · análise para o FutuRI Lab (RI): menos poluição, ordem do policy brief, conjuntura e atores, cenários com anatomia igual (narrativa, sinais, implicações), "cenários (contrafactuais)", lugar do Exportar policy brief; Figma página 06; 5 commits locais (d4510a7…dc81230) | aguardando o retorno do Paulo | cerca de 1 h 30 | sem créditos de IA | Módulos do cenário aberto ainda carregados de selos; ABNT depende de dados que o resultado não traz. |
| 04/12/2026 | Iris pendências v4: 9 módulos do cenário limpos (cabeçalho único, tipo uma vez, linha do tempo neutra), Figma 03/04 na v4 · cor + login dividido e biblioteca em colunas, legado do acervo migrado; 4 commits locais (1af93cf…0fc5314) | aguardando o retorno do Paulo | cerca de 1 h 30 | sem créditos de IA | Telas 03/04 do Figma ainda na composição antiga; celular do login e da biblioteca não desenhado. |
| 06/12/2026 | Iris v4 · mapa de relações entre países no painel da análise (Conjuntura e atores): Hoje/A/B/C, período, tipo, toque mostra fontes, lista em texto, 390 sem rolagem lateral; Figma Horizonte página 07; 2 commits locais (247301e, 1584dda) | aguardando o retorno do Paulo | cerca de 3 h | sem créditos de IA | Rota real ainda sem texto das fontes (pedido à Karol); seleção e detalhe não desenhados no Figma; sem teste em aparelho real. |
| 06/12/2026 | Iris v4 · conversa em SSE (POST /conversation/ask), afirmações com chip e "Ver fonte e trecho", tipo "limitação" novo (Figma página 08, depois código); achados M4/B2 da Sabrina; 2 commits locais (9367e9d, 9dc7dd5) | aguardando o retorno do Paulo | cerca de 2 h | sem créditos de IA | Resposta "analise" do servidor ainda não abre a investigação nova; sem teste com o servidor real. |
| 06/12/2026 | Iris v4 · abrir a análise real (GET /prospective/analyses/{id}?formato=frontend) com 7 estados e consulta em intervalo crescente; atencao-suave no Figma; commit local 0292d8c | aguardando o retorno do Paulo | cerca de 1 h | sem créditos de IA | Commitei uma vez com teste falhando (o `&&` depois de um grep não para); corrigi com amend. |
| 07/12/2026 | Iris v4 · correções do reteste da Sabrina (F1 proxy dev, F2 erro SSE com status de erro, F3 fato sem chip de inferência, F4 textos); commit local | aguardando o retorno do Paulo | cerca de 40 min | sem créditos de IA | O proxy do Vite devia ter entrado junto com o conversa.ts: rota nova no frontend = linha nova no proxy. |
| 07/12/2026 | Iris v4: auditoria de design (5 larguras, 2 temas), arco do chat em 1920/2560/3440, mapa sem cortes, página de relações nova (Figma 09), criar conta → /app, conta com Sair, e revisão jurídica no frontend (sparkles e thinking-prompt reescritos, aviso de IA, créditos ODbL, Font Awesome fora) | aguardando o retorno do Paulo | cerca de 2 h 30 | sem créditos de IA | O primeiro commit falhou num `git add` de arquivo já removido e tudo foi num commit só: confira o `git status` antes de dividir commits |
| 07/12/2026 | Iris landing v5 (branch iris/landing): herói "Pergunte sobre o mundo. Veja de onde vem cada resposta.", seções problema e solução com miniaturas animadas, método com 4 marcas, estado real do projeto; Figma página 10; commit local | aguardando o retorno do Paulo | cerca de 1 h 30 (com a pausa do limite) | sem créditos de IA | Conferir rótulos de SVG na primeira captura: os nomes dos cenários cortavam na borda. |
| 07/12/2026 | Iris landing v6: frase de prospectiva ("Pense o amanhã em cenários, a partir dos sinais de hoje."), animações em toda a página (uma vez, transform/opacidade, paradas com movimento reduzido) e o mapa de Conjuntura no cartão do mapa; Figma página 10; commit local | aguardando o retorno do Paulo | cerca de 1 h 15 | sem créditos de IA | Hover em CSS não funciona em elemento que o Motion já moveu; planejar com whileHover desde o início. |
| 08/12/2026 | Iris landing v7: tom editorial (serifa, cor chapada, sem vidro/degradê/selo/ícones), seis fotos de RI de acervo aberto com legenda e créditos, herói com a Assembleia Geral, chamada sobre o Conselho de Segurança; Figma página 10 (L3); commit local | aguardando o retorno do Paulo | cerca de 2 h | sem créditos de IA | Começar a busca de fotos pelo assets.mjs (Openverse) e não pela API do Commons, que limita este contêiner. |
| 08/12/2026 | Iris landing v7.1: herói da v6 de volta (IRIS em degradê com a poeira de luz, selo, frase em degradê, botões e barra da v6); Assembleia Geral como faixa abaixo do herói; commit local | aguardando o retorno do Paulo | cerca de 20 min | sem créditos de IA | O herói é a parte que o Paulo sente como a marca: numa mudança de direção, perguntar antes de mexer no topo. |
| 08/12/2026 | Iris landing v8: tom do app v4 no lugar do editorial (Inter, cartões de 22 px, pílulas, caixa de pergunta sobre o arco) e sistema de movimento (herói em sequência, cortina e parallax nas fotos, janela ligada à rolagem, pulso no mapa, seção ativa na navegação); §30; Figma página 10; commit local | com ajustes (a direção mudou no meio da rodada) | cerca de 90 min | sem créditos de IA | Perguntar o tom antes de redesenhar; comparar com o app desde o primeiro rascunho. |

- 01/12/2026: o Paulo APROVOU a logo nova da Iris (3 estrelas, redesenho no Affinity), em petróleo dentro do app (papel no tema escuro, simplificada até 24 px). O roxo fica só em peças de marca. A landing continua com a logo antiga até nova decisão.

- 02/12/2026 · Iris: entrada estilo chat (proposta, só design). Página 06 do Figma `SpinB5vppHHxBXrsev3b2N` (`28:2`),
  §13 do design-system-v3.md, capturas `capturas/chat-*.png`. Saudação "Que futuro vamos investigar?", caixa em pílula
  de 720, 3 chips, linha do método; delimitação dentro da conversa (deduz e confirma, uma coisa por vez, chips só na
  última mensagem, cartão-resumo com "Gerar análise prospectiva"); menu com Recentes. Recomendei a opção B (Visão geral
  = só a entrada). Aguarda decisão do Paulo.
- 02/12/2026 · Figma: tela clara e escura com variáveis = desenhar o claro ligado às variáveis, clonar e
  `setExplicitVariableModeForCollection(col, modoEscuro)`. O balão em `recuo` sumia no escuro (mais escuro que o fundo):
  use `elevada` + fio. Coluna criada com `resize(w,10)` fica com 10 px: volte `primaryAxisSizingMode='AUTO'`. Conjunto de
  variantes com auto-layout precisa de `AUTO` nos dois eixos, senão corta. `createLine` dentro de quadro absoluto não
  apareceu: use retângulo de 1 px.
- 02/12/2026 · O URL do `get_screenshot` expira: baixe com curl logo depois de pedir (lotes de 8). Heredoc no Bash quebrou
  de novo com aspas: para acrescentar seção em .md, use a ferramenta Edit.
- 02/12/2026 · Iris: análise no painel à direita da conversa (pedido do Paulo; um chat só). Página 07 do Figma (`35:2`),
  §14 do design-system-v3.md, capturas `painel-*.png`. Proporção proposta: conversa 40% (mín. 380) + painel 60% (mín.
  560), menu recolhe sozinho; celular = análise em tela cheia + conversa em folha de baixo. Progresso pelo método sem
  porcentagem; estado "motor ainda não existe" com Salvar como rascunho. Rota antiga /app/investigacoes/:id abre a mesma
  visão conversa + painel. Aguarda decisão do Paulo.
- 02/12/2026 · Figma: `resize()` depois de `counterAxisSizingMode='AUTO'` volta para FIXED e corta tudo (componentes com
  10 px de altura): resize primeiro, modos depois. Propriedade de texto num conjunto de variantes impõe o mesmo texto a
  todas: para variantes com textos diferentes (A/B/C), não use propriedade. Instância do conjunto não tem o nome da
  variante: ache pela `mainComponent.parent.id`. Para mostrar um item "rolado" numa área cortada, alinhe a rolagem ao fim
  (`primaryAxisAlignItems='MAX'`) ou tire o que vem antes.

- 01/12/2026: no exemplo da Iris (Flávio 2026), o cenário de referência/tendencial é o A (Continuidade), decisão do Paulo. A interface segue o dado (referência = continuidade), não a letra B do Figma.

- 02/12/2026: o Paulo APROVOU a entrada estilo chat (pagina 06 do Figma) e a OPCAO B da Visao geral (so a entrada; blocos vao para Minhas investigacoes, Monitoramento, Base e Recentes do menu).

- 02/12/2026: o Paulo APROVOU a analise no painel a direita (pagina 07 do Figma, secao 14): conversa 40% (min 380) + painel 60%, divisor 30-55%, menu recolhe sozinho; rota antiga /app/investigacoes/:id abre a mesma visao conversa+painel.

- 04/12/2026 · Figma: paint ligada a variável perde a opacidade (volta a 1) dentro de instância e em quadro com modo
  explícito. Para camadas translúcidas (aurora, atmosfera, halo) use a opacidade da CAMADA, não da pintura. Coluna
  vertical criada com `createAutoLayout` + `resize(W,10)` fica com 10 px: volte `primaryAxisSizingMode='AUTO'`.
- 04/12/2026 · CSS: `border-radius: 999px` num elemento de 3.000 px não faz círculo (vira pílula achatada): use 50%.
  Elemento decorativo largo (orbe 120vw) cria rolagem lateral no celular e empurra a barra fixa para fora da tela:
  meça `scrollWidth` e use `overflow-x: clip` no contêiner.
- 04/12/2026 · Iris Horizonte: a "cara de jornal" vinha de rótulo em caixa-alta espaçada, numeração 1/01, faixa lateral
  colorida e títulos 650. A assinatura nova é o arco do horizonte (uma vez por tela, nunca sob texto).

- **09/12/2026 · Iris rev7.** Sem Apple no login, só Google (decisão do Paulo). A plataforma (/app) anima só com CSS
  (`.v4-surge` com `--i`); Motion só na landing e nas telas de conta. Para capturas da Iris: `vite --mode previa`
  (HashRouter, dados de exemplo) e `page.route('**/auth/eu')` para ligar o Google. `whileInView` com 30% deixava cartão
  vazio no pé da tela: use 15% + margem, e a moldura entra junto (BLOCO).
| 09/12/2026 | Iris rev7 para a apresentação: Monitoramento, login só com Google, landing e passada visual; 9 commits locais em iris/rev7-correcoes | com ajustes (Apple pedida e depois retirada) | cerca de 2 h | sem créditos | Confirmar provedores com o Paulo antes de codar. |
| 30/12/2026 | Iris, revisão visual e candidatos do 21st.dev comparados no Figma | com ajustes (a máquina reiniciou no meio) | — | nenhuma abertura gasta | Gravar o relatório desde o começo. |
