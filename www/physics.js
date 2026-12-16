// Traktör Çekişme — saf fizik modülü (çizimden bağımsız, testte de kullanılır)
(function (root) {
  const TRACK = 100; // metre, tam çekiş

  const LOADS = [
    { id: 'hafif', name: 'Hafif', ton: 6, w: 10, mult: 1.0 },
    { id: 'orta', name: 'Orta', ton: 9, w: 13, mult: 1.6 },
    { id: 'agir', name: 'Ağır', ton: 12, w: 16, mult: 2.4 },
    { id: 'cokagir', name: 'Çok ağır', ton: 16, w: 21, mult: 3.4 },
    { id: 'canavar', name: 'Canavar', ton: 22, w: 28, mult: 4.8 },
  ];

  // 10 traktör: ucuzdan pahalıya. Taban değerler; garaj parçaları bunların üstüne eklenir.
  // görünüş: s ölçek, cab kabinli mi, stacks egzoz sayısı, duals çift arka teker, blower kompresör
  const TRACTORS = [
    { name: 'Tosun 35', hp: 35, cost: 0, color: '#c8361f', s: 0.82, cab: false, stacks: 1 },
    { name: 'Çiftçi 50', hp: 50, cost: 400, color: '#2f6fc0', s: 0.87, cab: false, stacks: 1 },
    { name: 'Bereket 65', hp: 65, cost: 900, color: '#3f8f3a', s: 0.91, cab: true, stacks: 1 },
    { name: 'Toprak 80', hp: 80, cost: 1600, color: '#e0761e', s: 0.95, cab: true, stacks: 1 },
    { name: 'Kartal 100', hp: 100, cost: 2600, color: '#b3261e', s: 1.0, cab: true, stacks: 1 },
    { name: 'Pehlivan 125', hp: 125, cost: 4000, color: '#5d6d7e', s: 1.04, cab: true, stacks: 2 },
    { name: 'Yıldırım 150', hp: 150, cost: 6000, color: '#e8b81f', s: 1.08, cab: true, stacks: 2 },
    { name: 'Kızıl 185', hp: 185, cost: 8500, color: '#8e1f14', s: 1.12, cab: true, stacks: 2, duals: true },
    { name: 'Titan 230', hp: 230, cost: 12000, color: '#262626', s: 1.16, cab: true, stacks: 2, duals: true, blower: true },
    { name: 'Kızıl Tepe Canavarı', hp: 300, cost: 16000, color: '#c8361f', s: 1.2, cab: true, stacks: 3, duals: true, blower: true },
  ];

  const UPGRADES = [
    { id: 'motor', name: 'Motor', desc: 'Daha çok güç', max: 5, cost: [80, 250, 600, 1200] },
    { id: 'lastik', name: 'Lastik', desc: 'Daha az patinaj', max: 5, cost: [70, 220, 520, 1000] },
    { id: 'agirlik', name: 'Ön ağırlık', desc: 'Daha az şaha kalkma', max: 5, cost: [50, 160, 400, 800] },
    { id: 'sogutma', name: 'Soğutma', desc: 'Motor geç ısınır', max: 5, cost: [50, 160, 400, 800] },
  ];

  function stats(lv, tr) {
    const i = Math.max(0, Math.min(TRACTORS.length - 1, tr | 0));
    return {
      power: 30 + i * TB.power + (lv.motor - 1) * 6,
      grip: 1 + i * TB.grip + (lv.lastik - 1) * 0.16,
      front: 13 + i * TB.front + (lv.agirlik - 1) * 3.2,
      cool: 1 + i * TB.cool + (lv.sogutma - 1) * 0.3,
    };
  }
  // her traktör seviyesinin tabana eklediği
  const TB = { power: 5.5, grip: 0.12, front: 3.2, cool: 0.12 };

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
  function botRun(lv, load, ai, tr) {
    const st = stats(lv, tr), r = newRun(), DT = 1 / 120;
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

  // Lig rakipleri (kurgusal). tr: traktör sırası, lv: garaj seviyeleri [motor, lastik, ön ağırlık, soğutma]
  const RIVALS = [
    { name: 'Köylü Hasan', color: '#3f8f3a', tr: 0, lv: [1, 1, 1, 1], load: 0, ai: { h: 65, p: 0.3, r: 40 }, prize: 100 },
    { name: 'Ayşe Abla', color: '#2f6fc0', tr: 1, lv: [1, 2, 1, 2], load: 1, ai: { h: 95, p: 0.4, r: 94.5 }, prize: 200 },
    { name: 'Çamurcu Rıza', color: '#8a5a2b', tr: 2, lv: [2, 2, 2, 2], load: 1, ai: { h: 60, p: 0.35, r: 59.5 }, prize: 350 },
    { name: 'Kara Mehmet', color: '#4a4a4a', tr: 3, lv: [2, 3, 2, 3], load: 2, ai: { h: 75, p: 0.35, r: 65 }, prize: 550 },
    { name: 'Fırtına Elif', color: '#8a4fd1', tr: 4, lv: [3, 3, 3, 3], load: 2, ai: { h: 30, p: 0.7, r: 5 }, prize: 800 },
    { name: 'Demir Yusuf', color: '#7a8a99', tr: 5, lv: [3, 4, 3, 4], load: 3, ai: { h: 85, p: 0.6, r: 75 }, prize: 1200 },
    { name: 'Usta Zeynep', color: '#e08a1e', tr: 7, lv: [4, 4, 4, 4], load: 3, ai: { h: 40, p: 0.75, r: 15 }, prize: 1800 },
    { name: 'Kızıl Tepe Şampiyonu', color: '#ffc53d', tr: 9, lv: [5, 5, 5, 5], load: 4, ai: { h: 30, p: 0.45, r: 20 }, prize: 3000 },
  ];
  function rivalLv(rv) { return { motor: rv.lv[0], lastik: rv.lv[1], agirlik: rv.lv[2], sogutma: rv.lv[3] }; }
  function rivalRun(rv) { return botRun(rivalLv(rv), LOADS[rv.load], rv.ai, rv.tr); }

  // Kim kazandı? İkisi de tam çektiyse süre, yoksa mesafe belirler.
  function beats(a, b) {
    const af = a.state === 'full', bf = b.state === 'full';
    if (af && bf) return a.t < b.t;
    if (af !== bf) return af;
    return a.x > b.x;
  }

  const api = { TRACK, LOADS, UPGRADES, TRACTORS, RIVALS, stats, newRun, step, coins, botRun, rivalLv, rivalRun, beats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Phys = api;
})(this);
