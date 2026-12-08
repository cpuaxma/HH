# HPM "One Tip" reels (Remotion)

1080x1920 · 30fps vertical motion-graphics series for Hot Pepper Media.
Episode 01: "Your first 2 seconds are everything." (39.5s: 9 scenes + end card).

## Edit
Everything (text, colours, layout, motion and audio timings, scene list) is in
`src/config.ts`. A new episode = a new `EPISODE` object:

- `scenes[]`: `durationInFrames`, card `label`, `hero` (`timer` | `phone` | `chart` | `checklist`),
  `headline` (max 2 lines; wrap words in `*asterisks*` for the hot-red highlight), `sfx` cues.
- Consecutive scenes with the same hero kind share one persistent visual and morph
  inside it (e.g. the phone in scenes 4–8) instead of cutting.
- `endCard`: headline, CTA, stem opacity.
- `AUDIO.music.bpm`: set it to snap every scene cut to the beat.

Components: `TopBar`, `Card`, `Headline`, `Stamp`, `ChartCard`, `PhoneMock`, `EndCard`
(+ `Background`, `ChiliStem`, `TimerHero`, `Checklist`, phone screens).

## Assets
`npm run prepare-assets` builds `public/` from `../assets`:
- `logo-reversed.png` recoloured to cream #FEF9EF and cropped (the brief's SVGs were not
  supplied; drop SVGs in later and point `BRAND.logo` at them).
- `music.mp3` copied if `../assets/music.mp3` exists (otherwise the music slot is silent;
  0.5s fade-out at the end).
- `sfx/whoosh.wav`, `sfx/thud.wav`, `sfx/pop.wav` synthesised (no third-party samples).

## Run
```bash
npm install
export REMOTION_BROWSER=/path/to/chrome-headless-shell   # optional
npm run studio        # preview
npm run qa            # mid-scene stills + safe-zone/overlap checks + out/qa/contact-sheet.png
npm run render        # out/one-tip-01.mp4 (H.264, x264 preset veryfast, CRF 18)
```

QA renders the middle frame of every scene with `qa: true`; a probe measures every
`data-qa` element and fails if text leaves the safe zone (x 90–990, y 220–1500),
leaves the card, or if top-level blocks (logo, pill, card, headline lines, footer,
end-card items) overlap.
