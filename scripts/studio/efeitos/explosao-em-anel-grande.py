# Efeito "explosao-em-anel-grande" (logo do estabelecimento, modelo Concreto quebrando):
# 1) bolinha amarela -> BOLA DE FOGO creme gigante e fofa;
# 2) vira um ANEL de fogo laranja/vermelho com fumaca que cobre a tela inteira;
# 3) fumaca cinza densa enche a tela com brasas vermelhas aparecendo por baixo, abre no centro (logo limpa)
#    e se dissolve devagar, sobrando faiscas.
# Mesma familia do aprovado "explosao-em-anel" (modelo 1), que NAO e alterado.
# Fundo preto: o Studio recorta o preto pelo brilho. Calcula em meia resolucao e amplia (fumaca e macia).
import sys, os, math, random
import numpy as np
from PIL import Image, ImageFilter

saida = sys.argv[1]
os.makedirs(saida, exist_ok=True)
OW, OH = 1280, 720
Wd, Hd, FPS, DUR = 640, 360, 30, 1.8
cx, cy = Wd / 2, Hd / 2
rnd = random.Random(23)
np.random.seed(23)

def ruido(esc):
    acc = np.zeros((Hd, Wd), np.float32); amp = 1.0; tot = 0
    for o in range(4):
        n = max(2, int(esc * 2 ** o))
        r = Image.fromarray((np.random.rand(n, int(n * Wd / Hd) + 1) * 255).astype(np.uint8)).resize((Wd, Hd), Image.BICUBIC)
        acc += np.asarray(r, np.float32) / 255 * amp; tot += amp; amp *= 0.5
    return acc / tot

N1, N2, N3, N4 = ruido(5), ruido(11), ruido(3), ruido(24)
lerp = lambda a, b, t: a + (b - a) * t
cl = lambda t: max(0.0, min(1.0, t))
eo = lambda t: 1 - (1 - cl(t)) ** 3
C = lambda *v: np.array(v, np.float32)[None, None]
yy, xx = np.mgrid[:Hd, :Wd].astype(np.float32)

def bolha(campo, x, y, s, alt=1.0):
    s = max(1.0, s)
    x0, x1 = int(max(0, x - s)), int(min(Wd, x + s + 1))
    y0, y1 = int(max(0, y - s)), int(min(Hd, y + s + 1))
    if x0 >= x1 or y0 >= y1: return
    d2 = ((xx[y0:y1, x0:x1] - x) ** 2 + (yy[y0:y1, x0:x1] - y) ** 2) / (s * s)
    h = np.sqrt(np.clip(1 - d2, 0, 1)) * alt
    np.maximum(campo[y0:y1, x0:x1], h, out=campo[y0:y1, x0:x1])

bordas = [dict(a=k / 40 * 2 * math.pi + rnd.uniform(-0.06, 0.06), s=rnd.uniform(0.16, 0.27), r=rnd.uniform(0.78, 0.93)) for k in range(40)]
miolo = [dict(a=rnd.uniform(0, 2 * math.pi), r=rnd.uniform(0.15, 0.65), s=rnd.uniform(0.18, 0.3)) for _ in range(26)]
puffs = [dict(a=rnd.uniform(0, 2 * math.pi), f=rnd.random() ** 0.8, s=rnd.uniform(0.09, 0.17), v=rnd.uniform(0.85, 1.25), h=rnd.uniform(0.7, 1.0)) for _ in range(320)]
brasas = [dict(x=rnd.uniform(0, Wd), y=rnd.uniform(Hd * 0.2, Hd * 1.05), v=rnd.uniform(15, 55), t0=rnd.uniform(0.25, 1.0), s=rnd.uniform(0.6, 1.6), w=rnd.uniform(-12, 12)) for _ in range(170)]
RB = 205.0  # raio maximo da bola (meia resolucao): ~64% da largura da tela

