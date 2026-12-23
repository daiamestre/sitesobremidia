# Efeito "bola-de-fogo-anel" (F-452, pedido do dono, v18 do concorrente): a logo bate, abre uma BOLA DE FOGO de rolos
# (núcleo branco -> amarelo -> laranja -> vermelho, nunca cor chapada) que se abre em CÍRCULO e vira um anel de FUMAÇA
# cinza volumosa (bolotas 3D iluminadas, tipo couve-flor) que cresce até encher o vídeo e se desfaz, deixando a logo limpa.
# Feito como nos programas de efeito: centenas de bolotas de fumaça com luz e calor próprios. Quadrado, fundo preto
# (o Studio recorta o preto pelo brilho). Só código (numpy/PIL), sem material de terceiros.
# Uso: python bola-de-fogo-anel.py <pasta_de_quadros>
import sys, os, math, random
import numpy as np
from PIL import Image

saida = sys.argv[1]
os.makedirs(saida, exist_ok=True)
S, FPS, DUR = 1024, 30, 1.8
rnd = random.Random(5)
cl = lambda v: np.clip(v, 0, 1)
eo = lambda t: 1 - (1 - min(1.0, max(0.0, t))) ** 3

def ruido_fft(n, beta, semente):
    g = np.random.default_rng(semente).standard_normal((n, n))
    fx = np.fft.fftfreq(n)[:, None]; fy = np.fft.fftfreq(n)[None, :]
    f = np.sqrt(fx * fx + fy * fy); f[0, 0] = 1
    r = np.real(np.fft.ifft2(np.fft.fft2(g) / f ** beta))
    return ((r - r.mean()) / r.std()).astype(np.float32)

# bolotas-modelo: esfera com borda recortada por ruído e pequenas bolotas por cima (relevo de couve-flor)
P = 160
L = np.array([-0.5, -0.62, 0.6]); L = L / np.linalg.norm(L)
yy, xx = np.mgrid[0:P, 0:P].astype(np.float32)
X = (xx - P / 2 + 0.5) / (P / 2); Y = (yy - P / 2 + 0.5) / (P / 2)
D = np.sqrt(X * X + Y * Y)
MODELOS = []
for k in range(8):
    n = ruido_fft(P, 1.4, 10 + k); nf = ruido_fft(P, 0.9, 40 + k)
    borda = 0.78 + 0.13 * n
    a = cl((borda - D) / 0.12)
    z = np.sqrt(cl(1 - (D / 0.95) ** 2))
    gy, gx = np.gradient(n * 0.35 + nf * 0.12)
    nx, ny, nz = X - gx * 6, Y - gy * 6, z + 0.25
    nn = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    luz = cl((nx * L[0] + ny * L[1] + nz * L[2]) / nn)
    sombra = 0.28 + 0.72 * luz
    MODELOS.append((a.astype(np.float32), sombra.astype(np.float32), z.astype(np.float32)))

RAMPA = np.array([[40, 4, 0], [150, 30, 2], [235, 95, 10], [255, 160, 40], [255, 215, 110], [255, 245, 200], [255, 255, 245]], np.float32)
def fogo(T):
    p = cl(T) * (len(RAMPA) - 1); i = np.minimum(np.floor(p).astype(np.int32), len(RAMPA) - 2); f = (p - i)[..., None]
    return RAMPA[i] * (1 - f) + RAMPA[i + 1] * f

# as bolotas: anel (vira a fumaça em círculo) e miolo (a bola de fogo que se apaga e deixa o centro limpo)
bol = []
for k in range(300):
    anel = k < 250
    bol.append(dict(a=rnd.uniform(0, 2 * math.pi), f=rnd.uniform(0.72, 1.06) if anel else rnd.uniform(0.0, 0.55),
                    sz=rnd.uniform(0.75, 1.3) if anel else rnd.uniform(0.9, 1.4), m=rnd.randrange(8),
                    calor=rnd.uniform(0.7, 1.15), gira=rnd.uniform(-0.12, 0.12), anel=anel, cinza=rnd.uniform(0.82, 1.0)))
bol.sort(key=lambda b: (not b['anel'], b['f']))

Rq = np.sqrt(((np.mgrid[0:S, 0:S][1] - S / 2) / (S / 2)) ** 2 + ((np.mgrid[0:S, 0:S][0] - S / 2) / (S / 2)) ** 2)
corte = cl((1.0 - Rq) / 0.16)  # nunca chega dura na borda do quadro

for i in range(int(DUR * FPS)):
    t = i / FPS
    R = 0.06 + 0.36 * eo(t / 0.2) + 0.5 * eo((t - 0.1) / 1.55)   # a bola estoura rápido e a fumaça segue abrindo
    H = 1.0 if t < 0.05 else math.exp(-(t - 0.05) / 0.17)          # calor: fogo forte no começo, esfria rápido
    some = 1 - cl((t - 0.85) / 0.95)                              # a fumaça se desfaz no fim
    cor = np.zeros((S, S, 3), np.float32); alf = np.zeros((S, S), np.float32)
    for b in bol:
        if b['anel']:
            r = R * b['f']; s = (0.07 + 0.2 * R) * b['sz']; op = some
            T = H * b['calor'] * (1.05 - 0.5 * (b['f'] - 0.72))
        else:
            r = R * b['f'] * 0.8; s = (0.09 + 0.22 * R) * b['sz']
            op = cl(1 - (t - 0.12) / 0.3) ; T = H * 1.15 * b['calor']
        if op <= 0.01: continue
        ang = b['a'] + b['gira'] * t
        cx = S / 2 + math.cos(ang) * r * S / 2; cy = S / 2 + math.sin(ang) * r * S / 2
        px = max(4, int(s * S / 2 * 2))
        a0, sh0, z0 = MODELOS[b['m']]
        if px != P:
            a = np.asarray(Image.fromarray(a0).resize((px, px), Image.BILINEAR)); sh = np.asarray(Image.fromarray(sh0).resize((px, px), Image.BILINEAR)); z = np.asarray(Image.fromarray(z0).resize((px, px), Image.BILINEAR))
        else:
            a, sh, z = a0, sh0, z0
        x0, y0 = int(cx - px / 2), int(cy - px / 2)
        xa, ya, xb, yb = max(0, x0), max(0, y0), min(S, x0 + px), min(S, y0 + px)
        if xa >= xb or ya >= yb: continue
        a = a[ya - y0:yb - y0, xa - x0:xb - x0] * op; sh = sh[ya - y0:yb - y0, xa - x0:xb - x0]; z = z[ya - y0:yb - y0, xa - x0:xb - x0]
        g = sh * 225 * b['cinza']
        fumo = np.stack([g * 1.0, g * 0.975, g * 0.95], -1)
        Tm = cl(T * (0.55 + 0.6 * z) * (0.8 + 0.3 * sh))
        mfogo = cl(Tm * 1.6)[..., None]
        c = fumo * (1 - mfogo) + fogo(Tm) * mfogo
        a3 = a[..., None]
        cor[ya:yb, xa:xb] = cor[ya:yb, xa:xb] * (1 - a3) + c * a3
        alf[ya:yb, xa:xb] = alf[ya:yb, xa:xb] * (1 - a) + a
    ver = cor * corte[..., None]
    Image.fromarray(np.clip(ver, 0, 255).astype(np.uint8)).save(os.path.join(saida, f'{i:03d}.png'))
print('quadros', int(DUR * FPS))
