# Miran Gold: "$1,000 of gold in 1971" (Arabic explainer, 39.5 s, 1080×1920, 30fps)

Deliverables are in `deliverables/`: `final.mp4` (once rendered with real art and voice), `captions.srt`, `script.md`, `data-table.md` and `CHANGELOG.md`.

## Pipeline

1. `python3 scripts/compute.py --spot <today's price>`: recomputes every number from `data/prices.json`. It fails if any spoken claim no longer holds.
2. `python3 scripts/gen_images.py --dry-run`, then `ref`, then `s1 … s8`, then `--promote sN=k --final`. Generates the scene stills with Gemini (`GEMINI_API_KEY`) from one character/style reference. Review each image for stray text before promoting it.
3. `python3 scripts/make_vo.py --list-voices`, then `--voice ID`. Generates the ElevenLabs voice (`ELEVENLABS_API_KEY`), fits it on the timeline and re-times the scenes and captions.
4. Optional: `python3 scripts/make_sfx_elevenlabs.py`, to replace the synthesized SFX (`scripts/make_sfx.py`).
5. `scripts/finalize.sh`: renders and exports `deliverables/final.mp4`.

Keys are read from the environment or from a `.env` in this folder or the repo root (gitignored). `npm install` once. The render uses the machine's Chrome headless shell when present.

## Where things live

- `data/timeline.json`: VO lines (display and spoken forms), caption chunks and SFX cues.
- `data/scene-times.json`: scene boundaries (planned, then voice-fitted).
- `data/scene-prompts.json`: image prompts.
- `src/timeline.ts`: counter moves, year labels, tags, camera moves and particles.
- `src/components/*`: `Counter` (odometer), `Captions`, `EndCard`, `SceneArt`, `Particles`, `Grain`, `Sound`.
