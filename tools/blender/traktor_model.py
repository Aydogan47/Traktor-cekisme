import bpy, bmesh, math, json, sys, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
args=sys.argv[sys.argv.index('--')+1:]
OUT, KEY = args[0], args[1]
PPM=150
def srgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in c)
SPECS={
 't1':dict(name='TOPRAK 60',paint='#e2451c',RR=0.82,FR=0.5,WB=2.45,rw=0.42,fw=0.24,rim='#f1eee6',frim='#f1eee6',
   hood=(0.85,2.78,0.97,1.46,0.33),nose='whiteblock',weights='#f1eee6',fender='round',canopy=('#2a2a2a','#f1eee6'),cab=False,
   exh=(2.15,-0.2,1.42,2.2),ffender=False,stripes=False,lugs=(22,14)),
 't2':dict(name='BEREKET 75',paint='#c9271b',RR=0.86,FR=0.52,WB=2.55,rw=0.44,fw=0.24,rim='#a9adb1',frim='#a9adb1',
   hood=(0.85,2.95,0.95,1.58,0.35),nose='redblack',weights='#1c1c1c',fender='flat',canopy=('#c9271b','#eeeeee'),cab=False,
   exh=(2.0,-0.22,1.5,2.62),ffender=False,stripes=True,lugs=(22,14)),
 't4':dict(name='YILDIRIM 100',paint='#c41c1c',RR=0.98,FR=0.62,WB=2.5,rw=0.5,fw=0.34,rim='#b5b8bb',frim='#b5b8bb',
   hood=(1.0,2.95,0.98,1.62,0.37),nose='redblack',weights='#1c1c1c',fender='round',canopy=None,cab=True,beacon=True,
   exh=(1.02,-0.47,1.5,2.5),ffender=True,stripes=True,lugs=(24,18)),
 't3':dict(name='KARTAL 90',paint='#d0261d',RR=0.92,FR=0.66,WB=2.6,rw=0.48,fw=0.36,rim='#a9adb1',frim='#a9adb1',
   hood=(0.95,3.0,0.98,1.6,0.36),nose='redblack',weights='#1c1c1c',fender='round',canopy=None,cab=True,
   exh=(1.0,-0.46,1.5,2.66),ffender=True,stripes=True,lugs=(22,18)),
}
S=SPECS[KEY]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=48
try: sc.cycles.use_denoising=True
except: pass
sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
def mat(name,col,rough=0.45,metal=0.0,alpha=1.0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*srgb(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if alpha<1: b.inputs['Alpha'].default_value=alpha
    return m
PAINT=mat('paint',S['paint'],0.3)
WHITE=mat('white','#f1eee6',0.35); DARK=mat('dark','#2a2a2a',0.6,0.3); STEEL=mat('steel','#55585c',0.4,0.7)
RUBBER=mat('rubber','#171717',0.85); BLACK=mat('black','#0c0c0c',0.5); LAMP=mat('lamp','#fff4c0',0.1)
SEAT=mat('seat','#222222',0.7); GRILL=mat('grill','#9a9a9a',0.4,0.6); CHROME=mat('chrome','#e8e8e8',0.15,0.9)
RIM=mat('rim',S['rim'],0.35,0.2); FRIM=mat('frim',S['frim'],0.35,0.2); WEIGHT=mat('weight',S['weights'],0.45,0.1)
GLASS=mat('glass','#bfe3ef',0.05,0.0,0.28)
if S['canopy']: POST=mat('post',S['canopy'][0],0.35); ROOF=mat('roof',S['canopy'][1],0.3)
def setmat(o,m): o.data.materials.clear(); o.data.materials.append(m)
BODY=[]
def B(o): BODY.append(o); return o
def box(x0,x1,y0,y1,z0,z1,m,bev=0.03):
    bpy.ops.mesh.primitive_cube_add(location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))
    o=bpy.context.object; o.scale=((x1-x0)/2,(y1-y0)/2,(z1-z0)/2); bpy.ops.object.transform_apply(scale=True)
    if bev>0: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=3
    setmat(o,m); bpy.ops.object.shade_smooth(); return B(o)
def cyl(loc,r,depth,m,axis='Y',verts=48,body=True):
    rot={'Y':(math.pi/2,0,0),'X':(0,math.pi/2,0),'Z':(0,0,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object; setmat(o,m); bpy.ops.object.shade_smooth()
    return B(o) if body else o
RR,FR,WB=S['RR'],S['FR'],S['WB']
x0,x1,hz0,hz1,hw=S['hood']
# şasi / şanzıman
box(-0.4,x0+0.05,-0.44,0.44,0.45,1.12,DARK,0.05)
box(x0,x1-0.1,-0.26,0.26,0.42,hz0+0.02,DARK,0.04)
box(x0+0.2,x0+0.9,-0.28,-0.24,0.55,0.85,STEEL,0.02)
box(WB-0.07,WB+0.07,-0.62,0.62,FR-0.06,FR+0.06,STEEL,0.01)
box(x1-0.35,x1+0.05,-0.3,0.3,0.48,hz0,PAINT if S['nose']=='whiteblock' else DARK,0.03)
# kaput
if S['cab']:
    # öne eğimli modern kaput: önde biraz alçalır
    me=bpy.data.meshes.new('hood'); o=bpy.data.objects.new('hood',me); sc.collection.objects.link(o)
    bm=bmesh.new(); pts=[(x0,hz1),(x1-0.55,hz1-0.03),(x1,hz1-0.16),(x1,hz0),(x0,hz0)]
    vs=[[bm.verts.new((px,y,pz)) for (px,pz) in pts] for y in (-hw,hw)]
    bm.faces.new(vs[0]); bm.faces.new(list(reversed(vs[1])))
    n=len(pts)
    for k in range(n): bm.faces.new((vs[0][k],vs[0][(k+1)%n],vs[1][(k+1)%n],vs[1][k]))
    bm.normal_update(); bm.to_mesh(me); bm.free()
    md=o.modifiers.new('b','BEVEL'); md.width=0.06; md.segments=4
    setmat(o,PAINT); B(o)
else:
    box(x0,x1,-hw,hw,hz0,hz1,PAINT,0.07)
# burun
if S['nose']=='whiteblock':
    box(x1-0.04,x1+0.24,-hw-0.03,hw+0.03,hz0-0.11,hz1+0.04,WHITE,0.05)
    for i in range(7): box(x1+0.235,x1+0.25,-0.26,0.26,hz0+0.15+i*0.05,hz0+0.17+i*0.05,GRILL,0.0)
    for s_ in (-0.2,0.2): cyl((x1+0.25,s_,hz0),0.075,0.03,LAMP,'X'); cyl((x1+0.24,s_,hz0),0.09,0.02,STEEL,'X')
    nose_x=x1+0.24
else:
    top=hz1-(0.16 if S['cab'] else 0)
    box(x1-0.02,x1+0.03,-hw+0.04,hw-0.04,hz0+0.04,top-0.05,BLACK,0.01)
    for i in range(6): box(x1+0.025,x1+0.04,-hw+0.08,hw-0.08,hz0+0.33+i*0.045,hz0+0.35+i*0.045,DARK,0.0)
    for i in range(3): box(x1+0.025,x1+0.04,-hw+0.08,hw-0.08,hz0+0.06+i*0.045,hz0+0.08+i*0.045,DARK,0.0)
    for s_ in (-0.22,0.22): box(x1+0.02,x1+0.06,s_-0.08,s_+0.08,hz0+0.2,hz0+0.29,LAMP,0.01)
    # yan ızgara (kaput yanında siyah)
    if S['cab']: box(x1-0.55,x1-0.02,-hw-0.006,-hw+0.01,hz0+0.12,top-0.08,BLACK,0.01)
    nose_x=x1+0.04
# ön ağırlıklar
wx=nose_x+0.02
box(wx,wx+0.08,-0.42,0.42,0.48,0.82,STEEL,0.01)
for j in range(5 if S['weights']!='#f1eee6' else 4):
    n_=5 if S['weights']!='#f1eee6' else 4; y=-0.45+j*(0.9/n_)
    box(wx+0.05,wx+0.36,y,y+0.9/n_-0.02,0.5,0.84,WEIGHT,0.035)
# kaput yan şeritleri ve rozet
if S['stripes']:
    for i in range(3): box(x0+0.25,x1-0.45,-hw-0.006,-hw+0.002,hz1-0.22-i*0.06,hz1-0.2-i*0.06,CHROME,0.0)
else:
    box(x0+0.25,x0+0.9,-hw-0.006,-hw+0.002,hz0+0.18,hz0+0.33,BLACK,0.005)
    for i in range(5): box(x0+0.27,x0+0.88,-hw-0.012,-hw,hz0+0.195+i*0.026,hz0+0.205+i*0.026,DARK,0.0)
bx0=x1-1.0 if S['stripes'] else x0+1.1
box(bx0,bx0+0.68,-hw-0.008,-hw+0.002,hz1-0.15,hz1-0.04,BLACK,0.005)
bpy.ops.object.text_add(location=(bx0+0.03,-hw-0.014,hz1-0.132),rotation=(math.pi/2,0,0))
t=bpy.context.object; t.data.body=S['name']; t.data.size=0.085; t.data.extrude=0.002; setmat(t,WHITE); B(t)
# arka çamurluk
def fender_round(ycen,side):
    me=bpy.data.meshes.new('f'); o=bpy.data.objects.new('f',me); sc.collection.objects.link(o)
    bm=bmesh.new(); R=RR+0.12; w=S['rw']+0.08; N=40; a0,a1=math.radians(8),math.radians(178)
    ring=[]
    for k in range(N+1):
        a=a0+(a1-a0)*k/N; x=math.cos(a)*R; z=RR+math.sin(a)*R
        ring.append((bm.verts.new((x,ycen-w/2,z)),bm.verts.new((x,ycen+w/2,z))))
    for k in range(N): bm.faces.new((ring[k][0],ring[k+1][0],ring[k+1][1],ring[k][1]))
    yy=ycen-w/2*side
    for k in range(N):
        a=a0+(a1-a0)*k/N; b=a0+(a1-a0)*(k+1)/N; r2=R-0.14
        p=[(math.cos(a)*R,yy,RR+math.sin(a)*R),(math.cos(b)*R,yy,RR+math.sin(b)*R),(math.cos(b)*r2,yy,RR+math.sin(b)*r2),(math.cos(a)*r2,yy,RR+math.sin(a)*r2)]
        bm.faces.new([bm.verts.new(q) for q in p])
    bm.to_mesh(me); bm.free()
    md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.04; setmat(o,PAINT); return B(o)
def fender_flat(ycen,side):
    w=S['rw']+0.1; top=RR*2+0.06; yy=ycen
    box(-RR-0.1,RR*0.75,yy-w/2,yy+w/2,top,top+0.06,PAINT,0.02)
    box(RR*0.72,RR*0.78,yy-w/2,yy+w/2,RR+0.25,top+0.06,PAINT,0.015)
    yo=yy-side*w/2
    box(-0.1,RR*0.78,yo-0.02*side-0.01,yo-0.02*side+0.01,RR+0.3,top+0.04,PAINT,0.01)
yf=S['rw']/2+0.57
(fender_round if S['fender']=='round' else fender_flat)(-yf,1)
(fender_round if S['fender']=='round' else fender_flat)(yf,-1)
# platform, koltuk, direksiyon
box(-0.48,x0,-0.58,0.58,1.1,1.16,DARK,0.01)
box(-0.28,0.12,-0.22,0.22,1.18,1.32,SEAT,0.05); box(-0.33,-0.2,-0.22,0.22,1.25,1.66,SEAT,0.05)
o=cyl((0.55,0,1.4),0.035,0.6,DARK,'Z'); o.rotation_euler=(0,math.radians(-28),0)
bpy.ops.mesh.primitive_torus_add(major_radius=0.2,minor_radius=0.025,location=(0.42,0,1.68),rotation=(0,math.radians(-28),0))
o=bpy.context.object; setmat(o,BLACK); B(o)
# egzoz
ex,ey,ez0,ez1=S['exh']
cyl((ex,ey,(ez0+ez1)/2),0.055,ez1-ez0,BLACK,'Z'); cyl((ex,ey,ez1),0.065,0.06,STEEL,'Z')
# tente / kabin
if S['canopy']:
    if S['fender']=='flat':
        for y in (-0.5,0.5):
            cyl((-0.5,y,1.95),0.045,1.3,POST,'Z'); cyl((0.55,y,2.25),0.04,0.7,POST,'Z')
        box(-0.55,0.6,-0.52,0.52,2.42,2.47,POST,0.01)
        box(-0.85,1.05,-0.68,0.68,2.47,2.56,ROOF,0.04)
        cyl((-0.3,-0.55,2.18),0.055,0.1,mat('amber','#ffae2b',0.2),'Z')
    else:
        for y in (-0.5,0.5): cyl((-0.42,y,1.75),0.035,1.3,POST,'Z')
        box(-0.75,0.95,-0.62,0.62,2.38,2.45,ROOF,0.02); box(-0.75,0.95,-0.63,0.63,2.33,2.38,STEEL,0.01)
if S['cab']:
    cz0,cz1=1.16,2.4; cx0,cx1=-0.55,1.0
    box(cx0,cx1,-0.62,0.62,cz0,cz1,GLASS,0.0)
    for (px,py) in ((cx0,-0.62),(cx0,0.62),(cx1,-0.62),(cx1,0.62),(0.28,-0.62),(0.28,0.62)):
        box(px-0.035,px+0.035,py-0.035,py+0.035,cz0,cz1,BLACK,0.01)
    box(cx0-0.05,cx1+0.05,-0.62,0.62,cz0-0.02,cz0+0.04,BLACK,0.01)
    box(cx0-0.12,cx1+0.14,-0.7,0.7,cz1,cz1+0.16,PAINT,0.06)
    for s_ in (-0.35,0.35): cyl((cx1+0.12,s_,cz1+0.05),0.06,0.03,LAMP,'X')
    # ayna
    box(cx1+0.1,cx1+0.14,-0.85,-0.75,1.75,1.98,BLACK,0.01)
    if S.get('beacon'):
        cyl((0.7,-0.2,cz1+0.2),0.03,0.12,BLACK,'Z'); cyl((0.7,-0.2,cz1+0.32),0.07,0.14,mat('amber2','#ff8a00',0.15),'Z')
if S['ffender']:
    me=bpy.data.meshes.new('ff'); o=bpy.data.objects.new('ff',me); sc.collection.objects.link(o)
    bm=bmesh.new(); R=FR+0.08; w=S['fw']+0.06; N=24; a0,a1=math.radians(20),math.radians(160); ring=[]
    yc=-(S['fw']/2+0.5)
    for k in range(N+1):
        a=a0+(a1-a0)*k/N; ring.append((bm.verts.new((WB+math.cos(a)*R,yc-w/2,FR+math.sin(a)*R)),bm.verts.new((WB+math.cos(a)*R,yc+w/2,FR+math.sin(a)*R))))
    for k in range(N): bm.faces.new((ring[k][0],ring[k+1][0],ring[k+1][1],ring[k][1]))
    bm.to_mesh(me); bm.free(); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.03; setmat(o,BLACK); B(o)
# tekerlek
def tire(r,w,rim_r,lugs,rimm):
    objs=[]
    o=cyl((0,0,0),r*0.92,w,RUBBER,body=False); md=o.modifiers.new('b','BEVEL'); md.width=w*0.16; md.segments=4; objs.append(o)
    for k in range(lugs):
        a=2*math.pi*k/lugs
        for side in (-1,1):
            bpy.ops.mesh.primitive_cube_add(); l=bpy.context.object; l.scale=(r*0.075,w*0.25,r*0.065); bpy.ops.object.transform_apply(scale=True)
            l.location=(math.cos(a+side*0.06)*(r*0.95),side*w*0.24,math.sin(a+side*0.06)*(r*0.95)); l.rotation_euler=(0,-a,0)
            md=l.modifiers.new('b','BEVEL'); md.width=0.012; md.segments=2; setmat(l,RUBBER); objs.append(l)
    objs.append(cyl((0,-w*0.02,0),rim_r,w*1.0,rimm,body=False))
    objs.append(cyl((0,-w*0.53,0),rim_r*0.72,0.03,DARK,body=False))
    objs.append(cyl((0,-w*0.56,0),rim_r*0.62,0.03,rimm,body=False))
    objs.append(cyl((0,-w*0.6,0),rim_r*0.34,0.06,rimm,body=False))
    objs.append(cyl((0,-w*0.64,0),rim_r*0.16,0.05,STEEL,body=False))
    for k in range(8):
        a=2*math.pi*k/8; objs.append(cyl((math.cos(a)*rim_r*0.25,-w*0.65,math.sin(a)*rim_r*0.25),0.02,0.03,STEEL,'Y',12,False))
    for k in range(6):
        a=2*math.pi*k/6+0.3; objs.append(cyl((math.cos(a)*rim_r*0.47,-w*0.575,math.sin(a)*rim_r*0.47),rim_r*0.07,0.03,DARK,'Y',16,False))
    bpy.ops.object.select_all(action='DESELECT')
    for q in objs: q.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); j=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return j
rearW=tire(RR,S['rw'],RR*0.6,S['lugs'][0],RIM); frontW=tire(FR,S['fw'],FR*0.6,S['lugs'][1],FRIM)
ryN=-yf; fyN=-(S['fw']/2+0.5)
rearW.location=(0,ryN,RR); frontW.location=(WB,fyN,FR)
# ışık
def light(name,energy,rot,ang):
    L=bpy.data.lights.new(name,'SUN'); L.energy=energy; L.angle=ang
    o=bpy.data.objects.new(name,L); sc.collection.objects.link(o); o.rotation_euler=rot
light('key',4.2,(math.radians(52),math.radians(-18),math.radians(-38)),math.radians(8))
light('fill',1.3,(math.radians(70),math.radians(15),math.radians(140)),math.radians(30))
light('rim',1.6,(math.radians(-60),0,math.radians(10)),math.radians(10))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
w.node_tree.nodes['Background'].inputs['Color'].default_value=(0.55,0.62,0.72,1); w.node_tree.nodes['Background'].inputs['Strength'].default_value=0.55
YAW=math.radians(16); ELEV=math.radians(7)
cd=bpy.data.cameras.new('cam'); cd.type='ORTHO'; cam=bpy.data.objects.new('cam',cd); sc.collection.objects.link(cam); sc.camera=cam
dirv=Vector((math.sin(YAW)*math.cos(ELEV),-math.cos(YAW)*math.cos(ELEV),math.sin(ELEV)))
W_M,H_M=5.2,3.2
center=Vector((1.45,0,1.4)); cam.location=center+dirv*20; cam.rotation_euler=(-dirv).to_track_quat('-Z','Y').to_euler()
cd.ortho_scale=W_M; sc.render.resolution_x=int(W_M*PPM); sc.render.resolution_y=int(H_M*PPM)
bpy.context.view_layer.update()
def proj(p):
    v=world_to_camera_view(sc,cam,Vector(p)); return [round(v.x*sc.render.resolution_x,2), round((1-v.y)*sc.render.resolution_y,2)]
meta={'ppm':PPM,'w':sc.render.resolution_x,'h':sc.render.resolution_y,'origin':proj((0,0,0)),
 'rearN':proj((0,ryN-S['rw']*0.1,RR)),'rearF':proj((0,-ryN,RR)),'frontN':proj((WB,fyN,FR)),'frontF':proj((WB,-fyN,FR)),
 'ex':proj((ex,ey,ez1)),'hitch':proj((-0.55,0,0.55)),'RR':RR,'FR':FR,'WB':WB,'nose':wx+0.36,'name':S['name']}
def render(path): sc.render.filepath=path; bpy.ops.render.render(write_still=True)
rearW.hide_render=True; frontW.hide_render=True
render(os.path.join(OUT,KEY+'_body.png'))
for o in BODY: o.hide_render=True
FN=8
def frames(obj,r,lugs,tag):
    obj.hide_render=False; c=obj.location.copy(); side=2*r*1.06
    cd.ortho_scale=side; sc.render.resolution_x=sc.render.resolution_y=int(round(side*PPM))
    cam.location=c+dirv*20; bpy.context.view_layer.update()
    for k in range(FN):
        obj.rotation_euler=(0,-(2*math.pi/lugs)*k/FN,0); render(os.path.join(OUT,'%s_%s_%d.png'%(KEY,tag,k)))
    obj.hide_render=True; return {'size':sc.render.resolution_x,'frames':FN,'lugs':lugs}
meta['rearW']=frames(rearW,RR,S['lugs'][0],'rear'); meta['frontW']=frames(frontW,FR,S['lugs'][1],'front')
json.dump(meta,open(os.path.join(OUT,KEY+'.json'),'w'),indent=1); print('META',json.dumps(meta))
