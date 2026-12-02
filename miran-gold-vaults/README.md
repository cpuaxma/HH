# Miran Gold: أغرب أماكن تخبّي فيها الدول ذهبها

A 39.8-second, 9:16 (1080×1920, 30fps) Arabic explainer reel in a papercut / layered paper-craft diorama style, built with Remotion (React + TypeScript).

**Output:** `output/miran_gold_gold_vaults.mp4` (H.264, CRF 18)

| # | Scene | Time | Composition |
|---|---|---|---|
| 1 | Hook: Manhattan cut open like a cake, dolly down to the vault | 0–5s | `Scene1-Hook` |
| 2 | New York Fed: cart of bars moving between cages, "80 ft" depth marker | 5–16s | `Scene2-NewYork` |
| 3 | Bank of England: two bars on a museum pedestal, huge stack behind | 16–25s | `Scene3-London` |
| 4 | Fort Knox: round vault door, no-entry sign, crowd looking up | 25–33s | `Scene4-FortKnox` |
| 5 | CTA: Miran Gold logo rising from a gold stack | 33–39.8s | `Scene5-CTA` |

`Master` is the full reel. In Remotion Studio, each scene is also its own composition under *Scenes*, with its subtitles and audio.

## Commands

```bash
npm install
npm run studio        # preview
npm run check         # facts/timings/brand guard + typecheck
npm run render        # -> output/miran_gold_gold_vaults.mp4, then prints the ffprobe duration (trims if > 40.0s)
```

`npm run render` runs `npx remotion render Master output/miran_gold_gold_vaults.mp4 --codec=h264 --crf=18` and then `tools/verify-duration.mjs`.

## Files

```
facts.json          every number on screen, with source + date (the only place numbers come from)
script.ar.txt       Levantine voice-over script, one line per section with its time slot
timings.json        word-by-word timings (karaoke subtitles + music ducking)
image_prompts.md    a Midjourney-style prompt for every layer of every scene
scenes/             Scene1Hook … Scene5CTA, plus Master.tsx (master + per-scene wrappers)
src/                Root.tsx (compositions) and lib/ (camera/parallax, subtitles, wipe, audio, facts)
assets/             Remotion's public folder
  layers/sN/{sky,far,mid,hero,fg}.png   5 transparent layers per scene (placeholders for now)
  logo.png          Miran Gold logo
  music.mp3         background music (placeholder, synthesised)
  voiceover.mp3     voice-over slot (absent until you add one)
  paper-grain.png   static paper texture overlay
tools/              placeholder art, music, timings, ElevenLabs voice, fact check, duration check
```

## Replacing the art

Generate the layers with `image_prompts.md` and save them over the files in `assets/layers/sN/` under the same names. The prompt file gives the key coordinates (street line, vault centre and so on) so the live overlays line up: the "80 ft" marker, the London spotlight ring, the turning vault door and the logo. `npm run placeholders` regenerates the placeholder art but **skips any PNG you replaced**. Pass `--force` to overwrite those as well.

## Motion

- Everything moves with `Easing.inOut(Easing.cubic)` or `spring()`; nothing is linear.
- Each scene has a slow camera push-in (scale 1.00 → 1.08) and parallax: each layer drifts and zooms in proportion to its depth (sky 0 … foreground 1.4).
- The hero layer has a 2.5px paper "breathing" float, a cubic in-out ping-pong.
- Each layer casts a soft drop shadow on the layers behind it (CSS `drop-shadow`, stronger for nearer layers).
- Scene 1 is a vertical dolly through 1080×3600 layers, and each layer travels at its own speed.
- Transitions are a 0.5s paper-slide wipe. The next scene slides in from the left as a sheet with a torn cream edge and shadow, overlapping the outgoing scene, which drifts right and dims.
- Text fades in and rises 24px over 0.35s, staggered, and the cards appear when their number is spoken (cues come from `timings.json`).

## Subtitles, numbers, brand

- Karaoke subtitles are built word by word from `timings.json`. Upcoming words are dimmed, spoken words turn white, and the current word gets a gold pill. They are set in Cairo (bundled through `@fontsource/cairo`, no network needed), RTL, white on a dark rounded box.
- **Numbers come only from `facts.json`.** Number words in `timings.json` carry a `fact` path, and the subtitle shows the formatted fact rather than the script text. The cards call `fact('…')` in the same way. `npm run check` fails if a number in the script doesn't match `facts.json`, if any Arabic digit is hard-coded in the code, or if the brand is written in Arabic letters.
- "Miran Gold" is always in English (an isolated LTR run inside the Arabic text).

## Voice-over and music

- **With an ElevenLabs key:** `ELEVENLABS_API_KEY=… ELEVENLABS_VOICE_ID=<an Arabic-capable voice> npm run voiceover`. This generates each section, speeds it up if needed (at most 1.3×) to fit its slot, writes `assets/voiceover.mp3`, and replaces `timings.json` with the real word alignment. Re-render afterwards.
- **Without a key:** `assets/voiceover.mp3` is left empty and the reel runs on the estimated `timings.json` (`npm run timings` rebuilds it from `script.ar.txt`). Any recorded MP3 of 39.8s or less dropped at that path is picked up automatically. Retime `timings.json` to match the recording.
- **Music:** `assets/music.mp3` is a synthesised placeholder bed (`npm run music`). Replace it with a licensed track. With a voice-over present, it plays at 0.20 and ducks to 0.06 under each spoken span (eased 0.25s down, 0.45s back up). Without a voice-over, it plays at 0.26. It fades in and out at the ends.

## Before publishing

The figures in `facts.json` are as supplied in the brief. The source pages could not be fetched from the build machine, so check them against newyorkfed.org, bankofengland.co.uk and usmint.gov. The Bank of England and US Mint entries have no "as of" date (`as_of: null`). Add one and it appears in the source line.
