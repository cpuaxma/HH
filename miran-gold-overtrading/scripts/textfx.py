"""Arabic text layers: per-word core alpha + the original caption's glow model."""
import numpy as np, cv2, json
from PIL import Image, ImageDraw, ImageFont
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
FONT=os.path.join(ROOT,'fonts','Cairo.ttf')
_GL=None
def _gl():
    global _GL
    if _GL is None: _GL=json.load(open(os.path.join(S,'work','glow.json')))
    return _GL
W,H=1080,1920
_fc={}
def font(size, weight='Black'):
    k=(size,weight)
    if k not in _fc:
        f=ImageFont.truetype(FONT,size,layout_engine=ImageFont.Layout.RAQM); f.set_variation_by_name(weight); _fc[k]=f
    return _fc[k]
def word_w(word,f): return f.getlength(word,direction='rtl',language='ar')
def layout(words,f,cx,base,space=None):
    """RTL line centred on cx; returns [(word,x_left,baseline)] in reading order."""
    space=space if space is not None else f.getlength(' ')
    ws=[word_w(w,f) for w in words]; tot=sum(ws)+space*(len(ws)-1)
    x=cx+tot/2; out=[]
    for w,wd in zip(words,ws):
        out.append((w,x-wd,base)); x-=wd+space
    return out, tot
def render_word(word,f,x,base,size=(W,H),blur=0.6):
    img=Image.new('L',size,0); d=ImageDraw.Draw(img)
    d.text((x,base),word,font=f,fill=255,anchor='ls',direction='rtl',language='ar')
    a=np.asarray(img,np.float32)/255
    if blur: a=cv2.GaussianBlur(a,(0,0),blur)
    return a
def glow(alpha, scale=1.5, gain=1.0):
    """Glow in 0-255 units, fitted on the original captions (sigmas in 720p px, so scale to 1080)."""
    GL=_gl(); return gain*sum(k*cv2.GaussianBlur(alpha,(0,0),s*scale) for k,s in zip(GL['coef'],GL['sig']))
def comp(base, core, a_core, G, a_glow, color=(245,245,245)):
    """base float32 BGR; core alpha; G glow (0-255); color BGR or per-pixel array."""
    c=np.clip(a_core*core,0,1)[...,None]
    col=np.asarray(color,np.float32)
    out=base*(1-c)+col*c
    if G is not None and a_glow>0:
        g=np.clip(a_glow*G/255.0,0,1)
        if g.ndim==2: g=g[...,None]
        out=255-(255-out)*(1-g)   # screen
    return out
