# Fear & Greed — tarot reel (Miran Gold)

A 40-second vertical video (1080×1920, 30fps, H.264 + AAC) about fear and greed in investing, told as a spread of illustrated tarot cards. The on-screen copy is in Arabic. It has an Arabic voiceover (the script in `voiceover-script-ar.md`) over synthesized sound effects, with no music.

**Final video:** [`output/fear-greed-tarot.mp4`](output/fear-greed-tarot.mp4)

## Scenes

| Time | Card | What happens |
|---|---|---|
| 0–5s | 0 · THE INVESTOR | The candles light. A card back slides in, glows and flips in 3D with a light sweep. The traveller at the cliff edge draws on in ink, then the colour blooms. Two empty slots draw on, then card backs are dealt into them. |
| 5–14s | 1 · GREED | A coin is tossed from the Investor's sun and becomes Greed's rising sun as the card flips. Greed leans in and whispers in crimson rings and tendrils. A golden vine-chart climbs, and coins and petals fall. |
| 14–23s | 2 · FEAR | A crimson drapery wipe. The Fear card flips: moon, tower, frosted irises and thistles. Fear trembles and whispers in blue. A heartbeat starts, the vine withers and crashes, a Tower crack runs through the border, and the hand hovers over SELL. |
| 23–32s | 3 · THE PLAN | Fear's moon shrinks to a crescent, becomes a radar ring and opens as an iris. The cards slide apart and the golden card flips in. Greed and Fear freeze, turn to gold foil and dissolve as particles into its border, and the crack heals with gold. A wax seal (THE PLAN) stamps down and three checklist flowers bloom. |
| 32–36s | Close | The cards fan out, the golden card rises and the camera pulls back. An iris closes and reopens on the end card: "Miran Gold" in gold-foil lettering with a shimmer sweep. |
| 36–40s | Outro | The call to action from earlier Miran Gold outros, in the tarot style. A gold paper plane (the Telegram motif) flies out of the end card on a star-dust trail and lands in the banner's medallion. "انضم إلى مجموعة Miran Gold" and "الرابط في البايو." write on word by word. A gold ribbon button, "انضم على تيليجرام", pops in with a foil glint and a gentle pulse. A hand from a cloud draws on and points down to the bio. |

## How it is built

Everything is drawn on one `<canvas>` by `renderFrame(t)`. That function is deterministic, so any frame can be rendered on its own. GSAP supplies every ease (`gsap.parseEase`: back, elastic, expo, power).

- `src/lib.js`: tweens, noise, a path builder that tracks path length, and the **INK** system. Contours draw on with a stroke-dash, then the colour fills bloom in behind them.
- `src/card.js`: aged card stock and grain, the gold-foil border (engraved chevrons, speckle, moving glint), the ornate card back, and the **3D flip**. The flip slices each card into 72 perspective-projected strips and adds a light sweep and paper thickness.
- `src/art-*.js`: the four card illustrations, built from hand-written paths with hatching. They include blinking, breathing, rippling drapery, swaying flowers and twinkling stars.
- `src/scene.js`: camera moves, card choreography, whispers, falling coins, gold particles, the drapery wipe, the crescent-to-radar-ring iris, the end iris, candles with flicker, and the Arabic text cartouche.
- `src/timeline.js`: the Arabic script, word timings and the sound-effect cue sheet. The renderer and the audio share this one timeline.
- `tools/sfx.py`: synthesizes all 108 sound effects with numpy/scipy, from noise and sine waves only, with no samples: card slide and snap, flip whoosh, candle crackle, quill scratch, vine rustle, wordless whispers, ring pulses, coin clinks, chart rise, glass crack, heartbeat, parchment, wax stamp and a gold chime.
- `tools/voiceover.py`: voices `voiceover-script-ar.md` with the Microsoft neural voice `ar-SA-HamedNeural` (edge-tts). Each blank-line block is one scene and starts at that scene's slot (`SLOTS`). A block that would run past its slot is re-spoken faster, up to +28%, and long pauses are trimmed to 0.2 s. It writes `build/vo.wav`.
- `tools/mix.py`: lays the voice over the effects and ducks the effects 8 dB while the voice speaks. The result is about -16 LUFS with a -1 dBFS peak.
- `tools/render.js`: renders every frame in headless Chromium, encodes with ffmpeg and muxes in the audio. It mixes in the voiceover, and generates `build/vo.wav` first if it is missing. Pass `--no-vo` for effects only.

**Arabic text:** Chromium's text engine (HarfBuzz) shapes it, using `direction = 'rtl'`. The words are laid out right to left and revealed one at a time with a right-to-left wipe, a rise and a glow. Each word is drawn whole, so its letters stay connected even while it is revealed.

**Fonts** live in `fonts/` (all under the SIL OFL): Cairo for the Arabic, Cinzel for the card numbers and titles, and Playfair Display for the "Miran Gold" wordmark. Nothing loads from the network.

## Commands

```
npm install                                  # installs gsap (a copy is also in src/vendor)
pip install numpy scipy edge-tts
SSL_CERT_FILE=/path/to/ca.pem python3 tools/voiceover.py voiceover-script-ar.md build/vo.wav   # optional; SSL_CERT_FILE only behind a TLS proxy; 3rd arg picks another voice, e.g. ar-EG-ShakirNeural
node tools/render.js                         # full render -> output/fear-greed-tarot.mp4 (about 3 min)
node tools/preview.js /tmp/pv 3 9.5 27.4     # still frames for checking
```

You can also open `src/index.html` in a browser for a live loop, or add `?t=12.5` to the URL to freeze one frame.

## Editing

- **Timing:** `src/timeline.js` holds the scene text windows (`a` to `b` is when the words reveal, and `open`/`close` set the banner roll), the whisper times and the sound cues. `cardStates()` and the `*State()` functions in `src/scene.js` hold the card moves and the per-card animation states.
- **Voiceover:** edit `voiceover-script-ar.md` (keep the tashkeel and one blank line between scenes), delete `build/vo.wav`, then render again. The run prints each block's length against its slot and flags any that run long.
- **Highlighted words:** in `SCRIPT`, a word prefixed with `|` gets the scene's accent colour.
- **Outro:** the `cta` entry in `SCRIPT` holds the text. `¶` starts a new line, `sizes` scales each line, and `button` is the ribbon label. A non-breaking space keeps "Miran Gold" together, so it reads left to right inside the Arabic line. The plane, button and hand are in the "outro" section of `src/scene.js`.
