# How this video was made: limao.mp4

**In one line**: Comercial de cozinha de 30 s com história completa: receita, tropeço, reação e pose final, num cenário inteiro amarelo.
**How it was made**: Mixed production: live action 59% + 3D render 23% + code / template render 17%

- 0:30 · horizontal 16:9 · 13 shots, 2.3s each on average
- Confidence 68%, based on: tool measurements + AI assistant reviewed 13 shots
- ⚠️ 9 points are uncertain, see “Open questions”

![storyboard](storyboard.jpg)

# Part one · Breakdown: how this video is built

## What makes it work

- **The hook**: De 0 a 2 s: um coração de neon se desenha num piso em preto e branco, o título se escreve e só então a cor chega.
- 4,3 a 4,7 s: zoom de 8,3 vezes no relógio, que passa a tremer. É o único zoom dos três vídeos e abre a história.
- 4,9 a 8,5 s: câmera dentro do forno. A porta abre e a luz invade o quadro.
- 14,8 a 17,3 s: voo em câmera lenta, corte para o piso vazio, sombra que chega antes da torta.
- 18,3 a 20,2 s: três caras de reação num plano parado, com fundo desfocado.

## Production pipeline at a glance

| Stage | What this video uses | Remake approach |
|---|---|---|
| **Base picture** | live action 7 shots (59%), 3D render 4 shots (23%), code / template render 2 shots (17%); includes real material in 7 shots (59%) | filmed in 2 scenes; AI in 2 generations; screen recording / motion graphics in code |
| **Packaging** | title ×3: "Imon", "BY SABRINA CAR", "SwatTosth"; text label ×1: "0"; Stickers / GIFs: coração de neon que se desenha ×1, marca-d’água de coração com nome ×1, brilho de estrela no produto ×1; SFX hits on: sticker in ×1; 1 persistent layers (unchanged across cuts: lay each on once for its span, not per shot): marca-d’água de coração  3.7–22.5s | export `packaging/overlays.ass` for timeline alignment |
| **Sound** | music (108 BPM, to confirm), 2 sound effects | music: find a track with the same tempo and mood; effects: add from a library at the listed times |

## Content and structure

- The narrative line below comes from reading each shot; the lines were not transcribed separately, subtitle text is under “Packaging layer”

**Narrative line**

Keep this line in a remake: same order, same job at each step, with the point refilled from your own cases, numbers and material, so it is more than a change of subject.

| Time | Shots | Job | What it says |
|---|---|---|---|
| 0.0–3.7s | #1 | grab attention | O neon se desenha em 27 quadros, o título se escreve em 11, a cor chega e um limão rola do fundo. |
| 3.7–4.9s | #2 | turn | O tempo acabou: o zoom bate no zero. |
| 4.9–10.5s | #3, #4 | set the scene | Espia pelo vidro, abre a porta (quadros 165 a 185) e comemora com as luvas. → Tira a torta, vira e fecha o forno com o pé. |
| 10.5–12.6s | #5 | add information | Vira para a câmera e mostra o produto. O empurrão começa quando ela vira. |
| 12.6–13.6s | #6 | set the scene | Caminha para a esquerda, confiante. Prepara a queda. |
| 13.6–18.3s | #7–#9 | turn | Pisa no limão e escorrega. → A torta gira no ar e o produto se solta dela. → Cai em 9 quadros e racha em 4. Farelos ficam em volta. O produto continua em pé. |
| 18.3–22.5s | #10, #11 | set the mood | Três caras em 1,9 s: olha para baixo, faz careta, olha para o lado. → Os pés entram pela esquerda e param. |
| 22.5–28.5s | #12 | deliver the conclusion | Assumiu a bagunça: posa com o garfo. Um brilho de estrela acende no produto. |
| 28.5–30.0s | #13 | call to action | O coração fecha rápido no começo e devagar no fim, em 20 quadros. Sobra a estrela e depois o creme. |

## Shot list

