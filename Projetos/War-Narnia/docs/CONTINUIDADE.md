# Mesa de campanha • Continuidade entre assistentes

## Antes de trabalhar

Usar a branch `astra/jogo-3d` do repositório paulomarcelli/Projetos. Conferir o diretório `Projetos/War-Narnia`. Executar `git fetch origin`, revisar `git status` e comparar com `origin/astra/jogo-3d`. Se a árvore estiver limpa, atualizar com `git pull --ff-only origin astra/jogo-3d`. Em caso de divergência, conciliar os dois trabalhos antes de enviar. Preservar alterações locais, inclusive as de outros projetos do monorepositório.

Atualizar este arquivo junto de cada entrega, com decisões, testes feitos e pendências. Enviar os commits desta branch ao GitHub sem force push. Preservar .claude/ e agentes/. Sem merge, publicação do jogo, segredos, configuração pessoal ou gastos.

## 16 de dezembro • Costas, mar vivo e batalha animada

Referência de arte do Paulo: maquete de fantasia sobre mesa de madeira num terraço, mar turquesa com espuma, falésias, rochas no mar e cachoeiras, luz do sol filtrada por folhas.

- Costas sem degraus: Terreno.py grava no alfa do vértice uma máscara de terra (1) e mar (0), com a costa em 0,5. O relevo passou a ter um só material, M_Terra, que separa terra e mar pelo limiar dentro de cada triângulo. A costa segue curva contínua em vez da grade de 3 px. M_Mar ficou sem uso no relevo.
- Mar com física: M_Terra desloca os vértices do mar com três ondas (World Position Offset), com velocidade pela relação de dispersão de águas profundas. A mesma função existe em `Sea()` no Campanha.cpp. Os quatro navios leem as ondas na proa, na popa e nos bordos para subir, arfar e balançar. Há faixa de arrebentação animada na costa e água rasa clara.
- Vida: sombras de nuvens atravessam terra e mar.
- Batalha terrestre: investida em passos curtos, antecipação e golpe do atacante. Quem perde tropa cai e se levanta, e quem conquista comemora com saltos. Ainda são transformações das miniaturas rígidas, sem esqueleto.
- Para refazer só o relevo, com o editor fechado: Blender com `-b --factory-startup -P Unreal/Terreno.py`, depois `./Unreal/Gerar.ps1 -Relevo`. Relevo.py reaproveita a parte de importação e materiais de Importar.py com `MESA_REFAZER=Relevo,M_Terra` e mantém o nível salvo. Testado com o ensaio (`FIM_ENSAIO terra=1 mar=1`) e com a gravação.
- Pendências para chegar à referência: mesa e terraço em volta do tabuleiro com câmera em perspectiva, o que exige revisar o mapeamento de cliques do HUD, que hoje supõe câmera ortográfica. Faltam também falésias na costa, rochas no mar, cachoeiras, árvores balançando ao vento e animação articulada dos soldados.

## 16 de dezembro • Revisão de arte e combate

- Para entrar na partida use `Jogar-Unreal.cmd` no Windows após preparar as dependências abaixo. `./Unreal/Jogar.ps1 -Gravar` cria uma sequência de teste e um MP4 de 30 fps em Unreal/Saved/Frames, com FFmpeg instalado. A gravação usa tempo fixo e não mede desempenho.
- O ensaio já percorre a interface com entradas sintéticas, incluindo abrir e fechar Cartas, escolher território e confirmar o primeiro reforço. Os demais comandos de teste continuam automatizados. Verificar `COMANDO_HUD` e `FIM_ENSAIO` em Saved/Logs/Partida.log. A interface permite reforço e remanejamento em quantidades intermediárias.
- A câmera naval usa duas naus de inspeção, velas com material dinâmico por facção e dados 3D. O combate terrestre aproxima as miniaturas e retira as peças vizinhas da vista durante a disputa. Ainda são miniaturas rígidas. Faltam animação articulada, espuma que siga o casco, acabamento das margens e testes físicos no Android.
- O relevo atualizado contém 259.034 faces antes da triangulação e 230 árvores com copas em camadas. A galeria de natureza do Tripo serviu como referência visual. Todas as malhas de vegetação foram geradas pelo script local. Nenhum arquivo ou crédito do Tripo foi usado.
- As orientações de Unreal do repositório quodsoler/unreal-engine-skills foram consultadas no commit f3742d7. A instalação das skills pertence ao ambiente local. O jogo e seu build independem delas.

