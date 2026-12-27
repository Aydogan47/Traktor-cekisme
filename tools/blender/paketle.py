import json,sys,os
from PIL import Image
out,dst=sys.argv[1],sys.argv[2]; os.makedirs(dst,exist_ok=True)
allm={}
for k in ('t1','t2','t3','t4'):
    m=json.load(open(f'{out}/{k}.json'))
    b=Image.open(f'{out}/{k}_body.png'); bb=b.getbbox()
    # boş kenarları kırp, kaydırmayı meta'ya işle
    b=b.crop(bb); dx,dy=bb[0],bb[1]
    for key in ('origin','rearN','rearF','frontN','frontF','ex','hitch'): m[key]=[round(m[key][0]-dx,2),round(m[key][1]-dy,2)]
    m['w'],m['h']=b.size
    b.save(f'{dst}/{k}_body.png',optimize=True)
    for tag in ('rear','front'):
        W=m[tag+'W']; s=W['size']; sheet=Image.new('RGBA',(s*W['frames'],s))
        for i in range(W['frames']): sheet.alpha_composite(Image.open(f'{out}/{k}_{tag}_{i}.png'),(i*s,0))
        sheet.save(f'{dst}/{k}_{tag}.png',optimize=True)
    allm[k]=m
open(f'{dst}/sprites.js','w').write('// Blender ile üretildi (traktör modelleri). Elle düzenleme.\nwindow.TR_SPRITES = '+json.dumps(allm,separators=(',',':'))+';\n')
print({k:(v['w'],v['h']) for k,v in allm.items()})
