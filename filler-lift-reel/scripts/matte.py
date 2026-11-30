"""Per-frame person matte with BiRefNet-lite (MIT; onnx-community/BiRefNet_lite-ONNX).

    ffmpeg -i work/edited_720.mp4 -q:v 1 work/src720/%04d.jpg
    python3 scripts/matte.py work/birefnet_lite.onnx work/src720 work/mattes

~4-9 s/frame on 4 CPU cores and ~7 GB RAM; resumable (skips frames already written).
Even frames first, then odd, so a half-rate matte exists early.
"""
import onnxruntime as ort, numpy as np, cv2, sys, time, os
model, src, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
so = ort.SessionOptions(); so.intra_op_num_threads = 4; so.enable_cpu_mem_arena = False
sess = ort.InferenceSession(model, so, providers=["CPUExecutionProvider"])
iname = sess.get_inputs()[0].name
os.makedirs(outdir, exist_ok=True)
N = len(os.listdir(src))
def load(i):
    fr = cv2.imread(f"{src}/{i+1:04d}.jpg")
    return cv2.resize(cv2.cvtColor(fr,cv2.COLOR_BGR2RGB),(1024,1024),interpolation=cv2.INTER_AREA)
h,w = 1280,720
mean=np.array([0.485,0.456,0.406],np.float32); std=np.array([0.229,0.224,0.225],np.float32)
order = list(range(0,N,2))+list(range(1,N,2))
t0=time.time()
for n,i in enumerate(order):
    if os.path.exists(f"{outdir}/{i:04d}.npy"): continue
    x = ((load(i).astype(np.float32)/255.-mean)/std).transpose(2,0,1)[None]
    y = sess.run(None,{iname:x})[-1][0,0]
    if y.min()<0 or y.max()>1: y=1/(1+np.exp(-y))
    a = cv2.resize(y,(w,h),interpolation=cv2.INTER_CUBIC).clip(0,1)
    np.save(f"{outdir}/{i:04d}.npy", (a*255).astype(np.uint8))
    import resource; print(n, i, f"{(time.time()-t0)/(n+1):.2f}s/frame", resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024, "MB", flush=True)
print("DONE")
