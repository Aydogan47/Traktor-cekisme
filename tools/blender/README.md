# Traktör modelleri (Blender)

`www/tr/` içindeki traktör görselleri bu betiklerle Blender'da (Cycles, CPU) üretilir.

```
pip install bpy
python traktor_model.py -- cikti/ t1   # t1..t4: Toprak 60, Bereket 75, Kartal 90, Yıldırım 100
python paketle.py cikti/ ../../www/tr   # gövdeyi kırpar, teker karelerini şerit yapar, sprites.js yazar
```

Her traktör: gövde (tekerleksiz), arka ve ön teker için 8'er kare (bir tırnak aralığında dönüş).
Yeni traktör için `SPECS` sözlüğüne bir satır ekle, `www/physics.js` içinde `body: 'sprite', spr: 'tN'` ver.
