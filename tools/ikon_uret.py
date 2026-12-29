import json, math, random, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
TR=sys.argv[1]; OUT=sys.argv[2]; RES=sys.argv[3]
t=open(f'{TR}/sprites.js').read(); M=json.loads(t[t.index('{'):t.rindex('}')+1])
def s2l(a): a=a/255.0; return np.where(a<=0.04045,a/12.92,((a+0.055)/1.055)**2.4)
def l2s(a): a=np.clip(a,0,1); return np.where(a<=0.0031308,a*12.92,1.055*a**(1/2.4)-0.055)*255
def tint(name,hexc,frame,fsize,h):
    k=np.asarray(Image.open(f'{TR}/{name}_k.webp').convert('RGBA').crop((frame*fsize,0,frame*fsize+fsize,h))).astype(float)
    d=np.asarray(Image.open(f'{TR}/{name}_d.webp').convert('RGBA').crop((frame*fsize,0,frame*fsize+fsize,h))).astype(float)
    col=s2l(np.array([int(hexc[i:i+2],16) for i in (1,3,5)],float))
    rgb=l2s(s2l(k[...,:3])+s2l(d[...,:3])*col)
    out=np.dstack([rgb,k[...,3]]).astype(np.uint8); return Image.fromarray(out,'RGBA')
def tractor(key='t1'):
    m=M['tractors'][key]; P=m['ppm']
    body=Image.open(f'{TR}/{key}.webp').convert('RGBA')
    pad=200; W,H=body.width+pad*2,body.height+pad*2
    c=Image.new('RGBA',(W,H),(0,0,0,0))
    def wheel(kind,r,cx,cy,dark=False):
        T=M['tires'][kind]; J=M['rims'][m['rim']]; q=(r*P)/T['r']
        tire=Image.open(f'{TR}/lastik_{kind}.webp').convert('RGBA').crop((0,0,T['size'],T['size']))
        s=int(T['size']*q); tire=tire.resize((s,s),Image.LANCZOS)
        if dark: tire=Image.eval(tire,lambda v:v) ; 
        c.alpha_composite(tire,(int(cx-s/2+pad),int(cy-s/2+pad)))
        if not dark:
            rim=tint('jant_'+m['rim'],m['rimcol'],0,J['size'],J['size']); sj=int(J['size']*q); rim=rim.resize((sj,sj),Image.LANCZOS)
            c.alpha_composite(rim,(int(cx-sj/2+pad),int(cy-sj/2+pad)))
    t0,t1=m['tires']
    wheel(t0,m['RR'],m['rear'][0]+0.06*P,m['rear'][1]-0.1*P,True); wheel(t1,m['FR'],m['front'][0]+0.06*P,m['front'][1]-0.1*P,True)
    c.alpha_composite(body,(pad,pad))
    wheel(t0,m['RR'],*m['rear']); wheel(t1,m['FR'],*m['front'])
    bb=c.getbbox(); cp=(m['rear'][0]+pad-bb[0], m['rear'][1]+m['RR']*P+pad-bb[1])
    return c.crop(bb), cp
def background(S,HZ=0.84):
    y,x=np.mgrid[0:S,0:S]/S
    r=np.sqrt((x-0.5)**2+(y-0.42)**2)
    c0=np.array([255,214,102]); c1=np.array([236,92,34]); c2=np.array([150,32,20])
    t1_=np.clip(r/0.45,0,1)[...,None]; t2_=np.clip((r-0.45)/0.35,0,1)[...,None]
    img=(c0*(1-t1_)+c1*t1_)*(1-t2_)+c2*t2_
    im=Image.fromarray(img.astype(np.uint8),'RGB').convert('RGBA')
    d=ImageDraw.Draw(im,'RGBA')
    cx,cy=S*0.5,S*0.42
    for i in range(18):
        a0=i*2*math.pi/18; a1=a0+math.pi/30
        d.polygon([(cx,cy),(cx+math.cos(a0)*S,cy+math.sin(a0)*S),(cx+math.cos(a1)*S,cy+math.sin(a1)*S)],fill=(255,240,200,40))
    d.ellipse((cx-S*0.16,cy-S*0.16,cx+S*0.16,cy+S*0.16),fill=(255,236,150,255))
    # kızıl tepeler
    def hill(x0,x1,top,col):
        pts=[(x0,S*HZ)]
        for k in range(41):
            u=k/40; pts.append((x0+(x1-x0)*u, S*HZ-(top)*math.sin(math.pi*u)**1.3))
        pts.append((x1,S*HZ)); d.polygon(pts,fill=col)
    hill(-S*0.2,S*0.62,S*0.36,(184,50,31,255)); hill(S*0.35,S*1.2,S*0.28,(154,38,22,255))
    d.rectangle((0,S*(HZ-0.01),S,S),fill=(98,62,34,255)); d.rectangle((0,S*(HZ-0.015),S,S*(HZ+0.005)),fill=(107,143,58,255))
    return im
