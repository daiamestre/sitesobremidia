# relevos do titulo (medidas em px da referencia 722x1284; K = px por px)
import numpy as np, sys
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
K=3; W,H=722*K,400*K; X0,Y0=67,150   # janela: x 67.. , y 150..550
F='public/studio/fontes/Poppins-ExtraBold.ttf'; O=sys.argv[1]
def texto(t,x0,x1,y0,y1,esp=0,ref=None):
    f=ImageFont.truetype(F,900); esp*=1
    ims=[];x=0
    L=Image.new('L',(9000,1500),0);d=ImageDraw.Draw(L)
    for c in t: d.text((100+x,100),c,font=f,fill=255); x+=f.getlength(c)+esp
    L=L.crop(L.getbbox())
    L=L.resize((round((x1-x0)*K),round((y1-y0)*K)),Image.LANCZOS)
    s=Image.new('L',(W,H),0);s.paste(L,(round((x0-X0)*K),round((y0-Y0)*K)));return np.asarray(s)>127
def dil(m,r): return nd.distance_transform_edt(~m)<=r*K
def suave(m,s): return nd.gaussian_filter(m.astype(np.float32),s*K)>.5
def puff(m,R,A,s=1.2):
    d=nd.distance_transform_edt(m)/K; u=np.clip(d/R,0,1); h=A*np.sqrt(1-(1-u)**2)
    g=nd.gaussian_filter(h,s*K)/np.maximum(nd.gaussian_filter(m.astype(np.float32),s*K),.05)
    return np.where(m,np.minimum(g,h+1.0),0)
def disco(cx,cy,r):
    y,x=np.mgrid[:H,:W];return ((x/K+X0-cx)**2+(y/K+Y0-cy)**2)<r*r
farma=suave(dil(texto('Farma',253,636,287,369,esp=22),2.6),1.1)
ofer=suave(dil(texto('OFERTAS',181,702,387,481,esp=58),2.6),1.3)
base=suave(nd.binary_fill_holes(dil(farma,13)|dil(ofer,11)),5)
d1,d2=disco(197,310,41),disco(683,342,41)
def cruz(cx,cy,a,e):
    y,x=np.mgrid[:H,:W];x=abs(x/K+X0-cx);y=abs(y/K+Y0-cy);return ((x<a)&(y<e))|((x<e)&(y<a))
mais=suave(cruz(197,310,25,8.5),1.5)
pc=suave(texto('%',659,709,322,366),.8)
for n,h in dict(farma=(farma,9,10,1.8),ofertas=(ofer,11,12,2),base=(base,6,5),discos=(d1|d2,6,5),sinais=(mais|pc,5,4)).items():
    sd=nd.gaussian_filter(nd.distance_transform_edt(h[0])-nd.distance_transform_edt(~h[0]),2.2);np.save(f'{O}/{n}_sd.npy',sd.astype(np.float32))
    np.save(f'{O}/{n}.npy',np.where(h[0],puff(*h),-1).astype(np.float32)[::1,::1]); print(n,h[0].sum())
