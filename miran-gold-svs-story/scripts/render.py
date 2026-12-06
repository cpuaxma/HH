import numpy as np, cv2, subprocess, sys, os
# usage: VID=walkthrough.mp4 IMG=svs-sign.jpg python3 scripts/render.py all out/video_noaudio.mp4
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=ROOT
VID=os.environ['VID']
IMG=os.environ['IMG']
LOGO=os.path.join(ROOT,'..','miran-gold-reel','public','logo.png')
os.makedirs(S+'/frames',exist_ok=True)
W,H,FPS,DUR=1080,1920,30,14.5
NF=int(round(DUR*FPS))
only=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 and sys.argv[1]!='all' else None
out_path=sys.argv[2] if len(sys.argv)>2 else S+'/out/video_noaudio.mp4'

def clamp(x,a=0,b=1): return max(a,min(b,x))
def ease(x): x=clamp(x); return 1-(1-x)**3            # ease-out cubic
def eio(x): x=clamp(x); return x*x*(3-2*x)             # smoothstep
def ramp(t,a,b): return clamp((t-a)/(b-a))

# ---------- grade (shared by photo and footage) ----------
x=np.arange(256)/255.0
curve=x-0.22*np.sin(2*np.pi*x)/(2*np.pi)              # gentle S-curve
lutR=np.clip(curve*1.018*255,0,255).astype(np.uint8)
lutG=np.clip(curve*1.000*255,0,255).astype(np.uint8)
lutB=np.clip(curve*0.972*255,0,255).astype(np.uint8)
def grade(rgb):
    o=np.empty_like(rgb)
    o[...,0]=lutR[rgb[...,0]]; o[...,1]=lutG[rgb[...,1]]; o[...,2]=lutB[rgb[...,2]]
    f=o.astype(np.float32); l=f@np.array([.299,.587,.114],np.float32)
    f=l[...,None]+(f-l[...,None])*1.05
    return np.clip(f,0,255).astype(np.uint8)

