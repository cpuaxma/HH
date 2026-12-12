# Miran Gold: "Inside the Market Machine"

A 57-second vertical explainer (1080×1920, 30fps) built with Remotion and React Three Fiber. The global market is one glossy machine, shown in cutaway and exploded views. The camera dives through four modules: interest rates, inflation, the jobs report and crypto. Each module visibly drives three output dials at the base: a gold bar piston, a dollar turbine and a Bitcoin core. Subtitles are Arabic (RTL), with the English terms in frosted pills. The HUD is a retro-arcade overlay. There's no voiceover or music, only locally synthesized sound effects. The last frame matches the first, so the video loops.

Output: `out/miran-gold-markets.mp4` (H.264 + AAC 48 kHz). The 3-second hook preview is `out/preview.mp4`.

## Render

```bash
npm install
pip install numpy scipy             # for the SFX synthesizer
npm run preview                     # 3-second hook preview → out/preview.mp4 (~6 min)
npm run render                      # full video → out/miran-gold-markets.mp4, then prints and checks the duration
```

`npm run render` runs `scripts/render.mjs`, which:

1. exports the SFX cues from `src/timeline.ts` (`scripts/export-cues.ts` → `public/audio/cues.json`) and synthesizes and mixes the sound effects (`scripts/make_sfx.py` → `public/audio/sfx.wav`).
2. renders the main pass with Remotion (software WebGL, `swangle`).
3. renders extra sub-frame passes over the fast camera moves (whip-pans, dives) and the hook jolt, then averages them with the main pass. This is the frame-blended motion blur. The ranges and sample counts are `MOTION_BLUR` in `src/timeline.ts`.
4. blends, encodes (x264 CRF 17, `slow`, bt709, faststart) and muxes the AAC audio with ffmpeg.
5. checks the result with ffprobe, prints the duration and confirms it is between 55 and 58 seconds.

Options: `node scripts/render.mjs --no-blur` (faster, no motion blur), `--skip-sfx` (reuse the existing `sfx.wav`), `--keep` (keep the intermediate passes in `out/tmp`). Set `CONCURRENCY=n` to render several frames at once; SwiftShader already uses every core, so 1 is usually fastest.

A full render takes a little over an hour on 4 CPU cores with no GPU, at about 1.7 s per frame plus about 670 motion-blur sub-frames. `npm run render:direct` renders the 30fps composition straight to MP4 with audio, without the motion-blur passes.

Other commands:

```bash
npm run studio                                  # Remotion Studio (scrub the timeline)
npm run sfx                                     # regenerate public/audio/sfx.wav only
node scripts/stills.mjs out/stills 0.5 0,12.3,24,36.5 [--safe]   # QA stills + contact sheet (--safe shades the platform UI zones)
npm run typecheck
```

The scripts use a local Chrome Headless Shell: `$REMOTION_BROWSER` if it is set, otherwise a Playwright install in `/opt/pw-browsers` or `~/.cache/ms-playwright`. If neither exists, Remotion downloads its own.

## Where to tweak

Everything time-based is in **`src/timeline.ts`**:

| What | Constant |
| --- | --- |
| Section times | `SECTIONS` |
| Banners (number, label, accent, tease length) | `BANNERS`, `BANNER_DROP_S`, `BANNER_TEASE_S` |
| Arabic subtitle chunks and their English pills | `SUBTITLES` |
| Callouts (FED, RATE DIAL, PRICE TAG, JOBS GEAR, COIN CORE, BALANCE) | `CALLOUTS` |
| Stat chips ("+1 STEP", arrows) | `CHIPS` |
| Camera keyframes (orbit target, distance, azimuth, elevation, fov, ease, DOF, rack focus, whoosh) | `CAMERA`, `LOOP_POSE` |
| Slow motion window and the "4x SLOWER" badge | `SLOWMO` |
| MARKET PULSE gauge values over time | `GAUGES`, `GAUGE_SHUDDER`, `SYNC_WAVE` |
| Machine states (explode/snap, shell opacity, module lights, rate dial, gavel, pressure, briefcase, jobs, Bitcoin multiply, fan, balance, CTA) | `MACHINE` |
| Tease pipes (open loops) | `LINK_TEASE` |
| Spark bursts (pattern interrupts) | `SPARKS` |
| Motion-blur ranges | `MOTION_BLUR` |
| Sound cues | `MANUAL_SFX` + `sfxCues()` (subtitle pops, banner risers and hits, callout and chip blips, and camera whooshes are added automatically) |

After changing anything that affects sound, run `npm run sfx` (the render scripts do this for you).

## How it's built

- **`src/machine/`**: pure functions of time, with no three.js scene objects. `layout.ts` holds module heights for a given explode amount, part offsets and callout anchors. `state.ts` derives every animated value from the timeline: gauges, glows, rotations integrated from speeds, the slow-motion time warp, and the loop-closing rotations. `camera.ts` holds the orbit camera and the world→screen projection that the HUD callouts use. Because the 3D scene and the HUD read the same functions, a gauge, a glow and a leader line always agree.
- **`src/three/`**: the procedural machine. Nothing is loaded from disk except three.js's bundled Helvetiker typeface for the `$`, `%`, `B` and `?` glyphs.
  - `parts/geometry.ts`: rounded boxes, parametric spur gears, a helical spring (TubeGeometry), lathe profiles, extruded glyphs, tags, the gold bar and blades.
  - `parts/materials.ts`: MeshPhysicalMaterial with clearcoat, a fresnel rim shader for the glass, and a studio environment map built from glowing panels (PMREM).
  - `parts/ModuleFrame.tsx`: the shared housing (collars, accent strip, struts, glass cutaway shell, drive gear, accent light).
  - `modules/*Module.tsx`: one component per module. `OutputBase.tsx` has the core, the shockwave and the three outputs. `Machine.tsx` assembles everything with the pipes, link pipes and drive shaft. `Balance.tsx` is the finale scale. `Atmosphere.tsx` holds the grids, dust (periodic over the video, so the loop closes), spark bursts and the CTA gold stream.
  - `Scene.tsx`: lights, fog, the camera rig with depth of field and rack focus, and the post chain (DOF → bloom → ACES tone mapping → SMAA → vignette).
- **`src/hud/`**: the DOM/SVG overlay, driven by the same timeline. `TopBar` is the MARKET PULSE strip with its meters and the slow-motion badge. `Banners` drop in, dock and roll the badge to the next number (the open loop). `Callouts` has the leader lines and the stat chips. `Subtitles` shows the Arabic RTL chunks and the frosted pill. `Cta` is the logo or wordmark with its light sweep. `Grain` is the film grain.
- **`src/design/`**: the palette, motion helpers (easing, `track()` keyframes, Remotion `spring()` in seconds, integrals), bundled fonts and the `useSeconds()` time hook (with the sub-frame offset used by the motion-blur passes).
- **Fonts** (bundled in `public/fonts`, copied from `@fontsource`): Cairo for the Arabic subtitles and pills, Press Start 2P for the HUD and banners, Playfair Display for the "Miran Gold" wordmark.
- **Logo:** `public/logo.png` is the Miran Gold logo from `../miran-gold-history/public/`. If you delete it, the CTA shows the "Miran Gold" wordmark alone.

## Layout rules

- Nothing is drawn in the bottom 15% (y > 1632) or the right 12% (x > 950). The HUD column runs from x = 56 to x = 950.
- The top bar and the docked banner sit above y ≈ 330. Callouts and chips are clamped to y 330–1130. The subtitles and pill sit in the lower third, from y 1170 to 1598. None of these zones overlap.
- All digits are English (0–9). The brand is always written "Miran Gold".
