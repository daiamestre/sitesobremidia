import bpy,bmesh,sys,math,numpy as np
from mathutils import Vector
D,MODO,ESC,AM=sys.argv[sys.argv.index('--')+1:][:4]; ESC=float(ESC)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
r=sc.render; r.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=int(AM); c.use_denoising=True; c.max_bounces=6
r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
S=66.85; X=lambda x:(x-428)/S; Z=lambda y:(642-y)/S
def lin(h):
    v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v]+[1]
def mat(h,rug=.25,metal=0,coat=.6,em=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(h);b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.05;b.inputs['Emission Color'].default_value=lin(h);b.inputs['Emission Strength'].default_value=em;return m
def add(me,m,loc=(0,0,0),rot=(0,0,0),liso=True):
    o=bpy.data.objects.new('o',me);sc.collection.objects.link(o);o.data.materials.append(m);o.location=loc;o.rotation_euler=rot
    if liso: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def torno(perfil,m,loc=(0,0,0),rot=(0,0,0),n=256,onda=None):
    vs=[];fs=[];k=len(perfil)
    for i in range(n):
        a=2*math.pi*i/n
        for j,(R,z) in enumerate(perfil):
            q=R+(onda[1]*math.cos(onda[0]*a) if onda and onda[2]<=j<=onda[3] else 0); vs.append((q*math.cos(a),q*math.sin(a),z))
    for i in range(n):
        for j in range(k-1): a,b=i*k+j,((i+1)%n)*k+j; fs.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('t');me.from_pydata(vs,[],fs);me.update();return add(me,m,loc,rot)
def arco(cx,cz,R,a0,a1,n=10): return [(cx+R*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+R*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def relevo(nome,m,y,prof):
    h=np.load(f'{D}/{nome}.npy');K=3;ok=h>=0
    v=ok.copy();v[1:]|=ok[:-1];v[:-1]|=ok[1:];v[:,1:]|=ok[:,:-1];v[:,:-1]|=ok[:,1:]
    idx=-np.ones(h.shape,np.int64);ys,xs=np.nonzero(v);idx[ys,xs]=np.arange(len(ys))
    prox=np.where(ok[ys,xs],h[ys,xs],-prof)
    sd=np.load(f'{D}/{nome}_sd.npy');gy,gx=np.gradient(sd);n_=np.hypot(gx,gy)+1e-6
    bd=~ok[ys,xs];s_=sd[ys,xs]/n_[ys,xs]*bd;s_=np.clip(s_,-2.5,2.5);dx_=s_*(gx/n_)[ys,xs];dy_=s_*(gy/n_)[ys,xs];xs=xs-dx_;ys=ys-dy_
    co=np.stack([(xs/K+67-428)/S,y-prox/S,(642-(ys/K+150))/S],1).astype(np.float32)
    a,b,c_,d=idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:];q=(a>=0)&(b>=0)&(c_>=0)&(d>=0)
    f=np.stack([a[q],b[q],c_[q],d[q]],1).astype(np.int32)
    me=bpy.data.meshes.new(nome);me.vertices.add(len(co));me.vertices.foreach_set('co',co.ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel())
    me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32));me.update(calc_edges=True);me.validate();return add(me,m)
def luz(loc,alvo,forca,tx,tz,cor='#ffffff'):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size=tx;l.size_y=tz;l.energy=forca;l.color=lin(cor)[:3]
    o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def capsula(loc,rot,R,L,m1,m2):
    torno(arco(0,-L,R,-90,0)+arco(0,L,R,0,90),m1,loc,rot,64)
def mundo(h,f):
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=lin(h);w.node_tree.nodes['Background'].inputs[1].default_value=f
def camera(el,esc,cz=0):
    k=bpy.data.cameras.new('c');k.type='ORTHO';k.ortho_scale=esc;k.clip_end=200;o=bpy.data.objects.new('c',k);sc.collection.objects.link(o);e=math.radians(el)
    o.location=(0,-40*math.cos(e),cz+40*math.sin(e));o.rotation_euler=(math.pi/2-e,0,0);sc.camera=o
