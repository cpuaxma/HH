"""Arabic voiceover: edge-tts (ar-SA-HamedNeural), long sentence pauses trimmed, word timings kept."""
import asyncio, os, io, json, sys, subprocess
import numpy as np, soundfile as sf, certifi
if os.path.exists('/root/.ccr/ca-bundle.crt'):
    certifi.where = lambda: '/root/.ccr/ca-bundle.crt'
import edge_tts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(S,'vo_final'); os.makedirs(OUT,exist_ok=True)
VOICE='ar-SA-HamedNeural'; PITCH='-4Hz'; SR=48000
LINES=[  # key, text, rate, max pause kept between sentences (s)
 ('l1','عشر صفقات. بلا خُطّة.','+12%',0.30),
 ('l2','تداولٌ مُفرِط، يعني نزيفًا بطيئًا.','+18%',0.30),
 ('l3','صفقة واحدة جيّدة، تغلِب عشر صفقاتٍ عشوائيّة.','+15%',0.30),
 ('l4','انضم إلى مجموعة ميران جُولد على تيليجرام. الرابط في البايو.','+5%',0.35),
]
async def tts(text,rate):
    c=edge_tts.Communicate(text,VOICE,rate=rate,pitch=PITCH,boundary='WordBoundary',proxy=os.environ.get('HTTPS_PROXY'))
    mp3=b''; words=[]
    async for ch in c.stream():
        if ch['type']=='audio': mp3+=ch['data']
        elif ch['type']=='WordBoundary': words.append([ch['text'],ch['offset']/1e7,(ch['offset']+ch['duration'])/1e7])
    return mp3,words
def decode(mp3):
    p=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-f','f32le','-ac','1','-ar',str(SR),'pipe:1'],input=mp3,capture_output=True,check=True)
    return np.frombuffer(p.stdout,np.float32).copy()
ONLY=[k for k in os.environ.get('ONLY','').split(',') if k]
meta=json.load(open(f'{OUT}/vo.json')) if ONLY and os.path.exists(f'{OUT}/vo.json') else {}
for key,text,rate,maxgap in LINES:
    if ONLY and key not in ONLY: continue
    for attempt in range(4):
        try: mp3,words=asyncio.run(tts(text,rate)); break
        except Exception as e: print('retry',e)
    a=decode(mp3)
    # cut long gaps between words (sentence pauses) down to maxgap
    for k in range(len(words)-2,-1,-1):
        gap=words[k+1][1]-words[k][2]
        if gap>maxgap+0.05:
            cut=gap-maxgap; mid=(words[k][2]+words[k+1][1])/2
            s0=int((mid-cut/2)*SR); s1=int((mid+cut/2)*SR)
            fade=int(0.01*SR); a[s0-fade:s0]*=np.linspace(1,0,fade); a[s1:s1+fade]*=np.linspace(0,1,fade)
            a=np.concatenate([a[:s0],a[s1:]])
            for w in words[k+1:]: w[1]-=cut; w[2]-=cut
    loud=np.flatnonzero(np.abs(a)>0.01); lead=max(0,loud[0]/SR-0.02); tail=loud[-1]/SR+0.12
    a=a[int(lead*SR):int(tail*SR)]
    for w in words: w[1]=round(w[1]-lead,3); w[2]=round(w[2]-lead,3)
    sf.write(f'{OUT}/{key}.wav',a,SR)
    meta[key]={'dur':round(len(a)/SR,3),'words':words}
    print(key, meta[key]['dur'], [(w[0],w[1]) for w in words])
json.dump(meta,open(f'{OUT}/vo.json','w'),ensure_ascii=False,indent=1)
