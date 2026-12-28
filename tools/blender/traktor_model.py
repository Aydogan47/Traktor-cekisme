# Traktör Çekişme — gerçekçi traktör modelleri (Blender / Cycles, CPU)
#   python traktor_model.py -- CIKTI t1            gövde (beyaz boya + siyah boya geçişi, EXR)
#   python traktor_model.py -- CIKTI wheels        ortak lastik, jant, palet ve ağırlık kareleri
#   python traktor_model.py -- CIKTI romork        çekiş römorku
#   python traktor_model.py -- CIKTI t1 onizleme   tek hızlı PNG
# Tasarımlar Red Hill Friends'e özgüdür; gerçek marka, logo ya da birebir model yoktur.
import bpy, bmesh, math, json, sys, os
from math import sin, cos, pi, radians as rad
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
args = sys.argv[sys.argv.index('--') + 1:]
OUT, KEY = args[0], args[1]
PREVIEW = len(args) > 2 and args[2] == 'onizleme'
PPM = 200
os.makedirs(OUT, exist_ok=True)

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

# rr/fr/wb değerleri www/physics.js ile aynı olmalı
SPECS = {
 't1': dict(name='TOPRAK 60', paint='#e0531a', rr=.82, fr=.50, wb=2.45, kind='open', top='flat', hz=1.56, nose='round', deco='line', trim='#dcd3bd', tires=('tarim', 'kaburga'), rim='klasik', rimcol='#efe6d2', open_engine=True),
 't2': dict(name='BEREKET 75', paint='#b81f17', rr=.86, fr=.52, wb=2.55, kind='open', top='dome', hz=1.63, nose='square', deco='panel', trim='#dcd8cc', tires=('tarim', 'kaburga'), rim='klasik', rimcol='#c9ccd0', open_engine=True),
 't3': dict(name='KARTAL 90', paint='#1c5aa6', rr=.92, fr=.66, wb=2.60, kind='cab', hz=1.66, drop=.17, nose='slope', deco='swoosh', trim='#e9edf0', tires=('tarim', 'on4x4'), rim='klasik', rimcol='#d9dcdf', ffender=True, cabx=(-.66, .92)),
 't4': dict(name='YILDIRIM 100', paint='#2c7a35', rr=.98, fr=.62, wb=2.50, kind='cab', hz=1.72, drop=.26, nose='slope', deco='blackside', trim='#d9d9d2', tires=('tarim', 'on4x4'), rim='agir', rimcol='#c4c8cb', ffender=True, beacon=True, cabx=(-.68, .92)),
 't5': dict(name='KARTAL 100', paint='#8f1d20', rr=.88, fr=.56, wb=3.02, kind='cab', hz=1.67, drop=.08, nose='round', deco='twin', trim='#f0ead8', tires=('tarim', 'on4x4'), rim='klasik', rimcol='#e8dfc6', stacks=1, roof='#26282b', ffender=True, beacon=True),
 't6': dict(name='PEHLİVAN 125', paint='#51687d', rr=.92, fr=.68, wb=2.95, kind='cab', hz=1.80, drop=.12, nose='square', deco='blackside', trim='#ffb21a', tires=('tarim', 'on4x4'), rim='agir', rimcol='#e6a51c', stacks=2, bullbar='#202224', ffender=True, led=True),
 't7': dict(name='YILDIRIM 150', paint='#e6b10f', rr=.90, fr=.48, wb=2.92, kind='cab', hz=1.72, drop=.34, nose='slope', deco='checker', trim='#17181a', tires=('yaris', 'kaburga'), rim='yaris', rimcol='#35383c', stacks=2, spoiler=True, roof='#1b1c1e'),
 't8': dict(name='KIZIL 185', paint='#8a1a12', rr=.92, fr=.54, wb=2.98, kind='cab', hz=1.80, drop=.06, nose='square', deco='chrome', trim='#e7e3d8', tires=('tarim', 'on4x4'), rim='agir', rimcol='#d8dbde', stacks=2, bullbar='#d5d9dd', duals=True, ffender=True, beacon=True),
 't9': dict(name='TİTAN 230', paint='#232427', rr=.95, fr=.38, wb=3.18, kind='cage', hz=1.46, nose='wedge', deco='pin', trim='#d8242a', tires=('yaris', 'kaburga'), rim='yaris', rimcol='#c9ced3', stacks=2, blower=True, duals=True),
 't10': dict(name='CANAVAR 300', paint='#b5231a', rr=.95, fr=.54, wb=3.08, kind='cab', hz=1.80, drop=.10, nose='square', deco='flames', trim='#ff9a1a', tires=('yaris', 'on4x4'), rim='yaris', rimcol='#c9ced3', stacks=3, bullbar='#e0a31a', blower=True, duals=True, led=True),
 't11': dict(name='BOZKURT 380', paint='#1f4b82', rr=.92, fr=.58, wb=3.05, kind='cab', hz=1.84, drop=.24, nose='armor', deco='bolt', trim='#cfe6f5', tires=('palet', 'on4x4'), rim='agir', rimcol='#8d99a5', stacks=3, bullbar='#25282c', blower=True, tracked=True, led=True),
 't12': dict(name='ALTIN EFSANE', paint='#d79a10', rr=.96, fr=.56, wb=3.15, kind='cab', hz=1.82, drop=.12, nose='round', deco='legend', trim='#141414', tires=('yaris', 'on4x4'), rim='yaris', rimcol='#e8c04a', stacks=4, bullbar='#d9dde1', blower=True, spoiler=True, duals=True, roof='#17181a', beacon=True),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = 40 if PREVIEW else 64
sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 12
sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.use_persistent_data = True

# ------------------------------------------------ malzemeler
def node_mat(name, col, rough=.45, metal=0., coat=0., bump=0., bscale=60., dirt=0., vary=0.):
    if KEY == 'wheels': dirt = 0; bump *= .4     # dönen parçada sabit leke olmasın
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; b = N['Principled BSDF']
    base = (*(srgb(col) if isinstance(col, str) else col), 1)
    b.inputs['Base Color'].default_value = base
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06
    geo = N.new('ShaderNodeNewGeometry')
    if bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 5
        L.new(geo.outputs['Position'], n.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01
        L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    if dirt:
        # toz ve kuru çamur: aşağıda ve köşelerde daha yoğun
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .25; mr.inputs['From Max'].default_value = 1.35
        mr.inputs['To Min'].default_value = 1.; mr.inputs['To Max'].default_value = .06; L.new(sep.outputs[2], mr.inputs['Value'])
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 5.5; n2.inputs['Detail'].default_value = 8; n2.inputs['Roughness'].default_value = .68
        L.new(geo.outputs['Position'], n2.inputs['Vector'])
        r2 = N.new('ShaderNodeMapRange'); r2.inputs['From Min'].default_value = .36; r2.inputs['From Max'].default_value = .68; L.new(n2.outputs[0], r2.inputs['Value'])
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .07; ao.samples = 4
        inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.1; L.new(ao.outputs['AO'], inv.inputs[1])
        a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; L.new(mr.outputs[0], a.inputs[0]); L.new(r2.outputs[0], a.inputs[1])
        s = N.new('ShaderNodeMath'); s.operation = 'MULTIPLY_ADD'; L.new(inv.outputs[0], s.inputs[0]); s.inputs[1].default_value = .35; L.new(a.outputs[0], s.inputs[2])
        f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.use_clamp = True; L.new(s.outputs[0], f.inputs[0]); f.inputs[1].default_value = dirt
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = base; mx.inputs[7].default_value = (*srgb('#8a6a48'), 1)
        L.new(f.outputs[0], mx.inputs[0]); L.new(mx.outputs[2], b.inputs['Base Color'])
        ro = N.new('ShaderNodeMapRange'); ro.inputs['To Min'].default_value = rough; ro.inputs['To Max'].default_value = .9
        L.new(f.outputs[0], ro.inputs['Value']); L.new(ro.outputs[0], b.inputs['Roughness'])
        if coat:
            cr = N.new('ShaderNodeMapRange'); cr.inputs['To Min'].default_value = coat; cr.inputs['To Max'].default_value = 0.
            L.new(f.outputs[0], cr.inputs['Value']); L.new(cr.outputs[0], b.inputs['Coat Weight'])
        m['mix'] = mx.name
    return m
def setcol(m, col):
    N = m.node_tree.nodes; c = (*col, 1)
    N['Principled BSDF'].inputs['Base Color'].default_value = c
    if 'mix' in m: N[m['mix']].inputs[6].default_value = c

PAINT = node_mat('paint', (.8, .8, .8), .45, 0, .5, 0, 0, .42)
def curved(m):
    # düz sac yüzeylere hafif bombe: gökyüzü ve ufuk yansıması kaporta gibi kırılır
    nt = m.node_tree; N = nt.nodes; L = nt.links; g = N.new('ShaderNodeNewGeometry')
    p = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], p.inputs[0]); q = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], q.inputs[0])
    ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(q.outputs[1], ab.inputs[0])
    mk = N.new('ShaderNodeMapRange'); mk.inputs['From Min'].default_value = .85; mk.inputs['From Max'].default_value = .99; L.new(ab.outputs[0], mk.inputs['Value'])
    t = N.new('ShaderNodeMath'); t.operation = 'SUBTRACT'; L.new(p.outputs[2], t.inputs[0]); t.inputs[1].default_value = 1.27
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; L.new(t.outputs[0], k.inputs[0]); k.inputs[1].default_value = 1.0
    f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; L.new(k.outputs[0], f.inputs[0]); L.new(mk.outputs[0], f.inputs[1])
    c = N.new('ShaderNodeCombineXYZ'); L.new(f.outputs[0], c.inputs[2])
    a = N.new('ShaderNodeVectorMath'); a.operation = 'ADD'; L.new(g.outputs['Normal'], a.inputs[0]); L.new(c.outputs[0], a.inputs[1])
    n = N.new('ShaderNodeVectorMath'); n.operation = 'NORMALIZE'; L.new(a.outputs[0], n.inputs[0])
    b = N['Principled BSDF']; L.new(n.outputs[0], b.inputs['Normal']); L.new(n.outputs[0], b.inputs['Coat Normal'])
