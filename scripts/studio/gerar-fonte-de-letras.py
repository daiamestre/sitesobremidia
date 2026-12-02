# SOBRE MIDIA - gera o ARQUIVO DE FONTE (.ttf colorida) a partir do modelo de letras (folha recortada).
# Precisa: pip install fonttools   |   uso: python gerar-fonte-de-letras.py <pasta> <glifos-png> <saida.ttf> "<Nome>"
# As letras entram como imagem original (tabelas sbix e SVG) + silhueta para programas que nao mostram fonte colorida.
import sys, json, os, base64, struct
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph as SbixGlyph
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString

pasta, dirg, saida, nome = sys.argv[1:5]
M = json.load(open(os.path.join(pasta, 'letras.json'), encoding='utf8'))
CONT = json.load(open(os.path.join(dirg, 'contornos.json'), encoding='utf8'))
UPM = 1000
K = 700 / M['cap']  # maiuscula = 700 unidades
chars = sorted(M['letras'])
gn = {c: 'uni%04X' % ord(c) for c in chars}
ordem = ['.notdef', 'space'] + [gn[c] for c in chars]
cmap = {32: 'space', 160: 'space'}
for c in chars:
    cmap[ord(c)] = gn[c]
    if c.lower() != c and len(c.lower()) == 1:
        cmap[ord(c.lower())] = gn[c]

def vazio():
    return TTGlyphPen(None).glyph()

glyf = {'.notdef': vazio(), 'space': vazio()}
met = {'.notdef': (500, 0), 'space': (round(M['espaco'] * K), 0)}
for c in chars:
    g = M['letras'][c]
    pen = TTGlyphPen(None)
    for poli in CONT[c]:
        pts = [(round(x * g['e'] * K), round((g['b'] + (g['h'] - y) * g['e']) * K)) for x, y in poli]
        pen.moveTo(pts[0])
        for p in pts[1:]:
            pen.lineTo(p)
        pen.closePath()
    glyf[gn[c]] = pen.glyph()
    met[gn[c]] = (round((g['w'] * g['e'] + 3) * K), 0)

fb = FontBuilder(UPM, isTTF=True)
fb.setupGlyphOrder(ordem)
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyf)
fb.setupHorizontalMetrics({n: (a, glyf[n].xMin if hasattr(glyf[n], 'xMin') else 0) for n, (a, _) in met.items()})
fb.setupHorizontalHeader(ascent=950, descent=-250)
fb.setupNameTable({'familyName': nome, 'styleName': 'Regular', 'uniqueFontIdentifier': nome, 'fullName': nome, 'psName': nome.replace(' ', ''), 'version': 'Version 1.000'})
fb.setupOS2(sTypoAscender=950, sTypoDescender=-250, usWinAscent=1000, usWinDescent=300, sCapHeight=700, sxHeight=700)
fb.setupPost()
font = fb.font

# kerning pela forma das letras (mesma conta do Studio)
def avanco(a, b):
    w = a['w'] * a['e']
    m = None
    for i, d in enumerate(a['dir']):
        if d is None:
            continue
        for j in range(max(0, i - 1), min(len(b['esq']), i + 2)):
            e = b['esq'][j]
            if e is not None:
                m = d - e if m is None else max(m, d - e)
    if m is None:
        m = w * 0.8
    return max(m + 3, w * 0.66)

linhas = []
for a in chars:
    for b in chars:
        ga, gb = M['letras'][a], M['letras'][b]
        k = round((avanco(ga, gb) - ga['w'] * ga['e'] - 3) * K)
        if k:
            linhas.append('pos %s %s %d;' % (gn[a], gn[b], k))
addOpenTypeFeaturesFromString(font, 'languagesystem DFLT dflt; languagesystem latn dflt; feature kern {\n' + '\n'.join(linhas) + '\n} kern;')

# imagens: png de cada letra na altura da maiuscula = 200 px -> ppem = 200/700*1000
PPEM = round(M['cap'] / 700 * UPM)
sb = newTable('sbix')
sb.version, sb.flags, sb.numStrikes = 1, 1, 1
st = Strike(ppem=PPEM, resolution=72)
docs = []
for n in ordem:
    c = next((c for c in chars if gn[c] == n), None)
    if c is None:
        st.glyphs[n] = SbixGlyph(glyphName=n)
        continue
    g = M['letras'][c]
    png = open(os.path.join(dirg, '%04x.png' % ord(c)), 'rb').read()
    # sbix: origem relativa ao canto inferior esquerdo da caixa do glifo
    oy = round(g['b'] - glyf[n].yMin / K)
    ox = round(-glyf[n].xMin / K)
    st.glyphs[n] = SbixGlyph(glyphName=n, originOffsetX=ox, originOffsetY=oy, graphicType='png ', imageData=png)
    gid = ordem.index(n)
    w, h = g['w'] * g['e'] * K, g['h'] * g['e'] * K
    docs.append(('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><g id="glyph%d"><image x="0" y="%.1f" width="%.1f" height="%.1f" xlink:href="data:image/png;base64,%s"/></g></svg>' % (gid, -g['b'] * K - h, w, h, base64.b64encode(png).decode()), gid, gid))
sb.strikes[PPEM] = st
font['sbix'] = sb
svg = newTable('SVG ')
svg.docList = docs
font['SVG '] = svg
font.save(saida)
print(saida, os.path.getsize(saida) // 1024, 'KB', len(chars), 'sinais')
