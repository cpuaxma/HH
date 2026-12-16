import numpy as np, cv2, json
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
def gray(i): return cv2.imread(f'{S}/all/f{i:03d}.png',0).astype(np.float32)/255
REF=110
ref=gray(REF)
mask=np.zeros_like(ref,np.uint8)
mask[150:600,200:715]=1
mask[285:480,265:650]=0   # changing number + chart
mask[505:575,260:660]=0   # the caption line itself (reveals)
ref_b=cv2.GaussianBlur(ref,(0,0),1.2)
W={REF:np.eye(2,3,dtype=np.float32)}
crit=(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,200,1e-6)
def track(seq):
    prev=np.eye(2,3,dtype=np.float32); prev2=prev.copy()
    for i in seq:
        best=(-2,None)
        for blur in (1.2,3.0,6.0):
            f=cv2.GaussianBlur(gray(i),(0,0),blur); r=cv2.GaussianBlur(ref,(0,0),blur)
            for init in (prev, prev+(prev-prev2), prev+2*(prev-prev2)):
                w=init.astype(np.float32).copy()
                try: cc,w=cv2.findTransformECC(r,f,w,cv2.MOTION_AFFINE,crit,mask,5)
                except cv2.error: cc=-1
                if cc>best[0]: best=(cc,w)
            if best[0]>0.95: break
        cc,w=best
        if w is None: w=prev+(prev-prev2)
        W[i]=w; prev2=prev; prev=w
        print(i, f'cc={cc:.3f}', np.round(w,3).tolist())
track(range(REF+1,125)); track(range(REF-1,84,-1))
json.dump({k:v.tolist() for k,v in W.items()},open(f'{S}/work/trackB.json','w'))
