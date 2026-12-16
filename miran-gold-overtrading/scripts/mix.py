import json, sys, numpy as np, soundfile as sf
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import S, ROOT
tl=json.load(open(f'{S}/work/timeline.json')); SR=48000
tot=tl['total']/tl['fps']
track=np.zeros(int(tot*SR)+SR//10,np.float32)
for k,t in tl['vo_at'].items():
    a,sr=sf.read(f'{S}/vo_final/{k}.wav',dtype='float32'); assert sr==SR
    i=int(t*SR); track[i:i+len(a)]+=a[:len(track)-i]
    print(k, f'{t:.2f}s -> {t+len(a)/SR:.2f}s')
sf.write(sys.argv[1],track[:int(tot*SR)],SR)
