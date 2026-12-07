# Miran Gold reel: يوم تداول من 23 ساعة

A 45-second vertical (1080×1920, 30fps) Arabic explainer in **cutout animation**: "The 23-hour trading day: what changes for traders now that US stocks trade almost around the clock." Built in Remotion (React), so Arabic shaping and right-to-left order come from Chromium. The font is Cairo, bundled through `@fontsource`, so nothing is fetched at render time.

Output: `/out/miran_gold_23h_trading.mp4` (H.264 High, yuv420p, CRF 14 capped at 24 Mbps, AAC 320k, faststart). A copy also goes to `out/`.

## Render

```
npm install
npm run render          # -> /out/miran_gold_23h_trading.mp4
```

- `npm run studio`: live preview in Remotion Studio.
- `node scripts/stills.mjs out/stills 0.5 30,330,560`: quick QA stills at any frames.
- `node scripts/make-audio.mjs`: regenerates the synthesized music bed and paper SFX in `public/`.

## Voice-over: where to drop the file

Put the Arabic VO at **`public/voiceover.mp3`** and run `npm run render` again. The reel picks it up on its own:

- The VO starts at `AUDIO.voiceover.offsetSec` (0 by default) and plays once over the whole reel.
- The music ducks from `volumeAlone` (0.55) to `volumeUnderVo` (0.14).
- With no VO file, the reel renders with subtitles, music and SFX, and the VO slot stays silent.

Recording guide: `voiceover-script-ar.md`. It has each line with its time window.

## Timing: one file

Every timing is in **`src/config.ts`**:

- `SCENES`: each scene's start and end (absolute seconds), its transition (`slideLeft`, `slideRight`, `tearUp`, `tearDown`, `fold`) and its `beats` (seconds from the start of the scene: when the clock fills, when cards pop, when the character reacts).
- `SUBTITLES`: the burned-in cues (absolute seconds). Retime them to the recorded VO.
- `TRANSITION_SEC`, `AUDIO`, and the SFX hit lists.

The total length is the `end` of the `cta` scene. Keep it between 43 and 50 seconds. If the recorded CTA line runs longer than 3 seconds, raise `cta.end` (for example to 47) and the last subtitle's `end` with it.

## Where things live

- `src/scenes/S1Hook.tsx` … `S7Cta.tsx`: one component per scene.
- `src/components/Trader.tsx`: the cutout trader rig. It has separate head, torso, legs, upper arms, forearms and hands that pivot at the joints. Poses are keyframed with `poseAt()`, which supports ease, back (overshoot) and snap.
- `src/components/Paper.tsx`: the paper look. It has SVG filters for rough edges, fibre texture and drop shadows, plus `PaperCard` (crisp text on rough paper) and the grain overlay.
- `src/components/Clock.tsx`: the 24-segment clock. The 20:00–21:00 slot is the one that stays dark.
- `src/components/Transition.tsx`: the paper slide, torn-paper wipe and fold-down transitions.
- `src/components/Subtitles.tsx`: subtitles on a cream paper strip, with their bottom edge 272px above the bottom of the frame.
- `src/theme.ts`: the palette. Charcoal, gold `#D4AF37` and cream. Muted red and green are used only in the close/reopen scene.

## Rules kept

- All on-screen and subtitle text is Arabic (MSA), except "Miran Gold" (always English) and "NYSE Arca", which is spelled that way in the supplied script.
- Every number uses English digits (0–9).
- The script's "8:00 PM / 9:00 PM" cards read "8:00 / 9:00 مساءً", so the cards stay in Arabic.
- The top 250px and bottom 250px stay free for the Instagram UI.
- `public/logo.png` is the Miran Gold logo used in the other reels in this repo. If `/assets/logo.png` exists at render time, `npm run render` copies it over byte-for-byte first. The logo is shown unmodified, with only a drop shadow behind it.
