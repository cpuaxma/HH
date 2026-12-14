# Miran Gold reel: Bitcoin vs Gold — هل بيتكوين هو الذهب الرقمي؟

A 35-second vertical (1080×1920, 60fps, 2100 frames) Arabic reel in a cyberpunk neon style, built in Remotion.
It has an Arabic voiceover and synthesised sound effects. There is no music.

- **Language rules:** Modern Standard Arabic voice and on-screen text. "Miran Gold" is always in English. Every number on screen uses English digits (5000, 17, 21,000,000, 2009, 2026).
- **Palette:** electric cyan `#00F0FF`, hot magenta `#FF2BD6`, neon gold `#FFC83D`, violet `#7A3CFF` (in `src/theme.ts`). Gold is warm neon gold, Bitcoin glows cyan and magenta.

## Render

```
npm install
REMOTION_BROWSER=/path/to/chrome-headless-shell npx remotion render BitcoinVsGoldAR out/bitcoin-vs-gold-ar.mp4 --codec=h264 --crf=18
npm run export:phone   # loudness-normalised, phone-friendly copy (the committed bitcoin-vs-gold-ar.mp4)
```

`REMOTION_BROWSER` is optional. Without it, Remotion downloads its own headless Chrome the first time. Fonts (Cairo, Orbitron) come bundled through @fontsource, so a render never fetches fonts.

- **Preview a frame:** `npx remotion still BitcoinVsGoldAR out/still.png --frame=1116`
- **Live preview:** `npm run studio`
- **Render time:** about 15 minutes on 4 CPU cores.

## Timeline

| Scene | Time | What happens |
|---|---|---|
| 1 · Hook | 0–9.2 s | Black screen. The gold bar and the Bitcoin coin slam together: flash, shockwave through the rain, and the city's neon signs flicker on one after another. The "5000 سنة" and "17 سنة" holo tags assemble from particles, then the huge two-line title «الذهب / الرقمي؟» glitches in. |
| 2 · Gold is rare | 9.2–13.0 s | The vault door unlocks and rolls apart. The camera flies down a neon vault past gold bars turning on holographic pedestals («نادر»). A whip-pan reveals a printing machine that tries to print gold: sparks, a glitching wireframe bar, then a red neon ERROR («لا يمكن طباعته»). |
| 3 · Bitcoin is rare | 13.0–19.6 s | A scrolling cyber-grid. Coins stream into a holographic counter that races to 21,000,000 and slows down. A neon padlock drops and slams shut («الحد الأقصى»). |
| 4 · The difference | 19.6–24.7 s | Split screen with a lightning-bolt divider. Left: a neon hand holding a gold bar («يُلمس»). Right: a hand holding a phone with a floating Bitcoin hologram («رقمي»). The sides pulse in turn with the voice. |
| 5 · Time test | 24.7–29.8 s | A fast neon timeline sweeps from 3000 BC (ق.م) to 2026 while a year HUD races. The gold bar gathers dust but keeps shining. The coin appears at 2009, surrounded by flickering question marks that collapse into a glowing check mark. |
| 6 · CTA | 29.8–35 s | The bar and the coin orbit each other faster and closer, then merge in a flash into the Miran Gold logo in neon gold, with «أيهما أقوى؟», the "Miran Gold" wordmark and «اكتب رأيك في التعليقات». |

Transitions are glitch cuts (into scenes 2, 4 and 6) and light-streak wipes (into scenes 3 and 5). Nothing fades.

## Motion

- **Weight:** objects enter with ease-in and settle with springs and overshoot (`src/motion.ts`: `springy`, `backOut`, `wobble`).
- **Camera:** every scene has a constant slow push-in. Punch-zooms (`punch`) and shakes (`shake`) hit on impacts. Scene 2 has a whip-pan with horizontal motion blur, and scene 5 blurs during the time sweep.
- **Text:** `src/components/NeonText.tsx`. Text enters with a glitch (RGB split and sliced offsets) and a neon power-on flicker, and exits with a pixel dissolve (a mask grid plus drifting pixels). Arabic animates as whole words, so the letters always stay joined.
- **Always on:** rain (`src/components/Rain.tsx`, canvas) with splash ripples on the wet street, scanlines, grain, vignette and rare micro-glitches (`src/components/Fx.tsx`).

## Sound

- **Voiceover:** `public/vo/line-1..6.wav`, Microsoft neural TTS (`ar-SA-HamedNeural`, +18%). The script and timings are in `voiceover-script-ar.md`. To regenerate, run `scripts/make-voiceover.sh` (needs `pip install edge-tts`). The visual beats are tied to the TTS word timings (`BEATS` in `src/theme.ts`, with the raw timings in `public/vo/*.words.json`). If you change the voice, update `BEATS`.
- **Effects:** `scripts/make-sfx.py` (numpy + scipy) synthesises all 39 effects into `public/sfx/`. They are original sounds with no library samples and no musical bed. Among them: the deep impact, the electric zap, the rain bed, the neon buzz-clicks, metal clinks, the vault hiss and clunk, the error buzz, sparks, the decelerating counter ticks (computed from the same curve as the counter), the lock clank, the lightning swoosh, the metallic ring, the digital chirp, the time-warp whoosh, the chime, a noise-only riser and the final hit.
- **Cues:** `src/sound.tsx` places every effect from the same constants as the visuals, so retiming a beat moves its sound too. `SFX_MASTER` sets the effects level under the voice.
- **Loudness:** `npm run export:phone` normalises the mix to about −14 LUFS with a −1.5 dBTP ceiling.

## Facts to check before posting

- **Bitcoin's age:** "17 years" counts from the genesis block (3 January 2009). That is correct through 2 January 2027. From then on it is 18.
- **Gold's age:** "5000 years" is the usual rounded figure for gold's use as money and adornment.
- **Supply cap:** 21,000,000 BTC is the protocol's cap.
