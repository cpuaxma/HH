# Patience Pays

A vertical reel (1080×1920, 30fps, H.264 + AAC) built in Remotion. Two traders have the same week and the same $1,000. One clicks all week; the other waits for one trade.

It is written for the average viewer. A question hook lands on frame 1, and plain captions tell the whole story, so it works with the sound off. There's no trading jargon, and results are in dollars.

One build, two versions:

| Composition | Length | What it is |
|---|---|---|
| `PatiencePays` | 25s (750 frames) | The original English reel: cyan UI, ends on "PATIENCE PAYS / DAY 5" |
| `PatiencePaysMiranAR` | 29.5s (885 frames) | Arabic Miran Gold version: gold UI, the "MIRAN GOLD" wordmark at the top, a Miran badge on the patient trader's gold chart, the end card "الصبر مفتاح الربح / اليوم ٥", then a 4.5s Miran outro |

```
npm install
npm run render       # out/patience-pays.mp4
npm run render:miran # out/patience-pays-miran-ar.mp4
npm run stills       # out/stills/… (COMP=PatiencePaysMiranAR for the Arabic one)
npm run studio       # preview and scrub
npm run sfx          # regenerate public/sfx/*.wav (needs python3 + numpy + scipy)
```

To use a Chrome or Chromium you already have, set `REMOTION_BROWSER=/path/to/chrome`. `node scripts/stills.mjs <dir> 120 300` renders specific frames, and `SCALE=0.5` renders them at half size.

The delivered files are in `exports/`: `patience-pays.mp4`, `patience-pays-miran-ar.mp4`, `stills/` and `stills-miran-ar/`.

## The Miran Gold version

- **Copy:** every string for both languages is in `COPY` in `src/look.tsx`, and the outro copy is in `MIRAN`. The Arabic is Modern Standard Arabic with Eastern Arabic numerals, like the rest of the series.
- **Type:** headlines use Cairo Black and UI labels use IBM Plex Sans Arabic (the series font). Arabic lines animate whole (never per letter) and have no letter-spacing, so letters stay joined.
- **Numbers inside Arabic text** are laid out glyph by glyph in a left-to-right row (`bdi()` in `look.tsx`), so `١٬٠٠٠$` never gets reordered by bidi.
- **Outro** (`src/scenes/S8MiranOutro.tsx`): the logo (`public/miran-logo.png`, the same file as the other Miran reels) with a gold halo and a ring that draws on, the "MIRAN GOLD" wordmark, the pitch "في ميران جولد نتعلّم متى ننتظر… ومتى ندخل.", the "انضم على تيليجرام" button with a light sweep, "الرابط في البايو." and the disclaimer.
- **Layout:** everything is centred on the frame's vertical centre line (x=540). Content stays between x=130 and x=950, which mirrors the right-hand 12% safe margin on the left.

## Edit me

At the top of `src/PatiencePays.tsx`:

- `DAY_NUMBER`: the number on the end card ("DAY 5").
- `HANDLE`: the handle under it, e.g. `'@yourhandle'`. Leave it empty to hide it.
- `LOGO_FILE`: a file in `public/`, e.g. `'logo.png'`. Set it to `null` to hide it.

## Story and timeline

| Beat | Time | On screen |
|---|---|---|
| Hook | 0–3s | "WHO MADE MORE MONEY?" lands on frame 1. Under it the left counter races to "20 TRADES" and the right card slams "1 TRADE" |
| Setup | 3–5.5s | "SAME WEEK. SAME $1,000." Both start at $1,000 |
| Impatient | 5.5–11s | Zoom on the left trader. "HE CLICKED ALL WEEK." The counter runs to 20 and his money line bleeds down. "EVERY CLICK COST HIM." $1,000 → $912 (−$88) |
| Patient | 11–15s | Whip to the right trader. "HE WAITED." The calendar flips MON→THU. "UNTIL THE PRICE HIT HIS LINE." One big BUY button. "ONE CLICK." |
| Payoff | 15–19s | The price rips up in green and the balance counts $1,000 → $1,120. "HE MADE $120." with a cash ding |
| Answer | 19–22s | "MORE TRADES. LESS MONEY." IMPATIENT: 20 trades, −$88. PATIENT: 1 trade, +$120. Disclaimer line |
| End card | 22–25s | "PATIENCE PAYS", then "DAY 5", held for 1.5s |

Captions always sit in the same band at the top of the safe zone. Red marks a loss and green a gain.

## Where things live

- `src/timeline.ts`: cut points and every key beat (caption slams, the trades, the calendar days, the touch, the BUY click, the count). Picture and sound both read these, so retiming keeps them in sync.
- `src/theme.ts`: palette (black, white, cyan `#7DD3FC` UI, red `#FF3B3B` losses, green `#22C55E` gains), fonts, and the safe zone.
- `src/components/Shot.tsx`: per-shot transitions (zoom-through, whip-pan with motion blur, zoom-out), the constant slow push-in, and `<Depth z>` parallax layers.
- `src/components/Figure.tsx`: the rigged line-art figure (spine curve, two-bone IK arms, pose mixing), the chair, desk and laptop. All lines draw on with stroke-dashoffset.
- `src/components/Text.tsx`: `Caption` and `Slam` (blur-to-sharp scale-down slam), `Hi` (red/green words), and fixed-width ticker digits.
- `src/components/UI.tsx` and `Calendar.tsx`: glass panels, BUY/SELL buttons, toasts, arrows, and the flip calendar.
- `src/scenes/`: `S1Intro` (hook + setup on one split screen), `S3Bleed`, `S4Setup` (patient trader + payoff in one shot), `S6Score`, `S7End`, and `S8MiranOutro` (Miran version only, plus the top `MiranWordmark`).
- `src/look.tsx`: the two versions (`LOOKS`: accent colour, fonts, direction), all copy (`COPY`, `MIRAN`) and the number formatting.

## Sound

Every sound is synthesized by `scripts/make_sfx.py`, so there are no samples or licences to track: bass hit, keyboard clicks, trade tick, whoosh, riser, cash ding, and a dark 100 BPM beat. Placement and volumes are in `SoundDesign` in `src/PatiencePays.tsx`. Each caption slam gets a bass hit, each trade a tick, and the calendar flips soft clicks. The price touching his line and the one BUY click each get a tick, then the riser leads into the payoff and the ding lands with the balance. The Miran version adds a whoosh and bass hit into the outro logo and a soft chime on the Telegram button, over a 29.5s cut of the beat (`beat-miran.wav`). The mix sits at about −16.3 LUFS with a −1.7 dBFS peak.

## Rules the build keeps

- Nothing important sits in the bottom 20% (below y=1536) or the right 12% (past x=950). Content is centred on x=540, between x=130 and x=950.
- Balances and dollar amounts always count through their values; they never jump.
- No CSS animations: everything is driven by `useCurrentFrame()`.
- Encoding: CRF 18 with x264 `slow` and a 20 Mbps max rate. Film grain is otherwise close to incompressible.
