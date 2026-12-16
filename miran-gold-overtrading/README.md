# Miran Gold reel: 10 صفقات. بلا خطة. (Arabic)

The Arabic version of the 10-second "10 TRADES. NO PLAN." clip (`source/original.mp4`, 720×1280, 24 fps). Output: `out/miran-gold-overtrading-ar.mp4`, 1080×1920, 24 fps, about 15.7 s, with an Arabic voiceover.

## What changed from the original

- **Captions** are in Arabic; numbers stay in Western digits (10, 1, $50).
  - Hook: «10 صفقات.» / «بلا خطة.» Each word fades in exactly as the English word it replaces, using the brightness and glow curves measured from the original frames. The fade-out is measured the same way.
  - Balance card: «الرصيد» and «تداول مفرط = نزيف بطيء» are tracked to the card through the zoom (ECC affine), revealed word by word like the original, and motion-blurred on the zoom frames.
  - Small "TRADE EXECUTED" pop-up in the hook: «تم تنفيذ الصفقة» and «تداول مفرط = نزيف بطيء», tracked in perspective (ECC homography).
  - Scene 3: «1 صفقة جيدة» / «تغلب 10 عشوائية», with the same block fade-in.
- **The English text is removed**, not covered. The caption's glow was fitted as a sum of three Gaussians. The caption zone is blanked, and line art that stays brighter than the glow could explain is kept, so the floating squares and lines survive. The card text is filled from its surroundings.
- **Scene 3 is longer** (about 4 s instead of 2.3 s) so the Arabic line fits. Its still tail (source frames 140–179) is slowed down rather than frozen, so the small drifting squares keep moving.
- **Outro**: "QUALITY OVER QUANTITY / DAY 4" is replaced by the Miran Gold outro, using the same motion: the hard cut to one black frame, then the grey-to-white reveal with glow, staggered by a frame. The logo appears with «انضم إلى مجموعة» and a gold «MIRAN GOLD» (Bebas Neue, English). Then a white line-art Telegram pill «انضم على تيليجرام» appears on «على تيليجرام» in the voice, and «الرابط في البايو» on «الرابط». It holds for about 1.5 s after the voice.
- **Audio**: the original track was voice only, so it's replaced by the Arabic voiceover (see `voiceover-script-ar.md`), loudness-normalised to −14 LUFS.
- **No-voice copy** for recording your own voiceover: `out/miran-gold-overtrading-ar-novoice.mp4`, with the CapCut script and cue times in `capcut-voiceover-script.md`.

Small UI labels inside the scene art (BUY/SELL, ACCOUNT BALANCE, the second TRADE EXECUTED window) are left as they are. The first, heavily motion-blurred frame of the zoom keeps its unreadable English smear.

## Build

```
pip install numpy opencv-python-headless pillow soundfile   # + edge-tts to regenerate the voice
./build.sh
```

It takes about 7 minutes on CPU. Intermediate frames go to `work/` (git-ignored; set `WORK=` to move it). The script steps are: `clean_captions.py` (fits the glow and cleans the hook and scene 3), `track_card.py` + `clean_card.py`, `track_popup.py` + `clean_popup.py`, `make_vo.py`, `render.py` (timeline, overlays, outro, encode), and `mix.py`.

Edit the wording in `scripts/render.py` (`A_LINES`, `C_LINES`, the card and pop-up words, and the outro `word_items` / pill label). Edit the voice lines in `scripts/make_vo.py`.

Fonts: Cairo (Arabic) and Bebas Neue (the MIRAN GOLD wordmark), both SIL OFL (`fonts/OFL-*.txt`).
