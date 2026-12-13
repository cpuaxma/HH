# Miran Gold: "ماذا لو اختفى الذهب غدًا؟" (What if gold disappeared tomorrow?)

A 38-second vertical reel (1080×1920, 30fps) in a detailed steampunk style. It has Arabic on-screen narration, synthesised sound effects only (no music, no voiceover), and ends on the Miran Gold logo.

**Deliverable:** [`final_video.mp4`](final_video.mp4) (H.264 High 4.2, yuv420p, 30fps, 1140 frames, 38.000s; AAC 48kHz stereo 192k).

## How it is built

Each frame is a pure function of time. `render(t)` draws the whole frame on one Canvas 2D at full resolution. Headless Chromium (Playwright) steps through every frame and pipes it to ffmpeg. The same timeline file drives both the picture and the sound-effect cue list, so the SFX land on the exact frame of the motion they belong to.

```
src/
  index.html            page: fonts (Cairo, Cinzel), GSAP, scripts
  js/util.js            maths, easing (gsap.parseEase), seeded noise, colour, camera/parallax, angle integrator, shake
  js/timeline.js        THE timeline: scenes, transitions, motion beats, subtitles, shakes, SFX cues (shared with Node)
  js/materials.js       brass/gold/copper/steel shaders, rivets, pipes, gauges, valve wheels, grain/vignette textures
  js/gears.js           gear drawing + gear trains that enforce real meshing physics
  js/fx.js              steam, dust, sparks, god rays, flares, light pools, warm↔cold colour grade, grain/vignette
  js/text.js            Arabic RTL subtitle plates (brass plate slide-in, word rack, odometer for 30,000)
  js/props.js           clock face + clock gear train, automatons, airships, birds, blurred foreground gears
  js/scenes/*.js        hook, city, vault, workshop, jewelry, closing, outro
  js/transitions.js     iris, horizontal/vertical brass shutters, rolling gear wipe
  js/main.js            GSAP master timeline (scene switching), render(t), boot
  assets/logo.png       the existing Miran Gold logo (from ../miran-gold-history)
audio/
  sfx.py                numpy-only synthesis of every SFX type, mixer, room reverb, limiter, -6 dBFS peak
  cues.json             generated from timeline.js (do not edit by hand)
  sfx.wav               generated SFX track
tools/
  page.js               opens src/index.html in headless Chromium
  still.js              render single frames to PNG
  render.js             parallel frame render to lossless-ish segments
  mux.js                concat segments + SFX, encode the final MP4
  dump-cues.js          timeline.js -> audio/cues.json
  qa.js                 automated QA (see below)
```

## Re-rendering

You need Node 18+, Python 3 with numpy, ffmpeg/ffprobe on your PATH, and Playwright with Chromium.

```bash
cd steampunk-gold-disappears
npm install                       # gsap + fonts (already vendored into src/, needed only to refresh them)
npm install --no-save playwright  # if `require('playwright')` doesn't already resolve; then `npx playwright install chromium`

node tools/dump-cues.js           # 1. timeline -> audio/cues.json
python3 audio/sfx.py              # 2. synthesise audio/sfx.wav (deterministic)
node tools/render.js 3            # 3. render 1140 frames with 3 browser workers -> out/segments/ (~2.5 min)
node tools/mux.js                 # 4. -> final_video.mp4 (~1.5 min)
node tools/qa.js                  # 5. QA report -> out/qa.json
```

`npm run build` runs steps 1 to 4. Other useful commands:

- `node tools/render.js 3 300 420` renders only frames 300 to 419. Run `mux.js` afterwards only after a full render.
- `node tools/still.js 12.9 33.4` writes `out/stills/t12.90.png` and `out/stills/t33.40.png`.
- Open `src/index.html?t=12.9` in Chrome to freeze on a frame, or `src/index.html?play` to play it in real time. Use `--allow-file-access-from-files`, or serve the folder.

