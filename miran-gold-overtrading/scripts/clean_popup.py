"""Erase the small TRADE EXECUTED popup's English (f66-84), tracked by homography; record word reveals."""
import numpy as np, cv2, json
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
Hs={int(k):np.array(v,np.float32) for k,v in json.load(open(f'{S}/work/trackPop.json')).items()}
ref=cv2.imread(f'{S}/all/f076.png').astype(np.float32); g=ref.mean(2)
def box(y0,y1,x0,x1,th=60):
    m=np.zeros(g.shape,np.uint8); m[y0:y1,x0:x1]=g[y0:y1,x0:x1]>th; return m
words={'HDR':box(534,547,379,440),'OVERTRADING':box(609,625,365,413),'=':box(609,625,413,420),'SLOW':box(609,625,420,451),'BLEED':box(609,626,451,469)}
allm=np.clip(sum(words.values()),0,1)
alpha={k:{} for k in words}
for i in range(66,85):
    f=cv2.imread(f'{S}/clean/f{i:03d}.png').astype(np.float32)
    o=cv2.imread(f'{S}/all/f{i:03d}.png').astype(np.float32).mean(2)
    Hm=Hs[i]
    for k,m in words.items():
        wm=cv2.warpPerspective(m,Hm,(720,1280),flags=cv2.INTER_NEAREST)>0
        alpha[k][i]=round(float(np.clip(o[wm].mean()/g[m>0].mean(),0,1)) if wm.any() else 0,3)
    wm=cv2.warpPerspective(allm,Hm,(720,1280),flags=cv2.INTER_LINEAR)
    m=(cv2.dilate(wm,np.ones((5,5),np.uint8))>0).astype(np.float32)
    keep=1-m; sg=4
    bg=cv2.GaussianBlur(f*keep[...,None],(0,0),sg)/np.maximum(cv2.GaussianBlur(keep,(0,0),sg),1e-3)[...,None]
    mf=np.maximum(cv2.GaussianBlur(m,(0,0),1.0),m)[...,None]
    cv2.imwrite(f'{S}/clean/f{i:03d}.png',np.clip(f*(1-mf)+bg*mf,0,255).astype(np.uint8))
json.dump(alpha,open(f'{S}/work/alphaPop.json','w'))
for k in alpha: print(k,[alpha[k][i] for i in range(66,85)])
