"""Véu do fundo da Oferta Relâmpago: letras gigantes quase invisíveis, feixes largos de luz e retícula.
Sai branco/preto transparente, então serve para qualquer cor que o cliente escolher.
Uso: python scripts/studio/objetos/fundo-letras-plano.py"""
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
F='C:/Windows/Fonts/impact.ttf'
def gera(W,H,cx,cy,saida):
    esc=W/1080 if H>W else H/1080
    lado=int(math.hypot(W,H))
    letras=Image.new('L',(lado,lado),0); d=ImageDraw.Draw(letras)
    tam=int(620*esc); f=ImageFont.truetype(F,tam); passo=int(tam*.98)
    for k,y in enumerate(range(-tam//3,lado,passo)):
        x=-int(tam*(.4+(k%3)*.9))
        while x<lado:
            d.text((x,y),'OFERTA',font=f,fill=255); x+=int(d.textlength('OFERTA ',font=f))
    letras=letras.rotate(14,resample=Image.BICUBIC)
    a,b=(lado-W)//2,(lado-H)//2; letras=letras.crop((a,b,a+W,b+H))
    # feixes largos e macios saindo de trás do produto
    raios=Image.new('L',(W,H),0); d=ImageDraw.Draw(raios); R=lado
    for ang,larg,forca in ((-158,9,120),(-131,13,190),(-104,8,120),(-78,12,190),(-50,9,130),(-26,13,180),(-2,8,110),(24,10,90),(156,10,90),(179,9,120)):
        p=[(cx*W,cy*H)]+[(cx*W+R*math.cos(math.radians(ang+s*larg)),cy*H+R*math.sin(math.radians(ang+s*larg))) for s in(-1,1)]
        m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(p,fill=forca); raios=ImageChops.lighter(raios,m)
    raios=raios.filter(ImageFilter.GaussianBlur(26*esc))
    # some com a distância
    n=256; g=Image.new('L',(n,n))
    g.putdata([int(255*max(0,1-(math.hypot((x/n-cx)*W,(y/n-cy)*H)/(lado*.52)))**.9) for y in range(n) for x in range(n)])
    raios=ImageChops.multiply(raios,g.resize((W,H),Image.BICUBIC))
    # retícula de quadradinhos no alto, à direita
    ret=Image.new('L',(W,H),0); d=ImageDraw.Draw(ret); p=26*esc; q=9*esc
    for j in range(int(H*.48/p)):
        for i in range(int(W*.45/p)):
            x=W-i*p-p*.6; y=j*p+p*.5
            v=max(0,1-math.hypot((W*.92-x)/(W*.26),(y-H*.24)/(H*.24)))
            t=q*(.55+.45*v)
            if v>0: d.rectangle((x-t/2,y-t/2,x+t/2,y+t/2),fill=int(255*min(1,v*1.7)))
    # junta: branco com alfa
    al=ImageChops.add(ImageChops.add(letras.point(lambda v:int(v*.026)),raios.point(lambda v:int(v*.42))),ret.point(lambda v:int(v*.16)))
    Image.merge('RGBA',(Image.new('L',(W,H),255),)*3+(al,)).save(saida,quality=88,method=6)
gera(1080,1920,.47,.36,'public/studio/objetos/fundo-letras.webp')
gera(1920,1080,.27,.52,'public/studio/objetos/fundo-letras-h.webp')