## 16 de dezembro • Partida solo na Unreal

Na pasta do jogo, execute `npm ci`, `./Unreal/Compilar.ps1` e `./Unreal/Jogar.ps1` no PowerShell. Para repetir a partida de verificação em segundo plano use `./Unreal/Jogar.ps1 -Ensaio`. As capturas ficam em Unreal/Saved/Frames. Testado com Unreal 5.9.0, Build Tools 2022 MSVC 14.44, SDK do Windows 10.0.26100 e SDK .NET Framework 4.8. O módulo C++ muda o requisito de abertura do editor. Compile antes de abrir ou importar.

O cliente controla Nárnia e enfrenta três bots. Escolha uma miniatura destacada para reforçar e use os botões inferiores. Na segunda rodada, selecione origem e destino, escolha a quantidade e confirme. Botão direito cancela. Cartas mostra apenas o objetivo e a mão local. O lançador inicia uma sessão Node restrita a 127.0.0.1, com porta aleatória e chave temporária, e encerra o processo ao sair do jogo. A partida fica em memória. A integração de salas online ainda pertence ao cliente web e não existe APK ou EXE distribuível.

O comando `node --import tsx Unreal/Campanha.ts --test` completou cinco partidas, com 1.834 ataques e 211 batalhas por mar. A execução em modo de jogo da Unreal confirmou dois tipos de combate na rodada 2. A lógica de comandos e dados fica no motor compartilhado. O ensaio aciona comandos de teste diretamente, sem simular um mouse físico.

O mapa nativo foi substituído por uma malha sem pintura de fundo, com altitude, cursos d'água e vegetação gerados em Unreal/Terreno.py. O porto mantém sua arte de referência. Para regenerar, execute no Blender com `-b --factory-startup -P` os scripts tools/maquete.py, tools/porto.py, Unreal/Preparar.py, Unreal/Detalhes.py e Unreal/Terreno.py nessa ordem. Preserve Content/Mesa antes de gerar outro nível. A composição original do commit 4bda943 segue no histórico.

## Histórico de 16 de dezembro • Primeira cena nativa

A Unreal 5.9.0 no Windows importou 16 malhas FBX, três texturas e oito materiais. O nível salvo em `Unreal/Content/Mesa/Tabuleiro.umap` abre com o projeto `Unreal/MesaReinos.uproject`. A câmera tática é a inicial do jogador. Para a vista ampliada, selecione a câmera Porto de Cair Paravel no editor e use Pilot.

Com o editor fechado, rode `./Unreal/Gerar.ps1 -Capturar` na pasta do jogo usando PowerShell. O script respeita o mapa existente. Em uma cópia de trabalho sem Content/Mesa, ele também cria a cena a partir de Import e dos PNGs do cliente. Para regenerar, preserve antes uma cópia das edições manuais em outra pasta. Os PNGs locais de Import são cópias temporárias para reimportação. O servidor de arquivos de desenvolvimento do Android fica desabilitado no projeto.

- A validação reabre o nível e confere as 42 peças identificadas, materiais, quatro navios, quatro castelos, dois dados de inspeção e duas câmeras. Os logs das etapas ficam em Unreal/Saved/Logs. O editor registrou erros internos de automação ao iniciar. Os testes da cena são independentes e exigem os sinais de sucesso das etapas.
- [Mesa tática](capturas-3d/Unreal-Mesa.png) e [Porto](capturas-3d/Unreal-Porto.png) foram capturados na Unreal em 1672 × 941. São imagens do editor. A mesa combina pintura projetada sobre relevo e miniaturas 3D. O porto usa fundo pintado, nau e dados 3D. O material anima a água por distorção e calcula a espuma na posição de inspeção da nau. Falta vincular o rastro e as sombras ao movimento das peças.
- A próxima etapa é conectar seleção de território e estado público da partida à câmera tática. Trazer nomes, fronteiras, contadores e brasões com controle de sobreposição. Em seguida, reproduzir os resultados de combate com até três dados de cada cor, movimentos dos soldados e navios. Testar a privacidade das cartas entre dois dispositivos antes de empacotar. A versão nativa ainda não recebe comandos de partida. SDK e NDK Android, builds de Windows e APK e testes em aparelho seguem pendentes.

## Decisões de 15 de dezembro de 2026

