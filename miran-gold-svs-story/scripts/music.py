import numpy as np
from scipy.signal import lfilter, fftconvolve, butter
from scipy.io import wavfile
SR=48000; DUR=14.5; N=int(SR*DUR); t=np.arange(N)/SR
rng=np.random.default_rng(7)
L=np.zeros(N); R=np.zeros(N)
def midi(n): return 440*2**((n-69)/12)
def add(sig,start,pan=0.0,gain=1.0):
    i=int(start*SR); j=min(N,i+len(sig))
    if i>=N: return
    s=sig[:j-i]*gain
    L[i:j]+=s*np.sqrt(0.5*(1-pan)); R[i:j]+=s*np.sqrt(0.5*(1+pan))
BEAT=0.5
# chords (midi notes) per bar start
bars=[(0.0,'G'),(2.5,'D'),(4.5,'A'),(6.5,'Bm'),(8.5,'G'),(10.5,'A'),(12.5,'D')]
CH={'D':[50,62,66,69,74],'A':[45,61,64,69,73],'Bm':[47,62,66,71,74],'G':[43,62,67,71,74]}
ARP={'D':[62,66,69,74,69,66,74,78],'A':[61,64,69,73,69,64,73,76],'Bm':[62,66,71,74,71,66,74,78],'G':[62,67,71,74,71,67,74,79]}
def env_adsr(n,a,r):
    e=np.ones(n); ai=int(a*SR); ri=int(r*SR)
    e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
# pad
for k,(st,c) in enumerate(bars):
    en=bars[k+1][0] if k+1<len(bars) else DUR
    d=en-st+0.6; n=int(d*SR); tt=np.arange(n)/SR
    sig=np.zeros(n)
    for note in CH[c][1:]:
        f=midi(note)
        for det in (-0.0025,0.0025):
            for h in range(1,7):
                sig+=np.sin(2*np.pi*f*(1+det)*h*tt+rng.uniform(0,6.28))/h**1.6
    b,a=butter(2,1800/(SR/2)); sig=lfilter(b,a,sig)
    a_t=1.2 if k==0 else 0.35
    e=env_adsr(n,a_t,0.6 if k<len(bars)-1 else 1.6)
    add(sig*e,st,0,0.012)
# bell/pluck
def pluck(note,dec=0.35,bright=0.35):
    n=int((dec*4)*SR); tt=np.arange(n)/SR; f=midi(note)
    s=np.sin(2*np.pi*f*tt)+bright*np.sin(2*np.pi*2*f*tt)*np.exp(-tt*8)+0.15*np.sin(2*np.pi*3.01*f*tt)*np.exp(-tt*14)
    e=np.exp(-tt/dec); e[:int(0.004*SR)]*=np.linspace(0,1,int(0.004*SR)); return s*e
# intro: gentle quarter-note bells
for i in range(4):
    add(pluck([74,71,67,71][i],0.6,0.2),0.5+i*0.5,(-0.3,0.3)[i%2],0.07*(0.6+0.1*i))
# main groove 2.5–12.5
for k,(st,c) in enumerate(bars[1:-1]):
    for i in range(16):  # 8ths over 2 bars? bar=4 beats -> 8 eighths
        if i>=8: break
        tt0=st+i*0.25
        add(pluck(ARP[c][i]+12*0,0.22,0.4),tt0,(-0.35,0.35)[i%2],0.06 if i%2==0 else 0.045)
    # bass 8ths
    root=CH[c][0]-12+12  # around 43-50 -> 98-147Hz octave
    for i in range(8):
        n=int(0.24*SR); tt=np.arange(n)/SR; f=midi(root)
        s=(np.sin(2*np.pi*f*tt)+0.25*np.sin(2*np.pi*2*f*tt))*np.exp(-tt/0.12)
        s[:96]*=np.linspace(0,1,96)
        add(s,st+i*0.25,0,0.10 if i%2==0 else 0.07)
    for b_ in range(4):
        tb=st+b_*0.5
        # kick
        n=int(0.35*SR); tt=np.arange(n)/SR
        ph=2*np.pi*np.cumsum(50+70*np.exp(-tt*30))/SR
        add(np.sin(ph)*np.exp(-tt/0.11),tb,0,0.22)
        # snap on 2 and 4
        if b_%2==1:
            n=int(0.18*SR); nz=rng.standard_normal(n); bb,aa=butter(2,[1200/(SR/2),6000/(SR/2)],'band')
            add(lfilter(bb,aa,nz)*np.exp(-np.arange(n)/SR/0.045),tb,0.1,0.05)
        # shaker 16ths
        for s16 in range(4):
            n=int(0.06*SR); nz=rng.standard_normal(n); bb,aa=butter(2,7000/(SR/2),'high')
            add(lfilter(bb,aa,nz)*np.exp(-np.arange(n)/SR/0.015),tb+s16*0.125,0.4,0.018 if s16%2 else 0.012)
# final chord hit
for j,note in enumerate([62,66,69,74,78]):
    add(pluck(note,1.1,0.25),12.5+j*0.03,(-0.4+0.2*j),0.05)
n=int(1.0*SR); tt=np.arange(n)/SR; add(np.sin(2*np.pi*np.cumsum(50+60*np.exp(-tt*30))/SR)*np.exp(-tt/0.2),12.5,0,0.18)
# reverb
ir_n=int(1.6*SR); irt=np.arange(ir_n)/SR
irL=rng.standard_normal(ir_n)*np.exp(-irt/0.38); irR=rng.standard_normal(ir_n)*np.exp(-irt/0.38)
b,a=butter(1,4000/(SR/2)); irL=lfilter(b,a,irL); irR=lfilter(b,a,irR)
irL/=np.sqrt((irL**2).sum()); irR/=np.sqrt((irR**2).sum())
wL=fftconvolve(L,irL)[:N]; wR=fftconvolve(R,irR)[:N]
L2=L+0.35*wL; R2=R+0.35*wR
# master fade out
fo=np.ones(N); i0=int(13.2*SR); fo[i0:]=np.linspace(1,0,N-i0)**1.5
fi=np.ones(N); fi[:int(0.3*SR)]=np.linspace(0,1,int(0.3*SR))
st=np.stack([L2*fo*fi,R2*fo*fi],1); st/=np.abs(st).max()*1.12
wavfile.write(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','out','music.wav'),SR,(st*32767).astype(np.int16))
print('ok')
