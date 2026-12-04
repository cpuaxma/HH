# Hussein Ghaddar: "Not Out" comeback reel (Muay Clubbing)

Vertical 9:16, 1080 × 1920, 30 fps, exactly 40.000 s (1200 frames). H.264 High (CRF 15, capped at 20 Mbps), with 320 kbps AAC stereo audio at 48 kHz.

Export: [`hussein_ghaddar_comeback_reel.mp4`](hussein_ghaddar_comeback_reel.mp4). The pipeline that produced it is in [`code/`](code/README.md).

The hero is **Hussein Ghaddar**, the fighter in **black shorts with green/red trim**. The opponent wears white shorts. The story: he goes down, he gets up, and he finishes it.

## Source clips

| Tag | Upload | Native | Use |
|---|---|---|---|
| **C1** | `video_2.mp4` (2:09) | 478×850, 30 fps | Main fight angle. AI-upscaled (see below). |
| **C2** | `video_1.mp4` (1:15) | 540×960, 30 fps | Second angle and the corner close-up (0:48–0:51). AI-upscaled (see below). |
| **C3** | `…ca2d7fd43a8c.mov` (0:35) | 720×1280, **60 fps** | Ringside angle from behind him. Its 60 fps is what makes the drop's slow motion clean. AI-upscaled (see below). |

**Upscaling: every frame of every clip.** For each output frame, the exact region on screen is cut from the *native* source frame and enlarged by Real-ESRGAN (realesr-general-x4v3) in one pass at the final magnification. That avoids a pre-upscale followed by a second resample. Zooms on C1 are capped at about 2.1× so the network never has to invent more than about 4.5× of detail. A luminance-only unsharp mask follows (no colour fringing).

Speed notes: "0.4×" means 40% speed. Slow-motion frames between real frames are synthesized with optical flow (DIS flow, bidirectional warp), not repeated or blended. Speed ramps use monotone keyframes, so they ease in and out rather than jumping.

## Shot-by-shot timeline

Times are reel time. Source timecodes are m:ss.mmm.