def place_tractor(base,S,scale,cx,ground,angle,mud=True):
    tr,cp=tractor('t1'); k=scale*S/tr.width; tr=tr.resize((int(tr.width*k),int(tr.height*k)),Image.LANCZOS); cp=(cp[0]*k,cp[1]*k)
    sh=Image.new('RGBA',(S,S),(0,0,0,0)); ds=ImageDraw.Draw(sh)
    left=cx-tr.width*0.5
    ds.ellipse((left-S*0.01,ground-S*0.018,left+tr.width*0.85,ground+S*0.02),fill=(0,0,0,120)); sh=sh.filter(ImageFilter.GaussianBlur(S*0.012))
    base.alpha_composite(sh)
    D=int(max(tr.width,tr.height)*2.2); big=Image.new('RGBA',(D,D),(0,0,0,0))
    big.alpha_composite(tr,(int(D/2-cp[0]),int(D/2-cp[1])))
    big=big.rotate(angle,resample=Image.BICUBIC,center=(D/2,D/2))
    tx=left+cp[0]; ty=ground+S*0.004
    base.alpha_composite(big,(int(tx-D/2),int(ty-D/2))) if tx-D/2>=0 and ty-D/2>=0 else paste_any(base,big,int(tx-D/2),int(ty-D/2))
    if mud:
        d=ImageDraw.Draw(base,'RGBA'); random.seed(4)
        for i in range(14):
            r_=S*random.uniform(0.008,0.02); px=tx-0.82*200*k*1.05-random.uniform(0,S*0.12); py=ground-random.uniform(S*0.01,S*0.15)
            d.ellipse((px-r_,py-r_*0.8,px+r_,py+r_*0.8),fill=(80,50,28,235))
    return base
def paste_any(base,im,x,y):
    x0,y0=max(0,-x),max(0,-y); crop=im.crop((x0,y0,min(im.width,base.width-x),min(im.height,base.height-y)))
    base.alpha_composite(crop,(max(0,x),max(0,y)))
os.makedirs(OUT,exist_ok=True)
S=1024
icon=place_tractor(background(S),S,0.8,S*0.54,S*0.842,11)
icon.convert('RGB').resize((512,512),Image.LANCZOS).save(f'{OUT}/play-ikon-512.png')
icon.convert('RGB').save(f'{OUT}/ikon-1024.png')
# Android launcher
def mask_round(im,rad): m=Image.new('L',im.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,im.width-1,im.height-1),rad,fill=255); o=Image.new('RGBA',im.size,(0,0,0,0)); o.paste(im,(0,0),m); return o
def mask_circle(im): m=Image.new('L',im.size,0); ImageDraw.Draw(m).ellipse((0,0,im.width-1,im.height-1),fill=255); o=Image.new('RGBA',im.size,(0,0,0,0)); o.paste(im,(0,0),m); return o
# adaptif: 108dp, güvenli alan 66dp merkez
A=1080
bg=background(A,0.8).convert('RGB')
fg=Image.new('RGBA',(A,A),(0,0,0,0)); fg=place_tractor(fg,A,0.6,A*0.53,A*0.802,11,mud=True)
sizes={'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}
for dn,s in sizes.items():
    dd=f'{RES}/mipmap-{dn}'; os.makedirs(dd,exist_ok=True)
    leg=icon.resize((s,s),Image.LANCZOS)
    mask_round(leg,int(s*0.18)).save(f'{dd}/ic_launcher.png')
    mask_circle(leg).save(f'{dd}/ic_launcher_round.png')
    a=int(s*108/48)
    fg.resize((a,a),Image.LANCZOS).save(f'{dd}/ic_launcher_foreground.png')
    bg.resize((a,a),Image.LANCZOS).save(f'{dd}/ic_launcher_background.png')
os.makedirs(f'{RES}/mipmap-anydpi-v26',exist_ok=True)
for n in ('ic_launcher','ic_launcher_round'):
    open(f'{RES}/mipmap-anydpi-v26/{n}.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
# önizleme: Play ikonu, yuvarlak, adaptif maske (daire)
pv=Image.new('RGB',(1560,560),(245,240,232)); pv.paste(icon.resize((512,512)).convert('RGB'),(24,24))
ad=bg.copy().convert('RGBA'); ad.alpha_composite(fg); ad=ad.resize((432,432))
m=Image.new('L',(432,432),0); ImageDraw.Draw(m).ellipse((36,36,396,396),fill=255); pv.paste(ad.convert('RGB'),(560,64),m)
m2=Image.new('L',(432,432),0); ImageDraw.Draw(m2).rounded_rectangle((36,36,396,396),90,fill=255); pv.paste(ad.convert('RGB'),(1040,64),m2)
pv.save(f'{OUT}/ikon-onizleme.jpg',quality=90)
print('ok')
