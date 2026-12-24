# How this video was made: fita.mp4

**In one line**: Comercial de 30 s que finge ser uma fita VHS proibida: fita, aparelho, TV ligando, aviso falso e promessas curtas sobre imagens difusas.
**How it was made**: Mixed production: live action 59% + code / template render 23% + 3D render 18%

- 0:30 · horizontal 16:9 · 19 shots, 1.6s each on average
- Confidence 71%, based on: tool measurements + AI assistant reviewed 19 shots
- ⚠️ 9 points are uncertain, see “Open questions”

![storyboard](storyboard.jpg)

# Part one · Breakdown: how this video is built

## What makes it work

- **The hook**: De 0 a 2,9 s: cartão mudo, sala azul e três macros rápidos; o clique da fita aos 2,67 s e a batida no corte aos 2,94 s.
- 3,6 a 3,9 s: a TV liga em sete quadros, com azul, faixa cortada e imagem estourada.
- 6,8 a 10,1 s: paródia de aviso de locadora, parada por 98 quadros. A piada depende do tom sério.
- 11,5 a 12,1 s: fusão que entra na tela da TV.
- 12 a 26,6 s: uma frase curta por imagem, com fusões de 17 a 25 quadros.

## Production pipeline at a glance

| Stage | What this video uses | Remake approach |
|---|---|---|
| **Base picture** | live action 10 shots (59%), code / template render 3 shots (23%), 3D render 6 shots (18%); includes real material in 10 shots (59%) | filmed in 5 scenes; AI in 4 generations; screen recording / motion graphics in code |
| **Packaging** | title ×5: "Extreme Softne", "Gratuitous Moi", "Explicit Shine", "...for up to 9", "AllSoft"; text label ×10: "REDKEN", "Esplleit", "ARGAN-6 OIL", "REDKEN", "STHAVEWUENVO", "ULTA" …; Stickers / GIFs: etiqueta da loja que salta ×1, selo estrelado de 28 pontas que salta ×1; SFX hits on: cut ×1 | export `packaging/overlays.ass` for timeline alignment |
| **Sound** | voice（human recording）, music (172 BPM, to confirm), 2 sound effects | voice: record it yourself; music: find a track with the same tempo and mood; effects: add from a library at the listed times |

## Content and structure

**Narrative line**

Keep this line in a remake: same order, same job at each step, with the point refilled from your own cases, numbers and material, so it is more than a change of subject.

| Time | Shots | Job | What it says |
|---|---|---|---|
| 0.0–1.0s | #1 | grab attention | Nada se move. O silêncio chama atenção. |
| 1.0–2.9s | #2–#4 | set the scene | Ela segura a fita e olha para ela. → A mão gira a fita. O adesivo metálico muda de cor. → A mão empurra a fita para dentro. |
| 2.9–3.8s | #5 | turn | Sete quadros: imagem cortada, cinza, azul (3), cinza e uma imagem estourada em ciano. |
| 3.8–6.5s | #6 | add information | Quase parada. É a imagem dentro da TV. |
| 6.5–6.8s | #7 | set the mood | Chuvisco verde, um quadro azul, chuvisco, imagem cortada e tela escura. |
| 6.8–10.1s | #8 | add information | Parada por 98 quadros. No começo falha por 3 quadros. |
| 10.1–11.6s | #9, #10 | set the mood | A imagem velha fica impressa no chuvisco. → O cabelo balança em câmera lenta. |
| 11.6–15.2s | #11 | show evidence | A moldura some numa fusão: a câmera “entrou” na TV. |
| 15.2–16.9s | #12 | set the mood | Desliza a mão no cabelo e olha para a câmera. |
| 16.9–19.1s | #13 | show evidence | Quase parado. |
| 19.1–21.0s | #14 | set the mood | Os dedos entram no cabelo. |
| 21.0–22.5s | #15 | show evidence | O cabelo escorre. |
| 22.5–24.0s | #16 | set the mood | O cabelo voa, em câmera lenta. |
| 24.0–26.6s | #17 | show evidence | Quase parada. |
| 26.6–29.8s | #18 | deliver the conclusion | A etiqueta salta, o selo salta, a mão entra pela direita e pousa no pote. |
| 29.8–30.0s | #19 | call to action | No primeiro quadro, a imagem velha ainda aparece embaixo. |

**Script** (local speech recognition, unchecked; trust on-screen subtitles for names and homophones)

| Time | Who | Line | Delivery |
|---|---|---|---|
| 3.8–11.1s | Speaker 1 | [fala do anúncio] | measured: rate normal (2.7 words/s) |
| 12.0–14.8s | Speaker 2 | [fala do anúncio] | measured: rate normal (2.1 words/s), 0.9s pause before |
| 15.9–18.6s | Speaker 2 | [fala do anúncio] | measured: rate slow (1.8 words/s), 1.1s pause before |
| 19.8–22.3s | Speaker 2 | [fala do anúncio] | measured: rate normal (2.0 words/s), 1.1s pause before |
| 23.4–25.7s | Speaker 2 | [fala do anúncio] | measured: rate slow (1.3 words/s), 1.2s pause before |
| 26.7–28.0s | Speaker 2 | [fala do anúncio] | measured: rate normal (3.1 words/s), 1.0s pause before |
| 28.5–29.7s | Speaker 2 | [fala do anúncio] | measured: rate normal (2.4 words/s) |
- The “Who” column is filled from the voices separated by timbre; each one's own track is under “Sound”

## Shot list

