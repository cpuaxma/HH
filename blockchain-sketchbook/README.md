# Blockchain, like you're 10: sketchbook explainer (9:16)

A 39.9-second vertical video (1080×1920, 30 fps) that explains blockchain in Modern Standard Arabic, drawn in a sketchbook style. Pencil lines draw on stroke by stroke, marker and watercolour fills bleed in slightly off the lines, outlines boil at 12 fps, and two doodle kids, Sami and Lina, act it out. There is no music and no voiceover. The sound is synthesized SFX only, placed at the exact moment each visual happens.

Output: `out/blockchain_like_im_10_sketchbook.mp4` (H.264 High, yuv420p, CRF 16 + AAC 192k stereo, 48 kHz).

## Run it

Requirements: Node 18+, ffmpeg on your PATH, Playwright with Chromium.

```bash
cd blockchain-sketchbook
npm install                        # installs Playwright (skip if it is already installed globally)
npx playwright install chromium    # only if Chromium is not installed yet
node build.js 4                    # 4 = parallel render workers (use your CPU core count)
```

That one command:

1. **renders** `index.html` frame by frame in headless Chromium (`tools/render-frames.js`). Every frame is produced by `seek(t)`, so the output never depends on real-time playback and no frames are dropped. Workers render separate frame ranges into H.264 segments, which are then joined without re-encoding. The timeline's sound cues go to `build/cues.json`.
2. **synthesizes and mixes the audio** (`tools/sfx.js`). Each cue is generated in code as its own WAV and then mixed with ffmpeg (`adelay` + `amix`, a gentle compressor and a limiter).
3. **muxes** the video and audio into `out/blockchain_like_im_10_sketchbook.mp4`.

It takes about 6 minutes with 4 workers. Rendering is fully offline: the renderer blocks every non-`file:` request, and fonts and GSAP are bundled.

**Preview in a browser:** open `index.html` to watch a live loop without sound. Add `?t=27.5` to the URL to freeze one frame, which is useful when you retime something.

## Project layout

| Path | What it is |
|---|---|
| `index.html` | Stage, CSS, caption card, `@font-face` (local fonts), boot |
| `src/kit.js` | Drawing toolkit: hand-drawn shapes, draw-on/bleed-in parts, sparkles, bursts, monoline lettering, tape, coffee rings |
| `src/chars.js` | Rigged doodle characters (Sami, Lina, classmates, the sneaky kid, the teacher) and the pencil hand |
| `src/engine.js` | Sheets (notebook pages), cameras, captions, paper shake, line boil, `seek()` |
| `src/scenes.js` | The storyboard: every visual beat and its `sfx()` cue, side by side |
| `tools/render-frames.js` | Playwright → ffmpeg frame renderer |
| `tools/sfx.js` | SFX synthesizers + ffmpeg mixer |
| `build.js` | One-command build |
| `vendor/gsap.min.js` | GSAP 3.15.1 (bundled) |
| `fonts/` | Cairo (captions), Reem Kufi (stamp and title lettering), Permanent Marker ("Miran Gold"), with their licences |
| `miran_gold_logo.png` | The Miran Gold logo, shown in the outro unaltered |

## Storyboard

| Time | Beat | Transition / SFX |
|---|---|---|
| 0–4 s | Hook: the hand draws a confused Lina, a phone reading BLOCKCHAIN and a wobbling "?". The pencil-scribbled stamp «كأن عمرك 10 سنوات» slams down | pencil scratch, pops, **stamp thump** + paper shake → camera zooms into the school doodle (whoosh) |
| 4–10 s | Classroom draws itself; the hand draws one big notebook, which multiplies onto all 18 desks | scratch, a ripple of pops |
| 10–17 s | Camera slides back; Sami and Lina jump in; the shiny card arcs from Sami to Lina; every pencil writes the same line in a ripple; a slip shows "Sami → Lina" and check marks pop on every desk | whoosh, catch pop, scratch ripple → zoom into one notebook page |
| 17–24 s | The page fills, flips and snaps onto page 1; more pages lock on; the camera pulls back to a glowing winding chain; "BLOCKCHAIN" writes itself | glue squish + **magnet click** per page, sparkle → **page flip** |
| 24–31 s | A sneaky kid with a red pencil rubs out a line; every other notebook glows red, a big red X is scribbled over his page, the hand shoos him away, and the honest line comes back | eraser rub, **error buzzer**, scratches, whoosh → **pencil-swipe wipe** |
| 31–34 s | The teacher doodle is crossed out and walks off; the kids hold up their notebooks together; a mint check draws itself | **success chime** |
| 34–36 s | The notebook cover slams shut; «هذا هو البلوكتشين... بكل بساطة!» is hand-lettered onto its label | thump, scratch |
| 36–39.9 s | The cover opens onto a fresh page; the Miran Gold logo lands, ringed by a gold marker circle and sparkles; "Miran Gold", the Telegram CTA card, a paper plane and an arrow pointing up to the bio. Everything settles by 38.4 s, so the final frame holds for 1.5 s | paper flip, stamp thump, sparkle chime, soft whoosh |

## Notes

- **Logo:** `miran_gold_logo.png` is a byte-identical copy of the Miran Gold logo already used in this repository's other reels (`miran-gold-*/public/logo.png`), because no separate file was supplied. It is shown as an `<img>` and only scaled uniformly. It sits outside the line-boil filter and is never redrawn, recoloured or tinted. To use a different file, replace `miran_gold_logo.png` and rebuild.
- **Captions:** all on-screen Arabic text is set right-to-left in Cairo 800, word by word, with a marker highlight. Key phrases keep their highlight, in red for danger and mint for success. Digits are English (`10`, `#1`…). "Miran Gold" appears only in English. Captions sit on a taped paper card at y 1262–1598, clear of the top bar, the bottom UI and the right-hand button column.
- **Line boil:** one `feTurbulence` displacement filter per page. Its seed steps at 12 fps while all motion is sampled at 30 fps. Boil, twinkles and drift freeze at 38.4 s for the end-card hold.
- **Retiming:** all times are absolute seconds in `src/scenes.js`. Each `sfx('name', t)` sits next to the tween it belongs to, so the sound moves when you move the visual. Keep `DURATION` (in `src/engine.js`) at 40 or below.
