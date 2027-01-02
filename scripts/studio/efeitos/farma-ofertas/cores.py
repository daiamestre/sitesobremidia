"""F-534: cenário Farma Ofertas em pé e deitado, em várias cores. Uso: python cores.py <pasta de saída> [cor ...]
Parede: lâminas desenhadas por conta. Tampa e palco: a peça 3D do Blender (topo.png, palco.png) com a cor trocada pela luz de cada ponto."""
import sys, os
import numpy as np
from scipy import ndimage as nd
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); K = 1080 / 722
# parede = (base, luz, sombra); disco = (escuro, meio, claro); None = o azul original
CORES = {
    'amarelo':        ((255,214,0),(255,246,150),(245,160,0), None),
    'verde':          ((10,168,84),(120,232,150),(0,104,52), ((120,140,134),(232,240,236),(255,255,255))),
    'verde-amarelo':  ((255,214,0),(255,246,150),(245,160,0), ((0,62,34),(0,142,72),(120,236,160))),
    'vermelho':       ((222,18,28),(255,104,88),(140,0,12), ((140,136,140),(238,236,238),(255,255,255))),
    'vinho':          ((122,10,44),(198,48,88),(66,0,22), ((140,96,20),(244,190,60),(255,240,170))),
    'branco-verde':   ((236,243,239),(255,255,255),(186,208,196), ((0,70,38),(0,150,76),(120,238,164))),
    'branco-vermelho':((244,240,240),(255,255,255),(214,196,196), ((110,0,10),(214,16,28),(255,120,110))),
    'azul-claro':     ((0,160,222),(140,226,255),(0,96,168), ((126,138,150),(234,240,246),(255,255,255))),
}
def parede(W, H, cor, focos):
    c0, luz, som = (np.array(c, np.float32) for c in CORES[cor][:3])
    y, x = np.mgrid[:H, :W].astype(np.float32); rx = x / K + 67; ry = y / K
    rng = np.random.default_rng(4); a = np.radians(47); p = rx * np.sin(a) + ry * np.cos(a); b = [-200.]
    while b[-1] < 2100: b.append(b[-1] + rng.uniform(30, 66))
    b = np.array(b); i = np.clip(np.searchsorted(b, p) - 1, 0, len(b) - 2); u = p - b[i]; L = b[i + 1] - b[i]
    s = -.55 * np.exp(-u / 7) + .35 * np.exp(-(L - u) / 5) + rng.uniform(-.25, .25, len(b))[i] * .6 + .25 * (u / L - .5)
    g = sum(f * np.exp(-(((x / W - cx) / r1) ** 2 + ((y / H - cy) / r2) ** 2)) for cx, cy, r1, r2, f in focos)
    canto = np.clip((np.abs(x / W - .5) - .3) / .22, 0, 1) * np.clip((y / H - .2) / .4, 0, 1)
    mix = lambda A, B, t: A + (B - A) * np.clip(t, 0, 1)[..., None]
    img = np.broadcast_to(c0, (H, W, 3)); img = mix(img, som, np.clip(-s, 0, 1) * .42); img = mix(img, luz, np.clip(s, 0, 1) * .45)
    return Image.fromarray(np.clip(mix(mix(img, som, canto * .28), luz, g), 0, 255).astype(np.uint8)).convert('RGBA')
def tinge(a, cor, onde):
    d = CORES[cor][3]
    if d is None: return a
    e, m, c = (np.array(v, np.float32) for v in d)
    t = np.clip((a[..., 2] - 70) / 185, 0, 1) * .62 + np.clip(a[..., 1] / 200, 0, 1) * .38  # luz do ponto na peça azul
    t = t[..., None]; n = np.where(t < .5, e + (m - e) * t * 2, m + (c - m) * (t * 2 - 1))
    a = a.copy(); a[..., :3] = np.where(onde[..., None], n, a[..., :3]); return a
def peca(nome, W, alto):
    return np.asarray(Image.open(f'{AQUI}/{nome}.png').convert('RGBA').resize((W, alto), Image.LANCZOS)).astype(np.float32)
def palco(W, H, cor, alto, sobe):
    """a peça em pé (canvas 1080x1920) esticada na largura; `alto` = altura do canvas dela na arte nova, `sobe` = quanto passa do pé"""
    a = peca('palco', W, alto); y, x = np.mgrid[:alto, :W].astype(np.float32); g = x / W; ry = y / alto * 1284
    br = (a[..., :3].max(2) - a[..., :3].min(2) < 40) & (ry > 1163 + 48 * np.sqrt(np.clip(1 - ((g * 722 + 67 - 428) / 378) ** 2, 0, 1)))
    cz = 238 - 70 * np.exp(-(g / .12) ** 2) - 60 * np.exp(-((g - 1) / .1) ** 2) - 38 * np.exp(-((g - .3) / .09) ** 2)
    cz *= .55 + .45 * nd.gaussian_filter1d(br.astype(np.float32), 22 * alto / 1920, axis=0)
    for j, t_, s_ in ((0, 30, .3), (1, 110, .55)): v = a[..., j]; a[..., j] = np.where(~br & (v > t_), t_ + (v - t_) * s_, v)
    a = tinge(a, cor, ~br); a[br, :3] = cz[br][:, None]
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); tela = Image.new('RGBA', (W, H)); tela.paste(im, (0, H - alto + sobe))
    al = nd.gaussian_filter(np.asarray(tela)[..., 3].astype(np.float32), 26 * alto / 1920) * .4
    som = CORES[cor][2]; z = np.zeros((H, W, 4), np.uint8); z[..., :3] = [int(c * .45) for c in som]; z[..., 3] = al
    z = Image.fromarray(z, 'RGBA'); z.alpha_composite(tela); return z
def tampa(W, H, cor, alto, desce=0):
    a = peca('topo', W, alto); a = np.concatenate([np.repeat(a[2:3], 200, 0), a], 0); a = tinge(a, cor, np.ones(a.shape[:2], bool))
    al = a[..., 3:] / 255; p = np.concatenate([a[..., :3] * al, a[..., 3:]], 2); r = 15 * alto / 1920
    q = np.stack([nd.gaussian_filter(p[..., j], r) for j in range(4)], 2); q[..., :3] /= np.maximum(q[..., 3:] / 255, 1e-3)
    return Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA').crop((0, 200 - desce, W, 200 - desce + H))
def monta(cor, deitado):
    if deitado: W, H, focos, ap, sobe, at = 1920, 1080, [(.26, .36, .3, .38, .32), (.68, .3, .2, .45, .28)], 1290, 10, 1250
    else: W, H, focos, ap, sobe, at = 1080, 1920, [(.5, .183, .46, .18, .30), (.1, .195, .17, .13, .5), (.925, .195, .15, .13, .5)], 1920, 0, 1920
    p = parede(W, H, cor, focos); p.alpha_composite(tampa(W, H, cor, at)); return p, palco(W, H, cor, ap, sobe)
if __name__ == '__main__':
    fora = sys.argv[1]; os.makedirs(fora, exist_ok=True)
    for cor in sys.argv[2:] or CORES:
        for deitado in (False, True):
            p, c = monta(cor, deitado); n = f'{fora}/{cor}-{"h" if deitado else "v"}'
            p.convert('RGB').save(f'{n}-parede.webp', quality=88, method=6); c.save(f'{n}-palco.webp', quality=90, method=6)
            j = p.copy(); j.alpha_composite(c); j.convert('RGB').save(f'{n}.webp', quality=88, method=6)
