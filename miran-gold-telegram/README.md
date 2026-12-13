# Miran Gold — Telegram explainer (Remotion)

A silent, 40-second, 1080×1920, 30fps 2.5D explainer reel in Arabic that invites viewers to join the Miran Gold Telegram channel (https://t.me/Mirangold1).

Final render: `out/miran-gold-telegram.mp4` (H.264, 1200 frames = 40.0s, no audio track).

| # | Time | Scene | Component |
|---|------|-------|-----------|
| 1 | 0–4s | Hook: trader alone, six red screens, alerts, flying papers, coffee tipping, spinning clock, shake + fast push-in | `Scene01Hook.tsx` (+ `HookRoom.tsx`) |
| 2 | 4–7s | A gold flash freezes the chaos, screens shut off, logo with gold light sweep | `Scene02Snap.tsx` |
| 3 | 7–15s | Dashboard trades fly into the phone and are copied; toggle switches automatic → manual (finger taps "نسخ") → automatic | `Scene03Copy.tsx` |
| 4 | 15–20s | Spinning newspapers, "عاجل" banner and alert pop-ups, live chart spikes on the news | `Scene04News.tsx` |
| 5 | 20–25s | Calendar pages flip through the week, weekly report slides in, 3D gold bars rise (no figures) | `Scene05Reports.tsx` |
| 6 | 25–30s | Silhouettes around a glowing table, network links, lightbulb moment, book/chart/cap/target icons | `Scene06Community.tsx` |
| 7 | 30–33.5s | Spinning 24-hour clock with 24/7, headset badge, chat bubbles with late-night timestamps | `Scene07Support.tsx` |
| 8 | 33.5–40s | Gift box opens (coins, light beam, copy icon), paper plane flies into the Telegram button, end card with logo, t.me/Mirangold1, "الرابط في البايو" and the risk footer | `Scene08Cta.tsx` |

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
npm run render:vo       # out/miran-gold-telegram-vo.mp4: same video, only the opening question captioned (for recording a voiceover)
npm run subs            # captions.srt + voiceover-script.txt
```

If Remotion can't download its Chromium (offline or firewalled), point it at an existing one:
`REMOTION_BROWSER=/path/to/chrome-headless-shell npm run render`.

## Layout

- `src/config.ts`: all timings and on-screen text
- `src/theme.ts`: colors (gold `#D4AF37`, navy night palette), font (Cairo), easings
- `src/timing.ts`: seconds↔frames, beats, caption parsing and word timing
- `src/components/`: `Camera` (2.5D parallax stage and layers), `Atmosphere` (glow, dust, light rays, vignette, grain), `Captions`, `SceneShell` (transitions), `Logo`
- `src/components/Kit.tsx`: shared pieces (drifting camera, night backdrop with floor grid, glass panels, coins, logo reveal)
- `src/scenes/`: one component per scene; `HookRoom` is the trader's office, shared by scenes 1 and 2

## Logo

`assets/logo.jpg` is the supplied Miran Gold logo, copied byte-for-byte from `miran-gold/assets/logo.jpg`; `public/logo.jpg` is the same file. It is never redrawn: `Logo.tsx` only scales it and shows it through a circular window that follows its gold ring. The brief mentions `./assets/logo.png`, but no such file exists in the repo. To use a different file, drop it in `public/` and update `Logo.tsx`.
