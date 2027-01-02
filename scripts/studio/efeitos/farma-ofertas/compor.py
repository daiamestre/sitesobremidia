import numpy as np,sys
from scipy import ndimage as nd
from PIL import Image,ImageFilter,ImageDraw
D=sys.argv[1];W,H=1080,1920;k=1080/722;T=lambda x,y:((x-67)*k,y*k*1920/(1284*k))
y,x=np.mgrid[:H,:W].astype(np.float32);rx=x/k+67;ry=y/1920*1284
# parede: laminas diagonais com degrau de sombra e luz na quina
rng=np.random.default_rng(4);ang=np.radians(47);p=rx*np.sin(ang)+ry*np.cos(ang)
bor=[-200];
while bor[-1]<1700: bor.append(bor[-1]+rng.uniform(30,66))
bor=np.array(bor);i=np.searchsorted(bor,p)-1;i=np.clip(i,0,len(bor)-2);u=p-bor[i];L=bor[i+1]-bor[i]
tom=rng.uniform(-.25,.25,len(bor))[i]
s=-.55*np.exp(-u/7)+.35*np.exp(-(L-u)/5)+tom*.6+.25*(u/L-.5)
g=np.exp(-(((rx-428)/330)**2+((ry-235)/230)**2));g2=np.exp(-(((rx-140)/120)**2+((ry-250)/170)**2))+np.exp(-(((rx-735)/110)**2+((ry-250)/170)**2))
bx=np.clip((np.abs(rx-428)-230)/170,0,1)*np.clip((ry-250)/500,0,1)
c0=np.array([255,214,0.]);luz=np.array([255,246,150.]);som=np.array([245,160,0.])
img=np.repeat(c0[None,None],H,0).repeat(W,1)
def mix(a,b,t): return a+(b-a)*np.clip(t,0,1)[...,None]
img=mix(img,som,np.clip(-s,0,1)*.42);img=mix(img,luz,np.clip(s,0,1)*.45);img=mix(img,som,bx*.28);img=mix(img,luz,g*.30+g2*.5)
bg=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).convert('RGBA')
def ab(n,sz): return Image.open(f'{D}/{n}.png').convert('RGBA').resize(sz,Image.LANCZOS)
def borra(im,r):
    a=np.asarray(im).astype(np.float32);al=a[...,3:]/255;p=np.concatenate([a[...,:3]*al,a[...,3:]],2)
    ch=[nd.gaussian_filter(p[...,j],r) for j in range(4)]
    q=np.stack(ch,2);q[...,:3]/=np.maximum(q[...,3:]/255,1e-3);return Image.fromarray(np.clip(q,0,255).astype(np.uint8),'RGBA')
def sombra(im,cx,cy,rx_,ry_,a,bl):
    l=Image.new('L',im.size,0);X,Y=T(cx,cy);ImageDraw.Draw(l).ellipse((X-rx_*k,Y-ry_*k,X+rx_*k,Y+ry_*k),fill=a);l=l.filter(ImageFilter.GaussianBlur(bl));im.paste(Image.new('RGBA',im.size,(90,45,0,255)),(0,0),l)
pal=ab('palco',(W,H));al=pal.getchannel('A').filter(ImageFilter.GaussianBlur(26)).point(lambda v:int(v*.45));parede=bg.copy();chao=Image.new('RGBA',(W,H),(120,60,0,255));chao.putalpha(al);bg.paste(Image.new('RGBA',(W,H),(120,60,0,255)),(0,0),al);
a=np.asarray(pal).astype(np.float32);branco=(a[...,:3].max(2)-a[...,:3].min(2)<40)&(ry>1163+48*np.sqrt(np.clip(1-((rx-428)/378)**2,0,1)))
g_=np.clip((rx-67)/722,0,1);cz=238-70*np.exp(-((g_-.0)/.12)**2)-60*np.exp(-((g_-1)/.1)**2)-38*np.exp(-((g_-.3)/.09)**2)
yb=nd.gaussian_filter1d(branco.astype(np.float32),22,axis=0);cz=cz*(.55+.45*yb)
az_=~branco
for j_,t_,s_ in((0,30,.3),(1,110,.55)): v_=a[...,j_];a[...,j_]=np.where(az_&(v_>t_),t_+(v_-t_)*s_,v_)
a[branco,:3]=cz[branco][:,None];pal=Image.fromarray(a.astype(np.uint8),'RGBA')
bg.alpha_composite(pal);chao.alpha_composite(pal)
t=ab('topo',(W,H+120));q=Image.new('RGBA',(W,H+300),(0,0,0,0));top=Image.open(f'{D}/topo.png').convert('RGBA').resize((W,H),Image.LANCZOS);q.paste(top,(0,300));
lin0=np.asarray(top)[2:3];q.paste(Image.fromarray(np.repeat(lin0,302,0)),(0,0));q=borra(q,15).crop((0,300,W,H+300));bg.alpha_composite(q);parede.alpha_composite(q)
bg.convert('RGB').save(f'{D}/fundo-v.png');parede.convert('RGB').save(f'{D}/parede.png');chao.save(f'{D}/chao.png')
# titulo (camada propria, transparente)
ht=round(400/1284*1920);tt=Image.new('RGBA',(W,ht),(0,0,0,0));pass
off=150
def s2(cx,cy,a,b,o,bl):
    l=Image.new('L',(W,ht),0);X=(cx-67)*k;Y=(cy-off)*k;ImageDraw.Draw(l).ellipse((X-a*k,Y-b*k,X+a*k,Y+b*k),fill=o);l=l.filter(ImageFilter.GaussianBlur(bl));n=Image.new('RGBA',(W,ht),(70,35,0,255));n.putalpha(l);tt.alpha_composite(n)
