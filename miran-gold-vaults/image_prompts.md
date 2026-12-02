# Image prompts: papercut layers

Each scene uses **5 separate transparent PNGs**: `sky`, `far`, `mid`, `hero`, `fg`. Drop them into `assets/layers/sN/` under exactly these names and re-render. Nothing else needs to change. The paper-textured placeholders there now are tagged as placeholders, so `npm run placeholders` never overwrites a file you added.

## How to generate

- **Size:** 1080×1920 (9:16), or larger at the same ratio. 2160×3840 looks best. The exception is Scene 1, whose layers are **1080×3600** (see that scene).
- **Transparency:** Midjourney can't export alpha. Generate each layer on a flat, plain background (append `isolated on a plain flat light-grey background`), then remove the background (Photoshop "Remove Background", remove.bg, `rembg`, etc.) and save as PNG-32. The `sky` layer is the only opaque one.
- **Shadows:** keep only the small shadows *inside* a layer, between paper pieces. Remotion adds the drop shadow *between* layers, so don't bake a shadow onto the transparent area.
- **No text:** no letters, numbers, signage text or logos in any image. All text is rendered live.
- **Consistency:** generate one scene's layers in the same session with the same `--sref` / `--seed`, and keep the camera straight-on (orthographic, no perspective tilt) so the layers stack cleanly.
- **Safe areas:** the top band (y 140–700) carries the title and stat cards, and the band from y 1400 to 1720 carries the subtitles and source line. Keep the key objects of `mid`/`hero` between y 700 and 1400.

**Style suffix**, appended to every prompt below:

```
layered cut-paper diorama, handmade papercraft, visible paper grain and fibres, crisp scissor-cut edges, soft shadows between stacked paper sheets, palette of burnt-orange and red sunset, teal-green, gold, cream and dark navy, front-lit, orthographic straight-on view, no text, no letters, no numbers, no logos --ar 9:16 --style raw --v 6.1
```

---

## Scene 1: Hook (Manhattan cut open like a cake)

The camera dollies **down** through this scene, so the layers are **1080×3600**. Make a 9:16 image first, then use Midjourney *Pan ↓* (or outpainting) to extend it to 1080×3600. Street level is at **y = 1250** and the vault centre at **(540, 2690)**. The `mid` layer must leave a transparent chamber around the vault, roughly x 140–940 and y 2340–3050.

| Layer | Prompt |
|---|---|
| `sky` | tall vertical backdrop: dramatic red-to-burnt-orange paper sunset sky with layered paper clouds and a cream-gold paper sun in the top third; below the horizon the backdrop turns to dark brown then deep navy underground paper, with a warm golden glow near the bottom, opaque full frame + style suffix |
| `far` | Manhattan skyline silhouette in dark red and maroon cut paper, skyscrapers with tiny warm-lit windows and a few spires, standing on one straight horizon line, everything below the line empty, isolated on a plain flat light-grey background + style suffix |
| `mid` | cross-section of the ground under a city street, like a layered cake sliced open: thin navy asphalt band on top, then wavy strata of rust, red-brown, teal-green and dark earth paper, cream pipes, a round subway tunnel cut-out, and deep navy-grey bedrock at the bottom with a large rounded empty chamber cut out of it, isolated on a plain flat light-grey background + style suffix |
| `hero` | a huge round gold paper bank-vault door with concentric rings, bolts and a navy spoked wheel, glowing warmly, small pyramids of gold bars on either side of it, plus a tiny cream subway car, isolated on a plain flat light-grey background + style suffix |
| `fg` | foreground paper pieces: a city street edge with a tiny yellow taxi, a teal car, navy lamp posts and three small suited paper pedestrians on one line, plus jagged dark navy and brown rock shards framing the left and right edges further down, isolated on a plain flat light-grey background + style suffix |

## Scene 2: New York Fed vault

Street level is at **y = 470** and the vault floor at **y = 1370**. The cages sit at x 50–370 and x 710–1030 (y 960–1340). Keep the left 220 px of `mid` fairly plain, because the live "80 ft" depth marker is drawn there. The `hero` layer slides about 190 px from right to left during the scene, so leave some empty space on both sides of it.

