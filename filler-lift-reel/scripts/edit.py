"""Cut the pauses, grade, upscale and clean the voice.

    python3 scripts/edit.py assets/source.mp4 work

Writes work/edited_1080.mp4 (plate), work/edited_720.mp4 (for matting/face tracking),
work/voice.wav and work/edl.json (copy edl.json to src/data/).
The source is iPhone HDR (HLG, BT.2020): the matrix is converted to BT.709 before grading.
"""
import json, os, subprocess, sys
SRC = os.path.abspath(sys.argv[1])
WORK = sys.argv[2] if len(sys.argv) > 2 else "work"
os.makedirs(WORK, exist_ok=True); os.chdir(WORK)
FPS = 30
# keep ranges in source seconds (pauses removed between them)
KEEP = [(0.62,4.10),(4.38,8.50),(8.84,13.72),(14.18,17.00),(17.20,23.10),(23.42,26.00)]
segs=[]; out=0
for a,b in KEEP:
    fa, fb = round(a*FPS), round(b*FPS)
    segs.append({"srcStart":fa,"srcEnd":fb,"outStart":out,"outEnd":out+(fb-fa)})
    out += fb-fa
json.dump({"fps":FPS,"segments":segs,"durationInFrames":out}, open("edl.json","w"), indent=1)
print(segs, out, out/FPS)
grade = "scale=in_color_matrix=bt2020:out_color_matrix=bt709:in_range=tv:out_range=tv,eq=contrast=1.04:saturation=1.05:gamma=0.99,colorbalance=rm=0.018:bm=-0.015:rh=0.008:bh=-0.008"
fc=[]
for i,s in enumerate(segs):
    fc.append(f"[0:v]trim=start_frame={s['srcStart']}:end_frame={s['srcEnd']},setpts=PTS-STARTPTS[v{i}]")
    a,b = s['srcStart']/FPS, s['srcEnd']/FPS
    fc.append(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={b-a-0.015:.4f}:d=0.015[a{i}]")
n=len(segs)
fc.append("".join(f"[v{i}][a{i}]" for i in range(n))+f"concat=n={n}:v=1:a=1[vc][ac]")
fc.append(f"[vc]{grade},split[g1][g2]")
fc.append("[g1]scale=1080:1920:flags=lanczos,unsharp=5:5:0.35:5:5:0[vhd]")
fc.append("[g2]null[vsd]")
fc.append("[ac]highpass=f=75,lowpass=f=15500,afftdn=nr=10:nf=-42:tn=1,equalizer=f=250:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1.5:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000,asplit[a1][a2]")
subprocess.run(["ffmpeg","-y","-v","error","-i",SRC,"-filter_complex",";".join(fc),
  "-map","[vhd]","-map","[a1]","-c:v","libx264","-crf","12","-preset","slow","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-r","30","-c:a","aac","-b:a","256k","edited_1080.mp4",
  "-map","[vsd]","-c:v","libx264","-crf","14","-r","30","-an","edited_720.mp4",
  "-map","[a2]","-c:a","pcm_s16le","voice.wav"],check=True)
