# Change log against the brief

## Data
1. **Year-end dates:** the brief's figures for 1980, 2010, 2020 and 2025 are the **30 December** LBMA PM prices. LBMA published no PM price on 31 December in those years. The prices are unchanged; only the dates in the table moved.
2. **2000 price not confirmed (flagged):** $274.45 appears on 28 Dec 2000 in one table, and it isn't clear whether it is the AM or PM fix. The last listed fix of 2000 is **$272.65** (29 Dec), so the film uses $272.65. The caption "نحو $7,300" holds either way ($7,294 or $7,342).
3. **2025:** $4,367.80 is confirmed by two secondary sources only; the licensed LBMA/ICE archive could not be reached. A 31 Dec spot close of $4,339.65 would still give "more than $116,000".
4. **Live price:** spot on render day (Sat 12 Dec 2026, the last traded level of Fri 11 Dec) was about **$3,730** (Kitco $3,729.80, goldprice.com $3,730.84, MarketsGrid $3,731). That gives $99,786, or 99.8x, so "~$100,000" and "~100x" were **kept**. They stay true while spot is between $3,551 and $3,925. Check again on the day you post: gold fell 3.9% in one session this week.
5. **Counter values** are the rounded claims (15,000+, ~7,300, 37,000+, 50,000+, 116,000+, ~100,000), not the raw computed values, so the counter never contradicts the caption next to it.

## Text
6. **Captions over 7 words were split, not reworded:**
   - The hook (9 words) became "اشتريت ذهبًا بـ $1,000 سنة 1971..." plus "كم صارت اليوم؟". The question crosses the cut into shot 2 (3.0–5.6 s) so both lines get at least 2.5 s. The shot 2 caption moves to 5.5–8.1 s.
   - "2010 … | 2020 …" (8 words) became two captions of 3 s each, with the counter stepping between them.
   - The "Today" line (11 words) became two captions: 29.4–32.1 s and 32.1–35.0 s.
7. **Bidi:** Arabic letters before digits turn the `$` into a trailing sign ("15,000$"). Every dollar amount is now wrapped in an LTR isolate, so it reads "$15,000".
8. **Slate year for "Today"** is **2026**.

## Brand
9. **Logo path:** there is no `/assets/logo.png` in the repo. The end card uses the Miran Gold logo that the earlier Miran Gold reels in this repo use, copied byte for byte (`public/logo.png`, from `miran-gold-history/public/logo.png`). If you have a different master file, drop it in at `public/logo.png`.

## Footage and sound
10. **No paid API calls were made.** The repo has no `.env` and no API keys, and the build machine's network cannot reach the Kling or Runway API hosts. Google's Gemini API (Veo plus the image model) is reachable. `scripts/generate.py` is a dry run until you pass `--spend` with a budget cap.
11. **Until footage exists, the edit renders as an animatic** with labelled placeholder plates (`out/animatic.mp4`). `npm run render` (to `out/final.mp4`) refuses to run while any plate is a placeholder.
12. **Sound** is synthesised in `scripts/make_sfx.py` from filtered noise and inharmonic partials, so it is original and licence-free and uses no library samples. There is no music and no melodic material. The register "ding" is a single struck inharmonic bell. The mix measures about -19 LUFS integrated, with a -3 dBFS true-peak ceiling.
13. **The Investor's ageing:** the story spans 55 years, so the Investor ages from his early 40s to his late 50s across the eras (grey at the temples, then a silver beard). Ask if you want strict, realistic ageing instead.
14. **The vault guard** appears in shot 5. His nod is an optional 1-second insert (shot `7b` in the prompt pack) and is not in the cut unless you want it.
