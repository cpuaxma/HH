# Miran Gold: The Golden Thread

A 57-second 9:16 animated explainer (1080×1920, 30 fps, H.264 + AAC) built with Remotion, React Three Fiber and three.js. The on-screen text is in Arabic. There is no voiceover and no music, only synthesized sound effects.

The concept is an isometric miniature world. Four floating plinths stand for four market forces: rates, inflation, jobs and crypto. A river of liquid gold connects them, to show that one decision ripples through everything. Every object is built in code: no 3D models, textures or sounds are downloaded.

| Output | File |
| --- | --- |
| Full film (57.0 s) | `out/miran-gold-markets.mp4` |
| Hook preview (3 s) | `out/preview.mp4` |
| Mixed SFX (57.0 s, 48 kHz) | `public/audio/sfx.wav` |

## Commands

```bash
npm install
npm run sfx          # synthesize + mix the SFX from the timeline cues -> public/audio/sfx.wav
npm run studio       # live preview in Remotion Studio
npm run preview      # 3-second hook preview -> out/preview.mp4
npm run render       # full render, single process -> out/miran-gold-markets.mp4 (prints duration)
npm run render:fast  # full render, parallel chunks (recommended without a GPU)
npm run typecheck
```

- **No GPU (servers, CI):** `remotion.config.ts` selects software WebGL (`swangle`). In that mode every tab of one browser goes through a single GPU process, so `--concurrency` doesn't speed anything up. `npm run render:fast` (`scripts/render-parallel.sh`) runs several independent Remotion processes on chunks of frames instead (`JOBS=4 CHUNK=90` by default). It then joins the chunks without re-encoding, muxes `sfx.wav` as AAC 256 kbps and checks that the duration is between 55 and 58 s. It's resumable: if you run it again, finished chunks are skipped.
- **Offline Chrome:** if Remotion can't download its headless shell, point it at an installed one with `REMOTION_BROWSER=/path/to/chrome-headless-shell`.
- **Render time:** about 2–4 s per frame on a 4-core CPU without a GPU. Fast camera moves cost more because their motion blur renders 3–5 sub-frames.

## Where things live

```
src/
  timeline.ts        all timings: scenes, beats, scalar tracks, camera keyframes, subtitle/pill/chip timings, SFX cues
  copy.ts            the Arabic copy split into chunks (max ~8 words), joined from the brief verbatim
  Main.tsx           composition: 3D world + 2D overlay + audio (waits for the bundled fonts)
  design/            shared design system
    palette.ts       dark navy/charcoal base, gold, one accent per diorama (violet, crimson-orange, emerald, cyan)
    motion.ts        easing, spring/ramp/bump helpers, track evaluation, deterministic RNG
    materials.ts     gold / ceramic / marble / frosted glass / brushed metal, and the liquid-gold shader
    geometry.ts      procedural geometry: gold bar, coin, Bitcoin mark, $, %, ?, arrow, knot, price tag, sweeps
  three/
    World.tsx        the ThreeCanvas: stage, post FX, plinths, rivers, dioramas, scenes
    Stage.tsx        studio reflections (PMREM), backdrop, lights, shadow camera that follows the action
    camera.ts        isometric orthographic camera rig (pure function of time) + motion-blur sampling
    PostFX.tsx       frame-blended motion blur, tilt-shift, bloom, ACES grade, vignette, film grain
    Plinth.tsx       floating rounded plinth with the glowing edge, beam and underglow
    Fluid.tsx        metaball gold (MarchingCubes), gold rivers in channels, hub pool, gold streams
    Symbols.tsx      gold bar, Bitcoin coin, gold coin, dollar sign, arrow, glass % / ?
    SkyCharts.tsx    holographic candlestick charts in the sky
    parts.tsx        light beams, glints (sparkles), dust, contact shadows, glow discs
    dioramas/        FedDiorama (rates), CpiDiorama (inflation), JobsDiorama (NFP), CryptoDiorama, shared props
    scenes/          HookScene (wave + hero icons + loop seam), PayoffScene (balance scale, lift stream), CtaScene (brand mark)
  overlay/Overlay.tsx  Arabic subtitles, frosted-glass English pills, 1/4..4/4 progress chip, gold splash, wordmark
scripts/
  export-cues.ts     writes public/audio/cues.json from timeline.ts (+ a UI pop per subtitle chunk)
  make_sfx.py        numpy/scipy synthesis + mix (whooshes, sub hits, viscous flow, shimmer, gavel, clinks, risers, pops, room tone)
  render-parallel.sh chunked parallel render + mux + duration check
```

