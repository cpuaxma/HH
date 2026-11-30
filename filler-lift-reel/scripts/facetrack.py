"""Face landmarks per frame (MediaPipe Face Landmarker), for labels that follow her face.

    python3 scripts/facetrack.py work/face_landmarker.task work/src720 src/data/face.json
"""
import json, os, sys
import cv2, numpy as np
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

model, frames_dir, out_path = sys.argv[1:4]
lm = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=model), running_mode=vision.RunningMode.VIDEO, num_faces=1))
N=len(os.listdir(frames_dir)); out=[]
KEYS = {"temple":[54,21,162],"brow":[70,63,105],"cheek":[116,117,123,50],"jaw":[172,136,150],"jowl":[150,149,176],
        "chin":[152],"forehead":[10],"leftEdge":[234],"rightEdge":[454],"noseTip":[1],"eyeR":[33,133],"eyeL":[362,263],"mouth":[13,14]}
for i in range(N):
    fr = cv2.cvtColor(cv2.imread(f"{frames_dir}/{i+1:04d}.jpg"), cv2.COLOR_BGR2RGB)
    r = lm.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=fr), int(i*1000/30))
    if not r.face_landmarks: out.append(None); continue
    p = np.array([[q.x,q.y] for q in r.face_landmarks[0]])
    d = {k:p[v].mean(0).round(4).tolist() for k,v in KEYS.items()}
    d["bbox"] = [*p.min(0).round(4).tolist(), *p.max(0).round(4).tolist()]
    out.append(d)
# fill gaps + smooth (centered moving average, 5 frames)
idx=[i for i,d in enumerate(out) if d]; print("detected",len(idx),"/",N)
for i in range(N):
    if out[i] is None: out[i]=out[min(idx,key=lambda j:abs(j-i))]
keys=list(out[0].keys()); sm=[]
for i in range(N):
    w=[out[j] for j in range(max(0,i-2),min(N,i+3))]
    sm.append({k:np.mean([x[k] for x in w],0).round(4).tolist() for k in keys})
json.dump(sm, open(out_path,"w"))
print(sm[0]); print(sm[300])