if MODO in('palco','topo'):
    r.resolution_x=int(1080*ESC);r.resolution_y=int(1920*ESC);camera(7,19.2)
    az=mat('#0258c4',.24,.6,.4,.06);br=mat('#8c8c8c',.8,0,0,2.1)
    if MODO=='palco':
        t=-5.93;R=5.68;b=.16;p=[(0,t),(R-b-.02,t)]+[(x,z) for x,z in arco(R-b,t-b,b,90,0)]+[(R,t-1.9)]+arco(R-.1,t-1.9,.1,0,-90)+[(R-.2,t-2.0),(R-.2,t-7)]
        n=len(p);torno(p[:n-2],az);torno([(R-.2,t-1.95),(R-.2,t-7)],br)
    else:
        t=8.25;R=5.75;b=.35;p=[(0,t)]+[(R-b,t)]+arco(R-b,t+b,b,-90,0)+[(R,t+6)];torno(p,az)
    mundo('#5aa0ff',.4)
    zz=-6.8 if MODO=='palco' else 9
    for a,f,w in((-122,1500,3.2),(118,1500,3.6),(-62,330,.9),(70,260,1.2),(-18,120,1.6)):
        q=math.radians(a);luz((13*math.sin(q),-13*math.cos(q),zz),(0,0,zz),f,w,7,'#a8e4ff')
    luz((0,-12,2 if MODO=='palco' else 4),(0,0,zz-1.5),650,12,3)
    luz((0,6,zz+9),(0,0,zz),700,12,5,'#8fd0ff')
else:
    r.resolution_x=int(1080*ESC);r.resolution_y=int(1080*ESC*400/722);camera(-9 if MODO=='titulo' else 0,10.8,(642-350)/S)
    mundo('#ffffff',.3)
    if MODO=='titulo':
        az=mat('#023ba0',.18,.3,1,.05)
        relevo('base',az,0,26);relevo('discos',az,-.1,16)
        relevo('farma',mat('#f4f6fa',.2,0,1,.08),-.1,6);relevo('ofertas',mat('#ffdc00',.15,.1,1,.26),-.1,6);relevo('sinais',mat('#ffffff',.25,0,.6),-.17,5)
        bc=mat('#d9dce2',.45,0,.15);R=.93
        loc=(X(410),1.25,Z(324));rot=(math.radians(-16),math.radians(-4),0)
        torno([(R+.12,-1),(R+.12,1.0),(R+.05,1.06),(R,1.08),(R,1.2),(R+.05,1.23),(R+.05,1.29),(R,1.32),(R,1.5),(R-.06,1.55),(R-.13,1.5),(R-.13,-.6),(0,-.6)],bc,loc,rot,onda=None)
        pv=mat('#e2604a',.3,0,.6)
        for dx,dy,dz,a,b_ in((-.1,0,1.72,10,-12),(.3,-.1,1.72,20,35),(.58,.1,1.74,0,-35),(.1,.35,1.6,0,60)): capsula((loc[0]+dx,loc[1]+dy,loc[2]+dz-.05),(math.radians(a),math.radians(b_),0),.13,.2,pv,pv)
        am=mat('#ffcc00',.45,0,.15,.3);R=.9
        torno([(0,.45),(R-.12,.45),(R-.12,.5),(R-.05,.53),(R,.46),(R,-.44),(R-.06,-.5),(R-.1,-.5),(R-.1,.3),(0,.3)],am,(X(527),.9,Z(226)),(math.radians(62),math.radians(30),0),360,(64,.018,4,5))
    else:
        ci=mat('#35c7c0',.3);vm=mat('#e8502e',.3);rs=mat('#c43a3a',.3)
        capsula((X(286),0,Z(262)),(0,math.radians(55),0),.68,.42,ci,ci);capsula((X(178),0,Z(366)),(0,math.radians(20),0),.58,.3,ci,ci)
        capsula((X(712),0,Z(425)),(0,math.radians(12),0),.42,.42,rs,rs);capsula((X(590),0,Z(300)),(0,math.radians(-40),0),.4,.4,rs,rs)
    luz((-5,-9,11),(0,0,4.3),900,7,2.5);luz((6,-8,9),(0,0,4.3),420,2,6);luz((0,-9,-3),(0,0,4),260,9,1.2,'#9fd2ff');luz((0,4,12),(0,0,4),700,9,2)
r.filepath=f'{D}/{MODO}.png';bpy.ops.render.render(write_still=True)
