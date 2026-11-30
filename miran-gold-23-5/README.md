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
