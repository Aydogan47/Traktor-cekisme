// Traktör Çekişme — saf fizik modülü (çizimden bağımsız, testte de kullanılır)
(function (root) {
  const TRACK = 100; // metre, tam çekiş

  const LOADS = [
    { id: 'hafif', name: 'Hafif', ton: 6, w: 10, mult: 1.0 },
    { id: 'orta', name: 'Orta', ton: 9, w: 13, mult: 1.6 },
    { id: 'agir', name: 'Ağır', ton: 12, w: 16, mult: 2.4 },
  ];

  const UPGRADES = [
    { id: 'motor', name: 'Motor', desc: 'Daha çok güç', max: 5, cost: [60, 140, 260, 450] },
    { id: 'lastik', name: 'Lastik', desc: 'Daha az patinaj', max: 5, cost: [50, 120, 220, 380] },
    { id: 'agirlik', name: 'Ön ağırlık', desc: 'Daha az şaha kalkma', max: 5, cost: [40, 100, 190, 320] },
    { id: 'sogutma', name: 'Soğutma', desc: 'Motor geç ısınır', max: 5, cost: [40, 100, 190, 320] },
  ];

  function stats(lv) {
    return {
      power: 30 + (lv.motor - 1) * 6,
      grip: 1 + (lv.lastik - 1) * 0.16,
      front: 13 + (lv.agirlik - 1) * 3.2,
      cool: 1 + (lv.sogutma - 1) * 0.3,
    };
  }

  function newRun() {
    return { x: 0, v: 0, thr: 0, pitch: 0, pv: 0, heat: 0, sink: 0, slip: 0, t: 0, still: 0, state: 'run', mud: 1 };
  }

  // Bir fizik adımı. hold: gaz basılı mı. Döner: run nesnesi (state: run|full|stop|flip|blow)
  function step(r, hold, dt, st, load) {
    if (r.state !== 'run') return r;
    r.t += dt;
    r.thr += ((hold ? 1 : 0) - r.thr) * Math.min(1, dt * (hold ? 2.2 : 4.5));

    const feng = st.power * r.thr / (1 + r.v * 0.16);
    // çamur yer yer daha kaygan
    r.mud = 0.86 + 0.14 * Math.sin(r.x * 0.45) * Math.sin(r.x * 0.13 + 1);
    const tract = st.grip * (24 + r.pitch * 26) * r.mud;
    let fdel = feng;
    let slip = 0;
    if (feng > tract) {
      slip = (feng - tract) / tract;
      fdel = tract * (1 - Math.min(0.45, slip * 0.6));
      r.sink = Math.min(1, r.sink + slip * dt * 0.5);
    } else {
      r.sink = Math.max(0, r.sink - dt * 0.06);
    }
    r.slip = slip;

    const prog = Math.min(1, r.x / TRACK);
    const fsled = load.w * (0.45 + 1.9 * Math.pow(prog, 1.6)); // ağırlık kutusu öne kayar
    const froll = 1.2 + r.sink * 10 + r.v * r.v * 0.35;
    const M = 5 + load.w * 0.45;
    const net = fdel - fsled - froll;
    r.v = Math.max(0, r.v + (net / M) * dt);
    r.x += r.v * dt;

    // şaha kalkma
    const pt = Math.max(0, (fdel - st.front) * 0.05);
    r.pv += ((pt - r.pitch) * 13 - r.pv * 3.0) * dt;
    r.pitch += r.pv * dt;
    if (r.pitch < 0) { r.pitch = 0; if (r.pv < 0) r.pv = -r.pv * 0.25; }
    if (r.pitch > 0.82) { r.state = 'flip'; return r; }

    // ısı
    if (r.thr > 0.72) r.heat += (r.thr - 0.72) * 42 * dt / st.cool;
    else r.heat = Math.max(0, r.heat - 18 * dt);
    if (r.heat >= 100) { r.heat = 100; r.state = 'blow'; return r; }

    if (r.x >= TRACK) { r.x = TRACK; r.state = 'full'; return r; }
    if (r.x > 3 && r.v < 0.35) { r.still += dt; if (r.still > 1.5) r.state = 'stop'; }
    else r.still = 0;
    if (r.t > 45) r.state = 'stop';
    return r;
  }

  function coins(dist, load, full) {
    return Math.round(dist * load.mult + (full ? 50 * load.mult : 0));
  }

  // Yapay zekâ sürücü: ısı/şaha kalkma eşiğinde gazı bırakır, soğuyunca yine basar.
  // ai: { h: bırakma ısısı, p: bırakma eğimi, r: yeniden basma ısısı }
  // Döner: { rec: [[x, pitch], ...] (0.1 sn aralıkla, hayalet biçimi), x, t, state }
  function botRun(lv, load, ai) {
    const st = stats(lv), r = newRun(), DT = 1 / 120;
    const rec = [[0, 0]];
    let hold = true, acc = 0;
    while (r.state === 'run') {
      if (hold && (r.heat > ai.h || r.pitch > ai.p)) hold = false;
      else if (!hold && r.heat < ai.r && r.pitch < ai.p * 0.5) hold = true;
      step(r, hold, DT, st, load);
      acc += DT;
      if (acc >= 0.1 - 1e-9) { acc -= 0.1; rec.push([+r.x.toFixed(2), +r.pitch.toFixed(3)]); }
    }
    rec.push([+r.x.toFixed(2), +r.pitch.toFixed(3)]);
    return { rec, x: r.x, t: r.t, state: r.state };
  }

  // Lig rakipleri (kurgusal). lv: garaj seviyeleri [motor, lastik, ön ağırlık, soğutma]
  const RIVALS = [
    { name: 'Köylü Hasan', color: '#3f8f3a', lv: [1, 1, 1, 1], load: 0, ai: { h: 65, p: 0.3, r: 40 }, prize: 60 },
    { name: 'Ayşe Abla', color: '#2f6fc0', lv: [2, 1, 2, 1], load: 0, ai: { h: 40, p: 0.4, r: 30 }, prize: 90 },
    { name: 'Çamurcu Rıza', color: '#8a5a2b', lv: [2, 2, 2, 2], load: 1, ai: { h: 45, p: 0.55, r: 35 }, prize: 130 },
    { name: 'Kara Mehmet', color: '#4a4a4a', lv: [3, 3, 2, 3], load: 1, ai: { h: 85, p: 0.65, r: 84.5 }, prize: 180 },
    { name: 'Fırtına Elif', color: '#8a4fd1', lv: [3, 3, 3, 3], load: 2, ai: { h: 80, p: 0.7, r: 79.5 }, prize: 240 },
    { name: 'Demir Yusuf', color: '#7a8a99', lv: [4, 4, 4, 4], load: 1, ai: { h: 60, p: 0.65, r: 59.5 }, prize: 320 },
    { name: 'Usta Zeynep', color: '#e08a1e', lv: [4, 5, 4, 5], load: 2, ai: { h: 95, p: 0.65, r: 94.5 }, prize: 420 },
    { name: 'Kızıl Tepe Şampiyonu', color: '#ffc53d', lv: [5, 5, 5, 5], load: 2, ai: { h: 95, p: 0.5, r: 85 }, prize: 600 },
  ];
  function rivalLv(rv) { return { motor: rv.lv[0], lastik: rv.lv[1], agirlik: rv.lv[2], sogutma: rv.lv[3] }; }

  // Kim kazandı? İkisi de tam çektiyse süre, yoksa mesafe belirler.
  function beats(a, b) {
    const af = a.state === 'full', bf = b.state === 'full';
    if (af && bf) return a.t < b.t;
    if (af !== bf) return af;
    return a.x > b.x;
  }

  const api = { TRACK, LOADS, UPGRADES, RIVALS, stats, newRun, step, coins, botRun, rivalLv, beats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Phys = api;
})(this);
