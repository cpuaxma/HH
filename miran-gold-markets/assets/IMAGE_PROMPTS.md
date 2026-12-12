# Image prompts: Miran Gold "What moves the markets"

Generate these images, then drop them into `public/characters/` and `public/backgrounds/` using the **exact filenames** below. The video picks each one up automatically. Any file you leave out renders as the built-in vector placeholder, so you can add them one at a time.

After adding files, restart the Studio (`npm run studio`) or just render again.

## Shared style block (prepend to every prompt)

> Cinematic semi-realistic 3D character render, polished Pixar-quality materials but restrained and adult, credible for a finance audience. Physically based textures (polished marble, brushed metal, 24k gold, matte paper, lacquered wood). Dramatic stage lighting: one warm key light from upper left, a cool rim light from upper right, deep soft shadows. Subtle expression, no exaggerated cartoon features. Small expressive gloved-style hands with four fingers, matching the character's material. Eyes are softly glowing (emissive), almond-shaped, with a bright core. Shallow depth of field, clean edges, 8k detail. No text except where specified, no watermark, no logo.

## Character cutouts: rules for all of them

- **Transparent background PNG** (true alpha, no checkerboard, no ground plane, no cast shadow on the floor; the video adds its own soft contact shadow).
- Character **centred**, front-facing (slight 3/4 is fine), **feet / base touching the bottom edge** of the canvas, about 4% padding on the top and sides.
- Neutral, mouth-closed pose (the video animates breathing, glow, jaw and squash).
- Keep the **eye positions** listed for each character. The glow overlay is placed there. If your art differs, edit `eyes` / `mouthY` for that character in `src/assets.ts`.
- **Optional talking frame:** the same image with the mouth open, saved as `<name>-talk.png`. If present, it swaps in while the character speaks. Otherwise a jaw mask is used.

### 1. `public/characters/fomc-building.png`: 1024×1280 (aspect 0.8)

> [style block] An anthropomorphic neoclassical central-bank building character inspired by a Federal-Reserve-style marble facade (generic, not a real building): white Georgia-marble with subtle grey veining, a triangular pediment on top, a frieze band below it, four fluted Ionic columns and a dark bronze doorway, standing on three marble steps. The face lives on the frieze: two calm, glowing pale-blue eyes and heavy marble brows. A small mouth sits on the marble panel just above the doorway. Two small marble hands at the sides, one slightly raised as if addressing an audience. Authoritative, composed, slightly stern. Transparent background.

Anchors: eyes at (40%, 36%) and (60%, 36%) of width/height; mouth line at 47% height.

### 2. `public/characters/cpi-calendar.png`: 1024×1280 (aspect 0.8)

> [style block] An angry anthropomorphic tear-off desk calendar character. Cream paper pad with a deep-red header strip printed with the bold letters "CPI" in white, silver spiral rings along the top, a grid of blank date squares on the lower page (no numbers), one corner slightly curled. Realistic flames and glowing embers rise from the top edge, with heat distortion, but the calendar is not destroyed. Furrowed brows, intense glowing orange eyes, a tight angry frown. Small paper-white hands clenched at its sides. Transparent background (flames on alpha).

Anchors: eyes at (38%, 50%) and (62%, 50%); mouth line at 66%.

### 3. `public/characters/nfp-clipboard.png`: 1152×1536 (aspect 0.75)

> [style block] A confident anthropomorphic clipboard character wearing a glossy yellow construction hard hat. Walnut-wood board, brushed-steel clip hidden under the hat brim, a crisp white jobs-report sheet with a small green rising bar chart near the bottom (no readable text, no numbers). Warm glowing amber eyes, an assured half-smile, one small hand giving a subtle thumbs-up, the other relaxed. Professional, optimistic, blue-collar pride. Transparent background.

Anchors: eyes at (39%, 45%) and (61%, 45%); mouth line at 58%.

### 4. `public/characters/gold-bar.png`: 1280×1024 (aspect 1.25, landscape)

> [style block] An anthropomorphic 1-kilogram 24k gold bullion bar character, classic trapezoid ingot shape seen from slightly above and front, mirror-polished with soft brushed micro-scratches, a blank debossed rectangle on top (no text). The face is on the front slanted face: warm glowing amber eyes, gentle brows, small mouth. Short gold hands at both sides. Calm, dignified, quietly valuable. Transparent background.

