# Patience Pays

A 25-second vertical reel (1080×1920, 30fps, 750 frames, H.264 + AAC) built in Remotion. Two traders have the same week and the same $1,000. One overtrades, the other waits for one clean setup.

```
npm install
npm run render     # out/patience-pays.mp4
npm run stills     # out/stills/1-hook.png … 7-end-card.png (one per scene)
npm run studio     # preview and scrub
npm run sfx        # regenerate public/sfx/*.wav (needs python3 + numpy + scipy)
```

To use a Chrome or Chromium you already have, set `REMOTION_BROWSER=/path/to/chrome`. `node scripts/stills.mjs <dir> 120 300` renders specific frames, and `SCALE=0.5` renders them at half size.

The delivered files are in `exports/`: `patience-pays.mp4` and `stills/`.

## Edit me

At the top of `src/PatiencePays.tsx`:

- `DAY_NUMBER`: the number on the end card ("DAY 5").
- `HANDLE`: the handle under it, e.g. `'@yourhandle'`. Leave it empty to hide it.
- `LOGO_FILE`: a file in `public/`, e.g. `'logo.png'`. Set it to `null` to hide it.

## Timeline

| Scene | Time | Frames | What happens |
|---|---|---|---|
| 1 Hook | 0–2.5s | 0–75 | "SAME WEEK." then "SAME $1,000." slam in, each on a bass hit |
| 2 Split | 2.5–7s | 75–210 | Left trader types frantically: trades tick 01→20 and toasts pop. Right trader leans back while the calendar flips MON→THU above "WAITING..." |
| 3 Zoom left | 7–11s | 210–330 | Balance ticks $1,000→$912 in red as the equity line bleeds down, with fee chips. "FEES + RANDOM ENTRIES = SLOW BLEED" |
| 4 Zoom right | 11–15s | 330–450 | Support line draws on, price retests it, the checklist ticks on, the figure leans in and clicks BUY once |
| 5 Payoff | 15–19s | 450–570 | Punch-in. Balance counts $1,000→$1,120 in green, then a glow pulse and cash ding |
| 6 Scoreboard | 19–22s | 570–660 | "20 TRADES −8.8%" vs "1 TRADE +12%", plus the disclaimer line |
| 7 End card | 22–25s | 660–750 | "PATIENCE PAYS", then "DAY 5" fades up and holds 1.5s |

Transitions: zoom-through (1→2, 2→3, 6→7), a whip-pan with horizontal motion blur (3→4), a punch-in inside the same shot (4→5), and a zoom-out (5→6).

## Where things live

- `src/timeline.ts`: cut points and key beats. Picture and sound both read these, so retiming one keeps the other in sync.
- `src/theme.ts`: palette (black, white, cyan `#7DD3FC` UI, red `#FF3B3B` losses, green `#22C55E` gains), fonts, and the safe zone.
- `src/components/Shot.tsx`: per-shot transitions, the constant slow push-in, and `<Depth z>` parallax layers. The grid is at 0.45, desk 0.92, figure 1.0 and floating screens 1.35–1.4.
- `src/components/Figure.tsx`: the rigged line-art figure (spine curve, two-bone IK arms, pose mixing), the chair, desk and laptop. All lines draw on with stroke-dashoffset.
- `src/components/UI.tsx`: glass panels (the border draws on), candlesticks, BUY/SELL buttons, toasts, arrows and checklist rows.
- `src/components/Text.tsx`: the blur-to-sharp scale-down slam, fixed-width ticker digits, and labels.
- `src/components/Atmosphere.tsx`: film grain and vignette.
- `src/scenes/`: one file per scene. Scenes 4 and 5 are a single shot (`S4Setup.tsx`), so the chart keeps running into the payoff.

## Sound

Every sound is synthesized by `scripts/make_sfx.py`, so there are no samples or licences to track: bass hit, keyboard clicks, trade tick, whoosh, riser, cash ding, and a dark 100 BPM beat arranged to the scenes. The beat drops out under the riser before the payoff. Placement and volumes are in `SoundDesign` in `src/PatiencePays.tsx`. The mix sits at about −16.5 LUFS with a −1.6 dBFS peak.

## Rules the build keeps

- Nothing important sits in the bottom 20% (below y=1536) or the right 12% (past x=950). Content is centred on the safe box (`CX`).
- Balances and percentages always count through their values; they never jump.
- No CSS animations: everything is driven by `useCurrentFrame()`.
- Encoding: CRF 18 with x264 `slow` and a 20 Mbps max rate. Film grain is otherwise close to incompressible.
