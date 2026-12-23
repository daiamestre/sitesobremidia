# SOBRE MÍDIA STUDIO — F-461 (dono): depois que a logo BATE, a parede estoura PARA A FRENTE da logo: pedaços grossos de
# concreto 3D (mesmo material da parede-explodindo) saem do ponto da batida, se espalham pela tela toda ao redor da logo e os
# MAIORES vêm na direção da câmera, passando POR CIMA da logo, girando, com desfoque de movimento e a luz laranja do fogo.
# Fica na FRENTE da logo (camada de cima), transparente (PNG RGBA -> MP4 empilhado, mistura 'alfa').
# Rodar:  blender -b -P scripts/studio/efeitos/concreto-voando.py -- <pasta-de-saida> [quadros]
import bpy, bmesh, math, random, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAIDA = argv[0] if argv else '//parede'
QUADROS = int(argv[1]) if len(argv) > 1 else 36  # 1,2 s a 30 qps
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.resolution_x, cena.render.resolution_y = 1280, 720
cena.render.fps = 30
cena.frame_start, cena.frame_end = 1, QUADROS
cena.render.film_transparent = True
cena.render.image_settings.file_format = 'PNG'
cena.render.image_settings.color_mode = 'RGBA'
cena.render.engine = 'CYCLES'
cena.cycles.device = 'CPU'
cena.cycles.samples = 24
cena.cycles.use_denoising = True
cena.render.use_motion_blur = True
cena.render.motion_blur_shutter = 0.5
try:
    cena.view_settings.view_transform = 'AgX'
    cena.view_settings.look = 'AgX - Punchy'
except Exception:
    pass

# ---------- câmera: de frente para a parede ----------
cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 28
cam = bpy.data.objects.new('cam', cam_d); cena.collection.objects.link(cam); cena.camera = cam
cam.location = (0, -9.0, 0); cam.rotation_euler = (math.radians(90), 0, 0)

# ---------- material de concreto (cinza escuro, poros, manchas, relevo) ----------
def concreto():
    m = bpy.data.materials.new('concreto'); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    bsdf = n['Principled BSDF']
    tc = n.new('ShaderNodeTexCoord')
    ru = n.new('ShaderNodeTexNoise'); ru.inputs['Scale'].default_value = 3.0; ru.inputs['Detail'].default_value = 12
    po = n.new('ShaderNodeTexVoronoi'); po.inputs['Scale'].default_value = 60
    mapa = n.new('ShaderNodeValToRGB')
    mapa.color_ramp.elements[0].position = 0.35; mapa.color_ramp.elements[0].color = (0.035, 0.033, 0.032, 1)
    mapa.color_ramp.elements[1].position = 0.75; mapa.color_ramp.elements[1].color = (0.16, 0.15, 0.14, 1)
    l.new(tc.outputs['Object'], ru.inputs['Vector']); l.new(tc.outputs['Object'], po.inputs['Vector'])
    l.new(ru.outputs['Fac'], mapa.inputs['Fac'])
    poro = n.new('ShaderNodeMath'); poro.operation = 'LESS_THAN'; poro.inputs[1].default_value = 0.08
    l.new(po.outputs['Distance'], poro.inputs[0])
    escurece = n.new('ShaderNodeMix'); escurece.data_type = 'RGBA'; escurece.blend_type = 'MULTIPLY'
    escurece.inputs[7].default_value = (0.25, 0.25, 0.25, 1)
    l.new(poro.outputs[0], escurece.inputs[0]); l.new(mapa.outputs['Color'], escurece.inputs[6])
    l.new(escurece.outputs[2], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.95
    rel = n.new('ShaderNodeBump'); rel.inputs['Strength'].default_value = 0.7
    soma = n.new('ShaderNodeMath'); soma.operation = 'ADD'
    l.new(ru.outputs['Fac'], soma.inputs[0]); l.new(po.outputs['Distance'], soma.inputs[1])
    l.new(soma.outputs[0], rel.inputs['Height']); l.new(rel.outputs['Normal'], bsdf.inputs['Normal'])
    return m
MAT = concreto()

# ---------- o trecho da parede que estoura (Voronoi cortado por planos), mais miúdo no centro ----------
LARG, ALT, ESP = 7.0, 5.0, 1.0
def caixa():
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * LARG, v.co.y * ESP, v.co.z * ALT))
    return bm
def quebrar(sementes, chanfro):
    obs = []
    for i, s in enumerate(sementes):
        bm = caixa()
        for j, o in enumerate(sementes):
            if i == j: continue
            nrm = (o - s).normalized(); meio = (o + s) / 2
            geo = bm.verts[:] + bm.edges[:] + bm.faces[:]
            res = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=meio, plane_no=nrm, clear_outer=True)
            if not bm.verts: break
            borda = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
            if borda: bmesh.ops.edgenet_fill(bm, edges=borda)
        if len(bm.verts) < 4: bm.free(); continue
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=False)
        for v in bm.verts: v.co += Vector((random.uniform(-.05, .05), random.uniform(-.05, .05), random.uniform(-.05, .05)))
        centro = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
        for v in bm.verts: v.co -= centro
        me = bpy.data.meshes.new(f'p{len(obs)}'); bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new(me.name, me); ob.location = centro
        me.materials.append(MAT); cena.collection.objects.link(ob)
        bv = ob.modifiers.new('chanfro', 'BEVEL'); bv.width = chanfro; bv.segments = 1
        obs.append(ob)
    return obs