| # | Frame | Time | What it says | Picture | Camera | Made with |
|---|---|---|---|---|---|---|
| 1 | ![#1](shots/shot_001_first.jpg) | 0:00.0 · 1.0s | grab attention: Nada se move. O silêncio chama atenção. | Cartão preto. Logotipo pequeno no centro (44% da largura). N… | static | code / template render |
| 2 | ![#2](shots/shot_002_first.jpg) | 0:01.0 · 0.9s | set the scene: Ela segura a fita e olha para ela. | Sala azul. Poltrona de lado, TV ao fundo, muito espaço vazio… | static | live action |
| 3 | ![#3](shots/shot_003_first.jpg) | 0:01.9 · 0.6s | set the scene: A mão gira a fita. O adesivo metálico muda de… | Fita na mão. A fita atravessa o quadro em diagonal. A mão gi… | smooth move | live action |
| 4 | ![#4](shots/shot_004_first.jpg) | 0:02.5 · 0.4s | set the scene: A mão empurra a fita para dentro. | Videocassete. Boca do aparelho no centro; botões em linha em… | static (subject moves) | 3D render |
| 5 | ![#5](shots/shot_005_first.jpg) | 0:02.9 · 0.9s | turn: Sete quadros: imagem cortada, cinza, azul (3), cinza e… | Busto com o controle. Rosto centralizado, olhos a 35% da alt… | static (subject moves) | live action |
| 6 | ![#6](shots/shot_006_first.jpg) | 0:03.8 · 2.7s | add information: Quase parada. É a imagem dentro da TV. | Produto na TV. Quatro embalagens em linha, x 21 a 78%. Nome … | static | code / template render |
| 7 | ![#7](shots/shot_007_first.jpg) | 0:06.5 · 0.3s | set the mood: Chuvisco verde, um quadro azul, chuvisco, imag… | Chuvisco. Só a TV. Chuvisco verde, um quadro azul, chuvisco,… | static | 3D render |
| 8 | ![#8](shots/shot_008_first.jpg) | 0:06.8 · 3.3s | add information: Parada por 98 quadros. No começo falha por … | Cartela de aviso. Duas colunas: selo grande à esquerda, text… | static | code / template render |
| 9 | ![#9](shots/shot_009_first.jpg) | 0:10.1 · 0.3s | set the mood: A imagem velha fica impressa no chuvisco. | Chuvisco com fantasma. Só a TV. A imagem velha fica impressa… | static | 3D render |
| 10 | ![#10](shots/shot_010_first.jpg) | 0:10.3 · 1.3s | set the mood: O cabelo balança em câmera lenta. | Cabelo na TV. O cabelo atravessa a tela. O cabelo balança em… | smooth move | live action |
| 11 | ![#11](shots/shot_011_first.jpg) | 0:11.6 · 3.6s | show evidence: A moldura some numa fusão: a câmera “entrou” … | Entra na TV. O cabelo enche tudo. A moldura some numa fusão:… | static (subject moves) | live action |
| 12 | ![#12](shots/shot_012_first.jpg) | 0:15.2 · 1.7s | set the mood: Desliza a mão no cabelo e olha para a câmera. | Rosto difuso. Rosto inclinado cerca de 25°, olhos no terço d… | smooth move | live action |
| 13 | ![#13](shots/shot_013_first.jpg) | 0:16.9 · 2.2s | show evidence: Quase parado. | Renda. Boca no alto, roupa de renda à esquerda, cabelo à dir… | static | live action |
| 14 | ![#14](shots/shot_014_first.jpg) | 0:19.1 · 1.9s | set the mood: Os dedos entram no cabelo. | Boca e mão. Boca no terço da direita, mão embaixo à esquerda… | smooth move | live action |
| 15 | ![#15](shots/shot_015_first.jpg) | 0:21.0 · 1.5s | show evidence: O cabelo escorre. | Cabelo e brilho. O cabelo enche tudo, em curvas. O cabelo es… | static | live action |
| 16 | ![#16](shots/shot_016_first.jpg) | 0:22.5 · 1.6s | set the mood: O cabelo voa, em câmera lenta. | Vento. Cabelo no ar, rosto embaixo, muito fundo escuro. O ca… | smooth move | 3D render |
| 17 | ![#17](shots/shot_017_first.jpg) | 0:24.0 · 2.6s | show evidence: Quase parada. | Boca e última frase. Boca à direita do centro; o texto desce… | static | 3D render |
| 18 | ![#18](shots/shot_018_first.jpg) | 0:26.6 · 3.2s | deliver the conclusion: A etiqueta salta, o selo salta, a mã… | Vitrine final. Quatro embalagens em linha, x 14 a 84%. Nome … | static | live action |
| 19 | ![#19](shots/shot_019_first.jpg) | 0:29.8 · 0.2s | call to action: No primeiro quadro, a imagem velha ainda apa… | Chuvisco final. Sem moldura: o chuvisco enche o quadro. No p… | smooth move | 3D render |

## Cast, scenes and props

- **Visual style**: Mistura de sala azul com luz lateral, macros difusos dourados e imagem de tubo com linhas, contorno claro e chuvisco verde.

| Id | Name | Kind | Look | Role | Voice | Shots |
|---|---|---|---|---|---|---|
| A | a artista | person | cabelo loiro comprido com ondas, roupa clara de cetim e renda | liga a fita e vira a própria propaganda | narração calma e próxima | #2, #5, #10–#17 |

- Character consistency: a artista appear across multiple shots; lock an anchor image first and feed it as reference in later shots

**Scenes**

| Scene | Where | When | Set / light | Shots |
|---|---|---|---|---|
| S1 | sala azul | noite | azul-petróleo, poltrona cromada, TV acesa ao fundo | #2, #5 |
| S2 | dentro da TV | sem hora | gabinete oliva, vidro abaulado | #5–#10 |
| S3 | fundo escuro desfocado | luz de estúdio | dourado sobre verde-oliva quase preto | #11–#17 |
| S4 | vitrine cinza | luz de estúdio | degradê escuro em cima, claro embaixo | #18 |

**Props / products / logos**

- fita VHS (shots #3, #4): rótulo que acende com a luz
- controle remoto (shots #5): aponta para quem assiste
- TV de tubo (shots #5–#10): moldura da imagem
- selo estrelado (shots #18): última piada

## Camera and lighting

- Framing: shot size Macro 32%, Primeiríssimo plano 20%, Produto 18%; camera angle Na altura do cabelo.; subject is the in-focus region (no face; shot size is an estimate)
- Camera: fixed camera (tripod / mount / on the desk) 69%, moving camera (gimbal / handheld pan) 31%; typical move pull-out
- Lighting: Lateral azul na sala, dura nos objetos, macia e difusa nos macros, degradê na vitrine. (image reading; pixel measurements in the fold below)
- Grade: natural (close to the original colours); normal saturation, normal contrast, normal blacks, overall warm
- Format: tabletop / object shoot (face as subject 17%, objects / hands as subject 75%, handheld 31%); image readers: Paródia de aviso de fita VHS seguida de comercial de beleza, 4:3, 30 s.

<details class="ref"><summary>Per-item measurements and image readings (22)</summary>

| Aspect | Item | Verdict | Sources |
|---|---|---|---|
| Framing | shot size | Macro | measured; agent review: Primeiríssimo plano |
| Framing | camera angle | Na altura do cabelo. | agent review |
| Framing | composition | O cabelo enche tudo. | agent review |
| Camera | camera support | Parada. | measured: mixed: fixed camera (tripod / mount / on the desk) 69%, moving camera (gimbal / handheld pan) 31%; agent review |
| Camera | lens | leitura pela perspectiva; não medido | agent review |
| Camera | speed | normal | agent review |
| Camera | set-ups / locations | Sala, macros de objeto, busto, tela de TV, macros difusos e vitrine; todas paradas. | agent review |
| Camera | likely gear | Lentes longas e macro nos difusos, com filtro de difusão. Leitura. | agent review |
| Lighting | location | interno, Verde-oliva quase preto #252825, muito desfocado. | agent review |
| Lighting | key light | Grande, da esquerda e de cima. | agent review |
| Lighting | soft / hard | soft light (wide lit-to-shadow ramp) | measured; agent review: Macia, com filtro de difusão: as luzes têm um véu em volta. |
| Lighting | fill | Médio: 0,5 ponto de diferença no rosto. | agent review |
| Lighting | rim / backlight | De trás, em fios de cabelo. | agent review |
| Lighting | catchlight | não dá para ler nesta resolução | agent review |
| Lighting | practicals | nenhuma à vista | agent review |
| Lighting | colour temperature | neutral (about 5000K) | measured; agent review: Quente. |
| Lighting | lighting set-up | Macro difuso | agent review |
| Lighting | overall lighting | Lateral azul na sala, dura nos objetos, macia e difusa nos macros, degradê na vitrine. | agent review |
| Grade | colour grade | natural (close to the original colours) | measured; agent review: Fita VHS dentro da TV: aviso de locadora, macros difusos e vitrine com selo. |
| Grade | overall grade | Azul-petróleo no começo, dourado nos macros, imagem de tubo na TV. | agent review |
| Editing | editing style | Troca de canal com chuvisco e faixa cortada, fusões de 17 a 25 quadros, cortes secos no começo e na vitrine. | agent review |
| Format | video format | Paródia de aviso de fita VHS seguida de comercial de beleza, 4:3, 30 s. | measured: tabletop / object shoot; agent review |

- Note: lighting ratio, soft / hard, colour temperature and shot size are measured on the subject's pixels (the face when there is one, otherwise the in-focus region, which is an estimate); platform transcodes crush the shadows, so hardness and fill read conservative; camera angle, light source, catchlight and rim light follow the image readers. Where measurement and readers disagree, both are listed.

</details>

## Packaging layer (subtitles / styled text / stickers / sound-effect hits)

- title ×5: "Extreme Softne", "Gratuitous Moi", "Explicit Shine", "...for up to 9", "AllSoft"
- text label ×10: "REDKEN", "Esplleit", "ARGAN-6 OIL", "REDKEN", "STHAVEWUENVO", "ULTA" …
- Stickers / GIFs: etiqueta da loja que salta ×1, selo estrelado de 28 pontas que salta ×1
- SFX hits on: cut ×1

<details class="ref"><summary>text timeline (15 rows)</summary>

| Time | Kind | Text | Style | In / out | SFX |
|---|---|---|---|---|---|
| 1.40–26.60s | text label | REDKEN | grey text, line height 6.1% (about 22px) | slide in / shrink out | — |
| 13.10–15.30s | title | Extreme Softness | yellow text, brown outline, keywords highlighted in yellow, line height 15.8% (about 57px) | slide in / hard out | — |
| 17.10–19.10s | title | Gratuitous Moisture | white text, grey box, keywords highlighted in white, line height 13.3% (about 48px) | hard in / slide out | — |
| 20.80–22.50s | title | Explicit Shine | brown text, grey outline, line height 12.8% (about 46px) | fade in / hard out | — |
| 22.50–22.60s | text label | Esplleit | grey text, line height 12.5% (about 45px) | hard in / hard out | — |
| 24.00–26.60s | title | ...for up to 96 hours* | white text, grey outline, line height 11.9% (about 43px) | pop / hard out | — |
| 25.00–28.00s | text label | ARGAN-6 OIL | brown text, bold, line height 2.5% (about 9px) | slide out | — |
| 26.70–29.80s | text label | REDKEN | grey text, line height 7.8% (about 28px) | hard in / hard out | — |
| 26.70–29.80s | text label | STHAVEWUENVO | grey text, black outline, line height 3.6% (about 13px) | hard in / hard out | — |
| 26.70–29.80s | title | AllSoft | yellow text, black outline, line height 15.0% (about 54px) | hard in / hard out | — |
| 26.70–29.60s | text label | REDKEN | brown text, bold, line height 3.2% (about 11px) | hard in | — |
| 27.00–29.80s | text label | ULTA | yellow text, yellow box, line height 5.8% (about 21px) | hard in / hard out | — |
| 27.00–29.80s | text label | SHOP ⏎ NOW | yellow text, bold, line height 3.8% (about 14px) | hard in / hard out | — |
| 28.50–29.80s | text label | TOO ⏎ TV | yellow text, line height 5.0% (about 18px) | hard in / hard out | — |
| 28.50–29.80s | text label | SOFT FOR | yellow text, line height 7.5% (about 27px) | hard in / hard out | — |

</details>

**Stickers / GIFs / picture-in-picture**

| Time | Kind | Position | Motion | Confidence | Crop |
|---|---|---|---|---|---|
| 26.70–29.80s | etiqueta da loja que salta | embaixo à esquerda | static | confirmed | — |
| 28.40–29.80s | selo estrelado de 28 pontas que salta | embaixo à direita | static | confirmed | — |

- Remake: styled version in `packaging/overlays.ass`; find matching stickers and GIFs in an asset library

## Sound

**Voice**

- Speakers: 2 voices told apart by timbre
  - Speaker 1: 7s (36%), 1 turns, first heard at 3.8s, pitch about 176Hz (gender unclear), `stems/voice_S1.wav`
  - Speaker 2: 13s (64%), 6 turns, first heard at 12.0s, pitch about 180Hz (gender unclear), `stems/voice_S2.wav`
  - Two people with similar voices may be merged, and one person changing tone may be split; listen to the tracks when the head count matters
- Source: human recording
- Remake: record it yourself: phone or lavalier mic close to the mouth, in a quiet room; rewrite the lines from the script table

**Music**

- Tempo: 172 BPM; F major; ending: cut off hard
- Source: to confirm
- Remake: The original track leans stock library music: search a library by BPM / mood / key for a similar track, or generate a royalty-free track in a similar style with AI

**Sound effects** (2)

| Sound | Listen | Type | Times used | At | On screen |
|---|---|---|---|---|---|
| F1 | [listen](sfx/sfx_01.wav) | pop | 1 | 0.1s | — |
| F2 | [listen](sfx/sfx_02.wav) | ding | 1 | 10.2s | cut |

- Remake: play each sound, find a similar one in your editor's library and place it at the times under “At”

**Listen to the tracks**

- voice: [stems/vocals.wav](stems/vocals.wav)
- Speaker 1: [stems/voice_S1.wav](stems/voice_S1.wav)
- Speaker 2: [stems/voice_S2.wav](stems/voice_S2.wav)
- music: [stems/music.wav](stems/music.wav)

<details class="ref"><summary>Sound measurements and evidence</summary>

![audio](audio.png)

- Loudness -18.4 dBFS, peak -2.4 dBFS
- sound runs across cuts, laid in post as one bed (background changes 4.5dB at cuts vs 4.3dB within shots)
- Voice on 23% of the duration, pitch about 175.0Hz
- Voice source: human recording (human recording 73%, TTS voice-over 20%, native dialogue from the AI video model 7%)
  - 59% of the picture is live footage: the voice is most likely location sound or a human voice-over
- tempo may also be 86.1/344.5 BPM; music on 75% of the duration (0.0–29.45s); section changes at 4.0s, 11.0s; 44% of cuts land on a beat (chance: about 30%)
- Music source: to confirm (stock library music 63%, well-known song 23%, AI-generated music 13%)
  - The music is a bed under the picture: in a regular video the bed usually comes from a stock library (prior)
  - The voice is speech / narration, not singing (sustained-pitch ratio 0.22): a regular "voice-over + music bed" video
  - The music is hard-cut at the end (still at full level when the video stops): typical of a trimmed existing track
  - Nothing about this track beyond the format prior and weak cues like the ending (no source heard, no platform music tag): source to confirm; an AI-generated bed cannot be told from a library bed here
  - How to confirm: Check the music tag on the original Douyin / Xiaohongshu / TikTok post: a song title → existing track; "original sound - @creator" → uploaded by the creator (for music videos, usually an AI song)
  - How to confirm: Run it through Shazam / ACRCloud or another song-ID service: a hit means an existing song

</details>

## Open questions

- Shot #4 (2.5–2.9s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #6 (3.8–6.5s): code / template render at only 47% confidence, runner-up AI-generated video
- Shot #7 (6.5–6.8s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #9 (10.1–10.3s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #16 (22.5–24.0s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #17 (24.0–26.6s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Shot #19 (29.8–30.0s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separated effects track and their types are estimated from the sound. Play the stems and each effect under “Sound” to check
- music source to confirm: most likely stock library music (63%); how to check is under “Sound”

# Part two · Remake plan

Planned for **MiniMax H3 / H3 Max**: ≤15 s per call, several shots per call, takes reference video (3 clips, ≤15 s in all), ≤9 reference images, first / last frame, native sound. Name another model and the split, lengths and prompts are redone for it.

## Remake it yourself: do it in this order

Copy the method and the rhythm, not the pictures: keep what each part does and fill it with your own content and material.

This is a tabletop / unboxing / product. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 16 steps as the original (narrative line under “Content and structure”)
2. **Shoot**: 5 scenes, shoot each scene in one go; mostly Macro, Na altura do cabelo.; light: three-quarter key + fill (standard set-up) — key from the front-side of the subject, fill light or bounce board on the other side lifting the shadows, key: LED + softbox from 45° high on one side of the desk; grade: natural (close to the original colours) (setups under “Shoot”)
3. **Generate**: 4 calls (5 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Voice**: the original is human recording; record it yourself or use TTS; 7 lines with their pace in the script table under “Sound”; delivery per “Acting and emotion”
6. **Edit**: follow the order and lengths in the shot list; the original has 19 shots at 1.6s each; 9 transitions under “Edit”
7. **Subtitles and styled text**: timing and style under “Packaging layer”
8. **Music**: find a track at the same tempo and mood (source: to confirm, about 172 BPM, F major)
9. **Sound effects**: 2; place similar ones from a library at the times under “Sound”
10. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

### Shoot

Shoot every shot of one scene before moving to the next; within a scene, shoot the wider sizes first and the close-ups last so the lighting is set only once. Leave about 1s of handle at both ends of every take.

**S1**: shots #2 (0.9s on screen); Sala azul. Poltrona de lado, TV ao fundo, muito espaço vazio. Ela segura a fita e olha para ela.
- Lighting: Sala azul
- Setup Plano geral · fixed camera (tripod / mount / on the desk) · static: shots #2, 0.9s on screen, shoot about 2.9s

**S2**: shots #3 (0.57s on screen); Fita na mão. A fita atravessa o quadro em diagonal. A mão gira a fita. O adesivo metálico muda de cor.
- Lighting: Luz dura no objeto
- Setup Macro · moving camera (gimbal / handheld pan) · push-in: shots #3, 0.57s on screen, shoot about 2.6s

**S3**: shots #5 (0.9s on screen); Busto com o controle. Rosto centralizado, olhos a 35% da altura. O controle vem para a frente da câmera. Aponta o controle para quem assiste e aperta. / A TV liga. A TV enche o quadro; a tela tem 85% da largura. Sete quadros: imagem cortada, cinza, azul (3), cinza e uma imagem estourada em ciano.
- Lighting: Busto escuro com pontos de brilho
- Setup extreme close-up · fixed camera (tripod / mount / on the desk) · static: shots #5, 0.9s on screen, shoot about 2.9s

**S4**: shots #10–#15 (12.11s on screen); Cabelo na TV. O cabelo atravessa a tela. O cabelo balança em câmera lenta.
- Lighting: A tela como fonte de luz
- Setup extreme close-up · fixed camera (tripod / mount / on the desk) · push-in: shots #13, 2.17s on screen, shoot about 4.2s
- Setup Tela de TV · moving camera (gimbal / handheld pan) · push-in: shots #10, 1.3s on screen, shoot about 3.3s
- Setup Macro · fixed camera (tripod / mount / on the desk) · pull-out/static: shots #11, #15, 5.04s on screen, shoot about 9.0s
- Setup Primeiríssimo plano · moving camera (gimbal / handheld pan) · pull-out/static: shots #12, #14, 3.6s on screen, shoot about 7.6s

**S5**: shots #18 (3.17s on screen); Vitrine final. Quatro embalagens em linha, x 14 a 84%. Nome no topo. A etiqueta salta, o selo salta, a mão entra pela direita e pousa no pote.
- Lighting: Vitrine em degradê
- Setup Produto · fixed camera (tripod / mount / on the desk) · static: shots #18, 3.17s on screen, shoot about 5.2s

### AI generation

**4 generations, 5 s in total**

> ⚠️ G1, G2, G3, G4: the prompts are the tool's drafts, already in MiniMax H3 / H3 Max's layout. Check them against the model's conventions and good prompts for similar shots, then put the finals into `remake/prompts.json` and have the agent check the format.

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #4 | 2.5–2.9s | generate 4s, trim to 0.4s | reference images |
| G2 | #7, #9 | 6.5–6.8s, 10.1–10.3s | generate 4s, trim to 0.5s | reference images |
| G3 | #16, #17 | 22.5–26.6s | generate 5s, trim to 4.2s | reference images |
| G4 | #19 | 29.8–30.0s | generate 4s, trim to 0.2s | reference images |

<details class="ref"><summary>Why it is split this way</summary>

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; the generated stretches have spoken lines: write them into the prompt in the model's format so the model speaks them with the picture, or record them separately and lip-sync afterwards; voice in the live-action stretches is recorded as before
- Packaging: the text label, title, sticker on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

</details>

<details><summary>Frames to make first (6)</summary>

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #4 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_004_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot004.png` |
| #7 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_007_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot007.png` |
| #9 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_009_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot009.png` |
| #16 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_016_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot016.png` |
| #17 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #16 (locks a artista look and outfit); `shots/shot_017_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot017.png` |
| #19 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_019_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot019.png` |

- **#4 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Horizontal 16:9. Macro, Frontal., camera pull-out. Videocassete. Boca do aparelho no centro; botões em linha embaixo. A mão empurra a fita para dentro
- **#7 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Horizontal 16:9. Tela de TV, Frontal. Chuvisco. Só a TV. Chuvisco verde, um quadro azul, chuvisco, imagem cortada e tela escura
- **#9 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Horizontal 16:9. Tela de TV, Frontal. Chuvisco com fantasma. Só a TV. A imagem velha fica impressa no chuvisco
- **#16 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Horizontal 16:9. Close, De lado., Cabelo no ar, rosto embaixo, muito fundo escuro. Vento. Cabelo no ar, rosto embaixo, muito fundo escuro. O cabelo voa, em câmera lenta
- **#17 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #16's anchor image: Horizontal 16:9. Na altura da boca., camera pull-out. Boca e última frase. Boca à direita do centro; o texto desce para a base (y 80 a 88%). Quase parada
- **#19 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Horizontal 16:9. medium close-up, subject in the lower middle of the frame, camera pan / track. Chuvisco final. Sem moldura: o chuvisco enche o quadro. No primeiro quadro, a imagem velha ainda aparece embaixo

</details>

<details><summary>G1 · shots #4 · 0.4s</summary>

- reference images: source frames of shots #4 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Horizontal 16:9; three-quarter key + fill, soft light, warm tones, background clearly blurred.
[Shot 1] Videocassete. Boca do aparelho no centro; botões em linha embaixo. A mão empurra a fita para dentro. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G2 · shots #7, #9 · 0.5s</summary>

- reference images: source frames of shots #7, #9 (subtitles erased)

- these shots are separated by inserts in the cut: generate them together and put the inserts back in the edit

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Horizontal 16:9; three-quarter key + fill, soft light, warm tones, background clearly blurred.
[Shot 1] Chuvisco. Só a TV. Chuvisco verde, um quadro azul, chuvisco, imagem cortada e tela escura. (composition: <Picture 1>)
[Shot 2] At 00:00.267, the camera cuts to: Chuvisco com fantasma. Só a TV. A imagem velha fica impressa no chuvisco. (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G3 · shots #16, #17 · 4.2s</summary>

- reference images: source frames of shots #16, #17 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Horizontal 16:9; three-quarter key + fill, soft light, warm tones, background clearly blurred.
[Shot 1] Vento. Cabelo no ar, rosto embaixo, muito fundo escuro. O cabelo voa, em câmera lenta. (composition: <Picture 1>)
[Shot 2] At 00:01.568, the camera cuts to: Boca e última frase. Boca à direita do centro; o texto desce para a base (y 80 a 88%). Quase parada. (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G4 · shots #19 · 0.2s</summary>

- reference images: source frames of shots #19 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Horizontal 16:9; three-quarter key + fill, soft light, warm tones, background clearly blurred.
[Shot 1] Chuvisco final. Sem moldura: o chuvisco enche o quadro. No primeiro quadro, a imagem velha ainda aparece embaixo. (composition: <Picture 1>)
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

- Part 1: shots #1 (0.0–1.0s)
- Part 2: shots #6 (3.8–6.5s)
- Part 3: shots #8 (6.8–10.1s)

Remake assets (all in the report folder; hand them over together with the data below to whoever writes the code, or to an LLM):
- `shots/shot_XXX_first.jpg` / `_last.jpg`: first / last frame of each shot at full size, for layout, type size and margins
- `shots/shot_XXX_strip.jpg`: key frames about every 0.5 s, to follow the animation
- `shots/shot_XXX_elements.jpg` and `_el_NN.jpg` / `_st_NN.jpg` / `_ly_NN.jpg`: full-size crop of every element once settled, numbered as in the motion timeline; redraw shapes from them, cut out icons, logos and illustrations that cannot be redrawn
- `packaging/overlays.ass`, `packaging/timeline.json`: timing, position and colour of the text

How to build the pictures (by the measured picture type):
- particles / point cloud: Three.js particle system (points sampled on the target shape, morph between shapes, bloom), rendered frame by frame with @remotion/three
- kinetic type: Word-by-word spring() entrances (offset + scale + opacity), highlight boxes on key words; match font, size and leading from the frame

Particle shots: what shape the particles form in each shot and how it moves decides whether the remake works; chapter cards, labels and counters go in an HTML layer on top. Build shot by shot from the table below, not one shared background.

| Shot | Time | Build | Picture | Camera | Colours | On-screen text |
|---|---|---|---|---|---|---|
| #1 | 0.0–1.0s | particles / point cloud | Cartão preto. Logotipo pequeno no centro (44% da largura). Nada se move. O silêncio chama atenção. | static | ground #000002 · #101215 #6d6c65 · drawn #e3decc #a4a18e #78746a #4d4947 | REDKEN / 5TH AVENUE NYC |
| #6 | 3.8–6.5s | kinetic type | Produto na TV. Quatro embalagens em linha, x 21 a 78%. Nome em cima. Quase parada. É a imagem dentro da TV. | static | ground #000002 · #767d78 #5b635f #333a2c #a2c5d6 · drawn #c0e6f1 #9dcbe0 #7b827a #f9cc85 | AllSoft / REDKEN |
| #8 | 6.8–10.1s | kinetic type | Cartela de aviso. Duas colunas: selo grande à esquerda, texto à direita. Parada por 98 quadros. No começo falha por 3 quadros. | static | ground #000002 · #986220 #4a462b #b6893d #706754 · drawn #89826e #efd27b #cda356 #7c633d | REDKEN |

**Picture scenes** (a new scene whenever what is drawn moves or changes shape as a whole inside a shot. `frames/` holds first / middle / last full-size frames per scene, `scene_XX_layer.png` the drawn layer of the middle frame (background and text removed, alpha by how strongly it stands out), `frames/points/scene_XX.json` samples of that layer, one `x y r g b a` per row with x, y in 0–1. Place particles, trace lines or redraw shapes from these instead of guessing from a description. `track` in `frames/scenes.json` follows the layer's centre and spread over time)

| Scene | Shot | Time | Ground | Background glow | Drawn colours | Pieces | Area (x0 y0 x1 y1) | Motion |
|---|---|---|---|---|---|---|---|---|
| scene_01 | #1 | 0.0–1.0s | #000000 | #3a3935, centre (0.49, 0.48), radius 0.14 | #e5e3cb #61605a #a5a498 | 15 | 0.34 0.42 0.67 0.57 | near still |
| scene_02 | #8 | 6.8–10.1s | #000000 | #b99648, centre (0.49, 0.51), radius 0.34 | #817a62 #f0db82 #c4a662 | 108 | 0.15 0.03 0.85 0.96 | near still |

Per-shot motion timeline (measured: positions in % of frame width / height, colours sampled once the element settles; read together with the key-frame strip)

<details class="ref"><summary>Motion #1 0.0–1.0s · 1 events</summary>

![#1 0.0–1.0s](shots/shot_001_strip.jpg)

- Ground #000002; other main colours #101215 #6d6c65; drawn layer #e3decc #a4a18e #78746a #4d4947
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#1 0.0–1.0s](shots/shot_001_elements.jpg)

1. 0.73–1.00s · middle (x 29%–71%, y 16%–84%) · changes, scales up, ease-in · #29363b · text “REDKEN / 5TH AVENUE NYC” · [crop](shots/shot_001_el_01.jpg)

</details>

<details class="ref"><summary>Motion #6 3.8–6.5s (wipe in) · 0 events</summary>

![#6 3.8–6.5s (wipe in)](shots/shot_006_strip.jpg)

- Ground #000002; other main colours #767d78 #5b635f #333a2c #a2c5d6; drawn layer #c0e6f1 #9dcbe0 #7b827a #f9cc85
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#6 3.8–6.5s (wipe in)](shots/shot_006_elements.jpg)

- S1. never moves: shape / text block · x 56%–60%, y 64%–68% · #ffe2b4 · [crop](shots/shot_006_st_01.jpg)
- S2. never moves: shape / text block · x 56%–64%, y 72%–76% · #bfd1b5 · [crop](shots/shot_006_st_02.jpg)

</details>

<details class="ref"><summary>Motion #8 6.8–10.1s · 1 events</summary>

![#8 6.8–10.1s](shots/shot_008_strip.jpg)

- Ground #000002; other main colours #986220 #4a462b #b6893d #706754; drawn layer #89826e #efd27b #cda356 #7c633d
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#8 6.8–10.1s](shots/shot_008_elements.jpg)

1. 6.87–6.94s · bottom (x 18%–84%, y 68%–96%) · changes, instant · #98621e · [crop](shots/shot_008_el_01.jpg)

</details>

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #2 | a artista | tranquila (light) | olha para a fita | reclinada na poltrona, uma perna cruzada | — | actor plays it |
| #5 | a artista | provocadora (light) ★key | encara a câmera, boca fechada | estica o braço e aponta o controle remoto | — | actor plays it |
| #11 | a artista | relaxada (light) ★key | olhos semicerrados | mão passa devagar pelo cabelo | — | actor plays it |

- **actor plays it**: Filmed: hand the face, movement and delivery to the actor as direction, and rehearse the pauses and tone against the original once

### Edit

- Cut in the order and lengths of the shot list
- Approach: Troca de canal com chuvisco e faixa cortada, fusões de 17 a 25 quadros, cortes secos no começo e na vitrine.
- Rhythm: 36.0 cuts per minute, 1.77s average live-action shot; 4 camera set-up(s) / location(s); 0 jump cut(s) and 3 punch-in(s) within the same set-up; inserts (screenshots / screen recordings / cards / stock) take 41%; 100% of cuts land in pauses of the speech (cutting on breaths); transitions cut×9, dissolve×7, wipe×2

**Transitions**

| Time | Into shot | Transition |
|---|---|---|
| 0.9–1.2s | #2 | wipe, opening from the centre, 0.3s |
| 3.6–3.9s | #6 | wipe, 0.2s |
| 11.5–12.0s | #11 | dissolve, 0.5s |
| 14.7–15.7s | #12 | dissolve, 1.0s |
| 16.8–17.1s | #13 | dissolve, 0.3s |
| 18.8–19.6s | #14 | dissolve, 0.8s |
| 20.7–21.3s | #15 | dissolve, 0.6s |
| 22.4–22.7s | #16 | dissolve, 0.3s |
| 23.6–24.4s | #17 | dissolve, 0.8s |

## Appendix

### Shot by shot

Each shot has two parts: what is visible on screen, and how the tools infer it was made (with the basis); remake prompts last. Folded by default.

<details class="ref"><summary>#1 00:00.000–00:01.034 · code / template render</summary>

![shot_001](shots/shot_001.jpg)

**Visible on screen** (check against the frames)
- Picture: Cartão preto. Logotipo pequeno no centro (44% da largura). Nada se move. O silêncio chama atenção.
- Text track (text in the picture/middle): REDKEN
- Text track (text in the picture/middle): 5TH AVENUE NYC
- [AI assistant review] Logotipo pequeno no centro (44% da largura).
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Preto levantado (14 de 255), nunca zero.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 90%, screen recording / screenshot 3%, 3D render 3% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - 77% of adjacent frames are exact duplicates, only local elements move (typical of template / motion-graphics animation, or a hold with local motion)
  - On a dark ground the lit part is almost all fine dots / thin lines (only 5% of lit pixels shade gently, 12 bright peaks per 100 lit pixels): particle / point-cloud / wireframe graphics, not a shaded photo, 3D surface or AI picture
  - Rendered texture: 89% flat colour blocks, 95% of pixels use only 2 colours, 43% axis-aligned edges
  - 99% of background pixels never change frame to frame while local elements move: 2D compositing / code-driven motion graphics
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#2 00:01.034–00:01.935 · live action + code / editor overlays (title, static graphics); brings in real material (live footage)</summary>

![shot_002](shots/shot_002.jpg)

**Visible on screen** (check against the frames)
- Picture: Sala azul. Poltrona de lado, TV ao fundo, muito espaço vazio. Ela segura a fita e olha para ela.
- Acting: tranquila (light) · olha para a fita
- Camera / lighting: Plano geral; Frontal, um pouco abaixo da altura dos olhos.; Parada.; night / low-light ambient, no dedicated fill; key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.2:1 (0.2 stops); soft light (almost no lit / shadow edge)
- Text track (title/top): REDKEN
- [AI assistant review] Poltrona de lado, TV ao fundo, muito espaço vazio.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 65%, 3D render 11%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 37% flat colour blocks, 95% of pixels use only 33 colours, 31% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#3 00:01.935–00:02.502 · live action + code / editor overlays (title, static graphics); brings in real material (live footage)</summary>

![shot_003](shots/shot_003.jpg)

**Visible on screen** (check against the frames)
- Picture: Fita na mão. A fita atravessa o quadro em diagonal. A mão gira a fita. O adesivo metálico muda de cor.
- Camera / lighting: Macro; Na altura do objeto.; Parada.; night / low-light ambient, no dedicated fill; key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.3:1 (0.4 stops); hard light (sharp shadow edge)
- Text track (text/middle): AllSoft
- Text track (text/middle): AllSoft
- Text track (title/top): REDKEN / AVENSE
- [AI assistant review] A fita atravessa o quadro em diagonal.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] O rótulo acende em laranja quando pega a luz e apaga quando gira.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 68%, 3D render 9%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 60% flat colour blocks, 95% of pixels use only 55 colours, 17% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#4 00:02.502–00:02.936 · 3D render + code / editor overlays (text labels, title, static graphics)</summary>

![shot_004](shots/shot_004.jpg)

**Visible on screen** (check against the frames)
- Picture: Videocassete. Boca do aparelho no centro; botões em linha embaixo. A mão empurra a fita para dentro.
- Framing / light: Macro; Frontal.; centred; camera pull-out; key light frame right, three-quarter front; hard light (sharp shadow edge); neutral tone
- Text track (text/middle): cAllSoft
- Text track (title/top): REDKEN
- [AI assistant review] Boca do aparelho no centro; botões em linha embaixo.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Quase tudo preto; um risco de luz no metal.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 67%, code / template render 24%, AI-generated video 2% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 48% flat colour blocks, 95% of pixels use only 32 colours, 65% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#5 00:02.936–00:03.837 · live action + code / editor overlays (title, static graphics); brings in real material (live footage)</summary>

![shot_005](shots/shot_005.jpg)

**Visible on screen** (check against the frames)
- Picture: Busto com o controle. Rosto centralizado, olhos a 35% da altura. O controle vem para a frente da câmera. Aponta o controle para quem assiste e aperta. / A TV liga. A TV enche o quadro; a tela tem 85% da largura. Sete quadros: imagem cortada, cinza, azul (3), cinza e uma imagem estourada em ciano.
- Acting: provocadora (light) · encara a câmera, boca fechada
- Camera / lighting: extreme close-up; Frontal, na altura dos olhos.; Parada.; night / low-light ambient, no dedicated fill; key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.2:1 (0.2 stops); soft light (almost no lit / shadow edge)
- Text track (title/top): REDKEN
- [AI assistant review] Rosto centralizado, olhos a 35% da altura. O controle vem para a frente da câmera.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] This shot looks like several cuts merged; suggest splitting at 00:03.640 (live action→live action): Busto com o controle + A TV liga: são dois planos, separados por corte seco.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 73%, 3D render 6%, film / TV footage 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - A face covers 12% of the frame and appears in 50% of sampled frames: a close-up of a person, flat colour blocks mostly come from walls / clothing, rendered-texture cues down-weighted
  - Photographic texture: noise σ=0.08, 44 colours, 39% flat blocks
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#6 00:03.837–00:06.540 · code / template render</summary>

![shot_006](shots/shot_006.jpg)

**Visible on screen** (check against the frames)
- Picture: Produto na TV. Quatro embalagens em linha, x 21 a 78%. Nome em cima. Quase parada. É a imagem dentro da TV.
- Text track (text in the picture/middle): AllSoft
- Text track (text in the picture/top): REDKEN / STH ATENGE
- [AI assistant review] Quatro embalagens em linha, x 21 a 78%. Nome em cima.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 47%, AI-generated video 20%, static hold 13% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - 99% of adjacent frames are exact duplicates, only local elements move (typical of template / motion-graphics animation, or a hold with local motion)
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#7 00:06.540–00:06.807 · 3D render + code / editor overlays (title, static graphics)</summary>

![shot_007](shots/shot_007.jpg)

**Visible on screen** (check against the frames)
- Picture: Chuvisco. Só a TV. Chuvisco verde, um quadro azul, chuvisco, imagem cortada e tela escura.
- Framing / light: Tela de TV; Frontal.; centred; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); neutral tone
- Text track (title/top): REDKEN
- [AI assistant review] Só a TV.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 63%, code / template render 22%, AI-generated video 6% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 26% flat colour blocks, 95% of pixels use only 27 colours, 85% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#8 00:06.807–00:10.077 · code / template render</summary>

![shot_008](shots/shot_008.jpg)

**Visible on screen** (check against the frames)
- Picture: Cartela de aviso. Duas colunas: selo grande à esquerda, texto à direita. Parada por 98 quadros. No começo falha por 3 quadros.
- Text track (text in the picture/middle): CERTIFIED / WARNING / THE REDKEN ALL SOFT FOOTAGE YOU ARE ABOU
- Text track (text in the picture/middle): SC / TO WITNESS HAS BEEN CERTIFIED SC:SOFT CO / BY THE REDKEN SOCIETY FOR SAFER SOFTNESS / VIEWER HYDRATION IS ADVISED.
- Text track (text in the picture/middle): SOFT CORE / REDKEN
- Text track (text in the picture/top): REDKEN / STH AYENSENYD
- [AI assistant review] Duas colunas: selo grande à esquerda, texto à direita.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 76%, 3D render 15%, AI-generated video 3% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - 98% of adjacent frames are exact duplicates, only local elements move (typical of template / motion-graphics animation, or a hold with local motion)
  - Rendered texture: 57% flat colour blocks, 95% of pixels use only 48 colours, 56% axis-aligned edges
  - 95% of background pixels never change frame to frame while local elements move: 2D compositing / code-driven motion graphics
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#9 00:10.077–00:10.344 · 3D render + code / editor overlays (title, static graphics)</summary>

![shot_009](shots/shot_009.jpg)

**Visible on screen** (check against the frames)
- Picture: Chuvisco com fantasma. Só a TV. A imagem velha fica impressa no chuvisco.
- Framing / light: Tela de TV; Frontal.; centred; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); neutral tone
- Text track (title/top): REDKEN
- [AI assistant review] Só a TV.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 64%, code / template render 22%, AI-generated video 5% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 26% flat colour blocks, 95% of pixels use only 20 colours, 86% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#10 00:10.344–00:11.645 · live action + code / editor overlays (title, static graphics); brings in real material (live footage)</summary>

![shot_010](shots/shot_010.jpg)

**Visible on screen** (check against the frames)
- Picture: Cabelo na TV. O cabelo atravessa a tela. O cabelo balança em câmera lenta.
- Camera / lighting: Tela de TV; Frontal.; Parada. A TV não sai do lugar.
- Text track (title/top): REDKEN
- [AI assistant review] O cabelo atravessa a tela.
- [AI assistant review] Parada. A TV não sai do lugar.
- [AI assistant review] Linhas horizontais bem visíveis.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 66%, film / TV footage 13%, 3D render 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.31, 103 colours, 1% flat blocks
  - Film / TV footage hints: the picture sits inside black bars (the usual film-recap layout). They only suggest a clip cut from a film or series; pixels cannot tell it from AI video or self-shot footage, an image reader has to confirm
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content
  - The picture sits inside black bars (box x13% y0% w75% h100%); picture statistics measured inside the box only

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#11 00:11.645–00:15.215 · live action + code / editor overlays (text labels, title); brings in real material (live footage)</summary>

![shot_011](shots/shot_011.jpg)

**Visible on screen** (check against the frames)
- Picture: Entra na TV. O cabelo enche tudo. A moldura some numa fusão: a câmera “entrou” na TV.
- Acting: relaxada (light) · olhos semicerrados
- Camera / lighting: Macro; Na altura do cabelo.; Parada; o assunto passa.; three-quarter key + fill (standard set-up); key light frame right, three-quarter front; lighting ratio about 1.6:1 (0.7 stops); soft light (wide lit-to-shadow ramp)
- Text track (text/middle): Extreme Softness
- Text track (title/top): REDKEN
- [AI assistant review] O cabelo enche tudo.
- [AI assistant review] Parada; o assunto passa.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 63%, 3D render 11%, 2D animation 6% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 26% flat colour blocks, 95% of pixels use only 25 colours, 48% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#12 00:15.215–00:16.950 · live action + code / editor overlays (title, static graphics); brings in real material (live footage)</summary>

![shot_012](shots/shot_012.jpg)

**Visible on screen** (check against the frames)
- Picture: Rosto difuso. Rosto inclinado cerca de 25°, olhos no terço de cima. Desliza a mão no cabelo e olha para a câmera.
- Camera / lighting: Primeiríssimo plano; Na altura dos olhos.; Parada.; three-quarter key + fill (standard set-up); key light frame right, three-quarter front; lighting ratio about 1.7:1 (0.7 stops); soft light (wide lit-to-shadow ramp)
- Text track (title/top): REDKEN
- [AI assistant review] Rosto inclinado cerca de 25°, olhos no terço de cima.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 65%, 3D render 11%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 25% flat colour blocks, 95% of pixels use only 38 colours, 66% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#13 00:16.950–00:19.119 · live action + code / editor overlays (subtitles, title); brings in real material (live footage)</summary>

![shot_013](shots/shot_013.jpg)

**Visible on screen** (check against the frames)
- Picture: Renda. Boca no alto, roupa de renda à esquerda, cabelo à direita. Quase parado.
- Camera / lighting: extreme close-up; Na altura do ombro.; Parada.; three-quarter key + fill (standard set-up); key light frame right, three-quarter front; lighting ratio about 1.5:1 (0.5 stops); medium-soft
- Text track (subtitle/middle): Gratuitous Moisture / Grattitous Moisture
- Text track (title/top): REDKEN
- [AI assistant review] Boca no alto, roupa de renda à esquerda, cabelo à direita.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] É o macro mais claro (branco em 215).

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 74%, film / TV footage 5%, 3D render 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - A face covers 29% of the frame and appears in 67% of sampled frames: a close-up of a person, flat colour blocks mostly come from walls / clothing, rendered-texture cues down-weighted
  - Photographic texture: noise σ=0.18, 67 colours, 24% flat blocks
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content
  - 67% of sampled frames show a frontal face on a fixed camera, voice on the audio track

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#14 00:19.119–00:20.988 · live action + code / editor overlays (title, static graphics); brings in real material (live footage)</summary>

![shot_014](shots/shot_014.jpg)

**Visible on screen** (check against the frames)
- Picture: Boca e mão. Boca no terço da direita, mão embaixo à esquerda. Os dedos entram no cabelo.
- Camera / lighting: Primeiríssimo plano; Na altura da boca.; Parada.; backlit / background brighter than subject; key light frame right, three-quarter front; lighting ratio about 1.4:1 (0.5 stops); medium-soft
- Text track (title/top): REDKEN
- Motion beats within the shot: 19.72s
- [AI assistant review] Boca no terço da direita, mão embaixo à esquerda.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Fios de luz na borda do cabelo.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 64%, 3D render 11%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 27% flat colour blocks, 95% of pixels use only 43 colours, 45% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#15 00:20.988–00:22.456 · live action + code / editor overlays (text labels, title); brings in real material (live footage)</summary>

![shot_015](shots/shot_015.jpg)

**Visible on screen** (check against the frames)
- Picture: Cabelo e brilho. O cabelo enche tudo, em curvas. O cabelo escorre.
- Camera / lighting: Macro; Na altura do cabelo.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- Text track (text/middle): Explicit Shine
- Text track (title/top): REDKEN
- [AI assistant review] O cabelo enche tudo, em curvas.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 65%, 3D render 11%, 2D animation 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 24% flat colour blocks, 95% of pixels use only 25 colours, 43% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#16 00:22.456–00:24.024 · 3D render + code / editor overlays (text labels, title)</summary>

![shot_016](shots/shot_016.jpg)

**Visible on screen** (check against the frames)
- Picture: Vento. Cabelo no ar, rosto embaixo, muito fundo escuro. O cabelo voa, em câmera lenta.
- Framing / light: Close; De lado.; centred; key light frame left, three-quarter front; medium-soft; neutral tone
- Text track (text/bottom): ..for up to 96 hours*
- Text track (text/middle): Esplleit
- Text track (title/top): REDKEN
- [AI assistant review] Cabelo no ar, rosto embaixo, muito fundo escuro.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Luz de cima e de trás; o fundo é o mais escuro dos macros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 70%, code / template render 20%, AI-generated video 4% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 33% flat colour blocks, 95% of pixels use only 24 colours, 63% axis-aligned edges
  - Duplicate frames follow a 25→30? pattern (10%, period 5): a 24/25fps source transcoded up, typical of AI-generated video, 3D / animation renders or cinema footage

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#17 00:24.024–00:26.627 · 3D render + code / editor overlays (subtitles, title)</summary>

![shot_017](shots/shot_017.jpg)

**Visible on screen** (check against the frames)
- Picture: Boca e última frase. Boca à direita do centro; o texto desce para a base (y 80 a 88%). Quase parada.
- Framing / light: Primeiríssimo plano; Na altura da boca.; centred; camera pull-out; key light frame right, three-quarter front; soft light (wide lit-to-shadow ramp); warm tone
- Text track (subtitle/bottom): ...for up to 96 hours* / ...jor up to 96 hours*
- Text track (subtitle/bottom): ARGAN-6 O / ARGAN-6 OIL
- Text track (title/top): REDKEN
- [AI assistant review] Boca à direita do centro; o texto desce para a base (y 80 a 88%).
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 60%, code / template render 17%, AI-generated video 16% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 24% flat colour blocks, 95% of pixels use only 40 colours, 39% axis-aligned edges
  - Duplicate frames follow a 24→30 pattern (14%, period 5): a 24/25fps source transcoded up, typical of AI-generated video, 3D / animation renders or cinema footage

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#18 00:26.627–00:29.796 · live action + code / editor overlays (subtitles, title, static sticker); brings in real material (live footage)</summary>

![shot_018](shots/shot_018.jpg)

**Visible on screen** (check against the frames)
- Picture: Vitrine final. Quatro embalagens em linha, x 14 a 84%. Nome no topo. A etiqueta salta, o selo salta, a mão entra pela direita e pousa no pote.
- Camera / lighting: Produto; Frontal, um pouco de cima.; Parada.; soft frontal light (flat light); key light frontal (from the camera side; both sides of the subject about equally bright); lighting ratio about 1.1:1 (0.1 stops); soft light (almost no lit / shadow edge)
- Text track (subtitle/bottom): (ULTA / SHOP / NOW / ULTA
- Text track (text/bottom): TOO
- Text track (subtitle/middle): EDKE / REDKEN
- Text track (title/top): REDKEN / STHAVEWUENVO / STHAVENUE NYO / STNAVEWUENYO
- [AI assistant review] Quatro embalagens em linha, x 14 a 84%. Nome no topo.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: live action 65%, film / TV footage 13%, 3D render 5% (fused_agent)
- Material: the user's real material: live footage
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.11, 131 colours, 12% flat blocks
  - Film / TV footage hints: the picture sits inside black bars (the usual film-recap layout). They only suggest a clip cut from a film or series; pixels cannot tell it from AI video or self-shot footage, an image reader has to confirm
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content
  - The picture sits inside black bars (box x12% y0% w75% h100%); picture statistics measured inside the box only

- Remake: Source is live action: reshoot per the shooting plan (shot size / camera setup / lighting); it can also be remade with AI instead; real material the user must supply: live footage (whole frame)

</details>

<details class="ref"><summary>#19 00:29.796–00:30.030 · 3D render + code / editor overlays (static graphics)</summary>

![shot_019](shots/shot_019.jpg)

**Visible on screen** (check against the frames)
- Picture: Chuvisco final. Sem moldura: o chuvisco enche o quadro. No primeiro quadro, a imagem velha ainda aparece embaixo.
- Framing / light: medium close-up; centred; camera pan / track; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); neutral tone
- [AI assistant review] Sem moldura: o chuvisco enche o quadro.
- [AI assistant review] Câmera parada: o fundo não se desloca entre os quadros.
- [AI assistant review] Verde-escuro.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 62%, code / template render 21%, AI-generated video 6% (fused_agent)
- ⚠️ Disputed: Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check the frames to see whether the review's evidence is really visible
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 24% flat colour blocks, 95% of pixels use only 6 colours, 88% axis-aligned edges
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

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
