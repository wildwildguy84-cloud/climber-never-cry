import json,base64,io,sys,ctypes
import numpy as np
from PIL import Image
d=json.loads(open('/home/claude/hires/data_node.js').read()[len('module.exports='):])
HN=len(d['holds'])
def hidx(h):
    a=ctypes.c_int32((int(np.floor(h[0]+0.5))*73856093) & 0xffffffff).value; b=ctypes.c_int32((int(np.floor(h[1]+0.5))*19349663) & 0xffffffff).value
    k=ctypes.c_int32(a ^ b).value; return ((k % HN) + HN) % HN
imgs=[np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1]))).convert('RGBA'))[:,:,3]>0 for u in d['holds']]
w=json.load(open(sys.argv[1]))['holds']
def pts(a):
    A=imgs[hidx(a)]; ax,ay=round(a[0])-15,round(a[1])-15+4; return set((y+ay,x+ax) for y,x in zip(*np.nonzero(A)))
P=[pts(h) for h in w]; bad=[]
for i in range(len(w)):
    for j in range(i+1,len(w)):
        if abs(w[i][0]-w[j][0])<34 and abs(w[i][1]-w[j][1])<34:
            if P[i]&P[j]: bad.append((w[i],w[j],0)); continue
            md=min(max(abs(p[0]-q[0]),abs(p[1]-q[1])) for p in P[i] for q in P[j])
            if md<=1: bad.append((w[i],w[j],md))
print('touching',len(bad),bad)