s2(428,500,290,9,170,9);s2(428,500,250,5,200,4)
lo=Image.open(f'{D}/logo-limpa.png');wl=round(604*k);lo=lo.resize((wl,round(lo.height*wl/lo.width)),Image.LANCZOS);tt.alpha_composite(lo,(round((428-67)*k-wl/2),round((505-off)*k-lo.height)))
def brilho(cx,cy,R):
    Y,X=np.mgrid[:ht,:W].astype(np.float32);dx=(X/k+67-cx)/R;dy=(Y/k+off-cy)/R
    v=.6*np.exp(-(dx**2*1.2+dy**2*60))+.75*np.exp(-(dx**2*6+dy**2*26));v=np.clip(v,0,1)
    z=np.zeros((ht,W,4),np.uint8);z[...,0]=np.clip(40+190*v**2,0,255);z[...,1]=np.clip(215+60*v,0,255);z[...,2]=255;z[...,3]=(v*235).astype(np.uint8);tt.alpha_composite(Image.fromarray(z,'RGBA'))

tt.save(f'{D}/titulo-camada.png')
f=bg.copy();f.alpha_composite(tt,(0,round(off/1284*1920)));
from PIL import ImageFont
Pf='public/studio/fontes/Poppins-ExtraBold.ttf';Q=3
def ital(t,px,cor,inc=.2,linha=False):
    fo=ImageFont.truetype(Pf,px*Q);b=fo.getbbox(t);im=Image.new('RGBA',(b[2]+px*Q,b[3]+10),(0,0,0,0));ImageDraw.Draw(im).text((0,0),t,font=fo,fill=cor)
    im=im.transform(im.size,Image.AFFINE,(1,inc,-inc*im.height*.75,0,1,0),Image.BICUBIC);bb=im.getbbox();im=im.crop((bb[0],0,bb[2],int(px*Q*1.5)) if linha else bb);return im.resize((im.width//Q,im.height//Q),Image.LANCZOS)
def poe(im,cx,cy): f.alpha_composite(im,(round(cx-im.width/2),round(cy-im.height/2)))
def R(x0,y0,x1,y1,r,cor):
    q=Image.new('L',(W*2,H*2),0);a0=T(x0,y0);a1=T(x1,y1);ImageDraw.Draw(q).rounded_rectangle([v*2 for v in(*a0,*a1)],r*2,fill=255);q=q.resize((W,H),Image.LANCZOS);f.paste(Image.new('RGBA',(W,H),cor),(0,0),q)
# sombra do produto, etiqueta, produto
sombra(f,402,1030,150,10,150,10);sombra(f,400,1032,112,6,210,5)
R(440,694,760,834,30,(6,36,140,255))
pr=Image.open(f'{D}/../prod/6.png').convert('RGBA');hp=round(402/1284*1920);pr=pr.resize((round(pr.width*hp/pr.height),hp),Image.LANCZOS)
x0=round(T(290,0)[0]);yb_=round(T(0,1034)[1]);
refl=pr.transpose(Image.FLIP_TOP_BOTTOM).crop((0,0,pr.width,70));ra=np.asarray(refl).copy();ra[...,3]=(ra[...,3]*np.linspace(.35,0,70)[:,None]).astype(np.uint8);f.alpha_composite(Image.fromarray(ra,'RGBA'),(x0,yb_-2));f.alpha_composite(pr,(x0,yb_-hp))
dir_=T(0,0);cx=(x0+pr.width+T(760,0)[0])/2
br=(255,255,255,255);am=(255,224,0,255)
poe(ital('Dorflex Gotas',28,br),cx,T(0,722)[1]);poe(ital('Analgésico 20 ml',21,br),cx,T(0,746)[1])
a_=ital('R$',54,am);b_=ital('18',108,am);c_=ital(',90',60,am);w_=a_.width+b_.width+c_.width+14;xx=cx-w_/2;yy=T(0,826)[1]-8
for im,dy in((a_,b_.height-a_.height),(b_,0),(c_,0)): f.alpha_composite(im,(round(xx),round(yy-b_.height+(dy if im is a_ else 0))));xx+=im.width+7
# cartao branco da logo
q=Image.new('L',(W*2,H*2),0);ImageDraw.Draw(q).polygon([(v[0]*2,v[1]*2) for v in(T(526,1139),T(790,1113),T(790,1290),T(540,1290))],fill=255);q=q.resize((W,H),Image.LANCZOS)
f.paste(Image.new('RGBA',(W,H),(0,20,80,255)),(0,0),q.filter(ImageFilter.GaussianBlur(14)).point(lambda v:int(v*.5)));f.paste(Image.new('RGBA',(W,H),(255,255,255,255)),(0,0),q)
lg=Image.open('public/marca/logos-sobre-midia/logo-sobre-midia.png').convert('RGBA');lg=lg.crop(lg.getbbox());lg.thumbnail((310,172),Image.LANCZOS);poe(lg,T(663,0)[0],T(0,1208)[1])
for n,t in enumerate(['Ofertas válidas de 02/01 a 09/01','ou enquanto durarem os estoques.','Se persistirem os sintomas, o médico','deverá ser consultado.']): poe(ital(t,21,br,linha=True),T(315,0)[0],T(0,1108)[1]+n*29)
f.convert('RGB').save(f'{D}/previa.png');f.convert('RGB').save(f'{D}/modelo-12.jpg',quality=92)
r=Image.open(f'{D}/../ref12.jpg');e=r.width/856;r=r.crop((int(67*e),0,int(789*e),r.height)).resize((W,H));
j=Image.new('RGB',(W*2+20,H),'white');j.paste(r,(0,0));j.paste(f.convert('RGB'),(W+20,0));j.resize((1100,970),Image.LANCZOS).save(f'{D}/lado.jpg',quality=90)
