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
 # Steyr tarzı: turuncu kaput, beyaz blok ızgara ve beyaz ağırlıklar, beyaz jant, tente
 't1':dict(name='TOPRAK 60',paint='#e2451c',RR=0.82,FR=0.48,WB=2.4,rw=0.42,fw=0.22,rim='#efece4',frim='#efece4',
   hood=[(0.82,0.98),(0.82,1.47),(2.72,1.47),(2.75,1.44),(2.75,0.98)],hw=0.32,nose='whiteblock',weights='#efece4',
   fender='steyr',roof='canopy_posts',rooftop='#efece4',post='#2a2a2a',cab=False,exh=(2.12,-0.17,1.44,2.24),ffender=None,
   stripe=None,vent=True,openEngine=True,lugs=(20,12)),
 # Tümosan 8075 tarzı: kırmızı, kırmızı boru tente çerçevesi, beyaz kubbe tavan, siyah ızgara, gri jant
 't2':dict(name='BEREKET 75',paint='#c8261b',RR=0.86,FR=0.5,WB=2.5,rw=0.44,fw=0.22,rim='#aeb2b6',frim='#aeb2b6',
   hood=[(0.86,0.98),(0.86,1.6),(2.82,1.6),(2.9,1.55),(2.9,0.98)],hw=0.35,nose='redblack',weights='#1d1d1d',
   fender='flat',roof='rops',rooftop='#f2f2f2',post='#c8261b',cab=False,exh=(2.02,-0.2,1.56,2.66),ffender=None,
   stripe='chrome',vent=False,openEngine=True,lugs=(20,12)),
 # Tümosan kabinli 4x4: eğimli kaput, büyük siyah ön panel, siyah ön çamurluk, camlı kabin
 't3':dict(name='KARTAL 90',paint='#d0251c',RR=0.92,FR=0.64,WB=2.58,rw=0.48,fw=0.34,rim='#aeb2b6',frim='#aeb2b6',
   hood=[(0.98,0.98),(0.98,1.62),(2.15,1.62),(2.95,1.5),(3.02,1.38),(3.02,0.98)],hw=0.36,nose='modern',weights='#1d1d1d',
   fender='modern',roof='cab',rooftop='#d0251c',post='#111111',cab=True,exh=(1.0,-0.5,1.55,2.62),ffender='#151515',
   stripe='chrome',vent=False,openEngine=False,lugs=(20,16),beacon=False),
 # Case JX tarzı: siyah burun, gümüş bant, yuvarlak kabin çamurluğu, tepe lambası
 't4':dict(name='YILDIRIM 100',paint='#c21b1b',RR=0.98,FR=0.6,WB=2.5,rw=0.5,fw=0.32,rim='#b7babd',frim='#b7babd',
   hood=[(1.02,0.98),(1.02,1.62),(2.0,1.64),(2.75,1.5),(2.95,1.3),(2.98,0.98)],hw=0.37,nose='case',weights='#1d1d1d',
   fender='modern',roof='cab',rooftop='#c21b1b',post='#111111',cab=True,exh=(1.04,-0.5,1.55,2.5),ffender='#151515',
   stripe='silver',vent=True,openEngine=False,lugs=(22,16),beacon=True),
}
S=SPECS[KEY]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=64
try: sc.cycles.use_denoising=True
except: pass
sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
def mat(name,col,rough=0.45,metal=0.0,alpha=1.0,coat=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*srgb(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if alpha<1: b.inputs['Alpha'].default_value=alpha
    if coat>0:
        for nm in ('Coat Weight','Clearcoat'):
            if nm in b.inputs: b.inputs[nm].default_value=coat; break
    return m
PAINT=mat('paint',S['paint'],0.28,0.0,1,0.6)
PAINTD=mat('paintd','#000000',0.4); PAINTD.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=tuple(c*0.55 for c in srgb(S['paint']))+(1,)
WHITE=mat('white','#efece4',0.35,0,1,0.3); DARK=mat('dark','#2b2b2b',0.55,0.3); ENG=mat('eng','#3a3c3f',0.5,0.5)
STEEL=mat('steel','#62666a',0.35,0.75); RUBBER=mat('rubber','#151515',0.88); BLACK=mat('black','#0d0d0d',0.45)
LAMP=mat('lamp','#fff6d0',0.08); SEAT=mat('seat','#1f1f1f',0.7); CHROME=mat('chrome','#e9e9e9',0.12,0.95)
SILVER=mat('silver','#b9bcc0',0.3,0.6); AMBER=mat('amber','#ff8a00',0.15); GLASS=mat('glass','#bfe0ea',0.04,0.0,0.26)
RIM=mat('rim',S['rim'],0.32,0.25,1,0.3); FRIM=mat('frim',S['frim'],0.32,0.25,1,0.3); WEIGHT=mat('weight',S['weights'],0.45,0.15)
ROOF=mat('roof',S['rooftop'],0.3,0,1,0.4); POST=mat('post',S['post'],0.3,0.1,1,0.4)
def setmat(o,m): o.data.materials.clear(); o.data.materials.append(m)
BODY=[]
def B(o): BODY.append(o); return o
def box(x0,x1,y0,y1,z0,z1,m,bev=0.03,seg=3):
    bpy.ops.mesh.primitive_cube_add(location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))
    o=bpy.context.object; o.scale=((x1-x0)/2,(y1-y0)/2,(z1-z0)/2); bpy.ops.object.transform_apply(scale=True)
    if bev>0: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=seg; md.limit_method='ANGLE'
    setmat(o,m); bpy.ops.object.shade_smooth(); return B(o)
def cyl(loc,r,depth,m,axis='Y',verts=40,body=True,rot=None,bev=0):
    R={'Y':(math.pi/2,0,0),'X':(0,math.pi/2,0),'Z':(0,0,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc,rotation=rot or R)
    o=bpy.context.object; setmat(o,m)
    if bev>0: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=3; md.limit_method='ANGLE'
    bpy.ops.object.shade_smooth()
    return B(o) if body else o
def prism(pts,y0,y1,m,bev=0.04,seg=4):
    me=bpy.data.meshes.new('p'); o=bpy.data.objects.new('p',me); sc.collection.objects.link(o)
    bm=bmesh.new(); a=[bm.verts.new((x,y0,z)) for x,z in pts]; b=[bm.verts.new((x,y1,z)) for x,z in pts]
    n=len(pts); bm.faces.new(a); bm.faces.new(list(reversed(b)))
    for k in range(n): bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if bev>0: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=seg; md.limit_method='ANGLE'
    setmat(o,m); 
    for p_ in o.data.polygons: p_.use_smooth=True
    return B(o)
def tube(points,r,m,verts=12):
    # nokta zinciri boyunca boru (eğri)
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3
    sp=cu.splines.new('POLY'); sp.points.add(len(points)-1)
    for i,p in enumerate(points): sp.points[i].co=(p[0],p[1],p[2],1)
    o=bpy.data.objects.new('t',cu); sc.collection.objects.link(o); cu.materials.append(m); return B(o)
def bezier_tube(points,r,m):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=4; cu.resolution_u=16
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(points)-1)
    for i,p in enumerate(points):
        bp=sp.bezier_points[i]; bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'
    o=bpy.data.objects.new('bt',cu); sc.collection.objects.link(o); cu.materials.append(m); return B(o)
RR,FR,WB=S['RR'],S['FR'],S['WB']; hw=S['hw']; H=S['hood']
hx0=H[0][0]; hx1=max(p[0] for p in H); hz0=H[0][1]; hz1=max(p[1] for p in H)
NEAR=-1  # kameraya bakan taraf -Y
# ---------- şasi, şanzıman, arka dingil ----------
prism([(-0.45,0.5),(-0.45,1.1),(hx0+0.05,1.12),(hx0+0.05,0.45),(0.3,0.38)],-0.4,0.4,DARK,0.05)
cyl((0,-0.4,RR),0.2,0.5,DARK,'Y',32,bev=0.03)                 # arka dingil kovanı
cyl((0,0.4,RR),0.2,0.5,DARK,'Y',32,bev=0.03)
# üç nokta askı (arka çeki kolları)
for y in (-0.33,0.33):
    tube([(-0.2,y,0.62),(-0.95,y*1.15,0.42)],0.035,STEEL)
    tube([(-0.25,y*0.9,1.0),(-0.75,y*1.05,0.55)],0.025,STEEL)
tube([(-0.35,0,1.05),(-0.92,0,0.9)],0.04,STEEL)
box(-1.0,-0.9,-0.4,0.4,0.38,0.46,STEEL,0.01)
# ---------- motor ----------
ex0,ex1=hx0+0.05,hx1-0.12
if S['openEngine']:
    box(ex0,ex1,-0.24,0.24,0.5,hz0+0.02,ENG,0.04)       # blok
    box(ex0+0.1,ex1-0.15,-0.27,0.27,0.4,0.52,DARK,0.03)  # karter
    for i in range(4): cyl((ex0+0.25+i*0.36,-0.29,0.86),0.045,0.08,STEEL,'Y',16)   # enjektör kapakları
    tube([(ex0+0.2,-0.3,0.78),(ex0+0.55,-0.32,0.7),(ex0+1.2,-0.32,0.72)],0.012,STEEL)
    cyl((ex0+0.35,-0.31,0.62),0.07,0.16,mat('filt','#d8c24a',0.4),'Y',24)          # yağ filtresi
    cyl((ex1-0.15,-0.27,0.75),0.12,0.06,BLACK,'Y',32)                             # kasnak
    cyl((ex1-0.35,-0.3,0.62),0.07,0.14,STEEL,'Y',24)                              # alternatör
    tube([(ex1-0.15,-0.31,0.87),(ex1-0.35,-0.31,0.69),(ex1-0.15,-0.31,0.63)],0.01,BLACK)
    box(ex0-0.02,ex0+0.25,-0.35,-0.2,0.98,1.04,DARK,0.01)                         # basamak
else:
    box(ex0,ex1,-0.28,0.28,0.45,hz0+0.02,DARK,0.04)
# ön dingil ve kolları
box(WB-0.08,WB+0.08,-0.62,0.62,FR-0.07,FR+0.07,STEEL,0.02)
box(WB-0.25,WB+0.25,-0.18,0.18,FR,0.62,DARK,0.03)
tube([(WB-0.9,-0.2,0.55),(WB-0.05,-0.45,FR+0.02)],0.02,STEEL)
# ---------- kaput ----------
prism(H,-hw,hw,PAINT,0.07,5)
if S['vent']:
    vx0,vx1=(hx0+0.25,hx0+0.95) if S['nose']!='case' else (hx1-0.95,hx1-0.55)
    box(vx0,vx1,-hw-0.008,-hw+0.004,hz0+0.18,hz0+0.34,BLACK,0.005)
    for i in range(5): box(vx0+0.02,vx1-0.02,-hw-0.014,-hw,hz0+0.195+i*0.027,hz0+0.207+i*0.027,DARK,0.0)
# ızgara / burun
if S['nose']=='whiteblock':
    prism([(hx1-0.03,hz0-0.12),(hx1-0.03,hz1+0.04),(hx1+0.22,hz1+0.04),(hx1+0.26,hz1),(hx1+0.26,hz0-0.12)],-hw-0.03,hw+0.03,WHITE,0.05)
    for i in range(8): box(hx1+0.255,hx1+0.27,-0.24,0.24,hz0+0.16+i*0.04,hz0+0.18+i*0.04,STEEL,0.0)
    for s_ in (-0.2,0.2): cyl((hx1+0.27,s_,hz0+0.02),0.07,0.03,LAMP,'X'); cyl((hx1+0.26,s_,hz0+0.02),0.085,0.02,CHROME,'X')
    nose=hx1+0.26
    box(hx1-0.4,hx1+0.1,-0.3,0.3,0.5,hz0-0.1,PAINT,0.03)   # ön şasi (turuncu)
elif S['nose']=='redblack':
    box(hx1-0.01,hx1+0.03,-hw+0.04,hw-0.04,hz0+0.36,hz1-0.06,BLACK,0.01)
    box(hx1-0.01,hx1+0.03,-hw+0.04,hw-0.04,hz0+0.04,hz0+0.2,BLACK,0.01)
    for i in range(5): box(hx1+0.025,hx1+0.04,-hw+0.08,hw-0.08,hz0+0.4+i*0.04,hz0+0.42+i*0.04,DARK,0.0)
    for s_ in (-0.22,0.22): box(hx1+0.01,hx1+0.05,s_-0.08,s_+0.08,hz0+0.23,hz0+0.33,LAMP,0.01)
    # kaput yanında beyaz panel ve krom şeritler
    box(hx0+1.0,hx1-0.35,-hw-0.006,-hw+0.002,hz1-0.32,hz1-0.12,WHITE,0.01)
    for i in range(3): box(hx0+1.02,hx1-0.37,-hw-0.012,-hw,hz1-0.29+i*0.055,hz1-0.27+i*0.055,CHROME,0.0)
    box(hx1-0.32,hx1-0.2,-hw-0.01,-hw,hz1-0.32,hz1-0.12,WHITE,0.005)
    nose=hx1+0.04
    box(hx1-0.4,hx1+0.1,-0.3,0.3,0.5,hz0,DARK,0.03)
elif S['nose'] in ('modern','case'):
    # büyük siyah ön panel (yan ve ön)
    fx=hx1-0.62 if S['nose']=='modern' else hx1-0.78
    panel=[(fx,hz0+0.2),(fx+0.06,hz1-0.1),(hx1-0.2,hz1-0.2),(hx1+0.01,hz1-0.3),(hx1+0.01,hz0+0.2)]
    prism(panel,-hw-0.012,-hw+0.01,BLACK,0.02)
    prism(panel,hw-0.01,hw+0.012,BLACK,0.02)
    box(hx1-0.01,hx1+0.03,-hw+0.03,hw-0.03,hz0+0.06,hz1-0.3,BLACK,0.02)
    for i in range(4): box(fx+0.1,hx1-0.12,-hw-0.02,-hw-0.008,hz0+0.26+i*0.07,hz0+0.28+i*0.07,DARK,0.0)
    # dikey sıralı farlar
    for j in range(3): cyl((hx1+0.03,-0.24,hz0+0.2+j*0.09),0.035,0.03,LAMP,'X'); cyl((hx1+0.03,0.24,hz0+0.2+j*0.09),0.035,0.03,LAMP,'X')
    nose=hx1+0.03
    box(hx1-0.45,hx1+0.1,-0.3,0.3,0.48,hz0,DARK,0.03)
# isim yazısı
if S['stripe']=='silver':
    prism([(hx0+0.25,hz1-0.2),(hx0+0.25,hz1-0.12),(hx1-0.62,hz1-0.24),(hx1-0.62,hz1-0.32)],-hw-0.01,-hw+0.002,SILVER,0.005)
    tx,tz=hx0+0.35,hz1-0.32
elif S['stripe']=='chrome' and S['nose']=='modern':
    prism([(hx0+0.2,hz1-0.12),(hx0+0.2,hz1-0.08),(hx1-0.6,hz1-0.2),(hx1-0.6,hz1-0.24)],-hw-0.01,-hw+0.002,CHROME,0.003)
    prism([(hx0+0.2,hz1-0.17),(hx0+0.2,hz1-0.15),(hx1-0.6,hz1-0.27),(hx1-0.6,hz1-0.29)],-hw-0.01,-hw+0.002,SILVER,0.003)
    tx,tz=hx0+0.3,hz1-0.33
elif S['nose']=='redblack':
    tx,tz=hx0+1.05,hz1-0.1
else:
    tx,tz=hx0+1.05,hz0+0.3
box(tx-0.03,tx+0.72,-hw-0.012,-hw+0.002,tz-0.02,tz+0.1,BLACK,0.006)
bpy.ops.object.text_add(location=(tx,-hw-0.018,tz),rotation=(math.pi/2,0,0))
t=bpy.context.object; t.data.body=S['name']; t.data.size=0.085; t.data.extrude=0.002; setmat(t,WHITE); B(t)
# ön ağırlıklar
wx=nose+0.02
box(wx,wx+0.07,-0.44,0.44,0.46,0.84,STEEL,0.01)
n_=6; 
for j in range(n_):
    y=-0.46+j*(0.92/n_)
    if S['weights']=='#efece4':
        prism([(wx+0.05,0.5),(wx+0.05,0.84),(wx+0.3,0.84),(wx+0.36,0.78),(wx+0.36,0.56),(wx+0.3,0.5)],y,y+0.92/n_-0.02,WEIGHT,0.03)
    else:
        prism([(wx+0.05,0.5),(wx+0.05,0.82),(wx+0.33,0.82),(wx+0.38,0.74),(wx+0.38,0.6),(wx+0.33,0.5)],y,y+0.92/n_-0.02,WEIGHT,0.02)
box(wx+0.08,wx+0.34,-0.05,0.05,0.84,0.9,STEEL,0.01)
# ---------- arka çamurluk ----------
yf=S['rw']/2+0.56
def fender_arc(yc,side,a0,a1,R,w,mm,lip=0.12):
    me=bpy.data.meshes.new('f'); o=bpy.data.objects.new('f',me); sc.collection.objects.link(o)
    bm=bmesh.new(); N=48; ring=[]
    for k in range(N+1):
        a=a0+(a1-a0)*k/N; x=math.cos(a)*R; z=RR+math.sin(a)*R
        ring.append((bm.verts.new((x,yc-w/2,z)),bm.verts.new((x,yc+w/2,z))))
    for k in range(N): bm.faces.new((ring[k][0],ring[k+1][0],ring[k+1][1],ring[k][1]))
    yy=yc-w/2*side
    for k in range(N):
        a=a0+(a1-a0)*k/N; b=a0+(a1-a0)*(k+1)/N; r2=R-lip
        p=[(math.cos(a)*R,yy,RR+math.sin(a)*R),(math.cos(b)*R,yy,RR+math.sin(b)*R),(math.cos(b)*r2,yy,RR+math.sin(b)*r2),(math.cos(a)*r2,yy,RR+math.sin(a)*r2)]
        bm.faces.new([bm.verts.new(q) for q in p])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.0005)
    bm.to_mesh(me); bm.free(); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.035
    setmat(o,mm)
    for p_ in o.data.polygons: p_.use_smooth=True
    return B(o)
