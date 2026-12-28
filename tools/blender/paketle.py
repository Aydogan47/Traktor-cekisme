# EXR geçişlerini oyunun kullandığı WebP dosyalarına ve sprites.js'e çevirir.
#   python paketle.py CIKTI ../../www/tr
# K = siyah boyalı görüntü (yalnız yansıma), D = boyanın çarpanı. Oyun: renk = ton(K + boya * D)
import json, sys, os, glob
import numpy as np
import OpenEXR                                 # pip install OpenEXR
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
EXPO = 1.12
def lin(h): h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)]); return np.where(c > .04045, ((c+.055)/1.055)**2.4, c/12.92)
def tone(x):                                   # hafif film eğrisi: parlak yerler patlamaz
    x = np.maximum(x*EXPO, 0); a = .62; y = np.where(x < a, x, a+(1-a)*(1-np.exp(-(x-a)/(1-a)))); y = np.where(y > .0031308, 1.055*np.power(np.maximum(y, 1e-9), 1/2.4)-.055, y*12.92); return y-.045*np.sin(2*np.pi*y)
def exr(p):
    a = OpenEXR.File(p).channels()['RGBA'].pixels.astype(np.float32); al = np.clip(a[..., 3:], 0, 1)
    return np.where(al > 1e-4, a[..., :3]/np.maximum(al, 1e-4), 0), al
def save(rgb01, al, name, q=88):
    Image.fromarray((np.concatenate([np.clip(rgb01, 0, 1), al], 2)*255+.5).astype(np.uint8)).save(f'{dst}/{name}.webp', quality=q, method=6, alpha_quality=95)
def kd(base):
    w, al = exr(base+'_w.exr'); k, _ = exr(base+'_k.exr'); return k, np.maximum(w-k, 0)/.8, al
enc = lambda x: np.sqrt(np.clip(x/1.6, 0, 1))   # K ve D için kodlama (JS'teki çözme ile aynı)
R = {'tractors': {}, 'tires': {}, 'rims': {}}
wj = {}
for p in glob.glob(f'{src}/wheels*.json'): wj.update(json.load(open(p)))
for k, m in wj.items():
    if k.startswith('rim_') or k == 'palet':
        L = [kd(f'{src}/{"track" if k == "palet" else k}_{i}') for i in range(m['frames'])]
        K, D, A = (np.concatenate([l[j] for l in L], 1) for j in range(3)); n = k.replace('rim_', 'jant_')
        save(enc(K), A, n+'_k', 86); save(enc(D), A, n+'_d', 86)
        (R['tires'] if k == 'palet' else R['rims'])[k.replace('rim_', '')] = m
    else:
        L = [exr(f'{src}/tire_{k}_{i}.exr') for i in range(m['frames'])]
        save(tone(np.concatenate([l[0] for l in L], 1)), np.concatenate([l[1] for l in L], 1), 'lastik_'+k, 84); R['tires'][k] = m
if os.path.exists(f'{src}/agirlik.exr'):
    a, al = exr(f'{src}/agirlik.exr'); save(tone(a), al, 'agirlik'); R['weight'] = dict(w=a.shape[1], h=a.shape[0], ppm=200)
if os.path.exists(f'{src}/romork.json'):
    m = json.load(open(f'{src}/romork.json')); R['sled'] = dict(ppm=m['ppm'])
    for n in ('sasi', 'kutu'):
        a, al = exr(f'{src}/romork_{n}.exr'); ys, xs = np.where(al[..., 0] > .01); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
        save(tone(a[y0:y1, x0:x1]), al[y0:y1, x0:x1], 'romork_'+n, 90); R['sled'][n] = [round(float(m['origin'][0]-x0), 1), round(float(m['origin'][1]-y0), 1)]
for i in range(1, 13):
    k = f't{i}'
    if not os.path.exists(f'{src}/{k}_k.exr'): continue
    m = json.load(open(f'{src}/{k}.json')); K, D, al = kd(f'{src}/{k}')
    ys, xs = np.where(al[..., 0] > .01); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    K, D, al = (v[y0:y1, x0:x1] for v in (K, D, al)); mv = lambda p: [round(float(p[0]-x0), 1), round(float(p[1]-y0), 1)]
    for q in ('origin', 'rear', 'front', 'hitch', 'plate', 'nose'): m[q] = mv(m[q])
    m['ex'] = [mv(p) for p in m['ex']]; m['beacon'] = mv(m['beacon']) if m['beacon'] else None; m['w'], m['h'] = x1-x0, y1-y0; m['w'], m['h'] = int(m['w']), int(m['h'])
    save(tone(K+D*lin(m['color'])), al, k, 90); save(enc(K), al, k+'_k', 86); save(enc(D), al, k+'_d', 86)
    R['tractors'][k] = m
open(f'{dst}/sprites.js', 'w').write('// Blender ile üretildi (tools/blender). Elle düzenleme.\nwindow.TR_SPRITES = '+json.dumps(R, separators=(',', ':'), ensure_ascii=False)+';\n')
print(len(R['tractors']), 'traktör', sum(os.path.getsize(f) for f in glob.glob(dst+'/*'))//1024, 'KB')
