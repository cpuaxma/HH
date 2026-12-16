import numpy as np, cv2, json
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
def gray(i,b): return cv2.GaussianBlur(cv2.imread(f'{S}/all/f{i:03d}.png',0).astype(np.float32)/255,(0,0),b)
REF=76
quad=np.array([[377,513],[493,513],[482,635],[358,627]],np.int32)
mask=np.zeros((1280,720),np.uint8); cv2.fillPoly(mask,[quad],1)
mask=cv2.dilate(mask,np.ones((9,9),np.uint8))
num=np.array([[372,550],[470,550],[468,602],[368,600]],np.int32); cv2.fillPoly(mask,[num],0)
crit=(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,300,1e-6)
Hs={REF:np.eye(3,dtype=np.float32)}
def track(seq):
    prev=np.eye(3,dtype=np.float32); prev2=prev.copy()
    for i in seq:
        best=(-2,None)
        for b in (1.0,2.0,4.0):
            r=gray(REF,b); f=gray(i,b)
            for init in (prev,prev+(prev-prev2)):
                w=init.astype(np.float32).copy()
                try: cc,w=cv2.findTransformECC(r,f,w,cv2.MOTION_HOMOGRAPHY,crit,mask,5)
                except cv2.error: cc=-1
                if cc>best[0]: best=(cc,w)
            if best[0]>0.9: break
        cc,w=best
        if w is None: w=prev
        Hs[i]=w; prev2=prev; prev=w
        c=cv2.perspectiveTransform(np.float32([[[377,513]]]),w)[0,0]
        print(i,f'cc={cc:.3f} TL->{c.round(1)}')
track(range(REF+1,85)); track(range(REF-1,59,-1))
json.dump({k:v.tolist() for k,v in Hs.items()},open(f'{S}/work/trackPop.json','w'))