for yc,side in ((-yf,1),(yf,-1)):
    if S['fender']=='steyr':
        fender_arc(yc,side,math.radians(5),math.radians(172),RR+0.11,S['rw']+0.1,PAINT,0.13)
        box(-0.15,0.62,yc-0.05,yc+0.05,RR*2+0.0,RR*2+0.05,PAINT,0.01)
    elif S['fender']=='flat':
        w=S['rw']+0.12; top=RR*2+0.08
        prism([(-RR-0.05,top-0.04),(-RR-0.05,top+0.04),(RR*0.82,top+0.04),(RR*0.82,RR+0.18),(RR*0.74,RR+0.18),(RR*0.74,top-0.04)],yc-w/2,yc+w/2,PAINT,0.02)
        yo=yc-side*w/2
        prism([(-0.05,RR+0.35),(-0.05,top),(RR*0.8,top),(RR*0.8,RR+0.25)],yo-0.012,yo+0.012,PAINT,0.01)
        box(RR*0.55,RR*0.7,yo-0.03*side-0.01,yo-0.03*side+0.01,top-0.12,top-0.05,AMBER,0.005)
    else:  # modern: büyük kavisli kabin çamurluğu
        fender_arc(yc,side,math.radians(-8),math.radians(168),RR+0.12,S['rw']+0.12,PAINT,0.2)
        box(RR*0.75,RR*1.05,yc-0.05,yc+0.05,RR+0.05,RR+0.2,BLACK,0.01)
