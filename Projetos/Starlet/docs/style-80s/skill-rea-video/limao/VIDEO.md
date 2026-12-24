---
videomd: 1
name: limao
description: 'Comercial de cozinha de 30 s com história completa: receita, tropeço, reação e pose final, num cenário inteiro amarelo. Made with (inferred): live action 59%, 3D render 23%, code / template render 17%'
source:
  file: limao.mp4
  sha256: 8a72aa1d54fe53b27e1b04ae267e4e32bc237d4f3738132d51add8f3a14c0080
  duration: 30.0
  size: 640x360
  fps: 24.0
  aspect: '16:9'
shots: 13
lang: en
made_mix:
  live_action: 0.5931
  cg_3d: 0.2347
  code_render: 0.1722
confidence: 0.677
readers:
- tools
- agent
open_questions: 9
generator:
  name: rea-video
  version: 0.1.0
---

# limao.mp4

**Verdict** (inferred): Mixed production: live action 59% + 3D render 23% + code / template render 17%; overlays: text labels, static graphics, static sticker, subtitles (composited in code / an editor); real material used: live footage (17.8s); audio: music 107.7BPM (to confirm, leaning stock library music) + 2 sound effects; packaging: title ×3, text labels ×1, stickers / GIFs ×3, 1 sound effects land on text / sticker pops
**What it says**: Comercial de cozinha de 30 s com história completa: receita, tropeço, reação e pose final, num cenário inteiro amarelo.
**Narrative**: #01 grab attention → #02 turn → #03-04 set the scene → #05 add information → #06 set the scene → #07-09 turn → #10-11 set the mood → #12 deliver the conclusion → #13 call to action
**Made with** (inferred, by duration): live action 59%, 3D render 23%, code / template render 17%
**Remake**: 4 3D render shots → 2 generation units, 2 MiniMax H3 / H3 Max calls; live action 7 shots → 2 scenes, 6 camera setups; code render / screen capture 2 shots → 1 code project (2 parts)
**Real material to collect**: 7 shots (59% of the duration), list in `video/remake.md`

## Next steps

- Remake: Capsule Cinema does the generation, assembly and checks. `rea-video remake <this dir>` hands over to it, does what can be done automatically and keeps the original elsewhere; `remake/status.md` says per shot what is left. Add incoming clips to `remake/mine.json` and run it again
- Code-rendered shots are best rebuilt in code by a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series), optionally on HyperFrames or Remotion, from the rhythm and key frames in `video/rhythm.md`; `rea-video code-remake <this dir>` only makes a quick draft for particles / data-visualisation pictures
- AI shots: prompts are in the generation units of `video/remake.md`; for automatic generation use Capsule Cinema: `scripts/remake_reference.py prepare <this dir>`, then `run <jobs.json> --dry-run` (paid: ask the user first)

## Open questions

- Shot #1 (0.0–3.7s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibra…
- Shot #7 (13.6–14.8s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check…
- Shot #8 (14.8–16.6s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check…
- Shot #9 (16.6–18.3s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check…
- Shot #11 (20.2–22.5s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): chec…
- Shot #12 (22.5–28.5s): live action at only 60% confidence, runner-up 2D animation
- Shot #13 (28.5–30.0s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-cali…
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separ…
- 1 more, see the `flag` lines in `video/timeline.md`

## Map

Read this page first; for detail, open only the file you need. Each line is `path | ~tokens | what is in it · when to read it`; paths are relative to this directory.

```videomd-map
video/timeline.md | 1388 | Timeline: one line per shot · what a stretch says, which shots need review, how a shot was made
video/content.md | 425 | Content and structure · what it says, the narrative line, structure, the script
video/cast.md | 324 | Cast, scenes and props · reference images for characters, first-frame prompts
video/sound.md | 656 | Sound · voice, music, sound effects, beats and sources
video/rhythm.md | 569 | Rhythm and key frames · when cuts and transitions happen, shot lengths, the change curve, key frames of each shot
video/look.md | 1204 | Camera, lighting and editing · for filmed shots: framing, camera, lighting, kit
video/packaging.md | 457 | Packaging · subtitles, styled text, stickers, picture-in-picture: timing and style
video/remake.md | 4080 | Remake plan · generation units, shoots, code builds, real material to collect, acting and emotion
video/shots/*.md | 609 | Per-shot detail, tokens per file on average · checking one shot: what is seen, the inference and its basis, prompts, frames
breakdown.json | 60303 | Full raw data · for programs; a model rarely needs it
shots/ | - | contact sheet, first and last frame of each shot · checking by eye
storyboard.jpg | - | storyboard of the whole video · the whole video at a glance
stems/ | - | voice, music and effects stems · listening, remaking the sound
sfx/ | - | a clip of each sound effect · finding matching effects
packaging/ | - | subtitle files, packaging timeline, sticker frames · remaking subtitles and packaging
frames/ | - | picture scenes: full-size frames, the drawn layer cut out and sampled, measurements · remaking rendered pictures
audio.png | - | waveform and beat chart · seeing the rhythm
```

## How to read

- One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
- `story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
- Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).
- What is “seen” can be checked against the frames; what is “inferred” is the tools' and image readers' judgement, with the basis in each shot file. When they disagree, trust the frames.
