"""Make sure every needed source frame is extracted, then run YOLOv8x-seg + YOLOv8x-pose
on them. Output: det/<clip>.pkl = {frame_idx: [ {box, conf, mask(packed), kpts} ]}"""
import os, sys, pickle, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from timeline import needed_frames, SRC_FPS
from ultralytics import YOLO
import torch
torch.set_num_threads(3)

S = '/tmp/claude-0/s/820227438406/scratchpad'
SRC = {'c1': S + '/w/c1.mp4', 'c2': S + '/w/c2.mp4', 'c3': S + '/w/c3.mov'}
need = needed_frames()

# extract missing frames (contiguous runs)
for clip, fr in need.items():
    d = f'{S}/frames/{clip}'
    miss = sorted(f for f in fr if not os.path.exists(f'{d}/{f:05d}.png'))
    runs = []
    for f in miss:
        if runs and f <= runs[-1][1] + 3: runs[-1][1] = f
        else: runs.append([f, f])
    for a, b in runs:
        a2, b2 = max(a - 3, 0), b + 3
        fps = SRC_FPS[clip]
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a2 / fps:.4f}', '-to', f'{(b2 + 0.5) / fps:.4f}',
                        '-i', SRC[clip], '-start_number', str(a2), '-vsync', '0', f'{d}/%05d.png'], check=True)
        print('extracted', clip, a2, b2, flush=True)

if len(sys.argv) > 1 and sys.argv[1] == 'extract':
    sys.exit()

seg = YOLO(S + '/models/yolov8x-seg.pt')
pose = YOLO(S + '/models/yolov8x-pose.pt')
os.makedirs(S + '/det', exist_ok=True)
for clip in ['c2', 'c3', 'c1']:
    out = f'{S}/det/{clip}.pkl'
    res = pickle.load(open(out, 'rb')) if os.path.exists(out) else {}
    fr = sorted(need[clip])
    for n, f in enumerate(fr):
        if f in res: continue
        p = f'{S}/frames/{clip}/{f:05d}.png'
        r = seg.predict(p, imgsz=640, classes=[0], conf=0.25, retina_masks=True, verbose=False)[0]
        q = pose.predict(p, imgsz=640, conf=0.25, verbose=False)[0]
        dets = []
        if r.boxes is not None and len(r.boxes):
            bx = r.boxes.xyxy.numpy(); cf = r.boxes.conf.numpy()
            ms = r.masks.data.numpy() > 0.5 if r.masks is not None else None
            pb = q.boxes.xyxy.numpy() if q.boxes is not None and len(q.boxes) else np.zeros((0, 4))
            pk = q.keypoints.data.numpy() if q.keypoints is not None and len(pb) else np.zeros((0, 17, 3))
            for i in range(len(bx)):
                kp = None
                if len(pb):
                    # IoU match pose box to seg box
                    x1 = np.maximum(pb[:, 0], bx[i, 0]); y1 = np.maximum(pb[:, 1], bx[i, 1])
                    x2 = np.minimum(pb[:, 2], bx[i, 2]); y2 = np.minimum(pb[:, 3], bx[i, 3])
                    inter = np.clip(x2 - x1, 0, None) * np.clip(y2 - y1, 0, None)
                    ua = (pb[:, 2] - pb[:, 0]) * (pb[:, 3] - pb[:, 1]) + (bx[i, 2] - bx[i, 0]) * (bx[i, 3] - bx[i, 1]) - inter
                    iou = inter / np.maximum(ua, 1)
                    j = int(np.argmax(iou))
                    if iou[j] > 0.5: kp = pk[j]
                dets.append(dict(box=bx[i], conf=float(cf[i]), shape=ms[i].shape,
                                 mask=np.packbits(ms[i]) if ms is not None else None, kpts=kp))
        res[f] = dets
        if n % 25 == 0:
            print(clip, n, len(fr), flush=True)
            pickle.dump(res, open(out, 'wb'))
    pickle.dump(res, open(out, 'wb'))
print('ALLDONE')