# ---------- sürücü yeri ----------
box(-0.5,hx0,-0.6,0.6,1.1,1.16,DARK,0.01)
prism([(-0.3,1.18),(-0.3,1.3),(0.12,1.32),(0.16,1.2)],-0.22,0.22,SEAT,0.05)
prism([(-0.36,1.26),(-0.42,1.7),(-0.26,1.72),(-0.2,1.28)],-0.22,0.22,SEAT,0.05)
o=cyl((0.6,0,1.42),0.035,0.62,DARK,'Z'); o.rotation_euler=(0,math.radians(-30),0)
bpy.ops.mesh.primitive_torus_add(major_radius=0.2,minor_radius=0.022,location=(0.45,0,1.7),rotation=(0,math.radians(-30),0))
o=bpy.context.object; setmat(o,BLACK); B(o)
# basamak merdiveni
for i in range(2): box(0.55,0.85,-0.62,-0.5,0.55+i*0.25,0.58+i*0.25,BLACK,0.01)
tube([(0.56,-0.6,0.5),(0.56,-0.6,1.1)],0.015,BLACK); tube([(0.84,-0.6,0.5),(0.84,-0.6,1.1)],0.015,BLACK)
# ---------- egzoz ----------
ex,ey,ez0,ez1=S['exh']
cyl((ex,ey,(ez0+ez1)/2),0.05,ez1-ez0,BLACK,'Z'); cyl((ex,ey,ez1-0.02),0.06,0.05,BLACK,'Z')
cyl((ex,ey,ez0+0.35),0.075,0.4,mat('ehs','#1a1a1a',0.6),'Z')
# ---------- tente / ROPS / kabin ----------
if S['roof']=='canopy_posts':
    for y in (-0.52,0.52):
        tube([(-0.5,y,1.1),(-0.5,y,2.36)],0.035,POST)
    tube([(-0.5,-0.52,2.36),(-0.5,0.52,2.36)],0.03,POST)
    prism([(-0.82,2.36),(-0.82,2.42),(1.0,2.42),(1.0,2.36)],-0.64,0.64,ROOF,0.03)
    box(-0.82,1.0,-0.65,0.65,2.32,2.37,STEEL,0.01)
    cyl((0.85,-0.3,2.47),0.07,0.1,LAMP,'X'); box(0.75,0.82,-0.34,-0.26,2.42,2.52,BLACK,0.01)
