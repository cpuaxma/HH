# Miran Gold: يوم في السوق العالمي (A day in the global market)

A 40-second vertical educational reel (1080×1920, 30fps, H.264 MP4) with an Arabic voice-over and burned-in Arabic subtitles. A glowing gold coin travels around a dark, floating isometric world. It starts in a bedroom, is passed from Tokyo to London to New York as each market opens, circles the peak zone, rides a 24-hour ring, hops on a 5-day calendar and lands on the Miran Gold logo.

## Deliverables

- `out/miran-gold-market.mp4`: the final video, with voice-over, very subtle sound effects and burned-in subtitles. There is no music.
- `out/subtitles.srt`: the same subtitles as a separate SRT file.
- `out/check/`: 6 frames taken from the final video, plus a contact sheet with the 250px top and bottom safe zones marked.

## How it's built

- **3D:** Three.js r169 with an orthographic camera at the true isometric angle (`src/world.js`): low-poly floating islands, windowed buildings, soft PCF shadows, an emissive gold coin with an environment map, a light trail, bloom, and a tilt-shift blur at the top and bottom for a subtle depth of field. Every frame is a pure function of `t`, so frames render in any order, in parallel, with no jitter.
- **Motion:**
  - **Camera:** a monotone cubic spline through every channel (target, zoom, azimuth, elevation), so moves never stop and start at keyframes and never overshoot. The camera also orbits (up to about 35° around the world) and softly follows the coin with a small lag.
  - **Ambient motion:**
    - Each city's opening sends a light wave across its island, and each window flares as it switches on.
    - The coin leaves a ring wherever it lands.
    - Traffic lights circle the lit plazas.
    - A bright head draws each gold track, and pulses keep travelling along it afterwards.
    - The logo flips in and gets two light sweeps.
- **Motion blur:** every output frame averages 4 subframes over a 180° shutter (`SUB`, `SHUTTER` in `scripts/render.js`).
- **Text:** HTML/CSS in Cairo (bundled through `@fontsource/cairo`), RTL (`src/overlay.js`). Words animate whole, never letter by letter, so Arabic letters always stay joined. The subtitle pill highlights the word being spoken, using edge-tts word timings.
- **Voice:** edge-tts, `ar-SA-HamedNeural`, at its natural pace (`scripts/make-vo.py`). The script is in `voiceover-script-ar.md`. Each line is placed so its key word lands on its visual beat: طوكيو as Tokyo appears, لندن as London pops up, نيويورك as New York rises, 4 as the countdown starts, 24 as the ring turns and 5 as the calendar flips (`ANCHOR` in `scripts/build-timeline.py`). The TTS input carries diacritics and spells out the numbers, and "Miran Gold" is read as "ميران جولد" for pronunciation. Everything on screen still uses English digits and the English brand name.
- **Audio mix:** `scripts/build-timeline.py` places each line, writes `src/timeline.js` (the subtitle cues and word times) and `out/subtitles.srt`, synthesises the ding, chime, whoosh and page-flip sounds with numpy (quiet, under the voice) and writes `audio/mix.wav`. The final mux normalises the mix to -15 LUFS.

## Rebuild

```
npm install
python3 scripts/make-vo.py          # only if you change the voice lines (needs network); writes audio/vo-*.wav
python3 scripts/build-timeline.py   # subtitles, SRT, audio mix
node scripts/render.js              # about 20 minutes with 3 workers (SUB=1 for a 5-minute draft without blur)
python3 scripts/check-frames.py     # 6 check frames with the safe zones drawn on
```

Needs Node with `playwright` (Chromium), ffmpeg, and Python with numpy, Pillow and edge-tts.

- **Preview one moment:** `node scripts/still.js out/stills 12.5 26`
- **Live preview with audio:** `node scripts/serve.js 8080`, then open `http://127.0.0.1:8080/index.html?play`. Use `?t=12.5` to freeze on one moment.

## Timeline

| Time | Scene | On-screen text |
|---|---|---|
| 0–4s | Hook: a sleeper in bed, the coin spins on the nightstand, a fast zoom in | من يحرّك الذهب؟ |
| 4–10s | Tokyo: sunrise, windows light up one by one, the coin bounces in | طوكيو |
| 10–18s | London: the coin rolls along the gold track, buildings pop up, the clock tower lights, the price arrow bounces | لندن |
| 18–29s | New York rises, London and New York glow together, the camera pulls back, the peak zone appears with a 4-segment countdown ring | ذروة التداول \| 4 ساعات |
| 29–35s | Recap: the 24-hour ring spins, then a 5-day calendar flips (الاثنين to الجمعة) | 24 ساعة \| 5 أيام |
| 35–40s | CTA: the coin lands on the logo and the world fades to black | Miran Gold · التداول ينطوي على مخاطر |

No opening hours or clock times appear on screen. The London clock faces have tick marks only, and their hands spin continuously. The only numbers shown are 24, 5 and 4.

## Where to change things

- **Voice-over text:** `scripts/lines.json` (`tts` is what is spoken, `sub` is what is shown).
- **Subtitle chunking, line placement (`ANCHOR`) and sound-effect cues:** the top of `scripts/build-timeline.py`.
- **Headlines:** `TITLES` in `src/overlay.js`.
- **Camera moves:** `CAM_KEYS` in `src/world.js`: `[time, target, zoom, azimuth, elevation, follow]`.
- **The coin's path:** `segments` in `src/world.js`.
- **Safe zones:** the headline starts at 270px from the top. The subtitle pill ends 330px above the bottom, and the disclaimer ends 262px above it.
