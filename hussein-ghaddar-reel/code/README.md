# Reel pipeline

These scripts produced `../hussein_ghaddar_comeback_reel.mp4` from the three source clips. Paths at the top of each script point to the working folder used for the render (`S = …/scratchpad`), so change `S` before re-running. The source clips go in `$S/w/` as `c1.mp4`, `c2.mp4` and `c3.mov`.

The scripts run in this order:

1. **`timeline.py`** is the edit decision list. Every shot has its clip, reel in/out, speed-ramp keyframes (source time over reel time), zoom, focus and labels. Running it prints the resolved shot list. **Retime or swap shots here.**
2. **`analyze.py`** extracts every source frame the timeline touches, then runs YOLOv8x-seg and YOLOv8x-pose on them. Results go to `det/*.pkl`.
3. **`sr.py`** is the Real-ESRGAN (realesr-general-x4v3) AI upscale. `render.py` calls it on every output frame with the exact on-screen crop of the native source frame, so all three clips get a single-pass AI enlargement at the final magnification. `upscale.py` (whole-frame upscale) is kept but is no longer used by the renderer.
4. **`track.py`** picks Hussein (dark shorts, shirtless) and the opponent (white shorts) in each frame, using appearance plus Viterbi continuity. Output is `track.pkl`.
5. **`audio.py`** synthesizes the score and sound design, mixes in crowd audio from the clips, and writes `audio/mix.wav` (exactly 40 s).
6. **`render.py START END OUTDIR`** is the compositor. It handles reframing, optical-flow slow motion, grade, spotlight, the roto matte with text behind him, kick arcs, rope wipes and whip-pans, the rewind look, and the end card. `render_list.py` renders an arbitrary list of frames. `testframes.py N …` writes single test frames.
7. **`render_all.sh`** runs the parallel render and the final H.264/AAC encode.

Models: `yolov8x-seg.pt` and `yolov8x-pose.pt` (Ultralytics v8.3.0 assets), and `realesr-general-x4v3.pth` (Real-ESRGAN v0.2.5.0). Fonts: Anton (Google Fonts, OFL) and Inter.
