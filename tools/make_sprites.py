import sys; sys.path.insert(0,'tools')
from cut2 import cutout
from PIL import Image
import numpy as np, json
sheet=Image.open('/home/ubuntu/attachments/21fa50d5-176c-4408-b627-5faf2084eb54/IMG_0261.png')
cast=Image.open('/home/ubuntu/attachments/16f382df-eb20-45cb-b423-24288b80b4cc/IMG_0262.png')
rows={'idle':[(443,146,527,268),(568,142,648,268),(685,140,775,268),(819,140,903,268)],
'walk':[(302,302,406,422),(429,299,534,422),(557,302,662,422),(699,302,778,422),(809,301,920,422),(937,302,1047,422)],
'jump':[(300,458,410,577),(426,474,535,566),(556,480,663,566),(685,457,782,566),(809,467,924,566),(938,459,1048,577)],
'act':[(308,608,440,732),(461,608,589,732),(608,616,736,725),(754,624,887,732),(909,619,1044,732)]}
CW,CH=140,134
frames={}
for k,bs in rows.items():
  frames[k]=[]
  for b in bs:
    im=cutout(sheet,b,40,np.array([233,225,205]),shadow=True)
    cell=Image.new('RGBA',(CW,CH))
    x=(CW-im.width)//2; y=CH-im.height
    cell.paste(im,(x,y),im); frames[k].append(cell)
order=['idle','walk','jump','act']
S=Image.new('RGBA',(CW*6,CH*4))
for r,k in enumerate(order):
  for i,f in enumerate(frames[k]): S.paste(f,(i*CW,r*CH))
S.save('art/rusty_full.png')
small=S.resize((S.width//2,S.height//2),Image.LANCZOS)
# harden alpha for pixel look
a=np.array(small); a[:,:,3]=np.where(a[:,:,3]>110,255,0); small=Image.fromarray(a)
small.save('art/rusty.png')
castb={'bill':(110,180,264,610),'sal':(262,300,488,610),'wick':(490,360,632,610),'admiral':(762,185,1008,615),'rat':(1012,250,1292,615)}
for k,b in castb.items():
  im=cutout(cast,b,70,holes=(100 if k=='wick' else 0),largest=True)
  im=im.crop(im.getbbox())
  th={'bill':104,'sal':78,'wick':52,'admiral':124,'rat':68}[k]; sc=th/im.height; im=im.resize((max(1,int(im.width*sc)),th),Image.LANCZOS)
  a=np.array(im); a[:,:,3]=np.where(a[:,:,3]>110,255,0)
  Image.fromarray(a).save(f'art/{k}.png')
# contact sheet
cs=Image.new('RGBA',(1100,620),(40,60,90,255))
cs.paste(small,(10,10),small)
x=440
for k in castb:
  im=Image.open(f'art/{k}.png'); cs.paste(im,(x,620-im.height-10),im); x+=im.width+8
cs.save('art/preview.png')
print(small.size)