for i in range(int(DUR * FPS)):
    t = i / FPS
    campo = np.zeros((Hd, Wd), np.float32)
    if t < 0.17:
        if t < 0.04:
            bolha(campo, cx, cy, lerp(10, 22, t / 0.04), 1.0); campo = np.minimum(1, campo * 4)
        else:
            rb = lerp(0.18, 1.0, eo((t - 0.035) / 0.12)) * RB
            bolha(campo, cx, cy, rb * 0.8)
            for b in miolo:
                bolha(campo, cx + math.cos(b['a']) * rb * b['r'], cy + math.sin(b['a']) * rb * b['r'], rb * b['s'], 0.95)
            for b in bordas:
                bolha(campo, cx + math.cos(b['a']) * rb * b['r'], cy + math.sin(b['a']) * rb * b['r'], rb * b['s'], 0.9)
            campo = np.minimum(1, campo * 2.0)
        h = campo
        k = np.clip(h * 30, 0, 1)
        # creme claro com dobras levemente sombreadas (relevo da bola)
        cor = lerp(C(225, 200, 120), C(255, 250, 190), (np.sqrt(h) * (0.7 + 0.4 * N2))[..., None].clip(0, 1))
        if t >= 0.12:
            q = cl((t - 0.12) / 0.05)
            d = np.sqrt((xx - cx) ** 2 + ((yy - cy) * 1.15) ** 2)
            laranja = np.clip(1 - d / (RB * (0.4 + 0.5 * q)), 0, 1) * q
            cor = lerp(cor, C(255, 150, 45), (laranja * 0.7)[..., None])
        img = cor * k[..., None]
        blur = 0.6
    else:
        u = t - 0.17
        # anel: furo pequeno (logo) e borda que passa dos cantos da tela
        furo = lerp(0.12, 0.3, eo(u / 0.12)) * RB + lerp(0, 0.35, eo((u - 0.12) / 0.9)) * RB
        fora = lerp(0.95, 1.9, eo(u / 0.16)) * RB + lerp(0, 0.4, eo((u - 0.16) / 1.0)) * RB
        cresce = 1 + lerp(0, 1.1, eo(u / 0.9))
        for p in puffs:
            rr = furo + (fora - furo) * p['f']
            sobe = -18 * u * p['v']
            bolha(campo, cx + math.cos(p['a']) * rr * 1.25, cy + math.sin(p['a']) * rr + sobe, p['s'] * RB * cresce, p['h'])
        h = campo
        # fogo: dobras vermelho escuro, topos laranja e amarelo
        turb = h ** 1.4 * (0.35 + 0.8 * N4) * (0.75 + 0.5 * N2)
        quente = lerp(C(95, 14, 8), C(255, 115, 25), turb[..., None].clip(0, 1))
        quente = lerp(quente, C(255, 215, 110), (np.clip(turb - 0.55, 0, 1) * 3.0)[..., None].clip(0, 1))
        # veios de fumaca escura no meio do fogo
        veio = np.clip((0.42 - np.abs(N1 - 0.5) * 3.2), 0, 1) * cl(u / 0.1)
        quente = lerp(quente, C(45, 22, 18), (veio * 0.8)[..., None])
        # fumaca cinza clara com sombra nas dobras; brasa vermelha aparece nas frestas
        cinza = lerp(C(48, 46, 48), C(178, 175, 174), (np.sqrt(h) * (0.6 + 0.35 * N2 + 0.35 * N4))[..., None].clip(0, 1))
        glow = np.clip((N3 - 0.5) * 4.5, 0, 1) * (0.35 + 0.65 * np.clip(1 - h * 1.3, 0, 1)) * (0.6 + 0.6 * N4)
        cinza = lerp(cinza, C(185, 18, 8), (glow * 0.9).clip(0, 1)[..., None])
        mistura = cl((u - 0.14) / 0.2)  # fogo forte ~0.15 s, depois vira fumaca
        cor = lerp(quente, cinza, mistura)
        cob = np.clip(h * 5, 0, 1)
        # fumaca densa ~0.6 s; depois rala em manchas e some ate o fim
        some = 1 - cl((u - 0.55) / 1.0) ** 1.3
        rala = np.clip(lerp(1.0, 0.0, cl((u - 0.5) / 0.9)) + (N1 - 0.4) * 2.4, 0, 1) if u > 0.5 else 1.0
        # centro abre em elipse larga para a logo ficar limpa
        ab = cl((u - 0.2) / 0.3)
        de = np.sqrt(((xx - cx) / (Wd * 0.3)) ** 2 + ((yy - cy) / (Hd * 0.27)) ** 2)
        limpa = 1 - ab * np.clip(1.25 - de * 0.9 - (N2 - 0.5) * 0.5, 0, 1)
        k = np.clip(cob * some * rala * limpa, 0, 1)
        img = cor * k[..., None]
        blur = lerp(1.4, 5, cl((u - 0.1) / 0.6))
    # faiscas/brasas subindo
    if t > 0.25:
        for b in brasas:
            a = t - b['t0']
            if a < 0 or a > 1.2: continue
            x = b['x'] + b['w'] * a + 6 * math.sin(a * 5 + b['s'] * 7); y = b['y'] - b['v'] * a
            al = math.sin(math.pi * a / 1.2) * 0.9
            x0, y0 = int(x), int(y)
            if 1 <= x0 < Wd - 2 and 1 <= y0 < Hd - 2:
                img[y0 - 1:y0 + 2, x0 - 1:x0 + 2] = np.maximum(img[y0 - 1:y0 + 2, x0 - 1:x0 + 2], C(255, 90, 25)[0, 0] * al * 0.55)
                img[y0, x0] = np.maximum(img[y0, x0], C(255, 190, 90)[0, 0] * al)
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)).resize((OW, OH), Image.BICUBIC)
    im.save(os.path.join(saida, f'{i:03d}.png'))
print('ok', int(DUR * FPS))