elif S['roof']=='rops':
    for y in (-0.52,0.52):
        bezier_tube([(-0.48,y,1.75),(-0.48,y,2.3),(-0.3,y,2.42),(0.5,y,2.42)],0.042,POST)
        bezier_tube([(0.3,y,2.42),(0.55,y,2.3),(0.62,y*0.9,1.85)],0.03,POST)
    tube([(-0.48,-0.52,2.0),(-0.48,0.52,2.0)],0.035,POST)
    # kubbe tavan
    me=bpy.data.meshes.new('roof'); o=bpy.data.objects.new('roof',me); sc.collection.objects.link(o)
    bm=bmesh.new(); NX,NY=16,12; vs=[]
    for i in range(NX+1):
        row=[]
        for j in range(NY+1):
            x=-0.85+1.95*i/NX; y=-0.68+1.36*j/NY
            z=2.46+0.1*(1-((2*i/NX-1)**2))*(1-0.5*(2*j/NY-1)**2)
            row.append(bm.verts.new((x,y,z)))
        vs.append(row)
    for i in range(NX):
        for j in range(NY): bm.faces.new((vs[i][j],vs[i+1][j],vs[i+1][j+1],vs[i][j+1]))
    bm.to_mesh(me); bm.free(); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.05; setmat(o,ROOF)
    for p_ in o.data.polygons: p_.use_smooth=True
    B(o)
    cyl((-0.3,-0.56,2.26),0.05,0.09,AMBER,'Z'); box(0.35,0.4,-0.62,-0.58,1.9,2.08,BLACK,0.01)
