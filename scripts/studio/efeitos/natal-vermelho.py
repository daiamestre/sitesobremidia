# SOBRE MÍDIA STUDIO — F-463 (dono): peças 3D do modelo de vídeo "Natal vermelho", todas feitas aqui no Blender (nada baixado).
#   fundo-v / fundo-h : enfeites desfocados dos cantos (pinheiro, bolas, estrelas douradas) em PNG transparente
#   placa             : placa de preço vinho com moldura dourada chanfrada e guirlanda de Natal atrás (PNG transparente)
#   estouro           : estouro de estrelas e papel picado dourado (quadros PNG transparentes, 1,3 s a 30 qps)
# Rodar:  blender -b -P scripts/studio/efeitos/natal-vermelho.py -- <modo> <saida>
import bpy, bmesh, math, random, sys
from mathutils import Vector, Euler, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
MODO, SAIDA = argv[0], argv[1]
AMOSTRAS = int(argv[2]) if len(argv) > 2 else (24 if MODO == 'estouro' else 96)
random.seed(24)
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.fps = 30
cena.render.resolution_x, cena.render.resolution_y = {'fundo-v': (1080, 1920), 'fundo-h': (1920, 1080), 'placa': (1200, 1200), 'estouro': (1000, 1000)}[MODO]
cena.render.film_transparent = True
cena.render.image_settings.file_format = 'PNG'
cena.render.image_settings.color_mode = 'RGBA'
cena.render.engine = 'CYCLES'
cena.cycles.device = 'CPU'
cena.cycles.samples = AMOSTRAS
cena.cycles.use_denoising = True
cena.view_settings.view_transform = 'Filmic' if 'Filmic' in [v.identifier for v in type(cena.view_settings).bl_rna.properties['view_transform'].enum_items] else 'Standard'
try: cena.view_settings.look = 'High Contrast'
except Exception: pass

cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 50
cam = bpy.data.objects.new('cam', cam_d); cena.collection.objects.link(cam); cena.camera = cam
cam.location = (0, -10, 0); cam.rotation_euler = (math.radians(90), 0, 0)

# ambiente em faixas claras e escuras: é o que dá brilho de verdade no dourado e nas bolas
w = bpy.data.worlds.new('w'); cena.world = w; w.use_nodes = True
n, l = w.node_tree.nodes, w.node_tree.links
tc = n.new('ShaderNodeTexCoord'); wv = n.new('ShaderNodeTexWave'); wv.bands_direction = 'Z'
wv.inputs['Scale'].default_value = 0.75; wv.inputs['Distortion'].default_value = 3
rp = n.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = 0.35; rp.color_ramp.elements[0].color = (0.10, 0.03, 0.02, 1)
rp.color_ramp.elements[1].position = 0.8; rp.color_ramp.elements[1].color = (1.5, 1.25, 0.95, 1)
l.new(tc.outputs['Generated'], wv.inputs['Vector']); l.new(wv.outputs['Fac'], rp.inputs['Fac']); l.new(rp.outputs['Color'], n['Background'].inputs['Color'])
n['Background'].inputs['Strength'].default_value = 0.7

def luz(x, y, z, forca, tam, cor=(1, .93, .82)):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = forca; d.size = tam; d.color = cor
    o = bpy.data.objects.new('l', d); cena.collection.objects.link(o); o.location = (x, y, z)
    o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()
luz(-5, -7, 6, 900, 3); luz(6, -6, 2, 350, 4, (1, .8, .6)); luz(0, -4, -7, 160, 4, (1, .5, .4))

def mat(nome, cor, metal=0.0, rug=0.4, emis=0.0, verniz=0.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = verniz
    if emis: b.inputs['Emission Color'].default_value = (*cor, 1); b.inputs['Emission Strength'].default_value = emis
    return m
OURO = mat('ouro', (1.0, 0.62, 0.16), 1, 0.2)
OURO2 = mat('ouro2', (1.0, 0.80, 0.42), 1, 0.3)
ROSE = mat('rose', (0.95, 0.62, 0.40), 1, 0.26)
VERM = mat('verm', (0.62, 0.004, 0.012), 0.35, 0.14, verniz=1)
PRATA = mat('prata', (0.92, 0.90, 0.88), 1, 0.16)
VERDE = [mat('v1', (0.022, 0.115, 0.028), 0, 0.5), mat('v2', (0.045, 0.19, 0.045), 0, 0.5), mat('v3', (0.012, 0.075, 0.022), 0, 0.55)]
LUZQ = mat('luzq', (1.0, 0.72, 0.3), 0, 0.5, 9)

def malha(nome, bm, m, liso=False):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); me.materials.append(m)
    if liso:
        for p in me.polygons: p.use_smooth = True
    return me
