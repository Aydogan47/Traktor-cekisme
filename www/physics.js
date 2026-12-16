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

  const api = { TRACK, LOADS, UPGRADES, stats, newRun, step, coins };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Phys = api;
})(this);
