# Miran Gold reel: Bitcoin vs Gold, هل بيتكوين هو الذهب الرقمي؟

A 60-second vertical Arabic reel built in Remotion (1080×1920, 24 fps, 1440 frames), in a "futuristic storybook" style. The whole video is a pop-up book: paper-cut layers with soft drop shadows, watercolor washes, paper grain and gold-foil edges, with holograms, light circuits and glowing coins inside it. Each scene is a page, and the transitions are page curls. The book slams open at the start and closes on the logo at the end.

- Characters: **Gold**, a wise gold bar with kind eyes, cream brows and moustache, an engraved meander band and sparkling dust of age (`src/components/GoldChar.tsx`). **Bitcoin**, a young orange coin with glowing teal circuit lines and a spark trail (`src/components/BtcChar.tsx`).
- Audio: an Arabic voiceover and synthesised sound effects. There is no music.
- Palette (`src/theme.ts`): indigo #1B1B4B, gold #F5B82E, cream #FFF4DC, teal #2EE6D6, coral #FF5C8A, orange #FF9F43. Gold is always warm gold. Bitcoin is always teal and orange.
- Numbers use English digits, and "Miran Gold" is always written in English. The logo in `public/logo.png` is the supplied file, shown unmodified.

The script, the on-screen text and a sound cue sheet per scene are in `voiceover-script-ar.md`.

## Render

```
npm install
npx remotion render BitcoinVsGoldAR out/bitcoin-vs-gold-ar.mp4 --codec=h264 --crf=18
```

- **Browser:** Remotion downloads its own headless Chrome the first time. To use one you already have, pass `--browser-executable=/path/to/chrome-headless-shell` or set `REMOTION_BROWSER`.
- **Preview stills:** `npx remotion still BitcoinVsGoldAR out/still.png --frame=700`
- **Live preview:** `npm run studio`

## How the timing works

The voice drives the timing.

1. `scripts/make-voiceover.py` voices each scene's line with edge-tts (`ar-SA-HamedNeural`). It shortens long pauses and raises the speed only as far as each line needs to fit its slot. It writes `public/vo/s1…s8.wav` and `src/vo.json`, which holds the per-word timings.
2. `src/timeline.ts` lays out the scenes from those lengths: a page turn after each line, and the book closing over the end of scene 7. `wordAt(scene, word)` gives the frame on which a word is spoken. Every text pop and hero action is keyed to a word this way.
3. Each scene exports its sound cues from the same constants it animates with. `src/sound.tsx` puts them on the timeline, so retiming a scene moves its sounds with it.

If you change a line in `make-voiceover.py`, run `npm run voiceover`. The scenes follow the new timing. If you rename a word that a scene looks up, update that scene's `T` object.

## Regenerating assets

- `npm run voiceover`: Arabic voice clips and word timings. Needs network access to Microsoft's TTS endpoint, plus `pip install edge-tts soundfile`.
- `npm run sfx`: all the sound effects, from `scripts/make-sfx.py` (numpy only, seeded).
- `npm run textures`: paper grain and watercolor blooms in `public/tex/` (numpy, scipy, pillow).

## Where things live

- `src/Video.tsx`: the book (desk, gilded page block, cover on its hinge), the page curls between scenes, the opening flash and the grain.
- `src/components/Book.tsx`: the cover, the page-curl geometry (a corner fold toward the spine on the right, as in an Arabic book) and the flap shading.
- `src/components/Stage.tsx`: parallax depth layers (`Layer`), pop-up folds (`Fold`) and placement helpers.
- `src/components/Fx.tsx`: dust, stars, spark bursts, glows, light circuits (`Vine`) and the hologram panel (`Holo`).
- `src/scenes/S1Hook.tsx` … `S8End.tsx`: one file per page, each with its `T` timing object and its sound cues.
- `src/motion.ts`: easing, the text pop (80% → 105% → 100%), spring settle, squash and stretch, blinks.

The map in scene 5 is drawn from `world-atlas` land-110m with d3-geo. The beam goes from Dubai to London.
