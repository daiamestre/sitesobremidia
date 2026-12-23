# F-459 (dono: "efeitos de fogo ... ultra realista e em 3D, no nível do concorrente ou até melhor").
# Simulação de verdade (Mantaflow) no Blender: um anel de fogo + fumaça que explode para fora em volta da logo,
# a fumaça cinza enrolando e as chamas laranja nas bordas. Sai com transparência real (PNG RGBA).
# Uso: blender -b -P fogo-3d-anel.py -- <pasta_saida> [quadros=45] [resolucao_sim=96] [motor=cycles|eevee]
import bpy, sys, math, os

arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAIDA = arg[0] if arg else os.path.abspath('fogo3d')
QUADROS = int(arg[1]) if len(arg) > 1 else 45
RES = int(arg[2]) if len(arg) > 2 else 96
MOTOR = arg[3] if len(arg) > 3 else 'cycles'
os.makedirs(SAIDA, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.frame_start, cena.frame_end = 1, QUADROS
cena.render.fps = 30
cena.render.resolution_x, cena.render.resolution_y = 1280, 720
cena.render.film_transparent = True
cena.render.image_settings.file_format = 'PNG'
cena.render.image_settings.color_mode = 'RGBA'
cena.render.filepath = os.path.join(SAIDA, 'q_')
cena.use_gravity = False
if MOTOR == 'eevee':
    for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            cena.render.engine = nome; break
        except TypeError:
            pass
    try:
        cena.eevee.volumetric_tile_size = '2'; cena.eevee.volumetric_samples = 96
    except Exception:
        pass
else:
    cena.render.engine = 'CYCLES'
    cena.cycles.samples = 12
    cena.cycles.use_denoising = True
    cena.cycles.volume_step_rate = 4.0
    try:
        cena.cycles.device = 'GPU'
    except Exception:
        pass
try:
    cena.view_settings.view_transform = 'AgX'; cena.view_settings.look = 'AgX - Punchy'
except Exception:
    pass

# ---------- câmera de frente ----------
cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 35
cam = bpy.data.objects.new('cam', cam_d); cena.collection.objects.link(cam)
cam.location = (0, -7.5, 0); cam.rotation_euler = (math.radians(90), 0, 0); cena.camera = cam

# ---------- de onde sai o fogo: um anel virado para a câmera ----------
bpy.ops.mesh.primitive_torus_add(major_radius=0.9, minor_radius=0.28, major_segments=48, minor_segments=12,
                                 location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
anel = bpy.context.active_object; anel.name = 'anel'
fl = anel.modifiers.new('Fluid', 'FLUID'); fl.fluid_type = 'FLOW'
fs = fl.flow_settings
fs.flow_type = 'BOTH'; fs.flow_behavior = 'INFLOW'; fs.flow_source = 'MESH'
fs.surface_distance = 0.35; fs.fuel_amount = 1.6; fs.temperature = 2.0; fs.density = 1.0
fs.smoke_color = (0.17, 0.155, 0.145)
fs.use_initial_velocity = True; fs.velocity_normal = 3.6; fs.velocity_factor = 1.0
# o fogo só sai no estouro (quadros 1–6), depois a nuvem se espalha sozinha
for f, liga in [(1, True), (12, True), (13, False)]:
    fs.use_inflow = liga; fs.keyframe_insert('use_inflow', frame=f)
anel.hide_render = True
# empurrão para fora a partir do centro: a nuvem abre em círculo redondo (como uma onda de choque)
bpy.ops.object.effector_add(type='FORCE', location=(0, 0, 0))
empurra = bpy.context.active_object; empurra.field.shape = 'POINT'
empurra.field.use_max_distance = True; empurra.field.distance_max = 4.5
for f, v in [(1, 10), (8, 4.5), (18, 1.2), (QUADROS, 0)]:
    empurra.field.strength = v; empurra.field.keyframe_insert('strength', frame=f)

# ---------- domínio da simulação ----------
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
dom = bpy.context.active_object; dom.name = 'dominio'; dom.scale = (11.0, 4.0, 8.0)
md = dom.modifiers.new('Fluid', 'FLUID'); md.fluid_type = 'DOMAIN'
ds = md.domain_settings
ds.domain_type = 'GAS'; ds.resolution_max = RES
ds.cache_type = 'ALL'; ds.cache_directory = os.path.join(SAIDA, 'cache')
ds.cache_frame_start, ds.cache_frame_end = 1, QUADROS
ds.alpha = 0.15; ds.beta = 0.7             # fumaça quase não sobe; o calor puxa um pouco para cima
ds.vorticity = 0.35                        # redemoinhos da fumaça
ds.burning_rate = 0.45; ds.flame_smoke = 1.4; ds.flame_vorticity = 0.6
ds.flame_max_temp = 3.2; ds.flame_ignition = 1.25
ds.dissolve_speed = 160; ds.use_dissolve_smoke = True; ds.use_dissolve_smoke_log = True
ds.use_adaptive_domain = False
ds.use_noise = True; ds.noise_scale = 2; ds.noise_strength = 1.1

# material: fumaça cinza densa + chama com corpo negro (laranja realista)
mat = bpy.data.materials.new('fogo_fumaca'); mat.use_nodes = True
nt = mat.node_tree; nt.nodes.clear()
saida = nt.nodes.new('ShaderNodeOutputMaterial')
vol = nt.nodes.new('ShaderNodeVolumePrincipled')
vol.inputs["Color"].default_value = (0.17, 0.155, 0.145, 1)
vol.inputs['Density'].default_value = 9.0
vol.inputs['Blackbody Intensity'].default_value = 1.0
vol.inputs['Blackbody Tint'].default_value = (1.0, 0.62, 0.32, 1)
try:
    vol.inputs['Temperature'].default_value = 1250
except Exception:
    pass
dens = nt.nodes.new('ShaderNodeAttribute'); dens.attribute_name = 'density'
chama = nt.nodes.new('ShaderNodeAttribute'); chama.attribute_name = 'flame'
forca = nt.nodes.new('ShaderNodeMath'); forca.operation = 'MULTIPLY'; forca.inputs[1].default_value = 1.7
nt.links.new(dens.outputs['Fac'], vol.inputs['Density'])
nt.links.new(chama.outputs['Fac'], forca.inputs[0])
nt.links.new(forca.outputs[0], vol.inputs['Blackbody Intensity'])
dm = nt.nodes.new('ShaderNodeMath'); dm.operation = 'MULTIPLY'; dm.inputs[1].default_value = 9.0
nt.links.new(dens.outputs['Fac'], dm.inputs[0]); nt.links.new(dm.outputs[0], vol.inputs['Density'])
nt.links.new(vol.outputs['Volume'], saida.inputs['Volume'])
dom.data.materials.append(mat)

# ---------- luz: fumaça iluminada pelo próprio fogo + luz fria de cima ----------
sol_d = bpy.data.lights.new('sol', 'SUN'); sol_d.energy = 1.2; sol_d.color = (0.9, 0.92, 1.0)
sol = bpy.data.objects.new('sol', sol_d); sol.rotation_euler = (math.radians(50), math.radians(-30), 0)
cena.collection.objects.link(sol)
miolo_d = bpy.data.lights.new('miolo', 'POINT'); miolo_d.color = (1.0, 0.5, 0.15); miolo_d.shadow_soft_size = 1.0
miolo = bpy.data.objects.new('miolo', miolo_d); miolo.location = (0, 0.6, 0); cena.collection.objects.link(miolo)
for f, e in [(1, 900), (5, 1800), (18, 1400), (30, 600), (QUADROS, 150)]:
    miolo_d.energy = e; miolo_d.keyframe_insert('energy', frame=f)

# assa a simulação inteira antes de renderizar (no modo REPLAY o render em segundo plano não avança a fumaça)
bpy.context.view_layer.objects.active = dom; dom.select_set(True)
with bpy.context.temp_override(object=dom, active_object=dom, scene=cena):
    print('ASSAR', bpy.ops.fluid.bake_all())
bpy.ops.render.render(animation=True)
print('FEITO', SAIDA)
