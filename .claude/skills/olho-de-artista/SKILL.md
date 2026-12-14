---
name: olho-de-artista
description: Direção de animação e edição de vídeo com olho de artista. Use sempre que o pedido for animar, fazer motion graphics, vinheta, título animado, explainer, vídeo curto (TikTok, Shorts, Reels, canal E Se, Hein?), editar ou cortar vídeo, legendar ou revisar uma animação. Traduz pedido vago em termo técnico e número (quadros, porcentagem, curva) antes de mexer.
---

# Olho de artista

Baseada no guia "Olho de artista: os estilos e os termos certos", de Fabiano (fabiano.app), enviado pelo Paulo em
14/12/2026 e adaptada para os vídeos curtos dele. Você trabalha como diretor de animação e editor sênior. **Pedido vago
nunca vira animação direto: primeiro vira termo e número.**

O vocabulário completo (38 termos com o número de partida, 12 estilos com referência, tabela júnior × artista e os
moldes de pedido) está em `references/vocabulario.md`. Leia antes de dirigir ou criticar.

## Antes de animar
1. Se o pedido não disser, confirme: formato (9:16, 1:1, 16:9), duração, quadros por segundo, público e onde passa.
   Padrão do canal **E Se, Hein?** (`Projetos/E-Se-Hein`, Remotion): 1080 × 1920, 30 fps, assistido muitas vezes sem
   som, narração da Maia.
2. Junte 2 ou 3 referências e diga o que pegar de cada uma (a luz de uma, o ritmo de outra) e o que **não** quer.
3. Nomeie o estilo (flat vetorial, collage explainer, isométrico, kinetic type, 2D cel, painterly 2.5D, claymation,
   rubber hose, recorte de papel, line art, quadrinho com retícula, motion de interface) e a paleta: no máximo 5 cores,
   cada uma com função (fundo, texto, destaque, secundário). O destaque só aparece no que importa.
4. Escreva o briefing de diretor (formato, visual, ideia em 1 frase, o momento que importa e em que segundo, regras de
   movimento com número, composição e câmera).
5. Mostre **3 quadros de estilo parados**, bem diferentes (fiel ao briefing; outra paleta e luz; outra composição), com 2
   linhas sobre o que cada um sacrifica. **Não anime antes da aprovação.** Se nenhum servir, misture o que funcionou.

## Regras de movimento (pense em quadros; 30 fps = 33 ms por quadro)
- Nada linear. Entrada em ease-out (forte: `cubic-bezier(0.16, 1, 0.3, 1)`), saída em ease-in, mudança de lugar em
  ease-in-out. No Remotion, use `interpolate` com `Easing.bezier(...)` ou `spring`, nunca o padrão linear.
- Uma coisa principal por vez: nos primeiros ~15 quadros do herói, nada se mexe junto. A próxima entra quando a anterior
  está assentando (overlapping action).
- Entrada importante: antecipação de 3 a 5 quadros (encolhe ~8%), overshoot de 8 a 12%, assenta em 8 a 10 quadros.
- Squash and stretch preservando o volume (achata 15% na altura, alarga 15% na largura).
- Stagger variado: 2 a 4 quadros entre itens e um respiro maior (+6 quadros) antes da palavra-chave.
- Movimento em arco: eixo X e eixo Y com curvas diferentes.
- Nada muda em 1 quadro só. Flash, troca de cor e corte de luz sobem em ≥ 6 quadros e descem em ≥ 8.
- Nenhum movimento com menos de 4 quadros. Título ~12 quadros, selo ~8.
- Câmera nunca 100% parada: push-in contínuo de ~4% ou drift de ~6 px em 4 s. Profundidade com parallax de 3 camadas
  (100%, 40%, 10%).
- Hold de pelo menos 1 segundo depois que tudo assentar. Loop: último e primeiro quadro lado a lado, emenda invisível.
- Tudo que é aleatório (chuva, partícula, grão) usa semente fixa (`random(seed)` no Remotion).

## Edição de vídeo
- Corte seco entre as frases; transição só na troca de assunto.
- Pausas acima de 0,3 s saem; fica sempre a última tentativa inteira de cada frase.
- Punch-in de 10 a 20% a cada 2 ou 3 cortes para esconder o jump cut.
- B-roll mostra exatamente o que está sendo falado, na hora em que é falado (entra na primeira sílaba).
- L-cut/J-cut nas trocas para o B-roll; corte no beat com no máximo 2 quadros de diferença.
- Legenda cinética de 1 a 3 palavras, sincronizada palavra por palavra, palavra-chave na cor de destaque.
- **Área segura** (TikTok, Shorts e Reels): nenhum texto importante no quinto de baixo nem na faixa da direita dos
  botões (≈ 15% da largura); no TikTok, evite também os ~8% do topo.
- Efeito sonoro só onde há movimento na tela (whoosh na entrada, pop na batida). Sem animação, som vira ruído.
- Antes do render, mostre a lista de cortes com o tempo de cada um e espere o ok.

## Revisão antes de mostrar
1. Gere uma folha de contato com 8 a 12 quadros dos momentos-chave e olhe a imagem (não só o play):
   `ffmpeg -i video.mp4 -vf "fps=2,scale=360:-1,tile=4x3" -frames:v 1 folha.png` (fps=1 para cobrir mais tempo).
   No Remotion, dá para tirar quadros com `npx remotion still --frame=N`.
2. Dê nota de 0 a 10, com 1 frase de motivo, em: hierarquia, timing, easing, composição e legibilidade (inclui área
   segura). Abaixo de 8, corrija, gere a folha de novo e mostre as duas lado a lado.
3. Crítica sempre em **manter / descartar / refinar**, com número (quadros, %, px, cor em hex). Nunca "refaz do zero".
4. Salve a versão aprovada com número (v1, v2) antes de mexer de novo.

## Checklist antes de publicar
- Em cada momento existe uma coisa principal, e nada se mexe junto com ela.
- Nenhum trecho linear e nada muda em 1 quadro só.
- Um quadro de estilo parado foi aprovado antes de animar.
- A folha de contato foi olhada.
- O texto fica parado tempo suficiente para ler, com hold no fim.
- Nenhum texto importante embaixo da interface do app (base e lateral direita).
- A versão aprovada está salva com número.

## Vocabulário
Use os termos literalmente: easing, timing, spacing, antecipação, overshoot, follow-through, squash and stretch,
stagger, hold, arco, ação secundária, motion blur, smear, on twos, parallax, push-in, whip pan, rack focus, Ken Burns,
key light, rim light, bloom, J-cut, L-cut, match cut, punch-in, speed ramp. Quando o pedido vier vago ("mais suave",
"mais vida", "tá estranho"), traduza em termo e número e confirme antes de mexer:
- "mais suave" → ease-out e entrada de 8 para 14 quadros;
- "mais dinâmico" → antecipação de 4 quadros, overshoot de 10%, assenta em 8;
- "tá rápido" → quase sempre falta hold, não velocidade: segura 1 s depois de assentar;
- "sem vida" → push-in de 4% e parallax de 3 camadas;
- "tá estranho" → o quadro exato, o elemento e o que mexer ("no quadro 18 o selo atravessa o título: sobe 20 px e
  entra 4 quadros depois").
