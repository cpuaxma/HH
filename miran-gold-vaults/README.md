# Miran Gold reel: أغرب الأماكن التي تخفي فيها الدول ذهبها

A 9:16 (1080×1920, 30fps) Arabic explainer reel in Remotion, built in a papercut diorama style. It runs **59.83 s**; the hard limit is 60.0 s, and `npm run render` checks it with ffprobe.

**Recording the voice-over yourself?** Start with [`voiceover_recording_script.md`](voiceover_recording_script.md).

Output: `output/miran_gold_gold_vaults.mp4` (H.264, CRF 18).

## Quick start

```
npm install
npm run render          # renders the Master composition, then prints the ffprobe duration (trims if ever > 60 s)
npm run studio          # preview; compositions: Master + Scenes/Scene1-Hook … Scene5-CTA
```

On a machine where Remotion can't download its headless browser, point it at a local Chromium first: `export REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## Files

| Path | What it is |
|---|---|
| `facts.json` | **The only source of numbers.** Every number on screen is rendered from `display` here (cards, subtitles, source lines). Each group has its source name, URL and date. |
| `data/script-source.json` | The voice-over split into subtitle phrases; ` / ` marks a subtitle's line break. `{nyfed.bars\|خمسمئة وسبعة آلاف}` = the number from facts.json plus its spoken form. |
| `script.ar.txt` | The final MSA voice-over script, generated from the source. Numbers are in LRI…PDI isolates. |
| `voiceover_recording_script.md` | The read-aloud script for a human voice-over: every line with its start time, target length and pause, and numbers written the way to say them. Generated from `timings.json`. |
| `timings.json` | Generated phrase- and word-level timings for the master timeline. It drives scene lengths, subtitles, karaoke, cards and music ducking. |
| `image_prompts.md` | One image-tool prompt per layer per scene, plus placement notes. |
| `assets/layers/<scene>/{sky,far,mid,hero,fg}.png` | Scene layers. They are currently **paper-textured placeholders** (`npm run placeholders`). |
| `assets/logo.png` | The Miran Gold logo (CTA). |
| `assets/voiceover.mp3` | Voice slot. It's empty until you generate or drop in the voice-over; the render is silent where the voice goes. |
| `assets/music.mp3` | An original synthesized ambient bed (`npm run music`). Swap in a licensed track if you like; it is ducked under the voice in code. |
| `src/scenes/*` | One component per scene, plus `Master.tsx` (TransitionSeries with paper-slide wipes). |
| `src/components/*` | `Stage.tsx` (layers, push-in, parallax, breathing), `Text.tsx` (subtitles, cards, source line), `PaperSlide.tsx`, `AudioTracks.tsx`. |
| `scripts/*` | Timings builder, validator, voice-over generator, placeholder art, music, duration check. |

## Timing rules (enforced by `npm run timings` and `npm run validate`)

- Each subtitle is at most **2 lines**, broken at natural points, with at most 7 words per line. It stays on screen for **≥ 2.5 s** and never disappears before the voice finishes it. The current word gets a soft gold highlight with a 0.2 s ease in and a 0.3 s ease out.
- Key-number cards (80, 507,000, 6,331, 400,000, 147, 1974) appear as the number is spoken and stay until the scene's wipe, **≥ 3 s** each.
- Each scene holds its finished frame **1.0 s** after the voice ends, then a **0.5 s** paper-slide wipe overlaps the next scene.
- The total must be ≤ 60 s. With estimated timings, the builder picks the calmest pace that still fits: about **2.4 words/s (~146 words/min)**, a calm news-anchor pace with short natural pauses.
- Why the subtitles are two-line phrases rather than 5–8 word chunks: short chunks forced the voice to wait about 5.5 s in total, just so each chunk could stay up for 2.5 s. Removing that wait is what lets the voice slow down inside 60 s.

## Voice-over

### Your own recording

1. Record one take per line from `voiceover_recording_script.md`, named by its Take code (`hook-1.wav`, `newyork-3.m4a`, ...), into `assets/vo-takes/`.
2. Run `npm run fit-voiceover`. Each take is trimmed of silence and placed on the timeline. The subtitles, karaoke and scene lengths are rebuilt around your real delivery, and `assets/voiceover.mp3` is mixed.
3. If the reel comes out over 60 s, the voice is sped up by at most 12% with the pitch unchanged. If that isn't enough, nothing is written and the long lines are listed.
4. Run `npm run validate && npm run render`.

You can also record one continuous take while reading along with the highlighted words in the rendered video, and save it as `assets/voiceover.mp3`.

### ElevenLabs

```
ELEVENLABS_API_KEY=... ELEVENLABS_VOICE_ID=<an Arabic MSA voice> npm run voiceover
npm run validate && npm run render
```

- The generator makes one clip per phrase, passing the neighbouring text so the delivery flows. It uses ElevenLabs' character alignment for the word timings.
- It rebuilds `timings.json` from the real audio and mixes `assets/voiceover.mp3` aligned to frame 0.
- If the measured timeline is over 60 s, it raises the speed in 0.05 steps, up to 1.15.
- `--mock` runs the whole pipeline offline with tone clips.
- The default voice is ElevenLabs "Daniel" (a news presenter) on `eleven_multilingual_v2`. For a native MSA anchor, choose an Arabic voice in the Voice Library and set `ELEVENLABS_VOICE_ID`.

## Replacing the placeholder art

1. Generate the layers with `image_prompts.md` and remove their backgrounds.
2. Save them over `assets/layers/<scene>/<layer>.png` at the same size.

`npm run placeholders` never overwrites a PNG that isn't in `assets/layers/placeholders.json`. The drop shadows between layers, the push-in, the parallax and the hero breathing are all applied in Remotion, so real art gets the same motion.

## Facts and sources

The figures come from the production brief: NY Fed (as of 2024), Bank of England, and US Mint. The official pages **could not be opened from the build machine**, so `facts.json` marks them `verified: false`. Re-check them on the source pages before publishing. Two to look at in particular:

- **Fort Knox, "1974":** the 1974 tour was the last time Congress members *and* journalists were let in together. A smaller official visit, by the Treasury Secretary with senators, took place in 2017. The script's wording ("لنواب وصحفيين") matches the 1974 group visit.
- **Bank of England "owns only two bars":** confirm the exact wording on bankofengland.co.uk.
