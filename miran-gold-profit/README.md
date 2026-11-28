# Miran Gold reel: how gold profit is calculated

A 39.4-second vertical Arabic reel (1080×1920, 30fps, H.264 + AAC) built in Remotion. It teaches the gold profit formula (lot size × 100 × price move) through a real past sell trade on XAUUSD.

- **Video:** `miran_gold_profit_reel.mp4`
- **Voice-over script with timestamps:** `script.txt`

## Render

```
npm install
npm run render
```

`npm run render` runs `scripts/render.sh`. Remotion renders `out/raw.mp4`, then ffmpeg normalises the audio to -14 LUFS and writes `miran_gold_profit_reel.mp4`. It also re-encodes the video at CRF 19 with a 9 Mbps cap, which gives about 34 MB.

To use a Chrome you already have instead of letting Remotion download one, set `REMOTION_BROWSER` first, for example:

```
REMOTION_BROWSER=/path/to/chrome-headless-shell npm run render
```

- **Preview in the browser:** `npm run studio`
- **One still frame:** `npx remotion still ProfitReel out/still.png --frame=300`

## Changing texts or numbers

1. **On-screen text and numbers:** edit `src/content.ts`.
   - `TRADE` holds the figures: lot, contract size, entry, exit, move and profit.
   - `TEXT` holds every Arabic string.
   - Numbers are strings, so they keep the exact format you type: Western digits, `.` for decimals and `,` for thousands (`3,527.91`). The only exception is `profit`, which is a number because the result counts up to it.
   - Each number is shown through the `<Num>` component (`src/components/ui.tsx`). `<Num>` is a `<bdi dir="ltr">` with `unicode-bidi: isolate`, so dots, commas, `$`, `×` and `=` never flip inside the RTL layout. Wrap any new number or number expression in `<Num>`.
2. **Voice-over:** edit `SCENES` in `scripts/make_vo.py`.
   - `display` is the text written to `script.txt`, with digits.
   - `tts` is what the voice actually reads, with every number spelled out in Arabic words (`3,527.91` becomes `ثلاثة آلاف وخمسمئة وسبعة وعشرين فاصلة واحد وتسعين`). When you change a number, change both.
3. **Regenerate the voice and the timing:** run `npm run vo`. This needs network access to `speech.platform.bing.com`. The script:
   - calls edge-tts (`ar-SA-HamedNeural` at `+38%`);
   - shortens long pauses;
   - saves `public/vo/*.wav`;
   - rewrites `src/timeline.json` (scene lengths and per-word timings) and `script.txt`.

   Scene lengths and on-screen cues follow the voice automatically. Scenes look up the frame of a spoken word with `cue('scene', 'word')`, so if you reword a line, check that the cue words in the scene file still occur in the new line (each cue has a fallback frame).

   If the new script runs over 40 seconds, the script stops with an error. Shorten the text or raise the rate, for example `VO_RATE=+42% npm run vo`. To use the other voice, run `VO_VOICE=ar-AE-HamdanNeural npm run vo`.
4. **Then run `npm run render`.**

## Other settings

- **Colors, easing, safe zone, crossfade length:** `src/theme.ts`.
- **Music level:** `MUSIC_VOLUME` in `src/Reel.tsx`. Set it to 0 to mute.
  - The bed is the ambient pad synthesised in `../miran-gold-tensions/public/sfx/bed.wav`, so it is royalty-free.
  - `npm run bed` rebuilds `public/music/bed.wav` from it: looped to 40 seconds, with fades.
- **Fonts:** Cairo 400/600/700/800 (Arabic and Latin subsets), with Noto Sans Arabic as fallback. Both are bundled in `public/fonts` from `@fontsource` and loaded in `src/fonts.ts`. Nothing is fetched at render time.
- **Logo:** `public/logo.png` is the Miran Gold logo used in the earlier reels in this repo, copied byte for byte. It is drawn with `<Img>` and no filters. The glow and rings are separate layers behind it.

## Where things live

| File | What it does |
| --- | --- |
| `src/Reel.tsx` | Puts the scenes on the timeline, with crossfades, the logo, the footer, film grain and audio |
| `src/scenes/*.tsx` | The 7 scenes: Hook, Formula, Example, Move (price chart), Calc, Takeaway, EndCard |
| `src/components/Background.tsx` | Charcoal background, gold glow, parallax light streaks, the light sweep and the grain |
| `src/components/Brand.tsx` | The small top logo, plus the disclaimer footer shown in the last two scenes |
| `src/timeline.ts` / `src/timeline.json` | Scene timing generated from the voice-over |

## Layout rules

- Nothing important sits in the top 150px or the bottom 250px (Instagram UI).
- The small logo sits just under the top safe line. The disclaimer sits just above the bottom one.
- Text enters from the right and moves left (RTL), one word at a time, so Arabic letters always stay joined.