Anchors: eyes at (40%, 55%) and (60%, 55%); mouth line at 70%.

### 5. `public/characters/dollar-sign.png`: 1152×1536 (aspect 0.75)

> [style block] An anthropomorphic US dollar sign "$" character made of deep-green polished enamel over brushed metal, thick rounded S-curve with a vertical bar passing through, subtle banknote guilloche engraving on the surface. The face sits on the top curve of the S: glowing mint-green eyes on either side of the vertical bar, small confident mouth just below. Small green hands near the middle curve. Self-assured, slightly smug. Transparent background.

Anchors: eyes at (40%, 18%) and (60%, 18%); mouth line at 25%.

### 6. `public/characters/bitcoin-coin.png`: 1024×1024 (aspect 1.0)

> [style block] An anthropomorphic Bitcoin coin character standing on its edge, facing camera: thick polished orange-gold coin with a reeded rim, a small embossed "₿" emblem near the top like a forehead crest. Calm, serene face: glowing warm-orange eyes, relaxed brows, a soft content smile. Small orange-gold hands at the sides. Gentle inner glow, a modern, tech-premium feel. Transparent background.

Anchors: eyes at (39%, 42%) and (61%, 42%); mouth line at 63%.

### 7. (optional) `public/characters/podium.png`: 1200×1060

> [style block, no character] A presidential-style speaking podium seen from the front: dark navy lacquered wood with a thin gold trim, a round gold seal medallion with stars on the front (no text, no real emblem), brushed-steel top surface, a slim black gooseneck microphone. Transparent background, podium base touching the bottom edge. The video draws the US flag beside it, so leave the flag out of this image.

## Backgrounds (9:16, 1080×1920 or 2160×3840, no characters, no text)

Backgrounds are blurred slightly in the video for depth of field, so they don't need tack-sharp detail. Keep the **lower 35% darker and calmer**: the Arabic subtitles sit there.

### 8. `public/backgrounds/trading-floor.png`

> Cinematic dark modern trading floor at night, vertical 9:16, seen from a low angle down a central aisle. Rows of desks with multiple glowing monitors showing abstract green and red line charts and candlesticks (no readable text or numbers), a wall of large screens in the back, polished dark floor with reflections, cool blue ambient light with warm gold accents, volumetric haze, bokeh highlights, shallow depth of field. Moody, premium, cinematic. No people in focus.

### 9. `public/backgrounds/skyline.png`

> Cinematic American city skyline at dusk, vertical 9:16, deep navy sky fading to a warm amber horizon, towers with lit windows, a construction site in the foreground with steel beams and a tower crane, small silhouettes of construction workers in hard hats on the beams, light haze. Hopeful, industrious mood, semi-realistic 3D render style matching the characters. No text, no logos.

### 10. (optional) `public/backgrounds/fed-chamber.png`

> Grand neoclassical marble interior of a central-bank meeting hall, vertical 9:16, tall dark marble columns, a high coffered ceiling, a single dramatic cool spotlight from above creating volumetric light shafts, polished floor reflections, very dark, quiet, authoritative. No people, no text, no flags, no real-world emblems.

## Checklist

| File | Size | Used in |
|---|---|---|
| `characters/fomc-building.png` (+ `-talk.png`) | 1024×1280 | FOMC, Crypto, Caution |
| `characters/cpi-calendar.png` (+ `-talk.png`) | 1024×1280 | CPI, Caution |
| `characters/nfp-clipboard.png` (+ `-talk.png`) | 1152×1536 | NFP, Caution |
| `characters/gold-bar.png` | 1280×1024 | Hook, FOMC, CPI, NFP, Caution |
| `characters/dollar-sign.png` | 1152×1536 | Hook, FOMC, CPI, NFP, Caution |
| `characters/bitcoin-coin.png` | 1024×1024 | Hook, Crypto, Caution |
| `characters/podium.png` (optional) | 1200×1060 | FOMC, Crypto |
| `backgrounds/trading-floor.png` | 1080×1920 | Hook |
| `backgrounds/skyline.png` | 1080×1920 | NFP |
| `backgrounds/fed-chamber.png` (optional) | 1080×1920 | FOMC |