Rendering is deterministic: there is no `Math.random`, and all noise is seeded. The same commands always give the same frames.

## Editing

- **Timing:** all of it is in `src/js/timeline.js`.
  - `SCENES` and `TRANSITIONS` hold the cuts and the 0.5 to 0.56s mechanical transitions.
  - `B` holds the motion beats, such as `hookStop`, `vaultBolts`, `clSpin` and `ouLock`.
  - `SUBS` holds the subtitle text, the in and out times, the vertical position and the size.
  - `SHAKES` holds the camera impacts, which are 6px or less and decay over about 0.3s.

  The scenes read `B`, and `cues()` builds the SFX list from the same numbers. Move a beat and its sound moves with it. Afterwards, re-run `dump-cues.js` and `sfx.py`.
- **Subtitles:** each line is an array of words, listed right to left in reading order. `gold: true` highlights a word, and `{ odo: 30000 }` is the counting odometer. Plates auto-shrink to fit an 840px plate, so the text always sits at least 120px inside the frame. Keep it to two lines at most.
- **Palette:** `PAL` in `util.js` and `METALS` in `materials.js`.
- **Sound:** each cue type maps to a `s_<type>` function in `audio/sfx.py` (`DESIGNS`). Per-cue `gain`, `dur` and `pitch` come from `timeline.js`. A `silence` cue ducks the whole mix to -36 dB. It is used for the dead beat between the hook's CLUNK and its boom.

## Design notes

- **Gear physics:** `makeTrain()` places every meshing gear exactly r₁+r₂ from its parent, with pitch radius = N·m/2. Its speed is −ω·Nₚ/N꜀, so meshing gears turn in opposite directions. Its phase is set so a tooth always sits in the other gear's gap. Gears on the same axle share their angle.
- **Speeding up and stopping:** angles come from integrating ω(t), so they stay continuous. Gears that stop slow down, shudder (a damped oscillation), then lock.
- **Light:** warm amber to start. As gold disappears, a grade blends saturation, teal colour and multiply toward cool grey-teal. In the city and closing scenes it spreads as a radial wave.
- **Layers:** every scene has background, midground and foreground layers with parallax and a 3 to 6% camera push-in.
- **Arabic:** set in Cairo 700/800 with `direction: rtl`. Chromium's HarfBuzz handles the shaping and joining. Words are laid out right to left one at a time, so each can rack in like a type plate. All digits are English (`30,000`).
- **Logo:** the existing Miran Gold emblem (brain, candlesticks and arrow), clipped to its ring. It is toned toward brass and given a brushed-metal overlay, faint engraving and an inner shadow, then set in a rotating N72 ring gear meshed with four small cogs. The shape is unchanged. The wordmark is **MIRAN GOLD** in English (Cinzel 900), matching the other Miran Gold reels.

## QA

`node tools/qa.js [video]` checks the following:

- **Text:**
  - There are no Arabic-Indic digits anywhere.
  - The brand is never spelled in Arabic letters, and the English wordmark is present.
  - No subtitle has more than 2 lines.
  - Subtitles sit at least 120px from every edge and are at least 50px in size.
- **Gears:** all 24 meshing pairs in 6 trains are checked for spacing, speed ratio, opposite direction and tooth-in-gap phase.
- **The file:**
  - It is 38s ±1 long and has 1140 frames.
  - It is H.264 1080×1920 at 30fps, with AAC audio.
  - It is under 100 MB.
- **Frames:**
  - No black frames outside transitions.
  - No one-frame pops.
  - No hard cuts outside the mechanical transitions.
- **Audio:**
  - Peak at or below -6 dBFS, with no clipping.
  - The hook's silence between CLUNK and boom.
  - No clicks at the start or end.
  - No music cue types.

It also needs a manual look at the Arabic shaping. Crops of all 9 plates were checked at full resolution.

The last run passed all 20 checks.
