# SOBRE MÍDIA STUDIO — F-458 (pedido do dono): PAREDE DE CONCRETO EXPLODINDO em 3D de verdade (Blender), como na referência:
# a parede escura enche a tela, explode no meio e os pedaços GROSSOS de concreto (faces quebradas, textura, poros) voam em
# direção à câmera, girando, com a luz laranja do fogo saindo do buraco. Sai com transparência real (PNG RGBA); o
# scripts/studio/efeitos/empilhar-alfa.sh vira o MP4 "empilhado" (cor em cima, opacidade embaixo) do modo 'alfa'.
# Rodar:  blender -b -P scripts/studio/efeitos/parede-explodindo.py -- <pasta-de-saida> [quadros]
import bpy, bmesh, math, random, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAIDA = argv[0] if argv else '//parede'
QUADROS = int(argv[1]) if len(argv) > 1 else 45  # 1,5 s a 30 qps
random.seed(7)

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

# ---------- a parede quebrada em pedaços (células de Voronoi, cortadas por planos) ----------
LARG, ALT, ESP = 13.0, 7.6, 1.1
def caixa():
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * LARG, v.co.y * ESP, v.co.z * ALT))
    return bm

# mais pedaços (menores) perto do ponto de impacto, pedaços grandes nas bordas
sementes = []
for i in range(70):
    r = (random.random() ** 1.6) * 6.5; a = random.random() * math.tau
    sementes.append(Vector((math.cos(a) * r * 1.1, 0, math.sin(a) * r * 0.75)))
pedacos = []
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
    # quebra o liso do corte: mexe um pouco os vértices (pedra lascada, não vidro)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=False)
    for v in bm.verts: v.co += Vector((random.uniform(-.06, .06), random.uniform(-.05, .05), random.uniform(-.06, .06)))
    centro = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    for v in bm.verts: v.co -= centro
    me = bpy.data.meshes.new(f'p{i}'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(f'p{i}', me); ob.location = centro
    me.materials.append(MAT); cena.collection.objects.link(ob)
    bv = ob.modifiers.new('chanfro', 'BEVEL'); bv.width = 0.025; bv.segments = 1
    pedacos.append(ob)

# ---------- o voo: explode do centro para a câmera, girando, com gravidade ----------
IMP = 4  # quadro do impacto
for ob in pedacos:
    p0 = ob.location.copy(); dist = Vector((p0.x, 0, p0.z)).length
    atraso = int(dist * 0.9)  # o centro solta primeiro, a onda corre para as bordas
    saida = Vector((p0.x, 0, p0.z)).normalized() if dist > 0.01 else Vector((0, 0, 1))
    vel = 0.42 * saida * random.uniform(5, 11) * (1.3 - min(dist, 6.5) / 13) + 0.42 * Vector((0, -random.uniform(7, 16) * (1.2 - dist / 9), random.uniform(1, 4)))
    giro = Vector((random.uniform(-4, 4), random.uniform(-4, 4), random.uniform(-4, 4)))
    for f in range(1, QUADROS + 1):
        t = max(0.0, (f - IMP - atraso) / 30.0)
        ob.location = p0 + vel * t + Vector((0, 0, -9.8 * 0.5 * t * t))
        ob.rotation_euler = (giro.x * t, giro.y * t, giro.z * t)
        ob.keyframe_insert('location', frame=f); ob.keyframe_insert('rotation_euler', frame=f)

# ---------- luz: o fogo laranja saindo do buraco + luz de cima fria ----------
fogo_d = bpy.data.lights.new('fogo', 'POINT'); fogo_d.color = (1.0, 0.42, 0.08); fogo_d.shadow_soft_size = 1.2
fogo = bpy.data.objects.new('fogo', fogo_d); fogo.location = (0, 1.4, 0); cena.collection.objects.link(fogo)
for f, e in [(1, 0), (IMP, 0), (IMP + 2, 9000), (IMP + 10, 3500), (QUADROS, 600)]:
    fogo_d.energy = e; fogo_d.keyframe_insert('energy', frame=f)
frente_d = bpy.data.lights.new('frente', 'POINT'); frente_d.color = (0.92, 0.9, 0.88)
frente = bpy.data.objects.new('frente', frente_d); frente.location = (0, -3.0, 0); cena.collection.objects.link(frente)
for f, e in [(1, 0), (IMP, 0), (IMP + 2, 600), (IMP + 12, 220), (QUADROS, 80)]:
    frente_d.energy = e; frente_d.keyframe_insert('energy', frame=f)
sol_d = bpy.data.lights.new('sol', 'SUN'); sol_d.energy = 4.0; sol_d.color = (0.85, 0.88, 1.0)
sol = bpy.data.objects.new('sol', sol_d); sol.rotation_euler = (math.radians(55), math.radians(-25), 0); cena.collection.objects.link(sol)
mundo = bpy.data.worlds.new('mundo'); cena.world = mundo; mundo.use_nodes = True
mundo.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.08

cena.render.filepath = SAIDA.rstrip('/\\') + '/q_'
bpy.ops.render.render(animation=True)
