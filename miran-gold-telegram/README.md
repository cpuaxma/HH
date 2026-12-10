# Miran Gold — Telegram explainer (Remotion)

A silent, 40-second, 1080×1920, 30fps 2.5D explainer reel in Arabic that invites viewers to join the Miran Gold Telegram channel (https://t.me/Mirangold1).

**Status:** scaffold and scene 1 (hook) are finished. Scenes 2–8 currently render a placeholder background (captions already run for the full 40 seconds).

## Edit timings and text

Everything editable is in **`src/config.ts`**:

- `SCENES`: start/end of each scene (seconds), its entrance transition (`none`, `zoom`, `wipe`, `slide`, `flash`), its captions, and `beats` (key moments inside the scene, relative to the scene start).
- Caption text: wrap a word or phrase in `{braces}` to make it a gold key word. A braced phrase stays together as one unit, which is how `{Miran Gold}` stays in English and reads left to right inside the Arabic sentence. Use English digits only.
- Words light up across the first 62% of each caption chunk (`CAPTION_STYLE.revealShare`). To sync to a recorded voiceover, give a chunk `wordTimes` (one time in seconds per word or braced phrase).
- `END_CARD`: link, "الرابط في البايو" and the risk note.

After editing, run `npm run subs` to rebuild `captions.srt` and `voiceover-script.txt`.

## Commands

```
npm install
npm run studio          # live preview
npm run render          # out/miran-gold-telegram.mp4 (no audio track)
npm run preview:scene1  # out/preview-scene1.mp4, frames 0-119
npm run subs            # captions.srt + voiceover-script.txt
```

If Remotion can't download its Chromium (offline or firewalled), point it at an existing one:
`REMOTION_BROWSER=/path/to/chrome-headless-shell npm run render`.

## Layout

- `src/config.ts`: all timings and on-screen text
- `src/theme.ts`: colors (gold `#D4AF37`, navy night palette), font (Cairo), easings
- `src/timing.ts`: seconds↔frames, beats, caption parsing and word timing
- `src/components/`: `Camera` (2.5D parallax stage and layers), `Atmosphere` (glow, dust, light rays, vignette, grain), `Captions`, `SceneShell` (transitions), `Logo`
- `src/scenes/`: one component per scene; `HookRoom` is the trader's office, shared by scenes 1 and 2

## Logo

`assets/logo.jpg` is the supplied Miran Gold logo, copied byte-for-byte from `miran-gold/assets/logo.jpg`; `public/logo.jpg` is the same file. It is never redrawn: `Logo.tsx` only scales it and shows it through a circular window that follows its gold ring. The brief mentions `./assets/logo.png`, but no such file exists in the repo. To use a different file, drop it in `public/` and update `Logo.tsx`.
