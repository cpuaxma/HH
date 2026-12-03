"""Analysis pass: per-frame pose (YOLOv8s-pose) for both clips and camera motion for Clip A.

Usage: python3 analyze.py <workdir>
Reads <workdir>/src/clipA.mov, clipB.mov and <workdir>/models/yolov8s-pose.onnx
Writes <workdir>/cache/pose_A.npz, pose_B.npz, motion_A.npz
"""
import sys, os, numpy as np, cv2, onnxruntime as ort

W = sys.argv[1]
_sess = None


def session():
    global _sess
    if _sess is None:
        _sess = ort.InferenceSession(f"{W}/models/yolov8s-pose.onnx", providers=["CPUExecutionProvider"])
    return _sess


def letterbox(img, size=640):
    h, w = img.shape[:2]
    r = min(size / h, size / w)
    nh, nw = int(round(h * r)), int(round(w * r))
    out = np.full((size, size, 3), 114, np.uint8)
    top, left = (size - nh) // 2, (size - nw) // 2
    out[top:top + nh, left:left + nw] = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA)
    return out, r, left, top


def nms(boxes, scores, thr=0.5):
    order = scores.argsort()[::-1]; keep = []
    while order.size:
        i = order[0]; keep.append(i)
        xx1 = np.maximum(boxes[i, 0], boxes[order[1:], 0]); yy1 = np.maximum(boxes[i, 1], boxes[order[1:], 1])
        xx2 = np.minimum(boxes[i, 2], boxes[order[1:], 2]); yy2 = np.minimum(boxes[i, 3], boxes[order[1:], 3])
        inter = np.clip(xx2 - xx1, 0, None) * np.clip(yy2 - yy1, 0, None)
        a = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
        iou = inter / (a[i] + a[order[1:]] - inter + 1e-9)
        order = order[1:][iou < thr]
    return keep


def pose(img, conf=0.35):
    lb, r, left, top = letterbox(img)
    x = lb[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255.0
    out = session().run(None, {"input": x})[0][0].T  # 8400 x 56
    out = out[out[:, 4] > conf]
    if not len(out):
        return np.zeros((0, 56), np.float32)
    b = np.stack([out[:, 0] - out[:, 2] / 2, out[:, 1] - out[:, 3] / 2, out[:, 0] + out[:, 2] / 2, out[:, 1] + out[:, 3] / 2], 1)
    keep = nms(b, out[:, 4])
    res = []
    for i in keep:
        bb = (b[i] - [left, top, left, top]) / r
        k = out[i, 5:].reshape(17, 3).copy()
        k[:, 0] = (k[:, 0] - left) / r; k[:, 1] = (k[:, 1] - top) / r
        res.append(np.concatenate([bb, [out[i, 4]], k.ravel()]))
    return np.array(res, np.float32)


if __name__ == "__main__":
    os.makedirs(f"{W}/cache", exist_ok=True)
    for name in "AB":
        cap = cv2.VideoCapture(f"{W}/src/clip{name}.mov")
        fps = cap.get(cv2.CAP_PROP_FPS)
        dets, prev, motion = [], None, []
        i = 0
        while True:
            ok, f = cap.read()
            if not ok:
                break
            dets.append(pose(f))
            if name == "A":
                g = cv2.cvtColor(cv2.resize(f, (360, 640)), cv2.COLOR_BGR2GRAY)
                if prev is None:
                    motion.append([0, 0, 0])
                else:
                    # background features only: mask out detected people
                    mask = np.full(g.shape, 255, np.uint8)
                    for d in dets[-1]:
                        x1, y1, x2, y2 = (d[:4] / 2).astype(int)
                        mask[max(0, y1 - 10):y2 + 10, max(0, x1 - 10):x2 + 10] = 0
                    p0 = cv2.goodFeaturesToTrack(prev, 300, 0.01, 8, mask=mask)
                    m = None
                    if p0 is not None and len(p0) > 10:
                        p1, st, _ = cv2.calcOpticalFlowPyrLK(prev, g, p0, None)
                        good = st.ravel() == 1
                        if good.sum() > 10:
                            m, _ = cv2.estimateAffinePartial2D(p0[good], p1[good], method=cv2.RANSAC)
                    if m is None:
                        motion.append([0, 0, 0])
                    else:
                        motion.append([m[0, 2] * 2, m[1, 2] * 2, np.arctan2(m[1, 0], m[0, 0])])
                prev = g
            i += 1
            if i % 200 == 0:
                print(name, i, flush=True)
        arr = np.empty(len(dets), object); arr[:] = dets
        np.savez(f"{W}/cache/pose_{name}.npz", dets=arr, fps=fps, allow_pickle=True)
        if name == "A":
            np.savez(f"{W}/cache/motion_A.npz", motion=np.array(motion))
        print(name, "done", i)