# ---------- footage: reframe (1.25x, ceiling trimmed) ----------
CW,CH,CX,CY=800,1422,140,470
print('decoding footage...',flush=True)
p=subprocess.run(['ffmpeg','-v','error','-i',VID,'-vf',f'crop={CW}:{CH}:{CX}:{CY},scale={W}:{H}:flags=lanczos,unsharp=5:5:0.35','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True)
frames=np.frombuffer(p.stdout,np.uint8).reshape(-1,H,W,3)
NSRC=len(frames)
def src_at(ts):
    f=clamp(ts*30,0,NSRC-1); i=int(f); w=f-i
    if w<1e-3 or i+1>=NSRC: return frames[i]
    return cv2.addWeighted(frames[i],1-w,frames[i+1],w,0)

SPEED=1.3
# (out_start, out_end, src_time_at_anchor, anchor_out_time)
SEGS=[(2.25,5.6,2.3,2.5),(5.4,7.6,6.9,5.5),(7.4,DUR,12.3,7.5)]
def seg_frame(k,t):
    a,b,s0,t0=SEGS[k]; return src_at(s0+(t-t0)*SPEED)
def footage(t):
    # beat cuts at 5.5 and 7.5 with 0.2s dissolves
    if t<5.4: return seg_frame(0,t)
    if t<5.6: return cv2.addWeighted(seg_frame(0,t),1-eio(ramp(t,5.4,5.6)),seg_frame(1,t),eio(ramp(t,5.4,5.6)),0)
    if t<7.4: return seg_frame(1,t)
    if t<7.6: return cv2.addWeighted(seg_frame(1,t),1-eio(ramp(t,7.4,7.6)),seg_frame(2,t),eio(ramp(t,7.4,7.6)),0)
    return seg_frame(2,t)

# ---------- opener photo + warm LED glow ----------
ph=cv2.cvtColor(cv2.imread(IMG),cv2.COLOR_BGR2RGB)         # 960x1280
crop=ph[:,40:760].astype(np.float32)                         # 720x1280 -> 9:16
lum=crop@np.array([.299,.587,.114],np.float32)/255
warm=np.clip((crop[...,0]-crop[...,2])/255*2.5,0,1)          # LED edge + sign halo are warm
mask=np.clip((lum-0.62)/0.3,0,1)*np.clip(warm+0.25,0,1)
glow=cv2.GaussianBlur(mask,(0,0),22)*0.9+cv2.GaussianBlur(mask,(0,0),7)*0.6
glow=np.clip(glow,0,1)[...,None]*np.array([255,196,110],np.float32)
P_IN=(360.0,380.0)
def photo(t):
    s=1.5*(1.0+0.075*eio(t/2.75))
    M=np.float32([[s,0,540-s*P_IN[0]],[0,s,570-s*P_IN[1]]])
    base=cv2.warpAffine(crop,M,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT)
    g=cv2.warpAffine(glow,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    k=0.30+0.12*eio(t/2.5)
    out=255-(255-base)*(255-g*k)/255                          # screen blend
    out=np.clip(out,0,255).astype(np.uint8)
    return out
# light sharpen applied after upscale
def sharpen(img,a=0.4):
    return cv2.addWeighted(img,1+a,cv2.GaussianBlur(img,(0,0),1.6),-a,0)

# ---------- overlays ----------
def load_rgba(path):
    im=cv2.imread(path,cv2.IMREAD_UNCHANGED); im=cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA)
    return im.astype(np.float32)/255
L={k:load_rgba(f'{S}/layers/{k}.png') for k in ['ar','rule','en','wm_ar','wm_en']}
def over(dst,layer,alpha,dy=0.0):
    if alpha<=0.001: return dst
    lay=layer
    if abs(dy)>0.01:
        lay=cv2.warpAffine(layer,np.float32([[1,0,0],[0,1,dy]]),(W,H),flags=cv2.INTER_LINEAR)
    a=lay[...,3:4]*alpha
    return dst*(1-a)+lay[...,:3]*255*a
# legibility gradient under the title
gy=np.arange(H,dtype=np.float32)
grad=(np.clip((gy-1020)/480,0,1)**1.4*0.5)[:,None,None]

logo=load_rgba(LOGO); LS=380
logo=cv2.resize(logo,(LS,LS),interpolation=cv2.INTER_AREA)
pad=60; lg=np.zeros((LS+2*pad,LS+2*pad,4),np.float32); lg[pad:pad+LS,pad:pad+LS]=logo
shadow=cv2.GaussianBlur(lg[...,3],(0,0),18)
def place_logo(dst,alpha,scale):
    if alpha<=0.001: return dst
    size=lg.shape[0]; cx,cy=540,860
    M=np.float32([[scale,0,cx-scale*size/2],[0,scale,cy-scale*size/2]])
    l=cv2.warpAffine(lg,M,(W,H),flags=cv2.INTER_LINEAR)
    M2=M.copy(); M2[1,2]+=14
    sh=cv2.warpAffine(shadow,M2,(W,H),flags=cv2.INTER_LINEAR)[...,None]*0.55*alpha
    dst=dst*(1-sh)
    a=l[...,3:4]*alpha
    return dst*(1-a)+l[...,:3]*255*a

def blur_big(img):
    sm=cv2.resize(img,(W//4,H//4),interpolation=cv2.INTER_AREA)
    sm=cv2.GaussianBlur(sm,(0,0),7)
    return cv2.resize(sm,(W,H),interpolation=cv2.INTER_LINEAR)

def render(i):
    t=i/FPS
    if t<2.25: base=sharpen(photo(t))
    elif t<2.75:
        w=eio(ramp(t,2.25,2.75)); base=cv2.addWeighted(sharpen(photo(t)),1-w,footage(t),w,0)
    else: base=footage(t)
    base=grade(base)
    # end frame: soft blur of the last shot, slow push
    if t>=11.6:
        b=blur_big(base)
        z=1+0.05*eio(ramp(t,11.6,DUR))
        b=cv2.warpAffine(b,np.float32([[z,0,540-540*z],[0,z,960-960*z]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
        b=cv2.convertScaleAbs(b,alpha=0.72,beta=4)
        w=eio(ramp(t,11.6,12.3)); base=cv2.addWeighted(base,1-w,b,w,0)
    f=base.astype(np.float32)
    # title: fade + 22px slide-up in, plain fade out before the first beat cut
    ta=ease(ramp(t,0.9,1.5))*(1-eio(ramp(t,4.9,5.4)))
    if ta>0: f=f*(1-grad*ta)
    f=over(f,L['ar'],ta,22*(1-ease(ramp(t,0.9,1.5))))
    f=over(f,L['rule'],ease(ramp(t,1.1,1.6))*(1-eio(ramp(t,4.9,5.4))))
    f=over(f,L['en'],ease(ramp(t,1.15,1.75))*(1-eio(ramp(t,4.9,5.4))),18*(1-ease(ramp(t,1.15,1.75))))
    # end frame logo + wordmark
    la=ease(ramp(t,12.1,12.8)); f=place_logo(f,la,0.96+0.04*ease(ramp(t,12.1,12.9)))
    f=over(f,L['wm_ar'],ease(ramp(t,12.4,13.0)),14*(1-ease(ramp(t,12.4,13.0))))
    f=over(f,L['wm_en'],ease(ramp(t,12.55,13.15)),14*(1-ease(ramp(t,12.55,13.15))))
    return np.clip(f,0,255).astype(np.uint8)

if only:
    for i in only: cv2.imwrite(f'{S}/frames/r_{i:03d}.png',cv2.cvtColor(render(i),cv2.COLOR_RGB2BGR))
else:
    enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-preset','slow','-crf','16','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',out_path],stdin=subprocess.PIPE)
    for i in range(NF):
        enc.stdin.write(render(i).tobytes())
        if i%30==0: print(i,flush=True)
    enc.stdin.close(); enc.wait(); print('done')