| # | Reel | Source | Speed / timing | Reframe | Text / graphics | Sound | Transition in |
|---|---|---|---|---|---|---|---|
| **HOOK** |||||||
| H1 | 0:00.00–0:02.35 | C1 2:03.000 → 2:03.734 | 1× until 0:00.35, then **ramps to ~0.25×**. His knee lands at 2:03.367 (reel 0:00.43) and the opponent drops to the canvas in slow motion. **Freeze** from 0:01.95 to 0:02.35. | 1.9× → 2.1× punch-in on the pair, centred on the exchange. Truss and ceiling cropped out. | At 0:01.95 "HE WENT" (white) and "**DOWN FIRST.**" (red) slam in with a drop shadow. A green underline draws on. The freeze desaturates 35%. | A low boom on contact. An F-minor pad. A braam and hit on the freeze. | — (opens cold) |
| H2 | 0:02.35–0:03.00 | C1 2:03.733 → **2:01.000 (reverse)** | **Rewind at −4.2×** with temporal blur | 2.1× → 1.8× | VHS-style rewind: line jitter, RGB split, scanlines, 50% desaturation. The text stays up. | Tape-rewind chirp and a reverse cymbal | — |
| **HERO INTRO** |||||||
| I1 | 0:03.00–0:04.50 | C3 0:00.400 → 0:01.750 | 0.9× | 1.25× → 1.4×, over his shoulder looking across the ring | "MUAY CLUBBING" kicker with a split green/red rule, then "THE COMEBACK". A subtle anamorphic **light flare** sweeps across. | **Heartbeat** at 3.0, 4.0, 5.0 and 6.0 s, over a dark pad | **Ring-rope wipe** (a rope sweeps top to bottom, edged green and red) |
| I2 | 0:04.50–0:07.00 | C2 0:48.700 → 0:50.550 (corner close-up) | 0.74× slow push | 1.65× → 1.9×, centred on him | **Rotoscoped.** An oversized "**HUSSEIN**" (green) and "**GHADDAR**" (red) sit **behind** him: his head and body cut through the type. The two words drift apart, and a second flare passes. | A filtered cowbell riff teases in. A riser and reverse cymbal lead into the drop, with a pre-drop gap at 0:06.88. | **Whip-pan** (offset plus a horizontal motion blur of up to 160 px) |
| **THE WORK** (every cut lands on a beat at 120 BPM; every strike ramps 1× → **0.4× at contact** (0.3× on the two big kicks) → 1×) |||||||
| W1 | 0:07.00–0:09.00 | C1 0:05.213 → 0:06.117 | Deeper ramp to **0.3×**. Contact at 0:05.53 lands at reel **0:07.77** (on the eighth note). | 1.45× → 1.6×, plus a 7% punch-in and camera shake on impact | "**KICK**" (red) slams in behind him (roto), with his head breaking the type. Counter "01" and a rule. A **tracked green arc** traces his kicking ankle through the slow-motion window. | The beat drops at 0:07.00: distorted 808, clap, trap hats, cowbell riff. A punch hit and sub kick on contact. | Hard cut on the drop |
| W2 | 0:09.00–0:10.50 | C1 1:31.300 → 1:32.440 | Contact at 1:31.65 lands at reel **0:09.50** | 1.95× → 2.05× (capped so he is never cropped) | "**KNEE**" (green) behind him, with the ankle/knee arc | Hit on contact | Hard cut |
| W3 | 0:10.50–0:12.50 | C1 1:54.550 → 1:56.190 | Kick contact at 1:55.40 lands at reel **0:11.50** | 1.8× → 1.95× | "**KICK**" behind him, with the arc | Whoosh and hit | Whip-pan |
| W4 | 0:12.50–0:14.00 | C2 0:17.200 → 0:18.340 | Clinch and knee at 0:17.55 land at reel **0:13.00** | 1.3× → 1.4× | "**CLINCH**" (green) behind him | Hit | Whip-pan |
| W5 | 0:14.00–0:16.00 | C1 0:27.883 → 0:28.787 | Deeper ramp to **0.3×**. Body kick at 0:28.20 lands at reel **0:14.77**. | 1.7× → 1.85× | "**KICK**" behind him, with the arc | Hit | Whip-pan |
| **THE DROP** |||||||
| D1 | 0:16.00–0:17.00 | C3 0:23.500 → 0:24.250 | 0.75× | 1.5× → 1.6× | — | The beat still plays | Ring-rope wipe |
| D2 | 0:17.00–0:19.60 | C3 0:24.250 → 0:25.000 (he falls at about 0:24.5) | **~0.29× slow motion** | 1.6× → 1.8× | Colour drains to **near black-and-white** (92% desaturation, crushed blacks) over 0.5 s. | **Music cut to silence at 0:17.00.** A dull impact. **Underwater crowd** (C3 crowd audio low-passed at 380 Hz, played at half speed). A slow heartbeat (17.45, 18.65, 19.85, 21.05). A faint tinnitus tone. | Hard cut |
| D3 | 0:19.60–0:22.00 | C3 0:26.000 → 0:26.650 (him on the canvas, on his hands) | ~0.27× | 1.6× → 1.75× | "**DOWN.**": small, quiet, letter-spaced grey type with a thin red rule, fading in at 0:19.9 | Heartbeat | Brief dip to dark |
| **THE RISE** |||||||
| R1 | 0:22.00–0:23.20 | C3 0:26.650 → 0:27.650 (he gets up) | 0.83× | 1.5× → 1.6× | **Colour snaps back** with a quick exposure pop. "**NOT OUT.**" (red) **slams in behind him** at 0:22.20, with his head breaking through it (roto). | The heartbeat **accelerates** (22.0 → 24.75). The beat rebuilds through an opening low-pass filter (250 Hz → full) with a snare roll and reverse cymbal. Slam hit at 22.2. | Hard cut |
| R2 | 0:23.20–0:25.00 | C3 0:27.700 → 0:28.450 (facing camera, referee checking him) | 0.42× | **Punch-in on his face: 1.9× → 2.6×**, face-tracked | "NOT OUT." held behind him | Build continues | Hard cut |
| **THE RESPONSE** (faster: 1-second shots, contact on every beat, 1× → 0.6× → 1×) |||||||
| P1 | 0:25.00–0:26.00 | C3 0:04.740 → 0:05.647 | Kick lands at reel 0:25.50 | 1.4× → 1.55× | Ankle arc | The beat is fully back with double-time hats. Hit. | Whip-pan |
| P2 | 0:26.00–0:27.00 | C1 1:57.740 → 1:58.647 | Punches land at reel 0:26.50 | 1.75× → 1.9× | — | Hit | Hard cut |
| P3 | 0:27.00–0:28.00 | C2 0:53.290 → 0:54.197 | Knee lands at reel 0:27.50 | 1.8× → 1.95× (capped) | — | Hit | Hard cut |
| P4 | 0:28.00–0:29.00 | C1 0:03.490 → 0:04.397 | Combination lands at reel 0:28.50 | 1.25× → 1.35× | — | Hit | Hard cut |
| **THE FINISH** |||||||
| F1 | 0:29.00–0:36.00 | C1 2:01.700 → 2:06.800 | 1× into the clinch, then **~0.25× slow motion** on the knockdown (knee at 2:03.367 lands at reel **0:30.99**), then **back to 1×** from 0:32.8 as the referee steps in | 1.9× → 2.1×, plus a 6% impact punch-in and **heavy camera shake** | "RECEIPT" (white) and "**DELIVERED.**" (green) slam in at 0:33.00, with a red rule | **Silence** from 0:29.0 (low room tone, two heartbeats, faint riser). On impact: a **massive bass hit, sub drop and braam**, and a **boosted crowd roar** (C1 roar at 0.75× plus C3 roar plus a synthetic swell). The music slams back at 0:33.00. | Ring-rope wipe |
| **CELEBRATION** |||||||
| C1 | 0:36.00–0:38.10 | C1 2:06.800 → 2:08.500 | 0.81× | **Face-tracked punch-in, 1.5× → 2.05×**, as he turns and roars toward the crowd | — | Beat, plus the C1 crowd | Hard cut (continuous action) |
| C2 | 0:38.10–0:40.00 | C1 2:08.500 (**freeze**: mouth open, roaring) | Freeze, with a slow push from 2.05× to 2.15× | Face-centred | **End card:** "HUSSEIN" (green) and "GHADDAR" (red) **behind him** (roto). The background dims 38% while he stays lit. Split green/red rule, "**THE STUBBORNS**", and a CTA: "FOLLOW FOR THE NEXT FIGHT NIGHT". Warm grade. | Final impact and braam. The drums stop, leaving an 808 tail and the crowd. | Exposure pop on the freeze |

