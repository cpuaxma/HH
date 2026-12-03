# Image prompts: papercut layers

Generate each layer separately, then save it as a **transparent PNG** at the exact path and size below. The reel picks the file up on the next render. Run `npm run placeholders` only if you want to regenerate the stand-ins; it never overwrites a real PNG.

## Rules for every layer

- **Size:** 1080×1920 (9:16). The hook layers are 1080×2880 (3:8), because the camera dollies down through them. If your tool can't do 3:8, generate at 9:16 and extend downward with Pan/Outpaint.
- **Transparency:** image tools can't output alpha. Generate on a flat, plain off-white background, then remove it (Photoshop *Remove Background*, remove.bg, Photopea, or `rembg`). Keep the soft paper edges. The **sky** layer is the only opaque one.
- **No text:** no letters, numbers, signs with words or logos in any image. All text is added in Remotion.
- **Shadows:** don't bake big drop shadows under a layer. Remotion adds the soft shadow between layers. Small shadows between paper pieces *inside* a layer are good.
- **Placement:** keep each layer's main objects where the placeholder has them (open `assets/layers/<scene>/<layer>.png` to check), so the depth ruler, cards and logo line up.

**Shared style suffix.** Append this to every prompt:

> layered paper-craft diorama, handmade cut paper, papercut illustration, visible paper fibre texture, slightly uneven hand-cut edges, soft shadows between paper layers, palette of burnt orange and red sunset tones, teal-green rolling paper waves, metallic gold, cream and dark navy, warm cinematic light, clean composition, high detail, no text, no letters, no numbers, no watermark --ar 9:16 --style raw --v 6.1 --no text, letters, typography, watermark, logo

For the hook layers, replace `--ar 9:16` with `--ar 3:8`.

---

## Scene 1: Hook (`assets/layers/hook/`, 1080×2880)

The camera starts at the top (sky and Manhattan skyline), then dollies down to the vault. In the final frame the vault door is centred at about **50% x, 73% y** of the canvas (y ≈ 2100).

| Layer | File | Prompt |
|---|---|---|
| Sky | `sky.png` | Tall vertical papercut scene background: top third is a banded burnt-orange and red sunset sky made of curved stacked paper strips, a large cream-gold paper sun with concentric cut rings, a few cream paper clouds; the lower two thirds are a deep dark earth-brown to navy underground backdrop, opaque, full frame |
| Far city | `far.png` | Distant papercut Manhattan skyline silhouettes in dark rust and maroon paper with tiny gold window cut-outs, standing on a street line at 40% height; below it, a cake-slice cross-section of earth strata: rust soil band, ochre clay band, then cracked teal-grey bedrock to the bottom, isolated on plain off-white background |
| Mid objects | `mid.png` | Closer papercut skyscrapers in deep maroon and rust at the top, a navy paper street with cream lane dashes at 42% height; under the street a cut-away of teal and cream pipes, a round subway tunnel with a tiny teal paper train, and large teal bedrock boulders framing an empty space in the lower middle, isolated on plain off-white background |
| Hero | `hero.png` | A glowing underground vault chamber carved into bedrock: a giant round gold paper vault door with bolts and a spoked wheel, small pyramids of paper gold bars on each side, warm golden light spilling out, centred horizontally at 73% height, isolated on plain off-white background |
| Foreground | `fg.png` | Foreground paper frame for a tall cut-away: small yellow and teal paper cars on the street edge at the top, a jagged cream "cake crust" edge under the street, dark navy jagged rock edges running down both sides, teal paper waves at the very bottom, empty centre, isolated on plain off-white background |

## Scene 2: New York (`assets/layers/newyork/`, 1080×1920)

A cut-away under the city. Street level is at about 35% height (y ≈ 650). The vault floor is at about 70% (y ≈ 1336). The depth ruler is drawn at the right edge (x ≈ 996), so keep that strip clear.

