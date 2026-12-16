import sys, os, json, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw
from textfx import *
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
FPS=24
LOGO=os.path.join(ROOT,'assets','logo.png')
OUTV=sys.argv[1] if len(sys.argv)>1 else f'{S}/out_silent.mp4'
curves=json.load(open(f'{S}/work/curves.json'))
alphaB={k:{int(i):v for i,v in d.items()} for k,d in json.load(open(f'{S}/work/alphaB.json')).items()}
trackB={int(k):np.array(v,np.float32) for k,v in json.load(open(f'{S}/work/trackB.json')).items()}
vo=json.load(open(f'{S}/vo_final/vo.json'))

# ---------------- timeline (frame indices are 0-based in the output)
VO_AT={'l1':0.04,'l2':2.50,'l3':5.17}
C0=124                           # first frame of scene C in output (src f125)
c_end_t=VO_AT['l3']+vo['l3']['dur']+0.08
C_LEN=int(round(c_end_t*FPS))-C0 # frames of scene C in output
TAIL_SRC=list(range(140,180))     # stretched part of scene C
TAIL_LEN=C_LEN-15
BLACK=C0+C_LEN                   # one black frame, as in the original cut
O0=BLACK                         # outro starts on that black frame (outro frame 0 is black)
VO_AT['l4']=O0/FPS+0.25
OUT_LEN=int(round((vo['l4']['dur']+0.25+1.5)*FPS))
TOTAL=O0+OUT_LEN
json.dump({'vo_at':VO_AT,'total':TOTAL,'fps':FPS},open(f'{S}/work/timeline.json','w'))
print('C_LEN',C_LEN,'outro start',O0,'total',TOTAL,TOTAL/FPS)

def src_for(n):
    """(srcA, srcB, t) blend between two cleaned source frames (1-based numbering)."""
    if n<C0: return n+1,n+1,0
    k=n-C0
    if k<15: return 125+k,125+k,0
    u=(k-15)/(TAIL_LEN-1)*(len(TAIL_SRC)-1); i=int(np.floor(u)); t=u-i
    return TAIL_SRC[i],TAIL_SRC[min(i+1,len(TAIL_SRC)-1)],t
_cache={}
def plate(i):
    if i not in _cache:
        d='all' if i==85 else 'clean'
        im=cv2.imread(f'{S}/{d}/f{i:03d}.png')
        _cache[i]=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
        if len(_cache)>8: _cache.pop(next(iter(_cache)))
    return _cache[i]

# ---------------- captions: A (hook) per word, C whole block
fa=font(154)
A_LINES=[(['10','صفقات.'],540,318),(['بلا','خطة.'],540,486)]
A_KEYS=['10','TRADES.','NO','PLAN.']   # Arabic word k animates with original word k
A_WORDS=[]
for words,cx,bl in A_LINES:
    lay,_=layout(words,fa,cx,bl)
    for w,x,b in lay:
        a=render_word(w,fa,x,b); A_WORDS.append((a,glow(a)))
fc=font(120)
C_LINES=[(['1','صفقة','جيدة'],540,902),(['تغلب','10','عشوائية'],540,1070)]
C_core=np.zeros((H,W),np.float32)
for words,cx,bl in C_LINES:
    lay,tot=layout(words,fc,cx,bl); print('C width',tot)
    for w,x,b in lay: C_core=np.maximum(C_core,render_word(w,fc,x,b))
C_glow=glow(C_core)

# ---------------- card text (scene B), drawn in the f110 reference frame then tracked
B_REF=np.zeros((H,W),np.float32)
fb=font(47,'Bold')
B_WORDS=[]
lay,tot=layout(['تداول','مفرط','=','نزيف','بطيء'],fb,684,842); print('B width',tot)
B_KEYS=['OVERTRADING','OVERTRADING','=','SLOW','BLEED']
for (w,x,b),k in zip(lay,B_KEYS): B_WORDS.append((render_word(w,fb,x,b,blur=0.9),k))
fbl=font(46,'Bold')
B_WORDS.append((render_word('الرصيد',fbl,527,413,blur=0.9),'BALANCE'))
def warp1080(w):
    w=w.copy(); w[:,2]*=1.5; return w
def card_layer(i):
    """warped card-text core (sum over words, each with its reveal alpha) incl. motion blur."""
    if i<86 or i>124: return None
    acc=np.zeros((H,W),np.float32)
    samples=8 if i<=92 else 1
    for s in range(samples):
        t=(s+0.5)/samples if samples>1 else 1.0
        w=trackB[i]*t+trackB[i-1]*(1-t) if samples>1 else trackB[i]
        w=warp1080(w)
        for a,k in B_WORDS:
            al=alphaB[k].get(i,1.0) if i<100 else 1.0
            if al<=0.01: continue
            acc+=al*cv2.warpAffine(a,w,(W,H),flags=cv2.INTER_LINEAR)/samples
    return acc