| Layer | Prompt |
|---|---|
| `sky` | top quarter: red-orange paper sunset sky with a small paper sun; the rest: the back wall of an underground vault in navy paper stone blocks, softly lit, opaque full frame + style suffix |
| `far` | dark red and maroon cut-paper Manhattan skyline with tiny lit windows along a horizon line near the top quarter of the frame, everything below empty, isolated on a plain flat light-grey background + style suffix |
| `mid` | cross-section of the ground below a street: thin wavy strata of rust, teal-green and brown paper, a navy rock ceiling with small gold lamps, and below it a vault room with two cream paper cage compartments full of stacked gold bars on the left and right, isolated on a plain flat light-grey background + style suffix |
| `hero` | three tiny paper figures in dark navy suits with red ties, each holding a small generic striped flag, pushing a low navy cart loaded with a pyramid of gold bars, side view, isolated on a plain flat light-grey background + style suffix |
| `fg` | foreground of navy-grey bedrock with rolling teal-green paper waves along the bottom of the frame and dark rock shards on the left and right edges, isolated on a plain flat light-grey background + style suffix |

## Scene 3: Bank of England, London

The bank facade spans x 110–970 and y 520–1260. The `hero` stack is centred at x 600 with its base at y 1330. The museum glass case is centred at **(250, 1186)**, where a live spotlight ring is drawn.

| Layer | Prompt |
|---|---|
| `sky` | red-to-burnt-orange paper sunset sky with layered cream and peach paper clouds and a low paper sun on the right, opaque full frame + style suffix |
| `far` | London skyline silhouette in maroon cut paper: a large dome, a clock tower and low buildings, with a teal-green paper river band along the base, isolated on a plain flat light-grey background + style suffix |
| `mid` | a grand neoclassical bank building in cream and beige paper, triangular pediment, eight tall columns, navy arched windows and wide front steps, straight-on, isolated on a plain flat light-grey background + style suffix |
| `hero` | a huge pyramid stack of shiny gold paper bars, about nine rows high, isolated on a plain flat light-grey background + style suffix |
| `fg` | a cream museum pedestal with a small glass case on top holding exactly two gold bars, gold rope posts with a red velvet rope to the right, and rolling teal-green paper waves along the bottom, isolated on a plain flat light-grey background + style suffix |

## Scene 4: Fort Knox

The fortress spans x 90–990 and y 680–1260. The vault door is centred at **(540, 1000)** with a radius of about 230 px, and the `hero` layer rotates about 10° around that point, so keep it round and centred. The no-entry sign is centred at **(900, 1140)**. The crowd's feet are at about y 1370–1400.

| Layer | Prompt |
|---|---|
| `sky` | red-to-burnt-orange paper sunset sky with paper clouds and a paper sun low on the left, opaque full frame + style suffix |
| `far` | rolling teal-green paper hills in three layers with small cone-shaped paper trees along the ridge, isolated on a plain flat light-grey background + style suffix |
| `mid` | a massive fortress-like granite depository building in cream and stone paper, a taller central block, narrow navy window slits, corner towers, a navy iron perimeter fence in front, straight-on, isolated on a plain flat light-grey background + style suffix |
| `hero` | a giant round gold paper vault door with concentric rings, bolts around the rim and a navy spoked wheel, perfectly circular, straight-on, isolated on a plain flat light-grey background + style suffix |
| `fg` | a small crowd of six paper figures in dark navy suits seen from behind looking up, standing on rolling teal-green paper waves, with a round red no-entry road sign (white bar, no text) on a post at the right, isolated on a plain flat light-grey background + style suffix |

## Scene 5: CTA

The paper sun is centred at **(540, 820)**, where the logo lands. The `hero` stack is centred at x 540 with its top at about **y 1236**, the line the logo rises out from behind. The logo itself is `assets/logo.png`, so don't generate it.

| Layer | Prompt |
|---|---|
| `sky` | radiant sunburst of alternating burnt-orange and red paper rays around a large layered cream-gold paper sun in the upper middle, opaque full frame + style suffix |
| `far` | two bands of rolling dark teal-green paper hills across the lower middle of the frame, isolated on a plain flat light-grey background + style suffix |
| `mid` | two small pyramids of gold paper bars at the far left and right, sitting on a teal-green paper wave, isolated on a plain flat light-grey background + style suffix |
| `hero` | a single tall pyramid stack of shiny gold paper bars, seven rows, centred, isolated on a plain flat light-grey background + style suffix |
| `fg` | three layers of rolling teal-green paper waves filling the bottom quarter of the frame, light teal at the front, isolated on a plain flat light-grey background + style suffix |
