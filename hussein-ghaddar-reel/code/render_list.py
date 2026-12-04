import sys, os, cv2, render as R
od=sys.argv[2]
for i in map(int, open(sys.argv[1]).read().split()):
    p=f'{od}/{i:05d}.png'
    if os.path.exists(p): continue
    out=R.finish(R.render(i), i)
    cv2.imwrite(p+'.tmp.png', out[:,:,::-1], [cv2.IMWRITE_PNG_COMPRESSION,1]); os.replace(p+'.tmp.png', p)
print('DONE')