# ---------------- small TRADE EXECUTED popup in the hook (f66-84), tracked by homography
trackPop={int(k):np.array(v,np.float32) for k,v in json.load(open(f'{S}/work/trackPop.json')).items()}
alphaPop={k:{int(i):v for i,v in d.items()} for k,d in json.load(open(f'{S}/work/alphaPop.json')).items()}
def fit(text,width,weight='Bold'):
    return font(max(8,int(40*width/word_w(text,font(40,weight)))),weight)
def rot_about(a,cx,cy,deg):
    M=cv2.getRotationMatrix2D((cx,cy),-deg,1.0); return cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_LINEAR)
POP=[]
hdr='تم تنفيذ الصفقة'; fh=fit(hdr,86)
lay,_=layout([hdr],fh,613,817); POP.append((render_word(hdr,fh,lay[0][1],817,blur=0.7),'HDR'))
pl=['تداول','مفرط','=','نزيف','بطيء']; fp=fit(' '.join(pl),150)
lay,_=layout(pl,fp,623,933)
for (w,x,b),k in zip(lay,['OVERTRADING','OVERTRADING','=','SLOW','BLEED']):
    POP.append((rot_about(render_word(w,fp,x,b,blur=0.7),623,926,2.5),k))
POP_REVEAL={'OVERTRADING':{67:0.3,68:0.7},'=':{69:0.3,70:0.75},'SLOW':{69:0.3,70:0.75},'BLEED':{70:0.0,71:0.35,72:0.8}}
def pop_alpha(k,i):
    if k=='HDR': return alphaPop['HDR'].get(i,0)
    r=POP_REVEAL[k]; first=min(r)
    if i<first: return 0.0
    return r.get(i,1.0)
def pop_layer(i):
    if i<66 or i>84: return None
    S3=np.diag([1.5,1.5,1]).astype(np.float32); Hm=S3@trackPop[i]@np.linalg.inv(S3)
    acc=np.zeros((H,W),np.float32)
    for a,k in POP:
        al=pop_alpha(k,i)
        if al>0.01: acc+=al*cv2.warpPerspective(a,Hm,(W,H),flags=cv2.INTER_LINEAR)
    return np.clip(acc,0,1)

# ---------------- outro
REVEAL_CORE=[v for v in curves['A']['10']['core'] if v>0][:12]
REVEAL_GLOW=curves['A']['10']['glow'][2:14]
def rev(k,curve):
    if k<0: return 0.0
    return curve[k] if k<len(curve) else 1.0
GOLD_TOP=np.array([170,236,255],np.float32); GOLD_BOT=np.array([40,150,212],np.float32)  # BGR
def gold_fill(y0,y1):
    t=np.clip((np.arange(H)[:,None]-y0)/max(1,(y1-y0)),0,1)[...,None]
    return (GOLD_TOP*(1-t)+GOLD_BOT*t)*np.ones((1,W,1),np.float32)
logo=Image.open(LOGO).convert('RGBA').resize((420,420),Image.LANCZOS)
LOGO_RGBA=np.zeros((H,W,4),np.float32)
lx,ly=540-210,410
LOGO_RGBA[ly:ly+420,lx:lx+420]=np.asarray(logo,np.float32)[...,[2,1,0,3]]
LOGO_A=LOGO_RGBA[...,3]/255
LOGO_GLOW=cv2.GaussianBlur(LOGO_A,(0,0),28)*0.55
items=[]  # (core, glow, color, start_frame)
def word_items(words,f,cx,bl,start,step=0,color=(245,245,245),glow_gain=1.0):
    lay,tot=layout(words,f,cx,bl)
    for k,(w,x,b) in enumerate(lay):
        a=render_word(w,f,x,b); items.append((a,glow(a,gain=glow_gain),color,start+k*step))
    return tot
t4=lambda word:int(round((VO_AT['l4']+[w for w in vo['l4']['words'] if w[0]==word][0][1])*FPS))-O0
word_items(['انضم','إلى','مجموعة'],font(100),540,980,1)
gy0,gy1=1040,1180
# brand name in English, in a condensed caps face like the original video's captions
from PIL import ImageFont
fe=ImageFont.truetype(os.path.join(ROOT,'fonts','BebasNeue-Regular.ttf'),200)
_lw=[fe.getlength(w) for w in ('MIRAN','GOLD')]; _sp=fe.getlength(' ')*1.1
_x=540-(sum(_lw)+_sp)/2
for _k,(_w,_l) in enumerate(zip(('MIRAN','GOLD'),_lw)):
    _img=Image.new('L',(W,H),0); ImageDraw.Draw(_img).text((_x,1180),_w,font=fe,fill=255,anchor='ls')
    _a=cv2.GaussianBlur(np.asarray(_img,np.float32)/255,(0,0),0.6)
    items.append((_a,glow(_a,gain=0.9),gold_fill(gy0,gy1),2+_k)); _x+=_l+_sp
