import json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
T='/home/claude/traktor-cekisme/www/tr/'
W={'t1':[390,280,540,335],'t2':[400,285,545,340],'t3':[430,330,570,380],'t4':[440,360,600,410],'t5':[420,360,590,410],'t6':[430,365,600,410],'t7':[430,340,600,390],'t8':[430,350,580,400],'t9':[835,285,950,335],'t10':[440,283,590,330],'t11':[450,310,625,365],'t12':[440,350,640,400]}
res={}; crops=[]
for n,(x0,y0,x1,y1) in W.items():
    k=np.asarray(Image.open(T+n+'_k.webp').convert('RGBA')).astype(float); d=np.asarray(Image.open(T+n+'_d.webp').convert('RGBA')).astype(float)
    kl=k[y0:y1,x0:x1,:3].mean(2); dl=d[y0:y1,x0:x1,:3].mean(2)
    bgk=nd.grey_opening(kl,size=(11,11)); bgd=nd.grey_closing(dl,size=(11,11))
    m=((kl-bgk)>28)|((bgd-dl)>40)
    # uzun yatay çizgileri at
    for r in range(m.shape[0]):
        if m[r].mean()>0.6: m[r]=False
    m=nd.binary_opening(m,structure=np.ones((2,1)))
    lab,nl=nd.label(nd.binary_dilation(m,iterations=4))
    if nl==0: print(n,'yok'); continue
    sz=nd.sum(m,lab,range(1,nl+1)); big=np.argmax(sz)+1
    ys,xs=np.nonzero(m&(lab==big))
    bb=[int(xs.min()+x0),int(ys.min()+y0),int(xs.max()+x0),int(ys.max()+y0)]
    res[n]=bb; print(n,bb,int(sz.max()))
    b=Image.open(T+n+'.webp').convert('RGBA'); bg=Image.new('RGBA',b.size,(90,140,200,255)); bg.alpha_composite(b)
    c=bg.crop((x0-20,y0-20,x1+20,y1+20)).convert('RGB'); dr=ImageDraw.Draw(c); dr.rectangle((bb[0]-x0+20,bb[1]-y0+20,bb[2]-x0+20,bb[3]-y0+20),outline=(0,255,0))
    crops.append(c.resize((c.width*2,c.height*2)))
json.dump(res,open('labels.json','w'))
H=sum(c.height for c in crops); Wd=max(c.width for c in crops); g=Image.new('RGB',(Wd,H)); y=0
for c in crops: g.paste(c,(0,y)); y+=c.height
g.save('det.jpg')
