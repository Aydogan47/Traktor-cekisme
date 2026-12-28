# Traktör modelleri (Blender)

`www/tr/` içindeki traktör, teker ve römork resimleri bu betiklerle Blender'da (Cycles, CPU) üretilir. Tasarımlar oyuna özgüdür; gerçek marka, logo veya birebir model kullanılmaz.

```
pip install bpy OpenEXR numpy pillow
python traktor_model.py -- cikti t2 onizleme    # hızlı deneme (tek PNG, ~20 sn)
python traktor_model.py -- cikti t2             # son kalite gövde (t1..t12, ~2 dk)
python traktor_model.py -- cikti wheels         # ortak lastik, jant, palet, ağırlık
python traktor_model.py -- cikti romork         # çekiş römorku
python paketle.py cikti ../../www/tr            # kırpar, WebP yapar, sprites.js yazar
```

- `tN.webp` fabrika rengindeki gövdedir. `tN_k` (yansıma) ve `tN_d` (boya çarpanı) resimlerinden oyun istediği boyayı hesaplar.
- Lastik şeritleri bir tırnak aralığını, jant şeritleri 45 dereceyi kapsar; ışık dönmez, sadece teker döner.
- Yeni traktör: `SPECS` sözlüğüne satır ekle, aynı `rr/fr/wb/color` değerleriyle `www/physics.js` içine `spr: 'tN'` yaz.
