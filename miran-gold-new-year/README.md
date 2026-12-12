# Miran Gold: New Year reel (2027)

A 39.8-second vertical Arabic reel for the Miran Gold community: 1080×1920, 30fps, 1,194 frames. It's built in Remotion and rendered in headless Chromium, so Arabic text is shaped and joined correctly. It has burned-in Arabic subtitles and synthesized sound effects. There's **no music and no voice-over in the final cut**: the soundtrack is SFX only. The MSA voice-over is still generated and drives the subtitle timing, and it can be switched back on (see Voice-over).

Outputs, at the repo root:

- `out/miran-gold-new-year.mp4`: H.264 High, CRF 17, yuv420p, AAC 192k, `+faststart`.
- `out/preview-frames/`: one 1080×1920 still per scene.
- `out/voiceover-lines.txt`: every VO and subtitle line with its start and end time. The VO is muted in the final cut, but the subtitles keep these timings.

## Scenes

| # | Time | Style | What happens |
|---|------|-------|--------------|
| 1 | 0.0–5.9 | black & gold | Roman-numeral clock at 11:59:55; the glowing second hand trembles tick-tock ("time won't move"). The paper trader at the desk stares at a flat chart with one red candle, coffee steaming, foot tapping. |
| 2 | 5.9–11.0 | black & gold | Clock drops out of focus. Gold numerals 5 → 1 land, each with a shake, glow ring and hit. The readout steps 11:59:55 → 59 → 00:00:00, then a boom and a flash. |
| 3 | 11.0–16.4 | papercut | Paper fireworks; the logo on a gold paper plaque, with sparks and a sheen across the frame; "2027" pops in letter by letter. |
| 4 | 16.4–22.8 | papercut | A city of stacked gold ingots. Five paper traders jump and throw confetti, and green candles rise on a paper chart board. |
| 5 | 22.8–31.3 | papercut | A gold zig-zag chart climbs into the night while the camera follows. Stars flip into coins. Goal badges (profits, opportunities, smart decisions, goals) pop with a ding on the matching VO words. A 2027 flag goes in at the top. |
| 6 | 31.3–35.6 | papercut | Champagne cork knocks over the red candle. A "profit target hit" notification drops in, and the trader jumps for joy. |
| 7 | 35.6–39.8 | papercut | Logo glowing among fireworks, "كل عام وأنتم بخير", and the disclaimer "التداول ينطوي على مخاطر". |

Papercut scenes change with a torn paper sheet sweeping up the frame, which hides each cut.

## Rules followed

- **Arabic:** all text is RTL, set in Cairo, which is bundled in `public/fonts/`. The VO and subtitle wording is the brief's, verbatim. `src/timeline.ts` checks that the subtitle chunks join back to the exact VO line.
- **Numbers and brand:** every number is in English digits, and the brand is always the Latin "Miran Gold".
- **Subtitles:** 58px Cairo Bold, cream on a near-black box with a gold edge. The box's bottom edge is 290px above the frame bottom (340px in scene 7, to leave room for the disclaimer), so the bottom 250px stays clear for TikTok and Instagram UI. Long lines are split at their natural pauses, each part timed to the voice from edge-tts word boundaries.
- **Logo:** shown exactly as supplied, with no recolour, crop or redraw. See the note below.

## Logo note

`./assets/logo.png` doesn't exist in this repo. That folder only holds the Hot Pepper Media logos. This reel instead uses the Miran Gold logo that was already in the repo, `miran-gold-reel/assets/logo-source.jpg`: the brain with gold candlesticks and a rising arrow, inside a gold ring, on black. It's copied byte-for-byte to `public/logo.jpg` and displayed unaltered. To use a different file, put it in `public/` and change `LOGO_FILE` in `src/components/Logo.tsx`. The scene 6 notification uses the same file.

## Voice-over

`scripts/make-vo.py` uses edge-tts with `ar-SA-HamedNeural` at rate +16%, for an energetic news-anchor pace. It writes `public/vo/*.wav`, trims each line's ends, and shortens "..." pauses longer than 0.42s so the whole reel fits under 40 seconds. Word timings go to `src/vo.json`. The countdown numbers are generated one by one, at the normal rate, and placed one per second.

Behind a TLS-intercepting proxy, run `VO_CA_BUNDLE=/path/to/ca.pem python3 scripts/make-vo.py`.

**The voice is off in the final cut.** `"voiceOver": false` in `src/timeline.json` leaves it out of the mix. The subtitles still follow its word timings. To bring it back, set the flag to `true` and run `bash scripts/render.sh`.

## Sound

`scripts/make-audio.py` synthesizes every effect from sine waves and filtered noise with numpy and scipy, so there are no samples and no licences to worry about:

- **Scene 1:** clock ticks, heartbeat and a comic "wah-waah".
- **Scene 2:** a riser, one hit per number, and a boom at zero.
- **Scene 3:** rocket whistles, firework pops, a synthetic crowd cheer and claps.
- **Scene 4:** coin clinks, poppers, party horns and a quiet crowd.
- **Scene 5:** an ascending "achievement" ding for each goal word.
- **Scene 6:** cork pop and fizz, a bonk, a slide whistle, a thud, a notification chime and boings.
- **Scene 7:** shimmer, distant fireworks and one quiet bell strike.

The effects share a room reverb; they're only ducked when the voice-over is switched on. The mix is normalised towards -14 LUFS with a -2.5 dBTP ceiling. With SFX only it lands at about -15 LUFS. It's written to `public/audio/mix.wav`.

## Render

```
npm install
bash scripts/render.sh            # mix audio, render, faststart copy, preview stills, VO list
bash scripts/render.sh --with-vo  # also regenerate the voice-over (needs network)
```

If Remotion can't download its headless Chrome, point it at a local one: `REMOTION_BROWSER=/path/to/chrome-headless-shell bash scripts/render.sh`. A full render takes about 4–5 minutes on 4 cores.

- **Preview in the browser:** `npx remotion studio src/index.ts`
- **Single stills:** `node scripts/stills.mjs build/stills 0.5 120 400 900` (output folder, scale, frame numbers)

## Where things live

- `src/timeline.json`: scene ranges, VO start times and every sound and visual cue. The visuals and the audio script both read it.
- `src/timeline.ts`: frame helpers and the subtitle chunks.
- `src/scenes/ClockStage.tsx`: scenes 1–2. `Burst.tsx`, `Celebration.tsx`, `Wishes.tsx`, `Comedy.tsx` and `Close.tsx`: scenes 3–7.
- `src/components/`:
  - `Trader.tsx`: the paper trader and the candles.
  - `Burst.tsx`: the paper fireworks.
  - `Gold.tsx`: ingots, towers and coins.
  - `Confetti.tsx`
  - `Logo.tsx`
  - `NightSky.tsx`
  - `Paper.tsx`: grain, vignette, wavy layers and the transition sheet.
  - `Subtitles.tsx`

## Fonts

Cairo and Cinzel come from Google Fonts and are under the SIL Open Font License; the licence texts are in `public/fonts/`. Cinzel is used for the Roman numerals, the clock readout and the large countdown and year digits.