def por(me, loc, rot=(0, 0, 0), esc=1.0):
    o = bpy.data.objects.new(me.name, me); cena.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = (esc,) * 3 if isinstance(esc, (int, float)) else esc
    return o

def estrela(m, fundo=0.16, dentro=0.45):
    """estrela gordinha de 5 pontas, facetada, de frente para a câmera (plano XZ)"""
    bm = bmesh.new(); f = bm.verts.new((0, -fundo, 0)); t = bm.verts.new((0, fundo, 0)); v = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5; r = 0.5 if i % 2 == 0 else 0.5 * dentro
        v.append(bm.verts.new((r * math.cos(a), 0, r * math.sin(a))))
    for i in range(10): bm.faces.new((f, v[i], v[(i + 1) % 10])); bm.faces.new((t, v[(i + 1) % 10], v[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return malha('estrela', bm, m)
def bola(m, r=0.5):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=r); return malha('bola', bm, m, True)
def ramo(m, comp=1.0, n_ag=330, ag=0.26, semente=0):
    """raminho de pinheiro: caule ao longo de +X cheio de agulhas"""
    rnd = random.Random(semente); bm = bmesh.new()
    for i in range(n_ag):
        u = rnd.random(); x = comp * u; a = rnd.uniform(0, 2 * math.pi); incl = rnd.uniform(0.55, 1.0)
        d = Vector((math.cos(incl), math.sin(incl) * math.cos(a), math.sin(incl) * math.sin(a)))
        c = ag * rnd.uniform(0.75, 1.1) * (1.0 - 0.45 * u ** 3); base = Vector((x, 0, 0)); lado = d.cross(Vector((0.3, 0.5, 0.8))).normalized() * 0.0085; cima = d.cross(lado).normalized() * 0.0085
        p = [bm.verts.new(base + lado), bm.verts.new(base - lado * .5 + cima), bm.verts.new(base - lado * .5 - cima)]
        q = [bm.verts.new(base + d * c * .8 + lado * .7), bm.verts.new(base + d * c * .8 - lado * .35 + cima * .7), bm.verts.new(base + d * c * .8 - lado * .35 - cima * .7)]
        pt = bm.verts.new(base + d * c)
        for k in range(3):
            j = (k + 1) % 3; bm.faces.new((p[k], p[j], q[j], q[k])); bm.faces.new((q[k], q[j], pt))
    return malha('ramo', bm, m, True)

EST, EST2, ESTR, BV, BO, BP = estrela(OURO), estrela(OURO2), estrela(ROSE), bola(VERM), bola(OURO), bola(PRATA)
RAMOS = [ramo(VERDE[i % 3], semente=i) for i in range(6)]
R = random.uniform

def bola_listrada():
    m = mat('lista', (0.9, 0.88, 0.86), 0.7, 0.2, verniz=1); nn, ll = m.node_tree.nodes, m.node_tree.links
    t = nn.new('ShaderNodeTexCoord'); wv = nn.new('ShaderNodeTexWave'); wv.bands_direction = 'Z'; wv.inputs['Scale'].default_value = 2.2
    r = nn.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; r.color_ramp.elements[1].position = 0.5
    r.color_ramp.elements[0].color = (0.92, 0.9, 0.88, 1); r.color_ramp.elements[1].color = (0.6, 0.006, 0.015, 1)
    ll.new(t.outputs['Object'], wv.inputs['Vector']); ll.new(wv.outputs['Fac'], r.inputs['Fac']); ll.new(r.outputs['Color'], nn['Principled BSDF'].inputs['Base Color'])
    return bola(m)
def pendurada(me, x, y, z, e):
    por(me, (x, y, z), (R(-.3, .3), R(-.3, .3), 0), e)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.09, radius2=0.09, depth=0.12); por(malha('tampa', bm, OURO, False), (x, y, z + e * 0.54), (0, 0, 0), e)
def tufo(cx, cz, dx, dz, q, esp, tam=1.5, y0=0.0):
    """ramos saindo do canto na direção (dx,dz)"""
    ang = math.atan2(dz, dx)
    for i in range(q):
        a = ang + R(-1, 1) * esp
        por(random.choice(RAMOS), (cx + R(-.35, .35), y0 + R(-.5, .5), cz + R(-.35, .35)), Euler((R(0, 6.28), -a, R(-.35, .35)), 'XYZ'), tam * R(.75, 1.15))

if MODO.startswith('fundo'):
    X, Z = (2.03, 3.6) if MODO == 'fundo-v' else (3.6, 2.03)
    cam_d.dof.use_dof = True; cam_d.dof.focus_distance = 13.5; cam_d.dof.aperture_fstop = 0.26
    k = 1.0 if MODO == 'fundo-v' else 0.95
    listr = bola_listrada()
    # cantos de cima
    tufo(-X - .35, Z + .3, 1, -.75, 15, .75, 1.75 * k); tufo(X + .35, Z + .3, -1, -.8, 17, .75, 1.85 * k)
    tufo(-X * .45, Z + .5, .3, -1, 7, .8, 1.25 * k); tufo(X * .35, Z + .5, -.2, -1, 7, .8, 1.3 * k)
    for x, y, z, e, r in [(-X + .52, -1.1, Z - .74, 1.35, .3), (-X + 1.28, -.7, Z - .42, .72, -.4), (-X + .26, -.6, Z - 1.62, .66, .5), (X - .55, -1.2, Z - .95, 1.45, -.25), (X - 1.38, -.7, Z - .5, .62, .3), (X - .3, -.6, Z - 1.95, .62, .1)]:
        por(random.choice([EST, EST, EST2]), (x, y, z), (R(-.3, .3), r, R(-.4, .4)), e * k)
    pendurada(BV, X * .2, -.9, Z - .62, .8 * k); pendurada(BO, -X * .2, -.6, Z - .3, .46 * k)
    # canto de baixo à direita (e um pouco no meio e à esquerda)
    tufo(X + .4, -Z - .35, -1, .75, 17, .75, 1.85 * k); tufo(X * .2, -Z - .6, 0, 1, 7, .9, 1.25 * k); tufo(-X - .4, -Z - .4, 1, .5, 9, .7, .95 * k)
    pendurada(listr, X - .62, -1.2, -Z + .82, 1.3 * k); pendurada(BP, X - 1.5, -.8, -Z + .45, .72 * k); pendurada(BV, X - .15, -.8, -Z + 1.72, .66 * k)
    por(EST, (-X + .4, -.9, -Z + .5), (.1, .3, .2), 1.25 * k); por(EST2, (X - 2.2, -.7, -Z + .25), (.1, -.3, .2), .4 * k)
    for i in range(26):  # luzinhas acesas entre os ramos: viram bolinhas de luz com o desfoque
        lx, lz = random.choice([(-X + R(-.1, .9), Z - R(0, .9)), (X - R(-.1, .9), Z - R(0, 1.1)), (X - R(-.1, 1.2), -Z + R(0, .9))]); por(bola(LUZQ), (lx, R(-.6, .1), lz), (0, 0, 0), .05)
    cena.render.filepath = SAIDA; bpy.ops.render.render(write_still=True)

elif MODO == 'placa':
    cam_d.lens = 60  # vê ±3,0
    # guirlanda atrás
    RG = 2.22
    for i in range(150):
        a = 2 * math.pi * i / 150 + R(-.04, .04); rr = RG + R(-.2, .2)
        tang = a + math.pi / 2 + R(-.75, .75)
        por(random.choice(RAMOS), (rr * math.cos(a), .75 + R(-.3, .3), rr * math.sin(a)), Euler((R(0, 6.28), -tang, R(-.4, .4)), 'XYZ'), R(.62, .85))
    for i in range(20):
        a = 2 * math.pi * i / 20 + R(-.08, .08); rr = RG + R(-.22, .26)
        me = [BO, BV, BO, EST2, BV][i % 5]; e = R(.24, .34) * (1.45 if me is EST2 else 1)
        por(me, (rr * math.cos(a), .32, rr * math.sin(a)), (R(-.3, .3), R(-.5, .5), R(-.3, .3)), e)
    for i in range(60):
        a = R(0, 6.28); rr = RG + R(-.35, .35); por(bola(LUZQ), (rr * math.cos(a), .32 + R(-.1, .2), rr * math.sin(a)), (0, 0, 0), .035)
    # placa com cantos recortados (bilhete)
    def bilhete(L, A, rec):
        pts = []; q = 14
        for sx, sz, a0 in [(1, 1, -math.pi / 2), (-1, 1, 0), (-1, -1, math.pi / 2), (1, -1, math.pi)]:
            for i in range(q + 1):
                a = a0 - (math.pi / 2) * i / q
                pts.append((sx * L + rec * math.cos(a), sz * A + rec * math.sin(a)))
        return pts
    def chapa(L, A, rec, y0, y1, m, bis):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y1, z)) for x, z in bilhete(L, A, rec)])
        ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, y0 - y1, 0))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = por(malha('chapa', bm, m, False), (0, 0, 0))
        b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = 5; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); return o
    ZP = -.12
    vinho = mat('vinho', (0.20, 0.003, 0.012), 0.25, 0.33, verniz=.5)
    nn, ll = vinho.node_tree.nodes, vinho.node_tree.links
    t = nn.new('ShaderNodeTexCoord'); g = nn.new('ShaderNodeTexGradient'); mp = nn.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, math.radians(90), 0); mp.inputs['Scale'].default_value = (.33, .33, .33); mp.inputs['Location'].default_value = (.5, 0, 0)
    r = nn.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (0.20, 0.002, 0.012, 1); r.color_ramp.elements[1].color = (0.045, 0.0004, 0.004, 1)
    ll.new(t.outputs['Object'], mp.inputs['Vector']); ll.new(mp.outputs['Vector'], g.inputs['Vector']); ll.new(g.outputs['Fac'], r.inputs['Fac']); ll.new(r.outputs['Color'], nn['Principled BSDF'].inputs['Base Color'])
    fora = chapa(2.52, 1.46, .42, -.30, .1, ROSE, .09); furo = chapa(2.28, 1.22, .42, -.9, .5, ROSE, .0001)
    fora.location.z = furo.location.z = ZP; furo.hide_render = True
    bo = fora.modifiers.new('furo', 'BOOLEAN'); bo.object = furo; bo.operation = 'DIFFERENCE'; bo.solver = 'EXACT'; fora.modifiers.move(1, 0)
    miolo = chapa(2.36, 1.30, .42, -.10, .1, vinho, .02); miolo.location.z = ZP
    fio = chapa(2.17, 1.11, .42, -.125, -.05, OURO2, .01); fiof = chapa(2.135, 1.075, .42, -.9, .5, OURO2, .0001); fio.location.z = fiof.location.z = ZP; fiof.hide_render = True
    b2 = fio.modifiers.new('furo', 'BOOLEAN'); b2.object = fiof; b2.operation = 'DIFFERENCE'; b2.solver = 'EXACT'; fio.modifiers.move(1, 0)
    # enfeite de cima: três estrelas e bolas
    for x, z, e, r in [(0, 1.66, .95, 0), (-.72, 1.55, .6, .3), (.72, 1.55, .6, -.3)]: por(EST, (x, -.42, z + ZP), (.05, r, 0), e)
    cena.render.filepath = SAIDA; bpy.ops.render.render(write_still=True)

