# Miran Gold: what moves gold, crypto and the dollar

A 57-second vertical Arabic explainer built in Remotion (React + TypeScript): 1080×1920, 30 fps, 1710 frames, H.264 + AAC, sound effects only.

Output: `out/miran-gold-markets.mp4`

## Render

```bash
npm install
npm run render     # regenerates the SFX mix, then renders out/miran-gold-markets.mp4
npm run verify     # ffprobe: duration, codecs, size, frame rate
```

The same render, step by step:

```bash
python3 scripts/make_sfx.py                     # needs numpy + scipy (pip install numpy scipy)
npx remotion render MiranGoldMarkets out/miran-gold-markets.mp4 --codec=h264 --audio-codec=aac --crf=18
ffprobe -v error -show_entries format=duration -of csv=p=0 out/miran-gold-markets.mp4
```

- **Preview:** `npm run studio`
- **A single frame:** `npx remotion still MiranGoldMarkets out/still.png --frame=450`
- **Hide the placeholder filename labels:** add `--props='{"placeholderLabels":false}'` to the render command.
- Remotion downloads its own headless Chrome on the first run. To use a browser you already have, set `REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## Adding the 3D art

The image prompts are in [`assets/IMAGE_PROMPTS.md`](assets/IMAGE_PROMPTS.md). Each one gives the exact filename, canvas size and eye position.

```
public/characters/fomc-building.png   cpi-calendar.png   nfp-clipboard.png
                  gold-bar.png        dollar-sign.png    bitcoin-coin.png
                  podium.png (optional)   <name>-talk.png (optional mouth-open frames)
public/backgrounds/trading-floor.png  skyline.png        fed-chamber.png (optional)
public/logo.png                       (CTA logo; without it the CTA shows only the wordmark)
```

The project checks `public/` when it renders (`getStaticFiles()`). A file that is present replaces its vector placeholder. A missing file keeps the placeholder, so the full video always renders. If your art's eyes or mouth sit somewhere else, adjust `eyes` / `mouthY` for that character in `src/assets.ts`.

`public/logo.png` is the Miran Gold logo used by the other reels in this repo. Delete it if you want the wordmark-only end card.

### How the stills are animated

- **Layered parallax and camera:** `Camera` / `Layer depth` give slow push-ins, pans and pull-backs. Backgrounds are blurred for depth of field.
- **Characters** (`src/components/Character.tsx`) breathe (scale), blink, float, squash/slump, puff up and tilt.
- **Eyes:** a pulsing glow overlay sits on each eye.
- **Speaking:** the mouth-open PNG swaps in, or a jaw mask drops the lower face a few pixels.
- **Effects:** light rays, dust, embers and sparks, heat shimmer (CPI), shockwave, and decaying camera shake on impacts.
- **Scene transitions** are 0.5 s eased whip-pans or crossfades (`src/components/SceneShell.tsx`).

## Timing: one source of truth

`src/timeline.json` drives both the picture and the sound:

- `scenes`: start/end of each scene, and how it enters (`whip` / `fade`).
- `subtitles`: the Arabic copy, split into short timed chunks. Joined together, the chunks are the brief's text word for word.
- `pills`: the English term pills (`Interest Rates`, `FOMC`, `Inflation`, `CPI`, `NFP`, `Crypto`).
- `events`: named moments such as the shockwave, the gavel, the page tear and the logo. Visuals read their times with `ev('id')`, and the mixer places the matching sound (`sfx`, `gain` in dB) at the same time.

After retiming, run `python3 scripts/make_sfx.py` again (or `npm run render`, which does it for you).

## Sound

`scripts/make_sfx.py` synthesises every effect with numpy/scipy. Nothing is downloaded. It writes:

- `public/sfx/*.wav`: each effect on its own: whooshes, impacts, gavel, fire crackle, paper rustle, coin clink, risers, UI pop, ticks, swell/deflate, shimmer.
- `public/audio/sfx-mix.wav`: the full 57 s mix the composition plays. It is built from the scene transitions, one soft pop per subtitle chunk, and the `events` list.

A very quiet room tone keeps the gaps from going to digital silence. The mix measures about -22 LUFS integrated with a -3 dBFS true peak.

## Text

- The text is Arabic (RTL), set in **Cairo**, white with a soft shadow, inside the lower-third safe area. Each chunk fades and rises in, then fades out.
- English terms appear in a gold pill under the Arabic line. "Miran Gold" stays in English as an isolated LTR run.
- No digits appear in the copy. Any digit added later must be an English digit (0-9).
- The fonts are bundled in `public/fonts`: Cairo and Cormorant Garamond (for the wordmark), both under the SIL OFL. Rendering never fetches fonts.

## Files

| Path | What |
|---|---|
| `src/Video.tsx` | Main composition: scenes, vignette, grain, subtitles, audio |
| `src/scenes/*.tsx` | `Hook` (1–2), `Fomc`, `Cpi`, `Nfp`, `Crypto`, `Caution`, `Cta` |
| `src/components/Character.tsx` | PNG-or-placeholder character with breathing, glow, jaw and expression |
| `src/placeholders/*` | Vector stand-ins for each character |
| `src/components/Env.tsx` | Backgrounds, light rays, particles, chart screens, vignette, grain |
| `src/components/Props.tsx` | Podium, waving flag, gavel, arrows, balance scale |
| `src/components/Subtitles.tsx` | Arabic chunks and English pills |
| `scripts/make_sfx.py` | SFX synthesis and mix |
