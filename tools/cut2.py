from PIL import Image
import numpy as np
from scipy import ndimage
def cutout(src, box, tol, bgref=None, pad=4, shadow=False, holes=0, largest=False):
    im=src.crop((box[0]-pad,box[1]-pad,box[2]+pad,box[3]+pad)).convert('RGBA')
    a=np.array(im).astype(int); rgb=a[:,:,:3]
    if bgref is None: bgref=np.median(np.concatenate([rgb[0],rgb[-1],rgb[:,0],rgb[:,-1]]),0)
    near=np.abs(rgb-bgref).sum(2)<tol
    if shadow:
        lum=rgb.mean(2); sat=rgb.max(2)-rgb.min(2)
        near|=(lum>150)&(sat<40)
    lab,n=ndimage.label(near)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bgm=np.isin(lab,list(edge))
    if holes:
        sizes=ndimage.sum(near,lab,range(1,n+1))
        cy=ndimage.center_of_mass(near,lab,range(1,n+1))
        big=[i+1 for i,s in enumerate(sizes) if s>=holes and cy[i][0]<near.shape[0]*0.2]
        bgm|=np.isin(lab,big)
    fg=~bgm
    if largest:
        l2,n2=ndimage.label(fg); s2=ndimage.sum(fg,l2,range(1,n2+1))
        fg=l2==(int(np.argmax(s2))+1)
    a[:,:,3]=np.where(fg,255,0)
    return Image.fromarray(a.astype('uint8'))
