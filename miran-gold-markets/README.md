# Miran Gold: what moves gold, crypto and the dollar

A 57-second vertical explainer (1080×1920, 30 fps, H.264 + AAC) built with Remotion and React Three Fiber. It uses abstract, glossy 3D icons on gradient backdrops, has no characters, and carries on-screen text in Arabic only. The soundtrack is sound effects only, all synthesised locally.

**Output:** `out/miran-gold-markets.mp4`

## Render

```bash
npm install
pip install numpy scipy            # for the SFX script
npm run check                      # typecheck + verify the Arabic copy, pills and timings
npm run render                     # makes public/audio/sfx.wav, renders the MP4, prints its duration
```

- The 3D renders in software WebGL (`swangle`, set in `remotion.config.ts`), so no GPU is needed. A full render takes about 20 minutes on 4 cores.
- If Remotion can't download its headless Chrome, point it at an existing one: `REMOTION_BROWSER=/path/to/chrome-headless-shell npm run render`.
- To get preview stills and a contact sheet, run `node scripts/stills.mjs 0.35 120 400 900`, then `python3 scripts/sheet.py out/sheet.jpg 120 400 900`.
- To open the studio, run `npm run studio`.

## Editing timing: `src/timeline.json`

Every timing in the video is in this one file, in seconds:

- **Scenes** have a global `start`/`end`. Moving a scene moves everything inside it.
- **`beats`** are animation moments, in seconds from the start of their scene, such as `"gavel": 2.55`. The scene components read them by name.
- **`captions`** hold the Arabic text (`\n` starts a new line), a `from`/`to` in seconds from the start of the scene, and an optional English `pill`.
- **`transition`** sets the zoom-through timing: `out` + `in` seconds, which must stay under 0.7 s.
- **`sfx.cues`** link a sound to a scene and a beat name, or to a number of seconds from the start of the scene. `"riser": true` adds a riser that ends exactly on that cue.

After editing, run `npm run check`. It fails if the captions no longer match the approved copy word for word, if an Arabic-Indic digit slips in, or if the total runs outside 55–58 s. Then run `npm run render`. The audio is regenerated from the same file, so it stays in sync.

## Structure

```
src/
  timeline.json / timeline.ts   all timings + typed helpers (frames, transitions, flash/blur curves)
  design/theme.ts               per-scene palettes, brand colours, fonts, social safe area, stage position
  design/motion.ts              spring presets, eased interpolate, wobble, bob, seeded random
  design/fonts.ts               Cairo + Cormorant Garamond, bundled in public/fonts (SIL OFL)
  three/core.tsx                gradient + light-ray backdrop, rim lighting, environment reflections,
                                lens-shifted camera rig, zoom-through, post FX (zoom blur, bloom, tone map, vignette)
  three/fx.tsx                  4-point sparkles, glow halos, shockwave rings, light beams, particle fields
  three/geometry.ts             procedural shapes (extrusions, lathes, rounded boxes, text geometry)
  three/materials.ts            MeshPhysicalMaterial presets (gold, glossy plastic, marble, neon…)
  three/objects/icons.tsx       gold bar, Bitcoin coin, $, %, arrow, 3D numbers
  three/objects/props.tsx       central bank, gavel, price tag, basket, briefcase, people, skyline,
                                balance scale, chart panels, logo coin
  three/World.tsx               the single <ThreeCanvas>, with one <Sequence> per scene
  scenes/S1Hook.tsx             1 hook + 2 chart grid (one continuous shot)
  scenes/S3Fomc.tsx … S8Cta.tsx scenes 3–8
  overlay/Captions.tsx          RTL lower-third captions + glass pills (GlassPill.tsx)
  overlay/Flash.tsx             white/gold transition flash + caption scrim
scripts/
  make_sfx.py                   synthesises + mixes public/audio/sfx.wav from timeline.json
  check-copy.mjs                copy / digits / timing guard
  stills.mjs, sheet.py          preview stills and contact sheets
```

## How it's built

- **3D:** every object is procedural three.js with no external models. The `$`, `%`, `₿`, `?` and digits use three's bundled helvetiker typeface. Materials are `MeshPhysicalMaterial` with clearcoat, reflections come from a PMREM `RoomEnvironment`, and two coloured rim lights sit behind each object. Glow is HDR emissive feeding a mipmap bloom.
- **Motion:** all animation is driven by `useCurrentFrame()` through `spring()` or eased `interpolate()`. Nothing animates on its own.
- **Transitions:** scenes 2→3, 3→4, 4→5, 5→6 and 6→7 use a zoom-through. The camera accelerates into the hero object as the FOV widens, the frame flashes white at the cut, and the camera then emerges from the next hero. A radial zoom-blur shader, driven by the same curve, supplies the heavy motion blur, and it also fires on the hook shockwave and the CPI shake. The hook flows into the grid as one continuous pull-back. Scene 7 collapses into the CTA with a gold flash.
- **Depth of field:** soft bokeh particle fields behind each scene give an out-of-focus background. A real DoF pass was too slow for software rendering.
- **Framing:** a lens shift (`setViewOffset`) puts the 3D stage at 39% of the frame height. This keeps the lower third free for text without tilting the camera.

## Text rules (enforced)

- The Arabic is set in Cairo 700, RTL, white with a soft shadow, in the lower third. It stays clear of the right-hand action column and the bottom caption zone used by Reels and TikTok (`SAFE` in `theme.ts`).
- English terms appear only in the glass pills (`Interest Rates`, `FOMC`, `Inflation`, `CPI`, `NFP`, `Crypto`) and as the brand name "Miran Gold".
- All digits are English (0–9). The numbers in the scenes (CPI readings, actual vs. expected) are illustrative.

## Logo

`public/logo.png` is the brand logo used across the other Miran Gold reels in this repo. When the file is present, the CTA puts it on a spinning gold coin, adds a light sweep, and sets the "Miran Gold" wordmark beneath it. If you delete it, the CTA sets "Miran Gold" large in Cormorant Garamond instead. This is detected automatically in `calculateMetadata`.

## Audio

`scripts/make_sfx.py` builds every sound from sines and filtered noise: whooshes, sub-bass impacts, glassy shimmers, a gavel knock, coin clinks, risers, ticks and a soft UI pop. It mixes them with a light shared reverb into a single 48 kHz stereo track, `public/audio/sfx.wav`, which runs the full 57 s and sits at about −20 LUFS with a −1.3 dBFS peak. There is no voiceover and no music.
