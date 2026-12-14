# Vocabulário do olho de artista

Resumo do guia "Olho de artista", de Fabiano (fabiano.app). Números são ponto de partida em 30 fps (1 quadro = 33 ms).
Os 12 princípios clássicos vêm de *The Illusion of Life* (Ollie Johnston e Frank Thomas, 1981).

## Movimento (15 termos)
| Termo | O que é | Frase com número |
|---|---|---|
| Easing | Como o movimento acelera e freia; linear é o sinal nº 1 de animação travada | Entradas ease-out `cubic-bezier(0.16,1,0.3,1)`, saídas ease-in, mudança de lugar ease-in-out (GSAP padrão: power1.out) |
| Timing | Quantos quadros dura cada ação; dá peso | Título 12 quadros, selo 8, nada abaixo de 4. Material 3: curto 50–200 ms, médio 250–400, longo 450–600 |
| Spacing | Distância entre quadros; é o que a curva controla | No último terço, quadros bem juntos, quase parando antes de assentar |
| Antecipação | Pequeno movimento ao contrário antes da ação | Encolhe 8% por 4 quadros e só então cresce |
| Overshoot | Passa do ponto e volta; dá energia | 10–12% no título, assenta em 8–10 quadros. `cubic-bezier(0.34,1.56,0.64,1)` passa ~9,8% |
| Follow-through / overlapping | Partes soltas continuam depois que a principal para; cada parte com seu tempo | Selo e sombra continuam 3 quadros a mais; a 2ª linha começa antes da 1ª terminar |
| Squash and stretch | Achata na batida, estica na velocidade, mantendo volume | Na batida achata 15%, estica 6% no ricochete, assenta em 9 quadros |
| Stagger | Atraso entre elementos parecidos; igual em tudo vira metralhadora | 3 quadros entre palavras; palavra de destaque espera +6 |
| Hold | Pausa de propósito; é onde a pessoa lê | Depois que tudo assentar, 1 s parado |
| Arco | Coisa viva anda em curva | X em ease-out e Y em ease-in, como algo caindo |
| Ação secundária | Movimento menor que reforça sem roubar a cena | Sublinhado se desenha da esquerda para a direita em 10 quadros depois que a palavra pousa |
| Encenação e hierarquia | Uma ideia por vez; se tudo mexe, nada importa | O herói entra sozinho; nada mexe junto nos primeiros 15 quadros |
| Motion blur / smear | Coisa rápida borra | Estica 20% no sentido do movimento e borra 2 px só durante o deslocamento |
| On twos | Cada pose segura 2 quadros (12 desenhos/s); visual feito à mão | Personagem em twos, câmera e texto em ones; nunca texto de leitura em twos |
| Loop sem emenda | Último quadro encaixa no primeiro | Mostrar último e primeiro lado a lado; emenda invisível |

