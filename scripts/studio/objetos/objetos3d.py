"""Objetos 3D próprios da SOBRE MÍDIA (moeda, dado, raio, selo, calendário, pino) com fundo transparente — Blender/Cycles.
blender -b --factory-startup -P objetos3d.py -- <pasta de saída> <tamanho px> <amostras> <objeto[:ângulo]>..."""
import bpy, sys, math
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
SAIDA, PX, AM, LISTA = A[0], int(A[1]), int(A[2]), A[3:]
F = 'C:/Windows/Fonts/ariblk.ttf'

def mat(nome, cor, rug=.3, metal=0, verniz=0, sub=0, relevo=0, luz=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; p = N['Principled BSDF']
    c = tuple(((int(cor[i:i+2], 16) / 255) ** 2.2) for i in (1, 3, 5)) + (1,)
    p.inputs['Base Color'].default_value = c; p.inputs['Roughness'].default_value = rug; p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = verniz; p.inputs['Coat Roughness'].default_value = .05
    if luz: p.inputs['Emission Color'].default_value = c; p.inputs['Emission Strength'].default_value = luz
    if relevo:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 26; n.inputs['Detail'].default_value = 8
        b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = relevo; b.inputs['Distance'].default_value = .02
        L.new(n.outputs['Fac'], b.inputs['Height']); L.new(b.outputs['Normal'], p.inputs['Normal'])
        r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rug * .7; r.inputs['To Max'].default_value = rug * 1.5
        L.new(n.outputs['Fac'], r.inputs['Value']); L.new(r.outputs['Result'], p.inputs['Roughness'])
    return m

def poe(o, m, pai=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    if o.name not in bpy.context.scene.collection.all_objects: bpy.context.scene.collection.objects.link(o)
    o.data.materials.clear(); o.data.materials.append(m); o.location = loc; o.rotation_euler = rot
    if pai: o.parent = pai
    return o

def torno(perfil, m, pai, n=160):
    vs, fs = [], []
    for r, y in perfil:
        for i in range(n): t = 2 * math.pi * i / n; vs.append((r * math.cos(t), y, r * math.sin(t)))
    for k in range(len(perfil) - 1):
        for i in range(n): j = (i + 1) % n; fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('t', me); poe(o, m, pai)
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(38)
    return o

def letra(tx, m, pai, loc, tam, prof=.05, rot=(math.pi / 2, 0, 0), bis=.02):
    c = bpy.data.curves.new('l', 'FONT'); c.body = tx; c.font = bpy.data.fonts.load(F, check_existing=True); c.size = tam
    c.extrude = prof; c.bevel_depth = bis; c.bevel_resolution = 4; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    return poe(bpy.data.objects.new('l', c), m, pai, loc, rot)

def chapa(pts, m, pai, y0, prof, bis=.04, raio=0):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = prof; c.bevel_depth = bis; c.bevel_resolution = 5
    s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for q, (x, z) in zip(s.points, pts): q.co = (x, z, 0, 1)
    return poe(bpy.data.objects.new('c', c), m, pai, (0, y0, 0), (math.pi / 2, 0, 0))

def caixa(tam, m, pai, loc, bis=.05):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = tam
    bpy.ops.object.transform_apply(scale=True); poe(o, m, pai, loc)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = 6
    for p in o.data.polygons: p.use_smooth = True
    return o

def estrela(n, r0, r1): return [((r1 if i % 2 else r0) * math.sin(math.pi * i / n), (r1 if i % 2 else r0) * math.cos(math.pi * i / n)) for i in range(2 * n)]

def moeda(pai):
    # Medido na referência: ouro quente (alaranjado), "$" mais claro que o campo, serrilha fina numa borda grossa.
    ouro = mat('ouro', '#ffca3e', .17, 1); fundo = mat('ouro2', '#f9b224', .33, 1); vinco = mat('ouro3', '#ffbe2c', .3, 1); cif = mat('cif', '#ffcb42', .26, 1)
    h = .25; f = h * .62
    meio = [(0, f), (.80, f), (.815, f * 1.05), (.828, h * .92), (.845, h), (.862, h * 1.02), (.93, h * 1.02), (.965, h * .97), (.98, h * .9), (.968, h * .84)]
    torno([(r, -y) for r, y in meio] + [(r, y) for r, y in reversed(meio)], ouro, pai, 220)
    torno([(0, -f - .002), (.795, -f - .002)], fundo, pai); torno([(0, f + .002), (.795, f + .002)], fundo, pai)
    n = 84; vs, fs = [], []
    for i in range(n * 8):
        t = 2 * math.pi * i / (n * 8); r = .972 + .016 * (.5 + .5 * math.cos(n * t)) ** .7
        vs += [(r * math.cos(t), -h * .86, r * math.sin(t)), (r * math.cos(t), h * .86, r * math.sin(t))]
    for i in range(n * 8): j = (i + 1) % (n * 8); fs.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    me = bpy.data.meshes.new('s'); me.from_pydata(vs, [], fs); me.update()
    for p in me.polygons: p.use_smooth = True
    poe(bpy.data.objects.new('s', me), vinco, pai)
    letra('$', cif, pai, (0, -f - .04, .0), 2.2, .085, bis=.035); letra('$', cif, pai, (0, f + .04, 0), 2.2, .085, bis=.035, rot=(math.pi / 2, 0, math.pi))

def dado(pai):
    v = mat('verm', '#c4040a', .3, 0, .45); o = mat('am', '#ffc21a', .25, 0, 1)
    caixa((1.3, 1.3, 1.3), v, pai, (0, 0, 0), .16)
    for rot, loc, t in (((math.pi / 2, 0, 0), (0, -.66, 0), '%'), ((math.pi / 2, 0, math.pi / 2), (.66, 0, 0), '$'), ((0, 0, 0), (0, 0, .66), '%'), ((math.pi / 2, 0, -math.pi / 2), (-.66, 0, 0), '$')): letra(t, o, pai, loc, 1.0, .03, rot)

def raio(pai):
    c = mat('ouro', '#ffc414', .2, .55, 1); e = mat('esc', '#e07a00', .3, .4, 1)
    P = [(.18, 1.25), (-.62, -.12), (-.08, -.12), (-.34, -1.25), (.64, .3), (.08, .3), (.55, 1.25)]
    chapa(P, e, pai, .06, .12, .09); chapa(P, c, pai, -.1, .05, .035)

def tubo(pts, m, pai, y, grossura):
    """Borda gordinha e brilhante que acompanha o contorno (balão inflado)."""
    c = bpy.data.curves.new('tb', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = grossura; c.bevel_resolution = 10
    s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for q, (x, z) in zip(s.points, pts): q.co = (x, y, z, 1)
    return poe(bpy.data.objects.new('tb', c), m, pai)

def arredonda(pts, n=7, k=.32):
    """Troca cada quina por uma curva curta, para a estrela ficar macia como a do balão de verdade."""
    saida = []
    for i, (x, z) in enumerate(pts):
        (x0, z0), (x1, z1) = pts[i - 1], pts[(i + 1) % len(pts)]
        a = (x + (x0 - x) * k, z + (z0 - z) * k); b = (x + (x1 - x) * k, z + (z1 - z) * k)
        for j in range(n + 1):
            u = j / n; saida.append(((1 - u) ** 2 * a[0] + 2 * u * (1 - u) * x + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * z + u * u * b[1]))
    return saida

def selo(pai):
    v = mat('v', '#d81a06', .24, 0, .5); esc = mat('esc', '#8c0a06', .4, 0, .3); a = mat('a', '#ffd800', .55, 0, .1)
    # Pontas afiadas e de tamanhos alternados, como uma explosão de verdade.
    alt = (1.0, .9, 1.04, .93, .98, .9, 1.05, .92, 1.0, .94, 1.03, .9, .99, .93, 1.04, .91); n = len(alt)
    def ponta(k, d=0): return [((((1.2 * alt[i // 2]) if i % 2 == 0 else .86) * k + d) * math.sin(math.pi * i / n), (((1.2 * alt[i // 2]) if i % 2 == 0 else .86) * k + d) * math.cos(math.pi * i / n)) for i in range(2 * n)]
    chapa(arredonda(ponta(1.02), k=.07), esc, pai, .16, .07, .05)
    chapa(arredonda(ponta(.96), k=.07), a, pai, -.02, .05, .02); tubo(arredonda(ponta(1), k=.07), v, pai, -.05, .105)

def carrinho(pai):
    v = mat('v', '#c8060c', .28, 0, .45); p = mat('p', '#23262c', .35, 0, .6); m = mat('m', '#dfe3e8', .16, 1)
    def barra(a, b, g, mt):
        c = bpy.data.curves.new('b', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = g; c.bevel_resolution = 6; c.use_fill_caps = True
        s = c.splines.new('POLY'); s.points.add(1); s.points[0].co = (*a, 1); s.points[1].co = (*b, 1); poe(bpy.data.objects.new('b', c), mt, pai)
    T = [(-.72, -.42, .62), (.92, -.42, .5), (.92, .42, .5), (-.72, .42, .62)]; B = [(-.52, -.3, -.22), (.72, -.3, -.22), (.72, .3, -.22), (-.52, .3, -.22)]
    for i in range(4): barra(T[i], T[(i + 1) % 4], .055, v); barra(B[i], B[(i + 1) % 4], .045, v); barra(T[i], B[i], .045, v)
    mix = lambda a, b, u: tuple(a[k] + (b[k] - a[k]) * u for k in range(3))
    for i in range(4):
        n = 8 if i % 2 == 0 else 5
        for k in range(1, n): barra(mix(T[i], T[(i + 1) % 4], k / n), mix(B[i], B[(i + 1) % 4], k / n), .022, v)
        for k in (.33, .66): barra(mix(T[i], B[i], k), mix(T[(i + 1) % 4], B[(i + 1) % 4], k), .022, v)
    for k in range(1, 8): barra(mix(B[0], B[1], k / 8), mix(B[3], B[2], k / 8), .02, v)
    for y in (-.36, .36):
        barra((-.72, y, .62), (-1.12, y, .86), .05, m); barra((-.52, y, -.22), (-.62, y, -.66), .045, m); barra((-.62, y, -.66), (.74, y, -.66), .045, m)
        for x in (-.5, .66):
            bpy.ops.mesh.primitive_torus_add(major_radius=.13, minor_radius=.06, major_segments=48, minor_segments=16); o = bpy.context.object; bpy.ops.object.shade_smooth(); poe(o, p, pai, (x, y, -.86), (math.pi / 2, 0, 0))
            bpy.ops.mesh.primitive_cylinder_add(radius=.09, depth=.08, vertices=32); poe(bpy.context.object, m, pai, (x, y, -.86), (math.pi / 2, 0, 0))
    barra((-1.12, -.42, .86), (-1.12, .42, .86), .075, p)

def calendario(pai):
    b = mat('b', '#f7f5ef', .55); v = mat('v', '#c8060c', .3, 0, .45); m = mat('m', '#ffcb3a', .14, 1); s = mat('s', '#7c0a10', .5); f = mat('f', '#4a0508', .6)
    caixa((2.1, .22, 2.0), s, pai, (0, .16, 0), .1)
    for i in range(4): caixa((1.98, .02, 1.36), b, pai, (.008 * i, .02 - .03 * i, -.27 + .012 * i), .008)
    caixa((2.1, .3, .56), v, pai, (0, .02, .74), .1)
    for x in (-.72, -.24, .24, .72):
        bpy.ops.mesh.primitive_cylinder_add(radius=.075, depth=.02, vertices=40); o = bpy.context.object; poe(o, f, pai, (x, -.135, .84), (math.pi / 2, 0, 0))
        bpy.ops.mesh.primitive_torus_add(major_radius=.2, minor_radius=.036, major_segments=64, minor_segments=20); o = bpy.context.object; bpy.ops.object.shade_smooth(); poe(o, m, pai, (x, -.08, 1.0), (0, math.pi / 2, 0))

def pino(pai):
    v = mat('v', '#cc060c', .26, 0, .5); b = mat('b', '#ffffff', .35)
    P = [(0, -1.2)] + [(.7 * math.cos(t), .35 + .7 * math.sin(t)) for t in [math.radians(-28 + i * 236 / 40) for i in range(41)]]
    chapa(P, v, pai, 0, .12, .09); torno([(0, -.3), (.27, -.3), (.3, -.24), (.3, -.1)], b, pai).location = (0, 0, .35)

def luz(loc, w, tam, cor=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = w * K; l.size = tam; l.color = cor; o = bpy.data.objects.new('a', l); o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)

for item in LISTA:
    nome, *g = item.split(':'); rx, ry, rz = [float(v) for v in (g[0].split(',') if g else ('0', '0', '0'))]
    bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene
    pai = bpy.data.objects.new('pai', None); cena.collection.objects.link(pai); globals()[nome](pai)
    pai.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))
    w = bpy.data.worlds.new('w'); cena.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); rp = N.new('ShaderNodeValToRGB'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1
    el = rp.color_ramp.elements; el[0].position = 0; el[0].color = (.8, .54, .2, 1); el[1].position = 1; el[1].color = (1, .97, .9, 1)
    for p, c in ((.30, (1, .86, .55, 1)), (.42, (.30, .15, .04, 1)), (.50, (1, .95, .8, 1)), (.60, (.55, .36, .16, 1)), (.72, (1, .97, .9, 1))): e = el.new(p); e.color = c
    L.new(tc.outputs['Generated'], sp.inputs[0]); L.new(sp.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs['Result'], rp.inputs[0]); L.new(rp.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = .92 if nome in ('moeda', 'raio') else .5
    K = .50 if nome in ('moeda', 'raio') else .62
    luz((-3, -4, 4), 330, 1.6); luz((4, -3, 1.5), 130, 2.4, (1, .93, .8)); luz((0, 3.5, 3.5), 260, 2, (1, .85, .6)); luz((0, -5, -2), 60, 3); luz((-1.2, -8.5, 3), 130 if nome in ('moeda', 'raio') else 420, 5)
    cd = bpy.data.cameras.new('c'); cd.lens = 85; cam = bpy.data.objects.new('c', cd); cam.location = (0, -7.6, 0); cam.rotation_euler = (math.pi / 2, 0, 0); cena.collection.objects.link(cam); cena.camera = cam
    cd.sensor_width = 36; r = cena.render; r.engine = 'CYCLES'; r.film_transparent = True; r.resolution_x = r.resolution_y = PX; r.image_settings.color_mode = 'RGBA'
    cena.cycles.samples = AM; cena.cycles.use_denoising = True; cena.cycles.max_bounces = 6; cena.view_settings.view_transform = 'Standard'; cena.view_settings.exposure = 0
    r.filepath = f"{SAIDA}/{nome}{'_' + g[0].replace(',', '_') if g else ''}.png"; bpy.ops.render.render(write_still=True); print('PRONTO', r.filepath)
