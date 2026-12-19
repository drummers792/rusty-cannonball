from PIL import Image
import numpy as np, sys
im=np.array(Image.open('/home/ubuntu/attachments/21fa50d5-176c-4408-b627-5faf2084eb54/IMG_0261.png').convert('RGB')).astype(int)
bg=np.array([233,225,205])
d=np.abs(im-bg).sum(2)
mask=d>45
bands=[(140,268),(295,422),(450,577),(605,732)]
for bi,(y0,y1) in enumerate(bands):
  sub=mask[y0:y1,285:1300]
  cols=sub.sum(0)>0
  runs=[];s=None
  for x,c in enumerate(cols):
    if c and s is None:s=x
    if not c and s is not None:
      runs.append((s,x));s=None
  if s is not None:runs.append((s,len(cols)))
  # merge small gaps
  m=[]
  for r in runs:
    if m and r[0]-m[-1][1]<12:m[-1]=(m[-1][0],r[1])
    else:m.append(r)
  m=[(a+285,b+285) for a,b in m if b-a>15]
  out=[]
  for a,b in m:
    rows=np.where(mask[y0:y1,a:b].sum(1)>0)[0]
    out.append((a,y0+rows[0],b,y0+rows[-1]+1))
  print(bi,out)