if KEY != 'wheels': curved(PAINT)
IRON = node_mat('iron', '#565a5e', .5, .3, 0, .35, 90, .55)
CAST = node_mat('cast', '#74797d', .48, .4, 0, .5, 70, .45)
STEEL = node_mat('steel', '#8b9094', .33, .9, 0, .08, 120, .35)
CHROME = node_mat('chrome', '#f0f2f4', .07, 1.)
BLACK = node_mat('black', '#121314', .42, 0, 0, .06, 150, .3)
PLASTIC = node_mat('plastic', '#1b1c1e', .55, 0, 0, .12, 220, .35)
RUBBER = node_mat('rubber', '#1c1b1a' if KEY != 'wheels' else '#2b2724', .72, 0, 0, .25, 45, .55)
HOSE = node_mat('hose', '#0f0f10', .5)
SEAT = node_mat('seat', '#24211f', .62, 0, 0, .3, 160)
LAMP = node_mat('lamp', '#f7f3e4', .05, .2, 1.)
AMBER = node_mat('amber', '#ff7a00', .12, 0, 1.)
REDL = node_mat('redl', '#c01010', .12, 0, 1.)
YEL = node_mat('yel', '#d9a51c', .4, 0, .4)
BRASS = node_mat('brass', '#b08a45', .3, .9)
SKIN = node_mat('skin', '#c08a65', .55); SHIRT = node_mat('shirt', '#3f5f86', .85, 0, 0, .3, 200)
JEAN = node_mat('jean', '#27344a', .9, 0, 0, .3, 200); CAP = node_mat('cap', '#d8b04a', .8); BOOT = node_mat('boot', '#2c211a', .6)
SUIT = node_mat('suit', '#b3201c', .6); HELM = node_mat('helm', '#f0f0ee', .15, 0, 1.)
def glass():
    m = bpy.data.materials.new('glass'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); t = N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.86, .92, .91, 1)
    g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .02; g.inputs[0].default_value = (.9, .95, 1, 1)
    mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .11
    nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); return m
GLASS = glass()
_mc = {}
def flat(col, rough=.4, coat=.3, metal=0.):
    k = (col, rough, coat, metal)
    if k not in _mc: _mc[k] = node_mat('f' + col, col, rough, metal, coat, 0, 0, .3)
    return _mc[k]

# ------------------------------------------------ geometri yardımcıları
BODY = []
def reg(o, m, smooth=True, body=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if smooth and hasattr(o.data, 'polygons'):
        for p in o.data.polygons: p.use_smooth = True
    if body: BODY.append(o)
    return o
def bevel(o, w, seg=3):
    if w > 0:
        d = o.modifiers.new('b', 'BEVEL'); d.width = w; d.segments = seg; d.limit_method = 'ANGLE'; d.angle_limit = rad(35); d.harden_normals = False
    return o
def newmesh(verts, faces, m, bev=0., seg=3, body=True, smooth=True, solid=0.):
    me = bpy.data.meshes.new('m'); me.from_pydata(verts, [], faces); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if solid: d = o.modifiers.new('s', 'SOLIDIFY'); d.thickness = solid; d.offset = 0
    bevel(o, bev, seg); reg(o, m, smooth, body)
    if smooth and bev == 0 and not solid: sharp(o)
    elif smooth: d = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); d.keep_sharp = True
    return o
def sharp(o, ang=38):
    bm = bmesh.new(); bm.from_mesh(o.data)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > rad(ang): e.smooth = False
    bm.to_mesh(o.data); bm.free()
