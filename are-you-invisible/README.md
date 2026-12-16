# Hot Pepper Media: "Are You Invisible?"

A 30-second vertical ad (1080×1920, 9:16, 30 fps) made entirely in code with Three.js (WebGL2).
It has no music and no voiceover. The sound is synthesized SFX plus soft "mumble" blips while characters talk, and the dialogue is shown as burned-in subtitles. The same subtitles are also exported as `final.srt`.

Every frame is a pure function of the master time `t`, so the film can be scrubbed, played in real time, or rendered frame by frame at exactly 30 fps with identical results. Nothing is loaded from the network: geometry, textures, environment lighting and audio are all generated in code. Three.js and the Inter font (OFL) are vendored in the repository.

## Quick start

Requirements: Node 18+, ffmpeg (with libx264 and the loudnorm filter), and Chrome or Chromium.

```bash
cd are-you-invisible
npm install                 # installs puppeteer (set PUPPETEER_SKIP_DOWNLOAD=1 to use your own Chrome)
npm run check               # static timeline / subtitle / contact-info checks
```

### Preview (interactive)

```bash
npm run serve               # → http://localhost:8080/index.html
```

* **Play / Pause** (Space), **Restart** (R / Home), **time scrubber**, ←/→ step 1 frame (Shift: 1 s).
* **Quality selector**: `draft`, `preview` (default), `high`, `final`. Use `preview` or `draft` if real-time playback lags. Audio stays locked to the clock, and frames are skipped instead of drifting.
* **Mute** toggles the synthesized SFX. **Download SRT** saves the subtitles.
* URL parameters: `?quality=high`, `?t=17.5` (open at a time).
* In the browser console, `__check()` validates subtitle layout: at most 2 lines, inside the 80 px safe margins, and each cue at least 1 s.

### Render final.mp4 + final.srt

```bash
# full quality (6-sample motion blur, MSAA, SSAO, DOF, bloom, flares)
node render/render.mjs

# faster options
node render/render.mjs --gpu                 # use your GPU via ANGLE (Metal / D3D11 / Vulkan) instead of SwiftShader
node render/render.mjs --workers 4           # 4 parallel browsers (default: min(4, CPU cores))
node render/render.mjs --quality draft --out-dir out/draft   # quick check render

# pieces
npm run srt                                  # only out/final.srt
node render/render.mjs --audio-only          # only out/final.wav (loudness-normalised)
node render/render.mjs --from 300 --to 420   # frame range (segment only)
node render/render.mjs --quality draft --stills 3.5,12.5,29.5   # PNG stills to out/stills
```

Environment overrides: `CHROME_PATH=/path/to/chrome`, `FFMPEG=/path/to/ffmpeg`.

Renders are **resumable**. Frames are encoded in chunks (`--chunk 30` frames by default) to `out/segments/`, and a chunk file only appears once it is complete. If a render is interrupted, run the same command again and finished chunks are skipped. Delete `out/segments/` after changing the animation, or the old chunks will be reused.

Pipeline: Puppeteer opens `index.html?render=1` and asks for each frame (`__renderFrame(n)`). Frames are piped as PNG into ffmpeg (libx264, CRF 18 by default, `--crf 14` for a heavier master, yuv420p). The audio is rendered in an `OfflineAudioContext` from the same event list the preview uses. It is then normalised in two loudnorm passes to about **-14 LUFS** with a -1.5 dBTP ceiling, and muxed as AAC 256 kb/s with `+faststart`.

Outputs in `out/`:

| file | what |
|---|---|
| `final.mp4` | H.264 1080×1920 30 fps + AAC, ready for Reels/TikTok/Shorts |
| `final.srt` | subtitles (same text and timing as the burned-in ones) |
| `final.wav` | normalised SFX mix |
| `video_only.mp4`, `segments/*.mp4`, `sfx_raw.wav` | intermediates (segments make renders resumable) |

Final quality is heavy: every frame is 6 motion-blur subframes at full resolution, plus AO, DOF and bloom. With CPU-only WebGL (SwiftShader, for example in a headless container) it takes about 10 s per frame, or about 45 minutes for all 900 frames on 4 cores with `--workers 4`. Each worker runs its own browser, and the default is one per CPU core, up to 4. With `--gpu` on a machine that has a real GPU it is many times faster. A `--quality draft` render of the whole film takes about 7 minutes on the same CPU.

## What to edit: `src/config.js`

Everything you are likely to change is in the `CONFIG` object at the top of `src/config.js`:

| key | edit it to change |
|---|---|
| `brand.wordmarkTop` / `wordmarkBottom` | end-card logo wordmark ("hot pepper" / "MEDIA") |
| `brand.tagline` | "Marketing with a kick." |
| `brand.cta` | "Stop being invisible. Let's talk." |
| `brand.email` | the only contact shown (there is deliberately no phone field) |
| `brand.services`, `brand.showServicesLine` | the optional "Brand Strategy • Social Media • Paid Ads" line |
| `subtitles[]` | each cue: `speaker` (`sal`, `pepper`, `crowd`, `caption`, `title`), `start`, `end`, `text` (`\n` = line break, max 2 lines, at least 1 s) |
| `colors.sal / pepper / crowd / caption` | speaker colour coding of subtitles |
| `colors.brandRed`, `neon`, `spotlight`, `warmFog`, `coldFog` … | palette of the grade, neon and end card |
| `subtitleStyle` | font, size, outline (3 px), shadow, safe margin (80 px), vertical position, title size and position |
| `beats` | the master timeline: every gag, cut and sound is keyed off these times (e.g. `wallBurst`, `flip`, `kaching`, `badge1..3`, `endCard`) |
| `counter` | counter label and values (0 → -1 → 1,284) |
| `shopSign`, `heldSign`, `badges`, `billboard` | the in-world text (shop sign, Sal's "WE'RE OPEN!!!" sign, badge labels) |
| `audio` | target loudness, master gain, mumble level |
| `quality` | render presets (resolution scale, motion-blur samples, AO/DOF samples, shadow size) |

If you move a beat, the matching animation, camera shot, flash and SFX all move with it. Keep the subtitle cues roughly aligned with the beats they describe, then run `npm run check`.

## Project layout

```
index.html            preview player (Play / Restart / scrubber / quality)
src/config.js         CONFIG: text, subtitles, timings, colours, contact
src/main.js           engine: deterministic frame render, preview UI, render API
src/story.js          the film: shots, characters, gags, camera, grade per time t
src/audio.js          synthesized SFX (Web Audio) + event list + offline render
src/overlay.js        burned-in subtitles and end-card typography
src/srt.js            SRT export
src/chars/            Sal + pedestrians (rigged humans), Pepper (chili + skateboard), pigeon
src/world/            procedural sky / HDR environments / lights, the street and Sal's shop
src/fx/               particles (dust, sparks, coins, flames), badges, cash fan, end card
src/post/pipeline.js  HDR post: subframe motion blur, SSAO, DOF, bloom, planar reflections,
                      anamorphic flares, ACES, grade, vignette, grain, hero colour mask
src/lib/              animation curves, procedural textures, PBR material helpers
render/serve.mjs      static server for preview
render/render.mjs     Puppeteer + ffmpeg renderer
render/check-timeline.mjs  CONFIG sanity checks
vendor/three/         Three.js r170 (MIT) + used addons
fonts/                Inter (SIL OFL)
```