| # | Frame | Time | What it says | Picture | Camera | Made with |
|---|---|---|---|---|---|---|
| 1 | ![#1](shots/shot_001_first.jpg) | 0:00.0 · 3.7s | grab attention: O neon se desenha em 27 quadros, o título se… | Piso, neon e título. Piso xadrez em losango enche a tela. Co… | static | code / template render |
| 2 | ![#2](shots/shot_002_first.jpg) | 0:03.7 · 1.2s | turn: O tempo acabou: o zoom bate no zero. | Cronômetro. Objeto centralizado; o mostrador tem 44% da larg… | smooth move | live action |
| 3 | ![#3](shots/shot_003_first.jpg) | 0:04.9 · 3.5s | set the scene: Espia pelo vidro, abre a porta (quadros 165 a… | De dentro do forno. Produto na metade de baixo, centralizado… | smooth move | live action |
| 4 | ![#4](shots/shot_004_first.jpg) | 0:08.5 · 2.0s | set the scene: Tira a torta, vira e fecha o forno com o pé. | Cozinha de lado. Corpo de perfil, à direita do centro; a ban… | static (subject moves) | live action |
| 5 | ![#5](shots/shot_005_first.jpg) | 0:10.5 · 2.1s | add information: Vira para a câmera e mostra o produto. O em… | Cozinha de frente, com empurrão. Cenário simétrico, fogão no… | smooth move | live action |
| 6 | ![#6](shots/shot_006_first.jpg) | 0:12.6 · 1.0s | set the scene: Caminha para a esquerda, confiante. Prepara a… | Cozinha de frente, aberta. Corpo menor, com piso e geladeira… | static (subject moves) | live action |
| 7 | ![#7](shots/shot_007_first.jpg) | 0:13.6 · 1.2s | turn: Pisa no limão e escorrega. | Pés no nível do chão. Só pernas e sapatos; um limão espera n… | smooth move | 3D render |
| 8 | ![#8](shots/shot_008_first.jpg) | 0:14.8 · 1.8s | turn: A torta gira no ar e o produto se solta dela. | Voo em câmera lenta. Parede vazia. O objeto cruza da esquerd… | smooth move | 3D render |
| 9 | ![#9](shots/shot_009_first.jpg) | 0:16.6 · 1.7s | turn: Cai em 9 quadros e racha em 4. Farelos ficam em volta.… | Queda no piso. Piso vazio por 2 quadros. A torta cai no cent… | static | 3D render |
| 10 | ![#10](shots/shot_010_first.jpg) | 0:18.3 · 1.9s | set the mood: Três caras em 1,9 s: olha para baixo, faz care… | Reação. Rosto centralizado, olhos a 33% da altura. Flores de… | smooth move | live action |
| 11 | ![#11](shots/shot_011_first.jpg) | 0:20.2 · 2.3s | set the mood: Os pés entram pela esquerda e param. | O estrago visto de cima. Sapatos à esquerda, restos no centr… | static | 3D render |
| 12 | ![#12](shots/shot_012_first.jpg) | 0:22.5 · 6.0s | deliver the conclusion: Assumiu a bagunça: posa com o garfo.… | Pose final e título. Corpo na horizontal, cerca de 90% da la… | smooth move | live action |
| 13 | ![#13](shots/shot_013_first.jpg) | 0:28.5 · 1.5s | call to action: O coração fecha rápido no começo e devagar n… | Coração que fecha. Máscara de coração fecha em cima do produ… | static (subject moves) | code / template render |

## Cast, scenes and props

- **Visual style**: Filmagem em cenário construído, tudo em amarelo-creme, luz quente e macia, preto levantado, borda preta de cantos redondos em volta da imagem.

| Id | Name | Kind | Look | Role | Voice | Shots |
|---|---|---|---|---|---|---|
| A | a artista | person | cabelo loiro volumoso, vestido claro anos 60, luvas de forno, sapatos de salto | prepara a torta, tropeça e assume a bagunça | canta o jingle; não fala | #3–#7, #10–#13 |

- Character consistency: a artista appear across multiple shots; lock an anchor image first and feed it as reference in later shots

**Scenes**

| Scene | Where | When | Set / light | Shots |
|---|---|---|---|---|
| S1 | piso xadrez | interno | losangos mostarda e creme vistos de cima | #1, #9, #11 |
| S2 | cozinha amarela | interno, claro | armários creme, papel de parede florido, fogão no centro | #2, #4–#8, #10, #12, #13 |
| S3 | dentro do forno | interno, escuro | grade, lâmpada em cima, janela embaçada | #3 |

**Props / products / logos**

- torta (shots #3–#6, #8, #9, #11, #12): sai do forno, voa e cai
- relógio de cozinha amarelo (shots #2): chega ao zero e dispara a história
- limão (shots #1, #7): rola na abertura e causa o tombo

## Camera and lighting

- Framing: shot size Plano inteiro deitado 34%, Plano médio com objeto na frente 20%, Plano inteiro 17%; camera angle No nível do piso, em três quartos.; subject is the in-focus region (no face; shot size is an estimate)
- Camera: moving camera (gimbal / handheld pan) 83%, fixed camera (tripod / mount / on the desk) 17%; typical move pull-out
- Lighting: Quente e macia, do alto à esquerda, com sombra do corpo na parede à direita. (image reading; pixel measurements in the fold below)
- Grade: natural (close to the original colours); normal saturation, high contrast, normal blacks, overall warm
- Format: handheld product shots (unboxing / selling / POV) (face as subject 17%, objects / hands as subject 83%, handheld 83%); image readers: Comercial de receita com tropeço, 4:3, 30 s.

<details class="ref"><summary>Per-item measurements and image readings (22)</summary>

| Aspect | Item | Verdict | Sources |
|---|---|---|---|
| Framing | shot size | Plano inteiro deitado | measured; agent review |
| Framing | camera angle | No nível do piso, em três quartos. | agent review |
| Framing | composition | Corpo na horizontal, cerca de 90% da largura. Rosto no terço esquerdo, produto na frente. | agent review |
| Camera | camera support | Parada. | measured: moving camera (gimbal / handheld pan); agent review |
| Camera | lens | leitura pela perspectiva; não medido | agent review |
| Camera | speed | normal | agent review |
| Camera | set-ups / locations | Cerca de dez posições fixas; um zoom relâmpago e um empurrão para a frente. | agent review |
| Camera | likely gear | Câmera no tripé e em trilho. Leitura. | agent review |
| Lighting | location | interno, Lambri amarelo, perto do corpo. | agent review |
| Lighting | key light | Do alto, à esquerda e de frente. | agent review |
| Lighting | soft / hard | medium-soft | measured; agent review: Macia. |
| Lighting | fill | O piso devolve amarelo por baixo do rosto. | agent review |
| Lighting | rim / backlight | Nenhum. | agent review |
| Lighting | catchlight | não dá para ler nesta resolução | agent review |
| Lighting | practicals | nenhuma à vista | agent review |
| Lighting | colour temperature | warm (about 3000–4000K) | measured; agent review: Quente. |
| Lighting | lighting set-up | Pose no chão | agent review |
| Lighting | overall lighting | Quente e macia, do alto à esquerda, com sombra do corpo na parede à direita. | agent review |
| Grade | colour grade | natural (close to the original colours) | measured; agent review: Comercial de cozinha com história: receita, tropeço, reação e pose final. |
| Grade | overall grade | Amarelo-creme, brancos parando em 185 a 200, preto levantado. | agent review |
| Editing | editing style | Cortes secos que seguem a ação; neon que se desenha na abertura; coração que fecha no fim. | agent review |
| Format | video format | Comercial de receita com tropeço, 4:3, 30 s. | measured: handheld product shots (unboxing / selling / POV); agent review |

- Note: lighting ratio, soft / hard, colour temperature and shot size are measured on the subject's pixels (the face when there is one, otherwise the in-focus region, which is an estimate); platform transcodes crush the shadows, so hardness and fill read conservative; camera angle, light source, catchlight and rim light follow the image readers. Where measurement and readers disagree, both are listed.

</details>

## Packaging layer (subtitles / styled text / stickers / sound-effect hits)

- title ×3: "Imon", "BY SABRINA CAR", "SwatTosth"
- text label ×1: "0"
- Stickers / GIFs: coração de neon que se desenha ×1, marca-d’água de coração com nome ×1, brilho de estrela no produto ×1
- SFX hits on: sticker in ×1
- 1 persistent layers (unchanged across cuts: lay each on once for its span, not per shot): marca-d’água de coração  3.7–22.5s

<details class="ref"><summary>text timeline (4 rows)</summary>

| Time | Kind | Text | Style | In / out | SFX |
|---|---|---|---|---|---|
| 4.50–4.60s | text label | 0 | yellow text, keywords highlighted in yellow, line height 4.4% (about 16px) | hard in / hard out | — |
| 25.40–27.00s | title | Imon | brown text, yellow outline, line height 12.5% (about 45px) | type-on / slide out | — |
| 25.40–28.40s | title · follows an object | BY SABRINA CARPENTER | brown text, white outline, line height 6.9% (about 25px) | type-on / fade out | — |
| 26.00–27.60s | title | SwatTosth | brown text, line height 31.9% (about 115px) | hard in | — |

</details>

**Stickers / GIFs / picture-in-picture**

| Time | Kind | Position | Motion | Confidence | Crop |
|---|---|---|---|---|---|
| 0.30–3.70s | coração de neon que se desenha | centro, 69% da largura | static | confirmed | — |
| 3.70–22.50s | marca-d’água de coração com nome | alto à direita, 13% da largura | static | confirmed | — |
| 28.40–29.40s | brilho de estrela no produto | centro, embaixo | static | confirmed | — |
- 1 more things that pop up in the picture were not counted as stickers (elements appear on their own in 3D / animation / layout shots)

- Remake: styled version in `packaging/overlays.ass`; find matching stickers and GIFs in an asset library

## Sound

**Voice**

- Speakers: 5 voices told apart by timbre
  - Speaker 1: 2s (23%), 1 turns, first heard at 5.0s, pitch about 267Hz (female-leaning), `stems/voice_S1.wav`
  - Speaker 2: 2s (20%), 1 turns, first heard at 7.0s, pitch about 262Hz (female-leaning), `stems/voice_S2.wav`
  - Speaker 3: 2s (20%), 1 turns, first heard at 8.8s, pitch about 222Hz (female-leaning), `stems/voice_S3.wav`
  - Speaker 4: 2s (23%), 1 turns, first heard at 25.0s, pitch about 276Hz (female-leaning), `stems/voice_S4.wav`
  - Speaker 5: 1s (14%), 1 turns, first heard at 27.0s, pitch about 250Hz (female-leaning), `stems/voice_S5.wav`
  - Two people with similar voices may be merged, and one person changing tone may be split; listen to the tracks when the head count matters

**Music**

- Tempo: 108 BPM; C major; ending: ends before the video
- Source: to confirm
- Remake: The original track leans stock library music: search a library by BPM / mood / key for a similar track, or generate a royalty-free track in a similar style with AI

**Sound effects** (2)

| Sound | Listen | Type | Times used | At | On screen |
|---|---|---|---|---|---|
| F1 | [listen](sfx/sfx_01.wav) | ding | 1 | 0.1s | coração de neon que se desenha appears |
| F2 | [listen](sfx/sfx_02.wav) | ding | 1 | 20.4s | — |

- Remake: play each sound, find a similar one in your editor's library and place it at the times under “At”

**Listen to the tracks**

- music: [stems/music.wav](stems/music.wav)

<details class="ref"><summary>Sound measurements and evidence</summary>

![audio](audio.png)

- Loudness -18.7 dBFS, peak -3.1 dBFS
- sound runs across cuts, laid in post as one bed (background changes 6.0dB at cuts vs 4.2dB within shots)
- tempo may also be 53.8/215.3 BPM; music on 40% of the duration (0.0–23.96s); section changes at 5.5s, 12.5s, 16.5s, 20.5s; 25% of cuts land on a beat (chance: about 11%)
- Music source: to confirm (stock library music 60%, AI-generated music 20%, well-known song 20%)
  - The music is a bed under the picture: in a regular video the bed usually comes from a stock library (prior)
  - Nothing about this track beyond the format prior and weak cues like the ending (no source heard, no platform music tag): source to confirm; an AI-generated bed cannot be told from a library bed here
  - How to confirm: Check the music tag on the original Douyin / Xiaohongshu / TikTok post: a song title → existing track; "original sound - @creator" → uploaded by the creator (for music videos, usually an AI song)
  - How to confirm: Run it through Shazam / ACRCloud or another song-ID service: a hit means an existing song

</details>

## Open questions

- Shot #1 (0.0–3.7s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #7 (13.6–14.8s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #8 (14.8–16.6s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #9 (16.6–18.3s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #11 (20.2–22.5s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #12 (22.5–28.5s): live action at only 60% confidence, runner-up 2D animation
- Shot #13 (28.5–30.0s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separated effects track and their types are estimated from the sound. Play the stems and each effect under “Sound” to check
- music source to confirm: most likely stock library music (60%); how to check is under “Sound”

# Part two · Remake plan

Planned for **MiniMax H3 / H3 Max**: ≤15 s per call, several shots per call, takes reference video (3 clips, ≤15 s in all), ≤9 reference images, first / last frame, native sound. Name another model and the split, lengths and prompts are redone for it.

## Remake it yourself: do it in this order

Copy the method and the rhythm, not the pictures: keep what each part does and fill it with your own content and material.

This is a tabletop / unboxing / product. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 9 steps as the original (narrative line under “Content and structure”)
2. **Shoot**: 2 scenes, shoot each scene in one go; mostly Plano inteiro deitado, No nível do piso, em três quartos.; light: soft frontal light (flat light) — a large source from the camera side, almost no shadow on the subject: facing a window, a ring light, or a big softbox behind the camera, one large soft light straight above the desk / behind the camera (or two, symmetrical at 45°); grade: natural (close to the original colours) (setups under “Shoot”)
3. **Generate**: 2 calls (7 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Edit**: follow the order and lengths in the shot list; the original has 13 shots at 2.3s each; 6 transitions under “Edit”
6. **Subtitles and styled text**: timing and style under “Packaging layer”
7. **Music**: find a track at the same tempo and mood (source: to confirm, about 108 BPM, C major)
8. **Sound effects**: 2; place similar ones from a library at the times under “Sound”
9. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

### Shoot

Shoot every shot of one scene before moving to the next; within a scene, shoot the wider sizes first and the close-ups last so the lighting is set only once. Leave about 1s of handle at both ends of every take.

**S1**: shots #2, #4–#6, #10, #12 (14.25s on screen); cozinha amarela, armários creme, papel de parede florido, fogão no centro
- Lighting: Objeto com parede desfocada
- Setup close-up · moving camera (gimbal / handheld pan) · static: shots #10, 1.88s on screen, shoot about 3.9s
- Setup extreme close-up · moving camera (gimbal / handheld pan) · pan / track: shots #2, 1.21s on screen, shoot about 3.2s
- Setup Plano inteiro · fixed camera (tripod / mount / on the desk) · static: shots #4, #6, 3.0s on screen, shoot about 7.0s
- Setup Plano inteiro para plano médio · moving camera (gimbal / handheld pan) · push-in: shots #5, 2.12s on screen, shoot about 4.1s
- Setup Plano inteiro deitado · moving camera (gimbal / handheld pan) · static: shots #12, 6.04s on screen, shoot about 8.0s

**S2**: shots #3 (3.54s on screen); dentro do forno, grade, lâmpada em cima, janela embaçada
- Lighting: Dentro do forno
- Setup Plano médio com objeto na frente · moving camera (gimbal / handheld pan) · pull-out: shots #3, 3.54s on screen, shoot about 5.5s

### AI generation

**2 generations, 7 s in total**

> ⚠️ G1, G2: the prompts are the tool's drafts, already in MiniMax H3 / H3 Max's layout. Check them against the model's conventions and good prompts for similar shots, then put the finals into `remake/prompts.json` and have the agent check the format.

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #7–#9 | 13.6–18.3s | 4.8s | reference images |
| G2 | #11 | 20.2–22.5s | generate 4s, trim to 2.3s | reference images |

<details class="ref"><summary>Why it is split this way</summary>

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture
- Packaging: the sticker on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

</details>

<details><summary>Frames to make first (4)</summary>

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #7 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_007_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot007.png` |
| #8 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_008_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot008.png` |
| #9 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_009_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot009.png` |
| #11 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #7 (locks a artista look and outfit); `shots/shot_011_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot011.png` |

- **#7 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Horizontal 16:9. Close, camera pan / track. Pés no nível do chão. Só pernas e sapatos; um limão espera na frente, à esquerda. Pisa no limão e escorrega
- **#8 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Horizontal 16:9. Objeto em movimento, De lado, contra a parede., Parede vazia. O objeto cruza da esquerda para a direita., camera push-in. Voo em câmera lenta. Parede vazia. O objeto cruza da esquerda para a direita. A torta gira no ar e o produto se solta dela
- **#9 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Horizontal 16:9. Objeto, Piso vazio por 2 quadros. A torta cai no centro. Queda no piso. Piso vazio por 2 quadros. A torta cai no centro. Cai em 9 quadros e racha em 4. Farelos ficam em volta. O produto continua em pé
- **#11 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #7's anchor image: Horizontal 16:9. Close. O estrago visto de cima. Sapatos à esquerda, restos no centro. Os pés entram pela esquerda e param

</details>

<details><summary>G1 · shots #7–#9 · 4.8s</summary>

- reference images: source frames of shots #7, #8, #9 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Horizontal 16:9; soft frontal light, warm tones, background slightly soft.
[Shot 1] Pés no nível do chão. Só pernas e sapatos; um limão espera na frente, à esquerda. Pisa no limão e escorrega. (composition: <Picture 1>)
[Shot 2] At 00:01.250, the camera cuts to: Voo em câmera lenta. Parede vazia. O objeto cruza da esquerda para a direita. A torta gira no ar e o produto se solta dela. (composition: <Picture 2>)
[Shot 3] At 00:03.042, the camera cuts to: Queda no piso. Piso vazio por 2 quadros. A torta cai no centro. Cai em 9 quadros e racha em 4. Farelos ficam em volta. O produto continua em pé. (composition: <Picture 3>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G2 · shots #11 · 2.3s</summary>

- reference images: source frames of shots #11 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Horizontal 16:9; soft frontal light, warm tones, background slightly soft.
[Shot 1] O estrago visto de cima. Sapatos à esquerda, restos no centro. Os pés entram pela esquerda e param. (composition: <Picture 1>)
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

### Code build

Have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code as one project, optionally on an HTML video framework such as HyperFrames or Remotion: cuts, transitions and each shot's key frames from "Rhythm and key frames", layout, colours and elements from the scenes below. Text and UI are 100% controllable, changing copy is a data change.

- Part 1: shots #1 (0.0–3.7s)
- Part 2: shots #13 (28.5–30.0s)

Remake assets (all in the report folder; hand them over together with the data below to whoever writes the code, or to an LLM):
- `shots/shot_XXX_first.jpg` / `_last.jpg`: first / last frame of each shot at full size, for layout, type size and margins
- `shots/shot_XXX_strip.jpg`: key frames about every 0.5 s, to follow the animation
- `shots/shot_XXX_elements.jpg` and `_el_NN.jpg` / `_st_NN.jpg` / `_ly_NN.jpg`: full-size crop of every element once settled, numbered as in the motion timeline; redraw shapes from them, cut out icons, logos and illustrations that cannot be redrawn
- `packaging/overlays.ass`, `packaging/timeline.json`: timing, position and colour of the text

How to build the pictures (by the measured picture type):
- UI / document: HTML / CSS cards and layout matched to the frame (radius, shadow, type sizes), elements enter with spring(); a real UI can be screen-recorded
- vector shapes: SVG shapes + interpolate() / spring() keyframes, positions and timing measured from the frame

| Shot | Time | Build | Picture | Camera | Colours | On-screen text |
|---|---|---|---|---|---|---|
| #1 | 0.0–3.7s | UI / document | Piso, neon e título. Piso xadrez em losango enche a tela. Coração de neon com 69% da largura e o título dentro dele. O neon se desenha em 27 quadros, o título se escreve em 11, a cor chega e um limão rola do fundo. | static | ground #000002 · #c1a66f #ccc2a6 #bfb08d #b89856 · drawn #b1aca8 #c4c0bc #aa9875 #e6e2d1 | — |
| #13 | 28.5–30.0s | vector shapes | Coração que fecha. Máscara de coração fecha em cima do produto, a 47% da largura e 70% da altura. O coração fecha rápido no começo e devagar no fim, em 20 quadros. Sobra a estrela e depois o creme. | static frame, elements move inside it | ground #000002 · #fde8b2 #e7d9aa #645d48 #716c54 · drawn #fde8b2 | — |

**Picture scenes** (a new scene whenever what is drawn moves or changes shape as a whole inside a shot. `frames/` holds first / middle / last full-size frames per scene, `scene_XX_layer.png` the drawn layer of the middle frame (background and text removed, alpha by how strongly it stands out), `frames/points/scene_XX.json` samples of that layer, one `x y r g b a` per row with x, y in 0–1. Place particles, trace lines or redraw shapes from these instead of guessing from a description. `track` in `frames/scenes.json` follows the layer's centre and spread over time)

| Scene | Shot | Time | Ground | Background glow | Drawn colours | Pieces | Area (x0 y0 x1 y1) | Motion |
|---|---|---|---|---|---|---|---|---|
| scene_01 | #13 | 28.5–30.0s | #010101 | #fdedb6, centre (0.50, 0.50), radius 0.36 | #fbebb3 | 2 | 0.14 0.03 0.86 0.97 | near still |

Per-shot motion timeline (measured: positions in % of frame width / height, colours sampled once the element settles; read together with the key-frame strip)

<details class="ref"><summary>Motion #1 0.0–3.7s · 3 events</summary>

![#1 0.0–3.7s](shots/shot_001_strip.jpg)

- Ground #000002; other main colours #c1a66f #ccc2a6 #bfb08d #b89856; drawn layer #b1aca8 #c4c0bc #aa9875 #e6e2d1
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#1 0.0–3.7s](shots/shot_001_elements.jpg)

- [crop L1](shots/shot_001_ly_01.jpg) [crop L2](shots/shot_001_ly_02.jpg) · Continuous layer: 29% of the frame moves through the whole shot (x 16%–84%, y 0%–96%), e.g. drifting gradients, particle flow, breathing glow
1. 0.60–0.80s · middle (x 27%–40%, y 44%–60%) · appears, scales up, linear · #aca9a1 · [crop](shots/shot_001_el_01.jpg)
2. 2.13–2.73s · top (x 24%–76%, y 0%–20%) · changes, moves rightward, ease-in-out · #b7a481 · [crop](shots/shot_001_el_02.jpg)
3. 2.60–2.87s · bottom (x 22%–78%, y 88%–100%) · changes, unfolds downward (draw-on / grow / wipe), ease-in-out · #c4ad7b · [crop](shots/shot_001_el_03.jpg)

</details>

<details class="ref"><summary>Motion #13 28.5–30.0s (wipe in) · 1 events</summary>

![#13 28.5–30.0s (wipe in)](shots/shot_013_strip.jpg)

- Ground #000002; other main colours #fde8b2 #e7d9aa #645d48 #716c54; drawn layer #fde8b2
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#13 28.5–30.0s (wipe in)](shots/shot_013_elements.jpg)

- [crop L1](shots/shot_013_ly_01.jpg) [crop L2](shots/shot_013_ly_02.jpg) · Continuous layer: 8% of the frame moves through the whole shot (x 16%–87%, y 0%–100%), e.g. drifting gradients, particle flow, breathing glow
1. 28.61–28.81s · middle (x 18%–78%, y 20%–100%) · changes, moves downward, ease-out · #ffe9b2 · [crop](shots/shot_013_el_01.jpg)

</details>

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #3 | a artista | animada (medium) ★key | espia pelo vidro com os olhos bem abertos; depois sorri aberto | abre a porta, levanta os braços com luvas de forno; 0.0s espia pela janela; 2.0s abre a porta; 2.9s sorri de braços erguidos | — | actor plays it |
| #4 | a artista | satisfeita (light) | de perfil, olha para a torta | tira a torta, vira e fecha o forno com o pé | — | actor plays it |
| #5 | a artista | orgulhosa (medium) ★key | encara a câmera, sorriso contido | vira para a frente e mostra a torta e o produto; 0.0s de costas para o fogão; 0.8s vira para a câmera; 1.7s parada em busto | — | actor plays it |
| #6 | a artista | confiante (light) | queixo alto | caminha para a esquerda com a torta nas mãos | — | actor plays it |
| #10 | a artista | sem graça (medium) ★key | olha para baixo, morde os dentes numa careta, desvia o olhar para o lado | ombros sobem um pouco; 0.0s olha para baixo, boca aberta; 0.8s careta de dentes cerrados; 1.5s olha para o lado, boca fechada | — | actor plays it |
| #12 | a artista | divertida (medium) ★key | olha para a câmera, sorriso de canto | deitada de lado, apoiada no braço, garfo na mão | — | actor plays it |

- **actor plays it**: Filmed: hand the face, movement and delivery to the actor as direction, and rehearse the pauses and tone against the original once

### Edit

- Cut in the order and lengths of the shot list
- Approach: Cortes secos que seguem a ação; neon que se desenha na abertura; coração que fecha no fim.
- Rhythm: 24.0 cuts per minute, 2.54s average live-action shot; 3 camera set-up(s) / location(s); 0 jump cut(s) and 2 punch-in(s) within the same set-up; inserts (screenshots / screen recordings / cards / stock) take 41%; transitions cut×6, jump cut×5, wipe×1

**Transitions**

| Time | Into shot | Transition |
|---|---|---|
| 28.4–28.8s | #13 | wipe, closing in to the centre, 0.3s |

## Appendix

### Shot by shot

Each shot has two parts: what is visible on screen, and how the tools infer it was made (with the basis); remake prompts last. Folded by default.

<details class="ref"><summary>#1 00:00.000–00:03.708 · code / template render + code / editor overlays (static sticker)</summary>

![shot_001](shots/shot_001.jpg)

**Visible on screen** (check against the frames)
- Picture: Piso, neon e título. Piso xadrez em losango enche a tela. Coração de neon com 69% da largura e o título dentro dele. O neon se desenha em 27 quadros, o título se escreve em 11, a cor chega e um limão rola do fundo.
- Text track (text in the picture/middle): BY SABRINA CARP / BYSABRINA GARPENTER / BY SABRINA CARPENTER
- Text track (text in the picture/middle): SucgtTooth
- [AI assistant review] Piso xadrez em losango enche a tela. Coração de neon com 69% da largura e o título dentro dele.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Começa em preto e branco. A cor entra entre os quadros 48 e 75.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 54%, 3D render 20%, AI-generated video 10% (fused_agent)
- ⚠️ Disputed: Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 43% flat colour blocks, 95% of pixels use only 11 colours, 24% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content
  - Nearly colourless frame (saturation 0.01) with only 11 colours: a flat UI / document picture, not a shaded 3D render

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#2 00:03.708–00:04.917 · live action + code / editor overlays (subtitles, text labels, static sticker); brings in real material (live footage)</summary>

![shot_002](shots/shot_002.jpg)

**Visible on screen** (check against the frames)
- Picture: Cronômetro. Objeto centralizado; o mostrador tem 44% da largura. O mostrador gira até o zero. / Zoom relâmpago. O mesmo cronômetro, agora pequeno (14% da largura), no centro. O tempo acabou: o zoom bate no zero.
- Camera / lighting: extreme close-up; Frontal, na altura do objeto.; Parada.; night / low-light ambient, no dedicated fill; key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.0:1 (0.0 stops); soft light (almost no lit / shadow edge)
- Text track (subtitle/bottom): 30 / 35
- Text track (subtitle/bottom): Sueit / Tooth
- Text track (text/middle): LEMON PIE
- Text track (subtitle/middle): 25 / 40
- [AI assistant review] Objeto centralizado; o mostrador tem 44% da largura.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] This shot looks like several cuts merged; suggest splitting at 00:04.250 (live action→live action): Cronômetro + Zoom relâmpago: são dois planos, separados por corte seco.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 72%, 3D render 6%, film / TV footage 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - A face covers 31% of the frame and appears in 67% of sampled frames: a close-up of a person, flat colour blocks mostly come from walls / clothing, rendered-texture cues down-weighted
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#3 00:04.917–00:08.458 · live action + code / editor overlays (static sticker); brings in real material (live footage)</summary>

![shot_003](shots/shot_003.jpg)

**Visible on screen** (check against the frames)
- Picture: De dentro do forno. Produto na metade de baixo, centralizado. Rosto ao fundo, dentro da janela do forno: um quadro dentro do quadro. Espia pelo vidro, abre a porta (quadros 165 a 185) e comemora com as luvas.
- Acting: animada (medium) · espia pelo vidro com os olhos bem abertos; depois sorri aberto
- Camera / lighting: Plano médio com objeto na frente; Câmera dentro do forno, na altura do produto, olhando para fora.; Parada.; night / low-light ambient, no dedicated fill; key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.3:1 (0.4 stops); medium-soft
- [AI assistant review] Produto na metade de baixo, centralizado. Rosto ao fundo, dentro da janela do forno: um quadro dentro do quadro.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Porta fechada: 52% da imagem é escura. Porta aberta: 8%. A cozinha clara invade o quadro.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 67%, 3D render 9%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 33% flat colour blocks, 95% of pixels use only 76 colours, 38% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#4 00:08.458–00:10.500 · live action + code / editor overlays (static graphics, static sticker); brings in real material (live footage)</summary>

![shot_004](shots/shot_004.jpg)

**Visible on screen** (check against the frames)
- Picture: Cozinha de lado. Corpo de perfil, à direita do centro; a bancada foge em perspectiva pela esquerda. Tira a torta, vira e fecha o forno com o pé.
- Acting: satisfeita (light) · de perfil, olha para a torta
- Camera / lighting: Plano inteiro; De lado, na altura da cintura.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- [AI assistant review] Corpo de perfil, à direita do centro; a bancada foge em perspectiva pela esquerda.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 67%, 3D render 9%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 27% flat colour blocks, 95% of pixels use only 71 colours, 48% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#5 00:10.500–00:12.625 · live action + code / editor overlays (static graphics, static sticker); brings in real material (live footage)</summary>

![shot_005](shots/shot_005.jpg)

**Visible on screen** (check against the frames)
- Picture: Cozinha de frente, com empurrão. Cenário simétrico, fogão no centro. Termina em busto, olhos a 24% da altura e produto na base. Vira para a câmera e mostra o produto. O empurrão começa quando ela vira.
- Acting: orgulhosa (medium) · encara a câmera, sorriso contido
- Camera / lighting: Plano inteiro para plano médio; Frontal.; Anda para a frente: o cenário cresce 2,9 vezes em 22 quadros, com partida e chegada suaves. Depois fica parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.2:1 (0.3 stops); soft light (almost no lit / shadow edge)
- [AI assistant review] Cenário simétrico, fogão no centro. Termina em busto, olhos a 24% da altura e produto na base.
- [AI assistant review] Anda para a frente: o cenário cresce 2,9 vezes em 22 quadros, com partida e chegada suaves. Depois fica parada.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 68%, 3D render 9%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 29% flat colour blocks, 95% of pixels use only 76 colours, 43% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#6 00:12.625–00:13.583 · live action + code / editor overlays (static sticker); brings in real material (live footage)</summary>

![shot_006](shots/shot_006.jpg)

**Visible on screen** (check against the frames)
- Picture: Cozinha de frente, aberta. Corpo menor, com piso e geladeira à vista. Caminha para a esquerda, confiante. Prepara a queda.
- Acting: confiante (light) · queixo alto
- Camera / lighting: Plano inteiro; Frontal.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- [AI assistant review] Corpo menor, com piso e geladeira à vista.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 65%, 3D render 10%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 27% flat colour blocks, 95% of pixels use only 53 colours, 53% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#7 00:13.583–00:14.833 · 3D render + code / editor overlays (static graphics, static sticker)</summary>

![shot_007](shots/shot_007.jpg)

**Visible on screen** (check against the frames)
- Picture: Pés no nível do chão. Só pernas e sapatos; um limão espera na frente, à esquerda. Pisa no limão e escorrega.
- Framing / light: Close; No nível do piso, a poucos centímetros do chão.; centred; camera pan / track; key light frame left, three-quarter front; soft light (wide lit-to-shadow ramp); warm tone
- [AI assistant review] Só pernas e sapatos; um limão espera na frente, à esquerda.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 66%, code / template render 23%, AI-generated video 3% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 40% flat colour blocks, 95% of pixels use only 46 colours, 67% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#8 00:14.833–00:16.625 · 3D render + code / editor overlays (static sticker)</summary>

![shot_008](shots/shot_008.jpg)

**Visible on screen** (check against the frames)
- Picture: Voo em câmera lenta. Parede vazia. O objeto cruza da esquerda para a direita. A torta gira no ar e o produto se solta dela.
- Framing / light: Objeto em movimento; De lado, contra a parede.; centred; camera push-in; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); warm tone
- [AI assistant review] Parede vazia. O objeto cruza da esquerda para a direita.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] A sombra do objeto acompanha pela parede.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 67%, code / template render 23%, AI-generated video 2% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 33% flat colour blocks, 95% of pixels use only 22 colours, 53% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#9 00:16.625–00:18.333 · 3D render + code / editor overlays (static graphics, static sticker)</summary>

![shot_009](shots/shot_009.jpg)

**Visible on screen** (check against the frames)
- Picture: Queda no piso. Piso vazio por 2 quadros. A torta cai no centro. Cai em 9 quadros e racha em 4. Farelos ficam em volta. O produto continua em pé.
- Framing / light: Objeto; De cima, perto de 40° (leitura).; centred; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); warm tone
- [AI assistant review] Piso vazio por 2 quadros. A torta cai no centro.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] A sombra aparece no piso 7 quadros antes do objeto.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 66%, code / template render 16%, AI-generated video 7% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 41% flat colour blocks, 95% of pixels use only 58 colours, 37% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#10 00:18.333–00:20.208 · live action + code / editor overlays (static graphics, static sticker); brings in real material (live footage)</summary>

![shot_010](shots/shot_010.jpg)

**Visible on screen** (check against the frames)
- Picture: Reação. Rosto centralizado, olhos a 33% da altura. Flores desfocadas atrás. Três caras em 1,9 s: olha para baixo, faz careta, olha para o lado.
- Acting: sem graça (medium) · olha para baixo, morde os dentes numa careta, desvia o olhar para o lado
- Camera / lighting: close-up; Frontal, na altura dos olhos.; Parada (deslocamento medido menor que 0,4 pixel).; backlit / background brighter than subject; key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- [AI assistant review] Rosto centralizado, olhos a 33% da altura. Flores desfocadas atrás.
- [AI assistant review] Parada (deslocamento medido menor que 0,4 pixel).

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 69%, film / TV footage 13%, AI-generated video 4% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.21, 102 colours, 11% flat blocks
  - Film / TV footage hints: the picture sits inside black bars (the usual film-recap layout), the source is 24/25fps (the frame rate of films and TV; AI video often uses it too). They only suggest a clip cut from a film or series; pixels cannot tell it from AI video or self-shot footage, an image reader has to confirm
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content
  - The picture sits inside black bars (box x13% y0% w73% h100%); picture statistics measured inside the box only

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#11 00:20.208–00:22.500 · 3D render + code / editor overlays (static sticker)</summary>

![shot_011](shots/shot_011.jpg)

**Visible on screen** (check against the frames)
- Picture: O estrago visto de cima. Sapatos à esquerda, restos no centro. Os pés entram pela esquerda e param.
- Framing / light: Close; De cima, perto de 50° (leitura).; centred; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); warm tone
- [AI assistant review] Sapatos à esquerda, restos no centro.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 67%, code / template render 16%, AI-generated video 6% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 39% flat colour blocks, 95% of pixels use only 54 colours, 38% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#12 00:22.500–00:28.542 · live action + code / editor overlays (subtitles, static graphics, static sticker); brings in real material (live footage)</summary>

![shot_012](shots/shot_012.jpg)

**Visible on screen** (check against the frames)
- Picture: Pose final e título. Corpo na horizontal, cerca de 90% da largura. Rosto no terço esquerdo, produto na frente. Assumiu a bagunça: posa com o garfo. Um brilho de estrela acende no produto.
- Acting: divertida (medium) · olha para a câmera, sorriso de canto
- Camera / lighting: Plano inteiro deitado; No nível do piso, em três quartos.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- Text track (text/middle): Imon
- Text track (subtitle/middle): BY SABRINA CARP / BY SABRINAGARPENTER / BY SABRINA GARPENTER / BY SABRINA CARPENTER
- Text track (text/middle): SwatTosth
- [AI assistant review] Corpo na horizontal, cerca de 90% da largura. Rosto no terço esquerdo, produto na frente.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 57%, 2D animation 22%, 3D render 8% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#13 00:28.542–00:30.000 · code / template render + code / editor overlays (static sticker)</summary>

![shot_013](shots/shot_013.jpg)

**Visible on screen** (check against the frames)
- Picture: Coração que fecha. Máscara de coração fecha em cima do produto, a 47% da largura e 70% da altura. O coração fecha rápido no começo e devagar no fim, em 20 quadros. Sobra a estrela e depois o creme.
- [AI assistant review] Máscara de coração fecha em cima do produto, a 47% da largura e 70% da altura.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Vira cor lisa: creme claro.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 83%, 3D render 11%, screen recording / screenshot 1% (fused_agent)
- ⚠️ Disputed: Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - 63% of adjacent frames are exact duplicates, only local elements move (typical of template / motion-graphics animation, or a hold with local motion)
  - Rendered texture: 82% flat colour blocks, 95% of pixels use only 3 colours, 91% axis-aligned edges
  - 98% of background pixels never change frame to frame while local elements move: 2D compositing / code-driven motion graphics
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

### Metadata clues

- Encoder: `Google`
- platform: YouTube

### Notes

- Deterministic forensics is reliable on motion, whole-frame pan/zoom, rendered texture and 24→30 fps conversion; telling live action from AI from 3D needs image reading (a VLM or an AI assistant's review), and a look at the frames yourself.
- Platform transcoding usually strips metadata; missing metadata proves nothing.
- The full data is in `breakdown.json`; the package for models starts at `VIDEO.md`.

---

Made with [REA-VIDEO](https://github.com/JuneYaooo/rea-video) · https://github.com/JuneYaooo/rea-video
