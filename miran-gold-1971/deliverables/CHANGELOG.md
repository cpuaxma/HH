# Change log

## 2026-12-12: v0.1 pipeline and draft (no paid APIs used)

### Data (see data-table.md)
- **Verified.** Every brief price has at least two sources, and all 10 spoken claims pass in `scripts/compute.py`.
- **Year-end means the last LBMA PM fix of the year.** LBMA usually holds no PM auction on 31 Dec, so the brief's figures are actually dated 30 Dec 1980, 28 Dec 2000, 30 Dec 2010, 30 Dec 2020 and 30 Dec 2025. The 1970 base is 31 Dec 1970. All values match the brief.
- **Live spot was lower than the brief said.** Render day (12 Dec 2026) is a Saturday, so the latest is Friday 11 Dec, which closed at about $3,730 (sources quoted $3,698–$3,731), not $3,730–$3,780. That gives a value of $98,924–$99,824 and a multiple of 98.9–99.8x, so "نحو 100 ألف" and "نحو 100 ضعف" still hold. Script unchanged.
- **Counters.** "More than" claims land on the value rounded down to the thousand ($15,000+, $37,000+, $50,000+, $116,000+). "About" claims land on the rounded value (~$7,300, ~$100,000, ~100x).

### Script
- **Wording.** Unchanged from the brief. Added a spelled-out spoken form for the TTS (numbers in Arabic words). Captions keep English digits.
- **Timing.** Scene boundaries now follow the voice, because the full script is about 112 words and likely too long for the fixed slots. Fallback trims are listed in script.md but not applied.

### Build
- **Remotion project** at 1080×1920, 30fps, 1185 frames (39.5 s): painted stills with push-ins and pans; dust, rain, glint and paper particle layers; gouache paper texture, film grain and vignette; crossfades.
- **Counter.** A rolling odometer counter whose wheels carry properly and blur by speed. It is gold when rising and rust while falling, and the year label switches when the voice names the year.
- **Captions** in Amiri Italic (true Arabic italic), as an SRT and burned in.
- **End card.** `miran-gold-reel/assets/logo-source.jpg` byte-for-byte, scaled only, on a background matched to the logo's own near-black. "Miran Gold" in English, plus the disclaimer.
- **Sound.** All 14 SFX are synthesized with numpy: royalty-free, no music. The ElevenLabs SFX upgrade script is ready but has not been run.
- **Finishing.** The final export is trimmed to exactly 39.5 s (the AAC padding had made it 39.509 s) and normalized to -14 LUFS / -1.5 dBTP.

### Not done yet (waiting on approval and keys)
- Scene art: the draft uses placeholder frames marked PLACEHOLDER.
- ElevenLabs voiceover, and with it the VO-synced captions.