# telegram pill: white line-art outline + paper plane + label
pill_start=t4('على')
fl=font(60,'Bold'); label='انضم على تيليجرام'
lw=word_w(label,fl); icon=64; gap=24; padx=58; ph=116
pw=lw+icon+gap+2*padx; px0=540-pw/2; py0=1245
pill=Image.new('L',(W,H),0); d=ImageDraw.Draw(pill)
d.rounded_rectangle([px0,py0,px0+pw,py0+ph],radius=ph/2,outline=255,width=5)
d.text((px0+pw-padx,py0+ph/2+20),label,font=fl,fill=255,anchor='rs',direction='rtl',language='ar')
ix,iy=px0+padx,py0+ph/2-icon/2
P=lambda u,v:(ix+u*icon,iy+v*icon)
d.line([P(0.02,0.46),P(0.98,0.08),P(0.80,0.92),P(0.42,0.66),P(0.02,0.46)],fill=255,width=5,joint='curve')
d.line([P(0.98,0.08),P(0.42,0.66),P(0.46,0.94),P(0.58,0.75)],fill=255,width=5,joint='curve')
pa=cv2.GaussianBlur(np.asarray(pill,np.float32)/255,(0,0),0.6)
items.append((pa,glow(pa),(245,245,245),pill_start))
lk=t4('الرابط')
word_items(['الرابط','في','البايو'],font(62,'Bold'),540,1465,lk,step=2)

def outro_frame(k):
    base=np.zeros((H,W,3),np.float32)
    if k==0: return base
    # logo: same reveal envelope as the words, plus a warm bloom
    ac,ag=rev(k-1,REVEAL_CORE),rev(k-1,REVEAL_GLOW)
    if ac>0:
        g=np.clip(ag*LOGO_GLOW,0,1)[...,None]
        base=255-(255-base)*(1-g*np.array([0.35,0.75,1.0],np.float32))
        a=(ac*LOGO_A)[...,None]; base=base*(1-a)+LOGO_RGBA[...,:3]*a
    for core,G,color,st in items:
        ac,ag=rev(k-st,REVEAL_CORE),rev(k-st,REVEAL_GLOW)
        if ac<=0: continue
        if isinstance(color,np.ndarray):
            Gc=(G[...,None]*np.array([0.45,0.80,1.0],np.float32))
            base=comp(base,core,ac,Gc,ag,color)
        else:
            base=comp(base,core,ac,G,ag,color)
    return base

def frame(n):
    if n>=O0: return outro_frame(n-O0)
    if n==BLACK: return np.zeros((H,W,3),np.float32)
    i0,i1,t=src_for(n)
    base=plate(i0) if t==0 else plate(i0)*(1-t)+plate(i1)*t
    if n<C0 and i0<=84:
        j=i0-1
        for k,(a,G) in enumerate(A_WORDS):
            cc=curves['A'][A_KEYS[k]]['core'][j]; gg=curves['A'][A_KEYS[k]]['glow'][j]
            if cc>0.005: base=comp(base,a,cc,G,gg)
        L=pop_layer(i0)
        if L is not None: base=comp(base,L,1,glow(L,scale=0.5,gain=0.25),1,(250,250,250))
    elif n<C0:
        L=card_layer(i0)
        if L is not None: base=comp(base,np.clip(L,0,1),1,glow(np.clip(L,0,1),gain=0.3),1,(250,250,250))
    else:
        k=n-C0
        cc=curves['C']['core'][min(k,len(curves['C']['core'])-1)] if k<15 else 1.0
        gg=curves['C']['glow'][min(k,len(curves['C']['glow'])-1)] if k<15 else 1.0
        base=comp(base,C_core,cc,C_glow,gg)
    return base

if __name__=='__main__':
    only=os.environ.get('FRAMES')
    if only:
        for n in map(int,only.split(',')):
            cv2.imwrite(f'{S}/prev_{n:03d}.png',np.clip(frame(n),0,255).astype(np.uint8))
        sys.exit()
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-preset','slow','-crf','14','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',OUTV],stdin=subprocess.PIPE)
    for n in range(TOTAL):
        p.stdin.write(np.clip(frame(n),0,255).astype(np.uint8).tobytes())
        if n%24==0: print('frame',n,'/',TOTAL,flush=True)
    p.stdin.close(); p.wait()