elif S['roof']=='cab':
    cz0,cz1=1.16,2.42; cx0,cx1=-0.58,1.0
    box(cx0,cx1,-0.62,0.62,cz0,cz1,GLASS,0.0)
    for (px) in (cx0,0.3,cx1):
        for py in (-0.62,0.62): box(px-0.035,px+0.035,py-0.035,py+0.035,cz0,cz1,POST,0.01)
    box(cx0-0.02,cx1+0.02,-0.64,-0.6,cz0-0.02,cz0+0.06,POST,0.01)
    box(cx0-0.02,cx1+0.02,0.6,0.64,cz0-0.02,cz0+0.06,POST,0.01)
    tube([(0.45,-0.63,1.75),(0.52,-0.63,1.75)],0.012,BLACK)   # kapı kolu
    prism([(cx0-0.15,cz1),(cx0-0.12,cz1+0.12),(cx0+0.1,cz1+0.17),(cx1+0.05,cz1+0.17),(cx1+0.2,cz1+0.1),(cx1+0.2,cz1-0.02),(cx1,cz1-0.02)],-0.72,0.72,ROOF,0.05)
    box(cx0-0.12,cx1+0.18,-0.73,0.73,cz1-0.04,cz1+0.01,BLACK,0.01)
    for s_ in (-0.4,0.4): cyl((cx1+0.2,s_,cz1+0.06),0.05,0.03,LAMP,'X')
    tube([(cx1+0.02,-0.62,2.15),(cx1+0.18,-0.86,2.15)],0.012,BLACK)
    box(cx1+0.15,cx1+0.2,-0.92,-0.82,1.88,2.12,BLACK,0.01)
    if S.get('beacon'):
        cyl((0.65,-0.15,cz1+0.24),0.03,0.12,BLACK,'Z'); cyl((0.65,-0.15,cz1+0.36),0.07,0.14,AMBER,'Z')
        tube([(-0.2,0.3,cz1+0.17),(-0.25,0.3,cz1+0.6)],0.006,BLACK)  # anten
