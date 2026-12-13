# كيف انهار العالم في 2008؟ — graffiti explainer (38 s, 9:16)

A 38-second vertical (1080×1920, 30 fps) street-art explainer of the 2008 financial crisis,
with on-screen Arabic narration (RTL, Cairo Black), **sound effects only** (no music, no voiceover),
ending on the Miran Gold outro.

**Deliverable:** [`final_video.mp4`](final_video.mp4): H.264 High, yuv420p, 1080×1920, 30 fps, 38.000 s, AAC 48 kHz stereo.

Everything is drawn in code on a single Canvas 2D: wall, puppets, props, text plates, transitions,
grain and vignette. GSAP supplies the easing curves. All SFX are synthesized in Python from a cue list
that the animation itself exports, so every sound lands on the frame of the motion that makes it.

## Re-render

Requirements: Node 18+, Python 3 with `numpy`, `scipy` and `Pillow`, `ffmpeg`, and Playwright with Chromium
(`npm i -g playwright && npx playwright install chromium` if it isn't already on the machine).

```bash
cd crisis-2008-graffiti
npm install            # gsap + the @fontsource fonts (loaded locally, no network at render time)
npm run build          # logo → cues → sfx → video  (≈5 min on 4 cores)
node scripts/qa.mjs    # automated QA, see below
```

The steps one at a time:

| step | command | output |
|---|---|---|
| graffiti logo | `npm run logo` | `build/logo_graffiti.png` (from `assets/logo.png`) |
| SFX cue list | `npm run cues` | `build/cues.json`, `build/cards.json` |
| SFX track | `npm run sfx` | `audio/sfx.wav` (48 kHz stereo, peak −6.4 dBFS before AAC) |
| video | `npm run video` | `final_video.mp4` |

`node scripts/render.mjs --workers=4 --from=300 --to=420 --out=out/part.mp4` renders a frame range
(no audio). Every frame is a pure function of its frame number, so ranges render in any order and in parallel.

### Preview

- `npm run preview`, then open `http://127.0.0.1:8080/index.html?fit&t=12.4` to freeze on a time
  (`?fit` scales to the window; `?play` loops, slower than real time because each frame takes ~0.3 s).
- `bash scripts/look.sh 1.2 5.5 12 30` renders stills to `out/still-*.png` and tiles them into `out/sheet.png`.

## Project layout

```
index.html            canvas + gsap + src/main.js
src/core.js           constants, palette, easing/keyframes (GSAP), springs, physics, spray/drip/halftone primitives, SFX cue registry
src/wall.js           procedural brick/concrete wall (torn posters, tags, cracks), street lamp + light map, rain, puddles
src/chars.js          bone puppets: family, analyst, banker, crowd (IK legs, walk cycle, face swaps, springs)
src/props.js          tower, crack, can, loan papers, gift box, map, house of cards, laptop, chart, calendar, government arm, brick giant, odometer…
src/text.js           Arabic narration plates (RTL token layout, wipe/stencil reveals)
src/transitions.js    splash, roller and wall-flip transitions
src/scenes.js         the choreography of all 10 scenes, the narration cards and the transition list
src/main.js           camera (push-in, parallax, shake), lighting, mood grade, accent pass, grain/vignette, renderFrame(n)
scripts/render.mjs    parallel Playwright → ffmpeg render, concat, AAC mux
scripts/make-sfx.py   procedural SFX + ambience + master limiter
scripts/cues.mjs      exports the cue list the animation registered
scripts/logo-graffiti.py  graffiti treatment of the logo (posterized gold/chrome, ink grooves, halftone; same shape)
scripts/qa.mjs        automated QA
```

## Editing

- **Text:** the `cards` array at the end of `src/scenes.js`. Each card has `t0`/`t1`, at most two `lines`,
  `hl` (word → colour), `mode` (`wipe` or `stencil` per line) and `at` (start time per line). The font
  auto-fits inside the 120 px safe margins. Tokens are drawn whole, so Arabic letters always stay joined;
  consecutive Latin words (e.g. `Lehman Brothers`) are kept together as one LTR run.
- **Timing:** each scene function in `src/scenes.js` (`hookScene`, `loanScene`…) owns its absolute
  times. The `transitions` list sits below the cards. After retiming, run `npm run cues && npm run sfx`
  so the sounds follow.
- **Sounds:** a cue is `cue(t, name, gain, extra)` in the scene code. Each name maps to a generator in
  `FX` in `scripts/make-sfx.py`, and `TRIM` balances the levels. Ambience curves (rain, sirens, city) are in `main()`.
- **Palette:** `C` in `src/core.js`. Mood (saturation and brightness per scene) is `sc.sat`/`sc.bright` in each scene.

## Storyboard

| time | scene | narration |
|---|---|---|
| 0–4 s | a neon can rattles and sprays a 158-year-old bank; a red crack splits it | بنك عمره 158 سنة... ينهار في يوم واحد. / كيف حدث ذلك؟ |
| 4–7 | the banker struts in; the family's wallet holds only a moth; he hands over LOAN papers and pats the kid | بدأت القصة بقروض عقارية مُنحت لمن لا يستطيع سدادها. |
| 7–10 | papers into a gift box, SAFE stamp, a worm crawls out, boxes kicked to cheering investors on a world map | ثم بيعت هذه الديون للمستثمرين حول العالم على أنها آمنة. |
| 10–14 | UNPAID bills pile up, one card slips, the house of cards collapses; colour drains, rain starts | وحين توقف الناس عن السداد، انهار البيت من ورق. |
| 14–22 | the lone analyst pastes a falling chart; the crowd laughs (HA HA); he stamps a bet against the market; spotlight | لكن قلّة رأت الخطر مبكرًا، مثل المستثمر مايكل بيري. / راهنوا ضد السوق، بينما سخر منهم الجميع. |
| 22–25.5 | the Brick Giant "أكبر من أن يسقط" lands; the banker toasts; the giant cracks; the calendar slaps on: SEP 15 2008 | فقد ساد الاعتقاد أن البنوك الكبرى أكبر من أن تسقط. |
| 25.5–28 | Lehman Brothers tower collapses floor by floor; alarm, paper rain, people run | حتى أعلن Lehman Brothers إفلاسه يوم 15 سبتمبر 2008. |
| 28–31 | the government arm drops money sacks into the hole; odometer rolls to 700 | فأقرّ الكونغرس خطة إنقاذ بقيمة 700 مليار دولار. |
| 31–34 | the GUARANTEE padlock snaps off; gold/cyan rays bring partial colour back | ومنذ ذلك اليوم، عرف العالم أن لا شيء مضمون. |
| 34–38 | Miran Gold graffiti logo, wordmark, Telegram plate, paper plane, sparkle and drip on the 1.5 s final hold | انضم إلى مجتمعنا على تيليجرام، الرابط في البايو |

## QA report

`node scripts/qa.mjs` checks the text rules, the safe margins of every plate, empty frames in every
transition, page errors, and the encoded file. Results on the delivered `final_video.mp4`:

- **Length/format:** 38.000 s, 1140 frames, 1080×1920, 30/1 fps, H.264 High yuv420p, AAC LC 48 kHz stereo. Under 100 MB.
- **Audio:** SFX and ambience only, with no music, melodic pads or voiceover. Encoded true peak is at or below −6 dBFS with no clipping.
  The master is normalized to −6.4 dBFS because the AAC encode overshoots by about 0.1–0.3 dB; it measured −5.9 dBFS before this fix.
  Every effect has short fades, and 2–3 layers sit on each key hit (e.g. crack = shards + body + sub thump; collapse = rumble + floor crashes + glass + screams).
- **Arabic:** browser HarfBuzz shaping with Cairo 900, RTL; words are never split into letters. Reveals are
  spray-mask right-to-left wipes or stencil slams of whole lines. "Lehman Brothers" and "Miran Gold" are in English.
  All numbers use English digits (158, 15, 2008, 700); the check rejects Arabic-Indic digits.
- **Plates:** at most 2 lines, a dark plate with a double white marker outline, and every plate (plus drop shadow) inside the 120 px safe area.
- **Motion:** every scene has a 3–5 % push-in and 3-layer parallax; transitions are splash, roller or flip, 0.5–0.55 s, with no fades.
- **Readable without sound:** every story beat has its own plate and a visual action (moth wallet, SAFE stamp
  + worm, falling cards, HA HA, "too big to fail" giant cracking, dated calendar, 700 odometer, snapped padlock).

Issues found during QA and fixed:

1. Wall-flip transition: one fully black frame when the panel was edge-on (frame 300). The panel is now a thick slab with a
   visible concrete side face over a dim wall.
2. Splash transitions went almost flat colour for a few frames. Added wet-paint sheen and drip runs.
3. Hook narration plate started at y≈79 (outside the 120 px safe margin). Moved it down and moved "كيف حدث ذلك؟" to the lower plate slot.
4. The widest plates plus their drop shadow reached x≈967. Plate width is now capped so the shadow stays inside x 120–960.
5. Encoded audio peak was −5.9 dBFS. The master is now normalized to −6.4 dBFS.
6. The first encode was 177 MB (grain is expensive). Now CRF 17 with a 15 Mbit/s cap.
7. Earlier visual passes fixed: unreadable dust clouds (now outlined cartoon puffs); a giant that read as a sofa (redesigned);
   the government hand hidden by the odometer; a cramped house of cards; black blink lids; and the wallet hidden behind the banker's papers.

Notes: the analyst puppet is a generic character; the real investor's name appears only in the narration text.
The logo is the project's `assets/logo.png` with a graffiti treatment (same shape and colours). The wordmark is
set as "MIRAN GOLD", unchanged.
