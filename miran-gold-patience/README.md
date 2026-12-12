# Miran Gold: الذهب يكافئ الصبر (Gold rewards patience)

A 39.5-second vertical (1080x1920, 30 fps) Arabic short film. It follows $1,000 put into gold in 1971 through every era to today. There is no voiceover and no music: the story is told with captions, a gold money counter, a film-slate era stamp and layered foley.

- **Status:** the edit, captions, counter, slate, end card, data checks and sound are done. The **footage is not generated yet**: `out/animatic.mp4` uses labelled placeholder plates. See "Footage" below.
- **Docs:** [scene text](docs/scene-text.md) · [verification table with sources](docs/verification.md) · [change log against the brief](docs/changelog.md)

## Commands

```
npm install
npm run verify      # recompute every number from data/prices.json, check each claim, print the table
npm run sfx         # rebuild public/audio/sfx_track.wav from the cue sheet
npm run animatic    # verify + sfx + render with placeholders -> out/animatic.mp4
npm run render      # same, but refuses until every shot has a generated plate -> out/final.mp4
npm run studio      # live preview
```

Set `REMOTION_BROWSER` to a local Chromium or headless shell to skip Remotion's browser download.

## Where things live

- `data/prices.json`: every gold price used, with its date, status and two or more sources. **Update `live.price` and `live.as_of` on the day you post.** `npm run verify` fails, and blocks the render, if "~$100,000" or "~100x" no longer hold (the band is spot $3,551 to $3,925).
- `src/timeline.json`: all timings (shots, captions, counter, slate, end card). The sound design reads the same file, so the foley follows any retime.
- `src/strings.ts`: the Arabic captions. Numbers are filled in from `src/data.generated.json`. A caption over 7 words throws an error.
- `src/plates.json`: which video file plays in each shot, plus the head trim and speed.
- `scripts/make_sfx.py`: the sound, synthesised from noise and inharmonic partials (licence-free, deterministic). Coin spin and thud, paper, metal slide, trading-floor murmur, cash register, rain on glass, clock, drone, vault door, phone buzz, cup, camera shutter, whooshes and sub-bass hits.
- `prompts/shots.json`: the character reference sheets and the per-shot frame and motion prompts.
- `scripts/generate.py`: footage generation through Google's Gemini API (image model, then Veo image-to-video).
- `public/logo.png`: the Miran Gold logo, unaltered, shown on the end card.

## Footage

```
# .env in this folder:  GEMINI_API_KEY=...
python3 scripts/generate.py all --takes 2                  # dry run: plan and cost estimate
python3 scripts/generate.py refs --spend --max-usd 1       # character sheets -> public/refs/
python3 scripts/generate.py frames --spend --takes 2 --max-usd 2
#   pick one take per shot and copy it to public/frames/shot<N>.png
python3 scripts/generate.py videos --spend --takes 2 --max-usd 60
#   src/plates.json now points at take 1 of each shot; switch to t2 where it is better
npm run render
```

The script never spends without `--spend`, and it stops before going over `--max-usd`. The Kling and Runway API hosts are not reachable from the build machine, so only Veo is wired in.