## Câmera, luz e composição (12 termos)
| Termo | Frase com número |
|---|---|
| Push-in | Push-in contínuo de 4% na cena toda, ease-in-out, nunca parado |
| Parallax | 3 camadas: frente 100%, meio 40%, fundo 10% do movimento da câmera |
| Pan e tilt | Pan lento da esquerda para a direita em 3 s, revelando o herói só no último terço |
| Whip pan | Transição de 6 quadros com motion blur horizontal forte; a cena nova já chega em movimento |
| Rack focus | Fundo desfocado em 8 px; o foco passa para o produto em 12 quadros |
| Ken Burns | Foto parada: zoom de 100% para 110% em 5 s, andando levemente para a direita |
| Câmera viva | Drift de 6 px em 4 s e tremor de 1 px; nunca estática |
| Key light e rim light | Principal quente de cima à esquerda; recorte frio contornando a borda direita |
| Luz volumétrica e falloff | Feixe mais forte na fonte, some com a distância, bordas suaves, só onde há névoa |
| Bloom | Leve, só nas luzes mais fortes, raio de 12 px, nada no texto |
| Regra dos terços e espaço negativo | Herói no terço direito; terço superior esquerdo vazio para o título |
| Paleta com função | 3–5 cores, cada uma com trabalho; destaque só no que importa (ex.: #F4EFE6 fundo, #141414 texto, #FF6A00 destaque, #8A8A8A secundário) |

## Edição (11 termos)
| Termo | Frase com número |
|---|---|
| Corte seco | Só corte seco entre frases; crossfade só na troca de assunto |
| Jump cut | Corta pausas acima de 0,3 s e tentativas repetidas; fica a última tentativa inteira |
| Punch-in | A cada 2–3 cortes, alterna plano normal e punch-in de 15% no rosto |
| J-cut e L-cut | L-cut no B-roll: a voz continua e a imagem troca 8 quadros antes da frase acabar |
| Match cut | Liga dois planos por forma, cor ou movimento igual, mesma posição e tamanho |
| Corte no beat | Cada troca na batida mais próxima, no máximo 2 quadros de diferença |
| B-roll | Mostra exatamente o que é falado; entra na primeira sílaba, ~2 s |
| Speed ramp | Trecho do meio a 300%, desacelera para 100% em 10 quadros antes do momento principal |
| Legenda cinética | 1–3 palavras por vez, palavra por palavra, palavra-chave na cor de destaque |
| Área segura | Nada importante no quinto de baixo nem na faixa direita dos botões |
| Sound design | Som só onde há movimento: whoosh curto na entrada, pop leve na batida |

## 12 estilos com referência
1. **Flat vetorial** (Kurzgesagt): formas chapadas sem contorno, paleta saturada de 5 cores, sombra em um tom. Produto digital, conceito abstrato.
2. **Collage explainer** (explainers da Vox): fotos recortadas com borda de papel, textura de papel, marca-texto amarelo, setas à mão. Notícia, história, dado.
3. **Isométrico** (Monument Valley, 2014): blocos geométricos, pastel, sombra suave, sem perspectiva. Processo, fluxo.
4. **Kinetic type** (aberturas de Saul Bass para Hitchcock): blocos de cor chapada, caixa alta cortando a tela. Gancho e oferta.
5. **2D cel** (Studio Ghibli): cor chapada, sombra de um tom, fundo em aquarela, luz de fim de tarde. Emoção.
6. **Painterly 2.5D** (Arcane): pincelada visível, rim light forte, contraste quente e frio, câmera lenta com parallax. Premium.
7. **Claymation** (Aardman): massinha com marca de dedo, luz de estúdio, animação em twos. Humor.
8. **Rubber hose** (Cuphead, anos 1930): braços de mangueira, dessaturado, grão de filme, vinheta. Retrô.
9. **Recorte de papel** (piloto de South Park, Terry Gilliam): peças com junta visível, movimento travado de propósito. Sátira.
10. **Line art de traço único** (La Linea, Cavandoli): uma linha contínua que se desenha e vira o próximo objeto. Transição minimalista.
11. **Quadrinho com retícula** (Aranhaverso): pontos Ben-Day, cor desalinhada, linhas de movimento, personagem em twos e câmera em ones.
12. **Motion de interface** (Material Design 3): entradas `cubic-bezier(0.05,0.7,0.1,1)` em 400 ms, saídas em 200 ms, cursor real.

## Júnior × artista
| Pedido vago | Pedido de artista |
|---|---|
| "faz uma animação bonita" | Estilo nomeado, referência anexada, paleta de 4 cores com destaque só na palavra-chave, nada linear |
| "deixa mais suave" | Ease-out `cubic-bezier(0.16,1,0.3,1)` e entrada de 8 para 14 quadros |
| "mais dinâmico" | Antecipação 4 quadros, overshoot 10%, assenta em 8 |
| "faz os textos aparecerem" | Palavra por palavra, 3 quadros entre elas, palavra-chave +6 |
| "tá muito rápido" | Mantém as entradas e segura 1 s depois de assentar |
| "tá sem vida" | Push-in de 4% e parallax 100/40/10% |
| "coloca um efeito" | Ação secundária com função (sublinhado em 10 quadros) |
| "tá estranho" | O quadro, o elemento e o ajuste em px/quadros |
| "pode animar" | Ainda não: 3 quadros de estilo parados e esperar a escolha |
| "não gostei, faz de novo" | Manter fundo e paleta, descartar o selo, refinar só a entrada do título |

Teste do guia (24/11/2026, medido quadro a quadro): o pedido júnior saiu com 1 curva e as 3 peças subindo juntas; o
pedido de artista saiu com 6 curvas, um herói entrando sozinho e 1 s de pausa para leitura.

## Moldes de pedido
**Briefing de diretor**
```
Ainda não anima: me devolva 3 quadros de estilo parados.
FORMATO: 9:16, [duração] s, 30 fps.  PRA QUEM E ONDE: [público, plataforma, com ou sem som].
VISUAL: estilo [nome], no espírito de [referência]. Paleta: [até 5 hex com função]. Não quero: [...].
IDEIA EM 1 FRASE: [...].  MOMENTO QUE IMPORTA: [o quê, em que segundo].
MOVIMENTO: nada linear, entradas ease-out, uma coisa por vez, antecipação, overshoot 10%, hold 1 s.
COMPOSIÇÃO E CÂMERA: [herói, texto], push-in 4%, parallax 3 camadas.  REFERÊNCIAS: [o que pegar de cada].
```
**Rejeitar com motivo:** MANTER [...] / DESCARTAR [... porque ...] / REFINAR 1. [... com número]. Não mexa em mais nada.

**Aprovado, anima com regras:** salva como v1; nada linear; nada em 1 quadro (sobe ≥ 6, desce ≥ 8); antes do momento
principal a cena escurece ~20% por 8 quadros e abre na hora H; uma coisa por vez; antecipação 4 e overshoot 10%; o que a
luz toca reage; semente fixa; hold 1 s; mostrar folha de contato de 12 quadros.

**Passe de polimento (um princípio por vez):** easing, antecipação, overshoot e follow-through, squash and stretch,
stagger, arco, ação secundária, hold. Mude só o que melhora; se não se aplica, diga por quê.

**Diagnóstico de "cara de IA":** para cada problema: o momento (segundo ou quadro), o termo técnico, por que denuncia
animação genérica e a frase com número para corrigir. No fim, os 3 que mais pesam.

**Gancho de vídeo curto (3 s):** kinetic type; o número entra sozinho com antecipação 4 e overshoot 12%; o resto palavra
por palavra (3 quadros, palavra-chave +6); sublinhado depois que ela pousa; push-in 4%; tudo legível no quadro 45 e
hold até o fim; nada no quinto de baixo. Mostrar o quadro final parado antes.
