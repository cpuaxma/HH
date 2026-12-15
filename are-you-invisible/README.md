# Hot Pepper Media — "Are You Invisible?"

A 30-second vertical (1080×1920, 9:16, 30fps) pop-art ad for Hot Pepper Media ("Marketing with a kick"). There is no music and no voice, only sound effects.

Everything is drawn in code on an HTML5 canvas: characters, shop, city, halftone dots, paper grain and type. Every sound effect is synthesized with the Web Audio API (oscillators, noise, envelopes, filters). The page loads no network assets.

| File | What it is |
|---|---|
| `index.html` | Preview player: Play/Pause, Restart, time scrubber |
| `ad.js` | `CONFIG`, the drawing code, the master timeline and the sound-effect synth |
| `render.js` | Frame-exact renderer: Puppeteer → PNG frames → ffmpeg, plus OfflineAudioContext → WAV → `final.mp4` |
| `package.json` | Installs Puppeteer |

## Preview

Open `index.html` in Chrome, Edge or Firefox. Double-clicking it works because nothing is fetched. Press **Play**. The sound is synthesized when you first press Play, which takes about a second.

- **Scrubber:** drag to any moment. **Restart** plays from 0.
- **Keys:** Space plays or pauses, ← and → step one frame, Home goes back to 0.
- **Open on a frame:** add `?t=12.5` to the URL.

## Render the MP4

You need Node 18+ and ffmpeg on your PATH (`ffmpeg -version` should work). In this folder:

```bash
npm install          # once; downloads Puppeteer and its Chrome
npm run render       # -> final.mp4 (and build/audio.wav)
```

This is the same as `node render.js --out final.mp4`. Rendering takes about 5 minutes. It captures exactly 900 frames (30s × 30fps), renders the soundtrack offline to `build/audio.wav` at 48 kHz, and muxes both into H.264 + AAC with `+faststart`.

Options:

```bash
node render.js --out final.mp4 --crf 14     # higher quality (default crf 16)
node render.js --from 13 --to 16 --out test.mp4   # render a slice, for quick checks
node render.js --jpeg                        # ~1.5x faster capture (JPEG q95 frames)
node render.js --frames build/frames         # also keep every frame as an image
```

To use a Chrome you already have instead of Puppeteer's download, run `PUPPETEER_SKIP_DOWNLOAD=1 npm install` and then `PUPPETEER_EXECUTABLE_PATH="/path/to/chrome" npm run render`.

## Editing: the `CONFIG` object at the top of `ad.js`

| Want to change | Edit |
|---|---|
| Phone, email, services line | `CONFIG.contact` |
| Logo wordmark, tagline, end-card call to action | `CONFIG.brand` |
| Any on-screen line (title, bubbles, sign, shop name, badges, payoff) | `CONFIG.text` |
| Counter numbers (0 → −1 → 1,284) | `CONFIG.counter` |
| Palette (pepper red, pop yellow, cyan, magenta, cream) | `CONFIG.colors` |
| Greys of the "invisible" phase | `CONFIG.grey` |
| When anything happens | `CONFIG.t`, in seconds. The visuals **and** the sound effects both read these, so moving a beat moves its sound too |
| Font preference | `CONFIG.fonts`. The first family installed on the machine is used. Impact is first; without it the stack falls back to a bold condensed sans |
| Ink wobble, paper grain, outline width, shake strength | `CONFIG.fx` |
| Loudness target, peak ceiling, per-effect volume trims (dB) | `CONFIG.audio` (`targetLUFS: -14`, `ceilingDb: -2`; to make the booms 2 dB quieter, set `trim.boom` to `-2`) |

Text that is too wide for its slot shrinks to fit, so longer contact details or translations stay inside the 80px safe margins.

## Timeline

