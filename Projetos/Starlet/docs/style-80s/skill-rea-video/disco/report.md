# How this video was made: disco.mp4

**In one line**: Comercial de disco de 30 s, com cara de TV antiga: poucos cenários, uma ideia visual por bloco e a lista do que se compra subindo na tela.
**How it was made**: Mixed production: live action 67% + code / template render 22% + 3D render 11%

- 0:30 · horizontal 4:3 · 17 shots, 1.8s each on average
- Confidence 65%, based on: tool measurements + AI assistant reviewed 17 shots
- ⚠️ 14 points are uncertain, see “Open questions”

![storyboard](storyboard.jpg)

# Part one · Breakdown: how this video is built

## What makes it work

- **The hook**: De 0 a 2 s: o disco já entra voando sobre uma cartela azul com o nome do tema, só com voz. Aos 3,1 s o rótulo do disco vira janela e a música entra junto.
- 3,1 s: portal redondo que sai do rótulo. Liga o objeto à pessoa sem corte e marca a entrada da música.
- 4,0 a 6,3 s: nome soletrado em três grades cada vez mais curtas (37, 22 e 11 quadros). O ritmo acelera sem mudar a imagem.
- 15 a 24 s: letreiro que não para, por cima de quatro planos. Segura a leitura enquanto os cortes acontecem embaixo.
- 27,9 a 30 s: cartela final parada por 2,2 s, para dar tempo de ler.

## Production pipeline at a glance

| Stage | What this video uses | Remake approach |
|---|---|---|
| **Base picture** | live action 11 shots (67%), to confirm, code / template render 5 shots (22%), 3D render 1 shot (11%); includes real material in 11 shots (67%) | filmed in 2 scenes; AI in 1 generation; screen recording / motion graphics in code |
| **Packaging** | title ×2: "Short n'Sweet", "Sabrina Carpen"; text label ×42 (2 of them follow an object): "8", "11", "z", "TASTE PLEASE P", "666666L666", "TASTE PLEASE P" …; Stickers / GIFs: letreiro único que sobe sem parar; a ferramenta leu cada linha como um texto separado ×1; 1 persistent layers (unchanged across cuts: lay each on once for its span, not per shot): letreiro único que sobe  14.8–24.0s | export `packaging/overlays.ass` for timeline alignment |
| **Sound** | voice（human recording）, music (106 BPM, to confirm) | voice: record it yourself; music: find a track with the same tempo and mood |

## Content and structure

**Narrative line**

Keep this line in a remake: same order, same job at each step, with the point refilled from your own cases, numbers and material, so it is more than a change of subject.

| Time | Shots | Job | What it says |
|---|---|---|---|
| 0.0–3.3s | #1 | grab attention | O disco entra pequeno no alto à esquerda, faz uma curva, escapa um pouco pela direita e volta de frente. Cresce 4 vezes em 54 quadros e fica parado 32. |
| 3.3–4.0s | #2 | set the scene | O rótulo do disco vira uma janela. O círculo cresce sempre na mesma velocidade (4,4% da largura por quadro) e toma a tela em 18 quadros. |
| 4.0–6.3s | #3–#5 | add information | A mesma dança roda nas 4 casas, cada uma um pouco atrasada. Parece coreografia, mas é repetição. → 8 cópias da dança, cada uma em um momento diferente. → Fica só 11 quadros. A troca acelera: 37, 22 e 11 quadros. |
| 6.3–12.0s | #6–#8 | set the mood | O rosto olha para os lados enquanto os corpos dançam. Dois tamanhos na mesma grade. → A dança continua. É o respiro entre dois closes. → Pés em ponta giram no lugar. Mesma diagonal do mosaico do rosto. |
| 12.0–22.2s | #9–#14 | add information | A repetição fixa o nome. Agora o ritmo é parelho: 14, 18 e 21 quadros. → 18 quadros. → 21 quadros. Fecha o bloco das grades. → Dança no lugar, de braços abertos. → Balanço da dança, visto de perto. → (… 6 points, each shot in the shot list) |
| 22.2–24.0s | #15 | set the mood | Olha para os dois lados, abre a boca, faz graça. |
| 24.0–26.1s | #16 | deliver the conclusion | Uma moldura de coração entra pelas bordas e encolhe reto (0,9% da largura por quadro) até virar logotipo no canto. |
| 26.1–30.1s | #17 | call to action | Nada se move. É para dar tempo de ler. |

**Script** (local speech recognition, unchecked; trust on-screen subtitles for names and homophones)

| Time | Who | Line | Delivery |
|---|---|---|---|
| 0.2–3.2s | narration | [fala do anúncio] | measured: rate normal (2.0 words/s), wide pitch movement |
| 22.7–27.6s | narration | [fala do anúncio] | measured: rate normal (2.0 words/s), 19.5s pause before |
| 27.9–29.3s | narration | [fala do anúncio] | measured: rate normal (2.1 words/s), wide pitch movement, lower than this speaker's other lines |

## Shot list

