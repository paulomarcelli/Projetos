# Prompt para o Astra: levar as mecânicas do War Nárnia para o War Game of Thrones

Cole o texto abaixo inteiro.

---

Astra, quero que você estude com calma o meu jogo War Nárnia e leve as mecânicas e os detalhes de acabamento dele para o meu jogo War Game of Thrones. O Nárnia é a referência de como o jogo deve se comportar. O Game of Thrones continua com o tema, o mapa, as casas e os personagens dele.

- **Referência (só leitura):** repositório `paulomarcelli/Projetos`, branch `codex/narnia-duelos-navais`, pasta `Projetos/War-Narnia/prototipos/duelo`. Se você tiver uma versão mais nova do Nárnia que ainda não subiu, use essa e me avise.
- **Onde você vai mexer:** só no projeto do War Game of Thrones. Não altere nada no Nárnia.
- **Antes de começar:** o Game of Thrones ainda não está no GitHub. Suba a versão atual em `paulomarcelli/Projetos`, na branch nova `codex/war-got`, para eu ter um ponto de volta. Não faça merge na `main`.

## Etapa 1: analisar antes de mexer

1. Rode o Nárnia e jogue pelo menos: a colocação de tropas, um ataque por terra até a conquista, um ataque que falha, um remanejamento e uma batalha naval.
2. Leia estes arquivos:

| Arquivo | O que tem |
|---|---|
| `mapa.js` | cliques no mapa (`clicarTerritorio`), alvos (`alvosAtuais`), linhas e marcadores (`desenharMapa`) |
| `duelo.js` | sequência do ataque (`atacar`), dados (`rolarDados`), golpe, defesa, queda e avisos |
| `regras.js` | quantos dados cada lado joga e como os pares são comparados (`resolver`) |
| `partida.js` | fases do turno, reforço, ocupação, remanejamento e regras da frota |
| `naval.js` | cena da batalha naval |
| `som.js` | sons e trilhas |

3. Rode o Game of Thrones e faça as mesmas ações.
4. Monte uma tabela com quatro colunas: mecânica, como é no Nárnia, como está no Game of Thrones, o que vai mudar. Salve em `docs/COMPARACAO-NARNIA.md` e siga direto para a etapa 2, sem esperar minha resposta.

Entenda o comportamento e adapte à estrutura do Game of Thrones. Reaproveite o código do Nárnia onde ele encaixar, mas não cole arquivos inteiros por cima do que já funciona.

## Etapa 2: o que replicar

### 1. Colocar e remanejar tropas com um clique

- **Reforço:** um clique no meu território coloca 1 tropa na hora. O número do marcador sobe, o saldo de reforços desce e toca o som. Não há janela, botão de confirmar nem campo de quantidade.
- **Remanejar:** clico no território de origem e depois no vizinho meu. Cada clique no vizinho move 1 tropa na hora, também sem confirmação. A origem continua selecionada enquanto tiver tropa para mover.
- A origem sempre fica com pelo menos 1 tropa, e cada tropa só anda uma vez por turno.
- Clicar de novo na origem desfaz a seleção.
- Vários cliques rápidos seguidos contam todos, sem travar e sem perder nenhum.
- Remova do Game of Thrones todas as confirmações dessas duas ações.

### 2. Linhas vermelhas de ataque

- Na fase de ataque, ao clicar num território meu com 2 tropas ou mais, aparecem **linhas vermelhas** dele até cada vizinho inimigo que eu posso atacar.
- Os alvos possíveis ganham destaque vermelho. Os outros territórios não reagem ao clique.
- Rota por mar usa linha vermelha **tracejada**.
- No remanejamento, a mesma linha aparece em **verde**, até os meus vizinhos.
- Clicar num alvo abre a batalha direto. Trocar de território ou de fase apaga as linhas na hora.
- As linhas ficam acima do mapa e abaixo dos marcadores, sem tampar números nem nomes, e acompanham o mapa em qualquer tamanho de tela.

### 3. Dados desenhados

- Dados de verdade, com pontos, contorno, luz e sombra: **vermelhos no ataque, amarelos na defesa**. Nada de número solto em caixinha.
- Quantidade igual à do Nárnia: o ataque joga até 3 (tropas menos 1) e a defesa joga até 3 (tropas que tem).
- Eles pulam, giram, trocam de face e param no valor sorteado.
- Depois de parar, ficam em ordem do maior para o menor e são comparados par a par. O vencedor do par ganha um contorno aceso, o perdedor escurece com um X, e os dados sem par ficam apagados. **Empate é da defesa.**
- Aparece o placar da rolada, por exemplo: "ATAQUE PERDE 1 · DEFESA PERDE 2".
- O resultado sai das regras antes da animação. A animação só mostra esse resultado.

### 4. Personagens parados até os dados rolarem

Este é um bug do Game of Thrones: os personagens ficam atacando sozinhos, sem ninguém ter rolado os dados. No Nárnia isso não acontece.

- **Antes de rolar:** os dois ficam só na animação de parado, respirando e mexendo de leve a roupa e a arma. Nenhum golpe, avanço, disparo, faísca ou som de luta.
- **A ordem é sempre esta:**
  1. Clico em "ROLAR DADOS".
  2. Os dados rolam e param.
  3. Os pares são comparados.
  4. O atacante dá **um** golpe, e o defensor defende ou é ferido, conforme o resultado.
  5. As tropas perdidas saem.
  6. Os dois voltam a ficar parados.