def box(x0, x1, y0, y1, z0, z1, m, bev=.012, seg=2, body=True):
    x0, x1 = sorted((x0, x1)); y0, y1 = sorted((y0, y1)); z0, z1 = sorted((z0, z1))
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return newmesh(v, [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)], m, min(bev, .45 * min(x1-x0, y1-y0, z1-z0)), seg, body)
def prism(pts, y0, y1, m, bev=.015, seg=3, body=True):
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))] + [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
    return newmesh(v, f, m, bev, seg, body)
def lathe(c, prof, m, axis='Y', seg=48, body=True, cap=True):
    # prof: (yarıçap, eksen boyunca konum)
    v = []; f = []; n = len(prof)
    for i in range(seg):
        a = 2*pi*i/seg
        for r, h in prof:
            p = {'Y': (cos(a)*r, h, sin(a)*r), 'X': (h, cos(a)*r, sin(a)*r), 'Z': (cos(a)*r, sin(a)*r, h)}[axis]
            v.append((c[0]+p[0], c[1]+p[1], c[2]+p[2]))
    for i in range(seg):
        j = (i+1) % seg
        for k in range(n-1): f.append((i*n+k, j*n+k, j*n+k+1, i*n+k+1))
    for k in (0, n-1):
        if cap and prof[k][0] > 1e-5: f.append(tuple(i*n+k for i in range(seg)))
    return newmesh(v, f, m, 0, 0, body)
def cyl(c, r, d, m, axis='Y', seg=32, bev=.006, body=True):
    b = min(bev, r*.4, d*.4); h = d/2
    return lathe(c, [(r-b, -h), (r, -h+b), (r, h-b), (r-b, h)], m, axis, seg, body)
def tube(pts, r, m, smooth=True, body=True):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    if smooth and len(pts) > 2:
        cu.resolution_u = 10; sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
        for i, p in enumerate(pts): b = sp.bezier_points[i]; b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    else:
        sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    o = bpy.data.objects.new('t', cu); sc.collection.objects.link(o); cu.materials.append(m)
    if body: BODY.append(o)
    return o
def rodbent(pts, r, m, bend=.07):
    # köşeleri yuvarlatılmış boru
    P = [Vector(p) for p in pts]; out = [P[0]]
    for i in range(1, len(P)-1):
        a = (P[i-1]-P[i]); b = (P[i+1]-P[i]); d = min(bend, a.length*.45, b.length*.45); a = P[i]+a.normalized()*d; b = P[i]+b.normalized()*d
        for k in range(7): t = k/6; out.append(a*(1-t)**2 + P[i]*2*t*(1-t) + b*t*t)
    out.append(P[-1]); return tube([tuple(p) for p in out], r, m, False)
FONT = None
for f_ in ('/usr/share/fonts/opentype/inter/Inter-ExtraBoldItalic.otf', '/usr/share/fonts/opentype/inter/Inter-SemiBoldItalic.otf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
    if os.path.exists(f_): FONT = bpy.data.fonts.load(f_); break
def text(s, x, y, z, size, m, align='LEFT'):
    cu = bpy.data.curves.new('tx', 'FONT'); cu.body = s; cu.size = size; cu.extrude = .0015; cu.align_x = align
    if FONT: cu.font = FONT
    o = bpy.data.objects.new('tx', cu); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (pi/2, 0, 0); cu.materials.append(m); BODY.append(o); return o
def bolt(x, y, z, r=.012, m=None, axis='Y'): cyl((x, y, z), r, .014, m or STEEL, axis, 6, .002)
def loft(secs, m, crown=.02, n=9):
    # secs: (x, yarı genişlik, alt z, üst z, üst köşe yarıçapı)
    v = []; f = []; K = None
    for x, w, zb, zt, r in secs:
        r = min(r, w*.95, (zt-zb)*.9); ring = [(x, -w, zb), (x, -w*1.006, zb+(zt-r-zb)*.5)]
        for i in range(n+1): a = pi - (pi/2)*i/n; ring.append((x, -w+r+cos(a)*r, zt-r+sin(a)*r))
        for i in range(1, 6): y = (-w+r)*(1-i/3) if i <= 3 else (w-r)*((i-3)/3); ring.append((x, y, zt+crown*(1-(y/max(w-r, .01))**2)))
        for i in range(n+1): a = pi/2 - (pi/2)*i/n; ring.append((x, w-r+cos(a)*r, zt-r+sin(a)*r))
        ring += [(x, w*1.006, zb+(zt-r-zb)*.5), (x, w, zb)]
        K = len(ring); v += ring
    for s in range(len(secs)-1):
        for k in range(K-1): f.append((s*K+k, s*K+k+1, (s+1)*K+k+1, (s+1)*K+k))
    f.append(tuple(range(K))); f.append(tuple((len(secs)-1)*K+k for k in range(K)))
    return newmesh(v, f, m, 0)
def capsule(a, b, ra, rb, m):
    a = Vector(a); b = Vector(b); d = (b-a); L = d.length; prof = []
    for i in range(7): t = -pi/2+pi/2*i/6; prof.append((max(cos(t)*ra, 0), sin(t)*ra))
    for i in range(7): t = pi/2*i/6; prof.append((max(cos(t)*rb, 0), L+sin(t)*rb))
    o = lathe((0, 0, 0), prof, m, 'Z', 20); o.location = a; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o

# ------------------------------------------------ ışık ve kamera
def world():
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; L = nt.links
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 7; ns.inputs['Detail'].default_value = 4; L.new(tc.outputs['Generated'], ns.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L.new(ns.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = .07; L.new(sp.outputs[2], ad.inputs[2])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1; L.new(ad.outputs[0], mr.inputs['Value'])
    cr = N.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements
    stops = [(0, (.10, .07, .045)), (.49, (.20, .14, .09)), (.515, (.05, .06, .035)), (.545, (.07, .085, .05)), (.565, (.80, .78, .73)), (.66, (.62, .70, .82)), (.80, (.50, .66, .92)), (1, (.36, .52, .85))]
    e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = 1, (*stops[-1][1], 1)
    for p, c in stops[1:-1]: q = e.new(p); q.color = (*c, 1)
    L.new(mr.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = .78
def light(energy, d, ang, col=(1, 1, 1)):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = energy; l.angle = rad(ang); l.color = col
    o = bpy.data.objects.new('s', l); sc.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
world()
light(3.1, (.42, .72, -.95), 3, (1, .95, .86))
light(.9, (-.5, .9, -.10), 25, (.85, .92, 1))
cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
def aim(center, wm, hm, elev):
    d = Vector((0, -cos(elev), sin(elev))); cam.location = Vector(center)+d*20; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = int(round(wm*PPM)); sc.render.resolution_y = int(round(hm*PPM)); cd.ortho_scale = max(wm, hm); bpy.context.view_layer.update()
def proj(p):
    v = world_to_camera_view(sc, cam, Vector(p)); return [round(v.x*sc.render.resolution_x, 2), round((1-v.y)*sc.render.resolution_y, 2)]
def render(name, png=False):
    s = sc.render.image_settings; s.file_format = 'PNG' if png else 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '8' if png else '16'
    sc.render.filepath = os.path.join(OUT, name + ('.png' if png else '.exr')); bpy.ops.render.render(write_still=True)
def passes(name):
    setcol(PAINT, (.8, .8, .8)); render(name+'_w'); setcol(PAINT, (0, 0, 0)); render(name+'_k')

# ------------------------------------------------ tekerlekler (yarıçap 1 birim, merkez 0,0,0)
RIMR = .56
def tire(kind, m=RUBBER, body=False):
    w = {'tarim': .52, 'on4x4': .56, 'kaburga': .42, 'yaris': .62}[kind]; O = []
    deep = kind != 'kaburga'
    c = .905 if deep else .985
    P = [(RIMR-.02, .40), (RIMR+.03, .47), (RIMR+.055, .475), (RIMR+.065, .465), (RIMR+.12, .492), (.74, .512), (.755, .518), (.765, .512), (.83, .505), (.885, .475), (c-.012, .40), (c, .25), (c+.004, 0)]
    prof = [(r, -y*w) for r, y in P] + [(r, y*w) for r, y in P[-2::-1]]
    O.append(lathe((0, 0, 0), prof, m, 'Y', 120, body, False))
    N = LUGS[kind]
    if deep:
        pitch = 2*pi/N; sweep = {'tarim': .95, 'on4x4': .9, 'yaris': .55}[kind]*pitch; ht = {'tarim': .115, 'on4x4': .125, 'yaris': .13}[kind]*pitch*2.1
        path = [(-.02, .995, 0.), (.12, .998, .30), (.25, .997, .58), (.37, .990, .80), (.455, .968, .95), (.505, .925, 1.02), (.522, .868, 1.05), (.515, .815, 1.06)]
        v = []; f = []
        for k in range(N):
            for s in (-1, 1):
                a0 = k*pitch + (pitch/2 if s > 0 else 0); b0 = len(v)
                for i, (y, r, t) in enumerate(path):
                    a = a0 + sweep*t; tk = ht*(.5+.10*(i > 3)); top = tk*.72; bot = tk*1.05; ri = min(r, c)-.05
                    for rr_, da in ((r, -top), (r, top), (ri, bot), (ri, -bot)): v.append((cos(a+da)*rr_, s*y*w, sin(a+da)*rr_))
                q = len(path)
                for i in range(q-1):
                    for e in range(4): f.append((b0+i*4+e, b0+i*4+(e+1) % 4, b0+(i+1)*4+(e+1) % 4, b0+(i+1)*4+e))
                f.append(tuple(b0+e for e in range(4))); f.append(tuple(b0+(q-1)*4+e for e in range(4)))
        o = newmesh(v, f, m, .008, 2, body); O.append(o)
    else:
        for y in (-.30, -.1, .1, .30): O.append(lathe((0, y*w, 0), [(.96, -.035), (1.0, -.026), (1.0, .026), (.96, .035)], m, 'Y', 120, body))
        v = []; f = []                                    # omuzda ince kesikler
        for k in range(N):
            a = 2*pi*k/N
            for s in (-1, 1):
                b0 = len(v)
                for r, y in ((.985, .40), (.90, .482), (.86, .50)):
                    for da in (-.022, .022): v.append((cos(a+da)*r, s*y*w, sin(a+da)*r))
                f += [(b0, b0+1, b0+3, b0+2), (b0+2, b0+3, b0+5, b0+4)]
        O.append(newmesh(v, f, m, 0, 0, body, solid=.02))
    return O
LUGS = {'tarim': 20, 'on4x4': 18, 'kaburga': 40, 'yaris': 22}
def rim(kind, w=.5):
    # 8'li simetri: 45 derecede bir tekrar eder
    O = []; A = lambda o: O.append(o); y = lambda t: -t*w
    A(lathe((0, 0, 0), [(RIMR+.012, y(.42)), (RIMR+.012, y(.485)), (RIMR-.012, y(.50)), (RIMR-.035, y(.485)), (RIMR-.05, y(.40)), (RIMR-.085, y(.36)), (RIMR-.10, y(.10)), (RIMR-.10, y(-.1))], PAINT, 'Y', 96, False, False))
    if kind == 'klasik':
        A(lathe((0, 0, 0), [(RIMR-.08, y(.12)), (.40, y(.15)), (.36, y(.22)), (.27, y(.30)), (.20, y(.31)), (0, y(.31))], PAINT, 'Y', 96, False))
        for k in range(8):
            a = 2*pi*(k+.5)/8; c = (cos(a)*.405, 0, sin(a)*.405)
            A(lathe((c[0], y(.155), c[2]), [(.047, .0), (.047, -.02), (.036, -.026), (.034, 0)], PAINT, 'Y', 20, False)); A(cyl((c[0], y(.165), c[2]), .034, .012, HOSE, 'Y', 20, .001, False))
    elif kind == 'agir':
        A(lathe((0, 0, 0), [(RIMR-.08, y(.10)), (.43, y(.12)), (.40, y(.2)), (.30, y(.22)), (.26, y(.34)), (0, y(.34))], PAINT, 'Y', 96, False))
        for k in range(8):
            a = 2*pi*k/8; ca, sa = cos(a), sin(a); v = []
            for r, hw_, y0, y1 in ((.25, .05, .20, .37), (.47, .034, .10, .30)):
                for h in (-hw_, hw_):
                    for yy in (y0, y1): v.append((ca*r-sa*h, y(yy), sa*r+ca*h))
            A(newmesh(v, [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)], PAINT, .012, 3, False))
            A(cyl((ca*.435, y(.30), sa*.435), .019, .035, STEEL, 'Y', 6, .003, False))
            b = a+pi/8; A(cyl((cos(b)*.36, y(.215), sin(b)*.36), .038, .012, HOSE, 'Y', 20, .001, False))
    else:
        A(cyl((0, y(.02), 0), RIMR-.09, .02, IRON, 'Y', 64, .002, False))
        for k in range(8):
            a = 2*pi*k/8; ca, sa = cos(a), sin(a); v = []
            for r, hw_, y0, y1 in ((.13, .052, .12, .36), (.30, .036, .12, .33), (.485, .060, .10, .30)):
                for h in (-hw_, hw_):
                    for yy in (y0, y1): v.append((ca*r-sa*h, y(yy), sa*r+ca*h))
            f = [(0,1,3,2), (8,10,11,9)]
            for s in (0, 4): f += [(s, s+4, s+5, s+1), (s+2, s+3, s+7, s+6), (s, s+2, s+6, s+4), (s+1, s+5, s+7, s+3)]
            A(newmesh(v, f, PAINT, .010, 3, False))
        for k in range(24): a = 2*pi*(k+.5)/24; A(cyl((cos(a)*(RIMR-.022), y(.495), sin(a)*(RIMR-.022)), .010, .022, STEEL, 'Y', 6, .002, False))
    # göbek ve bijonlar
    hy = {'klasik': .31, 'agir': .34, 'yaris': .33}[kind]
    A(lathe((0, 0, 0), [(.155, y(hy)), (.155, y(hy)-.03), (.115, y(hy)-.045), (.10, y(hy)-.11), (.085, y(hy)-.125), (0, y(hy)-.125)], IRON if kind != 'yaris' else STEEL, 'Y', 48, False))
    for k in range(8): a = 2*pi*(k+.5)/8; A(cyl((cos(a)*.205, y(hy)-.012, sin(a)*.205), .017, .035, STEEL, 'Y', 6, .003, False))
    return O
def track():
    # palet: yarıçapı .92 m olan arka tekerin yerine geçer, 1 birim = .92 m
    U = .92; p = .16; C = [(-.80, .34, .28), (.80, .34, .28), (0, 1.12, 12*p/2/pi)]
    C = [(x, z, r+.02) for x, z, r in C]; pts = []
    def tang(c1, c2):
        d = Vector((c2[0]-c1[0], c2[1]-c1[1])); L = d.length; a = math.atan2(d.y, d.x); b = math.acos((c1[2]-c2[2])/L); return a-b
    order = [0, 1, 2]; angs = [tang(C[order[i]], C[order[(i+1) % 3]]) for i in range(3)]
    for i in range(3):
        c = C[order[i]]; a0 = angs[i-1]; a1 = angs[i]
        while a1 < a0: a1 += 2*pi
        n = 24
        for k in range(n+1): a = a0+(a1-a0)*k/n; pts.append((c[0]+cos(a)*c[2], c[1]+sin(a)*c[2]))
    pts.append(pts[0]); acc = [0]
    for i in range(1, len(pts)): acc.append(acc[-1]+math.dist(pts[i], pts[i-1]))
    T = acc[-1]; nl = round(T/p)
    def at(s):
        s %= T; i = 1
        while acc[i] < s: i += 1
        t = (s-acc[i-1])/max(acc[i]-acc[i-1], 1e-6); a, b = pts[i-1], pts[i]; d = Vector((b[0]-a[0], b[1]-a[1])).normalized()
        return a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, d
    belt = []; n = 220
    for i in range(n): x, z, d = at(T*i/n); belt.append((x, z, d.y, -d.x))
    v = []; f = []
    for x, z, nx, nz in belt:
        for y in (-.27, .27):
            for h in (0, .045): v.append((x+nx*h, y, z+nz*h))
    for i in range(n):
        j = (i+1) % n
        for a, b in ((0, 1), (1, 3), (3, 2), (2, 0)): f.append((i*4+a, i*4+b, j*4+b, j*4+a))
    newmesh(v, f, RUBBER, 0, 0)
    def links(shift):
        O = []
        for k in range(nl):
            x, z, d = at(T*k/nl + shift*T/nl); nx, nz = d.y, -d.x; q = []
            for y in (-.28, .28):
                for h, t in ((.03, .052), (.085, .036)):
                    for s in (-1, 1): q.append((x+nx*h+d.x*s*t, y, z+nz*h+d.y*s*t))
            O.append(newmesh(q, [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)], RUBBER, .008, 2, False))
        return O
    prism([(-.66, .30), (.66, .30), (.70, .42), (.16, .98), (-.16, .98), (-.70, .42)], -.16, .1, IRON, .03)
    prism([(-.40, .42), (.40, .42), (.08, .84), (-.08, .84)], -.19, -.15, PAINT, .02)
    def rollers(shift):
        O = []
        for cx, cz, r, n in ((-.80, .34, .28, 11), (.80, .34, .28, 11), (0, 1.12, 12*p/2/pi, 12)):
            O.append(lathe((cx, 0, cz), [(r-.02, .2), (r, .18), (r, -.18), (r-.03, -.21), (r-.07, -.20), (r-.085, -.12), (.10, -.12), (.09, -.22), (.05, -.235), (0, -.235)], PAINT, 'Y', 48, False))
            for k in range(n): a = 2*pi*k/n + shift*2*pi/n; O.append(cyl((cx+cos(a)*r*.52, -.125, cz+sin(a)*r*.52), .024, .02, HOSE, 'Y', 14, .002, False))
        for cx in (-.40, 0, .40):
            r = 5*p/2/pi; O.append(cyl((cx, -.05, .06+r+.045), r, .3, IRON, 'Y', 32, .015, False))
            for k in range(5): a = 2*pi*k/5 + shift*2*pi/5; O.append(cyl((cx+cos(a)*r*.55, -.205, .06+r+.045+sin(a)*r*.55), .014, .02, STEEL, 'Y', 6, .002, False))
        return O
    return links, rollers

if KEY == 'wheels':
    only = args[2:] ; meta = {}
    def clear():
        for o in list(sc.collection.objects):
            if o.type in ('MESH', 'CURVE', 'FONT'): bpy.data.objects.remove(o)
        BODY.clear()
    def spin(objs, a):
        for o in objs: o.rotation_euler = (0, -a, 0)
    TP = 210; PPM = TP                              # yarıçap 1 birim = TP piksel
    sc.cycles.samples = 56
    for kind, N, FN in (('tarim', 20, 8), ('on4x4', 18, 8), ('yaris', 22, 8), ('kaburga', 40, 4)):
        if only and kind not in only: continue
        clear(); O = tire(kind)
        lathe((0, 0, 0), [(RIMR-.03, .3), (RIMR-.03, -.12), (0, -.12)], HOSE, 'Y', 64)
        aim((0, 0, 0), 2.06, 2.06, 0)
        for i in range(FN): spin(O, 2*pi/N*i/FN); render(f'tire_{kind}_{i}')
        meta[kind] = dict(size=sc.render.resolution_x, frames=FN, lugs=N, r=TP)
    for kind in ('klasik', 'agir', 'yaris'):
        if only and 'rim_'+kind not in only: continue
        clear(); O = rim(kind); aim((0, 0, 0), 1.18, 1.18, 0); FN = 10
        for i in range(FN): spin(O, pi/4*i/FN); passes(f'rim_{kind}_{i}')
        meta['rim_'+kind] = dict(size=sc.render.resolution_x, frames=FN, lugs=8, r=TP)
    if not only or 'palet' in only:
        clear(); PPM = 200; links, rollers = track(); aim((0, 0, .72), 2.5, 1.72, 0)
        for i in range(8):
            q = links(-i/8)+rollers(-i/8); passes(f'track_{i}')
            for o in q: bpy.data.objects.remove(o)
        o_ = proj((0, 0, .92)); meta['palet'] = dict(size=sc.render.resolution_x, h=sc.render.resolution_y, frames=8, lugs=round(2*pi*.92/.16, 3), c=o_, ppm=200)
    if not only or 'agirlik' in only:
        clear(); PPM = 200
        prism([(0, .02), (0, .44), (.03, .48), (.07, .48), (.105, .44), (.105, .06), (.08, .02)], -.3, .3, PLASTIC, .012)
        prism([(.03, .47), (.03, .53), (.075, .53), (.075, .47)], -.1, .1, STEEL, .01)
        aim((.055, 0, .28), .17, .6, 0); render('agirlik')
    json.dump(meta, open(os.path.join(OUT, 'wheels' + ('_'+only[0] if only else '') + '.json'), 'w')); print('TEKER tamam'); sys.exit(0)

if KEY == 'romork':
    # çekiş römorku: şasi ve kayan ağırlık kutusu ayrı resim; tekerleri oyun çizer
    ST = node_mat('sari', '#e2a712', .4, 0, .3, .08, 60, .5); BK = node_mat('sbl', '#17181a', .45, 0, .2, 0, 0, .45); RD = node_mat('kut', '#9c2415', .42, 0, .35, .12, 40, .55); CR_ = node_mat('kiz', '#4a4d50', .4, .8, 0, .3, 50, .7)
    GR = node_mat('ground', '#7a5a3c', .95); g = newmesh([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [(0, 1, 2, 3)], GR, 0, 0, False, False); g.visible_camera = False
    aim((1.8, 0, 1.0), 4.4, 2.3, rad(5)); meta = dict(ppm=PPM, w=sc.render.resolution_x, h=sc.render.resolution_y, origin=proj((0, 0, 0)))
    for y in (-.62, .56):                                                       # ana kirişler
        box(-.05, 3.45, y, y+.06, .50, .70, ST, .006); box(-.06, 3.46, y-.03, y+.09, .69, .715, BK, .005); box(-.06, 3.46, y-.03, y+.09, .485, .505, BK, .005)
        for i in range(12): x = .02+i*.29; prism([(x, .512), (x+.13, .512), (x+.25, .688), (x+.12, .688)], y-.004, y+.03, BK, 0)
    for i in range(7): box(.1+i*.52, .18+i*.52, -.56, .56, .52, .62, IRON, .008)
    for i in range(8): bolt(.06+i*.47, -.655, .70, .016)
    prism([(1.98, .50), (1.98, .10), (2.10, .03), (3.02, .0), (3.12, .02), (3.45, .30), (3.45, .50)], -.60, .60, CR_, .02)      # sürtünme tabanı
    for x in (2.2, 2.5, 2.8, 3.1): box(x, x+.05, -.625, -.59, .06 if x < 3 else .12, .49, IRON, .006)
    box(2.02, 3.3, -.63, -.60, .40, .43, STEEL, .005)
    prism([(3.28, .54), (3.28, .38), (3.70, .30), (3.76, .33), (3.76, .39), (3.70, .42)], -.09, .09, IRON, .015); lathe((3.70, 0, .35), [(.03, -.12), (.07, -.12), (.075, 0), (.07, .12), (.03, .12)], STEEL, 'Y', 28)
    tube([(3.35, -.4, .58), (3.62, -.08, .38)], .03, IRON, False)
    for x in (.35, 1.05): cyl((x, 0, .32), .05, 1.0, IRON); prism([(x-.16, .50), (x+.16, .50), (x+.06, .27), (x-.06, .27)], -.50, -.46, IRON, .01)
    prism([(-.08, .58), (-.08, .66), (.78, .71), (.78, .69)], -.70, -.66, BK, .004) if False else box(-.02, 1.42, -.74, -.52, .665, .685, BK, .006)   # çamurluk
    box(-.085, -.05, -.60, -.42, .55, .66, REDL, .01); box(-.085, -.05, -.40, -.33, .55, .66, AMBER, .01)
    for y in (-.16, .16): box(-.02, 3.42, y-.02, y+.02, .70, .735, STEEL, .004)         # kutunun rayı
    render('romork_sasi'); 
    for o in BODY: bpy.data.objects.remove(o)
    BODY.clear(); w_, h_ = 1.25, .95; z = .78                                         # ağırlık kutusu
    box(0, w_, -.55, .55, z, z+h_, RD, .02, 3)
    for x in (.0, w_/3-.02, 2*w_/3-.02, w_-.05): box(x, x+.05, -.60, -.54, z-.0, z+h_, RD, .012, 3)
    for zz in (z-.005, z+h_-.05): box(-.02, w_+.02, -.61, .61, zz, zz+.055, RD, .012, 3)
    box(.16, w_-.16, -.615, -.59, z+.27, z+.62, BK, .01)
    for x in (.20, w_-.20):
        for zz in (z+.31, z+.58): bolt(x, -.62, zz, .014)
    for x in (.18, w_-.18):
        cyl((x, -.3, .755), .055, .5, STEEL); rodbent([(x-.07, -.5, z+h_), (x-.07, -.5, z+h_+.09), (x+.07, -.5, z+h_+.09), (x+.07, -.5, z+h_)], .016, STEEL, .04)
    for i in range(4): box(.10+i*.27, .33+i*.27, -.42, .42, z+h_, z+h_+.10, flat('#8d8a83', .85, 0), .015)   # beton bloklar
    render('romork_kutu'); json.dump(meta, open(os.path.join(OUT, 'romork.json'), 'w')); print('ROMORK tamam'); sys.exit(0)

# ================================================ GÖVDE
S = SPECS[KEY]; RR, FR, WB = S['rr'], S['fr'], S['wb']; HZ = S['hz']; NX = WB+.40
KIND = S['kind']; big = HZ > 1.7; hw = .33 if not big else .37; ZB = .98
HX0 = .84 if KIND == 'open' else (S.get('cabx', (0, .86))[1]+.0 if KIND == 'cab' else .75)
TRIM = flat(S['trim'], .35, .5); DARKT = flat('#15161a', .35, .5)
rw = .46 if not S.get('duals') else .8
RYN = -(.30+rw/2+.10); RTW = S['tires'][0]
FYN = -.66
near = -1
M = {}
# ---- şanzıman, arka aks, kuyruk mili, üç nokta askı
prism([(-.42, .62), (-.42, 1.02), (-.2, 1.14), (.45, 1.14), (.95, 1.04), (.95, .50), (.45, .44), (-.1, .48)], -.23, .23, CAST, .05, 4)
for s in (-1, 1):
    lathe((0, 0, RR), [(.21, s*.2), (.20, s*.34), (.14, s*.40), (.125, s*.62), (.17, s*.66), (.17, s*.70)], CAST, 'Y', 36)
for i in range(6): a = i*pi/3; bolt(cos(a)*.17+.62, -.235, .78+sin(a)*.17, .014)
cyl((.62, -.235, .78), .13, .03, CAST)
box(-.05, .3, -.2, .2, 1.1, 1.22, CAST, .03)
for s in (-1, 1):
    y = s*.36
    prism([(-.34, 1.10), (-.30, 1.16), (-.78, 1.06), (-.80, 1.01)], y-.02, y+.02, IRON, .012)          # kaldırma kolu
    tube([(-.77, y, 1.03), (-.73, y*1.05, .60)], .017, STEEL, False); cyl((-.75, y*1.03, .80), .026, .12, IRON, 'Z', 16)
    prism([(-.18, .60), (-.18, .66), (-.98, .53), (-1.02, .50), (-1.0, .47)], y*1.05-.016, y*1.05+.016, IRON, .01)   # alt kol
    lathe((-.99, y*1.05, .50), [(.02, -.03), (.045, -.03), (.045, .03), (.02, .03)], STEEL, 'Y', 20)
tube([(-.40, 0, .98), (-.90, 0, .90)], .024, IRON, False)
cyl((-.48, 0, .72), .04, .12, STEEL, 'X', 12); box(-.60, -.40, -.13, .13, .80, .83, BLACK, .01)
prism([(-.3, .44), (-.3, .50), (-1.06, .55), (-1.10, .52), (-1.06, .49)], -.05, .05, IRON, .012)       # çeki oku
cyl((-1.02, 0, .56), .022, .12, STEEL, 'Z', 14); box(-1.08, -.96, -.06, .06, .60, .63, IRON, .008)
# ---- motor
ex0, ex1 = .92, NX-.36
OE = S.get('open_engine')
box(ex0, ex1, -.17, .17, .58, .98, CAST, .03, 3)                       # blok
prism([(ex0+.06, .60), (ex1-.04, .60), (ex1-.10, .42), (ex0+.40, .38), (ex0+.12, .44)], -.16, .16, IRON, .03)   # karter
nc = 4 if WB < 2.8 else 6; cs = (ex1-ex0-.25)/nc
for i in range(nc):
    x = ex0+.14+cs*(i+.5)
    box(x-cs*.38, x+cs*.38, -.20, -.16, .74, .93, CAST, .02, 3)       # silindir bölmesi
    tube([(x, -.19, .92), (x-.02, -.235, .86), (ex0+.42, -.26, .74)], .006, STEEL)      # yakıt boruları
    bolt(x-cs*.3, -.205, .76); bolt(x+cs*.3, -.205, .91)
box(ex0+.26, ex0+.62, -.30, -.17, .62, .75, STEEL, .02)              # enjeksiyon pompası
for i in range(4): cyl((ex0+.32+i*.08, -.25, .775), .016, .05, BRASS, 'Z', 8)
lathe((ex0+.82, -.25, .60), [(.03, .12), (.055, .11), (.055, -.06), (.045, -.08), (0, -.08)], YEL, 'Z', 28)   # yağ filtresi
lathe((ex0+.97, -.25, .64), [(.03, .10), (.045, .09), (.045, -.06), (.03, -.08), (0, -.08)], BLACK, 'Z', 24)
fx = ex1-.02
cyl((fx+.02, -.02, .72), .115, .05, IRON, 'X'); cyl((ex1-.16, -.25, .86), .065, .13, STEEL, 'X', 28)    # kasnak, alternatör
for i in range(8): a = i*pi/4; box(ex1-.225, ex1-.215, -.25+cos(a)*.045-.008, -.25+cos(a)*.045+.008, .86+sin(a)*.045-.008, .86+sin(a)*.045+.008, HOSE, .001)
tube([(ex1+.02, -.13, .95), (ex1-.05, -.27, .99), (ex1-.30, -.27, .97)], .03, HOSE)                    # radyatör hortumu
tube([(ex0+.05, -.24, .68), (ex0+.4, -.29, .55), (ex1-.3, -.26, .52)], .012, HOSE)
tube([(.55, -.26, .92), (ex0+.2, -.27, .60), (ex0+.7, -.24, .50)], .010, HOSE)
# ---- ön şasi, ön dingil, direksiyon
prism([(ex1-.30, .56), (ex1-.30, .92), (NX+.02, .92), (NX+.06, .86), (NX+.06, .62), (NX-.05, .56)], -.25, .25, IRON, .02)
prism([(WB-.17, FR-.03), (WB-.13, FR+.10), (WB+.13, FR+.10), (WB+.17, FR-.03), (WB+.10, FR-.08), (WB-.10, FR-.08)], -.50, .50, IRON, .02)
box(WB-.12, WB+.12, -.2, .2, FR, .62, IRON, .03)
cyl((WB, -.50, FR), .10 if S['tires'][1] == 'kaburga' else .15, .14, CAST, 'Y', 28); cyl((WB, -.47, FR+.02), .045, .30, IRON, 'Z', 20)
tube([(WB-.32, -.30, FR+.10), (WB-.05, -.44, FR+.12)], .022, STEEL, False); cyl((WB-.36, -.28, FR+.10), .035, .20, BLACK, 'X', 18)
if S['tires'][1] == 'on4x4': tube([(1.0, 0, .46), (WB-.1, 0, FR)], .035, IRON, False)
for i in range(3): bolt(NX-.02-.10*i, -.252, .66); bolt(NX-.02-.10*i, -.252, .86)
# ---- kaput (loft), ızgara, farlar
nose = S['nose']; drop = S.get('drop', .03); ht = lambda x: HZ-drop*max(0, min(1, (x-HX0-.35)/(NX-HX0-.35)))**1.4
def hood(x0, x1, zb):
    r = {'round': .15, 'square': .07, 'slope': .12, 'wedge': .06, 'armor': .035}[nose]; Q = []
    tip = {'round': [(-.34, 1, 0), (-.22, .99, .012), (-.12, .96, .04), (-.05, .90, .09), (-.01, .80, .16), (.012, .66, .24)],
           'square': [(-.30, 1, 0), (-.06, 1, .004), (-.025, .985, .014), (.0, .95, .04), (.008, .92, .07)],
           'slope': [(-.62, 1, 0), (-.42, .99, .02), (-.25, .96, .055), (-.12, .92, .10), (-.03, .86, .165), (.01, .76, .24)],
           'wedge': [(-.5, 1, 0), (-.25, .95, .06), (-.06, .86, .14), (0, .8, .18)],
           'armor': [(-.52, 1, 0), (-.50, 1, .005), (-.10, .93, .22), (-.07, .92, .24), (0, .90, .34)]}[nose]
    for i in range(9): x = x0+(x1+tip[0][0]-x0)*i/9; Q.append((x, hw, zb, ht(x), r))
    for dx, kw, dz in tip: Q.append((x1+dx, hw*kw, zb, ht(x1+dx)-dz, r*(1+.4*(dz > .03))))
    loft(Q, PAINT, .018 if nose != 'armor' else 0)
if KIND == 'cage':
    hood(.70, 1.52, ZB)
    n_ = nose; hood(2.72, NX+.02, .90)
else: hood(HX0, NX, ZB)
def seam(pts, r=.0045): tube(pts, r, HOSE, False)
Y = -hw*1.006
if KIND != 'cage':
    seam([(HX0+.02, Y, ZB+.045), (NX-.40, Y, ZB+.045)])
    xs = NX-.72 if nose != 'slope' else NX-.86
    seam([(xs, Y, ZB+.0), (xs, Y, ht(xs)-.12)]); seam([(HX0+.05, Y+.001, ht(HX0)-.17), (xs, Y+.001, ht(xs)-.17)])
    for x in (HX0+.12, xs-.10):                                                  # kaput mandalları
        box(x-.018, x+.018, Y-.012, Y, ZB+.02, ZB+.085, STEEL, .005); cyl((x, Y-.012, ZB+.075), .010, .012, CHROME, 'Y', 12)
def louver(x0, x1, z0, z1, n, slant=0., m=PLASTIC):
    prism([(x0+slant, z0), (x1+slant, z0), (x1, z1), (x0, z1)][::-1], Y-.007, Y+.02, HOSE, .004)
    for i in range(n):
        z = z0+(z1-z0)*(i+.5)/n; o = box(x0+slant*(1-(i+.5)/n)+.01, x1+slant*(1-(i+.5)/n)-.01, Y-.018, Y+.004, z-(z1-z0)/n*.24, z+(z1-z0)/n*.24, m, .004)
def headlight(x, z, w=.13, h=.085, wrap=True):
    prism([(x-w, z-h*.35), (x-w*.85, z+h*.55), (x, z+h*.45), (x+.012, z-h*.5), (x-w*.5, z-h*.6)], Y-.012+hw*.03, Y+.10, BLACK, .012)
    prism([(x-w*.82, z-h*.22), (x-w*.72, z+h*.38), (x-.008, z+h*.30), (x-.004, z-h*.34), (x-w*.45, z-h*.42)], Y-.02+hw*.03, Y+.08, LAMP, .012)
if nose == 'round':
    # yuvarlak burun: dikey ızgara ve krom çerçeveli yuvarlak far
    louver(NX-.62, NX-.20, ZB+.09, ZB+.36, 7)
    lathe((NX-.05, -hw*.86, ZB+.44), [(0, .10), (.075, .08), (.088, .02), (.088, -.03), (.078, -.045), (.070, -.04)], CHROME, 'X', 32)
    lathe((NX-.05, -hw*.86, ZB+.44), [(.075, .078), (.05, .10), (0, .11)], LAMP, 'X', 32)
    box(NX-.02, NX+.035, -hw*.72, hw*.72, ZB+.02, ZB+.36, CHROME if big else TRIM, .015)
elif nose == 'square':
    fr = TRIM if S['deco'] == 'panel' else CHROME if S['deco'] == 'chrome' else PLASTIC
    prism([(NX-.05, ZB-.02), (NX-.05, ht(NX)-.035), (NX+.025, ht(NX)-.06), (NX+.05, ZB+.30), (NX+.05, ZB-.02)], -hw-.012, hw+.012, fr, .02)
    for i in range(7): box(NX+.03, NX+.058, -hw+.05, hw-.05, ZB+.05+i*.04, ZB+.068+i*.04, HOSE, .003)
    louver(NX-.60, NX-.14, ZB+.12, ZB+.42, 8)
    headlight(NX-.02, ht(NX)-.14, .10, .10)
elif nose in ('slope', 'armor'):
    zt = ht(NX-.35)
    prism([(NX-.80, ZB+.05), (NX-.70, zt-.17), (NX-.34, zt-.24), (NX-.16, ZB+.24), (NX-.13, ZB+.05)], Y-.004, Y+.02, HOSE, .008)
    for i in range(7):
        z = ZB+.085+i*.045
        if z < zt-.22: box(NX-.785+i*.012, NX-.155-i*.010*(1+i*.45), Y-.018, Y+.004, z-.010, z+.010, PLASTIC, .004)
    headlight(NX-.06, ZB+.31 if nose == 'slope' else ZB+.25, .19, .10)
    box(NX-.04, NX+.03, -hw*.75, hw*.75, ZB, ZB+.26, PLASTIC, .02)
else:
    headlight(NX-.05, 1.14, .16, .07); box(NX-.02, NX+.04, -hw*.7, hw*.7, .9, 1.06, PLASTIC, .015)
box(NX+.02, NX+.10, -.32, .32, .62, .80, IRON, .015)                  # ağırlık taşıyıcı
M['nose'] = (NX+.10, 0, .64)
# ---- kaput süsleri
zt = lambda x: ht(x)
D = S['deco']; yd = Y-.002
def strip(pts, m, d=.002, bev=0): prism(pts, yd-d, yd+.02, m, bev)
tx, tz, ts, tm = HX0+.16, zt(HX0)-.32, .115, TRIM
xe = NX-.68 if nose == 'square' else NX-.70
if D == 'line':
    strip([(HX0+.03, zt(HX0)-.215), (xe, zt(xe)-.215), (xe, zt(xe)-.235), (HX0+.03, zt(HX0)-.235)], CHROME); tz = ZB+.17
elif D == 'panel':
    # Bereket 75: krem panel, krom çıta ve kırmızı yazı
    strip([(HX0+.10, ZB+.15), (HX0+.10, ZB+.33), (xe-.05, ZB+.33), (xe-.05, ZB+.15)], TRIM, .003, .004)
    for z in (ZB+.14, ZB+.34): strip([(HX0+.08, z-.008), (HX0+.08, z+.008), (xe-.03, z+.008), (xe-.03, z-.008)], CHROME, .008, .004)
    tx, tz, ts, tm = HX0+.15, ZB+.200, .115, flat('#8f1812', .4, .3)
elif D == 'swoosh':
    strip([(HX0+.05, ZB+.12), (HX0+.05, ZB+.20), (NX-1.05, ZB+.30), (NX-.86, ZB+.42), (NX-1.0, ZB+.25)], TRIM)
    strip([(HX0+.05, ZB+.07), (HX0+.05, ZB+.10), (NX-1.0, ZB+.21), (NX-.98, ZB+.17)], flat('#f08a1c')); tx, tz = HX0+.12, ZB+.36
elif D == 'blackside':
    strip([(HX0+.03, ZB+.12), (HX0+.03, ZB+.36), (xe-.14, ZB+.36), (xe-.04, ZB+.12)], DARKT, .003, .004)
    strip([(HX0+.03, ZB+.375), (HX0+.03, ZB+.39), (xe-.14, ZB+.39), (xe-.13, ZB+.375)], TRIM); tz = ZB+.195
elif D == 'twin':
    for z, m in ((ZB+.42, TRIM), (ZB+.375, DARKT)): strip([(HX0+.03, z), (HX0+.03, z+.032), (xe, z+.032), (xe, z)], m)
    tz = ZB+.19; ts = .13
elif D == 'checker':
    for i in range(18):
        for j in range(2):
            x = HX0+.04+i*.062
            if x+.062 < xe-.12: box(x, x+.062, yd-.002, yd+.01, ZB+.075+j*.055, ZB+.13+j*.055, DARKT if (i+j) % 2 else flat('#f4f4f2'), 0)
    tz = ZB+.30; ts = .14
elif D == 'chrome':
    strip([(HX0+.03, ZB+.44), (HX0+.03, ZB+.47), (xe, ZB+.47), (xe, ZB+.44)], CHROME, .008, .005)
    strip([(HX0+.03, ZB+.12), (HX0+.03, ZB+.15), (xe, ZB+.15), (xe, ZB+.12)], CHROME, .008, .005); tz = ZB+.245; ts = .15
elif D == 'flames':
    for k, m in enumerate((flat('#ff7a12'), flat('#ffc21f'))):
        x1 = NX-.08; e = k*.03; q = .60-k*.12
        P = [(x1, ZB+.06+e), (x1, ZB+.62-e)]
        for t, (l, z) in enumerate(((1.0, .60), (.42, .50), (1.28, .44), (.50, .36), (1.15, .30), (.40, .22), (.92, .15), (.35, .09))):
            P.append((x1-(l+.52)*(1-.22*k), ZB+z*(1-.1*k)+e*.5))
        strip(P, m, .001+.001*k)
    tz = zt(HX0)-.17; tx = HX0+.06; ts = .10
elif D == 'bolt':
    strip([(RR+.18, ZB+.17), (RR+.90, ZB+.35), (RR+.82, ZB+.235), (xe-.04, ZB+.29), (RR+.58, ZB+.09), (RR+.68, ZB+.19)], TRIM)
    for i in range(6): bolt(HX0+.08+i*.22, Y, ZB+.075, .016)
    tz = ZB+.44; ts = .135
elif D == 'legend':
    strip([(HX0+.03, ZB+.13), (HX0+.03, ZB+.44), (xe, ZB+.44), (xe-.08, ZB+.13)], DARKT, .003, .004)
    G_ = flat('#f3cf5a', .2, .5, .8)
    for z in (ZB+.12, ZB+.44): strip([(HX0+.03, z), (HX0+.03, z+.018), (xe, z+.018), (xe, z)], G_, .006, .003)
    tz = ZB+.23; ts = .15; tm = G_
elif D == 'pin':
    strip([(.74, ZB+.40), (.74, ZB+.42), (1.46, ZB+.42), (1.46, ZB+.40)], TRIM); tx, tz, ts = 2.80, 1.03, .10
if KIND != 'cage': tx = max(tx, RR+(.24 if big or KIND == 'cab' else .20))
text(S['name'], tx, yd-.006-(.004 if D in ('panel', 'blackside', 'legend') else 0), tz, ts, tm)
M['plate'] = (HX0+.24 if KIND != 'cage' else NX-.32, Y, ZB-.06 if KIND != 'cage' else .96)
# ---- hava filtresi, egzozlar, kompresör
st = S.get('stacks', 1); EX = []
def stack(x, z0, z1, r=.045, y=-.13, chrome=False):
    pm = CHROME if chrome else node_mat('exh', '#4a4440', .5, .6, 0, .3, 60)
    L = z1-z0
    if chrome:
        lathe((x, y, 0), [(r, z0), (r, z0+L*.18), (r*1.5, z0+L*.24), (r*1.5, z0+L*.62), (r, z0+L*.68), (r, z1)], pm, 'Z', 32)
        for i in range(9):
            for q in range(5): a = -pi/2+(q-2)*.45; cyl((x+cos(a)*r*1.5, y+sin(a)*r*1.5, z0+L*(.27+i*.04)), .010, .004, HOSE, 'Y', 10, 0)
        tube([(x, y, z1-.02), (x-.02, y, z1+.05), (x-.075, y, z1+.10)], r*.98, pm)
        EX.append((x-.075, y, z1+.10))
    else:
        lathe((x, y, 0), [(r, z0), (r, z0+L*.16), (r*1.9, z0+L*.21), (r*1.95, z0+L*.52), (r*1.9, z0+L*.57), (r*.85, z0+L*.62), (r*.85, z1), (r*.7, z1), (r*.7, z1-.1)], pm, 'Z', 32)
        for z in (z0+L*.25, z0+L*.50): lathe((x, y, z), [(r*1.9, -.012), (r*2.05, -.010), (r*2.05, .010), (r*1.9, .012)], STEEL, 'Z', 32)
        prism([(x-r*1.1, z1+.002), (x-r*1.1, z1+.010), (x+r*.75, z1+.052), (x+r*.8, z1+.044)], y-r*.8, y+r*.8, STEEL, .002)
        EX.append((x, y, z1))
if KIND == 'cage':
    for i in range(4): x = 1.70+i*.235; rodbent([(x, -.22, 1.14), (x, -.36, 1.16), (x-.05, -.42, 1.40), (x-.17, -.44, 1.66)], .032, CHROME, .1); EX.append((x-.17, -.44, 1.66))
elif S.get('stacks'):
    gap = .22 if st >= 4 else .28
    for k in range(st): x = 1.74-k*gap; stack(x, zt(x)-.03, 2.60-(0 if st < 3 else k*.0), .046, -.13, True)
elif KIND == 'open': stack(HX0+1.18, zt(2)-.02, 2.34 if KEY == 't1' else 2.52, .036)
else: stack(S['cabx'][1]+.12, zt(1)-.05, 2.52, .036, -.24)
if S.get('blower'):
    x0, x1 = (1.92, 2.58) if KIND != 'cage' else (1.72, 2.50); z = zt(2.2)-.02 if KIND != 'cage' else 1.30
    if KIND == 'cage':
        # açık V8
        box(1.58, 2.68, -.17, .17, .92, 1.18, CAST, .03)
        prism([(1.62, 1.12), (1.62, 1.30), (2.62, 1.30), (2.62, 1.12)], -.30, .30, flat('#c8262c', .3, .8), .03, 4)
        for i in range(9): box(1.67+i*.105, 1.70+i*.105, -.312, -.29, 1.16, 1.27, CHROME, .004)
    box(x0, x1, -.17, .17, z, z+.20, STEEL, .025, 3)
    for i in range(9): box(x0+.05+i*.066, x0+.075+i*.066, -.19, .19, z+.02, z+.18, CHROME, .006)
    prism([(x0+.06, z+.20), (x1-.06, z+.20), (x1-.02, z+.42), (x0+.02, z+.42)], -.16, .16, PLASTIC, .025)
    for i in range(3): cyl((x0+.16+i*.17, -.165, z+.34), .045, .02, CHROME, 'Y', 24); cyl((x0+.16+i*.17, -.172, z+.34), .035, .02, HOSE, 'Y', 24)
    prism([(x0, z+.42), (x1-.02, z+.42), (x1+.03, z+.45), (x1, z+.48), (x0+.02, z+.48)], -.18, .18, TRIM, .012)
    cyl((x1+.03, 0, z+.10), .10, .07, STEEL, 'X', 32); tube([(x1+.03, -.10, z+.10), (x1+.05, -.12, .80)], .014, HOSE, False)
elif KIND != 'cage':
    x = NX-.78 if big else NX-.74
    if not (S.get('drop', 0) > .2):
        lathe((x, -.08, zt(x)), [(.035, -.03), (.035, .10), (.075, .12), (.082, .16), (.082, .24), (.06, .28), (0, .29)], PLASTIC, 'Z', 32)
        for i in range(4): lathe((x, -.08, zt(x)+.15+i*.024), [(.080, -.004), (.087, 0), (.080, .004)], STEEL, 'Z', 32)
# ---- basamak, yakıt deposu, akü
if KIND != 'cage':
    sx0 = RR*.0+.98 if KIND == 'open' else .98
    prism([(sx0+.0, .50), (sx0, .86), (sx0+.46, .86), (sx0+.50, .80), (sx0+.50, .54), (sx0+.44, .50)], -.56, -.31, PLASTIC if KIND == 'cab' else BLACK, .035, 4) if KIND == 'cab' else box(sx0+.02, sx0+.30, -.45, -.27, .56, .78, BLACK, .015)
    if KIND == 'cab':
        cyl((sx0+.10, -.50, .88), .035, .05, BLACK, 'Z', 20)
        for x in (sx0+.13, sx0+.36): box(x-.012, x+.012, -.566, -.30, .49, .87, STEEL, .004)
        for i, z in enumerate((.42, .66, .90)): box(sx0-.20, sx0-.02, -.70+i*.03, -.52, z, z+.025, STEEL, .006); box(sx0-.19, sx0-.03, -.69+i*.03, -.53, z+.024, z+.030, HOSE, 0)
        for x in (sx0-.205, sx0-.015): prism([(x-.008, .42), (x+.008, .42), (x+.008, 1.0), (x-.008, 1.0)], -.66, -.60, BLACK, .004)
    else:
        for i in range(5): box(sx0+.04+i*.05, sx0+.06+i*.05, -.455, -.445, .58, .76, STEEL, .003)
        box(.50, .92, -.62, -.30, .60, .625, IRON, .006)
        for i in range(8): box(.52+i*.05, .54+i*.05, -.61, -.31, .625, .634, STEEL, .002)
        tube([(.56, -.36, .61), (.56, -.30, .90)], .014, IRON, False); tube([(.86, -.36, .61), (.86, -.28, .84)], .014, IRON, False)
# ---- arka çamurluklar
def arc_fender(yc, w, R, a0, a1, m, lip=.09, thick=.018, cz=RR, cx=0., flatz=None):
    n = 40; v = []; f = []; s = -1 if yc < 0 else 1
    for k in range(n+1):
        a = a0+(a1-a0)*k/n; ca, sa = cos(a), sin(a)
        for r, y in ((R, yc-s*w/2), (R+.012, yc), (R+.004, yc+s*(w/2-.03)), (R-.012, yc+s*(w/2-.008)), (R-.035, yc+s*w/2), (R-lip, yc+s*w/2)):
            x, z = cx+ca*r, cz+sa*r
            v.append((x, y, min(z, flatz-(R-r)) if flatz else z))
    q = 6
    for k in range(n):
        for e in range(q-1): f.append((k*q+e, (k+1)*q+e, (k+1)*q+e+1, k*q+e+1))
    return newmesh(v, f, m, 0, 0, solid=thick)
yf = abs(RYN); fwid = rw+.10
if S.get('tracked'):
    for s in (-1, 1):
        prism([(-1.12, 1.44), (-1.18, 1.36), (-1.14, 1.34), (-.86, 1.50), (.80, 1.50), (1.02, 1.36), (1.06, 1.38), (.86, 1.56), (-.88, 1.56)], s*yf-fwid/2, s*yf+fwid/2, PAINT, .012)
        for i in range(8): bolt(-.8+i*.22, s*yf-fwid/2*1.0-.002, 1.53, .012)
else:
    for s in (-1, 1):
        if KIND == 'open' and KEY == 't2':
            arc_fender(s*yf, fwid, RR+.13, rad(-4), rad(170), PAINT, .15, .02, RR, 0, RR*2+.055)       # üstü düz köy çamurluğu
            tube([(-.45, s*(yf+fwid/2-.02), RR*2+.06), (-.40, s*(yf+fwid/2-.02), RR*2+.15), (.05, s*(yf+fwid/2-.02), RR*2+.15), (.10, s*(yf+fwid/2-.02), RR*2+.06)], .012, CHROME)
        elif KIND == 'cage': arc_fender(s*yf, fwid, RR+.10, rad(28), rad(150), PAINT, .06)
        else: arc_fender(s*yf, fwid, RR+.125, rad(-6), rad(168), PAINT, .13)
    yo = -(yf+fwid/2)
    if KIND != 'cage':
        a = rad(158); x, z = cos(a)*(RR+.13), RR+sin(a)*(RR+.13)
        box(x-.05, x+.0, yo+.02, yo+.14, z-.02, z+.10, BLACK, .01); box(x-.062, x-.045, yo+.03, yo+.13, z+.0, z+.08, REDL, .006)
        a = rad(35); x, z = cos(a)*(RR+.15), RR+sin(a)*(RR+.15); box(x-.05, x+.05, yo+.0, yo+.08, z, z+.055, AMBER, .012)
# iç yan sac (platform)
prism([(-.55, 1.08), (-.55, 1.14), (.62, 1.14), (HX0+.02, 1.0), (HX0+.02, .95), (.60, 1.08)], -.56, .56, IRON, .012)
if KIND == 'open': prism([(-RR*.62, 1.14), (-RR*.55, RR*2-.05), (RR*.45, RR*2-.05), (RR*.8, 1.14)], -.33, -.30, PAINT, .01)
# ---- gösterge paneli, direksiyon, koltuk, sürücü
sh = 0. if KIND == 'open' else .04
prism([(.60, 1.12), (.66, 1.62+sh), (.74, 1.72+sh), (HX0+.06, 1.66+sh), (HX0+.06, 1.0)], -.24, .24, PLASTIC, .03) if KIND != 'cage' else None
sc_ = Vector((.38, 0, 1.80+sh)); tl = rad(-32)
tube([(.70, 0, 1.52+sh), (.40, 0, 1.79+sh)], .022, BLACK, False)
bpy.ops.mesh.primitive_torus_add(major_radius=.20, minor_radius=.017, major_segments=48, location=sc_, rotation=(0, tl, 0)); reg(bpy.context.object, HOSE)
for i in range(3): a = i*2*pi/3; d = Vector((cos(a)*.2*cos(tl), sin(a)*.2, -cos(a)*.2*sin(tl))); tube([tuple(sc_), tuple(sc_+d)], .009, STEEL, False)
sz = 1.36
box(-.30, .06, -.17, .17, 1.12, sz-.06, BLACK, .02)
prism([(-.34, sz-.06), (-.36, sz+.03), (-.10, sz+.02), (.12, sz+.05), (.16, sz-.02), (.10, sz-.07)], -.24, .24, SEAT, .035, 4)
prism([(-.32, sz), (-.40, sz+.44), (-.36, sz+.50), (-.28, sz+.48), (-.20, sz+.03)], -.23, .23, SEAT, .04, 4)
tube([(-.28, -.27, sz+.18), (.02, -.27, sz+.18)], .022, SEAT, False)
tube([(.20, -.22, 1.14), (.17, -.25, 1.44)], .009, STEEL, False); cyl((.17, -.25, 1.45), .022, .04, REDL, 'Z', 14, .012)
def person():
    race = KIND == 'cage'; top, leg = (SUIT, SUIT) if race else (SHIRT, JEAN); b = -.13
    capsule((b-.02, 0, sz+.12), (b-.07, 0, sz+.50), .145, .15, top)
    for s in (-1, 1):
        capsule((b, s*.09, sz+.10), (.30, s*.12, sz+.13), .085, .065, leg); capsule((.30, s*.12, sz+.13), (.40, s*.13, sz-.20), .062, .048, leg)
        capsule((.38, s*.13, sz-.23), (.50, s*.13, sz-.215), .048, .038, BOOT)
        capsule((b-.05, s*.175, sz+.52), (.08, s*.21, sz+.29), .058, .046, top); capsule((.08, s*.21, sz+.29), (.31, s*.15, sz+.46+sh), .043, .032, top if race else SKIN)
        capsule((.31, s*.15, sz+.46+sh), (.36, s*.14, sz+.48+sh), .034, .030, HELM if race else SKIN)
    capsule((b-.05, 0, sz+.60), (b-.03, 0, sz+.70), .055, .052, SKIN)
    h = (b-.01, 0, sz+.80)
    if race:
        o = capsule((h[0]-.01, 0, h[2]-.02), (h[0], 0, h[2]+.03), .135, .14, HELM); prism([(h[0]+.05, h[2]-.02), (h[0]+.04, h[2]+.07), (h[0]+.142, h[2]+.06), (h[0]+.15, h[2]-.01)], -.10, .10, HOSE, .02)
        prism([(h[0]-.14, h[2]+.075), (h[0]-.12, h[2]+.10), (h[0]+.11, h[2]+.12), (h[0]+.13, h[2]+.09)], -.095, .095, SUIT, .01)
    else:
        capsule((h[0]-.012, 0, h[2]+.012), (h[0]+.015, 0, h[2]-.045), .108, .085, SKIN); capsule((h[0]+.10, 0, h[2]-.01), (h[0]+.115, 0, h[2]-.025), .015, .019, SKIN)
        for s in (-1, 1): capsule((h[0]-.01, s*.10, h[2]), (h[0]-.012, s*.103, h[2]-.02), .018, .014, SKIN)
        box(h[0]+.082, h[0]+.108, -.045, .045, h[2]-.055, h[2]-.038, flat('#2a1c14', .8, 0), .006)            # bıyık
        o = lathe((h[0]-.012, 0, h[2]+.035), [(.116, 0), (.117, .03), (.104, .075), (.06, .105), (0, .112)], CAP, 'Z', 32)
        prism([(h[0]+.06, h[2]+.036), (h[0]+.06, h[2]+.052), (h[0]+.20, h[2]+.036), (h[0]+.205, h[2]+.026)], -.075, .075, CAP, .008)
person()
# ---- tente / kabin / kafes
ROOFM = flat(S['roof'], .3, .8) if S.get('roof') else PAINT
if KIND == 'open':
    P_ = PAINT if KEY == 't2' else flat('#26282a', .4, .5); zt_ = 2.50
    for s in (-1, 1):
        y = s*.50
        rodbent([(-.50, y, 1.12), (-.52, y, zt_), (.72, y, zt_-.02)], .030, P_, .16)
        rodbent([(.74, y*.86, 1.62), (.66, y, zt_-.03)], .022, P_) if KEY == 't2' else tube([(-.50, y, 2.0), (-.05, y, zt_-.02)], .016, P_, False)
        box(-.56, -.44, y-.05, y+.05, 1.12, 1.15, STEEL, .005)
    for x in (-.50, .1, .66): tube([(x, -.50, zt_), (x, .50, zt_)], .020, P_, False)
    tube([(-.51, -.5, 1.9), (-.51, .5, 1.9)], .020, P_, False)
    # sac tavan: kavisli, kenarı kıvrık
    v = []; f = []; NX_, NY_ = 24, 14; cr = .085 if KEY == 't2' else .03; W2 = .74; X0, X1 = -.86, 1.04
    for i in range(NX_+1):
        for j in range(NY_+1):
            u, w_ = 2*i/NX_-1, 2*j/NY_-1; z = zt_+.045+cr*(1-u*u)*(1-.35*w_*w_)+cr*.35*(1-w_*w_)
            if i in (0, NX_) or j in (0, NY_): z -= .055
            elif KEY == 't1': z += .006*(1 if j % 2 else -1)
            v.append((X0+(X1-X0)*i/NX_, W2*w_*(1 if j not in (0, NY_) else 1.0), z))
    for i in range(NX_):
        for j in range(NY_): a = i*(NY_+1)+j; f.append((a, a+NY_+1, a+NY_+2, a+1))
    newmesh(v, f, TRIM, 0, 0, solid=.014)
    for y in (-.42, .42):
        lathe((.98, y, zt_-.07), [(0, -.05), (.05, -.04), (.062, .02), (.058, .035)], BLACK, 'X', 28); lathe((.98, y, zt_-.07), [(.055, .030), (.03, .045), (0, .05)], LAMP, 'X', 28)
    lathe((-.46, -.44, zt_+.10+cr*.6), [(.05, -.05), (.05, 0), (.045, .02), (.042, .10), (.025, .125), (0, .13)], AMBER, 'Z', 28)
    M['beacon'] = (-.46, -.44, zt_+.16+cr*.6)
    prism([(-.58, 1.86), (-.55, 1.86), (-.55, 2.10), (-.58, 2.10)], -.20, .20, flat('#d42a1e'), .004)      # yavaş araç levhası
elif KIND == 'cab':
    c0, c1 = S.get('cabx', (-.66, .86)); z0, z1 = 1.14, 2.46; yb, yt = -.66, -.60
    sport = S.get('spoiler') or S.get('tracked'); fr_ = c1-(.24 if sport else .10); bk = c0+.05
    PM = flat('#17181b', .4, .4)
    for s in (-1, 1):
        A = lambda x, z: (x, s*(abs(yb)+(abs(yt)-abs(yb))*(z-z0)/(z1-z0)), z)
        rodbent([A(c0, 1.60), A(bk, z1), A(fr_, z1), A(c1, 1.66), A(c1-.02, 1.16)], .034, PM, .07)
        tube([A(c0, 1.62), A(RR*.35 if False else .16, 1.92)], .012, PM, False) if False else None
        xb = .02; tube([A(xb, 1.86), A(xb+.01, z1)], .026, PM, False)                                        # orta direk
        g = [(c0+.02, 1.78), (bk+.03, z1-.03), (fr_-.03, z1-.03), (c1-.03, 1.68), (c1-.05, 1.30), (.62, 1.45), (.45, 1.72)]
        newmesh([A(x, z) for x, z in g], [tuple(range(len(g)))], GLASS, 0, 0, smooth=False)
        if s < 0:
            tube([A(xb+.10, 1.90), A(xb+.22, 1.905)], .014, CHROME, False)                                      # kapı kolu
            for z in (1.52, 2.20): cyl((c1-.03-(.16 if sport else .06)*max(0, (z-1.66)/.8), -.69 if z < 2 else -.655, z), .018, .07, STEEL, 'Z', 14)
            tube([A(c1-.06, 1.30), (c1+.03, -.70, 1.50), (c1-.01, -.70, 1.88), A(c1-.07, 2.0)], .012, YEL if big else BLACK)
    prism([(c1-.05, 1.14), (c1-.08, 1.66), (c1+.0, 1.68), (c1+.04, 1.14)], -.62, .62, PLASTIC, .02)
    newmesh([(c1, -.6, 1.68), (c1, .6, 1.68), (fr_, .56, z1), (fr_, -.56, z1)], [(0, 1, 2, 3)], GLASS, 0, 0, smooth=False)
    newmesh([(c0, -.6, 1.62), (c0, .6, 1.62), (bk, .56, z1), (bk, -.56, z1)], [(0, 1, 2, 3)], GLASS, 0, 0, smooth=False)
    prism([(c0-.02, 1.12), (c0-.02, 1.64), (c0+.04, 1.64), (c0+.04, 1.12)], -.60, .60, PLASTIC, .015)
    # tavan (loft): kenarı kavisli, altı siyah fitil
    a, b = c0-.12, fr_+.24; Hh = .16 if not sport else .13; Q = []
    for t, wk, dz in ((0, .90, .09), (.02, .95, .05), (.06, .985, .02), (.15, 1, .004), (.5, 1, 0), (.8, 1, .008), (.92, .985, .03), (.975, .95, .06), (1, .90, .10)):
        Q.append((a+(b-a)*t, .74*wk, z1+.03, z1+.045+Hh-dz, .07))
    loft(Q, ROOFM, .03)
    box(a+.03, b-.03, -.70, .70, z1-.012, z1+.036, PLASTIC, .015)
    for y in (-.50, .50):
        lathe((b-.02, y, z1+.08), [(.055, -.03), (.055, .022), (.047, .026)], BLACK, 'X', 24); lathe((b-.02, y, z1+.08), [(.047, .024), (.03, .034), (0, .038)], LAMP, 'X', 24)
        lathe((a+.02, y, z1+.08), [(.05, .03), (.05, -.022), (0, -.03)], LAMP, 'X', 24)
    rodbent([(fr_+.03, -.62, 2.30), (fr_+.16, -.86, 2.32), (fr_+.17, -.88, 2.06)], .011, BLACK, .04)       # ayna
    prism([(fr_+.14, 1.92), (fr_+.13, 2.18), (fr_+.19, 2.20), (fr_+.205, 1.93)], -.95, -.82, PLASTIC, .015)
    tube([(a+.3, .3, z1+.18), (a+.26, .3, z1+.62)], .005, HOSE, False)
    if S.get('beacon'):
        lathe((c0+.28, -.42, z1+.045+Hh), [(.052, -.03), (.052, .02), (.045, .03), (.042, .11), (.025, .135), (0, .14)], AMBER, 'Z', 28); M['beacon'] = (c0+.28, -.42, z1+.27)
    if S.get('led'):
        box(b-.34, b-.22, -.60, .60, z1+Hh+.06, z1+Hh+.13, BLACK, .015)
        for i in range(8): box(b-.225, b-.212, -.56+i*.145, -.45+i*.145, z1+Hh+.072, z1+Hh+.118, LAMP, .006)
        box(b-.33, b-.23, -.62, -.598, z1+Hh+.07, z1+Hh+.12, STEEL, .004)
    if S.get('spoiler'):
        zz = z1+Hh+.03
        for y in (-.44, .44): prism([(a+.05, zz), (a+.17, zz), (a+.05, zz+.24), (a-.06, zz+.24)], y-.012, y+.012, PLASTIC, .006)
        prism([(a-.22, zz+.30), (a-.20, zz+.33), (a+.08, zz+.27), (a+.16, zz+.225), (a+.06, zz+.235)], -.66, .66, PAINT, .010)
        for y in (-.67, .67): prism([(a-.24, zz+.20), (a-.24, zz+.36), (a+.16, zz+.30), (a+.18, zz+.18)], y-.010, y+.010, DARKT, 0)
    if KEY == 't12':                                                                                       # altın taç
        G_ = flat('#f3cf5a', .18, .5, .9); cx_ = .30
        P = [(cx_-.17, z1+Hh+.07)]+[(cx_-.20+.08*i, z1+Hh+(.29 if i % 2 == 0 else .17)) for i in range(6)][:5]+[(cx_+.15, z1+Hh+.07)]
        prism(P, -.12, -.09, G_, .008)
        for i in range(0, 5, 2): cyl((cx_-.20+.08*i, -.105, z1+Hh+.30), .016, .03, REDL, 'Y', 16, .006)
else:
    CR = node_mat('cage', '#dfe3e7', .18, .9, 0, 0, 0, .15)
    for s in (-1, 1):
        y = s*.50
        rodbent([(-.62, y, 1.12), (-.60, y, 2.50), (.42, y*.92, 2.50), (.74, y*.8, 1.52), (.74, y*.8, 1.05)], .034, CR, .12)
        tube([(-.61, y, 2.36), (.30, y, 1.16)], .022, CR, False); tube([(-.61, y, 1.80), (-1.02, y*.9, 1.12)], .024, CR, False); tube([(-1.02, y*.9, 1.12), (-.5, y, .95)], .024, CR, False)
        tube([(-.61, y, 1.62), (.70, y*.85, 1.62)], .022, CR, False)
    for x, z, y in ((-.60, 2.50, .50), (.40, 2.50, .46), (-.61, 1.9, .5)): tube([(x, -y, z), (x, y, z)], .028, CR, False)
    prism([(-.60, 2.53), (-.60, 2.55), (.42, 2.55), (.42, 2.53)], -.48, .48, PAINT, .006)
    prism([(-.52, 1.12), (-.50, 1.60), (.66, 1.60), (.72, 1.50), (.72, 1.12)], -.49, -.475, PAINT, .01); text('RHF', -.02, -.497, 1.27, .20, TRIM, 'CENTER')
    tube([(-1.0, -.32, .78), (-1.36, -.32, .60)], .03, CR, False); tube([(-1.0, .32, .78), (-1.36, .32, .60)], .03, CR, False)      # şaha kalkma kolu
    cyl((-1.38, -.32, .52), .09, .07, HOSE, 'Y', 28, .02); cyl((-1.38, -.32, .52), .045, .075, STEEL, 'Y', 20)
    cyl((-.72, -.18, 1.42), .13, .36, STEEL, 'Y', 32, .03); tube([(-.72, -.30, 1.30), (.3, -.34, .92), (1.6, -.24, .95)], .012, HOSE)          # yakıt tankı
# ---- ön çamurluk, koruma demiri
if S.get('ffender'):
    for s in (-1, 1): arc_fender(s*abs(FYN), .44, FR+.085, rad(28), rad(160), PLASTIC, .05, .014, FR, WB); 
    tube([(WB, -.46, FR+.05), (WB, -.50, FR*2+.08)], .018, BLACK, False)
if S.get('bullbar'):
    BB = flat(S['bullbar'], .15, .2, .95) if S['bullbar'][1] in 'def' else flat(S['bullbar'], .4, .5)
    for y in (-.30, .30): rodbent([(NX-.02, y, .70), (NX+.20, y, .78), (NX+.24, y, 1.44), (NX+.02, y, 1.50)], .034, BB, .10)
    for z in (.88, 1.14, 1.38): tube([(NX+.225, -.30, z), (NX+.225, .30, z)], .024, BB, False)
    M['nose'] = (NX+.25, 0, .64)
    for y in (-.2,): lathe((NX+.26, y, 1.26), [(0, -.05), (.06, -.03), (.066, .02), (.05, .035), (0, .04)], LAMP, 'X', 24)

# ---- gölge için görünmez tekerler ve zemin
GR = node_mat('ground', '#7a5a3c', .95)
g = newmesh([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [(0, 1, 2, 3)], GR, 0, 0, False, False); g.visible_camera = False
for x, y, r, w_ in ((0, RYN, RR, rw), (0, -RYN, RR, rw), (WB, FYN, FR, .3), (WB, -FYN, FR, .3)):
    o = cyl((x, y, r), r*.97, w_, RUBBER, 'Y', 48, .05, False) if not (S.get('tracked') and r == RR) else prism([(-1.05, .1), (1.05, .1), (1.05, .5), (.2, 1.4), (-.2, 1.4), (-1.05, .5)], y-.25, y+.25, RUBBER, .02, 2, False)
    o.visible_camera = False
ELEV = rad(5)
PPM = 200 if not PREVIEW else 150
aim((1.42, 0, 1.62), 6.0, 3.5, ELEV)
org = proj((0, 0, 0))
yo_ = RYN-rw/2*.5; dz = lambda y: sin(ELEV)*0
meta = dict(ppm=PPM, w=sc.render.resolution_x, h=sc.render.resolution_y, name=S['name'], color=S['paint'], origin=org,
  rear=[org[0], org[1]-RR*PPM], front=[org[0]+WB*PPM, org[1]-FR*PPM], RR=RR, FR=FR, WB=WB, tires=S['tires'], rim=S['rim'], rimcol=S['rimcol'],
  duals=bool(S.get('duals')), tracked=bool(S.get('tracked')), ex=[proj(p) for p in EX], hitch=proj((-1.02, 0, .52)), plate=proj(M['plate']), nose=proj(M['nose']),
  beacon=proj(M['beacon']) if 'beacon' in M else None)
json.dump(meta, open(os.path.join(OUT, KEY+'.json'), 'w'))
if PREVIEW: setcol(PAINT, srgb(S['paint'])); render(KEY+'_p', True)
else: passes(KEY)
print('GOVDE tamam', KEY)