| Time | Beat | Main sound effects |
|---|---|---|
| 0.0–3.0 | **Hook.** Black screen with a flickering scratch line, then a BAM! panel slams in with shake. The panel splits: ARE / YOU / INVISIBLE? slam in word by word (INVISIBLE? flickers like a ghost) above a grey Sal bouncing his WE'RE OPEN!!! sign. | record scratch, boom, three impacts, ghost wail, whooshes |
| 3.0–10.0 | **The pain (grey world).** A "MAIN STREET. 9:00 AM." caption and a CUSTOMERS TODAY: 0 counter appear. Sal waves harder. At 4.0 a pedestrian walks straight through him: he goes see-through and wavy, with a "..." bubble. 5.3: the street empties, a tumbleweed rolls in, crickets play, and a snap zoom shows Sal's deadpan face in a comic panel. 7.0: a pigeon lands on his head, coos at the shop and says "PFFT." before flying off. 9.0: the counter glitches to −1. 9.45: Sal's jaw drops. | whooshes, ghost "wooo", rustle, crickets, short silence, flaps, coo, raspberry "pfft", glitch, sad trombone, clonk |
| 10.0–13.0 | **The rescue.** Sal sweats and shouts a shaking "HELP!!!", and his sign falls over. 11.0: KA-POW! Pepper bursts through the neighbour's brick wall on a skateboard, with smear lines, sparks and debris, then skids to a stop. His sunglasses glint. 12.0: "RELAX. WE GOT THE HEAT." | panic squeaks, boom + crash, skateboard screech, ting, drum thump, sizzle |
| 13.0–23.0 | **The transformation.** Pepper snaps his fingers. A red spotlight sweeps onto the shop, and at 13.5 a halftone starburst wipe turns the world full colour. The sign blinks in neon, and phones and billboards pop up. 15.0: the crowd's heads snap round with "!" bursts and heart or dollar eyes. 16.0: a stampede with dust and speed lines flattens Sal under a cartoon brawl cloud (his feet twitch underneath). 17.5: the counter flips to 0, spins up to 1,284, and KA-CHING! brings a coin shower. 19.0, 20.1, 21.2: the BRAND STRATEGY (arrow hits a target), SOCIAL MEDIA (beating heart, like-bubbles) and PAID ADS (megaphone with sound waves) badges slam in. | snap, riser, boom, pop-pop-pop, boing, rumble, squish, brawl scuffle, ticks, ka-ching, coins, impacts, megaphone honk |
| 23.0–27.0 | **Payoff.** Sal pops out of the pile in sunglasses, fanning cash, and winks. Happy shoppers walk by with bags. The pigeon returns in sunglasses with a tiny shopping bag, lands on Sal's head again and pays a coin ("DING!"). FROM GHOST / TO HOTTEST / SPOT IN TOWN. slams in on print strips. | poof, boing, ting, coo, ding, impacts, coins |
| 27.0–30.0 | **End card.** A halftone dissolve to a red halftone background. Flames swirl in and form the logo (pepper mascot in a starburst + HOT PEPPER MEDIA), followed by "Marketing with a kick.", a pulsing "Stop being invisible. Let's talk." and the contact lines. From 28.5 to the end only a subtle pulse moves. | whoosh, sizzle, final ding (major chord), thump, pops |

## How it works

- **Deterministic:** `AD.renderFrame(t)` draws the whole frame as a pure function of `t`. Every random-looking detail (ink wobble, grain, crowd variations, dust, coins) comes from hashes of `t` and object ids, so the preview, the scrubber and the renderer produce identical frames.
- **One sound source:** `buildSfxList()` turns `CONFIG.t` into a list of timed effects. `renderAudio()` plays that list into an `OfflineAudioContext`, measures loudness with the ITU-R BS.1770 K-weighted gated method, gains the mix to −14 LUFS and runs a look-ahead peak limiter. The preview player and the renderer both use this same buffer, so what you hear in the browser is what ends up in the MP4.
- **Pop-art toolkit:** `paint()` fills a shape and strokes a thick ink outline that jitters 1–2px at 12fps. Other helpers make Ben-Day dot patterns (`dotPat`, `shade`), starbursts, speech bubbles, speed lines and slam, squash and wobble easing (`slam`, `squash`, `wob`). The camera supports punch-ins, snap zooms and three-layer parallax (`CAM_KEYS`, `applyLayer`).
