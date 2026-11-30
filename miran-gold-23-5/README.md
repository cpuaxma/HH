# Miran Gold — 23/5 reel (البورصة صارت ما بتنام… والذهب سبقها)

Remotion project, 1080×1920, 60fps, 1800 frames (30.0s). Arabic RTL body, English outro.

- `data.json` — verified facts, sources, `localTimezone` (default `Asia/Beirut`). Local times on screen are computed from it.
- `src/brand.ts` — colours, fonts, easing, beat length (30f = 120 BPM), layout/safe zones.
- `src/timeline.ts` — shot ranges, the 24-Hour Ring keyframes (stocks / gold / merged), RunningLine data + camera.
- `src/components/` — HourRing, RunningLine, ChartPills (TickerPill, NewsPin, riding pills), Text (ArabicWordReveal, EyebrowLabel, HeroNumber, UpDownChip, SourceLine, Disclaimer), Widgets (TopBar, SplitFlapDate, LiveClockPill, DayPills, DiagonalStroke, GlassCard), Background (+ grain), MotionBlurDefs.
- `src/scenes/Scenes.tsx` — per-shot captions and ring-centre content.

Caption markup: `*accent words*`, `[LTR run]` (isolated, Poppins), `_` = non-breaking join.

```
npm install
export REMOTION_BROWSER=/path/to/chrome-headless-shell   # optional
node scripts/stills.mjs out/stills 156 452 700           # stills
npm run render                                          # MP4 (H.264, CRF 18)
npm run overlay                                         # ProRes 4444 overlay-only (showBackground=false)
```

## Sound
`sfx.json` holds the cue list (frame, cue, file, note). `node scripts/sfx-csv.mjs` writes `out/sfx_cues.csv`.
Placeholder sounds are in `public/sfx/` (tick, pop, whoosh, riser, impact, clock_tick, sheen). The video renders silent by default; pass `--props='{"showBackground":true,"withSfx":true}'` to hear the placeholders on the timeline.

## QA helpers
- `NOBG=1 SCALE=0.5 node scripts/stills.mjs out/zones $(seq 0 20 1799)` then `python3 scripts/safezone.py out/zones` flags content in the top 220px, bottom 380px and right 140px.
- Frozen-frame check on the render: `ffmpeg -i out/MiranGold_23Hour_2026-12.mp4 -vf freezedetect=n=-60dB:d=0.5 -f null -`
