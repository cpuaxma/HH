# POV: boxers biggest fear (Muay Thai kicks reel)

A 25-second, 9:16 (1080×1920, 30 fps) Instagram Reel made only of kicks and teeps, cut from two phone clips of pad work. Clip A is an outdoor ring, filmed handheld. Clip B is an indoor gym, filmed as a static wide shot at low resolution. Every strike was checked frame by frame, and punches and knees are cut out. The output is `muay_thai_reel.mp4`.

The only words on screen are the title, **"POV: boxers biggest fear"**.

`TIMELINE.md` is the full timestamped edit: every cut, speed ramp, kick, effect and sound, with the exact source moments. It is generated from `edl.py`, so the two always match.

## What it does

- **Hook (0-2.4 s).** One of the hardest kicks plays in slow motion. The title builds word by word, and "fear" slams in on the contact frame. The beat drops on the cut at 2.40.
- **Kick trails.** Every kick draws a glowing ribbon from the front of the foot: tapered, with a white-hot core and a red glow, over a translucent sweep of the shin. Trails come from pose tracking, plus hand-placed paths for the seven kicks the tracker can't follow.
- **Afterimages.** In slow motion, ghost copies of the kicking leg trail behind it.
- **Contact hits.** On each contact frame: a shockwave ripple with a thin ring, a zoom blur, a chromatic split, a punch-in and shake.
- **Showcase.** Five slow-motion kicks (30% at contact) alternate between the two gyms.
- **Freeze.** The cleanest kick freezes for two frames at full extension, with the reel's only white flash.
- **Split screen.** The two gyms land kicks on the same frame.
- **Montage.** Six kicks at full speed, one every 0.8 s.
- **Finale.** The beat cuts out. The low kick at the camera (the boxer's POV) hits twice as a stutter, then plays in full at 18%. The beat comes back on contact.
- **Closer.** The fighter grins into the lens in slow motion and fades out.
- **Clip B upscaling and grade.** Clip B is upscaled 4x with Real-ESRGAN and reframed by a virtual camera. Clip A gets warm daylight with boosted contrast. Clip B has its red cast removed but keeps its red LEDs.
- **Sound.** An original phonk/Thai-percussion beat (synthesized, no stock music) is ducked under louder real pad cracks, with sub hits, whooshes under the trails and the gym's own ambience.

## Rebuild

Python 3 with `opencv-python-headless numpy scipy soundfile onnxruntime`, plus ffmpeg on the PATH.

```
W=/path/to/workdir                     # scratch space, ~1 GB
mkdir -p $W/src $W/models
cp <clip A>.mov $W/src/clipA.mov       # ac908166-5598cb8d-b4ad-43ad-b96e-10f4bd03a640.mov
cp <clip B>.mov $W/src/clipB.mov       # 42715fec-7551be1b-787b-46a8-b8d2-bf923bc1b406.mov
for c in A B; do ffmpeg -i $W/src/clip$c.mov -ac 1 -ar 48000 $W/src/$c.wav; done

# models (ONNX)
curl -L -o $W/models/yolov8s-pose.onnx https://huggingface.co/mobilint/YOLOv8s-pose/resolve/main/yolov8s-pose.onnx
curl -L -o $W/models/realesr-general-x4v3.onnx https://huggingface.co/thisismert/real-esrgan-onnx/resolve/main/onnx/realesr-general-x4v3.onnx

python3 analyze.py $W                  # pose for both clips + Clip A camera motion   (~6 min)
python3 upscale.py $W 2                # Real-ESRGAN on the ~200 Clip B frames used   (~15 min)
python3 render.py  $W video $W/v.mp4 4 # picture (first run also runs pose on the upscaled Clip B frames)
python3 audio.py   $W $W/mix.wav       # soundtrack                                   (seconds)
ffmpeg -i $W/mix.wav -af "loudnorm=I=-13:TP=-2:LRA=7,alimiter=limit=0.75:level=disabled" -ar 48000 $W/mix_master.wav
ffmpeg -i $W/v.mp4 -i $W/mix_master.wav -map 0:v -map 1:a -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p \
       -c:a aac -b:a 256k -movflags +faststart -shortest muay_thai_reel.mp4
python3 make_timeline.py               # refresh TIMELINE.md
```

`python3 render.py $W stills <dir> 0.4,9.8,26.4` renders single frames for checking.

## Editing

- **Cuts, ramps and kicks:** `SHOTS` in `edl.py`. Each shot is a list of `(source_time, reel_time)` anchors. The slope between two anchors is the playback speed, and a repeated source time is a freeze. `showcase()` and `montage()` build the standard slow and full-speed kick shots. Each kick's contact is given in source time, and its reel time is derived from the anchors.
- **Title:** `TITLE` in `edl.py`. Its size, position and word timing are `TITLE_W`, `TITLE_Y` and `REVEAL` in `render.py`. The font is in `fonts/`.
- **Trails:** `COMET` (trail length), `draw_trail()` (look) and `ghosts()` (afterimages), all in `render.py`. To fix a trail that follows the wrong leg, add a hand-placed path to `MANUAL_TRACKS` in `edl.py`.
- **Contact effects:** `shockwave()`, `zoom_blur()`, `chroma()` and `impact_fx()` (punch-in and shake), in `render.py`.
- **Look:** `ACCENT` (the red used for the trails, rings, divider and "POV:"), plus `LUT_A`, `LUT_B` and `grade()`.
- **Music:** the bar patterns in `music()` in `audio.py`. Mix levels are at the bottom of the file.

## Notes

Real-ESRGAN (BSD-3) and YOLOv8-pose (AGPL-3.0) are used as tools only. No model weights are committed. `fonts/InterDisplay-ExtraBold.otf` is Inter, under the SIL Open Font License 1.1.
