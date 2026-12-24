---
videomd: 1
name: disco
description: 'Comercial de disco de 30 s, com cara de TV antiga: poucos cenários, uma ideia visual por bloco e a lista do que se compra subindo na tela. Made with (inferred): live action 67% (7% of it to confirm), code / template render 22%, 3D render 11%'
source:
  file: disco.mp4
  sha256: 9e8457c33f7dcea2061dcb1a8b12b68974e311202f8e3709eddb485388041e4a
  duration: 30.1
  size: 640x480
  fps: 30.0
  aspect: '4:3'
shots: 17
tracks:
  transcript: video/transcript.vtt
lang: en
made_mix:
  live_action: 0.6655
  code_render: 0.2248
  cg_3d: 0.1096
confidence: 0.646
readers:
- tools
- agent
open_questions: 14
generator:
  name: rea-video
  version: 0.1.0
---

# disco.mp4

**Verdict** (inferred): Mixed production: live action 67% + code / template render 22% + 3D render 11%; overlays: text labels, static graphics, static sticker, subtitles, title (composited in code / an editor); real material used: live footage (20.0s); audio: voice + music 105.5BPM (to confirm, leaning stock library music); packaging: title ×2, text labels ×42, stickers / GIFs ×1
**What it says**: Comercial de disco de 30 s, com cara de TV antiga: poucos cenários, uma ideia visual por bloco e a lista do que se compra subindo na tela.
**Narrative**: #01 grab attention → #02 set the scene → #03-05 add information → #06-08 set the mood → #09-14 add information → #15 set the mood → #16 deliver the conclusion → #17 call to action
**Made with** (inferred, by duration): live action 67% (7% of it to confirm), code / template render 22%, 3D render 11%
**Remake**: 1 3D render shot → 1 generation unit, 1 MiniMax H3 / H3 Max call; dance 8 shots (15 s) → 4 motion-drive units; live action 11 shots → 2 scenes, 7 camera setups; code render / screen capture 5 shots → 1 code project (5 parts)
**Real material to collect**: 11 shots (67% of the duration), list in `video/remake.md`

## Next steps

- Remake: Capsule Cinema does the generation, assembly and checks. `rea-video remake <this dir>` hands over to it, does what can be done automatically and keeps the original elsewhere; `remake/status.md` says per shot what is left. Add incoming clips to `remake/mine.json` and run it again
- Code-rendered shots are best rebuilt in code by a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series), optionally on HyperFrames or Remotion, from the rhythm and key frames in `video/rhythm.md`; `rea-video code-remake <this dir>` only makes a quick draft for particles / data-visualisation pictures
- Dance / action shots are not generated from first / last frames: `rea-video drive <this dir>` writes caption-free drive clips cut at calm moments, and `--join` puts the generated segments back; routes and prompts under “Motion drive” in `video/remake.md`
- AI shots: prompts are in the generation units of `video/remake.md`; for automatic generation use Capsule Cinema: `scripts/remake_reference.py prepare <this dir>`, then `run <jobs.json> --dry-run` (paid: ask the user first)

## Open questions

- Shot #3 (4.0–5.2s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibra…
- Shot #4 (5.2–6.0s): live action at only 47% confidence, runner-up code / template render
- Shot #5 (6.0–6.3s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calibra…
- Shot #6 (6.3–8.3s): live action at only 58% confidence, runner-up code / template render
- Shot #7 (8.3–10.2s): Live action or AI, to confirm: the platform transcode erased the noise cues; this shot carries no 24fps-source duplicate frames, but the fi…
- Shot #8 (10.2–12.0s): live action at only 52% confidence, runner-up code / template render
- Shot #9 (12.0–12.5s): Tools say code / template render, the image review says live action; on the AI / live-action axis the fusion follows the tools (eval-calib…
- Shot #10 (12.5–13.1s): live action at only 47% confidence, runner-up code / template render
- 6 more, see the `flag` lines in `video/timeline.md`

## Map

Read this page first; for detail, open only the file you need. Each line is `path | ~tokens | what is in it · when to read it`; paths are relative to this directory.

```videomd-map
video/timeline.md | 1822 | Timeline: one line per shot · what a stretch says, which shots need review, how a shot was made
video/content.md | 618 | Content and structure · what it says, the narrative line, structure, the script
video/cast.md | 298 | Cast, scenes and props · reference images for characters, first-frame prompts
video/sound.md | 535 | Sound · voice, music, sound effects, beats and sources
video/rhythm.md | 536 | Rhythm and key frames · when cuts and transitions happen, shot lengths, the change curve, key frames of each shot
video/look.md | 1316 | Camera, lighting and editing · for filmed shots: framing, camera, lighting, kit
video/packaging.md | 1744 | Packaging · subtitles, styled text, stickers, picture-in-picture: timing and style
video/remake.md | 10861 | Remake plan · generation units, shoots, code builds, real material to collect, acting and emotion
video/transcript.vtt | 58 | Transcript: who says what, when · quoting speech, subtitles and voice-over
video/shots/*.md | 565 | Per-shot detail, tokens per file on average · checking one shot: what is seen, the inference and its basis, prompts, frames
breakdown.json | 104874 | Full raw data · for programs; a model rarely needs it
shots/ | - | contact sheet, first and last frame of each shot · checking by eye
storyboard.jpg | - | storyboard of the whole video · the whole video at a glance
stems/ | - | voice, music and effects stems · listening, remaking the sound
packaging/ | - | subtitle files, packaging timeline, sticker frames · remaking subtitles and packaging
frames/ | - | picture scenes: full-size frames, the drawn layer cut out and sampled, measurements · remaking rendered pictures
audio.png | - | waveform and beat chart · seeing the rhythm
```

## How to read

- One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
- `story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
- Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).
- What is “seen” can be checked against the frames; what is “inferred” is the tools' and image readers' judgement, with the basis in each shot file. When they disagree, trust the frames.