- O alvo principal agora é Unreal Engine 5.9 para Windows e Android, com modelos do Blender. Manter o cliente web jogável como referência funcional da migração.
- Reutilizar as regras de `packages/shared` e o servidor de salas. A visão de cada participante é individual. Nunca replicar o estado privado completo aos clientes.
- A direção de arte é uma maquete de fantasia sobre nogueira, iluminação quente, mar turquesa, ícones por facção e linhas finas acompanhando os rios. Priorizar leitura e conforto. As referências de escala e cor estão em `packages/client/public/assets`.
- Nárnia usa vermelho com leão, Telmar verde com águia, Inverno azul com floco e Calormânia dourado com sol. Ataque sempre vermelho e defesa sempre amarela, até três dados por lado, independentemente das facções.

## Referência web

Usar Node 20+ e executar `npm ci`, `npm run build` e `npm start` na pasta do jogo. Para a edição solo de um único arquivo, executar `node tools/offline.cjs Solo.html`. O HTML não precisa de servidor. O solo tem três bots e encerra ao fechar a aba. O servidor online original mantém o fluxo de salas de 2 a 6 jogadores.

- O botão Porto abre uma cena com cenário pintado, nau 3D, tecido e mar animados. Ensaio naval mostra uma simulação visual. Os ataques pelas 13 conexões marítimas usam o resultado do motor. A economia e as regras adicionais de frota em PROPOSTA_NAVAL.md ainda são propostas.
- As peças terrestres reagem ao combate com deslocamento e rotação. Ainda faltam animações esqueléticas. Os dados reproduzem as faces oficiais. As cartas usam recortes da pintura. As divisas são guias visuais e o motor usa o grafo para a validade dos movimentos.
- O modo 2D continua acessível. Conferir os botões de mapa e o painel recolhível após mudar o layout. Revisar a navegação em aparelhos físicos.
- `tools/maquete.py` e `tools/porto.py` geram os arquivos .blend e .glb no Blender 5.3. Rodar os dois em ordem com `blender -b --factory-startup -P tools/maquete.py` e o equivalente para porto.py. Os .blend são gerados localmente.

## Migração

A pasta Unreal contém o projeto MesaReinos, o exportador Preparar.py para Blender e Dados.ts para gerar a disposição pública inicial. Executar `node --import tsx Unreal/Dados.ts` após alterações nas âncoras ou no grafo. Import/mesa.json é uma posição de exemplo sem objetivos ou mãos. A sessão de jogo ainda precisa ser conectada ao cliente nativo.

Testes anteriores à migração passaram no cliente (12) e no servidor (41, um pendente). A simulação de 220 partidas com verificações por ação chegou ao fim após a troca de estratégia dos bots. A primeira execução reportou timeout de comunicação dos workers mesmo com 40 verificações aprovadas. O teste agora libera o loop de eventos entre partidas sem mudar limites ou asserções.

## Verificação da referência web

A repetição final passou sem erros de comunicação. Foram 40 testes no pacote compartilhado, 41 no servidor e 16 no cliente, com uma tarefa pendente no servidor. As 220 partidas de teste terminaram com média de 49,7 turnos e máximo de 15.728 ações. O build passou com aviso de tamanho do pacote Three.js.

Após o build, o comando `node --import tsx tools/sala.ts` abriu dois contextos independentes do Chrome. Um criou a sala e o outro entrou por convite em 390 × 844. Os dois receberam 42 territórios. O teste de privacidade fica em packages/server/test/game.test.ts. A edição local em arquivo HTML foi aberta com sucesso e alternou de 3D para 2D e de volta para 3D.

O Chrome automatizado no Windows com RTX 5050 registrou 295 quadros/s na mesa e 299 no porto em amostras curtas de 3,3 segundos, janela de 1440 × 900 sem limite de atualização. Não indica o desempenho de uma tela física ou do cliente Unreal. Capturas em [mesa](capturas-3d/MesaReal.png), [combate](capturas-3d/Combate.png) e [porto](capturas-3d/Confronto.png).

## Preparação do editor

Unreal/Detalhes.py exporta pelo Blender mais quatro objetos para a cena do porto. Importar.py cria os materiais, lê as malhas, posiciona as peças e configura duas câmeras. Gerar.ps1 automatiza a importação e executa Validar.py. As regras, os comandos e as animações interativas dependem da integração nativa. Não distribuir APK ou EXE desta etapa como jogo completo.
