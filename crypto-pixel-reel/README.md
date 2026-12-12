# Crypto for 10-year-olds (Arabic, 9:16 pixel-art reel)

A 40-second vertical video (1080×1920, 30fps, H.264 + AAC) that explains how to send and receive crypto. It's drawn in retro pixel art, and all on-screen text is Arabic, right to left. The finished file is [`crypto_pixel_reel.mp4`](crypto_pixel_reel.mp4).

## Run it

```bash
cd crypto-pixel-reel
python3 -m pip install -r requirements.txt   # numpy, Pillow, arabic-reshaper, python-bidi
python3 make_video.py                        # writes crypto_pixel_reel.mp4
```

You also need `ffmpeg` on your PATH (`sudo apt install ffmpeg`, `brew install ffmpeg` or `winget install ffmpeg`). Rendering uses every CPU core and takes about a minute on 4 cores.

Other options:

| Command | What it does |
| --- | --- |
| `python3 make_video.py --out my.mp4` | Write the video to another file |
| `python3 make_video.py --stills 2,17.5,30` | Save PNG frames at those seconds to `previews/` without rendering the video |
| `python3 make_video.py --workers 2 --crf 20` | Use fewer cores or a smaller file |

Everything else is in the folder: the fonts are under `fonts/` (OFL licences included), and the sound effects are synthesized by the script. Nothing is downloaded while it runs.

## How it's built

- **Pixel art:** each frame is drawn on a 270×480 canvas and scaled 4× with nearest-neighbour, so there's no anti-aliasing anywhere. Shading and glows use 4×4 Bayer dithering. The palette is navy `#0B0A2A`, purple `#5B2D9E`, pink `#FF6FB5`, cyan `#4FD8FF` and gold `#FFD25A`, plus a few darker and lighter shades of those, and one red for the padlock and the error.
- **Background:** a dithered night sky, twinkling stars and a pixel moon. There are four layers of purple-pink clouds moving at different speeds (parallax). The city skyline has two layers, with blinking yellow, cyan and pink windows and antenna lights. In the final scene the windows twinkle in a wave.
- **CRT look:** a soft bloom made from the bright pixels, a vignette, and a faint scanline on every art-pixel row.
- **Transitions:** a pixel-block wipe, or the whale flying across while dragging a pink block curtain.
- **Arabic:** each word is shaped with `arabic-reshaper` (harakat kept, e.g. the shadda in تخيّل and جرّب) and ordered with `python-bidi`. Words are then laid out right to left and wrapped into balanced lines. Text is drawn with anti-aliasing off, in Noto Kufi Arabic Black for the Arabic and Press Start 2P for the digits (English digits 0-9 only). Captions pop in, words appear one at a time from right to left with a small rise and sparkle, and each caption pops out before the next scene. The emoji in the script are drawn as pixel icons (🌍 🎒 📬 🔑 ✅ 🚀), because pixel fonts have no emoji.
- **Audio:** retro SFX only (blips, coin dings, whooshes, a lock click, an error buzz, sparkles, soft caption pops and typing ticks). They are generated in code and placed from the same cue table the animation uses, so they stay in sync. There's no music and no voice.

## Timeline

| Time | Scene | What happens |
| --- | --- | --- |
| 0–4s | Hook | The whale zooms toward the camera through speed lines, and a gold coin pops out and sparkles |
| 4–8s | Title | A big pixel "3" bounces in, the whale circles it, and three step tiles pop in right to left |
| 8–13.5s | Step 1, wallet | The whale drops a glowing backpack onto a rooftop and three coins hop into it |
| 13.5–19.5s | Step 2, receive | A rooftop mailbox lights up with a scrolling address sign, a QR code pops up, and a coin drops in (+1, flag up) |
| 19.5–23.5s | Private key | A golden key appears, the whale covers it with its flipper, and a red padlock clicks shut |
| 23.5–31s | Step 3, send | Phone UI: tap إرسال, paste the address, type 10, and a magnifier checks the address twice. Then coins stream across the skyline to a friend's mailbox |
| 31–35.5s | Mistake | The coin lands in the wrong mailbox (…9cE3 instead of …9cE2): error buzz, red X, sad faces, and a crossed-out undo |
| 35.5–40s | Call to action | The whale winks, hearts pop up, the city windows twinkle and a rocket launches |

## Editing

- **Captions and timing:** the `SCENES` list at the top of `make_video.py`. It holds the exact Arabic text, each scene's start and end, the caption icon, and which words are coloured (`hi`).
- **Action timing:** the `CUE` dict. Both the visuals and the SFX read from it, so a change there moves the picture and the sound together.
- **Look:** the palette constants. `CAP_MAXW` and `CAP_CY` set the caption width and vertical position, and `VIGNETTE`, `SCAN` and the glow in `render_frame` set the CRT look.
