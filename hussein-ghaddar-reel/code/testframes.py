import sys, cv2, render as R
S='/tmp/claude-0/s/820227438406/scratchpad'
for i in map(int, sys.argv[1:]):
    im=R.finish(R.render(i), i); cv2.imwrite(f'{S}/w/t_{i}.jpg', im[:,:,::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