## Editing

- **Timing:** everything is in `src/timeline.ts`. `BEATS` holds the story moments, for example `gavel1`, `ratesUp`, `macroCoin`, `strong` and `weak`. Dioramas, camera keyframes and SFX cues all refer to these beats, so moving one beat moves everything tied to it. After you change any timing, run `npm run sfx` so the audio follows.
- **Camera:** `CAMERA` in `timeline.ts`. Each key has a target, an orthographic view height (`viewH`, smaller is closer), an azimuth and elevation in degrees, a screen offset `sy`, and an easing (`glide`, `whip`, `swift` or `drift`). Motion blur turns on by itself during fast moves.
- **Glows, river fill and tints:** the `TRACKS` table in `timeline.ts` (time/value pairs). For example, `r0Fill` and `r0Speed` drain and slow the gold river when rates rise. `r0Tint` and `r0Front` sweep the crimson-orange tint toward the next plinth.
- **Text:** the words are in `src/copy.ts` and the chunk windows in `SUBTITLE_TIMES`. The English pills (`PILLS`) and the progress chip (`CHIPS`) are in `timeline.ts`.
- **Logo:** if `public/logo.png` exists, the CTA shows it in place of the "Miran Gold" wordmark. For example, copy `../miran-gold-history/public/logo.png` to `public/logo.png`.
- **Mix:** the per-sound trims are in `TRIM` in `scripts/make_sfx.py`. The master is levelled to about −16 LUFS, with a look-ahead limiter at −1 dBFS.

## Retention structure

| Time | Scene | What happens |
| --- | --- | --- |
| 0–5 s | Hook | Frame 1 is already moving: a gold wave surges out of the hub pool and splashes the gold bar, the Bitcoin and the $ at the same instant. They jolt, spin, glow and lock, then the camera whips up into the isometric view. |
| 5–8 s | Reveal | The camera rises and pulls back over the four plinths and the gold rivers, with candlestick charts pulsing in the sky. The chip shows 1/4. |
| 8–18 s | Rates (FOMC) | Marble temple, gavel strikes, a glowing % rises. At 12 s a gold splash interrupt leads into the reveal: the arrow climbs, the $ grows, and the river drains and slows. The river then turns crimson-orange toward the next plinth (2/4). |
| 18–28 s | CPI | Whip-pan. Price tags tick upward on a conveyor and the coin shrinks. At 24 s a macro zoom shows the coin. Heat haze and embers, a hub ripple, then the gold turns emerald (3/4). |
| 28–39 s | NFP | Macro zoom into the briefcase. Faceless workers build a city of bar-chart towers with cranes. Strong report: the $ tower rises. At 36 s a whip-pan leads to the weak report: the towers dip and the gold pool swells. Then the gold lifts toward the cyan plinth (4/4). |
| 39–46 s | Crypto | Liquid gold forms the Bitcoin above the mining facility. The % shrinks, cheap gold pours in, and the coin multiplies into orbiting copies. |
| 46–52 s | Payoff | The camera pulls back, every plinth lights up and gold pulses around the whole loop. A balance scale rises, actual (3.4%) and expected (3.1%) tip it, a ? glints, and the camera pulls back over the whole world. |
| 52–57 s | CTA | The world dims and four gold streams knot into the brand mark with the Miran Gold wordmark and a light sweep. The mark melts back into the pool, the three icons return and the wave starts again. |

**Seamless loop:** the camera's always-on drift has a period that divides 57 s. During the last 0.85 s the hook wave replays its own lead-in (`hookTau` in `HookScene.tsx`), and all scene props retract during the CTA. The last frame therefore flows straight into frame 1.

**Safe area:** text, pills and chip stay out of the bottom 15% and the right 12% of the frame. Every digit on screen is an English digit (0–9).
