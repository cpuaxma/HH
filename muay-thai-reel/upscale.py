"""AI-upscale (Real-ESRGAN general x4v3) the Clip B frames the edit uses.

Only the action band (rows BAND_Y0..BAND_Y1 of the 478x850 source) is upscaled:
the ceiling and floor are cropped away in every shot anyway.
Usage: python3 upscale.py <workdir> [workers]
Writes <workdir>/cache/B_up/<frame>.jpg (1912 x 4*(BAND_Y1-BAND_Y0))
"""
import sys, os, numpy as np, cv2
from multiprocessing import Pool
import edl

BAND_Y0, BAND_Y1 = 170, 710
W = sys.argv[1]
OUT = f"{W}/cache/B_up"


def needed_frames():
    fps = 24.0
    ranges = []
    for s in edl.SHOTS:
        if s["clip"] == "B":
            ranges.append((s["anchors"][0][0], s["anchors"][-1][0]))
        elif s["clip"] == "split":
            for p in s["bottom"]["parts"]:
                ranges.append((p[0][0], p[-1][0]))
    frames = set()
    for a, b in ranges:
        for f in range(int(a * fps) - 2, int(b * fps) + 3):
            frames.add(f)
    return sorted(frames)


def work(chunk):
    import onnxruntime as ort
    so = ort.SessionOptions(); so.intra_op_num_threads = 2
    sess = ort.InferenceSession(f"{W}/models/realesr-general-x4v3.onnx", so, providers=["CPUExecutionProvider"])
    cap = cv2.VideoCapture(f"{W}/src/clipB.mov")
    for f in chunk:
        path = f"{OUT}/{f:05d}.jpg"
        if os.path.exists(path):
            continue
        cap.set(cv2.CAP_PROP_POS_FRAMES, f)
        ok, img = cap.read()
        if not ok:
            continue
        band = img[BAND_Y0:BAND_Y1]
        x = band[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255.0
        y = sess.run(None, {"input": x})[0][0]
        up = (np.clip(y.transpose(1, 2, 0), 0, 1) * 255 + 0.5).astype(np.uint8)[:, :, ::-1]
        cv2.imwrite(path + ".tmp.jpg", up, [cv2.IMWRITE_JPEG_QUALITY, 95])
        os.replace(path + ".tmp.jpg", path)
        print(f, flush=True)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    fr = needed_frames()
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 2
    print("frames", len(fr), flush=True)
    with Pool(n) as p:
        p.map(work, [fr[i::n] for i in range(n)])
    print("done", flush=True)