- Só a animação de parado fica em repetição. Ataque, defesa, ferido e morte tocam uma vez e voltam para parado.
- O próximo golpe só acontece com um novo clique em "ROLAR DADOS". O botão fica bloqueado enquanto a rolada anterior não termina.
- Procure a causa no código: animação de ataque marcada para repetir, temporizador solto ou golpe disparado ao abrir a cena. Corrija a causa, sem só esconder o efeito.

### 5. "VITÓRIA" ou "DERROTA" no alto da tela

- Quando a batalha termina, aparece **no alto**, grande, com uma faixa na cor da casa: **"VITÓRIA"** ou **"DERROTA"**.
- A palavra é do ponto de vista do jogador humano que está na batalha. Se dois humanos jogam no mesmo aparelho, mostre "VITÓRIA" sobre o painel de quem venceu e "DERROTA" sobre o de quem perdeu.
- Embaixo, menor, o motivo: "Winterfell conquistado", "O ataque parou: só resta 1 tropa" ou "Território defendido".
- Uma rolada no meio da batalha **não** é vitória nem derrota: nela aparece só o placar dos dados.
- A faixa não tampa os personagens, os dados nem os botões. Depois dela vem a escolha de quantas tropas ocupam o território (de 1 a 3) ou o botão de voltar ao mapa.

### 6. Batalhas navais: a mesma coisa

- Antes de rolar, os navios só balançam nas ondas. Nenhum tiro, fumaça ou dano.
- "ROLAR DADOS" usa os mesmos dados desenhados, vermelhos e amarelos, com o mesmo contorno aceso, o mesmo X e a mesma ordem.
- Só depois dos dados vêm os tiros, a fumaça e os respingos. O navio que perde afunda ou recua, conforme o resultado.
- No fim, "VITÓRIA" ou "DERROTA" no alto, com o motivo embaixo: "Navio inimigo afundado" ou "Navio recolhido".
- As linhas vermelhas tracejadas mostram no mapa as rotas que posso atacar.
- Siga as regras de frota do Nárnia, que estão em `partida.js` e `naval.test.mjs`, adaptadas aos portos do mapa de Westeros.
- No Nárnia, os dados da batalha naval ainda são números em quadrados. Aqui, use os dados desenhados da batalha em terra.

### 7. Layout e acabamento

- Organize a tela da batalha como no Nárnia: painel do ataque à esquerda, painel da defesa à direita, personagens no centro, dados visíveis e "ROLAR DADOS" como botão principal embaixo.
- Cada painel mostra a casa, o território, as tropas e o número de dados.
- No mapa: marcadores legíveis, fase atual do turno em destaque e uma dica curta dizendo o que fazer agora ("escolha um território seu com 2 ou mais tropas para atacar").
- A batalha só abre com a arte carregada. Se falhar, mostre "Tentar de novo" e "Voltar ao mapa", nunca uma tela preta.
- Sons sincronizados com o golpe, volumes separados de música e efeitos, e a opção de reduzir movimento, como no Nárnia.
- Funciona com mouse e toque, em 1280×720, 1920×1080 e no celular.

## O que não mudar

- O mapa, as casas, os personagens, os nomes e a identidade visual do Game of Thrones. Copie o comportamento do Nárnia, não o tema: nada de Aslam, fauno ou pergaminho de Nárnia aqui.
- As regras próprias do Game of Thrones que não aparecem neste pedido. Se alguma bater de frente com uma mecânica do Nárnia, mantenha a do Game of Thrones e me avise.
- Partidas salvas continuam abrindo.
- Não use logotipo, foto, música nem rosto de ator da série.

## Etapa 3: testar e me entregar

Crie testes automatizados para estes pontos:

- [ ] 10 cliques rápidos no reforço colocam exatamente 10 tropas, sem nenhuma janela.
- [ ] No remanejamento, cada clique move 1 tropa, e a origem nunca fica com 0.
- [ ] As linhas vermelhas vão exatamente para os vizinhos inimigos, nem mais nem menos.
- [ ] Com a batalha aberta por 30 segundos sem clicar, nenhum golpe acontece e nenhuma tropa é perdida. Teste em terra e no mar, com todos os personagens.
- [ ] Um clique em "ROLAR DADOS" gera um só golpe. Dois cliques rápidos não geram duas roladas.
- [ ] As faces mostradas são iguais ao resultado das regras, e o empate fica com a defesa.
- [ ] "VITÓRIA" e "DERROTA" aparecem para o lado certo, em ataque e em defesa, em terra e no mar.

Faça um commit para cada item da etapa 2 e envie para a branch `codex/war-got`. No fim, me mande:

1. O link da branch e como abrir o jogo.
2. A tabela de comparação.
3. Capturas do mapa com as linhas vermelhas, da batalha antes de rolar, dos dados, da vitória, da derrota e da batalha naval.
4. O resultado dos testes, com o que passou e o que falhou.
5. O que ficou de fora ou pela metade.
