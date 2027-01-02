import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
D,src=sys.argv[1:3];i=Image.open(src);print(i.size,i.mode);a=np.asarray(i.convert('RGBA')).astype(np.float32)
al=a[...,3]/255;print('alfa min/max',al.min(),al.max(),'opaco',(al>.95).mean(),'semi',((al>.02)&(al<.95)).mean())
m=al>.9
m=nd.binary_opening(m,iterations=4);l,n=nd.label(m);s=nd.sum(m,l,range(1,n+1));m=l==(np.argmax(s)+1);m=nd.binary_fill_holes(m)
# contorno liso, 2 px para dentro da franja
g=nd.gaussian_filter(m.astype(np.float32),4);novo=np.clip((g-.60)/.22,0,1)
nuc=nd.binary_erosion(m,iterations=6);idx=nd.distance_transform_edt(~nuc,return_distances=False,return_indices=True)
rgb=a[...,:3][idx[0],idx[1]]
fora=~nuc;rgb=np.where(fora[...,None],np.stack([nd.gaussian_filter(rgb[...,c],1.2) for c in range(3)],2),a[...,:3])
o=Image.fromarray(np.dstack([rgb,novo*255]).clip(0,255).astype(np.uint8),'RGBA');o=o.crop(o.getbbox());o.save(f'{D}/logo-limpa.png');print(o.size)
