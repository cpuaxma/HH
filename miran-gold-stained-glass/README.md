# Miran Gold: stained-glass explainer (الذهب يكافئ الصبر)

A 39.5-second vertical Arabic explainer (1080×1920, 30fps, 1,185 frames) in a cathedral stained-glass style. It has no voiceover and no music, only quiet sound effects. The deliverable is **`final.mp4`** in this folder.

## How this version was made (no paid APIs)

You approved **no paid spend**, and the `.env` you uploaded has empty keys with both limits at `0`. So nothing in this version calls OpenAI or ElevenLabs:

- **Art:** drawn in code, not by an image model. Every pane, character and prop is SVG glass with thick lead lines. The window glass is a Voronoi tessellation. A precomputed texture (`public/glass-texture.png`, from `scripts/make-texture.py`) adds mottling, ripples and seed bubbles.
- **Sound effects:** synthesized in code (`scripts/synth-sfx.py`), so they're royalty-free by construction. Glass and metal sounds use inharmonic partials; wind, fire, whooshes and rumbles use filtered noise. There's no music and no melodic notes.

## Render

```
npm install
npm run verify          # data gate: prints the verification table, fails if any claim breaks
npm run render          # verify -> silent render -> synthesize + mix SFX -> mux final.mp4
```

The render needs Chromium: add `--browser-executable=$CHROME_PATH` if Remotion can't find one. `node scripts/stills.mjs 75 470 1150` renders preview stills to `out/stills/`.

## Where things live

| File | What |
| --- | --- |
| `data/prices.json` | Verified prices and their sources (the only place numbers are entered) |
| `data/verify.py` | Recomputes every figure (ounces × price) and checks each claim before rendering |
| `src/data.ts` | Computes the counter values and banner numbers from `prices.json`; render fails if a "more than" figure isn't rounded down, if a banner has more than 7 words, or if a banner is fully visible for less than 2.5s |
| `src/timeline.json` | Scene times, story events and the SFX cue list (shared by the video and the audio mix) |
| `src/glass/Window.tsx` | Pane tessellation, colour moods, panes lighting up one by one, backlight sweep, lead lines |
| `src/characters/*` | Sir Ounce, Jester, Greedy Merchant, Golden Dragon (one rig each, reused in every scene) and props |
| `src/scenes/Scenes.tsx` | The 8 scenes, with parallax between the glass layer and the figure layer |
| `src/overlay/*` | Banners (RTL, numbers isolated as LTR), gold money counter, crack and shatter |
| `src/Video.tsx` | Pane-flip transitions, impact shake, window frame, end card (logo behind glass doors) |
| `scripts/synth-sfx.py`, `scripts/mix-sfx.py`, `scripts/mux.sh` | SFX synthesis, mix to cues (peak −10 dBFS, about −24 LUFS), mux |
| `scripts/gen-sfx-elevenlabs.py` | **Optional, paid.** Generates the same cues with ElevenLabs; `mix-sfx.py` then uses those files automatically. Does nothing while `MAX_SFX_GENERATIONS=0` |
| `.env.example`, `scripts/check-env.sh` | Key template and a checker that never prints the key |

## On-screen text (Arabic RTL, Cairo font, English digits)

| # | Time | Banner(s) (each ≤7 words, each fully visible ≥2.5s) | Counter |
| --- | --- | --- | --- |
| 1 | 0–4s | اشتريت ذهبًا بـ $1,000 سنة 1971... / كم صارت اليوم؟ | $1,000 |
| 2 | 4–8s | 1971: الأونصة $37 = نحو 27 أونصة | $1,000 |
| 3 | 8–12s | 1980: أكثر من $15,000! | → $15,000+ |
| 4 | 12–18s | 2000: بعد 20 سنة صبر... نحو $7,300 | → ~$7,300 (shown in red while it falls) |
| 5 | 18–24s | 2010: أكثر من $37,000 / 2020: أكثر من $50,000 | → $37,000+ → $50,000+ |
| 6 | 24–29s | 2025: أكثر من $116,000 | → $116,000+ |
| 7 | 29–35s | اليوم، حتى بعد تراجع 2026: / نحو $100,000 = نحو 100 ضعف | → ~$100,000 |
| 8 | 35–39.5s | الذهب يكافئ الصبر + "Miran Gold" + disclaimer | — |

Disclaimer (end card): "Educational content. Past performance does not guarantee future results."

## Data verification (run on 12 Dec 2026)

$1,000 ÷ $37.38 = **26.7523 oz**. Each "more than" figure is rounded **down**.

