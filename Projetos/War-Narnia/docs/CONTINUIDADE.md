# Mesa de campanha • Continuidade entre assistentes

## Antes de trabalhar

Usar a branch `astra/jogo-3d` do repositório paulomarcelli/Projetos. Conferir o diretório `Projetos/War-Narnia`. Executar `git fetch origin`, revisar `git status` e comparar com `origin/astra/jogo-3d`. Se a árvore estiver limpa, atualizar com `git pull --ff-only origin astra/jogo-3d`. Em caso de divergência, conciliar os dois trabalhos antes de enviar. Preservar alterações locais, inclusive as de outros projetos do monorepositório.

Atualizar este arquivo junto de cada entrega, com decisões, testes feitos e pendências. Enviar os commits desta branch ao GitHub sem force push. Preservar .claude/ e agentes/. Sem merge, publicação do jogo, segredos, configuração pessoal ou gastos.

## 16 de dezembro de 2026 • Cena nativa validada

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
