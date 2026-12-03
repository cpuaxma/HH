# Muay Thai pad-work reel

A 33-second, 9:16 (1080×1920, 30 fps) Instagram Reel cut from two phone clips of pad work. Clip A is an outdoor ring, filmed handheld. Clip B is an indoor gym, filmed as a static wide shot at low resolution. The output is `muay_thai_reel.mp4`.

`TIMELINE.md` is the full timestamped edit: every cut, speed ramp, text hit, sound and reframe, with the exact source moments. It is generated from `edl.py`, so the two always match.

## What it does

- **Hook (0-2 s).** The hardest kick plays in slow motion, with a traced kick arc and a sound hit, under "THIS IS WHAT / 1 ROUND / LOOKS LIKE". It smash-cuts into full speed on the beat drop.
- **Cuts on the strike.** All 36 strikes land on the 150 BPM grid. Each cut, punch-in, shake, label and sound hit is keyed to the strike's contact frame.
- **Speed ramps.** Heavy strikes run at full speed into contact, drop to 30-38% at contact, then snap back. Slow motion uses optical-flow frame interpolation.
- **Freeze.** The cleanest roundhouse freezes for two frames at peak extension, with a single white-frame flash.
- **Keywords behind the fighter.** KNEE, ROUND/HOUSE and TEEP are rotoscoped behind the fighters with U²-Net, and each fills solid on contact.
- **Kinetic labels.** "JAB – CROSS – BODY – RIGHT KICK", "SPINNING BACKFIST" and others build up one word per strike.
- **Kick arcs.** Thin white lines trace the foot's path, tracked with pose estimation.
- **Split screen.** The outdoor ring (top) and indoor gym (bottom) land kicks on the same frame.
- **Strike counter.** A counter with a round-progress bar runs in the top-right corner.
- **Clip B upscaling.** Clip B is upscaled 4x with Real-ESRGAN, then reframed by a virtual camera that follows both fighters and crops out the empty ceiling and floor.
- **Grade.** Clip A gets warm daylight with boosted contrast. Clip B has its red cast removed and skin matched to Clip A, but keeps the red LED accents as mood.
- **Sound.** An original phonk/Thai-percussion beat (synthesized, no stock music) is ducked under louder, punchier real pad cracks with sub-bass hits, over the gym's own ambience.
- **Closer.** The trainer's grin plays in slow motion, then freezes under "1 ROUND. 35 STRIKES. STILL SMILING." and the CTA "FOLLOW FOR ROUND 2".

## Rebuild

Python 3 with `opencv-python-headless numpy scipy soundfile onnxruntime pillow`, plus ffmpeg on the PATH.

```
W=/path/to/workdir                     # scratch space, ~1 GB
mkdir -p $W/src $W/models
cp <clip A>.mov $W/src/clipA.mov       # ac908166-5598cb8d-b4ad-43ad-b96e-10f4bd03a640.mov
cp <clip B>.mov $W/src/clipB.mov       # 42715fec-7551be1b-787b-46a8-b8d2-bf923bc1b406.mov
for c in A B; do ffmpeg -i $W/src/clip$c.mov -ac 1 -ar 48000 $W/src/$c.wav; done

# models (ONNX)
curl -L -o $W/models/yolov8s-pose.onnx https://huggingface.co/mobilint/YOLOv8s-pose/resolve/main/yolov8s-pose.onnx
curl -L -o $W/models/realesr-general-x4v3.onnx https://huggingface.co/thisismert/real-esrgan-onnx/resolve/main/onnx/realesr-general-x4v3.onnx
curl -L -o $W/models/u2net_human_seg.onnx https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net_human_seg.onnx

python3 analyze.py $W                  # pose for both clips + Clip A camera motion   (~6 min)
python3 upscale.py $W 2                # Real-ESRGAN on the 286 Clip B frames used    (~15 min)
python3 render.py  $W video $W/v.mp4 4 # picture                                      (~10 min, 4 cores)
python3 audio.py   $W $W/mix.wav       # soundtrack                                   (seconds)
ffmpeg -i $W/v.mp4 -i $W/mix.wav -map 0:v -map 1:a -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p \
       -c:a aac -b:a 256k -af loudnorm=I=-13:TP=-1:LRA=7 -movflags +faststart -shortest muay_thai_reel.mp4
python3 make_timeline.py               # refresh TIMELINE.md
```

`python3 render.py $W stills <dir> 0.4,9.8,26.4` renders single frames for checking.

## Editing

- **Cuts, ramps and strikes:** `SHOTS` in `edl.py`. Each shot is a list of `(source_time, reel_time)` anchors. The slope between two anchors is the playback speed. A repeated source time is a freeze. Impacts are given in source time, and their reel times are derived from the anchors.
- **Keywords:** set `keyword=dict(text=[...], t_in, t_hit, color)` on a shot. The word appears as an outline at `t_in` and fills on `t_hit`.
- **Labels:** the third field of each impact. Labelled impacts build the combo line.
- **Look:** in `render.py`, `ACCENT` is the accent color. `LUT_A` and `LUT_B` hold the per-clip channel gains and contrast. `grade()` holds Clip B's red-accent mask.
- **Music:** in `audio.py`, the bar patterns in `music()` (`kick_bar`, `bass_bar`, `bell_bar`) set the beat. Mix levels are at the bottom of the file.

## Notes

- Neither clip has a clear elbow strike, so the reel uses TEEP, KNEE and ROUND/HOUSE as the keywords instead of inventing an ELBOW.
- Pose estimation shows every kick is thrown with the right (rear) leg from an orthodox stance, so the combos read "RIGHT KICK".
- The strike at Clip A 25.52 is a spinning backfist.
- The "RD 1" bar and the "1 ROUND" framing are a stylized compression of the session, not a literal three-minute round.
- Anton is under the SIL Open Font License (`fonts/Anton-OFL.txt`). Real-ESRGAN (BSD-3), U²-Net (Apache-2.0) and YOLOv8-pose (AGPL-3.0) are used as tools only. No model weights are committed.