else:  # estouro
    QUADROS = 39; cena.frame_start, cena.frame_end = 1, QUADROS
    cena.render.use_motion_blur = True; cena.render.motion_blur_shutter = 0.45
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5); papel = malha('papel', bm, OURO2)
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=20, radius=0.4); disco = malha('disco', bm, OURO)
    N = 330
    for i in range(N):
        a = R(0, 2 * math.pi); alc = 5.2 * math.sqrt(R(.02, 1)); frente = R(0, 1) ** 2.2 * 5.5
        d = Vector((math.cos(a) * alc, -frente, math.sin(a) * alc))
        tipo = random.random(); me = random.choice([EST, EST, EST2, ESTR]) if tipo < .62 else (papel if tipo < .82 else disco)
        tam = (R(.12, .34) if tipo < .62 else R(.05, .12)) * (1 if i > 14 else 1.6)
        o = por(me, (0, 0, 0)); r0 = Vector((R(-.7, .7), R(0, 6.28), R(-.7, .7))) if tipo < .62 else Vector((R(0, 6), R(0, 6), R(0, 6))); gi = Vector((R(-5, 5), R(-7, 7), R(-5, 5)))
        vida = R(.62, 1.25); atraso = R(0, .07)
        for q in range(1, QUADROS + 2):
            s = max(0, (q - 1) / 30 - atraso); k = 1 - math.exp(-5.2 * s)
            o.location = d * k + Vector((0, 0, -1.1 * s * s)); o.rotation_euler = Euler(r0 + gi * s * .8)
            some = min(1, max(0, (vida - s) / .35)); e = tam * min(1, s / .05) * some; o.scale = (e, e, e)
            for c in ('location', 'rotation_euler', 'scale'): o.keyframe_insert(c, frame=q)
    cena.render.filepath = SAIDA + '/q####'; bpy.ops.render.render(animation=True)
