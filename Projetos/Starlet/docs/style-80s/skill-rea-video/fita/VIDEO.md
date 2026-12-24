---
videomd: 1
name: fita
description: 'Comercial de 30 s que finge ser uma fita VHS proibida: fita, aparelho, TV ligando, aviso falso e promessas curtas sobre imagens difusas. Made with (inferred): live action 59%, code / template render 23%, 3D render 18%'
source:
  file: fita.mp4
  sha256: b9ac15877eaf12e79e596de0fd88b8ae1d2c8ae0cedc37b5189ee27873c5a13c
  duration: 30.03
  size: 640x360
  fps: 29.97
  aspect: '16:9'
shots: 19
tracks:
  transcript: video/transcript.vtt
lang: en
made_mix:
  live_action: 0.5878
  code_render: 0.2333
  cg_3d: 0.1789
confidence: 0.708
readers:
- tools
- agent
open_questions: 9
generator:
  name: rea-video
  version: 0.1.0
---

# fita.mp4

**Verdict** (inferred): Mixed production: live action 59% + code / template render 23% + 3D render 18%; overlays: text labels, static graphics, static sticker, subtitles, title (composited in code / an editor); real material used: live footage (17.7s); audio: voice + music 172.3BPM (to confirm, leaning stock library music) + 2 sound effects; packaging: title ×5, text labels ×10, stickers / GIFs ×2
**What it says**: Comercial de 30 s que finge ser uma fita VHS proibida: fita, aparelho, TV ligando, aviso falso e promessas curtas sobre imagens difusas.
**Narrative**: #01 grab attention → #02-04 set the scene → #05 turn → #06 add information → #07 set the mood → #08 add information → #09-10 set the mood → #11 show evidence → #12 set the mood → #13 show evidence → #14 set the mood → #15 show evidence → #16 set the mood → #17 show evidence → #18 deliver the conclusion → #19 call to action
**Made with** (inferred, by duration): live action 59%, code / template render 23%, 3D render 18%
**Remake**: 6 3D render shots → 4 generation units, 4 MiniMax H3 / H3 Max calls; live action 10 shots → 5 scenes, 8 camera setups; code render / screen capture 3 shots → 1 code project (3 parts)
**Real material to collect**: 10 shots (59% of the duration), list in `video/remake.md`

## Next steps

- Remake: Capsule Cinema does the generation, assembly and checks. `rea-video remake <this dir>` hands over to it, does what can be done automatically and keeps the original elsewhere; `remake/status.md` says per shot what is left. Add incoming clips to `remake/mine.json` and run it again
- Code-rendered shots are best rebuilt in code by a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series), optionally on HyperFrames or Remotion, from the rhythm and key frames in `video/rhythm.md`; `rea-video code-remake <this dir>` only makes a quick draft for particles / data-visualisation pictures
- AI shots: prompts are in the generation units of `video/remake.md`; for automatic generation use Capsule Cinema: `scripts/remake_reference.py prepare <this dir>`, then `run <jobs.json> --dry-run` (paid: ask the user first)

## Open questions

- Shot #4 (2.5–2.9s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check t…
- Shot #6 (3.8–6.5s): code / template render at only 47% confidence, runner-up AI-generated video
- Shot #7 (6.5–6.8s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check t…
- Shot #9 (10.1–10.3s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): check…
- Shot #16 (22.5–24.0s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): chec…
- Shot #17 (24.0–26.6s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): chec…
- Shot #19 (29.8–30.0s): Tools say 3D render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibrated): chec…
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separ…
- 1 more, see the `flag` lines in `video/timeline.md`

## Map

Read this page first; for detail, open only the file you need. Each line is `path | ~tokens | what is in it · when to read it`; paths are relative to this directory.

```videomd-map
video/timeline.md | 1803 | Timeline: one line per shot · what a stretch says, which shots need review, how a shot was made
video/content.md | 743 | Content and structure · what it says, the narrative line, structure, the script
video/cast.md | 325 | Cast, scenes and props · reference images for characters, first-frame prompts
video/sound.md | 761 | Sound · voice, music, sound effects, beats and sources
video/rhythm.md | 780 | Rhythm and key frames · when cuts and transitions happen, shot lengths, the change curve, key frames of each shot
video/look.md | 1245 | Camera, lighting and editing · for filmed shots: framing, camera, lighting, kit
video/packaging.md | 717 | Packaging · subtitles, styled text, stickers, picture-in-picture: timing and style
video/remake.md | 4923 | Remake plan · generation units, shoots, code builds, real material to collect, acting and emotion
video/transcript.vtt | 140 | Transcript: who says what, when · quoting speech, subtitles and voice-over
video/shots/*.md | 560 | Per-shot detail, tokens per file on average · checking one shot: what is seen, the inference and its basis, prompts, frames
breakdown.json | 94793 | Full raw data · for programs; a model rarely needs it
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