| Layer | File | Prompt |
|---|---|---|
| Sky | `sky.png` | Papercut sunset sky in the top third (burnt orange and red paper bands, small cream sun, one cream cloud), below it a dark warm underground backdrop with a soft golden glow in the middle, opaque, full frame |
| Far city | `far.png` | Small distant papercut Manhattan skyline in rust and maroon on a navy street line at 34% height, under it thin bands of rust soil and ochre clay, and teal-grey bedrock across the bottom quarter, isolated on plain off-white background |
| Mid objects | `mid.png` | A paper-craft underground gold vault room: three side-by-side compartments (cages) with teal paper frames and dark navy bars, each holding a small pyramid of gold bars, cream tiled floor strip below them, dark walls, centred between 45% and 72% height, isolated on plain off-white background |
| Hero | `hero.png` | Tiny paper-craft figures in dark navy suits with gold ties, each holding a small plain striped flag (no emblems, no text), pushing teal paper carts loaded with stacked gold bars from right to left along a floor line at 70% height, isolated on plain off-white background |
| Foreground | `fg.png` | Foreground paper frame: dark navy jagged rock edges down both sides, layered teal-green rolling paper waves with cream crests across the bottom 15%, empty centre, isolated on plain off-white background |

## Scene 3: London (`assets/layers/london/`, 1080×1920)

The pedestal's top sits at about 66% height (y ≈ 1262), centred. The words "سبيكتان فقط" appear just above it.

| Layer | File | Prompt |
|---|---|---|
| Sky | `sky.png` | Banded papercut sunset sky, burnt orange to red paper strips, cream-gold paper sun on the left at 37% height, cream paper clouds, opaque, full frame |
| Far city | `far.png` | Distant papercut London-style skyline silhouettes (a generic dome, a slim clock tower, rooftops) in rust and maroon paper with tiny gold windows, base line at 53% height, isolated on plain off-white background |
| Mid objects | `mid.png` | A large neoclassical paper bank building in cream and stone-beige cut paper: triangular pediment, eight tall columns, a long windowless wall, wide steps; a huge pyramid of stacked paper gold bars in front of the steps; teal-green rolling paper ground waves from 60% height down, isolated on plain off-white background |
| Hero | `hero.png` | A cream paper museum pedestal in the centre foreground with exactly two gold bars side by side on top, a soft spotlight beam from above, warm golden glow around the two bars, pedestal top at 66% height, isolated on plain off-white background |
| Foreground | `fg.png` | Two gold paper museum stanchions at the left and right edges joined to the centre by red velvet paper ropes, teal paper waves with cream crests along the bottom, empty centre, isolated on plain off-white background |

## Scene 4: Fort Knox (`assets/layers/fortknox/`, 1080×1920)

The vault door is centred at about 50% x, 43% y (r ≈ 205 px). The two number cards cover the top 25%.

| Layer | File | Prompt |
|---|---|---|
| Sky | `sky.png` | Banded papercut sunset sky in burnt orange and red, a large cream-gold paper sun centred behind where a building will stand at 31% height, cream clouds, opaque, full frame |
| Far city | `far.png` | Rolling teal-green paper hills with cream crests and small round teal paper trees, horizon at 48% height, isolated on plain off-white background |
| Mid objects | `mid.png` | A squat, imposing art-deco granite fortress in cream and grey-beige cut paper: a tall central block with vertical fins, lower wings, a small dark entrance, on teal paper lawns, between 27% and 59% height, isolated on plain off-white background |
| Hero | `hero.png` | A giant round gold paper vault door with a thick ring of bolts and a spoked wheel handle, softly glowing, centred at 43% height, isolated on plain off-white background |
| Foreground | `fg.png` | A small crowd of seven paper figures in dark navy suits seen from behind, heads tilted up, standing in a row at 72% height; a teal paper picket fence behind them; a round red "no entry" paper sign (red disc, white horizontal bar, no words) on a navy post at the right; teal paper waves at the bottom, isolated on plain off-white background |

## Scene 5: CTA (`assets/layers/cta/`, 1080×1920)

The logo rises between the **mid** and **hero** layers to a centre at y ≈ 640. Keep the top-middle area calm.

| Layer | File | Prompt |
|---|---|---|
| Sky | `sky.png` | Banded papercut sunset sky in burnt orange and red with a very large glowing cream-gold paper sun centred at 36% height, a few cream clouds, opaque, full frame |
| Far city | `far.png` | A low distant papercut city skyline in rust and maroon on a teal paper hill line at 60% height, isolated on plain off-white background |
| Mid objects | `mid.png` | Layered teal-green rolling paper waves with cream crests filling the bottom 35% of the frame, isolated on plain off-white background |
| Hero | `hero.png` | A large neat pyramid of stacked paper gold bars, centred, base at 72% height, warm golden glow behind it, isolated on plain off-white background |
| Foreground | `fg.png` | Dark teal rolling paper waves with cream crests across the bottom 20%, empty above, isolated on plain off-white background |