# ön çamurluk (4x4)
if S['ffender']:
    FF=mat('ff',S['ffender'],0.45)
    me=bpy.data.meshes.new('ff'); o=bpy.data.objects.new('ff',me); sc.collection.objects.link(o)
    bm=bmesh.new(); R=FR+0.08; w=S['fw']+0.08; N=30; a0,a1=math.radians(15),math.radians(165); ring=[]
    yc=-(S['fw']/2+0.5)
    for k in range(N+1):
        a=a0+(a1-a0)*k/N; ring.append((bm.verts.new((WB+math.cos(a)*R,yc-w/2,FR+math.sin(a)*R)),bm.verts.new((WB+math.cos(a)*R,yc+w/2,FR+math.sin(a)*R))))
    for k in range(N): bm.faces.new((ring[k][0],ring[k+1][0],ring[k+1][1],ring[k][1]))
    bm.to_mesh(me); bm.free(); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.03; setmat(o,FF)
    for p_ in o.data.polygons: p_.use_smooth=True
    B(o); tube([(WB,yc+0.05,FR+0.05),(WB,yc+0.05,FR+R-0.02)],0.02,BLACK)
# ---------- tekerlek ----------
def tire(r,w,rim_r,lugs,rimm):
    objs=[]
    sec=(r-rim_r)*0.5
    bpy.ops.mesh.primitive_torus_add(major_radius=rim_r+sec*0.95,minor_radius=sec,major_segments=72,minor_segments=24,rotation=(math.pi/2,0,0))
    o=bpy.context.object; o.scale=(1,1,1); 
    o.scale=(1, (w/2)/sec, 1) if False else (1,1,1)
    bpy.ops.object.transform_apply(rotation=True)
    o.scale=(1,(w/2)/sec,1); bpy.ops.object.transform_apply(scale=True)
    setmat(o,RUBBER); bpy.ops.object.shade_smooth(); objs.append(o)
    for k in range(lugs):
        a=2*math.pi*k/lugs
        for side in (-1,1):
            bpy.ops.mesh.primitive_cube_add(); l=bpy.context.object; l.scale=(r*0.055,w*0.26,r*0.07); bpy.ops.object.transform_apply(scale=True)
            aa=a+side*0.07
            l.location=(math.cos(aa)*(r*0.955),side*w*0.22,math.sin(aa)*(r*0.955)); l.rotation_euler=(side*0.0,-aa,side*0.35)
            md=l.modifiers.new('b','BEVEL'); md.width=0.014; md.segments=2; setmat(l,RUBBER); objs.append(l)
    objs.append(cyl((0,-w*0.02,0),rim_r,w*0.92,rimm,body=False,verts=48))
    objs.append(cyl((0,-w*0.47,0),rim_r*0.98,0.02,DARK,body=False,verts=48))
    objs.append(cyl((0,-w*0.49,0),rim_r*0.9,0.02,rimm,body=False,verts=48))
    objs.append(cyl((0,-w*0.53,0),rim_r*0.55,0.06,rimm,body=False,verts=40))
    objs.append(cyl((0,-w*0.58,0),rim_r*0.3,0.06,DARK,body=False,verts=32))
    objs.append(cyl((0,-w*0.62,0),rim_r*0.14,0.06,STEEL,body=False,verts=24))
    for k in range(8):
        a=2*math.pi*k/8; objs.append(cyl((math.cos(a)*rim_r*0.42,-w*0.57,math.sin(a)*rim_r*0.42),0.022,0.04,STEEL,'Y',12,False))
    for k in range(8):
        a=2*math.pi*k/8+0.39; objs.append(cyl((math.cos(a)*rim_r*0.72,-w*0.5,math.sin(a)*rim_r*0.72),rim_r*0.07,0.03,DARK,'Y',16,False))
    bpy.ops.object.select_all(action='DESELECT')
    for q in objs: q.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); j=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return j
