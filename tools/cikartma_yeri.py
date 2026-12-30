import json, numpy as np, math
from PIL import Image, ImageDraw
from scipy import ndimage as nd
T='/home/claude/traktor-cekisme/www/tr/'
s=open(T+'sprites.js').read(); M=json.loads(s[s.index('{'):s.rindex('}')+1])['tractors']
LB=json.load(open('labels.json'))
W={'t1':[390,280,540,335],'t2':[400,285,545,340],'t3':[430,330,570,380],'t4':[440,360,600,410],'t5':[420,360,590,410],'t6':[430,365,600,410],'t7':[430,340,600,390],'t8':[430,350,580,400],'t9':[835,285,950,335],'t10':[440,283,590,330],'t11':[450,310,625,365],'t12':[440,350,640,400]}
CAP={'kaput':{1:72,1.5:60,1.9:52,2.4:46},'camurluk':{1:54,1.5:46,1.9:40,2.4:34}}
out={}; vis=[]
gu,gv=np.meshgrid(np.linspace(-.5,.5,11),np.linspace(-.5,.5,9))
for n,m in M.items():
    k=np.asarray(Image.open(T+n+'_k.webp').convert('RGBA')).astype(float); d=np.asarray(Image.open(T+n+'_d.webp').convert('RGBA')).astype(float)
    H,Wd=d.shape[:2]; dl=d[...,:3].mean(2); kl=k[...,:3].mean(2); al=d[...,3]
    # yazı maskesi ve renkleri
    x0,y0,x1,y1=LB[n]; wx0,wy0,wx1,wy1=W[n]
    sub_k=kl[wy0:wy1,wx0:wx1]; sub_d=dl[wy0:wy1,wx0:wx1]
    tm=((sub_k-nd.grey_opening(sub_k,size=(11,11)))>28)|((nd.grey_closing(sub_d,size=(11,11))-sub_d)>40)
    full=np.zeros_like(dl,bool); full[wy0:wy1,wx0:wx1]=tm; full[:y0]=False; full[y1+1:]=False; full[:,:x0]=False; full[:,x1+1:]=False
    kt=[int(np.median(k[...,c][full])) for c in range(3)]; dt=[int(np.median(d[...,c][full])) for c in range(3)]
    P=m['ppm']; rx,ry=m['rear']; RR=m['RR']*P; fx,fy=m['front']; FR=m['FR']*P; nx,ny=m['nose']
    ref=np.percentile(dl[al>200],95)
    paint=(dl>0.42*ref)&(al>250)
    g=np.hypot(nd.sobel(dl,0),nd.sobel(dl,1)); edge=nd.binary_dilation(g>90,iterations=2)
    mask=nd.binary_erosion(paint&~edge,iterations=2); fmask=nd.binary_erosion(paint&~nd.binary_dilation(g>140,iterations=1),iterations=1)
    lab=np.zeros_like(mask); lab[max(0,y0-10):y1+10,max(0,x0-10):x1+10]=True; mask&=~lab
    yy,xx=np.mgrid[0:H,0:Wd]
    reg={'kaput':mask&(xx>rx+RR*1.05)&(xx<nx-15)&(yy<fy-FR*0.55),
         'camurluk':fmask&(np.hypot(xx-rx,yy-ry)>RR*0.98)&(np.hypot(xx-rx,yy-ry)<RR*1.38)&(yy<ry-0.2*RR)&(abs(xx-rx)<RR*1.3)}
    res={}
    for slot,R in reg.items():
        res[slot]={}
        ys,xs=np.nonzero(R)
        if len(xs)<50: continue
        cxm,cym=xs.mean(),ys.mean()
        cand=list(zip(xs[::3],ys[::3]))
        for A in (1,1.5,1.9,2.4):
            best=None
            for h in range(CAP[slot][A],13,-2):
                w=h*A; good=[]
                for cx,cy in cand:
                    ang=0.0
                    if slot=='camurluk':
                        ang=math.atan2(cy-ry,cx-rx)+math.pi/2
                        ang=(ang+math.pi)%(2*math.pi)-math.pi
                        if ang>math.pi/2: ang-=math.pi
                        if ang<-math.pi/2: ang+=math.pi
                    ca,sa=math.cos(ang),math.sin(ang)
                    px=cx+gu*w*ca-gv*h*sa; py=cy+gu*w*sa+gv*h*ca
                    pxi=np.round(px).astype(int); pyi=np.round(py).astype(int)
                    if pxi.min()<0 or pyi.min()<0 or pxi.max()>=Wd or pyi.max()>=H: continue
                    MM=fmask if slot=='camurluk' else mask
                    if MM[pyi,pxi].mean()>=(0.9 if slot=='camurluk' else 0.97): good.append((cx,cy,ang))
                if good:
                    tx,ty=(cxm,cym)
                    gx=np.array([g[0] for g in good]); gy=np.array([g[1] for g in good])
                    # bölgenin ortasına en yakın uygun yer
                    j=np.argmin((gx-gx.mean())**2+(gy-gy.mean())**2)
                    best=[int(good[j][0]),int(good[j][1]),h,round(good[j][2],3)]; break
            if best: res[slot][str(A)]=best
    out[n]={'lb':[x0,y0,x1,y1],'kt':kt,'dt':dt,'yer':res}
    print(n,kt,dt,res)
    b=Image.open(T+n+'.webp').convert('RGBA'); bg=Image.new('RGBA',b.size,(90,140,200,255)); bg.alpha_composite(b); dr=ImageDraw.Draw(bg)
    for slot,rr in res.items():
        for A,(cx,cy,h,ang) in rr.items():
            A=float(A); w=h*A; ca,sa=math.cos(ang),math.sin(ang)
            pts=[(cx+u*w*ca-v*h*sa,cy+u*w*sa+v*h*ca) for u,v in((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))]
            dr.polygon(pts,outline={1:(255,0,0),1.5:(0,255,0),1.9:(255,255,0),2.4:(255,0,255)}[A])
    dr.rectangle((x0,y0,x1,y1),outline=(0,255,255))
    vis.append(bg.convert('RGB').resize((b.width//2,b.height//2)))
json.dump(out,open('stk.json','w'))
cols=3; Wm=max(v.width for v in vis); Hm=max(v.height for v in vis)
g=Image.new('RGB',(Wm*cols,Hm*4),(0,0,0))
for i,v in enumerate(vis): g.paste(v,((i%cols)*Wm,(i//cols)*Hm))
g.save('place.jpg',quality=85)