| # | Frame | Time | What it says | Picture | Camera | Made with |
|---|---|---|---|---|---|---|
| 1 | ![#1](shots/shot_001_first.jpg) | 0:00.0 · 3.3s | grab attention: O disco entra pequeno no alto à esquerda, fa… | Abertura com o disco voando. Simetria total: título em cima … | static (subject moves) | 3D render |
| 2 | ![#2](shots/shot_002_first.jpg) | 0:03.3 · 0.7s | set the scene: O rótulo do disco vira uma janela. O círculo … | Portal no centro do disco. Busto centralizado, mãos na cintu… | smooth move | live action |
| 3 | ![#3](shots/shot_003_first.jpg) | 0:04.0 · 1.2s | add information: A mesma dança roda nas 4 casas, cada uma um… | Grade de letras: palavra 1. Letras nas casas 1, 3, 5, 7 e 9.… | static | code / template render |
| 4 | ![#4](shots/shot_004_first.jpg) | 0:05.2 · 0.7s | add information: 8 cópias da dança, cada uma em um momento d… | Grade de letras: palavra 2. Uma letra só, na casa do centro.… | static | live action |
| 5 | ![#5](shots/shot_005_first.jpg) | 0:06.0 · 0.4s | add information: Fica só 11 quadros. A troca acelera: 37, 22… | Grade de letras: palavra 3. Volta o desenho da primeira grad… | static | code / template render |
| 6 | ![#6](shots/shot_006_first.jpg) | 0:06.3 · 2.0s | set the mood: O rosto olha para os lados enquanto os corpos … | Mosaico com o rosto. Rosto em close nas casas 1, 5 e 9 (a di… | smooth move | live action |
| 7 | ![#7](shots/shot_007_first.jpg) | 0:08.3 · 1.9s | set the mood: A dança continua. É o respiro entre dois close… | Mosaico só de corpo. 9 corpos inteiros; a casa do centro é d… | static | live action |
| 8 | ![#8](shots/shot_008_first.jpg) | 0:10.2 · 1.8s | set the mood: Pés em ponta giram no lugar. Mesma diagonal do… | Mosaico com os pés. Pés em close nas casas 1, 5 e 9. Corpo i… | static (subject moves) | live action |
| 9 | ![#9](shots/shot_009_first.jpg) | 0:12.0 · 0.5s | add information: A repetição fixa o nome. Agora o ritmo é pa… | Grade de letras: palavra 1, de novo. Igual ao plano 3. A rep… | static | code / template render |
| 10 | ![#10](shots/shot_010_first.jpg) | 0:12.5 · 0.6s | add information: 18 quadros. | Grade de letras: palavra 2, de novo. Igual ao plano 4. 18 qu… | static | live action |
| 11 | ![#11](shots/shot_011_first.jpg) | 0:13.1 · 0.7s | add information: 21 quadros. Fecha o bloco das grades. | Grade de letras: palavra 3, de novo. Igual ao plano 5. 21 qu… | static | code / template render |
| 12 | ![#12](shots/shot_012_first.jpg) | 0:13.8 · 4.1s | add information: Dança no lugar, de braços abertos. | Corpo inteiro com letreiro. O corpo ocupa 85% da altura, um … | smooth move | live action |
| 13 | ![#13](shots/shot_013_first.jpg) | 0:17.9 · 2.1s | add information: Balanço da dança, visto de perto. | Detalhe do figurino, com letreiro. Quadril e pernas, central… | smooth move | live action |
| 14 | ![#14](shots/shot_014_first.jpg) | 0:20.0 · 2.2s | add information: Ela gira e o braço passa. | Detalhe do tronco e do braço, com letreiro. O tronco enche o… | smooth move | live action |
| 15 | ![#15](shots/shot_015_first.jpg) | 0:22.2 · 1.8s | set the mood: Olha para os dois lados, abre a boca, faz graç… | Rosto. O rosto enche a tela. Olhos na metade da altura. Olha… | smooth move | live action |
| 16 | ![#16](shots/shot_016_first.jpg) | 0:24.0 · 2.1s | deliver the conclusion: Uma moldura de coração entra pelas b… | Produto e moldura que encolhe. Capa e disco em pé, lado a la… | static | live action |
| 17 | ![#17](shots/shot_017_first.jpg) | 0:26.1 · 4.0s | call to action: Nada se move. É para dar tempo de ler. | Cartela final parada. Coração no alto à esquerda, assinatura… | static | code / template render |

## Cast, scenes and props

- **Visual style**: Vídeo filmado em estúdio branco de luz macia, mais cartelas lisas em azul-royal. Contraste baixo, preto levantado, borda de cor macia, sem desfoque de fundo.

| Id | Name | Kind | Look | Role | Voice | Shots |
|---|---|---|---|---|---|---|
| A | a artista | person | cabelo loiro comprido com franja, figurino claro e curto, sapatilhas pretas de ponta | apresenta o produto dançando | não fala; a voz é de locutor | #2–#16 |

- Character consistency: a artista appear across multiple shots; lock an anchor image first and feed it as reference in later shots

**Scenes**

| Scene | Where | When | Set / light | Shots |
|---|---|---|---|---|
| S1 | cartela azul | sem hora | azul-royal liso, marca de batom no centro | #1, #17 |
| S2 | estúdio branco sem canto | luz de estúdio | branco azulado, sombra larga à esquerda | #2–#15 |
| S3 | mesa azul-clara | luz de estúdio | fundo e mesa da mesma cor | #16 |

**Props / products / logos**

- disco de vinil azul (shots #1, #16): voa na abertura e volta no fim
- moldura de coração (shots #16, #17): encolhe até virar logotipo

## Camera and lighting

- Framing: shot size Grade 3 × 3 35%, Close 21%, Plano inteiro 21%; camera angle Frontal.; subject is the in-focus region (no face; shot size is an estimate)
- Camera: moving camera (gimbal / handheld pan) 65%, fixed camera (tripod / mount / on the desk) 35%; typical move pan / track
- Lighting: Uma luz grande e alta do lado direito, muito branco em volta devolvendo luz. (image reading; pixel measurements in the fold below)
- Grade: airy Japanese-style (bright, low saturation, lifted blacks); low saturation, normal contrast, lifted blacks (greyish shadows), overall cool
- Format: handheld product shots (unboxing / selling / POV) (face as subject 3%, objects / hands as subject 97%, handheld 65%); image readers: Comercial de disco por correspondência, 4:3, 30 s.

<details class="ref"><summary>Per-item measurements and image readings (22)</summary>

| Aspect | Item | Verdict | Sources |
|---|---|---|---|
| Framing | shot size | Grade 3 × 3 | measured; agent review |
| Framing | camera angle | Frontal. | agent review |
| Framing | composition | O corpo ocupa 85% da altura, um pouco à direita do centro (54%). Muito branco em volta. | agent review |
| Camera | camera support | Parada. | measured: mixed: moving camera (gimbal / handheld pan) 65%, fixed camera (tripod / mount / on the desk) 35%; agent review |
| Camera | lens | leitura pela perspectiva; não medido | agent review |
| Camera | speed | normal | agent review |
| Camera | set-ups / locations | Uma posição de frente no estúdio branco, com três tamanhos (inteiro, detalhe, rosto), mais mesa de produto. | agent review |
| Camera | likely gear | Câmera de estúdio no tripé, lente normal. Leitura, não dá para medir. | agent review |
| Lighting | location | interno, Piso e parede são uma curva só, sem linha de chão. Branco azulado #DAE2EB. | agent review |
| Lighting | key light | Uma luz grande, alta, do lado direito da câmera. | agent review |
| Lighting | soft / hard | hard light (sharp shadow edge) | measured; agent review: Macia. A sombra do corpo aparece larga e sem borda, no fundo à esquerda. |
| Lighting | fill | O branco em volta devolve luz por todos os lados. | agent review |
| Lighting | rim / backlight | Nenhum. O cabelo brilha pela luz principal. | agent review |
| Lighting | catchlight | não dá para ler nesta resolução | agent review |
| Lighting | practicals | nenhuma à vista | agent review |
| Lighting | colour temperature | cool (daylight / cool-white LED) | measured; agent review: Fria, perto de luz do dia. |
| Lighting | lighting set-up | Estúdio branco sem canto | agent review |
| Lighting | overall lighting | Uma luz grande e alta do lado direito, muito branco em volta devolvendo luz. | agent review |
| Grade | colour grade | airy Japanese-style (bright, low saturation, lifted blacks) | measured; agent review: Comercial de disco por telefone: cartela lisa, estúdio branco, letreiro e oferta no fim. |
| Grade | overall grade | Frio, claro, preto levantado entre 15 e 86, cor mais macia que a luz. | agent review |
| Editing | editing style | Cortes secos. Transições: portal redondo, letreiro por cima dos cortes, moldura que encolhe. | agent review |
| Format | video format | Comercial de disco por correspondência, 4:3, 30 s. | measured: handheld product shots (unboxing / selling / POV); agent review |

- Note: lighting ratio, soft / hard, colour temperature and shot size are measured on the subject's pixels (the face when there is one, otherwise the in-focus region, which is an estimate); platform transcodes crush the shadows, so hardness and fill read conservative; camera angle, light source, catchlight and rim light follow the image readers. Where measurement and readers disagree, both are listed.

</details>

## Packaging layer (subtitles / styled text / stickers / sound-effect hits)

- title ×2: "Short n'Sweet", "Sabrina Carpen"
- text label ×42 (2 of them follow an object): "8", "11", "z", "TASTE PLEASE P", "666666L666", "TASTE PLEASE P" …
- Stickers / GIFs: letreiro único que sobe sem parar; a ferramenta leu cada linha como um texto separado ×1
- 1 persistent layers (unchanged across cuts: lay each on once for its span, not per shot): letreiro único que sobe  14.8–24.0s

<details class="ref"><summary>text timeline (44 rows)</summary>

| Time | Kind | Text | Style | In / out | SFX |
|---|---|---|---|---|---|
| 0.10–3.50s | title | Short n'Sweet | blue text, keywords highlighted in blue, line height 10.0% (about 48px) | hard in / hard out | — |
| 0.10–3.50s | title | Sabrina Carpenter | blue text, keywords highlighted in blue, line height 7.5% (about 36px) | hard in / hard out | — |
| 3.40–4.00s | text label | 8 | orange text, yellow outline, keywords highlighted in white, line height 99.8% (about 479px) | — | — |
| 11.30–12.10s | text label | 11 | black text, line height 41.7% (about 200px) | hard in / hard out | — |
| 12.50–13.10s | text label | z | black text, line height 65.6% (about 315px) | hard in / hard out | — |
| 15.50–16.10s | text label · follows an object | TASTE ⏎ PLEASE PLEASE PLEASE | black text, white outline, line height 10.8% (about 52px) | type-on / hard out | — |
| 16.00–16.10s | text label | 666666L666 | white text, line height 4.4% (about 21px) | hard in / hard out | — |
| 16.50–17.20s | text label · follows an object | TASTE ⏎ PLEASE PLEASE PLEASE ⏎ COOD GRAC | black text, white outline, line height 10.0% (about 48px) | type-on / hard out | — |
| 16.50–16.60s | text label | SHAREESTTOO | black text, line height 5.8% (about 28px) | hard in / hard out | — |
| 17.00–17.10s | text label | COINCIDENCE | black text, line height 7.7% (about 37px) | hard in / hard out | — |
| 17.50–18.10s | text label | PLEASE PLEASE PLEASE ⏎ GOOD GRACES ⏎ SHA | black text, black outline, line height 9.2% (about 44px) | hard in / hard out | — |
| 17.50–17.60s | text label | BED CHEM | white text, keywords highlighted in black, line height 9.6% (about 46px) | hard in / hard out | — |
| 18.00–18.10s | text label | TASTE | blue text, line height 9.4% (about 45px) | hard in / hard out | — |
| 18.00–18.60s | text label | ESPRESSO ⏎ DUMB&POETIC | black text, keywords highlighted in white, line height 9.5% (about 46px) | type-on / fade out | — |
| 18.50–18.60s | text label | TASTE | blue text, line height 9.8% (about 47px) | hard in / hard out | — |
| 18.50–18.60s | text label | PLEASE PLEASE PLEASE | white text, line height 9.4% (about 45px) | hard in / hard out | — |
| 18.50–18.60s | text label | GOOD GRACES | blue text, black outline, line height 9.6% (about 46px) | hard in / hard out | — |
| 18.50–18.60s | text label | SHARPEST TOOL ⏎ COINCIDENCE ⏎ BED CHEM | white text, line height 9.0% (about 43px) | hard in / hard out | — |
| 19.00–19.10s | text label | LADLE | blue text, line height 6.9% (about 33px) | hard in / hard out | — |
| 19.00–19.10s | text label | PLEASE PLEASE PLEASE | white text, line height 9.6% (about 46px) | hard in / hard out | — |
| 19.00–19.60s | text label | GOOD GRACES ⏎ SHARPEST TOOL ⏎ COINCIDENC | white text, line height 9.6% (about 46px) | type-on | — |
| 19.00–19.10s | text label | SHARPEST TOOL ⏎ COINCIDENCE ⏎ BED CHEM | white text, line height 9.4% (about 45px) | hard in / hard out | — |
| 19.00–20.10s | text label | ESPRESSO ⏎ DUMB &POETIC ⏎ SLIM PICKINS ⏎ | white text, line height 9.6% (about 46px) | hard out | — |
| 19.00–19.10s | text label | DUME &POETIC ⏎ SLIM PICKINS | white text, black outline, line height 9.5% (about 46px) | hard in / hard out | — |
| 19.50–19.60s | text label | BED CHEM | black text, line height 9.2% (about 44px) | hard in / hard out | — |
| 20.00–20.10s | text label | SHARPEST TOOL | white text, line height 9.4% (about 45px) | hard in / hard out | — |
| 20.00–20.10s | text label | COINCIDENCE | blue text, line height 9.2% (about 44px) | hard in / hard out | — |
| 20.00–20.10s | text label | DONTSMILE | brown text, line height 6.7% (about 32px) | hard in / hard out | — |
| 20.40–20.60s | text label | SLIM PICKINS ⏎ JUNO ⏎ LIE TO CIRLS ⏎ DON | white text, line height 9.9% (about 47px) | hard in / hard out | — |
| 20.50–20.60s | text label | COINCIDENCE ⏎ BEDCHEM | blue text, line height 9.8% (about 47px) | hard in / hard out | — |
| 20.50–21.60s | text label | ESPRESSO ⏎ DUMB &POETIC ⏎ SLIM PICKINS ⏎ | white text, line height 9.8% (about 47px) | type-on / hard out | — |
| 20.90–21.20s | text label | DUMB & POETIC ⏎ SLIM PICKINS ⏎ JUNO ⏎ LI | blue text, line height 10.0% (about 48px) | hard in / fade out | — |
| 21.00–21.10s | text label | BED CHEM ⏎ ESPRESSO | black text, keywords highlighted in blue, line height 9.9% (about 47px) | hard in / hard out | — |
| 21.90–22.10s | text label | SLIM PICKINS ⏎ JUNO | blue text, line height 9.9% (about 48px) | hard in / hard out | — |
| 22.00–22.10s | text label | DUMD & FUEIIC | blue text, line height 6.7% (about 32px) | hard in / hard out | — |
| 22.00–22.10s | text label | LIE TO GIRLS | black text, grey outline, line height 9.8% (about 47px) | hard in / hard out | — |
| 22.00–22.10s | text label | DONT SMILE | white text, keywords highlighted in brown, line height 9.6% (about 46px) | hard in / hard out | — |
| 22.50–22.70s | text label | JUNO ⏎ LIE TO CIRLS ⏎ DON'T SMILE | white text, line height 10.0% (about 48px) | hard in / hard out | — |
| 23.00–23.10s | text label | LIE TO GIRLS | black text, line height 10.0% (about 48px) | hard in / hard out | — |
| 23.00–23.10s | text label | DON'T SMILE | blue text, black outline, line height 9.4% (about 45px) | hard in / hard out | — |
| 23.50–23.60s | text label | DON'T SMILE | white text, grey outline, line height 11.0% (about 53px) | hard in / hard out | — |
| 24.10–26.30s | text label | AD | orange text, brown outline, gradient, keywords highlighted in blue, line height 99.8% (about 479px) | hard in | — |
| 26.00–26.10s | text label | 2024sd  | blue text, blue outline, bold, line height 4.0% (about 19px) | hard in / hard out | — |
| 26.00–26.10s | text label | Senvices Allrig | blue text, blue outline, bold, line height 3.5% (about 17px) | hard in / hard out | — |

</details>

**Stickers / GIFs / picture-in-picture**

| Time | Kind | Position | Motion | Confidence | Crop |
|---|---|---|---|---|---|
| 14.80–24.00s | letreiro único que sobe sem parar; a ferramenta leu cada linha como um texto separado | centro da tela | static | confirmed | — |

- Remake: styled version in `packaging/overlays.ass`; find matching stickers and GIFs in an asset library

## Sound

**Voice**

- male-leaning
- Source: human recording
- Remake: record it yourself: phone or lavalier mic close to the mouth, in a quiet room; rewrite the lines from the script table

**Music**

- Tempo: 106 BPM; F major; ending: ends before the video
- Source: to confirm
- Remake: The original track leans stock library music: search a library by BPM / mood / key for a similar track, or generate a royalty-free track in a similar style with AI

**Listen to the tracks**

- voice: [stems/vocals.wav](stems/vocals.wav)
- music: [stems/music.wav](stems/music.wav)

<details class="ref"><summary>Sound measurements and evidence</summary>

![audio](audio.png)

- Loudness -16.0 dBFS, peak -3.5 dBFS
- sound runs across cuts, laid in post as one bed (background changes 7.3dB at cuts vs 6.8dB within shots)
- Voice on 43% of the duration, pitch about 147.0Hz
- Voice source: human recording (human recording 73%, TTS voice-over 20%, native dialogue from the AI video model 7%)
  - 67% of the picture leans live footage (not yet confirmed by an image reader): the voice is most likely location sound or a human voice-over
- tempo may also be 52.7/210.9 BPM; music on 88% of the duration (3.0–29.45s); section changes at 4.5s, 23.0s; 38% of cuts land on a beat (chance: about 21%)
- Music source: to confirm (stock library music 60%, AI-generated music 20%, well-known song 20%)
  - The music is a bed under the picture: in a regular video the bed usually comes from a stock library (prior)
  - The voice is speech / narration, not singing (sustained-pitch ratio 0.08): a regular "voice-over + music bed" video
  - Nothing about this track beyond the format prior and weak cues like the ending (no source heard, no platform music tag): source to confirm; an AI-generated bed cannot be told from a library bed here
  - How to confirm: Check the music tag on the original Douyin / Xiaohongshu / TikTok post: a song title → existing track; "original sound - @creator" → uploaded by the creator (for music videos, usually an AI song)
  - How to confirm: Run it through Shazam / ACRCloud or another song-ID service: a hit means an existing song

</details>

## Open questions

- Shot #3 (4.0–5.2s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #4 (5.2–6.0s): live action at only 47% confidence, runner-up code / template render
- Shot #5 (6.0–6.3s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #6 (6.3–8.3s): live action at only 58% confidence, runner-up code / template render
- Shot #7 (8.3–10.2s): Live action or AI, to confirm: the platform transcode erased the noise cues; this shot carries no 24fps-source duplicate frames, but the file is not native 30fps throughout, needs an image reader
- Shot #8 (10.2–12.0s): live action at only 52% confidence, runner-up code / template render
- Shot #9 (12.0–12.5s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #10 (12.5–13.1s): live action at only 47% confidence, runner-up code / template render
- Shot #11 (13.1–13.8s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #16 (24.0–26.1s): Live action or AI, to confirm: the platform transcode erased the noise cues; this shot carries no 24fps-source duplicate frames, but the file is not native 30fps throughout, needs an image reader
- Shot #17 (26.1–30.1s): code / template render at only 45% confidence, runner-up AI-generated video
- Shot #17 (26.1–30.1s): photo / image: real material or generated, to confirm
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separated effects track and their types are estimated from the sound. Play the stems and each effect under “Sound” to check
- music source to confirm: most likely stock library music (60%); how to check is under “Sound”

# Part two · Remake plan

Planned for **MiniMax H3 / H3 Max**: ≤15 s per call, several shots per call, takes reference video (3 clips, ≤15 s in all), ≤9 reference images, first / last frame, native sound. Name another model and the split, lengths and prompts are redone for it.

## Remake it yourself: do it in this order

Copy the method and the rhythm, not the pictures: keep what each part does and fill it with your own content and material.

This is a dance / action performance. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Music**: source: to confirm, about 106 BPM, F major; the moves were set to this song, so use it (check the rights for commercial use) or one at the same BPM with the accents in the same places, and generate and assemble against it
2. **Collect material**: the real material in the picture (live footage) needs the original files, listed under “What to prepare”; one reference image per recurring character to lock appearance across shots: a artista
3. **Motion drive**: the moves of 8 shots (15 s) are driven from the source, not generated from frames. The agent erases the captions and cuts about 4 segments at calm moments; one character sheet for every segment; start with the source clip as the reference video (Seedance 2.5 omni-reference). the expression matters: only the source clip itself carries the face across; depth, skeletons and clay keep the body alone. If the new setting is far from the original, switch to a depth video, and to clay when the space and camera change too; routes and prompts per unit under “Motion drive” below
4. **Shoot**: 2 scenes, shoot each scene in one go; mostly Grade 3 × 3, Frontal.; light: high key (bright overall, almost no shadows) — subject and background both lit bright, white or pale background, shadows filled almost away, white seamless paper + softboxes both sides + one light on the background; grade: airy Japanese-style (bright, low saturation, lifted blacks) (setups under “Shoot”)
5. **Generate**: 1 call (3 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
6. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
7. **Edit**: follow the order and lengths in the shot list; the original has 17 shots at 1.8s each; 8 transitions under “Edit”
8. **Subtitles and styled text**: timing and style under “Packaging layer”
9. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

### Shoot

Shoot every shot of one scene before moving to the next; within a scene, shoot the wider sizes first and the close-ups last so the lighting is set only once. Leave about 1s of handle at both ends of every take.

**S1**: shots #2, #4, #6–#8, #10, #12–#15 (17.97s on screen); estúdio branco sem canto, branco azulado, sombra larga à esquerda
- Lighting: Estúdio branco sem canto
- Setup close-up · moving camera (gimbal / handheld pan) · pull-out: shots #2, 0.7s on screen, shoot about 2.7s
- Setup Grade 3 × 3 · fixed camera (tripod / mount / on the desk) · static: shots #4, #7, #8, #10, 5.03s on screen, shoot about 13.0s
- Setup Grade 3 × 3 · moving camera (gimbal / handheld pan) · static: shots #6, 2.0s on screen, shoot about 4.0s
- Setup Plano inteiro · moving camera (gimbal / handheld pan) · pan / track: shots #12, 4.13s on screen, shoot about 6.1s
- Setup Close · moving camera (gimbal / handheld pan) · pan / track/pull-out: shots #13, #14, 4.27s on screen, shoot about 8.3s
- Setup Primeiro plano · moving camera (gimbal / handheld pan) · pull-out: shots #15, 1.83s on screen, shoot about 3.8s

**S2**: shots #16 (2.07s on screen); mesa azul-clara, fundo e mesa da mesma cor
- Lighting: Mesa azul do produto
- Setup Produto · fixed camera (tripod / mount / on the desk) · static: shots #16, 2.07s on screen, shoot about 4.1s

### AI generation

**1 generation, 3 s in total**

> ⚠️ G1: the prompts are the tool's drafts, already in MiniMax H3 / H3 Max's layout. Check them against the model's conventions and good prompts for similar shots, then put the finals into `remake/prompts.json` and have the agent check the format.

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1 | 0.0–3.3s | generate 4s, trim to 3.3s | reference images |

<details class="ref"><summary>Why it is split this way</summary>

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; the generated stretches have spoken lines: write them into the prompt in the model's format so the model speaks them with the picture, or record them separately and lip-sync afterwards; voice in the live-action stretches is recorded as before
- Packaging: the title on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

</details>

<details><summary>Frames to make first (1)</summary>

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #1 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_001_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot001.png` |

- **#1 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Horizontal 4:3. full shot, subject in the lower middle of the frame. Abertura com o disco voando. Simetria total: título em cima (y 4 a 9%), marca de batom no centro (x 27 a 79%), título embaixo (y 88 a 95%). O disco entra pequeno no alto à esquerda, faz uma curva, escapa um pouco pela direita e volta de frente. Cresce 4 vezes em 54 quadros e fica parado 32

</details>

<details><summary>G1 · shots #1 · 3.3s</summary>

- reference images: source frames of shots #1 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Horizontal 4:3; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Abertura com o disco voando. Simetria total: título em cima (y 4 a 9%), marca de batom no centro (x 27 a 79%), título embaixo (y 88 a 95%). O disco entra pequeno no alto à esquerda, faz uma curva, escapa um pouco pela direita e volta de frente. Cresce 4 vezes em 54 quadros e fica parado 32. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>Prompt guides for MiniMax H3 / H3 Max</summary>

- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md
- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
- https://platform.minimax.io/docs/api-reference/video-generation-v2-create
- https://docs.comfy.org/tutorials/video/minimax/minimax-h3-prompt-guide.md
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/SKILL.md
- https://fuser.studio/articles/minimax-h3-prompt-guide
- https://fal.ai/learn/devs/minimax-h3-prompting-guide

</details>

### Motion drive

The moves are the point of these shots. First and last frames pin only two moments and leave the choreography to the model, so the dance and the hits get lost; drive the new picture from the source motion instead.

1. **Make the drive clips**: `rea-video drive <report folder>` erases subtitles and stickers (left in, they are learned as part of the picture) and cuts the motion into 10–15 s segments at calm moments near a beat (hands, feet and turns hold up better in short segments), one `drive/seg_XX.mp4` each; add `--depth` when going the depth route
2. **Character image**: one character sheet in one outfit (front, strict side and back full body + a face close-up), the same one for every segment; for Kling use the front full-body image, matched to the framing and facing of `drive/seg_XX_first.jpg`
3. **Generate segment by segment**: usually the drive clip as the reference is all it takes; go to depth or clay only when the background is busy or the new setting is far off, and stay with the direct reference when the expression must come across. Each unit below gives the pick and the prompts; name the outfit in the prompt, or it drifts back to the dancer's clothes
4. **Put it back**: list the results in `drive/results.json` (`{"seg_01": "absolute path"}`), run `rea-video drive <report folder> --join` to join the segments, cut them per shot and write `remake/mine.json`, then `rea-video remake <report folder>` for the side-by-side, and check the hits against the original track
5. **Check**: fingers and feet (they break first on fast moves and turns), whether the face drifts, whether the clothes revert, the seams between segments; redo a bad segment shorter, changing one thing at a time

| Unit | Shots | Time | Moves | People | Full body | Camera | Segments |
|---|---|---|---|---|---|---|---|
| M1 | #4 | 5.2–6.0s | dance | 1 | yes | fixed | 1 |
| M2 | #6–#8 | 6.3–12.0s | dance | 1 | yes | moving, 2 cuts | 1 |
| M3 | #10 | 12.5–13.1s | dance | 1 | yes | fixed | 1 |
| M4 | #12–#14 | 13.8–22.2s | dance | 1 | no | moving, 2 cuts | 1 |

<details><summary>M1 · shots #4 · dance · 0.7s</summary>

- Source: 0.7 s; 106 BPM, 1 beats; Grade 3 × 3, Frontal., Uma letra só, na casa do centro. Dança nas outras 8.
- Moves: dança no lugar, quadril e braços marcando a batida

Choosing the drive (three questions first):

| Question | This video | Choice |
|---|---|---|
| Is the background busy | clean | clean: the source clip as reference; busy: a depth video |
| Must the expression come across | yes, it is part of the point | yes: the source clip itself (depth, skeleton and clay lose the face) |
| How far is the new setting | your call | close: the source clip; far: a depth video; new space and camera too: clay |
| The new character's build | your call | far from the dancer (chibi, animal): a skeleton video |

**Start with: Source clip as the motion reference (motion transfer)**. the expression matters: only the source clip itself carries the face across; depth, skeletons and clay keep the body alone

| Route | When | Tools | Feed |
|---|---|---|---|
| Source clip as the motion reference (motion transfer) | when the source background is clean and the new setting is close to it, or the expression must come across too: moves, timing, blocking and face in one go, the least work | Kling Motion Control: steadiest with one person, full body, single take; 3.0 can bind a face<br>Seedance 2.5 omni-reference: takes several dancers, camera moves and cuts; reference videos ≤30 s in total, and no first frame alongside references<br>Wan 2.2 Animate / Wan-Animate-2: open weights on your own GPU; can also replace the person inside the source | drive clip `drive/seg_XX.mp4` + character image |
| Depth video as the driver | when the source background is busy (street, crowd, clutter) or the new setting is far from it: only moves, space and camera are kept, nothing of the old background or person; the expression is lost | Video Depth Anything makes the grey depth video (the Small model allows commercial use), or `rea-video drive --depth`<br>then feed it to Seedance 2.5 as the reference video, or to Wan VACE as the control video | depth video `drive/seg_XX_depth.mp4` + character sheet |
| Mocap to a clay figure, then generate | when even the space and camera change, or the moves will be reused or edited in 3D: nothing but a moving clay figure; the most work, and the expression is lost | monocular mocap such as Rokoko Vision to FBX / BVH → a clay figure in Blender, re-camera and render the clay video<br>feed the clay video to Seedance 2.5 as the reference (clay render reference), prompting “follow the clay figure's blocking, moves and camera” | clay render video + character image |
| Skeleton video as the driver | when the new character's build is far from the dancer's (chibi, animal, cartoon): depth carries the old silhouette, a skeleton only the joints | DWPose makes the skeleton video (ComfyUI controlnet_aux node), into Wan VACE with the character reference | skeleton video + character image |
| Dance it yourself / cast a dancer | the original is filmed; shoot with the setup under “Shoot”, rehearse to the original track until the hits land | to change the person or look: swap or restyle the take with a video-editing model, keeping the moves | your own footage |

Seedance 2.5 reference-video prompt:

```text
Use @视频1 only for the dance moves, blocking, camera and timing, not for the person's look, clothes or setting. The character in @图片1 performs every move of a artista in @视频1 one to one on the 106 BPM beat, with the same size of movement, facing and place in frame. Grade 3 × 3, Frontal., Uma letra só, na casa do centro. Dança nas outras 8.. The character wears <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda.
```

Kling Motion Control (character orientation: match the video):

```text
(Kling takes the picture only, not the moves) cabelo loiro comprido com franja, figurino claro e curto, sapatilhas pretas de ponta, wearing <what your character wears, specifically>, branco azulado, sombra larga à esquerda
```

Depth-video drive:

```text
@视频1 is a depth video and the top reference for moves, timing, space and camera: do not redesign the moves, do not add camera movement. The character follows @图片1, wearing <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda. Grade 3 × 3, Frontal., Uma letra só, na casa do centro. Dança nas outras 8..
```

</details>

<details><summary>M2 · shots #6–#8 · dance · 5.7s</summary>

- Source: 5.7 s; 106 BPM, 10 beats; Grade 3 × 3, Frontal., Rosto em close nas casas 1, 5 e 9 (a diagonal). Corpo inteiro nas outras 6.
- Moves: dança no lugar, quadril e braços marcando a batida

Choosing the drive (three questions first):

| Question | This video | Choice |
|---|---|---|
| Is the background busy | clean | clean: the source clip as reference; busy: a depth video |
| Must the expression come across | yes, it is part of the point | yes: the source clip itself (depth, skeleton and clay lose the face) |
| How far is the new setting | your call | close: the source clip; far: a depth video; new space and camera too: clay |
| The new character's build | your call | far from the dancer (chibi, animal): a skeleton video |

**Start with: Source clip as the motion reference (motion transfer)**. the expression matters: only the source clip itself carries the face across; depth, skeletons and clay keep the body alone

| Route | When | Tools | Feed |
|---|---|---|---|
| Source clip as the motion reference (motion transfer) | when the source background is clean and the new setting is close to it, or the expression must come across too: moves, timing, blocking and face in one go, the least work | Kling Motion Control: steadiest with one person, full body, single take; 3.0 can bind a face (a poor fit here: the source has cuts; it needs single-take segments; the source camera moves; its reference works best locked off)<br>Seedance 2.5 omni-reference: takes several dancers, camera moves and cuts; reference videos ≤30 s in total, and no first frame alongside references<br>Wan 2.2 Animate / Wan-Animate-2: open weights on your own GPU; can also replace the person inside the source | drive clip `drive/seg_XX.mp4` + character image |
| Depth video as the driver | when the source background is busy (street, crowd, clutter) or the new setting is far from it: only moves, space and camera are kept, nothing of the old background or person; the expression is lost | Video Depth Anything makes the grey depth video (the Small model allows commercial use), or `rea-video drive --depth`<br>then feed it to Seedance 2.5 as the reference video, or to Wan VACE as the control video | depth video `drive/seg_XX_depth.mp4` + character sheet |
| Mocap to a clay figure, then generate | when even the space and camera change, or the moves will be reused or edited in 3D: nothing but a moving clay figure; the most work, and the expression is lost | monocular mocap such as Rokoko Vision to FBX / BVH → a clay figure in Blender, re-camera and render the clay video<br>feed the clay video to Seedance 2.5 as the reference (clay render reference), prompting “follow the clay figure's blocking, moves and camera” | clay render video + character image |
| Skeleton video as the driver | when the new character's build is far from the dancer's (chibi, animal, cartoon): depth carries the old silhouette, a skeleton only the joints | DWPose makes the skeleton video (ComfyUI controlnet_aux node), into Wan VACE with the character reference | skeleton video + character image |
| Dance it yourself / cast a dancer | the original is filmed; shoot with the setup under “Shoot”, rehearse to the original track until the hits land | to change the person or look: swap or restyle the take with a video-editing model, keeping the moves | your own footage |

Seedance 2.5 reference-video prompt:

```text
Use @视频1 only for the dance moves, blocking, camera and timing, not for the person's look, clothes or setting. The character in @图片1 performs every move of a artista in @视频1 one to one on the 106 BPM beat, with the same size of movement, facing and place in frame. Grade 3 × 3, Frontal., Rosto em close nas casas 1, 5 e 9 (a diagonal). Corpo inteiro nas outras 6.. The character wears <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda.
```

Kling Motion Control (character orientation: match the video):

```text
(Kling takes the picture only, not the moves) cabelo loiro comprido com franja, figurino claro e curto, sapatilhas pretas de ponta, wearing <what your character wears, specifically>, branco azulado, sombra larga à esquerda
```

Depth-video drive:

```text
@视频1 is a depth video and the top reference for moves, timing, space and camera: do not redesign the moves, do not add camera movement. The character follows @图片1, wearing <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda. Grade 3 × 3, Frontal., Rosto em close nas casas 1, 5 e 9 (a diagonal). Corpo inteiro nas outras 6..
```

</details>

<details><summary>M3 · shots #10 · dance · 0.6s</summary>

- Source: 0.6 s; 106 BPM, 1 beats; Grade 3 × 3, Frontal., Igual ao plano 4.
- Moves: dança no lugar, quadril e braços marcando a batida

Choosing the drive (three questions first):

| Question | This video | Choice |
|---|---|---|
| Is the background busy | clean | clean: the source clip as reference; busy: a depth video |
| Must the expression come across | yes, it is part of the point | yes: the source clip itself (depth, skeleton and clay lose the face) |
| How far is the new setting | your call | close: the source clip; far: a depth video; new space and camera too: clay |
| The new character's build | your call | far from the dancer (chibi, animal): a skeleton video |

**Start with: Source clip as the motion reference (motion transfer)**. the expression matters: only the source clip itself carries the face across; depth, skeletons and clay keep the body alone

| Route | When | Tools | Feed |
|---|---|---|---|
| Source clip as the motion reference (motion transfer) | when the source background is clean and the new setting is close to it, or the expression must come across too: moves, timing, blocking and face in one go, the least work | Kling Motion Control: steadiest with one person, full body, single take; 3.0 can bind a face<br>Seedance 2.5 omni-reference: takes several dancers, camera moves and cuts; reference videos ≤30 s in total, and no first frame alongside references<br>Wan 2.2 Animate / Wan-Animate-2: open weights on your own GPU; can also replace the person inside the source | drive clip `drive/seg_XX.mp4` + character image |
| Depth video as the driver | when the source background is busy (street, crowd, clutter) or the new setting is far from it: only moves, space and camera are kept, nothing of the old background or person; the expression is lost | Video Depth Anything makes the grey depth video (the Small model allows commercial use), or `rea-video drive --depth`<br>then feed it to Seedance 2.5 as the reference video, or to Wan VACE as the control video | depth video `drive/seg_XX_depth.mp4` + character sheet |
| Mocap to a clay figure, then generate | when even the space and camera change, or the moves will be reused or edited in 3D: nothing but a moving clay figure; the most work, and the expression is lost | monocular mocap such as Rokoko Vision to FBX / BVH → a clay figure in Blender, re-camera and render the clay video<br>feed the clay video to Seedance 2.5 as the reference (clay render reference), prompting “follow the clay figure's blocking, moves and camera” | clay render video + character image |
| Skeleton video as the driver | when the new character's build is far from the dancer's (chibi, animal, cartoon): depth carries the old silhouette, a skeleton only the joints | DWPose makes the skeleton video (ComfyUI controlnet_aux node), into Wan VACE with the character reference | skeleton video + character image |
| Dance it yourself / cast a dancer | the original is filmed; shoot with the setup under “Shoot”, rehearse to the original track until the hits land | to change the person or look: swap or restyle the take with a video-editing model, keeping the moves | your own footage |

Seedance 2.5 reference-video prompt:

```text
Use @视频1 only for the dance moves, blocking, camera and timing, not for the person's look, clothes or setting. The character in @图片1 performs every move of a artista in @视频1 one to one on the 106 BPM beat, with the same size of movement, facing and place in frame. Grade 3 × 3, Frontal., Igual ao plano 4.. The character wears <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda.
```

Kling Motion Control (character orientation: match the video):

```text
(Kling takes the picture only, not the moves) cabelo loiro comprido com franja, figurino claro e curto, sapatilhas pretas de ponta, wearing <what your character wears, specifically>, branco azulado, sombra larga à esquerda
```

Depth-video drive:

```text
@视频1 is a depth video and the top reference for moves, timing, space and camera: do not redesign the moves, do not add camera movement. The character follows @图片1, wearing <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda. Grade 3 × 3, Frontal., Igual ao plano 4..
```

</details>

<details><summary>M4 · shots #12–#14 · dance · 8.4s</summary>

- Source: 8.4 s; 106 BPM, 14 beats; Plano inteiro, Frontal, na altura da cintura., O corpo ocupa 85% da altura, um pouco à direita do centro (54%). Muito branco em volta., camera pan / track
- Moves: dança no lugar, quadril e braços marcando a batida

Choosing the drive (three questions first):

| Question | This video | Choice |
|---|---|---|
| Is the background busy | clean | clean: the source clip as reference; busy: a depth video |
| Must the expression come across | yes, it is part of the point | yes: the source clip itself (depth, skeleton and clay lose the face) |
| How far is the new setting | your call | close: the source clip; far: a depth video; new space and camera too: clay |
| The new character's build | your call | far from the dancer (chibi, animal): a skeleton video |

**Start with: Source clip as the motion reference (motion transfer)**. the expression matters: only the source clip itself carries the face across; depth, skeletons and clay keep the body alone

| Route | When | Tools | Feed |
|---|---|---|---|
| Source clip as the motion reference (motion transfer) | when the source background is clean and the new setting is close to it, or the expression must come across too: moves, timing, blocking and face in one go, the least work | Kling Motion Control: steadiest with one person, full body, single take; 3.0 can bind a face (a poor fit here: the source has cuts; it needs single-take segments; head, hands or feet leave the frame; it needs the whole body in view; the source camera moves; its reference works best locked off)<br>Seedance 2.5 omni-reference: takes several dancers, camera moves and cuts; reference videos ≤30 s in total, and no first frame alongside references<br>Wan 2.2 Animate / Wan-Animate-2: open weights on your own GPU; can also replace the person inside the source | drive clip `drive/seg_XX.mp4` + character image |
| Depth video as the driver | when the source background is busy (street, crowd, clutter) or the new setting is far from it: only moves, space and camera are kept, nothing of the old background or person; the expression is lost | Video Depth Anything makes the grey depth video (the Small model allows commercial use), or `rea-video drive --depth`<br>then feed it to Seedance 2.5 as the reference video, or to Wan VACE as the control video | depth video `drive/seg_XX_depth.mp4` + character sheet |
| Mocap to a clay figure, then generate | when even the space and camera change, or the moves will be reused or edited in 3D: nothing but a moving clay figure; the most work, and the expression is lost | monocular mocap such as Rokoko Vision to FBX / BVH → a clay figure in Blender, re-camera and render the clay video<br>feed the clay video to Seedance 2.5 as the reference (clay render reference), prompting “follow the clay figure's blocking, moves and camera” | clay render video + character image |
| Skeleton video as the driver | when the new character's build is far from the dancer's (chibi, animal, cartoon): depth carries the old silhouette, a skeleton only the joints | DWPose makes the skeleton video (ComfyUI controlnet_aux node), into Wan VACE with the character reference | skeleton video + character image |
| Dance it yourself / cast a dancer | the original is filmed; shoot with the setup under “Shoot”, rehearse to the original track until the hits land | to change the person or look: swap or restyle the take with a video-editing model, keeping the moves | your own footage |

Seedance 2.5 reference-video prompt:

```text
Use @视频1 only for the dance moves, blocking, camera and timing, not for the person's look, clothes or setting. The character in @图片1 performs every move of a artista in @视频1 one to one on the 106 BPM beat, with the same size of movement, facing and place in frame. Plano inteiro, Frontal, na altura da cintura., O corpo ocupa 85% da altura, um pouco à direita do centro (54%). Muito branco em volta., camera pan / track. The character wears <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda.
```

Kling Motion Control (character orientation: match the video):

```text
(Kling takes the picture only, not the moves) cabelo loiro comprido com franja, figurino claro e curto, sapatilhas pretas de ponta, wearing <what your character wears, specifically>, branco azulado, sombra larga à esquerda
```

Depth-video drive:

```text
@视频1 is a depth video and the top reference for moves, timing, space and camera: do not redesign the moves, do not add camera movement. The character follows @图片1, wearing <what your character wears, specifically>. Setting: branco azulado, sombra larga à esquerda. Plano inteiro, Frontal, na altura da cintura., O corpo ocupa 85% da altura, um pouco à direita do centro (54%). Muito branco em volta., camera pan / track.
```

</details>

### Code build

Have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code as one project, optionally on an HTML video framework such as HyperFrames or Remotion: cuts, transitions and each shot's key frames from "Rhythm and key frames", layout, colours and elements from the scenes below. Text and UI are 100% controllable, changing copy is a data change.

- Part 1: shots #3 (4.0–5.2s)
- Part 2: shots #5 (6.0–6.3s)
- Part 3: shots #9 (12.0–12.5s)
- Part 4: shots #11 (13.1–13.8s)
- Part 5: shots #17 (26.1–30.1s)

Remake assets (all in the report folder; hand them over together with the data below to whoever writes the code, or to an LLM):
- `shots/shot_XXX_first.jpg` / `_last.jpg`: first / last frame of each shot at full size, for layout, type size and margins
- `shots/shot_XXX_strip.jpg`: key frames about every 0.5 s, to follow the animation
- `shots/shot_XXX_elements.jpg` and `_el_NN.jpg` / `_st_NN.jpg` / `_ly_NN.jpg`: full-size crop of every element once settled, numbered as in the motion timeline; redraw shapes from them, cut out icons, logos and illustrations that cannot be redrawn
- `packaging/overlays.ass`, `packaging/timeline.json`: timing, position and colour of the text

How to build the pictures (by the measured picture type):
- kinetic type: Word-by-word spring() entrances (offset + scale + opacity), highlight boxes on key words; match font, size and leading from the frame
- line art / dots: SVG paths drawn on with stroke-dashoffset, or Canvas flow lines from a noise field / dots placed on a target shape; match stroke width, colour and density from the frame

| Shot | Time | Build | Picture | Camera | Colours | On-screen text |
|---|---|---|---|---|---|---|
| #3 | 4.0–5.2s | kinetic type | Grade de letras: palavra 1. Letras nas casas 1, 3, 5, 7 e 9. Corpo inteiro nas casas 2, 4, 6 e 8. A mesma dança roda nas 4 casas, cada uma um pouco atrasada. Parece coreografia, mas é repetição. | static | ground #f5f7fb · #cddbe4 #d7e6f1 #bbbbb5 #929292 · drawn #141215 #afa899 #524f4d #7d7973 | 0 / H |
| #5 | 6.0–6.3s | line art / dots | Grade de letras: palavra 3. Volta o desenho da primeira grade, com outras letras. Fica só 11 quadros. A troca acelera: 37, 22 e 11 quadros. | static | ground #f4f6fa · #cddbe4 #d6e5f0 #bfbfb9 #757271 · drawn #151315 #54504f #b2aa9b #827e78 | E |
| #9 | 12.0–12.5s | kinetic type | Grade de letras: palavra 1, de novo. Igual ao plano 3. A repetição fixa o nome. Agora o ritmo é parelho: 14, 18 e 21 quadros. | static | ground #f5f7fb · #cddbe4 #d7e6f1 #babab4 #898a8b · drawn #141214 #524e4d #b3ac9d #7f7b76 | 0 / H |
| #11 | 13.1–13.8s | kinetic type | Grade de letras: palavra 3, de novo. Igual ao plano 5. 21 quadros. Fecha o bloco das grades. | static | ground #f6f5fa · #cddbe4 #d7e6f1 #c0c0bc #747170 · drawn #161316 #585350 #b1aa9c #888279 | E |
| #17 | 26.1–30.1s | kinetic type | Cartela final parada. Coração no alto à esquerda, assinatura no alto à direita, nome enorme no meio (82% da largura), data e miúdos embaixo. Nada se move. É para dar tempo de ler. | static | ground #263dfd · #7b84b7 #4d5eb2 #2b3ec6 #aabadc · drawn #f4f6fb #99aed8 #444577 #d59b6b | August 23 |

**Picture scenes** (a new scene whenever what is drawn moves or changes shape as a whole inside a shot. `frames/` holds first / middle / last full-size frames per scene, `scene_XX_layer.png` the drawn layer of the middle frame (background and text removed, alpha by how strongly it stands out), `frames/points/scene_XX.json` samples of that layer, one `x y r g b a` per row with x, y in 0–1. Place particles, trace lines or redraw shapes from these instead of guessing from a description. `track` in `frames/scenes.json` follows the layer's centre and spread over time)

| Scene | Shot | Time | Ground | Background glow | Drawn colours | Pieces | Area (x0 y0 x1 y1) | Motion |
|---|---|---|---|---|---|---|---|---|
| scene_01 | #17 | 26.1–27.6s | #2e34f8 | #a3d0fa, centre (0.50, 0.34), radius 0.25 | — | — | — | zoom out 20%/s, pans (-9.4%, -8.5%)/s |
| scene_02 | #17 | 27.6–30.1s | #2e34f8 | #88acee, centre (0.39, 0.40), radius 0.23 | #d5e6f8 #b0938d #3c3661 | 15 | 0.12 0.07 0.81 0.82 | morphs in from the last scene |

Per-shot motion timeline (measured: positions in % of frame width / height, colours sampled once the element settles; read together with the key-frame strip)

<details class="ref"><summary>Motion #3 4.0–5.2s · 0 events</summary>

![#3 4.0–5.2s](shots/shot_003_strip.jpg)

- Ground #f5f7fb; other main colours #cddbe4 #d7e6f1 #bbbbb5 #929292; drawn layer #141215 #afa899 #524f4d #7d7973
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#3 4.0–5.2s](shots/shot_003_elements.jpg)

- S1. never moves: shape / text block · x 11%–22%, y 7%–25% · #121012 · [crop](shots/shot_003_st_01.jpg)
- S2. never moves: shape / text block · x 80%–93%, y 7%–24% · #110f12 · [crop](shots/shot_003_st_02.jpg)
- S3. never moves: shape / text block · x 43%–58%, y 40%–60% · #121013 · [crop](shots/shot_003_st_03.jpg)
- S4. never moves: shape / text block · x 81%–94%, y 74%–93% · #110f11 · [crop](shots/shot_003_st_04.jpg)
- S5. never moves: shape / text block · x 9%–23%, y 75%–93% · #110f11 · [crop](shots/shot_003_st_05.jpg)
- [crop L1](shots/shot_003_ly_01.jpg) [crop L2](shots/shot_003_ly_02.jpg) · Continuous layer: 9% of the frame moves through the whole shot (x 9%–91%, y 0%–100%), e.g. drifting gradients, particle flow, breathing glow

</details>

<details class="ref"><summary>Motion #5 6.0–6.3s · 1 events</summary>

![#5 6.0–6.3s](shots/shot_005_strip.jpg)

- Ground #f4f6fa; other main colours #cddbe4 #d6e5f0 #bfbfb9 #757271; drawn layer #151315 #54504f #b2aa9b #827e78
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#5 6.0–6.3s](shots/shot_005_elements.jpg)

- S1. never moves: shape / text block · x 78%–94%, y 6%–22% · #131113 · [crop](shots/shot_005_st_01.jpg)
- S2. never moves: shape / text block · x 11%–22%, y 7%–25% · #121012 · [crop](shots/shot_005_st_02.jpg)
- S3. never moves: shape / text block · x 44%–56%, y 40%–58% · #120f12 · [crop](shots/shot_005_st_03.jpg)
- S4. never moves: shape / text block · x 11%–22%, y 73%–91% · #100e10 · [crop](shots/shot_005_st_04.jpg)
- S5. never moves: shape / text block · x 81%–94%, y 74%–93% · #110f11 · [crop](shots/shot_005_st_05.jpg)
- Continuous layer: 2% of the frame moves through the whole shot (x 13%–91%, y 6%–91%), e.g. drifting gradients, particle flow, breathing glow
1. 6.03–6.30s · top (x 42%–58%, y 0%–15%) · changes, moves leftward, ease-in · #d0c8bd · [crop](shots/shot_005_el_01.jpg)

</details>

<details class="ref"><summary>Motion #9 12.0–12.5s · 4 events</summary>

![#9 12.0–12.5s](shots/shot_009_strip.jpg)

- Ground #f5f7fb; other main colours #cddbe4 #d7e6f1 #babab4 #898a8b; drawn layer #141214 #524e4d #b3ac9d #7f7b76
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#9 12.0–12.5s](shots/shot_009_elements.jpg)

- S1. never moves: shape / text block · x 10%–21%, y 7%–25% · #121012 · [crop](shots/shot_009_st_01.jpg)
- S2. never moves: shape / text block · x 79%–93%, y 7%–24% · #110f12 · [crop](shots/shot_009_st_02.jpg)
- S3. never moves: shape / text block · x 84%–100%, y 32%–67% · #cbd8e0 · [crop](shots/shot_009_st_03.jpg)
- S4. never moves: shape / text block · x 0%–16%, y 33%–67% · #d0dce6 · [crop](shots/shot_009_st_04.jpg)
- S5. never moves: shape / text block · x 42%–58%, y 40%–60% · #121012 · [crop](shots/shot_009_st_05.jpg)
- S6. never moves: shape / text block · x 80%–93%, y 74%–93% · #120f12 · [crop](shots/shot_009_st_06.jpg)
- S7. never moves: shape / text block · x 9%–22%, y 75%–93% · #121012 · [crop](shots/shot_009_st_07.jpg)
- Continuous layer: 3% of the frame moves through the whole shot (x 9%–91%, y 0%–97%), e.g. drifting gradients, particle flow, breathing glow
1. 12.10–12.43s · top (x 42%–58%, y 3%–24%) · changes, moves downward, ease-in-out · #c5bdb3 · [crop](shots/shot_009_el_01.jpg)
2. 12.10–12.43s · middle left (x 7%–22%, y 33%–67%) · changes, moves upward, linear · #c1bcb2 · [crop](shots/shot_009_el_02.jpg)
3. 12.10–12.43s · middle right (x 78%–91%, y 33%–67%) · changes, moves upward, linear · #bcb9ad · [crop](shots/shot_009_el_03.jpg)
4. 12.10–12.43s · bottom (x 42%–58%, y 70%–91%) · changes, moves upward, ease-in-out · #c6c1b7 · [crop](shots/shot_009_el_04.jpg)

</details>

<details class="ref"><summary>Motion #11 13.1–13.8s · 4 events</summary>

![#11 13.1–13.8s](shots/shot_011_strip.jpg)

- Ground #f6f5fa; other main colours #cddbe4 #d7e6f1 #c0c0bc #747170; drawn layer #161316 #585350 #b1aa9c #888279
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#11 13.1–13.8s](shots/shot_011_elements.jpg)

- S1. never moves: shape / text block · x 78%–94%, y 6%–22% · #141114 · [crop](shots/shot_011_st_01.jpg)
- S2. never moves: shape / text block · x 11%–22%, y 7%–25% · #121012 · [crop](shots/shot_011_st_02.jpg)
- S3. never moves: shape / text block · x 0%–16%, y 33%–67% · #d0dde5 · [crop](shots/shot_011_st_03.jpg)
- S4. never moves: shape / text block · x 87%–100%, y 33%–67% · #cbd9e2 · [crop](shots/shot_011_st_04.jpg)
- S5. never moves: shape / text block · x 44%–56%, y 40%–58% · #110f11 · [crop](shots/shot_011_st_05.jpg)
- S6. never moves: shape / text block · x 11%–22%, y 73%–91% · #131013 · [crop](shots/shot_011_st_06.jpg)
- S7. never moves: shape / text block · x 81%–94%, y 74%–93% · #110f11 · [crop](shots/shot_011_st_07.jpg)
- Continuous layer: 1% of the frame moves through the whole shot (x 13%–89%, y 9%–85%), e.g. drifting gradients, particle flow, breathing glow
1. 13.17–13.70s · top (x 44%–58%, y 0%–30%) · changes, linear · #c3c4ba · [crop](shots/shot_011_el_01.jpg)
2. 13.17–13.63s · middle right (x 80%–93%, y 33%–67%) · changes, moves downward, linear · #c3c2b9 · [crop](shots/shot_011_el_02.jpg)
3. 13.17–13.63s · middle left (x 11%–22%, y 33%–67%) · changes, linear · #c0bfae · [crop](shots/shot_011_el_03.jpg)
4. 13.17–13.70s · bottom (x 44%–58%, y 70%–100%) · changes, linear · #c4c2ba · [crop](shots/shot_011_el_04.jpg)

</details>

<details class="ref"><summary>Motion #17 26.1–30.1s (wipe in) · 0 events</summary>

![#17 26.1–30.1s (wipe in)](shots/shot_017_strip.jpg)

- Ground #263dfd; other main colours #7b84b7 #4d5eb2 #2b3ec6 #aabadc; drawn layer #f4f6fb #99aed8 #444577 #d59b6b
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#17 26.1–30.1s (wipe in)](shots/shot_017_elements.jpg)

- S1. never moves: shape / text block · x 87%–93%, y 57%–69% · #fcfcff · [crop](shots/shot_017_st_01.jpg)
- S2. never moves: shape / text block · x 82%–87%, y 69%–75% · #5454a9 · [crop](shots/shot_017_st_02.jpg)
- S3. never moves: shape / text block · x 7%–27%, y 86%–93% · #727397 · [crop](shots/shot_017_st_03.jpg)
- S4. never moves: shape / text block · x 69%–87%, y 86%–93% · #8f8eaf · [crop](shots/shot_017_st_04.jpg)

</details>

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

<details class="ref"><summary>all 14 shots</summary>

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #2 | a artista | confiante (light) ★key | olha direto para a câmera, boca entreaberta, queixo um pouco baixo | mãos na cintura, tronco de frente | — | actor plays it |
| #3 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | expression in the first frame |
| #4 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #5 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | expression in the first frame |
| #6 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #7 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #8 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #9 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | expression in the first frame |
| #10 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #11 | a artista | brincalhona (medium) | rosto pequeno; olha para a câmera | dança no lugar, quadril e braços marcando a batida | — | expression in the first frame |
| #12 | a artista | brincalhona (medium) | olha para a câmera, sorriso leve | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #13 | a artista | brincalhona (medium) | fora do quadro | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #14 | a artista | brincalhona (medium) | quase fora do quadro | dança no lugar, quadril e braços marcando a batida | — | source clip drives the motion |
| #15 | a artista | brincalhona (medium) ★key | olhos vão de um lado para o outro, sobrancelhas sobem, boca abre | cabeça inclina devagar; 0.0s rosto de frente, olhar para o lado; 0.9s boca abre, sobrancelhas sobem; 1.7s olha para a câmera | — | actor plays it |

</details>

- **actor plays it**: Filmed: hand the face, movement and delivery to the actor as direction, and rehearse the pauses and tone against the original once
- **expression in the first frame**: Get the expression right in the first frame; the prompt only describes the motion and the change
- **source clip drives the motion**: The motion is the point of the shot and words cannot carry it: drive it from this stretch of the source (the drive clip with captions removed + a character image), steps under “Motion drive”; the expression goes in the character image and the prompt

### Edit

- Cut in the order and lengths of the shot list
- Approach: Cortes secos. Transições: portal redondo, letreiro por cima dos cortes, moldura que encolhe.
- Rhythm: 31.9 cuts per minute, 1.82s average live-action shot; 6 camera set-up(s) / location(s); 0 jump cut(s) and 2 punch-in(s) within the same set-up; inserts (screenshots / screen recordings / cards / stock) take 33%; 83% of cuts land in pauses of the speech (cutting on breaths); transitions cut×8, jump cut×6, wipe×2

**Transitions**

| Time | Into shot | Transition |
|---|---|---|
| 2.9–3.6s | #2 | wipe, 0.7s |
| 25.1–27.0s | #17 | wipe, 1.9s |

## Appendix

### Shot by shot

Each shot has two parts: what is visible on screen, and how the tools infer it was made (with the basis); remake prompts last. Folded by default.

<details class="ref"><summary>#1 00:00.000–00:03.300 · 3D render + code / editor overlays (text labels, title)</summary>

![shot_001](shots/shot_001.jpg)

**Visible on screen** (check against the frames)
- Picture: Abertura com o disco voando. Simetria total: título em cima (y 4 a 9%), marca de batom no centro (x 27 a 79%), título embaixo (y 88 a 95%). O disco entra pequeno no alto à esquerda, faz uma curva, escapa um pouco pela direita e volta de frente. Cresce 4 vezes em 54 quadros e fica parado 32.
- Framing / light: full shot; centred; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); cool tone
- Text track (text/bottom): Short n'Sweet
- Text track (title/top): penter / Sabrina Carpenter
- [AI assistant review] Simetria total: título em cima (y 4 a 9%), marca de batom no centro (x 27 a 79%), título embaixo (y 88 a 95%).
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Cor lisa, sem luz de cena. O disco tem brilho próprio e uma sombra azul-escura macia, para baixo e para a esquerda.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 38%, code / template render 27%, 2D animation 20% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 55% flat colour blocks, 95% of pixels use only 71 colours, 13% axis-aligned edges
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#2 00:03.300–00:04.000 · live action + code / editor overlays (text labels); brings in real material (live footage)</summary>

![shot_002](shots/shot_002.jpg)

**Visible on screen** (check against the frames)
- Picture: Portal no centro do disco. Busto centralizado, mãos na cintura. Topo da cabeça a 8% da borda, olhos a 35% da altura. O rótulo do disco vira uma janela. O círculo cresce sempre na mesma velocidade (4,4% da largura por quadro) e toma a tela em 18 quadros.
- Acting: confiante (light) · olha direto para a câmera, boca entreaberta, queixo um pouco baixo
- Camera / lighting: close-up; Frontal, na altura do peito.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.2 stops); soft light (almost no lit / shadow edge)
- Text track (text/middle): 8
- [AI assistant review] Busto centralizado, mãos na cintura. Topo da cabeça a 8% da borda, olhos a 35% da altura.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 75%, film / TV footage 5%, AI-generated video 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - A face covers 8% of the frame and appears in 67% of sampled frames: a close-up of a person, flat colour blocks mostly come from walls / clothing, rendered-texture cues down-weighted
  - Photographic texture: noise σ=0.05, 139 colours, 48% flat blocks
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#3 00:04.000–00:05.233 · code / template render</summary>

![shot_003](shots/shot_003.jpg)

**Visible on screen** (check against the frames)
- Picture: Grade de letras: palavra 1. Letras nas casas 1, 3, 5, 7 e 9. Corpo inteiro nas casas 2, 4, 6 e 8. A mesma dança roda nas 4 casas, cada uma um pouco atrasada. Parece coreografia, mas é repetição.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Text track (text in the picture/bottom): T / R
- Text track (text in the picture/middle): 0
- Text track (text in the picture/top): H
- [AI assistant review] Letras nas casas 1, 3, 5, 7 e 9. Corpo inteiro nas casas 2, 4, 6 e 8.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] As casas de letra são branco puro; as de vídeo, branco azulado.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 52%, 3D render 39%, AI-generated video 2% (fused_agent)
- ⚠️ Disputed: Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 45% flat colour blocks, 95% of pixels use only 25 colours, 39% axis-aligned edges
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#4 00:05.233–00:05.967 · live action; brings in real material (live footage)</summary>

![shot_004](shots/shot_004.jpg)

**Visible on screen** (check against the frames)
- Picture: Grade de letras: palavra 2. Uma letra só, na casa do centro. Dança nas outras 8. 8 cópias da dança, cada uma em um momento diferente.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Camera / lighting: Grade 3 × 3; Frontal.; Parada.; high key (bright overall, almost no shadows); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- [AI assistant review] Uma letra só, na casa do centro. Dança nas outras 8.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 45%, code / template render 29%, 3D render 11% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 31% flat colour blocks, 95% of pixels use only 49 colours, 27% axis-aligned edges
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#5 00:05.967–00:06.333 · code / template render</summary>

![shot_005](shots/shot_005.jpg)

**Visible on screen** (check against the frames)
- Picture: Grade de letras: palavra 3. Volta o desenho da primeira grade, com outras letras. Fica só 11 quadros. A troca acelera: 37, 22 e 11 quadros.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Text track (text in the picture/bottom): E / T
- Text track (text in the picture/middle): E
- [AI assistant review] Volta o desenho da primeira grade, com outras letras.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 63%, 3D render 29%, AI-generated video 2% (fused_agent)
- ⚠️ Disputed: Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - On a light ground the dark part is almost all thin lines / dots (only 33% shade gently): line art, generative strokes or dot graphics, not a shaded photo or 3D surface
  - Rendered texture: 44% flat colour blocks, 95% of pixels use only 24 colours, 39% axis-aligned edges
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#6 00:06.333–00:08.333 · live action + code / editor overlays (static graphics); brings in real material (live footage)</summary>

![shot_006](shots/shot_006.jpg)

**Visible on screen** (check against the frames)
- Picture: Mosaico com o rosto. Rosto em close nas casas 1, 5 e 9 (a diagonal). Corpo inteiro nas outras 6. O rosto olha para os lados enquanto os corpos dançam. Dois tamanhos na mesma grade.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Camera / lighting: Grade 3 × 3; Frontal.; Parada.; high key (bright overall, almost no shadows); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- [AI assistant review] Rosto em close nas casas 1, 5 e 9 (a diagonal). Corpo inteiro nas outras 6.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] A casa do centro tem fio branco em volta e mais contraste que as vizinhas.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 56%, code / template render 19%, 3D render 9% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.12, 97 colours, 21% flat blocks
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#7 00:08.333–00:10.200 · live action; brings in real material (live footage)</summary>

![shot_007](shots/shot_007.jpg)

**Visible on screen** (check against the frames)
- Picture: Mosaico só de corpo. 9 corpos inteiros; a casa do centro é destacada. A dança continua. É o respiro entre dois closes.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Camera / lighting: Grade 3 × 3; Frontal.; Parada.; high key (bright overall, almost no shadows); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.0:1 (0.0 stops); soft light (almost no lit / shadow edge)
- [AI assistant review] 9 corpos inteiros; a casa do centro é destacada.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Centro mais claro e mais contrastado, com fio branco.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 48%, code / template render 26%, 3D render 11% (fused_agent)
- ⚠️ To confirm: Live action or AI, to confirm: the platform transcode erased the noise cues; this shot carries no 24fps-source duplicate frames, but the file is not native 30fps throughout, needs an image reader
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#8 00:10.200–00:12.033 · live action + code / editor overlays (text labels, static graphics); brings in real material (live footage)</summary>

![shot_008](shots/shot_008.jpg)

**Visible on screen** (check against the frames)
- Picture: Mosaico com os pés. Pés em close nas casas 1, 5 e 9. Corpo inteiro nas outras 6. Pés em ponta giram no lugar. Mesma diagonal do mosaico do rosto.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Camera / lighting: Grade 3 × 3; Frontal; o close dos pés é visto um pouco de cima.; Parada.; high key (bright overall, almost no shadows); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- Text track (text/bottom): 11
- [AI assistant review] Pés em close nas casas 1, 5 e 9. Corpo inteiro nas outras 6.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 50%, code / template render 24%, 3D render 11% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#9 00:12.033–00:12.500 · code / template render</summary>

![shot_009](shots/shot_009.jpg)

**Visible on screen** (check against the frames)
- Picture: Grade de letras: palavra 1, de novo. Igual ao plano 3. A repetição fixa o nome. Agora o ritmo é parelho: 14, 18 e 21 quadros.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Text track (text in the picture/bottom): R / T
- Text track (text in the picture/middle): 0
- Text track (text in the picture/top): H
- [AI assistant review] Igual ao plano 3.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 49%, 3D render 42%, AI-generated video 2% (fused_agent)
- ⚠️ Disputed: Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 44% flat colour blocks, 95% of pixels use only 25 colours, 38% axis-aligned edges
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#10 00:12.500–00:13.100 · live action + code / editor overlays (text labels); brings in real material (live footage)</summary>

![shot_010](shots/shot_010.jpg)

**Visible on screen** (check against the frames)
- Picture: Grade de letras: palavra 2, de novo. Igual ao plano 4. 18 quadros.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Camera / lighting: Grade 3 × 3; Frontal.; Parada.; high key (bright overall, almost no shadows); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.0:1 (0.0 stops); soft light (almost no lit / shadow edge)
- Text track (text/middle): z
- [AI assistant review] Igual ao plano 4.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 45%, code / template render 30%, 3D render 11% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 30% flat colour blocks, 95% of pixels use only 50 colours, 27% axis-aligned edges
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#11 00:13.100–00:13.800 · code / template render</summary>

![shot_011](shots/shot_011.jpg)

**Visible on screen** (check against the frames)
- Picture: Grade de letras: palavra 3, de novo. Igual ao plano 5. 21 quadros. Fecha o bloco das grades.
- Acting: brincalhona (medium) · rosto pequeno; olha para a câmera
- Text track (text in the picture/bottom): E / T
- Text track (text in the picture/middle): E
- [AI assistant review] Igual ao plano 5.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 60%, 3D render 31%, AI-generated video 2% (fused_agent)
- ⚠️ Disputed: Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 45% flat colour blocks, 95% of pixels use only 24 colours, 38% axis-aligned edges
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#12 00:13.800–00:17.933 · live action + code / editor overlays (subtitles, text labels, static sticker); brings in real material (live footage)</summary>

![shot_012](shots/shot_012.jpg)

**Visible on screen** (check against the frames)
- Picture: Corpo inteiro com letreiro. O corpo ocupa 85% da altura, um pouco à direita do centro (54%). Muito branco em volta. Dança no lugar, de braços abertos.
- Acting: brincalhona (medium) · olha para a câmera, sorriso leve
- Camera / lighting: Plano inteiro; Frontal, na altura da cintura.; Parada.; high key (bright overall, almost no shadows); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- Text track (subtitle/bottom): TASTE / PLEASE PLEASE PLEASE / COOD GRACES / SHAREESTTOO
- Text track (subtitle/bottom): TASTE / PLEASE PLEASE PLEASE / COOD GRACES / SHARPEST TOOL
- Text track (text/bottom): 666666L666
- Text track (subtitle/middle): TASTE / PLEASE PLEASE PLEASE / COOD GRACES
- [AI assistant review] O corpo ocupa 85% da altura, um pouco à direita do centro (54%). Muito branco em volta.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Dá para ver a sombra grande e macia do corpo no fundo, à esquerda.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 70%, 3D render 8%, film / TV footage 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#13 00:17.933–00:20.033 · live action + code / editor overlays (subtitles, title, static sticker); brings in real material (live footage)</summary>

![shot_013](shots/shot_013.jpg)

**Visible on screen** (check against the frames)
- Picture: Detalhe do figurino, com letreiro. Quadril e pernas, centralizados. Balanço da dança, visto de perto.
- Acting: brincalhona (medium) · fora do quadro
- Camera / lighting: Close; Frontal.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.3:1 (0.4 stops); soft light (wide lit-to-shadow ramp)
- Text track (subtitle/bottom): COINCIDENCE / SLIM PICKINS / JUNO
- Text track (subtitle/bottom): BED CHEM / ESPRESSO / DUME &POETIC / JUNO
- Text track (subtitle/bottom): ESPRESSO / DUMB&POETIC / SLIM PICKINS / DONTSMILE
- Text track (subtitle/middle): TASTE / PLEASE PLEASE PLEASE / GOOD GRACES / SHARPEST TOOL
- [AI assistant review] Quadril e pernas, centralizados.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 73%, 3D render 6%, film / TV footage 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.17, 139 colours, 21% flat blocks
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#14 00:20.033–00:22.200 · live action + code / editor overlays (subtitles, text labels, title, static sticker); brings in real material (live footage)</summary>

![shot_014](shots/shot_014.jpg)

**Visible on screen** (check against the frames)
- Picture: Detalhe do tronco e do braço, com letreiro. O tronco enche o quadro; no fim, só o braço cruza da direita. Ela gira e o braço passa.
- Acting: brincalhona (medium) · quase fora do quadro
- Camera / lighting: Close; Frontal.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.3:1 (0.4 stops); hard light (sharp shadow edge)
- Text track (subtitle/bottom): LIE TO CIRLS / DON'T SMILE
- Text track (text/bottom): DON'T SMILE
- Text track (subtitle/middle): ESPRESSO / DUMB & POETIC / SLIM PICKINS / JUNO
- Text track (subtitle/middle): DUMB & POETIC / SLIM PICKINS / JUNO / DONT SMILE
- [AI assistant review] O tronco enche o quadro; no fim, só o braço cruza da direita.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 72%, 3D render 7%, film / TV footage 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: the moves are the point: drive them from this stretch of the source (see “Motion drive” in the remake plan) instead of first / last frame generation; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#15 00:22.200–00:24.033 · live action + code / editor overlays (text labels, title, static sticker); brings in real material (live footage)</summary>

![shot_015](shots/shot_015.jpg)

**Visible on screen** (check against the frames)
- Picture: Rosto. O rosto enche a tela. Olhos na metade da altura. Olha para os dois lados, abre a boca, faz graça.
- Acting: brincalhona (medium) · olhos vão de um lado para o outro, sobrancelhas sobem, boca abre
- Camera / lighting: Primeiro plano; Frontal, na altura dos olhos.; Parada.; high key (bright overall, almost no shadows); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.2:1 (0.3 stops); hard light (sharp shadow edge)
- Text track (text/middle): LIE TO CIRLS
- Text track (text/middle): DON'T SMILE
- Text track (title/top): JUNO / LIE TO GIRLS / DON'T SMILE
- Text track (title/top): DON'T SMILE
- [AI assistant review] O rosto enche a tela. Olhos na metade da altura.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Lado direito do rosto mais claro; sombra curta do nariz para a esquerda.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 72%, 3D render 6%, film / TV footage 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#16 00:24.033–00:26.100 · live action + code / editor overlays (subtitles, text labels); brings in real material (live footage)</summary>

![shot_016](shots/shot_016.jpg)

**Visible on screen** (check against the frames)
- Picture: Produto e moldura que encolhe. Capa e disco em pé, lado a lado, ocupando 80% da largura. Uma moldura de coração entra pelas bordas e encolhe reto (0,9% da largura por quadro) até virar logotipo no canto.
- Camera / lighting: Produto; Frontal.; Parada. Quem se move é a moldura.; coloured ambient light (RGB lights / neon); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.2:1 (0.3 stops); soft light (almost no lit / shadow edge)
- Text track (subtitle/bottom): 2024sd  / ted by UMG Commercia / Senvices Allrig / under federal law
- Text track (text/middle): AD
- Motion beats within the shot: 25.20s
- [AI assistant review] Capa e disco em pé, lado a lado, ocupando 80% da largura.
- [AI assistant review] Parada. Quem se move é a moldura.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 53%, code / template render 24%, 3D render 6% (fused_agent)
- ⚠️ To confirm: Live action or AI, to confirm: the platform transcode erased the noise cues; this shot carries no 24fps-source duplicate frames, but the file is not native 30fps throughout, needs an image reader
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#17 00:26.100–00:30.100 · code / template render</summary>

![shot_017](shots/shot_017.jpg)

**Visible on screen** (check against the frames)
- Picture: Cartela final parada. Coração no alto à esquerda, assinatura no alto à direita, nome enorme no meio (82% da largura), data e miúdos embaixo. Nada se move. É para dar tempo de ler.
- Text track (text in the picture/bottom): FEATURIN / ESPRESSO" / FEATURING / MER SMASH"ESPRESSO"
- Text track (text in the picture/bottom):  2024nd eca U /  TrkNy 00 Dtrbutd by UMG Commrcia / Serices All rights renedFBl Ant-Pi / nauthord copyng is punishate under feder
- Text track (text in the picture/bottom): August 23
- Text track (text in the picture/middle): TER / ARPENTER / SECDEBINGE UEA / CARPENTER
- [AI assistant review] Coração no alto à esquerda, assinatura no alto à direita, nome enorme no meio (82% da largura), data e miúdos embaixo.
- [AI assistant review] Parada, por 66 quadros (2,2 s).
- [AI assistant review] Cor lisa com sombra curta nas letras.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 45%, AI-generated video 22%, static hold 14% (fused_agent)
- Material: rendered by the creator; real or not, to confirm: photo / image
- Basis (tool measurements, not necessarily visible to the eye):
  - 55% of adjacent frames are exact duplicates, only local elements move (typical of template / motion-graphics animation, or a hold with local motion)
  - Platform transcode (Douyin/TikTok) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

### Metadata clues

- Encoder: `Lavf58.76.100`
- platform: Douyin/TikTok

### Notes

- Deterministic forensics is reliable on motion, whole-frame pan/zoom, rendered texture and 24→30 fps conversion; telling live action from AI from 3D needs image reading (a VLM or an AI assistant's review), and a look at the frames yourself.
- Platform transcoding usually strips metadata; missing metadata proves nothing.
- The full data is in `breakdown.json`; the package for models starts at `VIDEO.md`.

---

Made with [REA-VIDEO](https://github.com/JuneYaooo/rea-video) · https://github.com/JuneYaooo/rea-video