| Point | Fix used | $/oz | Computed | On screen | Sources |
| --- | --- | --- | --- | --- | --- |
| Base | 31 Dec 1970 | 37.38 | 26.75 oz | ~27 oz, $37 | SD Bullion daily fixes 1970 (31 Dec AM/PM 37.38); SimianX year-end LBMA PM table (37.38); metalcharts ~$38 rounded |
| 1980 | 30 Dec 1980 PM | 589.75 | $15,777.15 | > $15,000 | SD Bullion 1980 (30 Dec PM 589.75; 31 Dec single value 589.50); Goldify 31 Dec 589.80 |
| 2000 | 28 Dec 2000 PM | 274.45 | $7,342.16 | ~ $7,300 | GoldPriceOz 2000 (28 Dec PM 274.45; 29 Dec AM only, 272.65); SD Bullion 2000 (same) |
| 2010 | 30 Dec 2010 PM | 1,405.50 | $37,600.32 | > $37,000 | WGC Gold Investment Digest Jan 2011 (SEC filing); Mining Journal |
| 2020 | 30 Dec 2020 PM | 1,887.60 | $50,497.59 | > $50,000 | CoinNews 30 Dec 2020; 321gold London Fix 2020 archive (AM 1,877.55 / PM 1,887.60) |
| 2025 | 30 Dec 2025 PM | 4,367.80 | $116,848.58 | > $116,000 | WGC Gold Market Commentary Dec 2025 ("closed the year at US$4,368/oz"); SimianX (4,367.80, PM 30 Dec); LBMA calendar: no PM auction on 31 Dec 2025 |
| Today | Spot, 12 Dec 2026 | 3,729.01–3,744.74 | $99,760–$100,180 = 99.8×–100.2× | ~ $100,000 = ~100× | JM Bullion live spot $3,744.74 (09:59 EST); Eastern Herald ~$3,729; (11 Dec: CNBC $3,720.48, APMEX $3,740.80) |

Notes and flags:

- **"Year-end" dates.** For 1980, 2000, 2010, 2020 and 2025, your figures are the **last PM fix of the year**, which fell on 28 or 30 December. They are not 31 December values: LBMA runs no PM auction on 31 December (on 29 Dec in 2000). All five figures match that convention exactly.
- **Conflicting source.** CommoditiesChart lists 2020 as 1,855.95 on "2020-12-31". No PM fix existed that day, so I treat it as an error. At 1,855.95 the 2020 figure would be $49,650 and "more than $50,000" would fail.
- **Narrow margins.** "More than $50,000" holds by 1.0% and "more than $116,000" by 0.7%. Both depend on the $37.38 base. A rounded $38 base would break both.
- **Licensed data.** The official LBMA/IBA historical tables are licensed, and the World Gold Council removed them in March 2025, so none of these sources is LBMA itself. Each figure has two independent secondary sources that agree to the cent, except today's spot price, which moves.
- **"20 years of patience".** "بعد 20 سنة صبر" in scene 4 counts 1980 → 2000.

## Change log

- **v1 (12 Dec 2026).** First cut, free path: art drawn in code and sound effects synthesized in code. Changes from the brief:
  - **Scene 1 banner split** in two, because "اشتريت ذهبًا بـ $1,000 سنة 1971... كم صارت اليوم؟" is 9 words: "اشتريت ذهبًا بـ $1,000 سنة 1971..." and "كم صارت اليوم؟". They're stacked, and each is fully on screen for ≥2.5s.
  - **Scene 5 banner split** at the "|" into two stacked banners: 2010 first, then 2020 added below.
  - **Scene 7 banner split** in two, because the original is 10 words: "اليوم، حتى بعد تراجع 2026:" and "نحو $100,000 = نحو 100 ضعف".
  - **Logo:** `/assets/logo.png` didn't exist, so I used the 964px square Miran Gold logo you picked (`../miran-gold-history/public/logo.png`), byte for byte, at its original aspect, with no recolouring or cropping.
  - **No image model was used**, because there's no paid spend and no API keys. That departs from your spec (image-model scenes from one style reference). The art is vector stained glass drawn in code, which also lets every pane, eye, tail and wing animate.
  - **ElevenLabs not used** (no paid spend): the sound effects are synthesized instead. `scripts/gen-sfx-elevenlabs.py` can replace them once spend is approved.
  - **Scene 6:** Sir Ounce is left out, so the dragon, the fainting Jester and the weeping Merchant fit in the window.
  - **Scroll in scene 7:** the price path uses the verified points plus the 2026 high ($5,518.21, Yahoo Finance's 52-week high). It's shape only; no numbers are shown on it.
  - **Live spot:** today's price came from web search results (JM Bullion and Eastern Herald), not from a live API call, because this session's network allowlist blocks price feeds.