## Treatment applied throughout

- **Hero isolation:** YOLOv8x segmentation and pose run on every source frame used. A tracker picks him out from the opponent and referee by appearance (dark shorts, shirtless) plus temporal continuity (Viterbi). His matte is refined with a guided filter. Keywords composite **behind** him, and he gets a slight lift.
- **Spotlight/vignette:** a radial falloff follows his box (background down about 45%) to separate him from the opponent and crowd.
- **Kick arcs:** his kicking ankle's tracked keypoints are smoothed and drawn as a thin tapered green arc with glow. It shows only during the slow-motion contact window, then fades.
- **Reframing:** every shot is a moving crop that tracks him (Gaussian-smoothed). Zoom is capped so he is never cropped. Ceiling and truss are framed out.
- **Colour:** each clip is matched to the others (partial gray-world on midtones), then one shared look: lifted-then-crushed blacks, an S-curve, +8% saturation, slightly cool shadows, natural skin. The drop is the only desaturated section. A very light film grain (σ 0.005) is the only texture added.
- **Accent palette:** red `#E2232D` and green `#18AA5C`, matched to his shorts' trim, are used for every word, rule, arc and rope edge. White is used only for supporting words.
- **Music:** an original score synthesized for this edit (no samples or library tracks): 120 BPM phonk/trap in F minor with a distorted 808, cowbell riff, claps and trap hats, plus impacts, whooshes, heartbeat, risers, rewind and braam. The music is sidechained under every hit. Silence is used deliberately at 0:17–0:22 and 0:29–0:31.
- **Footage rules:** no referee resets, idle footwork, or shots where he's hidden by ropes or the referee. Outside the drop and rise, every shot shows him landing or in control.