rearW=tire(RR,S['rw'],RR*0.58,S['lugs'][0],RIM); frontW=tire(FR,S['fw'],FR*0.58,S['lugs'][1],FRIM)
ryN=-yf; fyN=-(S['fw']/2+0.5)
rearW.location=(0,ryN,RR); frontW.location=(WB,fyN,FR)
# ---------- ışık ----------
def light(name,energy,rot,ang):
    L=bpy.data.lights.new(name,'SUN'); L.energy=energy; L.angle=ang
    o=bpy.data.objects.new(name,L); sc.collection.objects.link(o); o.rotation_euler=rot
light('key',4.0,(math.radians(50),math.radians(-15),math.radians(-30)),math.radians(8))
light('fill',1.2,(math.radians(70),math.radians(15),math.radians(150)),math.radians(30))
light('rim',2.0,(math.radians(-60),0,math.radians(15)),math.radians(10))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
w.node_tree.nodes['Background'].inputs['Color'].default_value=(0.6,0.66,0.75,1); w.node_tree.nodes['Background'].inputs['Strength'].default_value=0.6
YAW=math.radians(0); ELEV=math.radians(5)
cd=bpy.data.cameras.new('cam'); cd.type='ORTHO'; cam=bpy.data.objects.new('cam',cd); sc.collection.objects.link(cam); sc.camera=cam
dirv=Vector((math.sin(YAW)*math.cos(ELEV),-math.cos(YAW)*math.cos(ELEV),math.sin(ELEV)))
W_M,H_M=5.4,3.3
center=Vector((1.3,0,1.45)); cam.location=center+dirv*20; cam.rotation_euler=(-dirv).to_track_quat('-Z','Y').to_euler()
cd.ortho_scale=W_M; sc.render.resolution_x=int(W_M*PPM); sc.render.resolution_y=int(H_M*PPM)
bpy.context.view_layer.update()
def proj(p):
    v=world_to_camera_view(sc,cam,Vector(p)); return [round(v.x*sc.render.resolution_x,2), round((1-v.y)*sc.render.resolution_y,2)]
meta={'ppm':PPM,'w':sc.render.resolution_x,'h':sc.render.resolution_y,'origin':proj((0,0,0)),
 'rearN':proj((0,ryN,RR)),'rearF':proj((0,-ryN,RR)),'frontN':proj((WB,fyN,FR)),'frontF':proj((WB,-fyN,FR)),
 'ex':proj((ex,ey,ez1)),'hitch':proj((-0.95,0,0.42)),'RR':RR,'FR':FR,'WB':WB,'nose':wx+0.38,'name':S['name']}
def render(path): sc.render.filepath=path; bpy.ops.render.render(write_still=True)
rearW.hide_render=True; frontW.hide_render=True
render(os.path.join(OUT,KEY+'_body.png'))
if len(args)>2 and args[2]=='bodyonly':
    json.dump(meta,open(os.path.join(OUT,KEY+'.json'),'w')); sys.exit(0)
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
json.dump(meta,open(os.path.join(OUT,KEY+'.json'),'w'),indent=1); print('META done')
