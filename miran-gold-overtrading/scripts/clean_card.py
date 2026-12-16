import numpy as np, cv2, json
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
W={int(k):np.array(v,np.float32) for k,v in json.load(open(f'{S}/work/trackB.json')).items()}
def disk(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
ref=cv2.imread(f'{S}/all/f110.png').astype(np.float32); g=ref.mean(2)
H,Wd=g.shape
boxes={'OVERTRADING':(530,564,277,456),'=':(530,564,459,478),'SLOW':(530,564,480,554),'BLEED':(530,564,556,636),'BALANCE':(246,281,346,474)}
cores={}
for n,(y0,y1,x0,x1) in boxes.items():
    m=np.zeros_like(g,np.uint8); m[y0:y1,x0:x1]=(g[y0:y1,x0:x1]>90); cores[n]=m
soft={n:np.zeros_like(g,np.uint8) for n in boxes}
for n,(y0,y1,x0,x1) in boxes.items(): soft[n][y0:y1,x0:x1]=(g[y0:y1,x0:x1]>28)
allm=sum(soft.values()).clip(0,1)
alph={n:{} for n in boxes}
for i in range(85,125):
    f=cv2.imread(f'{S}/all/f{i:03d}.png'); fg=f.astype(np.float32).mean(2)
    w=W[i]
    s=np.sqrt(abs(np.linalg.det(w[:,:2])))
    blur_extra = 0 if i>=91 else int(round((91-i)*2.5))
    for n,m in cores.items():
        wm=cv2.warpAffine(m,w,(Wd,H),flags=cv2.INTER_NEAREST)>0
        alph[n][i]=round(float(fg[wm].mean()/g[m>0].mean()) if wm.any() else 0,3)
    wm=cv2.warpAffine(allm.astype(np.uint8),w,(Wd,H),flags=cv2.INTER_LINEAR)
    wm=cv2.dilate(wm,disk(max(4,int(4*s))+blur_extra))
    if i in (85,86,87,88):  # zoom-blur frames: smear the mask along the zoom
        wm=cv2.dilate(wm,disk(4+blur_extra))
    m=(wm>0).astype(np.float32)
    ff=f.astype(np.float32); keep=1-m
    sg=6+blur_extra
    bg=cv2.GaussianBlur(ff*keep[...,None],(0,0),sg)/np.maximum(cv2.GaussianBlur(keep,(0,0),sg),1e-3)[...,None]
    mf=cv2.GaussianBlur(m,(0,0),1.5); mf=np.maximum(mf,m)[...,None]
    out=np.clip(ff*(1-mf)+bg*mf,0,255).astype(np.uint8)
    cv2.imwrite(f'{S}/clean/f{i:03d}.png',out)
json.dump(alph,open(f'{S}/work/alphaB.json','w'))
for n in alph: print(n, [alph[n][i] for i in range(85,100)])