sementes = []
for i in range(46):
    r = (random.random() ** 1.3) * 3.4; a = random.random() * math.tau
    sementes.append(Vector((math.cos(a) * r, 0, math.sin(a) * r * 0.75)))
pedacos = quebrar(sementes, 0.02)

# ---------- o voo: tudo sai do ponto da batida em direção à câmera e se espalha ao redor da logo ----------
CAM_Y = -9.0
for ob in pedacos:
    p0 = ob.location.copy(); tam = max(ob.dimensions)
    lado = Vector((p0.x, 0, p0.z)); d = lado.length
    dirl = lado.normalized() if d > 0.05 else Vector((random.uniform(-1, 1), 0, random.uniform(-1, 1))).normalized()
    grande = tam > 1.15
    # os GRANDES vêm quase reto na câmera (passam por cima da logo); os outros abrem em leque pela tela toda
    abre = random.uniform(0.8, 2.0) if grande else random.uniform(2.5, 6.0)
    vem = random.uniform(6.5, 9.5) if grande else random.uniform(4, 8)
    vel = dirl * abre + Vector((0, -vem, random.uniform(0.5, 2.5)))
    giro = Vector((random.uniform(-7, 7), random.uniform(-7, 7), random.uniform(-7, 7)))
    nasce = random.randint(1, 3)
    for f in range(1, QUADROS + 1):
        t = 0.03 + max(0, f - nasce) / 30.0
        ob.location = p0 + vel * t + Vector((0, 0, -9.8 * 0.5 * t * t))
        ob.rotation_euler = (giro.x * t, giro.y * t, giro.z * t)
        some = f < nasce or ob.location.y < CAM_Y + 0.6
        ob.hide_render = some
        ob.keyframe_insert('location', frame=f); ob.keyframe_insert('rotation_euler', frame=f); ob.keyframe_insert('hide_render', frame=f)

# ---------- cascalho miúdo: muito mais rápido, enche a tela ----------
base = bpy.data.meshes.new('cascalho'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.5)
for v in bm.verts: v.co = Vector((v.co.x * random.uniform(.6, 1.3), v.co.y * random.uniform(.6, 1.3), v.co.z * random.uniform(.6, 1.3)))
bm.to_mesh(base); bm.free(); base.materials.append(MAT)
for i in range(140):
    ob = bpy.data.objects.new(f'c{i}', base); cena.collection.objects.link(ob)
    s = random.uniform(0.06, 0.28); ob.scale = (s, s * random.uniform(.6, 1.2), s * random.uniform(.6, 1.2))
    a = random.random() * math.tau; p0 = Vector((math.cos(a) * random.uniform(0, 1.5), 0.2, math.sin(a) * random.uniform(0, 1.1)))
    vel = Vector((math.cos(a), 0, math.sin(a))) * random.uniform(4, 10) + Vector((0, -random.uniform(4, 11), random.uniform(0, 2)))
    giro = Vector((random.uniform(-12, 12), random.uniform(-12, 12), random.uniform(-12, 12)))
    nasce = random.randint(1, 4)
    for f in range(1, QUADROS + 1):
        t = 0.02 + max(0, f - nasce) / 30.0
        ob.location = p0 + vel * t + Vector((0, 0, -9.8 * 0.5 * t * t))
        ob.rotation_euler = (giro.x * t, giro.y * t, giro.z * t)
        ob.hide_render = f < nasce or ob.location.y < CAM_Y + 0.4
        ob.keyframe_insert('location', frame=f); ob.keyframe_insert('rotation_euler', frame=f); ob.keyframe_insert('hide_render', frame=f)

# ---------- luz: fogo laranja forte atrás/no meio (contorno quente nos pedaços) + frente fria fraca ----------
fogo_d = bpy.data.lights.new('fogo', 'POINT'); fogo_d.color = (1.0, 0.4, 0.08); fogo_d.shadow_soft_size = 1.0
fogo = bpy.data.objects.new('fogo', fogo_d); fogo.location = (0, 2.2, 0); cena.collection.objects.link(fogo)
for f, e in [(1, 9000), (6, 6000), (16, 2500), (QUADROS, 800)]:
    fogo_d.energy = e; fogo_d.keyframe_insert('energy', frame=f)
meio_d = bpy.data.lights.new('meio', 'POINT'); meio_d.color = (0.78, 0.8, 0.84); meio_d.shadow_soft_size = 2.0
meio = bpy.data.objects.new('meio', meio_d); meio.location = (0, -4.0, 0); cena.collection.objects.link(meio)
for f, e in [(1, 700), (8, 500), (QUADROS, 250)]:
    meio_d.energy = e; meio_d.keyframe_insert('energy', frame=f)
sol_d = bpy.data.lights.new('sol', 'SUN'); sol_d.energy = 2.5; sol_d.color = (0.85, 0.88, 1.0)
sol = bpy.data.objects.new('sol', sol_d); sol.rotation_euler = (math.radians(60), math.radians(-25), 0); cena.collection.objects.link(sol)
mundo = bpy.data.worlds.new('mundo'); cena.world = mundo; mundo.use_nodes = True
mundo.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.06

cena.render.filepath = SAIDA.rstrip('/\\') + '/q_'
bpy.ops.render.render(animation=True)
