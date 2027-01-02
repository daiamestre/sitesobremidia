"""F-534: comprimidos e porcentagens 3D que flutuam no Farma Ofertas.
blender -b --factory-startup -P pecas.py -- <saida> <peca> 1 <amostras>   (uma imagem quadrada transparente por peça)"""
import os
AQUI = os.path.dirname(os.path.abspath(__file__))
exec(open(f'{AQUI}/cena.py', encoding='utf8').read().split("if MODO in('palco','topo'):")[0])
r.resolution_x = r.resolution_y = 560
k = bpy.data.cameras.new('c'); k.lens = 62; cam = bpy.data.objects.new('c', k); sc.collection.objects.link(cam); cam.location = (0, -5.9, 0); cam.rotation_euler = (math.pi / 2, 0, 0); sc.camera = cam
mundo('#ffffff', .16)
BR = '#f6f7fa'; COR = {'vermelha': '#e0101c', 'azul': '#0a4fe0', 'verde': '#00a04e', 'amarela': '#ffc400'}
eixo = bpy.data.objects.new('eixo', None); sc.collection.objects.link(eixo)
def junta(*os_):
    for o in os_: o.parent = eixo
if MODO.startswith('capsula'):
    R, L = .62, .72; m1 = mat(COR[MODO.split('-')[1]], .22, 0, .35, .22); m2 = mat(BR, .2, 0, .4, .1)
    junta(torno(arco(0, -L, R, -90, 0) + [(R, .06)], m1, n=128), torno([(R * .955, -.1), (R * .955, .0)] + arco(0, L, R * .955, 0, 90), m2, n=128))
    eixo.rotation_euler = (math.radians(28), math.radians(48), 0)
elif MODO == 'comprimido':
    R = 1.02; p = [(0, -.34), (.5, -.325), (.8, -.27)] + arco(R - .12, -.14, .12, -60, 0, 6) + arco(R - .12, .14, .12, 0, 60, 6) + [(.8, .27), (.5, .325), (0, .34)]
    o = torno(p, mat(BR, .38, 0, .35, .04), n=160)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .35)); q = bpy.context.object; q.scale = (3, .26, .26); q.rotation_euler = (math.radians(45), 0, 0); q.hide_render = True
    b = o.modifiers.new('sulco', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = q; b.solver = 'EXACT'; junta(o, q)
    eixo.rotation_euler = (math.radians(52), math.radians(22), math.radians(20))
else:
    f = bpy.data.curves.new('p', 'FONT'); f.body = '%'; f.font = bpy.data.fonts.load(f'{AQUI}/../../../../public/studio/fontes/Poppins-ExtraBold.ttf')
    f.size = 3.5; f.extrude = .24; f.bevel_depth = .028; f.bevel_resolution = 8; f.align_x = 'CENTER'; f.align_y = 'CENTER'
    f.materials.append(mat('#0a45d8' if 'azul' in MODO else '#ffc800', .2, .1, .4, .3)); o = bpy.data.objects.new('p', f); sc.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); junta(o)
    eixo.rotation_euler = (math.radians(-10), math.radians(14), math.radians(-24))
luz((-4, -5, 6), (0, 0, 0), 420, 3, 3); luz((5, -4, 2), (0, 0, 0), 150, 1, 5); luz((0, -6, -5), (0, 0, 0), 70, 6, 1.5, '#9fd2ff'); luz((0, 5, 5), (0, 0, 0), 320, 6, 2)
r.filepath = f'{D}/{MODO}.png'; bpy.ops.render.render(write_still=True)
