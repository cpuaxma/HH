# Remove English captions from scene A (hook, f1-84) and scene C (f125-179).
# The caption sits on black: blank its glow zone, then keep only line art that is clearly brighter
# than what the caption glow could explain and that is not on an old letter.
import numpy as np, cv2, json, os
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
OUT=f'{S}/clean'; os.makedirs(OUT,exist_ok=True)
def rd(i): return cv2.imread(f'{S}/all/f{i:03d}.png').astype(np.float32)
def disk(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
# fit the caption glow (sum of 3 gaussians around the letter shapes) on the hook, where the background is black
_r=rd(40); _g=_r.mean(2)
_core=np.zeros_like(_g,bool); _core[110:350,90:630]=_g[110:350,90:630]>150
_zone=cv2.dilate(_core.astype(np.uint8),disk(28))>0; _zone[372:]=False
_ring=_zone&~(cv2.dilate(_core.astype(np.uint8),disk(2))>0)
_sig=[2.5,6,14]
_A=np.stack([cv2.GaussianBlur(_core.astype(np.float32),(0,0),s)[_ring] for s in _sig],1)
_coef,*_=np.linalg.lstsq(_A,_g[_ring],rcond=None)
json.dump({'sig':_sig,'coef':_coef.tolist()},open(f'{S}/work/glow.json','w'))
gl=json.load(open(f'{S}/work/glow.json'))
def glow(c):
    c=c.astype(np.float32); return sum(k*cv2.GaussianBlur(c,(0,0),s) for k,s in zip(gl['coef'],gl['sig']))
curves={}
def clean(i, f, core, zone, G, a_core, a_glow, thr=70, box=None):
    fg=f.mean(2)
    expect=a_glow*G + a_core*255*(cv2.dilate(core.astype(np.uint8),disk(3))>0)
    keep=zone & (fg > expect + thr) & ~(cv2.dilate(core.astype(np.uint8),disk(3))>0 if a_core>0.05 else np.zeros_like(core))
    if box is not None and a_core>0.05:
        y0,y1,x0,x1=box; keep[y0:y1,x0:x1]=False
    keep=cv2.dilate(keep.astype(np.uint8),disk(1)).astype(np.float32)
    keep=cv2.GaussianBlur(keep,(0,0),0.8)
    z=cv2.GaussianBlur(zone.astype(np.float32),(0,0),4)   # feather the blanked zone
    w=np.clip(z*(1-keep),0,1)[...,None]
    return f*(1-w)
# ---------------- scene A: per-word fades
ref=rd(40); g=ref.mean(2)
core=np.zeros_like(g,bool); core[110:350,90:630]=g[110:350,90:630]>110
words=[('10',(110,232,90,215)),('TRADES.',(110,232,215,630)),('NO',(232,350,90,290)),('PLAN.',(232,350,290,630))]
wcore=[]
for n,(y0,y1,x0,x1) in words:
    m=np.zeros_like(core); m[y0:y1,x0:x1]=core[y0:y1,x0:x1]; wcore.append(m)
zoneA=cv2.dilate(core.astype(np.uint8),disk(34))>0; zoneA[380:]=False
ring=lambda m:(cv2.dilate(m.astype(np.uint8),disk(10))>0)&~(cv2.dilate(m.astype(np.uint8),disk(3))>0)&~(cv2.dilate(core.astype(np.uint8),disk(3))>0)
rings=[ring(m) for m in wcore]
refc=[g[m].mean() for m in wcore]; refr=[g[r].mean() for r in rings]
Gw=[glow(m) for m in wcore]
cA={n:{'core':[],'glow':[]} for n,_ in words}
for i in range(1,85):
    f=rd(i); fg=f.mean(2); G=np.zeros_like(fg); ac_max=0
    for k,(n,_) in enumerate(words):
        ac=0. if i>=84 else float(np.clip(fg[wcore[k]].mean()/refc[k],0,1))
        ag=0. if i>=84 else float(np.clip(fg[rings[k]].mean()/refr[k],0,1))
        cA[n]['core'].append(round(ac,3)); cA[n]['glow'].append(round(ag,3))
        G+=ag*Gw[k]; ac_max=max(ac_max,ac)
    out=clean(i,f,core,zoneA,G,1.0 if ac_max>0.02 else 0,1.0)
    cv2.imwrite(f'{OUT}/f{i:03d}.png',np.clip(out,0,255).astype(np.uint8))
curves['A']=cA
# ---------------- scene C: whole caption fades together
ref=rd(160); g=ref.mean(2)
core=np.zeros_like(g,bool); core[548:722,20:700]=g[548:722,20:700]>200
core=cv2.morphologyEx(core.astype(np.uint8),cv2.MORPH_OPEN,disk(2))>0
G0=glow(core)
zoneC=cv2.dilate(core.astype(np.uint8),disk(34))>0
ringC=(cv2.dilate(core.astype(np.uint8),disk(9))>0)&~(cv2.dilate(core.astype(np.uint8),disk(3))>0)&(g<G0+25)
refc=g[core].mean(); refr=g[ringC].mean()
cC={'core':[],'glow':[]}
for i in range(125,180):
    f=rd(i); fg=f.mean(2)
    ac=float(np.clip(fg[core].mean()/refc,0,1)); ag=float(np.clip(fg[ringC].mean()/refr,0,1))
    cC['core'].append(round(ac,3)); cC['glow'].append(round(ag,3))
    out=clean(i,f,core,zoneC,ag*G0,1.0 if ac>0.02 else 0,1.0,box=(548,720,24,696))
    cv2.imwrite(f'{OUT}/f{i:03d}.png',np.clip(out,0,255).astype(np.uint8))
curves['C']=cC
json.dump(curves,open(f'{S}/work/curves.json','w'))
