// Traktör Çekişme — oyun, çizim, ses, görevler, günlük ödüller ve 2 kişilik VS modları
(function () {
  'use strict';
  const {
    TRACK, TUG_GOAL, LOADS, WEATHERS, UPGRADES, TRACTORS, RIVALS,
    MISSIONS, DAILY_REWARDS, getRank, dailyQuestsFor,
    stats, newRun, step, coins, newTug, stepTug, rivalRun, beats,
  } = window.Phys;

  const SHARE_URL = 'https://aydogan47.github.io/Traktor-cekisme/';

  const PAINTS = [
    { id: 'fabrika', name: 'Fabrika', col: null, cost: 0 },
    { id: 'kirmizi', name: 'Kırmızı', col: '#c8361f', cost: 0 },
    { id: 'yesil', name: 'Yeşil', col: '#3f8f3a', cost: 150 },
    { id: 'mavi', name: 'Mavi', col: '#2f6fc0', cost: 150 },
    { id: 'turuncu', name: 'Turuncu', col: '#e0761e', cost: 250 },
    { id: 'siyah', name: 'Siyah', col: '#2b2b2b', cost: 400 },
    { id: 'mor', name: 'Mor', col: '#7b3fc4', cost: 500 },
    { id: 'altin', name: 'Altın', col: '#e8b81f', cost: 650 },
  ];

  const RIMS = [
    { id: 'fabrika', name: 'Fabrika', c1: '#a2b0bc', c2: '#dfe3e6', c3: '#ccd6de', c4: '#6f7d89', cost: 0 },
    { id: 'altin', name: 'Altın', c1: '#c9a21a', c2: '#ffcf3d', c3: '#e2b52a', c4: '#9c7a12', cost: 0 },
    { id: 'krom', name: 'Krom', c1: '#a2b0bc', c2: '#eef4f8', c3: '#ccd6de', c4: '#6f7d89', cost: 200 },
    { id: 'kirmizi', name: 'Kırmızı', c1: '#9c1f0e', c2: '#e8452b', c3: '#c8321b', c4: '#691206', cost: 250 },
    { id: 'siyah', name: 'Siyah', c1: '#1a1a1a', c2: '#424242', c3: '#2c2c2c', c4: '#0d0d0d', cost: 300 },
  ];

  const HORNS = [
    { id: 'klasik', name: 'Klasik', icon: '📯', cost: 0 },
    { id: 'havali', name: 'Havalı', icon: '🚛', cost: 200 },
    { id: 'cifttone', name: 'Çift Ton', icon: '🎺', cost: 350 },
    { id: 'dugun', name: 'Düğün', icon: '🎉', cost: 500 },
    { id: 'bocek', name: 'Böcek Dansı', icon: '🐞', cost: 0 },
    { id: 'ozel', name: 'Özel Ses', icon: '🎵', cost: 0, file: true },
  ];
  // Özel korna: www/sesler/korna-ozel.mp3 eklenirse listede çıkar
  let customHornOK = false;
  const customHorn = new Audio('sesler/korna-ozel.mp3');
  customHorn.preload = 'auto';
  customHorn.addEventListener('canplaythrough', () => { if (!customHornOK) { customHornOK = true; try { if (mode === 'garage') renderGarage(); } catch (e) {} } }, { once: true });
  customHorn.addEventListener('error', () => { customHornOK = false; });
  // ---------- çıkartmalar (hepsi kodla çizilir) ----------
  const STICKERS = [
    { id: 'yok', name: 'Yok' },
    { id: 'tr', name: 'Türk Bayrağı' },
    { id: 'sk', name: 'Sarı-Kırmızı' },
    { id: 'sl', name: 'Sarı-Lacivert' },
    { id: 'sb', name: 'Siyah-Beyaz' },
    { id: 'bm', name: 'Bordo-Mavi' },
    { id: 'yb', name: 'Yeşil-Beyaz' },
    { id: 'alev', name: 'Alev' },
    { id: 'simsek', name: 'Şimşek' },
    { id: 'yildiz', name: 'Yıldız' },
    { id: 'dama', name: 'Dama' },
    { id: 'no1', name: 'Bir Numara' },
  ];
  const SLOTS = [{ id: 'kaput', name: 'Kaput' }, { id: 'camurluk', name: 'Çamurluk' }];

  const $ = (id) => document.getElementById(id);

  // ---------- tarih & günlük yardımcılar ----------
  function dateKey(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // ---------- kayıt (eski kayıtlarla tam uyumlu) ----------
  const SAVE_KEY = 'tc_save_v1';
  const defDaily = () => ({
    date: dateKey(0),
    streak: 0,
    claimedDate: '',
    prog: { dist: 0, pulls: 0, fulls: 0, perfects: 0, gates: 0, turbos: 0, hardw: 0, saves: 0 },
    done: [],
  });
  const defSave = () => ({
    coins: 0,
    lv: { motor: 1, lastik: 1, agirlik: 1, sogutma: 1, turbo: 1 },
    best: {},
    top: [],
    load: 0,
    weather: 0,
    sound: true,
    league: 0,
    paint: 'fabrika',
    paints: ['fabrika'],
    trPaints: {},
    rim: 'fabrika',
    rims: ['fabrika', 'altin'],
    horn: 'klasik',
    horns: ['klasik'],
    plate: 'SGS',
    tr: 0,
    trs: [0],
    doneMis: [],
    perfects: 0,
    vsPlayed: 0,
    tugPlayed: 0,
    totDist: 0,
    pulls: 0,
    fullStreak: 0,
    bestStreak: 0,
    closeSaves: 0,
    bonusGates: 0,
    styleBought: false,
    daily: defDaily(),
  });
  let save;
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    save = Object.assign(defSave(), raw);
    save.lv = Object.assign({ motor: 1, lastik: 1, agirlik: 1, sogutma: 1, turbo: 1 }, raw.lv || {});
    save.daily = Object.assign(defDaily(), raw.daily || {});
    save.daily.prog = Object.assign(defDaily().prog, (raw.daily && raw.daily.prog) || {});
    if (!Array.isArray(save.daily.done)) save.daily.done = [];
  } catch (e) {
    save = defSave();
  }
  if (!Array.isArray(save.paints) || !save.paints.includes('fabrika')) save.paints = ['fabrika'];
  if (!Array.isArray(save.rims)) save.rims = ['altin'];
  if (!save.rims.includes('fabrika')) {
    // eski kayıt: altın jant varsayılandı; yeni modellerin kendi jant rengi görünsün
    save.rims = ['fabrika', 'altin'].concat(save.rims.filter((x) => x !== 'altin'));
    if (save.rim === 'altin') save.rim = 'fabrika';
  }
  if (!Array.isArray(save.horns) || !save.horns.includes('klasik')) save.horns = ['klasik'];
  if (!Array.isArray(save.trs) || !save.trs.includes(0)) save.trs = [0];
  if (!Array.isArray(save.doneMis)) save.doneMis = [];
  if (!save.trs.includes(save.tr)) save.tr = 0;
  if (save.load >= LOADS.length || save.load < 0) save.load = 0;
  if (save.weather >= WEATHERS.length || save.weather < 0) save.weather = 0;
  if (!save.plate || typeof save.plate !== 'string' || save.plate === 'RHF') save.plate = 'SGS';
  if (!save.trNames || typeof save.trNames !== 'object') save.trNames = {};
  if (!save.stickers || typeof save.stickers !== 'object') save.stickers = {};

  function syncDaily() {
    const today = dateKey(0);
    if (save.daily.date !== today) {
      save.daily.date = today;
      save.daily.prog = defDaily().prog;
      save.daily.done = [];
      if (save.daily.claimedDate && save.daily.claimedDate !== dateKey(-1) && save.daily.claimedDate !== today) {
        save.daily.streak = 0;
      }
    }
  }
  syncDaily();
  const canClaimDaily = () => { syncDaily(); return save.daily.claimedDate !== dateKey(0); };
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  const ghostKey = (l) => 'tc_ghost_' + LOADS[l].id;
  const loadGhost = (l) => { try { return JSON.parse(localStorage.getItem(ghostKey(l)) || 'null'); } catch (e) { return null; } };

  function rankInfo() {
    const pts = Math.round((save.totDist || 0) * 0.4)
      + save.doneMis.length * 120
      + save.league * 220
      + (save.trs.length - 1) * 180
      + (save.perfects || 0) * 25;
    return getRank(pts);
  }

  // ---------- bildirim (toast) ----------
  const toastQ = [];
  let toastBusy = false;
  function showToast(txt) {
    toastQ.push(txt);
    if (!toastBusy) nextToast();
  }
  function nextToast() {
    if (!toastQ.length) { toastBusy = false; return; }
    toastBusy = true;
    const el = $('toast');
    el.textContent = toastQ.shift();
    el.classList.add('on');
    setTimeout(() => {
      el.classList.remove('on');
      setTimeout(nextToast, 320);
    }, 2400);
  }

  // ---------- tuval ----------
  const cv = $('cv');
  const mainCtx = cv.getContext('2d');
  let ctx = mainCtx;
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- ses ----------
  let ac = null, eng = null, engGain = null, filt = null, chug = null, turboOsc = null, turboGain = null;
  function audioInit() {
    if (ac || !save.sound) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      eng = ac.createOscillator(); eng.type = 'sawtooth';
      const sub = ac.createOscillator(); sub.type = 'square';
      filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 400;
      engGain = ac.createGain(); engGain.gain.value = 0;
      const subGain = ac.createGain(); subGain.gain.value = 0.35;
      eng.connect(filt); sub.connect(subGain); subGain.connect(filt);
      const chugGain = ac.createGain(); chugGain.gain.value = 0.55;
      chug = ac.createOscillator(); chug.type = 'square'; chug.frequency.value = 12;
      const chugAmt = ac.createGain(); chugAmt.gain.value = 0.45;
      chug.connect(chugAmt); chugAmt.connect(chugGain.gain);
      filt.connect(chugGain); chugGain.connect(engGain); engGain.connect(ac.destination);
      chug.start();
      turboOsc = ac.createOscillator(); turboOsc.type = 'sine'; turboOsc.frequency.value = 900;
      turboGain = ac.createGain(); turboGain.gain.value = 0;
      turboOsc.connect(turboGain); turboGain.connect(ac.destination); turboOsc.start();
      eng.frequency.value = 45; sub.frequency.value = 22.5;
      eng.start(); sub.start();
      eng._sub = sub;
    } catch (e) { ac = null; }
  }
  function engineSound(on, thr, v, slip, nitroOn) {
    if (!ac || !eng) return;
    const t = ac.currentTime;
    const nb = nitroOn ? 18 : 0;
    const f = 38 + thr * 75 + v * 5 + Math.min(1, slip) * 35 + nb;
    eng.frequency.setTargetAtTime(f, t, 0.05);
    eng._sub.frequency.setTargetAtTime(f / 2, t, 0.05);
    filt.frequency.setTargetAtTime(300 + thr * 900 + (nitroOn ? 800 : 0), t, 0.05);
    engGain.gain.setTargetAtTime(on && save.sound ? 0.06 + thr * 0.08 + (nitroOn ? 0.03 : 0) : 0, t, 0.08);
    chug.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    turboOsc.frequency.setTargetAtTime(900 + thr * 1900 + v * 60 + (nitroOn ? 1100 : 0), t, 0.16);
    turboGain.gain.setTargetAtTime(on && save.sound ? (nitroOn ? 0.042 : thr * thr * 0.012) : 0, t, 0.15);
  }
  function boom(dur = 0.6, vol = 0.5) {
    if (!ac || !save.sound) return;
    const n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const src = ac.createBufferSource(); src.buffer = buf;
    const g = ac.createGain(); g.gain.value = vol;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    src.connect(lp); lp.connect(g); g.connect(ac.destination); src.start();
  }
  function cheer(dur = 1.1, vol = 0.22) {
    if (!ac || !save.sound) return;
    const n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const p = i / n;
      const env = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * Math.pow(1 - p, 1.3);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 1.4;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(bp); bp.connect(g); g.connect(ac.destination); src.start();
  }
  function blip(freq, dur = 0.12, type = 'square', vol = 0.08) {
    if (!ac || !save.sound) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    g.gain.setTargetAtTime(0, ac.currentTime + dur * 0.6, 0.03);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur + 0.12);
  }
  function coinChime() {
    blip(988, 0.08, 'triangle', 0.11);
    setTimeout(() => blip(1319, 0.18, 'triangle', 0.11), 75);
  }
  function chirp(f0, f1, startOff, dur, type = 'square', vol = 0.06) {
    if (!ac || !save.sound) return;
    const t0 = ac.currentTime + startOff;
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), vib = ac.createOscillator(), vg = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f1, t0 + dur);
    vib.frequency.value = 28; vg.gain.value = f0 * 0.03; vib.connect(vg); vg.connect(o.frequency);
    lp.type = 'lowpass'; lp.frequency.value = 2600;
    g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(lp); lp.connect(g); g.connect(ac.destination);
    o.start(t0); vib.start(t0); o.stop(t0 + dur + 0.02); vib.stop(t0 + dur + 0.02);
  }
  function toneAt(freqs, startOff, dur, type = 'sawtooth', vol = 0.08) {
    if (!ac || !save.sound) return;
    const t0 = ac.currentTime + startOff;
    for (const f of freqs) {
      const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o.type = type; o.frequency.value = f;
      lp.type = 'lowpass'; lp.frequency.value = 1600;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
      g.gain.setValueAtTime(vol, t0 + Math.max(0.03, dur - 0.04));
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(lp); lp.connect(g); g.connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
  }
  function playHorn(id) {
    unlock();
    if (!ac || !save.sound) return;
    const h = id || save.horn || 'klasik';
    if (h === 'klasik') {
      toneAt([295, 370], 0, 0.28, 'sawtooth', 0.075);
    } else if (h === 'havali') {
      toneAt([185, 233, 277], 0, 0.48, 'sawtooth', 0.07);
    } else if (h === 'cifttone') {
      toneAt([440, 554], 0, 0.16, 'sawtooth', 0.07);
      toneAt([554, 659], 0.19, 0.26, 'sawtooth', 0.07);
    } else if (h === 'ozel' && customHornOK) {
      try { customHorn.currentTime = 0; customHorn.play().catch(() => {}); } catch (e) {}
    } else if (h === 'bocek') {
      // kendi bestemiz: kıkırdak böcek melodisi (lü-lü-lü, duk-tur, yuk-mu, duk-tur)
      const N = [[880, 990, 0, 0.09], [880, 990, 0.11, 0.09], [880, 1046, 0.22, 0.1], [330, 300, 0.38, 0.1], [440, 392, 0.5, 0.18],
        [784, 830, 0.76, 0.1], [659, 622, 0.88, 0.14], [330, 300, 1.08, 0.1], [523, 392, 1.2, 0.26]];
      for (const [f0, f1, at, d] of N) chirp(f0, f1, at, d);
    } else if (h === 'dugun') {
      toneAt([392, 494], 0, 0.11, 'sawtooth', 0.07);
      toneAt([392, 494], 0.14, 0.11, 'sawtooth', 0.07);
      toneAt([494, 587], 0.28, 0.22, 'sawtooth', 0.075);
      toneAt([392, 494], 0.54, 0.11, 'sawtooth', 0.07);
      toneAt([587, 740], 0.68, 0.22, 'sawtooth', 0.08);
    }
    buzz(35);
  }
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  // ---------- oyun durumu ----------
  const gas = $('gas');
  const turboBtn = $('turboBtn');
  let curLoad = save.load || 0;
  let loadIdx = save.load || 0;
  let weatherIdx = save.weather || 0;
  let mode = 'home';
  let paused = false;
  let run = null, st = null, load = null, curWeather = WEATHERS[weatherIdx];
  let hold = false, turboHold = false, countT = 0, animT = 0;
  let launchRev = 0, launchText = '', launchTextT = 0, lastMilestone = 0;
  let bonusGate = null, beatBestNotified = false, runExtraCoins = 0;
  let ghost = null, rec = [], recT = 0;
  let wheelA = 0, frontA = 0, mudCoat = 0, shake = 0, flash = 0, flipA = 0, flipV = 0;
  let lightning = 0;
  let parts = [], popups = [];
  let camX = 0;
  let kind = 'free';
  let rival = null;
  let ghostCol = null;
  let noSled = false, idleThr = 0.1;
  let viewTr = save.tr;
  let drawPaint = null;
  let stkSlot = 'kaput';
  let misCat = 'Tümü';
  let lastShareText = '';
  const MENUS = ['home', 'garage', 'league', 'missions', 'records'];
  const isMenu = () => MENUS.includes(mode);

  if (!save.trPaints || typeof save.trPaints !== 'object') {
    save.trPaints = {};
    if (save.paint && save.paint !== 'fabrika') save.trPaints[save.tr] = save.paint;
  }
  const paintIdFor = (i) => {
    const k = i | 0;
    if (!save.trs.includes(k)) return 'fabrika';
    return save.trPaints[k] || 'fabrika';
  };
  const paintFor = (i) => {
    if (drawPaint) return drawPaint;
    const pid = paintIdFor(i);
    if (pid === 'fabrika') return TRACTORS[i].color;
    return (PAINTS.find((p) => p.id === pid) || PAINTS[0]).col || TRACTORS[i].color;
  };
  const rimStyle = () => RIMS.find((r) => r.id === save.rim) || RIMS[0];
  const fmt = (n) => n.toLocaleString('tr-TR');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function bestAll() {
    let b = null;
    LOADS.forEach((ld, i) => { const d = save.best[ld.id]; if (d && (!b || d * ld.mult > b.d * LOADS[b.l].mult)) b = { d, l: i }; });
    return b;
  }
  const unlock = () => { audioInit(); if (ac && ac.state === 'suspended') ac.resume(); };

  function addPopup(x, y, text, col) {
    popups.push({ x, y, text, col: col || '#ffc53d', life: 1.5, max: 1.5 });
  }

  // ---------- görev & günlük görev kontrolü ----------
  function missionProgress(m) {
    if (save.doneMis.includes(m.id)) return m.goal;
    switch (m.id) {
      case 'first_pull': return Math.min(m.goal, save.pulls || 0);
      case 'bonus_gate_3': return Math.min(m.goal, save.bonusGates || 0);
      case 'perfect_3':
      case 'perfect_10': return Math.min(m.goal, save.perfects || 0);
      case 'close_save_3': return Math.min(m.goal, save.closeSaves || 0);
      case 'streak_3': return Math.min(m.goal, save.bestStreak || 0);
      case 'dist_500':
      case 'dist_2500': return Math.min(m.goal, Math.floor(save.totDist || 0));
      case 'collect_3':
      case 'collect_6': return Math.min(m.goal, save.trs.length);
      case 'max_upg': return Object.values(save.lv).some((v) => v >= 5) ? 1 : 0;
      case 'style_buy': return save.styleBought ? 1 : 0;
      case 'league_3':
      case 'league_all': return Math.min(m.goal, save.league || 0);
      case 'vs_play': return Math.min(m.goal, save.vsPlayed || 0);
      case 'tug_3': return Math.min(m.goal, save.tugPlayed || 0);
      default: return 0;
    }
  }

  function bumpDaily(type, amt) {
    syncDaily();
    save.daily.prog[type] = (save.daily.prog[type] || 0) + amt;
    const qs = dailyQuestsFor(save.daily.date);
    let changed = false;
    for (const q of qs) {
      if (!save.daily.done.includes(q.id) && (save.daily.prog[q.type] || 0) >= q.goal) {
        save.daily.done.push(q.id);
        save.coins += q.reward;
        changed = true;
        showToast(`📅 Günlük Görev: ${q.name} (+${q.reward} 🪙)`);
        coinChime();
      }
    }
    if (changed) persist();
  }

  function checkMissions(info) {
    const done = save.doneMis;
    let changed = false;
    const award = (id) => {
      if (done.includes(id)) return;
      const m = MISSIONS.find((x) => x.id === id);
      if (!m) return;
      done.push(id);
      save.coins += m.reward;
      changed = true;
      showToast(`🏅 Görev: ${m.name} (+${m.reward} 🪙)`);
      coinChime();
    };
    if (info && info.run) {
      const r = info.run, w = info.weather, li = info.loadIdx;
      const maxKmh = (r.maxV || 0) * 3.6;
      if (r.state === 'full') award('first_full');
      if (r.x >= 60 && (r.maxHeat || 0) <= 75) award('cool_driver');
      if (r.x >= 70 && (r.maxPitch || 0) <= 0.28) award('steady_70');
      if (r.state === 'full' && (r.maxHeat || 0) >= 90) award('hot_full');
      if (maxKmh >= 35) award('speed_35');
      if (w && w.id === 'gunbatimi' && r.state === 'full') award('sunset_full');
      if (w && w.id === 'yagmur' && r.x >= 80) award('rain_80');
      if (w && w.id === 'gece' && r.state === 'full') award('night_full');
      if (w && w.id === 'kar' && r.x >= 80) award('snow_80');
      if (r.state === 'full' && r.usedTurbo) award('turbo_full');
      if (r.state === 'full' && !r.usedTurbo && li >= 1) award('no_turbo_full');
      if (r.state === 'full' && li >= 2) award('heavy_full');
      if (r.state === 'full' && li >= 4) award('monster_full');
    }
    if ((save.pulls || 0) >= 1) award('first_pull');
    if ((save.bonusGates || 0) >= 3) award('bonus_gate_3');
    if ((save.perfects || 0) >= 3) award('perfect_3');
    if ((save.perfects || 0) >= 10) award('perfect_10');
    if ((save.closeSaves || 0) >= 3) award('close_save_3');
    if ((save.bestStreak || 0) >= 3) award('streak_3');
    if ((save.totDist || 0) >= 500) award('dist_500');
    if ((save.totDist || 0) >= 2500) award('dist_2500');
    if (save.trs.length >= 3) award('collect_3');
    if (save.trs.length >= 6) award('collect_6');
    if (Object.values(save.lv).some((v) => v >= 5)) award('max_upg');
    if (save.styleBought) award('style_buy');
    if (save.league >= 3) award('league_3');
    if (save.league >= RIVALS.length) award('league_all');
    if ((save.vsPlayed || 0) >= 1) award('vs_play');
    if ((save.tugPlayed || 0) >= 3) award('tug_3');
    if (changed) persist();
  }

  // ---------- ekranlar ----------
  const LAYERS = ['home', 'garage', 'league', 'missions', 'records', 'hud', 'vshud', 'result'];
  function show(id) {
    for (const l of LAYERS) $(l).classList.toggle('on', l === id);
    $('pause').classList.remove('on');
    $('vsPick').classList.remove('on');
    paused = false;
  }
  function goMenu(m) {
    mode = m; run = null; rival = null; ghost = null; parts = []; popups = []; mudCoat = 0; flipA = 0; bonusGate = null;
    vsQuit(); tugQuit();
    curWeather = WEATHERS[weatherIdx];
    hold = false; turboHold = false;
    gas.classList.remove('on'); turboBtn.classList.remove('on');
    $('count').style.display = 'none';
    $('launchWrap').classList.remove('on');
    engineSound(false, 0, 0, 0, false);
    show(m); render();
  }
  function render() {
    if (mode === 'home') renderHome();
    if (mode === 'garage') renderGarage();
    if (mode === 'league') renderLeague();
    if (mode === 'missions') renderMissions();
    if (mode === 'records') renderRecords();
  }

  // ana sayfa
  function renderHome() {
    syncDaily();
    $('hCoins').textContent = fmt(save.coins);
    const b = bestAll();
    $('hBest').textContent = b ? `${b.d.toFixed(1)} m · ${LOADS[b.l].name}` : 'Rekor yok';
    const rk = rankInfo();
    $('hRank').textContent = `${rk.cur.icon} ${rk.cur.name}`;
    $('hSnd').textContent = save.sound ? '🔊' : '🔇';
    const giftReady = canClaimDaily();
    $('hGift').classList.toggle('giftbtn', giftReady);
    $('hGift').textContent = giftReady ? '🎁' : '✅';
    $('misDot').classList.toggle('on', giftReady);
    const T = TRACTORS[save.tr];
    $('hTr').textContent = `${trName(save.tr)} · ${T.hp} beygir${save.plate && save.plate !== 'SGS' ? ' · ' + save.plate : ''}`;
    const ld = LOADS[loadIdx], bd = save.best[ld.id];
    const w = WEATHERS[weatherIdx];
    const totMult = +(ld.mult * w.mult).toFixed(2);
    $('ldTxt').innerHTML = `<b>${ld.name} yük</b><small>${ld.ton} ton · x${totMult} para · Rekor ${bd ? bd.toFixed(1) + ' m' : '—'}</small>`;
    $('weatherRow').innerHTML = WEATHERS.map((wt, i) =>
      `<button class="wbtn ${i === weatherIdx ? 'sel' : ''}" data-w="${i}"><b>${wt.icon}</b>${wt.name}<small>x${wt.mult}</small></button>`
    ).join('');
    $('hLeague').textContent = save.league >= RIVALS.length ? 'Şampiyonsun!' : `${save.league + 1}/${RIVALS.length} · ${RIVALS[save.league].name}`;
    const next = TRACTORS.findIndex((t, i) => !save.trs.includes(i));
    $('hGarage').textContent = next < 0 ? '12/12 Traktör senin' : `${TRACTORS[next].name} · 🪙 ${fmt(TRACTORS[next].cost)}`;
    $('hMis').textContent = `${save.doneMis.length}/${MISSIONS.length} · Günlük ${save.daily.done.length}/3`;
  }
  $('weatherRow').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    weatherIdx = +b.dataset.w;
    save.weather = weatherIdx;
    curWeather = WEATHERS[weatherIdx];
    persist(); unlock(); blip(520, 0.05); renderHome();
  };
  // ---------- ilk oyun talimatları ----------
  let tutAfter = null;
  function showTut(after) { tutAfter = after || null; $('tut').classList.add('on'); }
  $('tutGo').onclick = () => {
    $('tut').classList.remove('on');
    if (!save.tutSeen) { save.tutSeen = 1; persist(); }
    const f = tutAfter; tutAfter = null; if (f) f();
  };
  $('hHelp').onclick = () => { unlock(); showTut(); };
  $('startBtn').onclick = () => { unlock(); if (!save.tutSeen) showTut(() => startPull('free')); else startPull('free'); };
  $('homeVs').onclick = () => { unlock(); blip(480, 0.06); $('vsPick').classList.add('on'); };
  $('pickClose').onclick = () => { blip(330, 0.05); $('vsPick').classList.remove('on'); };
  $('pickTug').onclick = () => { $('vsPick').classList.remove('on'); unlock(); startPull('tug'); };
  $('pickScore').onclick = () => { $('vsPick').classList.remove('on'); unlock(); startPull('vs'); };
  $('homeLeague').onclick = () => { unlock(); blip(440, 0.06); goMenu('league'); };
  $('homeGarage').onclick = () => { unlock(); blip(440, 0.06); viewTr = save.tr; goMenu('garage'); };
  $('homeMis').onclick = () => { unlock(); blip(440, 0.06); goMenu('missions'); };
  $('hGift').onclick = () => { unlock(); blip(520, 0.06); goMenu('missions'); };
  $('homeRec').onclick = () => { unlock(); blip(440, 0.06); goMenu('records'); };
  $('hHorn').onclick = () => playHorn();
  $('hornBtn').onclick = (e) => { e.preventDefault(); playHorn(); };
  $('ldPrev').onclick = () => { loadIdx = (loadIdx + LOADS.length - 1) % LOADS.length; save.load = loadIdx; curLoad = loadIdx; persist(); blip(440, 0.05); renderHome(); };
  $('ldNext').onclick = () => { loadIdx = (loadIdx + 1) % LOADS.length; save.load = loadIdx; curLoad = loadIdx; persist(); blip(440, 0.05); renderHome(); };
  const toggleSound = () => {
    save.sound = !save.sound; persist();
    if (save.sound) unlock(); else engineSound(false, 0, 0, 0, false);
    render(); $('pSnd').textContent = save.sound ? '🔊 Ses açık' : '🔇 Ses kapalı';
  };
  $('hSnd').onclick = toggleSound;
  for (const id of ['gBack', 'lBack', 'mBack', 'rBack']) $(id).onclick = () => { blip(330, 0.05); goMenu('home'); };

  // oyuncunun traktörüne verdiği isim (yoksa model adı)
  function trName(i) { const n = save.trNames && save.trNames[i]; return n ? n : TRACTORS[i].name; }

  // garaj
  function statBar(label, v, max) {
    return `<div class="stat"><span>${label}</span><i><b style="width:${Math.min(100, v / max * 100).toFixed(0)}%"></b></i></div>`;
  }
  let gTab = 'parca';
  function setGTab(t) {
    gTab = t;
    document.querySelectorAll('#gTabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    document.querySelectorAll('#garage .gpanel').forEach((p) => p.classList.toggle('on', p.dataset.p === t));
  }
  function renderGarage() {
    $('gCoins').textContent = fmt(save.coins);
    const T = TRACTORS[viewTr], own = save.trs.includes(viewTr), sel = save.tr === viewTr;
    const custom = save.trNames[viewTr];
    $('trName').textContent = trName(viewTr);
    $('trSub').textContent = `${viewTr + 1}/${TRACTORS.length} · ${custom ? T.name + ' · ' : ''}${T.hp} beygir · ${T.tag || (T.cab ? 'Kabinli' : 'Açık kasa')}`;
    $('nameRow').style.display = own ? 'flex' : 'none';
    $('nameLock').style.display = own ? 'none' : 'block';
    if (document.activeElement !== $('nameInp')) $('nameInp').value = custom || '';
    $('nameInp').placeholder = T.name;
    $('nameReset').style.display = custom ? '' : 'none';
    const a = stats(save.lv, viewTr), top = stats({ motor: 5, lastik: 5, agirlik: 5, sogutma: 5, turbo: 5 }, TRACTORS.length - 1);
    $('trStats').innerHTML = statBar('Güç', a.power, top.power) + statBar('Tutuş', a.grip, top.grip) + statBar('Denge', a.front, top.front) + statBar('Soğutma', a.cool, top.cool) + statBar('Turbo', a.turbo, top.turbo);
    const b = $('trBtn');
    b.classList.toggle('owned', own);
    if (sel) { b.textContent = '✔ KULLANILIYOR'; b.disabled = true; }
    else if (own) { b.textContent = 'BUNU KULLAN'; b.disabled = false; }
    else { b.textContent = `SATIN AL · 🪙 ${fmt(T.cost)}`; b.disabled = save.coins < T.cost; }
    $('trNeed').textContent = !own && save.coins < T.cost ? `${fmt(T.cost - save.coins)} altın daha biriktir` : '';
    setGTab(gTab);
    $('trDots').innerHTML = TRACTORS.map((t, i) => `<button class="${i === viewTr ? 'cur' : ''} ${save.trs.includes(i) ? 'own' : ''}" data-i="${i}" aria-label="${esc(t.name)}">${i + 1}</button>`).join('');
    drawPreview();
    // parçalar
    const u = $('upgs'); u.innerHTML = '';
    for (const up of UPGRADES) {
      const lv = save.lv[up.id] || 1;
      const div = document.createElement('div'); div.className = 'upg';
      let pips = ''; for (let i = 1; i <= up.max; i++) pips += `<span class="pip ${i <= lv ? 'f' : ''}"></span>`;
      const maxed = lv >= up.max;
      const cost = maxed ? 0 : up.cost[lv - 1];
      div.innerHTML = `<div><b>${up.name}</b> <small>${up.desc}</small><div class="pips">${pips}</div></div>`;
      const btn = document.createElement('button');
      btn.textContent = maxed ? 'TAM' : `🪙 ${fmt(cost)}`;
      btn.disabled = maxed || save.coins < cost;
      btn.onclick = () => {
        if (save.coins >= cost && !maxed) {
          save.coins -= cost; save.lv[up.id] = lv + 1; persist(); unlock(); blip(660); checkMissions({}); renderGarage();
        }
      };
      div.appendChild(btn); u.appendChild(div);
    }
    // boya (sadece seçili traktöre uygulanır; kilitli traktörler her zaman fabrika rengindedir)
    const curPid = paintIdFor(viewTr);
    const pc = $('paints'); pc.innerHTML = '';
    for (const pt of PAINTS) {
      const ownP = save.paints.includes(pt.id);
      const pb = document.createElement('button');
      pb.className = 'paintbtn' + (curPid === pt.id ? ' sel' : '');
      pb.innerHTML = `<span class="swatch" style="background:${pt.col || T.color}"></span><small>${ownP ? pt.name : '🪙 ' + pt.cost}</small>`;
      pb.disabled = !own || (!ownP && save.coins < pt.cost);
      pb.onclick = () => {
        if (!own) return;
        if (!ownP) { if (save.coins < pt.cost) return; save.coins -= pt.cost; save.paints.push(pt.id); save.styleBought = true; blip(660); checkMissions({}); }
        else blip(440, 0.06);
        save.trPaints[viewTr] = pt.id; save.paint = pt.id; persist(); renderGarage();
      };
      pc.appendChild(pb);
    }
    // çıkartmalar (seçili traktöre)
    const sk = (save.stickers[viewTr] = save.stickers[viewTr] || {});
    const sl = $('stkSlots'); sl.innerHTML = '';
    for (const so of SLOTS) {
      const b = document.createElement('button');
      b.className = 'slotbtn' + (stkSlot === so.id ? ' sel' : '');
      b.textContent = `${so.name}: ${(STICKERS.find((x) => x.id === (sk[so.id] || 'yok')) || STICKERS[0]).name}`;
      b.onclick = () => { stkSlot = so.id; blip(440, 0.05); renderGarage(); };
      sl.appendChild(b);
    }
    const sg = $('stickers'); sg.innerHTML = '';
    for (const st0 of STICKERS) {
      const b = document.createElement('button');
      b.className = 'paintbtn stk' + ((sk[stkSlot] || 'yok') === st0.id ? ' sel' : '');
      const cv = document.createElement('canvas'); cv.width = 96; cv.height = 64;
      const c2 = cv.getContext('2d');
      if (st0.id !== 'yok') { const [w, h] = stickerSize(st0.id, ['yildiz', 'no1'].includes(st0.id) ? 54 : 40); c2.save(); c2.translate(48 - w / 2, 32 - h / 2); drawSticker(c2, st0.id, w, h, 1); c2.restore(); }
      else { c2.strokeStyle = '#8a7a6a'; c2.lineWidth = 4; c2.beginPath(); c2.arc(48, 32, 18, 0, 7); c2.moveTo(35, 45); c2.lineTo(61, 19); c2.stroke(); }
      b.appendChild(cv);
      const lb = document.createElement('small'); lb.textContent = st0.name; b.appendChild(lb);
      b.disabled = !own;
      b.onclick = () => {
        if (!own) return;
        if (st0.id === 'yok') delete sk[stkSlot]; else sk[stkSlot] = st0.id;
        persist(); unlock(); blip(660, 0.06); renderGarage();
      };
      sg.appendChild(b);
    }
    $('stkLock').style.display = own ? 'none' : 'block';
    // jant rengi
    const rc = $('rims'); rc.innerHTML = '';
    for (const rm of RIMS) {
      const ownR = save.rims.includes(rm.id);
      const rb = document.createElement('button');
      rb.className = 'paintbtn' + (save.rim === rm.id ? ' sel' : '');
      rb.innerHTML = `<span class="swatch" style="background:${rm.id === 'fabrika' && T.rimCol ? T.rimCol : rm.c2}"></span><small>${ownR ? rm.name : '🪙 ' + rm.cost}</small>`;
      rb.disabled = !ownR && save.coins < rm.cost;
      rb.onclick = () => {
        if (!ownR) { if (save.coins < rm.cost) return; save.coins -= rm.cost; save.rims.push(rm.id); save.styleBought = true; blip(660); checkMissions({}); }
        else blip(440, 0.06);
        save.rim = rm.id; persist(); renderGarage();
      };
      rc.appendChild(rb);
    }
    // korna
    const hc = $('horns'); hc.innerHTML = '';
    for (const hn of HORNS) {
      if (hn.file && !customHornOK) continue;
      const ownH = save.horns.includes(hn.id) || hn.cost === 0;
      const hb = document.createElement('button');
      hb.className = 'paintbtn' + (save.horn === hn.id ? ' sel' : '');
      hb.innerHTML = `<span style="font-size:22px;line-height:26px">${hn.icon}</span><small>${ownH ? hn.name : '🪙 ' + hn.cost}</small>`;
      hb.disabled = !ownH && save.coins < hn.cost;
      hb.onclick = () => {
        if (!ownH) { if (save.coins < hn.cost) return; save.coins -= hn.cost; save.horns.push(hn.id); save.styleBought = true; checkMissions({}); }
        save.horn = hn.id; persist(); playHorn(hn.id); renderGarage();
      };
      hc.appendChild(hb);
    }
    $('plateInp').value = save.plate || 'SGS';
  }
  function saveTrName() {
    const own = save.trs.includes(viewTr);
    if (!own) return;
    const val = ($('nameInp').value || '').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (val && val !== TRACTORS[viewTr].name) save.trNames[viewTr] = val; else delete save.trNames[viewTr];
    persist(); unlock(); blip(660, 0.08);
    $('nameInp').blur();
    showToast(val ? `🏷️ Traktörünün yeni adı: ${val}` : `🏷️ Model adına döndü: ${TRACTORS[viewTr].name}`);
    renderGarage(); renderHome();
  }
  $('nameSave').onclick = saveTrName;
  $('nameInp').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveTrName(); } });
  $('nameReset').onclick = () => { $('nameInp').value = ''; saveTrName(); };
  $('plateSave').onclick = () => {
    const val = ($('plateInp').value || '').trim().toUpperCase().slice(0, 8) || 'SGS';
    save.plate = val; persist(); unlock(); blip(660, 0.08);
    showToast(`🪧 Plaka güncellendi: ${val}`);
    drawPreview();
  };
  $('trPrev').onclick = () => { viewTr = (viewTr + TRACTORS.length - 1) % TRACTORS.length; blip(440, 0.05); renderGarage(); };
  $('trNext').onclick = () => { viewTr = (viewTr + 1) % TRACTORS.length; blip(440, 0.05); renderGarage(); };
  $('gTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { setGTab(b.dataset.tab); blip(440, 0.04); const G = $('garage'), tb = $('gTabs'); if (G.scrollTop > tb.offsetTop) G.scrollTop = tb.offsetTop; } };
  $('trDots').onclick = (e) => { const b = e.target.closest('button'); if (b) { viewTr = +b.dataset.i; blip(440, 0.05); renderGarage(); } };
  $('trBtn').onclick = () => {
    const T = TRACTORS[viewTr];
    if (!save.trs.includes(viewTr)) {
      if (save.coins < T.cost) return;
      save.coins -= T.cost; save.trs.push(viewTr); save.trs.sort((a, b) => a - b);
      unlock(); blip(523, 0.12); setTimeout(() => blip(784, 0.2), 120); buzz(60);
      checkMissions({});
    } else blip(660);
    save.tr = viewTr; persist(); renderGarage();
  };

  function drawPreview() {
    const pv = $('pv');
    const w = pv.clientWidth || 300, h = Math.round(w * 0.52);
    pv.style.height = h + 'px';
    pv.width = Math.round(w * DPR); pv.height = Math.round(h * DPR);
    const pc = pv.getContext('2d');
    const keep = { ctx, W, ppm, groundY, camX, mudCoat, wheelA, frontA, run, flipA };
    ctx = pc; pc.setTransform(DPR, 0, 0, DPR, 0, 0);
    const T = TRACTORS[viewTr], S = T.s, wb = T.wb || 2.7;
    W = w; ppm = Math.min(w / ((wb + 3.0) * S + 0.6), h / (3.1 * S + 0.35)); groundY = h * 0.88; camX = (wb * 0.47) * S; mudCoat = 0; run = null; flipA = 0;
    // atölye vitrini: sıcak duvar, spot ışığı, beton zemin
    const wall = pc.createLinearGradient(0, 0, 0, groundY); wall.addColorStop(0, '#3b2619'); wall.addColorStop(1, '#6a4329');
    pc.fillStyle = wall; pc.fillRect(0, 0, w, groundY);
    pc.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < w; x += 26) pc.fillRect(x, 0, 2, groundY);
    const spot = pc.createRadialGradient(w * 0.5, h * 0.05, 4, w * 0.5, h * 0.35, w * 0.62); spot.addColorStop(0, 'rgba(255,214,150,.55)'); spot.addColorStop(1, 'rgba(255,214,150,0)');
    pc.fillStyle = spot; pc.fillRect(0, 0, w, groundY);
    const fl = pc.createLinearGradient(0, groundY, 0, h); fl.addColorStop(0, '#8b7a6a'); fl.addColorStop(1, '#4b3d33');
    pc.fillStyle = fl; pc.fillRect(0, groundY, w, h - groundY);
    const pool = pc.createRadialGradient(w * 0.5, groundY + 2, 2, w * 0.5, groundY + 2, w * 0.45); pool.addColorStop(0, 'rgba(255,225,170,.45)'); pool.addColorStop(1, 'rgba(255,225,170,0)');
    pc.save(); pc.translate(0, groundY); pc.scale(1, 0.16); pc.fillStyle = pool; pc.beginPath(); pc.arc(w * 0.5, 0, w * 0.48, 0, Math.PI * 2); pc.fill(); pc.restore();
    pc.fillStyle = '#ffc53d'; pc.fillRect(0, groundY - 2, w, 3);
    noSled = true;
    try {
      if (!save.trs.includes(viewTr)) pc.globalAlpha = 0.94;
      drawRig(0, 0, 0, 0.1, 0, false, null, viewTr);
    } finally {
      noSled = false; pc.globalAlpha = 1;
      ({ ctx, W, ppm, groundY, camX, mudCoat, wheelA, frontA, run, flipA } = keep);
    }
    if (!save.trs.includes(viewTr)) {
      pc.fillStyle = 'rgba(42,26,18,.75)'; pc.fillRect(w - 96, 8, 88, 26);
      pc.fillStyle = '#ffc53d'; pc.font = '800 13px system-ui'; pc.textAlign = 'center'; pc.fillText('🔒 KİLİTLİ', w - 52, 26);
    }
  }
  window.addEventListener('resize', () => { if (mode === 'garage') drawPreview(); });

  // lig
  function renderLeague() {
    const lg = $('leagueBox');
    const li = save.league;
    if (li >= RIVALS.length) {
      lg.innerHTML = `<div class="rival"><div class="swatch" style="background:#ffc53d">🏆</div><div><b>ŞAMPİYONSUN!</b><small>Bütün rakipleri yendin. Şampiyona rövanş verebilirsin.</small></div></div>`;
    } else {
      const rv = RIVALS[li], res = rivalResult(li);
      const wt = WEATHERS[rv.weather || 0];
      const target = res.state === 'full' ? `Tam çekiş · ${res.t.toFixed(1)} sn` : `${res.x.toFixed(1)} m`;
      lg.innerHTML = `<div class="rival"><div class="swatch" style="background:${rv.color}">🚜</div><div><b>${li + 1}. ${esc(rv.name)}</b>`
        + `<small><i>"${esc(rv.quote || '')}"</i></small>`
        + `<small>${wt.icon} ${wt.name} · ${LOADS[rv.load].name} yük (${LOADS[rv.load].ton} ton) · Hedef: ${target}</small>`
        + `<small>Traktörü: ${TRACTORS[rv.tr].name} · Ödül: 🪙 ${fmt(rv.prize)}</small></div></div>`;
    }
    $('ladder').innerHTML = RIVALS.map((r, i) => {
      const wt = WEATHERS[r.weather || 0];
      return `<li class="${i < li ? 'won' : i === li ? 'cur' : ''}"><span>${i < li ? '✔' : i + 1}</span>${esc(r.name)}<small>${wt.icon} ${TRACTORS[r.tr].name} · ${LOADS[r.load].name}</small></li>`;
    }).join('');
    $('leagueBtn').textContent = li >= RIVALS.length ? 'ŞAMPİYONA RÖVANŞ' : 'MEYDAN OKU';
    $('lCoins').textContent = fmt(save.coins);
  }
  $('leagueBtn').onclick = () => { unlock(); startPull('league'); };

  // görevler & günlük ödül
  function renderMissions() {
    syncDaily();
    $('mCoins').textContent = fmt(save.coins);
    const ready = canClaimDaily();
    const stIdx = save.daily.streak % DAILY_REWARDS.length;
    $('streakRow').innerHTML = DAILY_REWARDS.map((rew, i) => {
      const got = ready ? i < stIdx : i <= ((save.daily.streak - 1 + DAILY_REWARDS.length) % DAILY_REWARDS.length);
      const now = ready && i === stIdx;
      return `<div class="sday ${got ? 'got' : ''} ${now ? 'now' : ''}">Gün ${i + 1}<b>+${rew}</b>🪙</div>`;
    }).join('');
    const cb = $('claimDaily');
    if (ready) {
      cb.disabled = false;
      cb.textContent = `🎁 GÜN ${stIdx + 1} ÖDÜLÜNÜ AL (+${DAILY_REWARDS[stIdx]} 🪙)`;
    } else {
      cb.disabled = true;
      cb.textContent = '✔ BUGÜNÜN ÖDÜLÜ ALINDI · YARIN TEKRAR GEL';
    }

    // Bugünün 3 görevi
    const dqs = dailyQuestsFor(save.daily.date);
    $('dailyHead').textContent = `📅 BUGÜNÜN GÖREVLERİ (${save.daily.done.length}/3)`;
    $('dailyList').innerHTML = dqs.map((q) => {
      const ok = save.daily.done.includes(q.id);
      const cur = ok ? q.goal : Math.min(q.goal, Math.floor(save.daily.prog[q.type] || 0));
      const pct = Math.min(100, (cur / q.goal) * 100);
      return `<div class="mis ${ok ? 'done' : ''}"><span class="mico">${ok ? '✔' : '📅'}</span><div><b>${esc(q.name)}</b><small>${esc(q.desc)} (${cur}/${q.goal})</small><div class="mprog"><i style="width:${pct}%"></i></div></div><span class="mrew">${ok ? 'ALINDI' : '+' + q.reward + ' 🪙'}</span></div>`;
    }).join('');

    // Kalıcı 29 görev + kategori filtresi
    const cats = ['Tümü', 'Başlangıç', 'Ustalık', 'Pist', 'Zirve', 'Garaj', 'Arena'];
    $('misCats').innerHTML = cats.map((c) => `<button class="catbtn ${c === misCat ? 'sel' : ''}" data-c="${c}">${c}</button>`).join('');
    $('misCount').textContent = `🏅 ${save.doneMis.length}/${MISSIONS.length} KALICI GÖREV TAMAMLANDI`;
    const list = misCat === 'Tümü' ? MISSIONS : MISSIONS.filter((m) => m.cat === misCat);
    $('misList').innerHTML = list.map((m) => {
      const ok = save.doneMis.includes(m.id);
      const cur = missionProgress(m);
      const pct = Math.min(100, (cur / m.goal) * 100);
      const bar = m.goal > 1 ? `<div class="mprog"><i style="width:${pct}%"></i></div>` : '';
      const sub = m.goal > 1 ? `${esc(m.desc)} (${fmt(cur)}/${fmt(m.goal)})` : esc(m.desc);
      return `<div class="mis ${ok ? 'done' : ''}"><span class="mico">${ok ? '✔' : '★'}</span><div><b>${esc(m.name)}</b><small>${sub}</small>${bar}</div><span class="mrew">${ok ? 'ALINDI' : '+' + m.reward + ' 🪙'}</span></div>`;
    }).join('');
  }
  $('misCats').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    misCat = b.dataset.c; blip(440, 0.04); renderMissions();
  };
  $('claimDaily').onclick = () => {
    if (!canClaimDaily()) return;
    const idx = save.daily.streak % DAILY_REWARDS.length;
    const rew = DAILY_REWARDS[idx];
    save.coins += rew;
    save.daily.streak++;
    save.daily.claimedDate = dateKey(0);
    persist(); unlock(); coinChime(); buzz([40, 30, 60]);
    showToast(`🎁 Gün ${idx + 1} ödülü alındı: +${rew} 🪙!`);
    renderMissions();
  };

  // profil & rekorlar
  function renderRecords() {
    const rk = rankInfo();
    $('recRank').textContent = `${rk.cur.icon} ${rk.cur.name}${rk.next ? ` (Sonraki: ${rk.next.name})` : ' (ZİRVE)'}`;
    $('recPlate').textContent = save.plate || 'SGS';
    $('recTotDist').textContent = `${fmt(Math.round(save.totDist || 0))} m (${save.pulls || 0} çekiş)`;
    $('recPerf').textContent = `${save.perfects || 0} kez`;
    $('recSaves').textContent = `${save.closeSaves || 0} kez`;
    $('recLoads').innerHTML = LOADS.map((ld) => { const d = save.best[ld.id]; return `<div class="recrow"><span>${ld.name} <small>${ld.ton} ton</small></span><b>${d ? d.toFixed(1) + ' m' : '—'}</b></div>`; }).join('');
    const tl = $('topList');
    tl.innerHTML = save.top.length ? save.top.map((t) => `<li>${t.d.toFixed(1)} m · ${LOADS[t.l].name} yük · ${esc(t.r)}</li>`).join('') : '<li>Henüz çekiş yok. İlk rekoru sen kır!</li>';
    $('recLeague').textContent = save.league >= RIVALS.length ? 'Kızıl Tepe Şampiyonu 🏆' : `${save.league}/${RIVALS.length} rakip yenildi`;
    $('recTr').textContent = `${save.trs.length}/${TRACTORS.length} traktör`;
    $('recMis').textContent = `${save.doneMis.length}/${MISSIONS.length} görev`;
  }

  // sonuç ekranı & paylaşım
  $('againBtn').onclick = () => startPull(kind);
  $('garBtn').onclick = () => { viewTr = save.tr; goMenu('garage'); };
  $('resHome').onclick = () => goMenu('home');
  $('shareBtn').onclick = async () => {
    const text = lastShareText || `🚜 Traktör Çekişme oynuyorum! Beni geçebilir misin? ${SHARE_URL}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Traktör Çekişme 🚜', text, url: SHARE_URL });
        return;
      }
    } catch (_) {}
    try {
      await navigator.clipboard.writeText(text + ' ' + SHARE_URL);
      showToast('📋 Skor kopyalandı! Arkadaşına yapıştırıp gönder.');
    } catch (_) {
      showToast('🔗 Link: aydogan47.github.io/Traktor-cekisme');
    }
  };

  // ---------- duraklatma ----------
  function pause() {
    if (paused || !(mode === 'count' || mode === 'pull' || mode === 'anim' || mode === 'vscount' || mode === 'vs' || mode === 'tugcount' || mode === 'tug' || mode === 'tuground')) return;
    paused = true;
    hold = false; turboHold = false;
    gas.classList.remove('on'); turboBtn.classList.remove('on');
    vsRelease();
    engineSound(false, 0, 0, 0, false);
    $('pSnd').textContent = save.sound ? '🔊 Ses açık' : '🔇 Ses kapalı';
    $('pause').classList.add('on');
  }
  function resume() { if (!paused) return; paused = false; $('pause').classList.remove('on'); last = performance.now(); unlock(); }
  $('pauseBtn').onclick = (e) => { e.preventDefault(); pause(); };
  $('vsPause').onclick = (e) => { e.preventDefault(); pause(); };
  $('resumeBtn').onclick = resume;
  $('restartBtn').onclick = () => { $('pause').classList.remove('on'); paused = false; startPull(kind); };
  $('pGarage').onclick = () => { viewTr = save.tr; goMenu('garage'); };
  $('pHome').onclick = () => goMenu('home');
  $('pSnd').onclick = toggleSound;

  const rivalCache = {};
  function rivalResult(i) {
    if (!rivalCache[i]) rivalCache[i] = rivalRun(RIVALS[i]);
    return rivalCache[i];
  }

  function startPull(k) {
    if (k === 'vs') return startVs();
    if (k === 'tug') return startTug();
    vsQuit(); tugQuit();
    kind = k || 'free';
    rival = null; ghostCol = null;
    let li = loadIdx;
    curWeather = WEATHERS[weatherIdx];
    if (kind === 'league') {
      const idx = Math.min(save.league, RIVALS.length - 1);
      const rv = RIVALS[idx];
      rival = { rv, idx, res: rivalResult(idx) };
      li = rv.load; ghostCol = rv.color;
      curWeather = WEATHERS[rv.weather || 0];
    }
    st = stats(save.lv, save.tr); load = LOADS[li]; curLoad = li;
    run = newRun(0); hold = false; turboHold = false;
    gas.classList.remove('on'); turboBtn.classList.remove('on'); turboBtn.classList.remove('empty');
    ghost = rival ? rival.res.rec : loadGhost(li); rec = [[0, 0]]; recT = 0;
    wheelA = frontA = mudCoat = 0; shake = flash = 0; flipA = flipV = 0; parts = []; popups = []; camX = 0;
    launchRev = 0; launchText = ''; launchTextT = 0; lastMilestone = 0; beatBestNotified = false; runExtraCoins = 0;
    // Altın Bonus Kapısı (serbest çekişte 35m–82m arası rastgele)
    if (kind === 'free') {
      const gx = 35 + Math.floor(Math.random() * 48);
      const rew = Math.round((45 + Math.floor(Math.random() * 25)) * load.mult * curWeather.mult);
      bonusGate = { x: gx, reward: rew, hit: false };
      $('mGate').style.display = 'block';
      $('mGate').style.left = gx + '%';
    } else {
      bonusGate = null;
      $('mGate').style.display = 'none';
    }
    countT = 3; acc = 0; mode = 'count'; show('hud');
    $('count').style.display = 'flex'; $('count').textContent = '3'; blip(440);
    $('launchWrap').classList.add('on');
    $('launchFill').style.width = '0%'; $('launchNeedle').style.left = '0%';
    $('dist').textContent = '0.0 m'; $('spd').textContent = '0 km/s';
    $('heatBar').style.width = '0%'; $('heatTxt').textContent = '0°'; $('heatWrap').classList.remove('hot');
    $('nitroBar').style.width = '100%'; $('nitroTxt').textContent = '100%'; $('turboSub').textContent = 'HAZIR';
    $('miniFill').style.width = '0%'; $('mPlayer').style.left = '0%';
    $('mGhost').style.display = ghost ? 'block' : 'none'; $('mGhost').style.left = '0%';
    const bd = !rival ? save.best[load.id] : 0;
    $('mBest').style.display = bd ? 'block' : 'none';
    if (bd) $('mBest').style.left = Math.min(100, (bd / TRACK) * 100) + '%';
    $('warn').textContent = '';
    $('ghostInfo').textContent = rival ? `Rakip: ${rival.rv.name} · ${curWeather.icon} ${load.name}` : `${curWeather.icon} ${curWeather.name}${bonusGate ? ` · 🪙 Kapı ${bonusGate.x}m` : ''}`;
  }

  // ---------- dokunmatik güvenli düğme bağlayıcı ----------
  function bindHold(btn, onChange) {
    const active = new Set();
    const sync = () => { const on = active.size > 0; btn.classList.toggle('on', on); onChange(on); };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (paused) return;
      unlock();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      active.add(e.pointerId);
      sync();
    });
    const end = (e) => {
      if (e) e.preventDefault();
      active.delete(e.pointerId);
      sync();
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('lostpointercapture', end);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    return () => { active.clear(); btn.classList.remove('on'); onChange(false); };
  }

  const resetGas = bindHold(gas, (on) => { hold = on; });
  const resetTurbo = bindHold(turboBtn, (on) => { turboHold = on; });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if ((vsOn() || tugOn()) && !paused) {
      if (e.code === 'KeyA') vsHold(0, true);
      if (e.code === 'KeyS') vsTurbo(0, true);
      if (e.code === 'KeyL') vsHold(1, true);
      if (e.code === 'KeyK') vsTurbo(1, true);
    }
    if (e.code === 'Space' && !paused && (mode === 'pull' || mode === 'count')) { e.preventDefault(); hold = true; gas.classList.add('on'); unlock(); }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyW' || e.code === 'ArrowUp') && !paused && mode === 'pull') { e.preventDefault(); turboHold = true; turboBtn.classList.add('on'); unlock(); }
    if (e.code === 'KeyH' && !paused) playHorn();
    if (e.code === 'Escape' || e.code === 'KeyP') { if (paused) resume(); else pause(); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { hold = false; gas.classList.remove('on'); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyW' || e.code === 'ArrowUp') { turboHold = false; turboBtn.classList.remove('on'); }
    if (e.code === 'KeyA') vsHold(0, false);
    if (e.code === 'KeyS') vsTurbo(0, false);
    if (e.code === 'KeyL') vsHold(1, false);
    if (e.code === 'KeyK') vsTurbo(1, false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resetGas(); resetTurbo(); engineSound(false, 0, 0, 0, false); pause(); }
  });

  // ---------- parçacıklar ----------
  function puff(x, y, vx, vy, r, col, life, grow) { parts.push({ x, y, vx, vy, r, col, life, max: life, grow, g: 0 }); }
  function chunk(x, y, vx, vy) {
    const col = curWeather.id === 'kar' ? (Math.random() < 0.45 ? '#e6f2f8' : '#3a2414') : curWeather.id === 'yagmur' ? '#361f0e' : '#4a2c16';
    parts.push({ x, y, vx, vy, r: 0.06 + Math.random() * 0.08, col, life: 1.2, max: 1.2, grow: 0, g: 9 });
  }
  function spark(x, y, vx, vy, col) { parts.push({ x, y, vx, vy, r: 0.045 + Math.random() * 0.05, col: col || '#ffae2b', life: 0.45 + Math.random() * 0.35, max: 0.8, grow: -0.05, g: 5 }); }
  function debris(x, y, vx, vy, col) { parts.push({ x, y, vx, vy, r: 0.14, col: col || '#3a3a3a', life: 1.8, max: 1.8, grow: 0, g: 11, deb: true, ang: Math.random() * 6, av: (Math.random() - 0.5) * 14 }); }

  // ---------- ana döngü ----------
  let last = performance.now(), acc = 0;
  const DT = 1 / 120;
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) update(dt);
    if (tugOn()) drawTug(paused ? 0 : dt);
    else if (vsOn()) drawVs(paused ? 0 : dt);
    else draw(paused ? 0 : dt);
    requestAnimationFrame(frame);
  }

  function update(dt) {
    if (curWeather && curWeather.id === 'yagmur') {
      lightning = Math.max(0, lightning - dt * 2.5);
      if (lightning <= 0 && Math.random() < dt * 0.14) lightning = 0.7;
    } else lightning = 0;

    if (tugOn()) return tugUpdate(dt);
    if (vsOn()) return vsUpdate(dt);
    if (isMenu() && Math.random() < 0.12) {
      const ex = exhaustPos(save.tr, null, 0);
      puff(ex.x, ex.y, -0.2 + Math.random() * 0.2, 0.8 + Math.random() * 0.4, 0.1, 'rgba(120,120,120,', 1.6, 0.4);
    }
    if (mode === 'count') {
      launchRev = Math.max(0, Math.min(1, launchRev + (hold ? 0.92 : -0.68) * dt));
      $('launchFill').style.width = (launchRev * 100).toFixed(1) + '%';
      $('launchNeedle').style.left = (launchRev * 100).toFixed(1) + '%';
      const prev = Math.ceil(countT);
      countT -= dt;
      const c = Math.ceil(countT);
      if (c !== prev && c > 0) { $('count').textContent = c; blip(440); }
      if (countT <= 0) {
        $('launchWrap').classList.remove('on');
        $('count').textContent = 'ÇEK!';
        setTimeout(() => { $('count').style.display = 'none'; }, 480);
        if (launchRev >= 0.60 && launchRev <= 0.85) {
          run.launchBonus = 1.0;
          save.perfects = (save.perfects || 0) + 1;
          save.coins += 15; runExtraCoins += 15;
          persist();
          bumpDaily('perfects', 1);
          launchText = '🚀 MÜKEMMEL KALKIŞ! (+15 🪙)';
          launchTextT = 2.0;
          addPopup(1.2, 3.3, '🚀 MÜKEMMEL KALKIŞ! +15 🪙', '#7dff78');
          shake = 0.35;
          coinChime();
          buzz([40, 30, 50]);
          checkMissions({});
        } else if (launchRev >= 0.40 && launchRev <= 0.95) {
          run.launchBonus = 0.5;
          launchText = '⚡ İYİ KALKIŞ!';
          launchTextT = 1.4;
          addPopup(1.2, 3.1, '⚡ İYİ KALKIŞ!', '#ffc53d');
          blip(880, 0.22);
        } else {
          blip(880, 0.22);
        }
        mode = 'pull';
      }
      engineSound(true, 0.1 + launchRev * 0.65, 0, 0, false);
    }
    if (mode === 'pull') {
      const effHold = hold || turboHold;
      acc += dt;
      let savedThisFrame = false;
      while (acc >= DT && run.state === 'run') {
        step(run, effHold, DT, st, load, { turbo: turboHold, weather: curWeather });
        if (run.justSaved) savedThisFrame = true;
        acc -= DT;
      }
      if (savedThisFrame) {
        save.closeSaves = (save.closeSaves || 0) + 1;
        save.coins += 25; runExtraCoins += 25;
        persist();
        bumpDaily('saves', 1);
        checkMissions({});
        addPopup(run.x + 1.0, 3.4, '😎 KURTARMA! +25 🪙', '#5ff5ff');
        coinChime(); buzz(45);
      }

      // Altın Bonus Kapısı kontrolü
      if (bonusGate && !bonusGate.hit && run.x >= bonusGate.x) {
        bonusGate.hit = true;
        save.bonusGates = (save.bonusGates || 0) + 1;
        save.coins += bonusGate.reward; runExtraCoins += bonusGate.reward;
        persist();
        bumpDaily('gates', 1);
        checkMissions({});
        $('mGate').style.display = 'none';
        addPopup(bonusGate.x, 3.5, `🪙 ALTIN KAPI! +${bonusGate.reward} 🪙`, '#ffe047');
        for (let k = 0; k < 16; k++) spark(bonusGate.x, 2.0, (Math.random() - 0.5) * 6, 2 + Math.random() * 4.5, '#ffe047');
        coinChime(); buzz([35, 25, 45]);
      }

      // Kendi rekorunu geçme anı
      const prevBest = !rival ? (save.best[load.id] || 0) : 0;
      if (prevBest > 5 && !beatBestNotified && run.x > prevBest) {
        beatBestNotified = true;
        addPopup(run.x, 3.7, '🏆 YENİ REKOR!', '#ffc53d');
        cheer(0.7, 0.16);
      }

      recT += dt;
      if (recT >= 0.1) { recT -= 0.1; rec.push([+run.x.toFixed(2), +run.pitch.toFixed(3)]); }
      engineSound(true, run.thr, run.v, run.slip, run.nitroOn);
      mudCoat = Math.min(1, mudCoat + (run.slip * 0.5 + run.v * 0.012) * (curWeather.id === 'yagmur' ? 1.5 : 1) * dt);
      if (run.nitroOn) shake = Math.max(shake, 0.12);

      const ms = Math.floor(run.x / 25) * 25;
      if (ms > lastMilestone && ms < TRACK) {
        lastMilestone = ms;
        addPopup(run.x + 0.5, 3.0, `🏁 ${ms} m!`, '#fff');
        blip(587 + ms * 3, 0.09, 'triangle', 0.07);
      }

      // efektler
      const rx = run.x;
      if (Math.random() < 0.28 + run.thr * 0.72) {
        const dark = 0.25 + run.thr * 0.6;
        const c = Math.round(200 - dark * 170);
        const ex = exhaustPos(save.tr, run, 0);
        if (run.nitroOn) {
          puff(ex.x, ex.y, -0.7 - run.v * 0.5, 1.8 + Math.random(), 0.16, 'rgba(70,210,255,', 0.6, 0.7);
          spark(ex.x, ex.y, -1.2 + Math.random() * 0.6, 2.2 + Math.random() * 1.4, '#4df3ff');
        } else {
          puff(ex.x, ex.y, -0.4 - run.v * 0.5 + Math.random() * 0.4, 1.2 + Math.random() * 0.8, 0.12 + run.thr * 0.1, `rgba(${c},${c},${c},`, 1.4, 0.5 + run.thr * 0.6);
        }
      }
      if (run.slip > 0.02 || run.v > 1.5) {
        const n = (run.slip > 0.02 ? 3 : 1) + (curWeather.id === 'yagmur' || curWeather.id === 'kar' ? 1 : 0);
        for (let i = 0; i < n; i++) chunk(rx - 0.6, 0.15, -2 - Math.random() * 3 - run.slip * 4, 2 + Math.random() * 3);
      }
      if (run.v > 0.8 && Math.random() < 0.4) {
        chunk(rx - 2.9, 0.1, -1.2 - Math.random() * 1.5, 1.1 + Math.random() * 1.4);
      }
      if (launchTextT > 0) launchTextT -= dt;

      const warn = launchTextT > 0 ? launchText
        : run.heat > 80 ? '🔥 MOTOR KIZIYOR!'
        : run.pitch > 0.55 ? '⚠️ ŞAHA KALKIYOR!'
        : run.nitroOn ? '🚀 TURBO AKTİF!'
        : run.slip > 0.18 ? '💨 PATİNAJ!' : '';
      $('warn').textContent = warn;
      $('dist').textContent = run.x.toFixed(1) + ' m';
      $('spd').textContent = Math.round(run.v * 3.6) + ' km/s';
      $('heatBar').style.width = run.heat.toFixed(0) + '%';
      $('heatTxt').textContent = Math.round(run.heat) + '°';
      $('heatWrap').classList.toggle('hot', run.heat > 78);
      $('nitroBar').style.width = run.nitro.toFixed(0) + '%';
      $('nitroTxt').textContent = Math.round(run.nitro) + '%';
      turboBtn.classList.toggle('empty', run.nitro < 1);
      $('turboSub').textContent = run.nitro < 1 ? 'BİTTİ' : run.nitroOn ? 'AKTİF!' : Math.round(run.nitro) + '%';
      const pct = Math.min(100, (run.x / TRACK) * 100);
      $('miniFill').style.width = pct + '%';
      $('mPlayer').style.left = pct + '%';

      if (ghost) {
        const gi = Math.min(ghost.length - 1, Math.floor(run.t * 10));
        const gx = ghost[gi][0];
        $('mGhost').style.left = Math.min(100, (gx / TRACK) * 100) + '%';
        const diff = run.x - gx;
        $('ghostInfo').textContent = (rival ? rival.rv.name + ': ' : 'Hayalete göre: ') + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' m · ' + run.t.toFixed(1) + ' sn';
      }
      if (run.state !== 'run') endPull();
    }
    if (mode === 'anim') {
      animT -= dt;
      engineSound(run.state === 'full', 0.3, 0, 0, false);
      if (run.state === 'flip') {
        flipV += 6 * dt; flipA = Math.min(Math.PI * 0.92 - run.pitch, flipA + flipV * dt);
      }
      if (run.state === 'blow' && Math.random() < 0.85) {
        const ex = exhaustPos(save.tr, run, flipA);
        puff(ex.x - 0.5, ex.y - 0.4, Math.random() - 0.5, 1.2 + Math.random(), 0.35, 'rgba(38,38,38,', 2.2, 1.2);
        if (Math.random() < 0.45) spark(ex.x - 0.4, ex.y - 0.5, (Math.random() - 0.5) * 4, 2 + Math.random() * 3, '#ff6a1f');
      }
      if (run.state === 'full' && Math.random() < 0.65) {
        const cols = ['#ffc53d', '#c8361f', '#3aa0ff', '#5fc85a', '#fff'];
        parts.push({ x: run.x + (Math.random() - 0.5) * 8, y: 7, vx: (Math.random() - 0.5) * 2, vy: -1, r: 0.09, col: cols[(Math.random() * 5) | 0], life: 3, max: 3, grow: 0, g: 1.5, conf: true });
      }
      if (animT <= 0) showResult();
    }
    stepParts(dt);
  }

  function stepParts(dt) {
    for (const p of parts) {
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r = Math.max(0.01, p.r + p.grow * dt);
      if (p.deb) p.ang += p.av * dt;
      if (p.g > 5 && p.y < 0) { p.y = 0; p.vx *= 0.35; p.vy = p.deb ? -p.vy * 0.35 : 0; }
    }
    parts = parts.filter((p) => p.life > 0);
    if (parts.length > 420) parts.splice(0, parts.length - 420);
    for (const u of popups) { u.life -= dt; u.y += dt * 1.15; }
    popups = popups.filter((u) => u.life > 0);
    shake = Math.max(0, shake - dt * 2.2); flash = Math.max(0, flash - dt * 2.2);
  }

  function spawnBlowDebris(x, y) {
    for (let i = 0; i < 12; i++) debris(x, y, (Math.random() - 0.5) * 7, 3.5 + Math.random() * 5.5, i % 3 === 0 ? paintFor(save.tr) : '#333');
    for (let i = 0; i < 18; i++) spark(x, y, (Math.random() - 0.5) * 9, 2 + Math.random() * 6, i % 2 ? '#ffae2b' : '#ff4518');
  }

  function endPull() {
    resetGas(); resetTurbo();
    const msg = { full: '🏆 TAM ÇEKİŞ!', stop: 'Traktör durdu', flip: '🙃 DEVRİLDİN!', blow: '💥 MOTOR PATLADI!' }[run.state];
    $('warn').textContent = msg;
    if (run.state === 'blow') {
      boom(0.95, 0.72); shake = 1.1; flash = 1; buzz([80, 40, 200]);
      const ex = exhaustPos(save.tr, run, 0);
      spawnBlowDebris(ex.x, ex.y - 0.5);
    }
    if (run.state === 'flip') { boom(0.5, 0.5); shake = 0.65; buzz(250); flipV = 1.5; flipA = 0; }
    if (run.state === 'full') {
      cheer(1.4, 0.25);
      blip(523, 0.15); setTimeout(() => blip(659, 0.15), 150); setTimeout(() => blip(784, 0.3), 300); buzz([60, 60, 60]);
    }
    rec.push([+run.x.toFixed(2), +run.pitch.toFixed(3)]);
    mode = 'anim'; animT = run.state === 'stop' ? 1.0 : 2.1;
  }

  function canBuy() {
    const i = TRACTORS.findIndex((t, k) => !save.trs.includes(k));
    if (i < 0) return '';
    return save.coins >= TRACTORS[i].cost ? `<b class="hot">🚜 Yeni traktör alabilirsin: ${TRACTORS[i].name}!</b><br>` : `<small>${TRACTORS[i].name} için ${fmt(TRACTORS[i].cost - save.coins)} altın daha</small><br>`;
  }

  function showResult() {
    mode = 'result'; engineSound(false, 0, 0, 0, false);
    const full = run.state === 'full';
    const d = run.x;
    const earned = coins(d, load, full, curWeather);
    save.coins += earned;
    save.pulls = (save.pulls || 0) + 1;
    save.totDist = (save.totDist || 0) + d;
    if (full) {
      save.fullStreak = (save.fullStreak || 0) + 1;
      save.bestStreak = Math.max(save.bestStreak || 0, save.fullStreak);
    } else {
      save.fullStreak = 0;
    }
    // Günlük görev sayaçları
    bumpDaily('dist', d);
    bumpDaily('pulls', 1);
    if (full) bumpDaily('fulls', 1);
    if (run.usedTurbo) bumpDaily('turbos', 1);
    if (curWeather.id === 'yagmur' || curWeather.id === 'gece' || curWeather.id === 'kar') bumpDaily('hardw', 1);

    const prev = save.best[load.id] || 0;
    const isBest = d > prev;
    if (isBest) {
      save.best[load.id] = d;
      try { localStorage.setItem(ghostKey(curLoad), JSON.stringify(rec)); } catch (e) {}
    }
    let leagueTxt = '';
    if (rival) {
      const won = beats(run, rival.res);
      const rr = rival.res;
      const theirs = rr.state === 'full' ? `${rr.t.toFixed(1)} sn'de tam çekiş` : `${rr.x.toFixed(1)} m`;
      if (won) {
        const firstWin = rival.idx === save.league;
        if (firstWin) { save.coins += rival.rv.prize; save.league++; }
        leagueTxt = `<b>${rival.rv.name.toUpperCase()} YENİLDİ!</b> (${theirs})<br>`
          + (firstWin ? `Lig ödülü +${rival.rv.prize} 🪙<br>` : '')
          + (firstWin && save.league >= RIVALS.length ? '🏆 <b>KIZIL TEPE ŞAMPİYONUSUN!</b><br>' : firstWin ? `Sıradaki rakip: ${RIVALS[save.league].name}<br>` : '');
      } else {
        leagueTxt = `<b>${rival.rv.name} kazandı</b> (${theirs})<br>`;
      }
    }
    const reasons = { full: 'Tam çekiş', stop: 'Durdu', flip: 'Devrildi', blow: 'Motor patladı' };
    save.top.push({ d, l: curLoad, r: reasons[run.state] });
    save.top.sort((a, b) => b.d * LOADS[b.l].mult - a.d * LOADS[a.l].mult);
    save.top = save.top.slice(0, 5);
    persist();
    checkMissions({ run, weather: curWeather, loadIdx: curLoad });
    if (window.Online) window.Online.submitRun({ load: load.id, dist: d, ghost: rec });
    const titles = {
      full: 'TAM ÇEKİŞ! 🏆',
      stop: 'Traktör durdu',
      flip: 'Devrildin! 🙃',
      blow: 'Motor patladı! 💥',
    };
    const tips = {
      full: 'Daha ağır bir yük ya da Karlı/Gece pistini dene!',
      stop: 'Son metrelerde 🔥 Turbo bas veya garajdan Motor/Lastik al.',
      flip: 'Şaha kalkınca gazı bırakıp kurtar (+25 🪙 Kurtarma bonusu!).',
      blow: 'Isı çubuğu kızarınca gazı bırak. Soğutma işe yarar.',
    };
    const T = TRACTORS[save.tr];
    lastShareText = `🚜 Traktör Çekişme'de ${load.name} yükü (${load.ton} ton) ${d.toFixed(1)} m çektim! (${trName(save.tr)} · ${curWeather.icon} ${curWeather.name}) Beni geçebilir misin?`;
    $('garBtn').style.display = ''; $('resTitle').style.color = ''; $('result').classList.remove('vsres');
    $('resTitle').textContent = titles[run.state];
    $('resDist').textContent = d.toFixed(1) + ' m';
    const maxKmh = Math.round((run.maxV || 0) * 3.6);
    const extraTxt = runExtraCoins > 0 ? ` (+${runExtraCoins} bonus)` : '';
    $('resInfo').innerHTML = leagueTxt
      + `${isBest ? '<b>YENİ REKOR!</b> Hayaletin kaydedildi.<br>' : `Rekorun: ${prev.toFixed(1)} m<br>`}`
      + `+${earned} 🪙${extraTxt} · ${curWeather.icon} ${load.name} · ${maxKmh} km/s<br>`
      + `Toplam 🪙 <b>${fmt(save.coins)}</b><br>${canBuy()}<small>${tips[run.state]}</small>`;
    show('result');
  }

  // ---------- çizim ----------
  let ppm = 40, groundY = 0;
  const sx = (x) => (x - camX) * ppm + W * 0.5;
  const sy = (y) => groundY - y * ppm;

  const RR = 0.85, FR = 0.45, WB = 2.7;
  function exhaustPos(trI, r, fa) {
    const rrObj = r !== undefined ? r : run;
    const p = rrObj ? rrObj.pitch + (fa || 0) : 0;
    const T = TRACTORS[trI !== undefined ? trI : save.tr] || TRACTORS[0];
    const stCount = T.stacks || 1;
    const gap = stCount >= 4 ? 0.23 : 0.3;
    const k = (Math.random() * stCount) | 0;
    const e = T.exs ? T.exs[k % T.exs.length] : T.ex;
    const lx = (e ? e[0] : 1.78 - k * gap) * T.s, ly = (e ? e[1] : 2.66) * T.s;
    const sink = rrObj ? rrObj.sink * 0.3 : 0;
    return { x: (rrObj ? rrObj.x : 0) + lx * Math.cos(p) - ly * Math.sin(p), y: lx * Math.sin(p) + ly * Math.cos(p) - sink };
  }

  function drawBackdrop(wObj, excited) {
    const now = performance.now() / 1000;
    const wid = wObj ? wObj.id : 'gunesli';
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    if (wid === 'gece') {
      sky.addColorStop(0, '#0c152e'); sky.addColorStop(0.65, '#1a2a4d'); sky.addColorStop(1, '#2b3a59');
    } else if (wid === 'gunbatimi') {
      sky.addColorStop(0, '#4a2b61'); sky.addColorStop(0.45, '#d4583b'); sky.addColorStop(1, '#ffcf70');
    } else if (wid === 'yagmur') {
      sky.addColorStop(0, '#4d6073'); sky.addColorStop(1, '#98a9b8');
    } else if (wid === 'kar') {
      sky.addColorStop(0, '#6c9ec4'); sky.addColorStop(0.65, '#b6d5eb'); sky.addColorStop(1, '#e6f3fa');
    } else {
      sky.addColorStop(0, '#4faee3'); sky.addColorStop(1, '#d4eef9');
    }
    ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, groundY + 25);

    // Yağmurda şimşek parlaması
    if (wid === 'yagmur' && lightning > 0.05) {
      ctx.fillStyle = `rgba(235,245,255,${lightning * 0.35})`;
      ctx.fillRect(0, 0, W, groundY);
    }

    // gök cisimleri
    if (wid === 'gece') {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 38; i++) {
        const stx = ((i * 97.3) % 1) * W;
        const sty = ((i * 53.7) % 1) * groundY * 0.72;
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(now * 2 + i));
        ctx.fillRect(stx, sty, 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff5cc'; ctx.beginPath(); ctx.arc(W * 0.82, groundY * 0.22, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#131f3d'; ctx.beginPath(); ctx.arc(W * 0.82 + 8, groundY * 0.22 - 4, 19, 0, Math.PI * 2); ctx.fill();
    } else if (wid === 'gunbatimi') {
      const sunX = W * 0.76, sunY = groundY * 0.48;
      const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 95);
      sg.addColorStop(0, 'rgba(255,235,150,0.95)'); sg.addColorStop(0.45, 'rgba(255,150,70,0.45)'); sg.addColorStop(1, 'rgba(255,100,40,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 95, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe58c'; ctx.beginPath(); ctx.arc(sunX, sunY, 36, 0, Math.PI * 2); ctx.fill();
    } else if (wid === 'gunesli' || wid === 'kar') {
      const sunX = W * 0.8, sunY = groundY * 0.22;
      const sg = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, 72);
      sg.addColorStop(0, wid === 'kar' ? 'rgba(255,255,255,0.85)' : 'rgba(255,235,140,0.85)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = wid === 'kar' ? '#f5fbff' : '#ffe58a'; ctx.beginPath(); ctx.arc(sunX, sunY, 28, 0, Math.PI * 2); ctx.fill();
    }

    // bulutlar
    const cloudCol = wid === 'gece' ? 'rgba(60,80,120,.35)' : wid === 'yagmur' ? 'rgba(60,72,85,.78)' : wid === 'gunbatimi' ? 'rgba(255,180,130,.55)' : wid === 'kar' ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.82)';
    ctx.fillStyle = cloudCol;
    for (let i = 0; i < 6; i++) {
      const span = W + 220;
      const cx = ((i * 190 + now * (8 + (i % 3) * 4) - camX * ppm * 0.06) % span + span) % span - 110;
      const cy = groundY * (0.14 + (i % 3) * 0.13);
      const r = 18 + (i % 3) * 7;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.arc(cx + r * 0.9, cy - 5, r * 0.85, 0, Math.PI * 2); ctx.arc(cx + r * 1.7, cy + 2, r * 0.72, 0, Math.PI * 2); ctx.fill();
    }

    // kuşlar
    if (wid === 'gunesli' || wid === 'gunbatimi') {
      ctx.strokeStyle = wid === 'gunbatimi' ? '#3d1c2e' : '#355066';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 210 + now * 22 - camX * ppm * 0.08) % (W + 120) + W + 120) % (W + 120) - 60;
        const by = groundY * (0.18 + (i % 2) * 0.12) + Math.sin(now * 3 + i) * 6;
        const flap = Math.sin(now * 8 + i * 2) * 4;
        ctx.beginPath(); ctx.moveTo(bx - 7, by + flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by); ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by + flap); ctx.stroke();
      }
    }

    // uzak tepeler
    const h1 = wid === 'gece' ? '#1e2740' : wid === 'yagmur' ? '#63534b' : wid === 'gunbatimi' ? '#8c3536' : wid === 'kar' ? '#d3e4f0' : '#c9573f';
    const h2 = wid === 'gece' ? '#151d33' : wid === 'yagmur' ? '#4d413b' : wid === 'gunbatimi' ? '#662426' : wid === 'kar' ? '#a6c2d6' : '#a8442e';
    hills(0.14, h1, 0.3, 95);
    hills(0.28, h2, 0.19, 62);

    drawFarmLandmarks(wid, now);

    // gece stadyum projektör direkleri
    if (wid === 'gece') {
      for (let m = -10; m <= TRACK + 20; m += 22) {
        const px = sx(m);
        if (px < -180 || px > W + 180) continue;
        const topY = groundY - ppm * 4.4;
        ctx.fillStyle = '#334057'; ctx.fillRect(px - 3, topY, 6, ppm * 4.4);
        ctx.fillStyle = '#e8f4ff'; ctx.fillRect(px - 14, topY - 4, 28, 7);
        const cone = ctx.createLinearGradient(px, topY, px, groundY);
        cone.addColorStop(0, 'rgba(255,248,210,.26)'); cone.addColorStop(1, 'rgba(255,248,210,0)');
        ctx.fillStyle = cone;
        ctx.beginPath(); ctx.moveTo(px - 12, topY + 3); ctx.lineTo(px + 12, topY + 3); ctx.lineTo(px + 115, groundY); ctx.lineTo(px - 115, groundY); ctx.closePath(); ctx.fill();
      }
    }

    // seyirci çiti
    const fy = groundY - ppm * 0.9;
    ctx.fillStyle = wid === 'gece' ? '#3d2a1b' : '#7a5532';
    for (let i = -2; i < W / 30 + 3; i++) {
      const x = ((i * 30 - (camX * ppm * 0.6) % 30) + 30) % (W + 60) - 30;
      ctx.fillRect(x, fy - 18, 5, 26);
    }
    ctx.fillRect(0, fy - 14, W, 4); ctx.fillRect(0, fy - 4, W, 4);
    crowd(fy - 18, excited, wid);

    // çim / kar şeridi + çamur zemin
    ctx.fillStyle = wid === 'gece' ? '#2c4223' : wid === 'yagmur' ? '#4a632c' : wid === 'gunbatimi' ? '#5c6b2a' : wid === 'kar' ? '#e8f4fa' : '#6b8f3a';
    ctx.fillRect(0, groundY - ppm * 0.5, W, ppm * 0.5);
    const g2 = ctx.createLinearGradient(0, groundY, 0, H);
    if (wid === 'gece') { g2.addColorStop(0, '#3a2414'); g2.addColorStop(1, '#1d1109'); }
    else if (wid === 'yagmur') { g2.addColorStop(0, '#4f3119'); g2.addColorStop(1, '#261509'); }
    else if (wid === 'kar') { g2.addColorStop(0, '#614632'); g2.addColorStop(1, '#342317'); }
    else { g2.addColorStop(0, '#6e4627'); g2.addColorStop(1, '#3f2614'); }
    ctx.fillStyle = g2; ctx.fillRect(0, groundY - 2, W, H - groundY + 2);

    ctx.fillStyle = wid === 'kar' ? 'rgba(230,245,255,.32)' : wid === 'yagmur' ? 'rgba(20,12,6,.48)' : 'rgba(40,22,10,.35)';
    for (let m = Math.floor(camX - 10); m < camX + 10; m += 1) {
      const h = Math.sin(m * 12.9898) * 43758.5453; const r = h - Math.floor(h);
      ctx.beginPath(); ctx.ellipse(sx(m + r), groundY + 8 + r * 30, ppm * (0.4 + r * 0.6), 4 + r * 4, 0, 0, 7); ctx.fill();
    }
  }

  function drawFarmLandmarks(wid, now) {
    const base = groundY - ppm * 0.85;
    const off = camX * ppm * 0.42;
    const unit = 320;
    const start = Math.floor((off - 200) / unit);
    const end = Math.ceil((off + W + 200) / unit);
    for (let k = start; k <= end; k++) {
      const x = k * unit - off;
      const type = ((k % 3) + 3) % 3;
      if (type === 0) {
        ctx.fillStyle = wid === 'gece' ? '#4f1e18' : '#a82c1f';
        ctx.fillRect(x, base - 56, 76, 56);
        ctx.fillStyle = wid === 'kar' ? '#eff7fc' : wid === 'gece' ? '#2c1c18' : '#4a2a1d';
        ctx.beginPath(); ctx.moveTo(x - 6, base - 56); ctx.lineTo(x + 38, base - 84); ctx.lineTo(x + 82, base - 56); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = wid === 'gece' ? '#9e8f75' : '#fff3dc'; ctx.lineWidth = 2;
        ctx.strokeRect(x + 24, base - 34, 28, 34);
        ctx.beginPath(); ctx.moveTo(x + 24, base - 34); ctx.lineTo(x + 52, base); ctx.moveTo(x + 52, base - 34); ctx.lineTo(x + 24, base); ctx.stroke();
        ctx.fillStyle = wid === 'gece' ? '#4b5566' : '#c9d2db';
        ctx.fillRect(x + 82, base - 74, 24, 74);
        ctx.beginPath(); ctx.arc(x + 94, base - 74, 12, Math.PI, 0); ctx.fill();
      } else if (type === 1) {
        ctx.strokeStyle = wid === 'gece' ? '#3a4252' : '#5e432c'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 12, base); ctx.lineTo(x + 24, base - 82); ctx.lineTo(x + 36, base); ctx.stroke();
        ctx.save(); ctx.translate(x + 24, base - 82); ctx.rotate(now * 1.1 + k);
        ctx.fillStyle = wid === 'gece' ? '#707e94' : '#e6d4b3';
        for (let b = 0; b < 4; b++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-2.5, 2, 5, 24); }
        ctx.restore();
      } else {
        const bal = wid === 'gece' ? '#735a24' : '#e3b946';
        const bal2 = wid === 'gece' ? '#523e16' : '#c49627';
        for (const [dx, dy] of [[0, -14], [26, -14], [13, -34]]) {
          ctx.fillStyle = bal; ctx.beginPath(); ctx.arc(x + dx, base + dy, 13, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = bal2; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + dx, base + dy, 8, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
  }

  function drawWeatherOverlay(wObj) {
    if (!wObj) return;
    const now = performance.now() / 1000;
    if (wObj.id === 'yagmur') {
      ctx.strokeStyle = 'rgba(210,235,255,.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 65; i++) {
        const rx = ((i * 73.1 + now * 160) % (W + 80)) - 20;
        const ry = ((i * 41.7 + now * 640) % (H + 40)) - 20;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 18);
      }
      ctx.stroke();
    } else if (wObj.id === 'kar') {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 55; i++) {
        const rx = ((i * 89.3 + Math.sin(now * 1.4 + i) * 28 + now * 18) % (W + 40) + W + 40) % (W + 40) - 20;
        const ry = ((i * 57.1 + now * (48 + (i % 3) * 18)) % (H + 20)) - 10;
        const r = 1.8 + (i % 3) * 1.1;
        ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawBonusGate() {
    if (!bonusGate || bonusGate.hit || isMenu()) return;
    const gx = sx(bonusGate.x);
    if (gx < -80 || gx > W + 80) return;
    const now = performance.now() / 1000;
    const bob = Math.sin(now * 5) * 6;
    // Altın direk + parlayan madalyon
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(gx - 4, groundY - ppm * 2.8, 8, ppm * 2.8);
    ctx.fillStyle = '#ffc53d'; ctx.fillRect(gx - 2.5, groundY - ppm * 2.8, 5, ppm * 2.8);
    const cy = groundY - ppm * 2.95 + bob;
    const glow = ctx.createRadialGradient(gx, cy, 4, gx, cy, 26);
    glow.addColorStop(0, 'rgba(255,224,71,.9)'); glow.addColorStop(1, 'rgba(255,224,71,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(gx, cy, 26, 0, Math.PI * 2); ctx.fill();
    const spinW = Math.max(4, Math.abs(Math.cos(now * 3.5)) * 15);
    ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.ellipse(gx, cy, spinW + 2, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffc53d'; ctx.beginPath(); ctx.ellipse(gx, cy, spinW, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.font = '900 12px system-ui'; ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12';
    ctx.strokeText(`+${bonusGate.reward} 🪙`, gx, cy - 22);
    ctx.fillStyle = '#ffe047'; ctx.fillText(`+${bonusGate.reward} 🪙`, gx, cy - 22);
  }

  function drawPopups() {
    for (const u of popups) {
      const a = Math.min(1, (u.life / u.max) * 1.6);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(Math.max(15, Math.min(22, ppm * 0.45)))}px system-ui`;
      ctx.lineWidth = 5; ctx.strokeStyle = '#2a1a12';
      const px = sx(u.x), py = sy(u.y);
      ctx.strokeText(u.text, px, py);
      ctx.fillStyle = u.col;
      ctx.fillText(u.text, px, py);
      ctx.restore();
    }
  }

  function draw(dt) {
    const menu = isMenu();
    ppm = menu ? Math.max(30, Math.min(90, Math.min(W / 7.5, H / 10))) : Math.max(26, Math.min(70, Math.min(W / 11.5, H / 12)));
    groundY = H * (menu ? 0.55 : 0.66);
    const tx = run ? run.x : 0;
    const targetCam = menu ? 1.0 : tx - 1.0;
    camX += (targetCam - camX) * Math.min(1, dt * 6);

    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 14);

    const excited = (run && (run.state === 'full' || run.nitroOn || run.x > 75));
    drawBackdrop(curWeather, excited);

    if (run) {
      ctx.fillStyle = 'rgba(30,15,5,.55)';
      ctx.fillRect(sx(-3), groundY - 1, Math.max(0, sx(run.x) - sx(-3)), 6);
    }
    ctx.textAlign = 'center'; ctx.font = `bold ${Math.round(ppm * 0.35)}px system-ui`;
    for (let m = 0; m <= TRACK; m += 10) {
      const x = sx(m); if (x < -60 || x > W + 60) continue;
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, groundY - ppm * 1.4, 4, ppm * 1.4);
      ctx.fillStyle = m === TRACK ? '#c8361f' : '#ffc53d';
      ctx.fillRect(x, groundY - ppm * 1.4, ppm * 0.7, ppm * 0.45);
      ctx.fillStyle = '#2a1a12'; ctx.fillText(m, x + ppm * 0.35, groundY - ppm * 1.07);
    }
    const fx = sx(TRACK);
    if (fx > -50 && fx < W + 50) {
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(fx - 4, groundY - i * 10 - 10, 8, 10); }
    }
    const best = save.best[LOADS[curLoad].id];
    if (best && !isMenu() && !rival && !vs && !tug) {
      const bx = sx(best);
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(bx - 1.5, groundY - ppm * 2.4, 3, ppm * 2.4);
      ctx.fillStyle = '#e5301b'; ctx.beginPath(); ctx.moveTo(bx, groundY - ppm * 2.4); ctx.lineTo(bx + ppm * 0.9, groundY - ppm * 2.15); ctx.lineTo(bx, groundY - ppm * 1.9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(ppm * 0.28)}px system-ui`; ctx.fillText('REKOR', bx + ppm * 0.4, groundY - ppm * 2.55);
    }

    drawBonusGate();

    if (ghost && run && !isMenu()) {
      const gi = Math.min(ghost.length - 1, run.t * 10);
      const a = ghost[Math.floor(gi)], b = ghost[Math.min(ghost.length - 1, Math.ceil(gi))];
      const f = gi - Math.floor(gi);
      const gx = a[0] + (b[0] - a[0]) * f, gp = a[1] + (b[1] - a[1]) * f;
      ctx.globalAlpha = ghostCol ? 0.5 : 0.33;
      drawRig(gx, gp, 0, 0, gx / TRACK, true, ghostCol, rival ? rival.rv.tr : save.tr);
      ctx.globalAlpha = 1;
    }

    const rx = run ? run.x : 0;
    const pitch = run ? run.pitch + flipA : 0.0;
    if (run) {
      wheelA += ((run.state === 'run' ? run.v + run.slip * 9 * run.thr : 0) * dt) / RR;
      frontA += ((run.state === 'run' ? run.v : 0) * dt) / FR;
    }
    drawRig(rx, pitch, run ? run.sink : 0, run ? run.thr : idleThr, rx / TRACK, false, null, save.tr, run ? run.nitroOn : false, 1);

    drawParts();
    drawPopups();

    ctx.fillStyle = 'rgba(70,40,18,.9)';
    if (run && run.sink > 0.05) {
      ctx.beginPath(); ctx.ellipse(sx(rx), groundY + 3, ppm * 1.1, ppm * 0.25 * run.sink + 3, 0, Math.PI, 0); ctx.fill();
    }

    drawWeatherOverlay(curWeather);
    if (run && run.nitroOn) {
      ctx.strokeStyle = 'rgba(130,235,255,.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const ly = ((i * 79 + performance.now() * 0.3) % H);
        ctx.beginPath(); ctx.moveTo(W, ly); ctx.lineTo(W - 70 - (i % 3) * 35, ly); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(60 + (i % 3) * 30, ly); ctx.stroke();
      }
    }
    ctx.restore();

    if (flash > 0) { ctx.fillStyle = `rgba(255,220,150,${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
  }

  function drawParts() {
    for (const p of parts) {
      const a = Math.max(0, p.life / p.max);
      if (p.col.endsWith(',')) ctx.fillStyle = p.col + (a * 0.72).toFixed(2) + ')';
      else { ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = p.col; }
      if (p.deb) {
        ctx.save(); ctx.translate(sx(p.x), sy(p.y)); ctx.rotate(p.ang);
        ctx.fillRect(-p.r * ppm, -p.r * ppm * 0.45, p.r * ppm * 2, p.r * ppm * 0.9);
        ctx.restore();
      } else {
        ctx.beginPath();
        if (p.conf) ctx.rect(sx(p.x), sy(p.y), ppm * 0.18, ppm * 0.1);
        else ctx.arc(sx(p.x), sy(p.y), Math.max(1, p.r * ppm), 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function hills(par, col, hgt, wav) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, groundY);
    const off = camX * ppm * par;
    for (let x = 0; x <= W + 10; x += 10) {
      const wx = (x + off) / wav;
      const y = groundY - H * hgt * (0.55 + 0.25 * Math.sin(wx) + 0.2 * Math.sin(wx * 2.3 + 1));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, groundY); ctx.fill();
  }

  function crowd(y, excited, wid) {
    const off = camX * ppm * 0.6;
    const cols = ['#e5301b', '#3a7bd5', '#ffc53d', '#2e9e57', '#8a4fd1', '#fff'];
    const now = performance.now() / 120;
    for (let i = -2; i < W / 16 + 2; i++) {
      const id = Math.floor((i * 16 + off) / 16);
      const x = id * 16 - off;
      const h = Math.abs(Math.sin(id * 7.13));
      const bob = excited ? Math.abs(Math.sin(now + id)) * 6.5 : 0;
      ctx.fillStyle = wid === 'gece' ? shade(cols[Math.abs(id) % cols.length], -0.35) : cols[Math.abs(id) % cols.length];
      ctx.fillRect(x + 2, y - 12 - h * 8 - bob, 10, 14);
      ctx.fillStyle = wid === 'gece' ? '#b8906b' : '#f2c79b';
      ctx.beginPath(); ctx.arc(x + 7, y - 16 - h * 8 - bob, 5, 0, 7); ctx.fill();
    }
  }

  // ---------- traktör ve kızak çizimi ----------
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
    const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  function poly(pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }
  function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function mtext(t, x, y, size, col, align) {
    ctx.save(); ctx.translate(x, y); ctx.scale(0.01, -0.01);
    ctx.fillStyle = col; ctx.font = `900 ${Math.round(size * 100)}px system-ui`; ctx.textAlign = align || 'center'; ctx.fillText(t, 0, 0); ctx.restore();
  }

  const SLED_BACK = 5.9;
  const SLED_LEN = 3.5;
  const HITCH = { x: -1.02, y: 0.52 };

  function drawChain(x1, y1, x2, y2, c) {
    const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
    const link = ppm * 0.16, n = Math.max(2, Math.floor(len / link));
    ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
    ctx.lineWidth = Math.max(1.5, ppm * 0.035);
    for (let i = 0; i < n; i++) {
      ctx.strokeStyle = c(i % 2 ? '#3a3a3a' : '#787878');
      ctx.beginPath(); ctx.ellipse((i + 0.5) * (len / n), 0, (len / n) * 0.62, i % 2 ? ppm * 0.02 : ppm * 0.06, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSled(x, prog, isGhost, tint) {
    const G = isGhost ? (tint || '#ffffff') : null, c = (col) => G || col;
    const x0 = x - SLED_BACK;
    const SL = TS.sled, sSasi = SL && img('romork_sasi'), sKutu = SL && img('romork_kutu');
    const sT = SL && img('lastik_kaburga'), sJ = SL && tinted('jant_klasik', '#d9dcdf');
    if (sSasi && sKutu && sT && sJ && !isGhost) {
      const q = 1 / SL.ppm, bx = 0.05 + (SLED_LEN - 0.15 - 1.25) * Math.min(1, Math.max(0, prog));
      ctx.save(); ctx.translate(sx(x0), groundY); ctx.imageSmoothingQuality = 'high';
      const gs = ctx.createLinearGradient(0, -ppm * 0.02, 0, ppm * 0.14); gs.addColorStop(0, 'rgba(0,0,0,.42)'); gs.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gs; ctx.fillRect(-0.1 * ppm, -ppm * 0.02, 3.6 * ppm, ppm * 0.16);
      ctx.scale(ppm * q, ppm * q);
      ctx.drawImage(sSasi, -SL.sasi[0], -SL.sasi[1]);
      ctx.drawImage(sKutu, bx * SL.ppm - SL.kutu[0], -SL.kutu[1]);
      const TT = TS.tires.kaburga, J = TS.rims.klasik, k = (0.32 * SL.ppm) / TT.r;
      for (const wx of [0.35, 1.05]) {
        ctx.save(); ctx.translate(wx * SL.ppm, -0.32 * SL.ppm); ctx.scale(k, k);
        ctx.drawImage(sT, 0, 0, TT.size, TT.size, -TT.size / 2, -TT.size / 2, TT.size, TT.size);
        const per = Math.PI / 4, f = (((x / 0.32) % per) + per) % per / per, i = (J.frames - Math.floor(f * J.frames)) % J.frames;
        ctx.drawImage(sJ, i * J.size, 0, J.size, J.size, -J.size / 2, -J.size / 2, J.size, J.size); ctx.restore();
      }
      ctx.restore();
      ctx.save(); ctx.translate(sx(x0), groundY); ctx.scale(ppm, -ppm); mtext((load || LOADS[curLoad]).ton + ' TON', bx + 0.625, 1.10, 0.22, '#ffc53d'); ctx.restore();
      return { x: x0 + 3.7, y: 0.35 };
    }
    ctx.save(); ctx.translate(sx(x0), groundY); ctx.scale(ppm, -ppm);
    ctx.fillStyle = c('#2e2e2e');
    poly([2.0, 0.5, 2.0, 0.08, 3.05, -0.04, 3.45, 0.3, 3.45, 0.5]);
    ctx.fillStyle = c('#4a4a4a'); poly([2.05, 0.46, 2.05, 0.14, 3.0, 0.04, 3.35, 0.32, 3.35, 0.46]);
    ctx.fillStyle = c('#ffc53d'); ctx.fillRect(-0.05, 0.5, SLED_LEN, 0.2);
    ctx.fillStyle = c('#2a1a12'); ctx.fillRect(-0.05, 0.5, SLED_LEN, 0.04); ctx.fillRect(-0.05, 0.68, SLED_LEN, 0.03);
    if (!isGhost) { ctx.fillStyle = '#2a1a12'; for (let i = 0; i < 9; i++) poly([0.1 + i * 0.38, 0.54, 0.26 + i * 0.38, 0.54, 0.16 + i * 0.38, 0.68, 0.0 + i * 0.38, 0.68]); }
    ctx.fillStyle = c('#333'); poly([3.3, 0.52, 3.3, 0.38, 3.72, 0.3, 3.72, 0.4]);
    ctx.fillStyle = c('#111'); circ(3.7, 0.35, 0.06);
    for (const wx of [0.35, 1.05]) {
      ctx.fillStyle = c('#1b1b1b'); circ(wx, 0.32, 0.32);
      ctx.fillStyle = c('#9a9a9a'); circ(wx, 0.32, 0.16);
      ctx.fillStyle = c('#333'); circ(wx, 0.32, 0.06);
    }
    const bw = 1.25, bh = 0.95, bx = 0.05 + (SLED_LEN - 0.15 - bw) * Math.min(1, Math.max(0, prog));
    ctx.fillStyle = c('#222'); circ(bx + 0.2, 0.75, 0.07); circ(bx + bw - 0.2, 0.75, 0.07);
    ctx.fillStyle = c('#a82c19'); ctx.fillRect(bx, 0.78, bw, bh);
    if (!isGhost) {
      for (let i = 0; i < 5; i++) {
        const y = 0.8 + i * 0.185;
        ctx.fillStyle = i % 2 ? '#b9341f' : '#c8402a'; ctx.fillRect(bx + 0.03, y, bw - 0.06, 0.165);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(bx + 0.03, y, bw - 0.06, 0.025);
      }
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(bx + bw / 2 - 0.03, 0.78 + bh, 0.06, 0.12); ctx.fillRect(bx + bw / 2 - 0.2, 0.78 + bh + 0.1, 0.4, 0.05);
      ctx.fillStyle = 'rgba(42,26,18,.8)'; ctx.fillRect(bx + 0.25, 1.1, bw - 0.5, 0.3);
      mtext((load || LOADS[curLoad]).ton + ' TON', bx + bw / 2, 1.17, 0.2, '#ffc53d');
    }
    ctx.restore();
    return { x: x0 + 3.7, y: 0.35 };
  }

  // Arka tank paleti (Bozkurt 380 gibi paletli modeller için)
  function drawCrawlerTrack(cx, rrR, ang, isGhost, c) {
    const w = rrR * 2.2, h = rrR * 1.45;
    const x0 = cx - w * 0.5, x1 = cx + w * 0.5;
    if (isGhost) {
      ctx.fillStyle = c('#fff');
      poly([x0 + 0.12, 0.02, x1 - 0.12, 0.02, x1, 0.34, cx + 0.25, h, cx - 0.25, h, x0, 0.34]);
      return;
    }
    // dış kauçuk palet gövdesi
    ctx.fillStyle = '#141414';
    ctx.beginPath();
    ctx.moveTo(x0 + 0.15, 0.0);
    ctx.lineTo(x1 - 0.15, 0.0);
    ctx.quadraticCurveTo(x1 + 0.08, 0.1, x1, 0.38);
    ctx.lineTo(cx + 0.32, h);
    ctx.quadraticCurveTo(cx, h + 0.15, cx - 0.32, h);
    ctx.lineTo(x0, 0.38);
    ctx.quadraticCurveTo(x0 - 0.08, 0.1, x0 + 0.15, 0.0);
    ctx.closePath();
    ctx.fill();
    // palet tırnakları (hareketli)
    const off = ((-ang * 0.35) % 0.22 + 0.22) % 0.22;
    ctx.fillStyle = '#090909';
    for (let tx = x0 + 0.1 + off; tx < x1 - 0.1; tx += 0.22) ctx.fillRect(tx, -0.04, 0.09, 0.07);
    // iç çelik şasi üçgeni
    ctx.fillStyle = '#2c343d';
    poly([x0 + 0.18, 0.14, x1 - 0.18, 0.14, cx, h - 0.12]);
    // üst tahrik dişlisi + alt 3 makara
    const rm = rimStyle();
    const drawRoller = (rx, ry, rad) => {
      ctx.fillStyle = '#1f1f1f'; circ(rx, ry, rad);
      ctx.fillStyle = rm.c2; circ(rx, ry, rad * 0.65);
      ctx.fillStyle = '#333'; circ(rx, ry, rad * 0.28);
      for (let i = 0; i < 4; i++) {
        const a = -ang * 1.6 + (i / 4) * Math.PI * 2;
        ctx.fillStyle = rm.c4; circ(rx + Math.cos(a) * rad * 0.45, ry + Math.sin(a) * rad * 0.45, rad * 0.1);
      }
    };
    drawRoller(cx, h - 0.24, 0.32);
    drawRoller(x0 + 0.34, 0.3, 0.26);
    drawRoller(cx, 0.24, 0.2);
    drawRoller(x1 - 0.34, 0.3, 0.26);
    if (mudCoat > 0.08) {
      ctx.fillStyle = `rgba(92,58,28,${Math.min(0.75, mudCoat * 0.85)})`;
      ctx.fillRect(x0 + 0.05, 0, w - 0.1, 0.22);
    }
  }

  function drawRig(x, pitch, sink, thr, prog, isGhost, tint, trI, nitroOn, dir) {
    const D = dir === -1 ? -1 : 1;
    const T = TRACTORS[trI | 0] || TRACTORS[0], S = T.s;
    const body = T.body || 'classic';
    const rrR = T.rr || RR, frR = T.fr || FR, wb = T.wb || WB;
    const noseX = wb + 0.4; // kaput ön ucu dingil mesafesine göre uzar
    const hook = noSled ? null : drawSled(x, prog, isGhost, tint);
    const G = isGhost ? (tint || '#ffffff') : null, c = (col) => G || col;
    const px = sx(x), py = groundY + sink * 0.3 * ppm;

    const hX = HITCH.x * S * D, hY = HITCH.y * S;
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const hx = px + (hX * cosP - hY * sinP * D) * ppm;
    const hy = py - (hX * sinP * D + hY * cosP) * ppm;
    if (hook) drawChain(sx(hook.x), sy(hook.y), hx, hy, c);

    const paint = isGhost ? G : paintFor(trI | 0);
    const hi = isGhost ? G : shade(paint, 0.28), lo = isGhost ? G : shade(paint, -0.32);
    const steel = c('#3b3b3b'), black = c('#1e1e1e');

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(D, 1);
    ctx.rotate(-pitch);
    ctx.scale(ppm * S, -ppm * S);

    // Gece far ışık konisi
    if (!isGhost && curWeather && curWeather.id === 'gece') {
      const lg = ctx.createLinearGradient(noseX - 0.1, 1.4, noseX + 6.4, 0.4);
      lg.addColorStop(0, 'rgba(255,248,195,.55)'); lg.addColorStop(1, 'rgba(255,248,195,0)');
      ctx.fillStyle = lg;
      poly([noseX - 0.15, 1.46, noseX - 0.15, 1.32, noseX + 6.4, 0.0, noseX + 6.4, 2.35]);
    }

    // Blender'da modellenmiş traktörler; resimler inene kadar aşağıdaki çizim görünür
    if (T.spr && sprReady(T.spr)) {
      drawSprRig(T, trI | 0, isGhost, thr, nitroOn, pitch, D, rrR, frR, wb);
      ctx.restore();
      return { hx, hy };
    }

    // Uzak taraftaki tekerler
    if (!isGhost) {
      ctx.fillStyle = '#0d0d0d';
      if (!T.tracked) circ(0.1, rrR + 0.03, rrR * 0.98);
      circ(wb + 0.06, frR + 0.02, frR * 0.96);
    }

    const vib = isGhost ? 0 : Math.sin(performance.now() * 0.11) * 0.012 * (0.25 + thr + (nitroOn ? 0.5 : 0));
    ctx.save(); ctx.translate(0, vib);

    // Şasi & motor bloğu (dingil mesafesine uyumlu)
    ctx.fillStyle = steel; poly([0.45, 0.62, noseX - 0.05, 0.62, noseX - 0.05, 1.02, 0.45, 1.02]);
    ctx.fillStyle = c('#2b2b2b'); poly([1.05, 0.62, noseX - 0.4, 0.62, noseX - 0.5, 0.48, 1.15, 0.48]);
    if (!isGhost) {
      ctx.fillStyle = body === 'dragster' ? '#c8d2dc' : '#555';
      const cyls = body === 'dragster' || body === 'legend' ? 6 : 4;
      for (let i = 0; i < cyls; i++) ctx.fillRect(1.18 + i * 0.28, 0.7, 0.18, 0.22);
      ctx.fillStyle = '#6a6a6a'; ctx.fillRect(wb - 0.28, Math.max(0.32, frR - 0.06), 0.52, 0.12);
    }
    ctx.fillStyle = c('#262626'); rr(0.32, 0.62, 0.55, 0.5, 0.08);
    if (!isGhost) {
      ctx.fillStyle = '#888'; circ(0.6, 1.13, 0.05);
      ctx.fillStyle = '#4a4a4a'; for (let i = 0; i < 3; i++) ctx.fillRect(0.82, 0.55 + i * 0.22, 0.24, 0.04);
      ctx.fillRect(0.82, 0.55, 0.03, 0.5);
    }

    // ---------- KAPUT ŞEKLİ (12 farklı model karakteri) ----------
    const hg = isGhost ? G : (() => { const g = ctx.createLinearGradient(0, 0.95, 0, 1.85); g.addColorStop(0, lo); g.addColorStop(0.55, paint); g.addColorStop(1, hi); return g; })();
    ctx.fillStyle = hg;
    let hoodTop = 1.66;
    ctx.beginPath();
    if (body === 'retro') {
      // Tosun 35: yuvarlak nostaljik kaput (Massey / Fiat 480 havası)
      hoodTop = 1.6;
      ctx.moveTo(0.76, 0.96); ctx.lineTo(0.76, 1.64);
      ctx.quadraticCurveTo(1.85, 1.68, noseX - 0.2, 1.56);
      ctx.quadraticCurveTo(noseX + 0.06, 1.5, noseX + 0.04, 1.24);
      ctx.lineTo(noseX - 0.02, 0.96);
    } else if (body === 'canopy') {
      // Çiftçi 50: yüksek köşeli klasik köy kaputu
      hoodTop = 1.72;
      ctx.moveTo(0.78, 0.96); ctx.lineTo(0.78, 1.74); ctx.lineTo(noseX - 0.04, 1.72);
      ctx.lineTo(noseX, 1.62); ctx.lineTo(noseX, 0.96);
    } else if (body === 'sloped' || body === 'racer') {
      // Toprak 80 & Yıldırım 150: modern aerodinamik eğimli burun
      hoodTop = 1.74;
      ctx.moveTo(0.76, 0.96); ctx.lineTo(0.76, 1.78);
      ctx.lineTo(1.55, 1.72); ctx.lineTo(noseX - 0.05, 1.44);
      ctx.quadraticCurveTo(noseX + 0.06, 1.38, noseX + 0.04, 1.18);
      ctx.lineTo(noseX, 0.96);
    } else if (body === 'dragster') {
      // Titan 230: alçak uzun dragster burnu + açık V8 motor bölgesi
      hoodTop = 1.46;
      ctx.moveTo(0.75, 0.96); ctx.lineTo(0.75, 1.52);
      ctx.lineTo(1.55, 1.5); ctx.lineTo(1.65, 1.22);
      ctx.lineTo(2.65, 1.22); ctx.lineTo(noseX, 1.38);
      ctx.lineTo(noseX + 0.08, 1.12); ctx.lineTo(noseX, 0.96);
    } else if (body === 'tracked') {
      // Bozkurt 380: keskin köşeli zırhlı tank kaputu
      hoodTop = 1.82;
      ctx.moveTo(0.76, 0.96); ctx.lineTo(0.76, 1.84);
      ctx.lineTo(noseX - 0.35, 1.82); ctx.lineTo(noseX + 0.06, 1.54);
      ctx.lineTo(noseX + 0.02, 0.96);
    } else if (body === 'big4wd' || body === 'heavy' || body === 'monster' || body === 'legend') {
      // Dev ağır hizmet / canavar yüksek kaslı kaput
      hoodTop = 1.82;
      ctx.moveTo(0.76, 0.96); ctx.lineTo(0.76, 1.84); ctx.lineTo(noseX - 0.25, 1.78);
      ctx.quadraticCurveTo(noseX + 0.05, 1.76, noseX + 0.06, 1.5);
      ctx.lineTo(noseX + 0.04, 0.96);
    } else {
      // Bereket 65 & Kartal 100: klasik dengeli / uzun kaput
      hoodTop = 1.68;
      ctx.moveTo(0.78, 0.96); ctx.lineTo(0.78, 1.7); ctx.lineTo(noseX - 0.36, 1.64);
      ctx.quadraticCurveTo(noseX + 0.02, 1.6, noseX + 0.04, 1.38); ctx.lineTo(noseX + 0.04, 0.96);
    }
    ctx.closePath(); ctx.fill();

    // Kaput detayları, şeritler, alevler, ızgara ve farlar
    if (!isGhost) {
      if (body === 'canopy') {
        // Çiftçi 50: beyaz klasik burun bandı
        ctx.fillStyle = '#f5f2e8'; ctx.fillRect(noseX - 0.42, 1.0, 0.42, 0.68);
        ctx.fillStyle = '#fff'; ctx.fillRect(0.84, 1.48, noseX - 1.28, 0.07);
      } else if (body === 'classic') {
        // Bereket 65: ikonik kalın sarı tarla şeridi
        ctx.fillStyle = '#ffd230'; ctx.fillRect(0.82, 1.38, noseX - 0.95, 0.12);
        ctx.fillStyle = '#222'; ctx.fillRect(0.82, 1.35, noseX - 0.95, 0.03);
      } else if (body === 'longnose') {
        // Kartal 100: çift yarış şeridi
        ctx.fillStyle = '#fff'; ctx.fillRect(0.82, 1.48, noseX - 1.02, 0.05);
        ctx.fillStyle = '#1b1b1b'; ctx.fillRect(0.82, 1.41, noseX - 1.02, 0.05);
      } else if (body === 'racer') {
        // Yıldırım 150: siyah-beyaz damalı yarış şeridi (alt kenarda, yazıyı kapatmaz)
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = i % 2 ? '#111' : '#fff';
          ctx.fillRect(0.85 + i * 0.2, 1.07, 0.2, 0.08);
          ctx.fillStyle = i % 2 ? '#fff' : '#111';
          ctx.fillRect(0.85 + i * 0.2, 0.99, 0.2, 0.08);
        }
      } else if (body === 'tracked') {
        // Bozkurt 380: buz beyazı şimşek şeridi + zırh panel çizgileri
        ctx.fillStyle = '#d4eeff';
        poly([0.85, 1.42, 1.75, 1.48, 1.62, 1.36, 2.55, 1.42, 2.42, 1.32, 1.45, 1.28, 1.56, 1.38, 0.85, 1.34]);
      } else if (body === 'legend') {
        // Altın Efsane 500: jet-siyah kraliyet paneli + altın şerit
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(0.82, 1.24, noseX - 0.98, 0.28);
        ctx.fillStyle = '#ffe570'; ctx.fillRect(0.82, 1.52, noseX - 0.98, 0.05);
        ctx.fillStyle = '#ffe570'; ctx.fillRect(0.82, 1.2, noseX - 0.98, 0.04);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(0.82, 1.18, noseX - 1.0, 0.02);
        ctx.fillStyle = '#f4ead2'; ctx.fillRect(0.9, 1.46, Math.max(0.9, noseX - 1.9), 0.04);
      }

      // Kızıl Tepe Canavarı: alev boyası
      if (T.flames) {
        ctx.fillStyle = '#ff6a14';
        poly([noseX - 0.1, 1.02, noseX - 0.1, 1.55, 2.25, 1.5, 2.48, 1.36, 1.92, 1.32, 2.2, 1.18, 1.65, 1.1, 2.0, 1.02]);
        ctx.fillStyle = '#ffd52e';
        poly([noseX - 0.1, 1.06, noseX - 0.1, 1.42, 2.42, 1.38, 2.58, 1.26, 2.15, 1.2, 2.38, 1.1, 1.95, 1.06]);
      }

      // Dragster açık krom V8 motor bloğu
      if (body === 'dragster') {
        ctx.fillStyle = '#cfd8e0'; rr(1.68, 1.2, 0.95, 0.42, 0.05);
        ctx.fillStyle = '#555'; for (let i = 0; i < 4; i++) ctx.fillRect(1.74 + i * 0.22, 1.25, 0.14, 0.3);
      } else {
        ctx.fillStyle = '#1e1e1e'; for (let i = 0; i < 5; i++) ctx.fillRect(noseX - 0.92, 1.2 + i * 0.05, 0.56, 0.024);
      }

      // Plaka & beygir yazısı
      if (D === 1) {
        const badge = (save.plate || 'SGS').slice(0, 8);
        const sz = badge.length > 5 ? 0.15 : 0.2;
        const txtCol = body === 'racer' ? '#1e1e1e' : body === 'legend' ? '#fff' : '#ffc53d';
        mtext(badge, 1.38, body === 'dragster' ? 1.04 : 1.28, sz, txtCol);
        mtext(String(T.hp), 1.92, body === 'dragster' ? 1.05 : 1.29, 0.12, body === 'racer' ? '#1e1e1e' : '#f4ead2');
      }

      // Ön ızgara & farlar
      ctx.fillStyle = '#1a1a1a'; poly([noseX - 0.12, 1.0, noseX + 0.02, 1.0, noseX, 1.42, noseX - 0.13, 1.46]);
      ctx.fillStyle = '#888'; for (let i = 0; i < 6; i++) ctx.fillRect(noseX - 0.1, 1.03 + i * 0.06, 0.1, 0.02);
      if (body === 'retro') {
        // Yuvarlak çıkıntılı klasik farlar
        ctx.fillStyle = '#222'; ctx.fillRect(noseX - 0.16, 1.26, 0.12, 0.04);
        ctx.fillStyle = '#333'; circ(noseX - 0.12, 1.38, 0.11);
        ctx.fillStyle = '#fff6c8'; circ(noseX - 0.08, 1.38, 0.08);
      } else {
        ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.ellipse(noseX - 0.22, 1.38, 0.1, 0.055, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,170,.42)'; ctx.beginPath(); ctx.ellipse(noseX - 0.22, 1.38, 0.17, 0.1, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Ön koruma demiri (bullbar)
    if (T.bullbar) {
      ctx.strokeStyle = body === 'heavy' || body === 'legend' ? c('#d8dee4') : body === 'monster' ? c('#ffc53d') : c('#1f1f1f');
      ctx.lineWidth = 0.075;
      ctx.beginPath();
      ctx.moveTo(noseX + 0.02, 0.72); ctx.lineTo(noseX + 0.24, 0.78);
      ctx.lineTo(noseX + 0.28, 1.48); ctx.lineTo(noseX + 0.04, 1.48);
      ctx.moveTo(noseX + 0.05, 1.12); ctx.lineTo(noseX + 0.26, 1.12);
      ctx.stroke();
      if (!isGhost && body === 'big4wd') {
        ctx.fillStyle = '#ffc53d'; ctx.fillRect(noseX + 0.16, 0.74, 0.12, 0.22);
      }
    }

    // Kompresör (blower) veya hava filtresi
    const blX = Math.min(noseX - 0.9, 2.02);
    if (T.blower) {
      ctx.fillStyle = c('#d0d6dc'); rr(blX, hoodTop - 0.04, 0.64, 0.28, 0.04);
      ctx.fillStyle = c('#8a8a8a'); for (let i = 0; i < 4; i++) ctx.fillRect(blX + 0.06 + i * 0.15, hoodTop, 0.04, 0.2);
      ctx.fillStyle = c('#2a2a2a'); poly([blX + 0.08, hoodTop + 0.24, blX + 0.56, hoodTop + 0.24, blX + 0.62, hoodTop + 0.5, blX + 0.04, hoodTop + 0.5]);
      if (!isGhost) {
        ctx.fillStyle = body === 'legend' ? '#ffd030' : '#c8361f';
        ctx.fillRect(blX + 0.07, hoodTop + 0.45, 0.54, 0.06);
        ctx.fillStyle = '#111'; for (let i = 0; i < 3; i++) ctx.fillRect(blX + 0.14 + i * 0.15, hoodTop + 0.36, 0.1, 0.08);
      }
    } else if (body !== 'dragster') {
      ctx.fillStyle = c('#2a2a2a'); ctx.fillRect(noseX - 0.72, hoodTop - 0.04, 0.05, 0.14);
      ctx.fillStyle = c('#4a4a4a'); rr(noseX - 0.81, hoodTop + 0.08, 0.23, 0.14, 0.05);
    }

    // Egzozlar (4 boruya kadar)
    const stCount = T.stacks || 1;
    const gap = stCount >= 4 ? 0.22 : 0.28;
    for (let k = 0; k < stCount; k++) {
      const ex = 1.72 - k * gap;
      const hot = run ? Math.min(1, Math.max(0, (run.heat - 55) / 45)) : 0;
      const pipe = isGhost ? G : (() => { const g = ctx.createLinearGradient(ex, 0, ex + 0.12, 0); g.addColorStop(0, '#6d6d6d'); g.addColorStop(0.45, '#f0f0f0'); g.addColorStop(1, '#5a5a5a'); return g; })();
      ctx.fillStyle = pipe; ctx.fillRect(ex, 1.52, 0.12, 1.12);
      ctx.fillStyle = isGhost ? G : `rgb(${40 + hot * 160},${40 + hot * 20},${35})`; rr(ex - 0.04, 1.88, 0.2, 0.42, 0.05);
      if (!isGhost) {
        ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 5; i++) ctx.fillRect(ex - 0.02, 1.93 + i * 0.075, 0.16, 0.02);
        if (hot > 0) { ctx.fillStyle = `rgba(255,90,30,${hot * 0.55})`; ctx.fillRect(ex, 2.3, 0.12, 0.34); }
      }
      const flap = isGhost ? 0.3 : Math.min(1.4, 0.15 + thr * 1.15 + (nitroOn ? 0.2 : 0) + (thr > 0.5 ? Math.random() * 0.15 : 0));
      ctx.save(); ctx.translate(ex + 0.12, 2.64); ctx.rotate(flap);
      ctx.fillStyle = c('#2b2b2b'); ctx.fillRect(-0.16, 0, 0.17, 0.03); ctx.restore();
      if (!isGhost && nitroOn) {
        ctx.fillStyle = '#38d9ff';
        poly([ex - 0.02, 2.65, ex + 0.14, 2.65, ex + 0.06 + (Math.random() - 0.5) * 0.1, 3.08 + Math.random() * 0.32]);
        ctx.fillStyle = '#fff';
        poly([ex + 0.02, 2.65, ex + 0.1, 2.65, ex + 0.06, 2.88 + Math.random() * 0.16]);
      } else if (!isGhost && thr > 0.9 && Math.random() < 0.4) {
        ctx.fillStyle = Math.random() < 0.5 ? '#ffb02e' : '#ff6a1f';
        poly([ex + 0.01, 2.65, ex + 0.11, 2.65, ex + 0.06 + (Math.random() - 0.5) * 0.08, 2.84 + Math.random() * 0.18]);
      }
    }

    // Sürücü (dragster kasklı yarışçı, diğerleri şapkalı çiftçi)
    const driver = () => {
      ctx.fillStyle = body === 'dragster' ? '#c8361f' : '#2b5fa8'; rr(-0.3, 1.82, 0.46, 0.5, 0.12);
      if (body === 'dragster') {
        ctx.fillStyle = '#f4f4f4'; circ(-0.04, 2.45, 0.16);
        ctx.fillStyle = '#182436'; rr(-0.02, 2.41, 0.16, 0.09, 0.03);
      } else {
        ctx.fillStyle = '#f2c79b'; circ(-0.05, 2.44, 0.13);
        ctx.fillStyle = '#ffc53d'; poly([-0.2, 2.5, 0.08, 2.5, 0.22, 2.47, 0.22, 2.53, 0.08, 2.6, -0.18, 2.62]);
      }
      ctx.strokeStyle = body === 'dragster' ? '#c8361f' : '#f2c79b'; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(0.05, 2.18); ctx.lineTo(0.32, 2.17); ctx.stroke();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(0.42, 1.95); ctx.lineTo(0.33, 2.2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0.33, 2.2, 0.05, 0.14, -0.5, 0, Math.PI * 2); ctx.stroke();
    };

    // ---------- KABİN / TENTE / ROLL-CAGE ----------
    if (body === 'dragster') {
      // Titan 230: Açık yarış roll-cage boru kafes!
      ctx.fillStyle = lo; poly([-0.68, 1.15, 0.78, 1.15, 0.78, 1.66, -0.68, 1.66]);
      ctx.fillStyle = c('#222'); rr(-0.42, 1.66, 0.48, 0.14, 0.04); rr(-0.5, 1.66, 0.1, 0.58, 0.04);
      if (!isGhost) driver();
      ctx.strokeStyle = c('#e6edf5'); ctx.lineWidth = 0.085;
      ctx.beginPath();
      ctx.moveTo(-0.68, 1.6); ctx.lineTo(-0.62, 2.78); ctx.lineTo(0.48, 2.78); ctx.lineTo(0.76, 1.62);
      ctx.moveTo(-0.62, 2.78); ctx.lineTo(0.28, 1.64);
      ctx.stroke();
    } else if (body === 'canopy') {
      // Çiftçi 50: Açık gövde + 4 direkli güneşlik tente!
      ctx.fillStyle = lo; poly([-0.7, 1.15, 0.8, 1.15, 0.8, 1.72, -0.7, 1.72]);
      ctx.fillStyle = c('#222'); rr(-0.42, 1.72, 0.5, 0.12, 0.04); rr(-0.5, 1.72, 0.1, 0.55, 0.04);
      ctx.strokeStyle = c('#222'); ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(0.78, 1.65); ctx.lineTo(0.42, 1.95); ctx.stroke();
      if (!isGhost) driver();
      ctx.fillStyle = c('#3a3a3a');
      ctx.fillRect(-0.7, 1.55, 0.07, 1.25); ctx.fillRect(0.62, 1.55, 0.07, 1.25);
      // tente çatısı (krem-beyaz)
      ctx.fillStyle = c('#fff3dc'); rr(-0.92, 2.76, 1.82, 0.14, 0.05);
      ctx.fillStyle = paint; ctx.fillRect(-0.9, 2.76, 1.78, 0.05);
    } else if (!T.cab) {
      // Tosun 35: Açık klasik kasa + arka devrilme demiri
      ctx.fillStyle = lo; poly([-0.7, 1.15, 0.8, 1.15, 0.8, 1.72, -0.7, 1.72]);
      ctx.fillStyle = c('#222'); rr(-0.42, 1.72, 0.5, 0.12, 0.04); rr(-0.5, 1.72, 0.1, 0.55, 0.04);
      ctx.strokeStyle = c('#222'); ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(0.78, 1.65); ctx.lineTo(0.42, 1.95); ctx.stroke();
      if (!isGhost) driver();
      ctx.fillStyle = black;
      ctx.fillRect(-0.74, 1.4, 0.1, 1.42); ctx.fillRect(-0.74, 2.72, 0.5, 0.1);
      ctx.fillStyle = c('#ffc53d'); ctx.fillRect(-0.74, 2.2, 0.1, 0.06);
    } else {
      // Kabinli modeller (spor eğimli vs klasik dik cam)
      const sporty = body === 'sloped' || body === 'racer' || body === 'tracked' || body === 'legend';
      const cabTop = sporty ? 2.74 : 2.82;
      ctx.fillStyle = lo; poly([-0.7, 1.15, 0.8, 1.15, 0.8, 1.9, -0.7, 1.9]);
      if (!isGhost) {
        driver();
        const gl = ctx.createLinearGradient(-0.6, cabTop, 0.7, 1.9);
        gl.addColorStop(0, sporty ? 'rgba(90,145,185,.65)' : 'rgba(200,235,255,.55)');
        gl.addColorStop(1, sporty ? 'rgba(35,65,95,.55)' : 'rgba(120,170,200,.35)');
        ctx.fillStyle = gl; poly([-0.62, 1.9, 0.74, 1.9, sporty ? 0.52 : 0.63, cabTop, -0.62, cabTop]);
        ctx.fillStyle = 'rgba(255,255,255,.32)'; poly([0.16, cabTop, 0.34, cabTop, 0.0, 1.9, -0.18, 1.9]);
      }
      ctx.fillStyle = black;
      poly([-0.72, 1.88, -0.6, 1.88, -0.6, cabTop + 0.04, -0.72, cabTop + 0.04]);
      poly([0.7, 1.88, 0.82, 1.88, sporty ? 0.59 : 0.7, cabTop + 0.04, sporty ? 0.48 : 0.59, cabTop + 0.04]);
      ctx.fillRect(-0.72, 1.86, 1.54, 0.05);
      if (!isGhost) { ctx.fillRect(0.02, 1.9, 0.04, cabTop - 1.9); ctx.fillStyle = '#999'; ctx.fillRect(-0.05, 2.05, 0.06, 0.03); }
      // tavan
      ctx.fillStyle = body === 'longnose' || body === 'racer' ? black : hi;
      rr(-0.85, cabTop, 1.72, 0.17, 0.06);
      if (!isGhost) { ctx.fillStyle = body === 'legend' ? '#ffe570' : '#f4ead2'; rr(-0.8, cabTop + 0.11, 1.58, 0.06, 0.03); }

      // Arka yarış kanadı (spoiler: Yıldırım 150 & Altın Efsane 500)
      if (T.spoiler) {
        ctx.fillStyle = black;
        ctx.fillRect(-0.84, cabTop + 0.12, 0.08, 0.24);
        ctx.fillStyle = body === 'legend' ? c('#ffc53d') : paint;
        poly([-1.2, cabTop + 0.44, -0.58, cabTop + 0.3, -0.58, cabTop + 0.22, -1.2, cabTop + 0.32]);
      }

      // Kral tacı amblemi (Altın Efsane 500)
      if (!isGhost && body === 'legend') {
        ctx.fillStyle = '#ffe55c';
        poly([-0.24, cabTop + 0.18, 0.24, cabTop + 0.18, 0.28, cabTop + 0.44, 0.12, cabTop + 0.32, 0.0, cabTop + 0.48, -0.12, cabTop + 0.32, -0.28, cabTop + 0.44]);
      }

      // Tepe lambası / LED bar
      const blink = !isGhost && run && run.state === 'run' && Math.sin(performance.now() / 110) > 0;
      if (body === 'tracked' || body === 'monster') {
        ctx.fillStyle = c('#222'); rr(0.15, cabTop + 0.17, 0.52, 0.1, 0.03);
        ctx.fillStyle = c('#e8f7ff'); ctx.fillRect(0.2, cabTop + 0.19, 0.42, 0.06);
      } else {
        ctx.fillStyle = c(blink ? '#ffb02e' : '#c97a12'); ctx.beginPath(); ctx.arc(-0.5, cabTop + 0.18, 0.08, 0, Math.PI); ctx.fill();
        if (blink) { ctx.fillStyle = 'rgba(255,176,46,.35)'; circ(-0.5, cabTop + 0.22, 0.2); }
      }
      ctx.fillStyle = black; ctx.fillRect(0.76, 2.52, 0.2, 0.03); ctx.fillRect(0.93, 2.38, 0.06, 0.2);
      if (!isGhost) { ctx.fillStyle = '#f4ead2'; ctx.fillRect(0.45, cabTop + 0.04, 0.22, 0.06); }
    }

    // Çeki demiri
    ctx.strokeStyle = steel; ctx.lineWidth = 0.08;
    ctx.beginPath(); ctx.moveTo(-0.35, 1.0); ctx.lineTo(-0.95, 0.7); ctx.moveTo(-0.3, 0.55); ctx.lineTo(-0.95, 0.62); ctx.stroke();
    ctx.fillStyle = c('#2a2a2a'); ctx.fillRect(-1.1, 0.46, 0.85, 0.12);
    ctx.fillStyle = c('#777'); circ(HITCH.x, HITCH.y, 0.05);

    // Ön ağırlık çantaları
    const fw = isGhost ? 3 : save.lv.agirlik;
    ctx.fillStyle = steel; ctx.fillRect(noseX + 0.02, 0.72, 0.1, 0.4);
    for (let i = 0; i < fw; i++) {
      const wx = noseX + 0.11 + i * 0.11;
      ctx.fillStyle = c(i % 2 ? '#3d3d3d' : '#474747'); rr(wx, 0.66, 0.1, 0.48, 0.025);
      ctx.fillStyle = c('#2a2a2a'); ctx.fillRect(wx + 0.02, 1.14, 0.06, 0.06);
    }
    ctx.restore(); // titreşim sonu

    // Arka teker VEYA Tank Paleti!
    if (T.tracked) {
      drawCrawlerTrack(0, rrR, wheelA, isGhost, c);
    } else {
      if (T.duals && !isGhost) {
        ctx.save(); ctx.translate(0.16, 0.02); wheel(0, rrR, rrR, wheelA + 0.2, isGhost, true, c);
        ctx.fillStyle = 'rgba(0,0,0,.35)'; circ(0, rrR, rrR); ctx.restore();
      }
      wheel(0, rrR, rrR, wheelA, isGhost, true, c);
    }
    wheel(wb, frR, frR, frontA, isGhost, frR > 0.6, c);

    // Çamurluklar (teker çapına tam uyumlu)
    if (!T.tracked) {
      ctx.fillStyle = paint;
      ctx.beginPath(); ctx.arc(0, rrR, rrR + 0.21, 0.12, Math.PI - 0.05); ctx.arc(0, rrR, rrR + 0.12, Math.PI - 0.05, 0.12, true); ctx.closePath(); ctx.fill();
      ctx.fillStyle = lo;
      ctx.beginPath(); ctx.arc(0, rrR, rrR + 0.14, 0.12, Math.PI - 0.05); ctx.arc(0, rrR, rrR + 0.12, Math.PI - 0.05, 0.12, true); ctx.closePath(); ctx.fill();
      if (!isGhost) {
        ctx.fillStyle = '#ff9a2e'; ctx.fillRect(rrR + 0.1, rrR + 0.22, 0.08, 0.1);
        ctx.fillStyle = '#1e1e1e'; ctx.fillRect(-rrR - 0.22, 0.35, 0.06, 0.55);
      }
    } else {
      // Palet üstü zırhlı çamurluk
      ctx.fillStyle = paint; poly([-1.15, 1.38, 1.15, 1.38, 0.95, 1.54, -0.95, 1.54]);
    }
    if (body !== 'dragster') {
      ctx.fillStyle = paint;
      ctx.beginPath(); ctx.arc(wb, frR, frR + 0.11, 0.35, Math.PI - 0.6); ctx.arc(wb, frR, frR + 0.05, Math.PI - 0.6, 0.35, true); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    return { hx, hy };
  }

  // ---------- Blender traktörleri (tools/blender) ----------
  // Gövde fabrika renginde tek resim; özel boya ve jant için K (yansıma) + D (boya çarpanı) resimlerinden renk hesaplanır.
  const TS = window.TR_SPRITES || {};
  const IMG = {};
  const RIM_TINT = { altin: '#f0b422', krom: '#eef2f5', kirmizi: '#c4200f', siyah: '#1c1d1f' };
  function img(n) {
    let im = IMG[n];
    if (!im) {
      im = IMG[n] = new Image();
      im.onload = () => { im.ok = true; if (mode === 'garage') { clearTimeout(img.t); img.t = setTimeout(() => { try { drawPreview(); } catch (e) {} }, 30); } };
      im.src = `tr/${n}.webp`;
    }
    return im.ok ? im : null;
  }
  const s2l = (v) => (v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92);
  const DEC = new Float32Array(256).map((_, i) => (i / 255) * (i / 255) * 1.6);
  const TONE = new Uint8ClampedArray(4096).map((_, i) => {
    const x = (i / 4095) * 3.2 * 1.12, a = 0.62;
    const y = x < a ? x : a + (1 - a) * (1 - Math.exp(-(x - a) / (1 - a)));
    const e = y > 0.0031308 ? 1.055 * Math.pow(y, 1 / 2.4) - 0.055 : y * 12.92;
    return 255 * (e - 0.045 * Math.sin(2 * Math.PI * e));
  });
  const TINT = new Map();
  function tinted(n, hex) {
    const key = n + hex;
    if (TINT.has(key)) { const v = TINT.get(key); TINT.delete(key); TINT.set(key, v); return v; }
    const k = img(n + '_k'), d = img(n + '_d');
    if (!k || !d) return null;
    const w = k.width, h = k.height, px = (im) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return [c, g, g.getImageData(0, 0, w, h)];
    };
    let out = null;
    try {
      const [c, g, A] = px(k), B = px(d)[2], a = A.data, b = B.data;
      const r = [1, 3, 5].map((i) => s2l(parseInt(hex.slice(i, i + 2), 16) / 255)), Q = 4095 / 3.2;
      for (let i = 0; i < a.length; i += 4) {
        if (!a[i + 3]) continue;
        for (let j = 0; j < 3; j++) a[i + j] = TONE[Math.min(4095, ((DEC[a[i + j]] + DEC[b[i + j]] * r[j]) * Q) | 0)];
      }
      g.putImageData(A, 0, 0); out = c;
    } catch (e) {
      // piksel okunamayan ortam (ör. file://): yaklaşık renklendirme
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      g.drawImage(d, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25; g.drawImage(d, 0, 0); g.globalAlpha = 1;
      g.globalCompositeOperation = 'multiply'; g.fillStyle = hex; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter'; g.drawImage(k, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(k, 0, 0); out = c;
    }
    TINT.set(key, out);
    if (TINT.size > 10) TINT.delete(TINT.keys().next().value);
    return out;
  }
  const DARK = {};
  function darkFrame(key, src, w, h) {
    // uzaktaki teker: koyulaştırılmış tek kare
    if (!DARK[key]) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      g.drawImage(src, 0, 0, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,7,6,.66)'; g.fillRect(0, 0, w, h);
      DARK[key] = c;
    }
    return DARK[key];
  }
  function sprReady(k) {
    const m = TS.tractors && TS.tractors[k];
    if (!m) return false;
    const a = img(k), b = m.tracked ? tinted('palet', m.color) : img('lastik_' + m.tires[0]), c = img('lastik_' + m.tires[1]), d = tinted('jant_' + m.rim, m.rimcol);
    return !!(a && b && c && d);
  }
  // egzoz dumanı modellerdeki boru uçlarından çıksın
  TRACTORS.forEach((T) => {
    const m = T.spr && TS.tractors && TS.tractors[T.spr];
    if (!m) return;
    T.exs = m.ex.map((p) => [(p[0] - m.origin[0]) / m.ppm, (m.origin[1] - p[1]) / m.ppm]);
    T.ex = T.exs[0]; T.rimCol = m.rimcol;
  });
  // çıkartma boyutu: bayraklar 3:2, alev geniş, diğerleri kare
  function stickerSize(id, h) {
    if (id === 'alev') return [h * 2.4, h];
    if (id === 'simsek') return [h * 1.9, h];
    if (['tr', 'sk', 'sl', 'sb', 'bm', 'yb', 'dama'].includes(id)) return [h * 1.5, h];
    return [h, h];
  }
  // (0,0) sol üst köşe, y aşağı. D=-1 ise ayna görüntüsü düzeltilir
  function drawSticker(c, id, w, h, D, flat) {
    c.save();
    if (D === -1) { c.translate(w, 0); c.scale(-1, 1); }
    const R = Math.min(w, h) * 0.12;
    const rrect = (x, y, ww, hh, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + ww, y, x + ww, y + hh, r); c.arcTo(x + ww, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + ww, y, r); c.closePath(); };
    const stripes = (a, b) => {
      rrect(0, 0, w, h, R); c.save(); c.clip();
      c.fillStyle = a; c.fillRect(0, 0, w, h);
      c.fillStyle = b; c.beginPath(); c.moveTo(w * 0.5, 0); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(w * 0.5, h); c.fill();
      if (!flat) c.fillStyle = 'rgba(255,255,255,.18)', c.fillRect(0, 0, w, h * 0.18);
      c.restore(); if (!flat) { c.lineWidth = Math.max(1, h * 0.06); c.strokeStyle = 'rgba(255,255,255,.9)'; rrect(0, 0, w, h, R); c.stroke(); }
    };
    const star = (cx, cy, ro, ri, n, rot) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + (Math.PI * i) / n; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); c.fill(); };
    if (id === 'tr') {
      rrect(0, 0, w, h, R); c.fillStyle = '#e30a17'; c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(w * 0.375, h * 0.5, h * 0.25, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e30a17'; c.beginPath(); c.arc(w * 0.415, h * 0.5, h * 0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; star(w * 0.565, h * 0.5, h * 0.125, h * 0.05, 5, -Math.PI);
      if (!flat) { c.lineWidth = Math.max(1, h * 0.05); c.strokeStyle = 'rgba(255,255,255,.85)'; rrect(0, 0, w, h, R); c.stroke(); }
    } else if (id === 'sk') stripes('#ffcc00', '#c8102e');
    else if (id === 'sl') stripes('#ffd400', '#0b2a6f');
    else if (id === 'sb') stripes('#111111', '#f5f5f5');
    else if (id === 'bm') stripes('#7b1b2e', '#3c8fd6');
    else if (id === 'yb') stripes('#0f8a3c', '#f5f5f5');
    else if (id === 'dama') {
      rrect(0, 0, w, h, R); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
      const n = 4, s = h / n; for (let i = 0; i < Math.ceil(w / s); i++) for (let j = 0; j < n; j++) if ((i + j) % 2) c.fillRect(i * s, j * s, s, s);
      c.restore();
    } else if (id === 'alev') {
      // önden arkaya yalayan alev (sağ uç önde)
      const g = c.createLinearGradient(w, 0, 0, 0); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.3, '#ffb000'); g.addColorStop(0.7, '#ff4d00'); g.addColorStop(1, '#c41000');
      c.fillStyle = g; c.beginPath(); c.moveTo(w, h * 0.55);
      const tips = [[0.82, 0.05], [0.7, 0.35], [0.55, 0.0], [0.45, 0.32], [0.28, 0.08], [0.18, 0.4], [0.0, 0.3], [0.12, 0.62], [0.0, 0.85], [0.3, 0.78], [0.5, 1.0], [0.62, 0.74], [0.8, 0.95]];
      let px = w, py = h * 0.55;
      for (const [tx, ty] of tips) { const x = tx * w, y = ty * h; c.quadraticCurveTo((px + x) / 2, (py + y) / 2 + (ty < 0.5 ? h * 0.12 : -h * 0.12), x, y); px = x; py = y; }
      c.quadraticCurveTo(w * 0.95, h * 0.8, w, h * 0.55); c.fill();
      c.strokeStyle = 'rgba(120,10,0,.55)'; c.lineWidth = Math.max(1, h * 0.04); c.stroke();
    } else if (id === 'simsek') {
      c.fillStyle = '#ffd60a'; c.strokeStyle = '#1b1b1b'; c.lineWidth = Math.max(1, h * 0.07); c.lineJoin = 'round';
      c.beginPath(); c.moveTo(0, h * 0.55); c.lineTo(w * 0.5, h * 0.05); c.lineTo(w * 0.42, h * 0.42); c.lineTo(w, h * 0.4); c.lineTo(w * 0.46, h * 0.98); c.lineTo(w * 0.55, h * 0.6); c.closePath(); c.fill(); c.stroke();
    } else if (id === 'yildiz') {
      c.fillStyle = '#1b1b1b'; star(w / 2, h / 2 + h * 0.03, h * 0.52, h * 0.24, 5, -Math.PI / 2);
      c.fillStyle = '#ffd60a'; star(w / 2, h / 2 + h * 0.03, h * 0.44, h * 0.19, 5, -Math.PI / 2);
    } else if (id === 'no1') {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.43, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffd60a'; c.font = `900 ${Math.round(h * 0.62)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1', w / 2, h / 2 + h * 0.04);
    }
    c.restore();
  }
  // ---- Boyaya işlenmiş çıkartma ve isim ----
  // Sprite'lar "k + d × boya" diye ayrık: k = boyadan bağımsız ışık/parlama, d = boyanın aldığı ışık.
  // Çıkartma ve yeni isim boyanın yerine geçen renk olarak hesaplanır: gölge, parlama, panel çizgisi
  // ve kirlilik aynen üstünden geçer, boyanın bittiği yerde çıkartma da biter.
  const STK = window.TR_STK || {};
  const RAW = new Map(), BAKE = new Map();
  function rawKD(n) {
    if (RAW.has(n)) return RAW.get(n);
    const k = img(n + '_k'), d = img(n + '_d');
    if (!k || !d) return null;
    let v = null;
    try {
      const w = k.width, h = k.height, rd = (im) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, w, h).data; };
      v = { w, h, k: rd(k), d: rd(d) };
    } catch (e) { v = null; }
    RAW.set(n, v); return v;
  }
  const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function stkPlace(spr, slot, id) {
    const S = STK[spr] && STK[spr].yer && STK[spr].yer[slot];
    if (!S) return null;
    const [w1, h1] = stickerSize(id, 1), A = w1 / h1;
    const key = A > 2.1 ? '2.4' : A > 1.7 ? '1.9' : A > 1.2 ? '1.5' : '1';
    return S[key] || S['1'] || null;
  }
  function bakedBody(trI, T, m, hex, D) {
    const sk = (save.stickers && save.stickers[trI]) || {}, nm = (save.trNames && save.trNames[trI]) || '';
    const list = SLOTS.map((so) => [so.id, sk[so.id]]).filter(([, id]) => id && id !== 'yok');
    if (!list.length && !nm) return null;
    const key = [T.spr, hex, D, nm, list.map((x) => x.join(':')).join(',')].join('|');
    if (BAKE.has(key)) { const v = BAKE.get(key); BAKE.delete(key); BAKE.set(key, v); return v; }
    const R = rawKD(T.spr);
    if (!R) return null;
    const { w, h } = R, kk = new Uint8ClampedArray(R.k), dd = new Uint8ClampedArray(R.d);
    const L = STK[T.spr];
    // çıkartma katmanı (renk + örtme), sprite pikselinde
    const lay = document.createElement('canvas'); lay.width = w; lay.height = h;
    const g = lay.getContext('2d');
    for (const [slot, id] of list) {
      const pl = stkPlace(T.spr, slot, id); if (!pl) continue;
      const [cx, cy, hh, ang] = pl, [sw, sh] = stickerSize(id, hh);
      g.save(); g.translate(cx, cy); g.rotate(ang); g.translate(-sw / 2, -sh / 2); drawSticker(g, id, sw, sh, D, true); g.restore();
    }
    // yeni isim: eski model adını sil, aynı renk ve ışıkta yenisini yaz
    let tm = null;
    if (nm && L && L.lb) {
      const [x0, y0, x1, y1] = L.lb, X0 = Math.max(0, x0 - 3), X1 = Math.min(w - 1, x1 + 3), Y0 = Math.max(1, y0 - 3), Y1 = Math.min(h - 2, y1 + 3);
      for (let x = X0; x <= X1; x++) {
        const ia = ((Y0 - 1) * w + x) * 4, ib = ((Y1 + 1) * w + x) * 4;
        for (let y = Y0; y <= Y1; y++) {
          const t = (y - Y0 + 1) / (Y1 - Y0 + 2), i = (y * w + x) * 4;
          for (let j = 0; j < 3; j++) { kk[i + j] = R.k[ia + j] * (1 - t) + R.k[ib + j] * t; dd[i + j] = R.d[ia + j] * (1 - t) + R.d[ib + j] * t; }
        }
      }
      const txt = nm.toLocaleUpperCase('tr-TR'), cap = y1 - y0 + 1, bw = x1 - x0 + 1;
      const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const t2 = tc.getContext('2d');
      let fs = Math.round(cap / 0.72); t2.font = `italic 900 ${fs}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
      const maxW = bw * 1.45; let tw = t2.measureText(txt).width;
      if (tw > maxW) { fs = Math.max(8, Math.floor(fs * maxW / tw)); t2.font = `italic 900 ${fs}px system-ui, -apple-system, 'Segoe UI', sans-serif`; tw = t2.measureText(txt).width; }
      const cxT = Math.max(tw / 2 + 4, Math.min(w - tw / 2 - 4, (x0 + x1) / 2));
      t2.textAlign = 'center'; t2.textBaseline = 'alphabetic'; t2.fillStyle = '#fff';
      t2.save(); t2.translate(cxT, y1 + 1 - (cap - fs * 0.72) / 2); if (D === -1) t2.scale(-1, 1); t2.fillText(txt, 0, 0); t2.restore();
      tm = t2.getImageData(0, 0, w, h).data;
      const kt = L.kt, dt = L.dt;
      for (let i = 0; i < tm.length; i += 4) {
        const a = tm[i + 3] / 255; if (!a) continue;
        for (let j = 0; j < 3; j++) { kk[i + j] = kk[i + j] * (1 - a) + kt[j] * a; dd[i + j] = dd[i + j] * (1 - a) + dt[j] * a; }
      }
    }
    const S = g.getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const og = out.getContext('2d'), O = og.createImageData(w, h), o = O.data;
    const r = [1, 3, 5].map((i) => s2l(parseInt(hex.slice(i, i + 2), 16) / 255)), Q = 4095 / 3.2;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const al = R.k[i + 3]; if (!al) continue;
      let a = S[i + 3] / 255;
      if (a) {
        // vinil dokusu: ince çizik ve aşınma noktaları, kenarda biraz daha fazla
        const n1 = hash2(x, y), n2 = hash2(x >> 2, y >> 2);
        if (n1 > 0.996 || (n2 > 0.985 && n1 > 0.8)) a *= 0.55;
        a *= 0.97;
      }
      for (let j = 0; j < 3; j++) {
        const alb = a ? DEC[S[i + j]] / 1.6 * a + r[j] * (1 - a) : r[j];
        let lin = DEC[kk[i + j]] + DEC[dd[i + j]] * alb;
        if (a) lin += DEC[dd[i + j]] * 0.035 * a; // vinilin hafif parlaklığı
        o[i + j] = TONE[Math.min(4095, (lin * Q) | 0)];
      }
      o[i + 3] = al;
    }
    og.putImageData(O, 0, 0);
    BAKE.set(key, out);
    if (BAKE.size > 14) BAKE.delete(BAKE.keys().next().value);
    return out;
  }
  function drawSprRig(T, trI, isGhost, thr, nitroOn, pitch, D, rrR, frR, wb) {
    const m = TS.tractors[T.spr], P = m.ppm, O = m.origin;
    const col = drawPaint || (isGhost ? null : (PAINTS.find((p) => p.id === paintIdFor(trI)) || {}).col);
    const own = !isGhost && save.trs.includes(trI);
    const body = (own && bakedBody(trI, T, m, col || m.color, D)) || (col && tinted(T.spr, col)) || img(T.spr);
    const rimCol = !isGhost && RIM_TINT[save.rim] && save.trs.includes(trI) ? RIM_TINT[save.rim] : m.rimcol;
    const rimImg = tinted('jant_' + m.rim, rimCol) || tinted('jant_' + m.rim, m.rimcol);
    const vib = isGhost ? 0 : Math.sin(performance.now() * 0.11) * 0.012 * (0.25 + thr + (nitroOn ? 0.5 : 0));
    // yere düşen yumuşak gölge
    if (!isGhost) {
      const R = wb * 0.5 + 1.45, gr = ctx.createRadialGradient(wb * 0.45, 0, 0.1, wb * 0.45, 0, R);
      gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(0.7, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.rotate(-(pitch || 0)); ctx.globalAlpha *= Math.max(0, 1 - (pitch || 0) * 0.8); ctx.scale(1, 0.12); ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(wb * 0.45, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.save();
    if (isGhost) ctx.globalAlpha *= 0.4;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.scale(1 / P, -1 / P);
    ctx.translate(-O[0], -O[1]);
    const frame = (W, ang, fwd) => {
      const per = (2 * Math.PI) / W.lugs, f = (((ang % per) + per) % per) / per, i = Math.floor(f * W.frames) % W.frames;
      return fwd ? i : (W.frames - i) % W.frames;
    };
    const mud = isGhost ? 0 : mudCoat;
    const wheelS = (kind, r, ang, x, y, shadow) => {
      const W = TS.tires[kind], J = TS.rims[m.rim], q = (r * P) / W.r, s = W.size * q, sj = J.size * q;
      ctx.drawImage(img('lastik_' + kind), frame(W, ang) * W.size, 0, W.size, W.size, x - s / 2, y - s / 2, s, s);
      if (rimImg) ctx.drawImage(rimImg, frame(J, ang) * J.size, 0, J.size, J.size, x - sj / 2, y - sj / 2, sj, sj);
      if (isGhost) return;
      const rp = r * P * 0.985;
      const sh = ctx.createLinearGradient(0, y - rp, 0, y + rp);
      sh.addColorStop(0, `rgba(0,0,0,${shadow})`); sh.addColorStop(0.42, 'rgba(0,0,0,0)');
      if (mud > 0.02) { sh.addColorStop(0.5, 'rgba(98,64,34,0)'); sh.addColorStop(1, `rgba(98,64,34,${Math.min(0.72, mud * 0.8)})`); }
      ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(x, y, rp, 0, Math.PI * 2); ctx.fill();
    };
    const far = (kind, r, ang, x, y) => {
      const W = TS.tires[kind], q = (r * P) / W.r, s = W.size * q;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.drawImage(darkFrame(kind, img('lastik_' + kind), W.size, W.size), -s / 2, -s / 2, s, s); ctx.restore();
    };
    const ra = wheelA * (RR / rrR), fa = frontA * (FR / frR), [t0, t1] = m.tires, up = 0.1 * P;
    const trk = m.tracked ? tinted('palet', col || m.color) || tinted('palet', m.color) : null, TW = m.tracked ? TS.tires.palet : null;
    if (!isGhost) {
      if (trk) ctx.drawImage(darkFrame('palet', trk, TW.size, TW.h), m.rear[0] - TW.c[0], m.rear[1] - TW.c[1] - up);
      else far(t0, m.RR, ra + 0.2, m.rear[0], m.rear[1] - up);
      far(t1, m.FR, fa + 0.2, m.front[0], m.front[1] - up);
    }
    ctx.drawImage(body, 0, -vib * P);
    // ön ağırlıklar: yükseltme seviyesi kadar plaka
    const wi = img('agirlik');
    if (wi && !isGhost) for (let i = 0; i < Math.min(5, save.lv.agirlik); i++) ctx.drawImage(wi, m.nose[0] + (i * 0.105 - 0.09) * P, m.nose[1] - (0.36 + vib) * P);
    if (trk) ctx.drawImage(trk, frame(TW, ra, true) * TW.size, 0, TW.size, TW.h, m.rear[0] - TW.c[0], m.rear[1] - TW.c[1], TW.size, TW.h);
    else {
      if (m.duals && !isGhost) far(t0, m.RR, ra + 0.35, m.rear[0] + 0.05 * P, m.rear[1] - 0.035 * P);
      wheelS(t0, m.RR, ra, m.rear[0], m.rear[1], 0.5);
    }
    wheelS(t1, m.FR, fa, m.front[0], m.front[1], 0.3);
    ctx.restore();
    if (isGhost) return;
    // plaka (tavan kenarında)
    if (D === 1 && save.plate && save.plate !== 'SGS') {
      const py = (T.cab ? 2.445 : T.body === 'dragster' ? 2.44 : 2.38) + vib, t = save.plate.slice(0, 8), w = 0.2 + t.length * 0.085;
      ctx.fillStyle = '#14161a'; rr(0.1 - w / 2 - 0.015, py - 0.015, w + 0.03, 0.17, 0.03);
      ctx.fillStyle = '#f6f6f2'; rr(0.1 - w / 2, py, w, 0.14, 0.02);
      ctx.fillStyle = '#1d4fa0'; ctx.fillRect(0.1 - w / 2, py, 0.05, 0.14);
      mtext(t, 0.125, py + 0.028, 0.12, '#15171b');
    }
    // turbo alevi ve gaz parlaması
    for (const [ex, ey0] of T.exs || []) {
      const ey = ey0 + vib;
      if (nitroOn) {
        ctx.fillStyle = '#38d9ff'; poly([ex - 0.07, ey, ex + 0.07, ey, ex + (Math.random() - 0.5) * 0.1, ey + 0.42 + Math.random() * 0.32]);
        ctx.fillStyle = '#fff'; poly([ex - 0.035, ey, ex + 0.035, ey, ex, ey + 0.22 + Math.random() * 0.16]);
      } else if (thr > 0.9 && Math.random() < 0.35) {
        ctx.fillStyle = Math.random() < 0.5 ? '#ffb02e' : '#ff6a1f'; poly([ex - 0.05, ey, ex + 0.05, ey, ex + (Math.random() - 0.5) * 0.08, ey + 0.16 + Math.random() * 0.18]);
      }
    }
    // tepe lambası
    if (m.beacon && run && run.state === 'run' && Math.sin(performance.now() / 110) > 0) {
      const bx = (m.beacon[0] - O[0]) / P, by = (O[1] - m.beacon[1]) / P + vib;
      ctx.fillStyle = 'rgba(255,170,40,.32)'; circ(bx, by, 0.24); ctx.fillStyle = 'rgba(255,214,120,.8)'; circ(bx, by, 0.07);
    }
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill();
  }

  function wheel(cx, cy, r, ang, isGhost, big, c) {
    if (isGhost) { ctx.fillStyle = c('#fff'); circ(cx, cy, r); return; }
    const n = big ? 24 : 16;
    ctx.fillStyle = '#151515';
    for (let i = 0; i < n; i++) {
      const a = -ang + (i / n) * Math.PI * 2;
      const w = (big ? 0.11 : 0.08) * (i % 2 ? 0.8 : 1.15);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      poly([r * 0.86, -w, r, -w * 0.7 + (i % 2 ? 0.03 : -0.03), r, w * 0.7 + (i % 2 ? 0.03 : -0.03), r * 0.86, w]);
      ctx.restore();
    }
    ctx.fillStyle = '#1f1f1f'; circ(cx, cy, r * 0.9);
    const sw = ctx.createRadialGradient(cx - r * 0.25, cy + r * 0.25, r * 0.2, cx, cy, r * 0.9);
    sw.addColorStop(0, '#3a3a3a'); sw.addColorStop(1, '#1a1a1a');
    ctx.fillStyle = sw; circ(cx, cy, r * 0.84);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = r * 0.03;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.76, 0, Math.PI * 2); ctx.stroke();
    if (mudCoat > 0.02) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = `rgba(92,58,28,${Math.min(0.85, mudCoat * 0.9)})`;
      ctx.fillRect(cx - r, cy - r, 2 * r, r * (0.6 + mudCoat * 0.6));
      ctx.fillStyle = `rgba(74,44,22,${Math.min(0.9, mudCoat)})`;
      for (let i = 0; i < 7; i++) {
        const a = -ang + i * 0.9;
        circ(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8, r * (0.08 + (i % 3) * 0.03) * (0.5 + mudCoat));
      }
      ctx.restore();
    }
    const rm = rimStyle();
    const rim = r * (big ? 0.56 : 0.6);
    ctx.fillStyle = rm.c1; circ(cx, cy, rim);
    ctx.fillStyle = rm.c2; circ(cx, cy, rim * 0.9);
    ctx.fillStyle = rm.c3; circ(cx, cy, rim * 0.62);
    ctx.fillStyle = rm.c4;
    for (let i = 0; i < 8; i++) {
      const a = -ang + (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * rim * 0.77, cy + Math.sin(a) * rim * 0.77, rim * 0.11, rim * 0.07, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#8a8a8a'; circ(cx, cy, rim * 0.34);
    ctx.fillStyle = '#555';
    for (let i = 0; i < 6; i++) { const a = -ang + (i / 6) * Math.PI * 2; circ(cx + Math.cos(a) * rim * 0.24, cy + Math.sin(a) * rim * 0.24, rim * 0.045); }
    ctx.fillStyle = '#3a3a3a'; circ(cx, cy, rim * 0.12);
    if (mudCoat > 0.3) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rim, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = `rgba(92,58,28,${(mudCoat - 0.3) * 0.8})`; ctx.fillRect(cx - rim, cy - rim, 2 * rim, rim * 0.7);
      ctx.restore();
    }
  }

  // ---------- 2 kişilik VS paylaşımlı kontroller ----------
  const VS_TIME = 60;
  const VS_COL = ['#c8361f', '#2f6fc0'];
  const VS_NAME = ['KIRMIZI', 'MAVİ'];
  let vs = null;
  let tug = null;
  const vsBtn = [$('gas1'), $('gas2')];
  const vsTBtn = [$('turbo1'), $('turbo2')];
  const vsCtrl = { hold: [false, false], turbo: [false, false] };
  const vsPad = (sH) => Math.min(162, Math.max(114, sH * 0.19));

  const vsOn = () => !!vs && (mode === 'vscount' || mode === 'vs' || (mode === 'result' && kind === 'vs'));
  const tugOn = () => !!tug && (mode === 'tugcount' || mode === 'tug' || mode === 'tuground' || (mode === 'result' && kind === 'tug'));

  function vsHold(i, on) {
    if (on && (paused || !(mode === 'vs' || mode === 'vscount' || mode === 'tug' || mode === 'tugcount'))) return;
    vsCtrl.hold[i] = on;
    vsBtn[i].classList.toggle('on', on);
    if (vs) vs.P[i].hold = on;
  }
  function vsTurbo(i, on) {
    if (on && (paused || !(mode === 'vs' || mode === 'vscount' || mode === 'tug' || mode === 'tugcount'))) return;
    vsCtrl.turbo[i] = on;
    vsTBtn[i].classList.toggle('on', on);
    if (vs) vs.P[i].turbo = on;
  }
  function vsRelease() {
    vsHold(0, false); vsHold(1, false);
    vsTurbo(0, false); vsTurbo(1, false);
  }
  vsBtn.forEach((b, i) => bindHold(b, (on) => vsHold(i, on)));
  vsTBtn.forEach((b, i) => bindHold(b, (on) => vsTurbo(i, on)));

  // ---------- 2 Kişilik Puan Yarışı ----------
  const vsPlayer = (i) => ({
    i, run: newRun(0), hold: false, turbo: false, score: 0, pulls: 0, best: 0, full: 0, wait: 0, msg: '', msgT: 0, acc: 0,
    wheelA: 0, frontA: 0, mudCoat: 0, flipA: 0, flipV: 0, parts: [], camX: -1, shake: 0, flash: 0,
  });
  function vsIn(p) { run = p.run; wheelA = p.wheelA; frontA = p.frontA; mudCoat = p.mudCoat; flipA = p.flipA; flipV = p.flipV; parts = p.parts; camX = p.camX; shake = p.shake; flash = p.flash; drawPaint = VS_COL[p.i]; }
  function vsOut(p) { p.run = run; p.wheelA = wheelA; p.frontA = frontA; p.mudCoat = mudCoat; p.flipA = flipA; p.flipV = flipV; p.parts = parts; p.camX = camX; p.shake = shake; p.flash = flash; drawPaint = null; }
  function vsQuit() {
    if (!vs) return;
    vsRelease(); vs = null; drawPaint = null;
    run = null; parts = []; mudCoat = 0; flipA = 0; flipV = 0; shake = 0; flash = 0;
  }

  function startVs() {
    vsQuit(); tugQuit();
    kind = 'vs'; rival = null; ghost = null; ghostCol = null; bonusGate = null;
    st = stats(save.lv, save.tr); load = LOADS[loadIdx]; curLoad = loadIdx;
    curWeather = WEATHERS[weatherIdx];
    vs = { t: VS_TIME, P: [vsPlayer(0), vsPlayer(1)], tick: 0, goT: 0 };
    run = null; parts = []; popups = []; resetGas(); resetTurbo();
    countT = 3; mode = 'vscount'; show('vshud');
    vsTBtn.forEach((b) => b.classList.remove('empty'));
    $('count').style.display = 'none'; blip(440);
  }

  function vsEndPull(p) {
    const s = run.state, d = run.x, full = s === 'full';
    let pts = Math.round(d * 10) + (full ? 250 : 0);
    if (s === 'flip' || s === 'blow') pts = Math.round(pts / 2);
    p.score += pts; p.pulls++; p.best = Math.max(p.best, d); if (full) p.full++;
    p.msg = { full: 'TAM ÇEKİŞ!', stop: 'Durdu', flip: 'Devrildi!', blow: 'Motor patladı!' }[s] + ' +' + pts;
    p.msgT = 1.8;
    if (s === 'blow') { boom(0.7, 0.5); shake = 0.8; flash = 1; buzz(120); const ex = exhaustPos(save.tr, run, 0); spawnBlowDebris(ex.x, ex.y - 0.4); }
    if (s === 'flip') { boom(0.4, 0.4); shake = 0.5; buzz(120); flipV = 1.5; flipA = 0; }
    if (full) { cheer(0.9, 0.18); blip(523, 0.12); setTimeout(() => blip(784, 0.2), 120); }
    p.wait = s === 'stop' ? 0.9 : 1.6;
  }

  function vsUpdate(dt) {
    if (mode === 'vscount') {
      const prev = Math.ceil(countT);
      countT -= dt;
      const c = Math.ceil(countT);
      if (c !== prev && c > 0) blip(440);
      if (countT <= 0) { blip(880, 0.25); vs.goT = 0.7; mode = 'vs'; }
      engineSound(true, vsCtrl.hold[0] || vsCtrl.hold[1] ? 0.5 : 0.1, 0, 0, false);
    }
    const live = mode === 'vs';
    if (live) {
      vs.t = Math.max(0, vs.t - dt);
      vs.goT = Math.max(0, vs.goT - dt);
      const sec = Math.ceil(vs.t);
      if (sec !== vs.tick) { vs.tick = sec; if (sec <= 5 && sec > 0) blip(660, 0.08); }
    }
    let eth = 0.1, ev = 0, es = 0, en = false;
    for (const p of vs.P) {
      vsIn(p);
      const effHold = vsCtrl.hold[p.i] || vsCtrl.turbo[p.i];
      const wantT = vsCtrl.turbo[p.i];
      if (live && run.state === 'run') {
        p.acc += dt;
        while (p.acc >= DT && run.state === 'run') { step(run, effHold, DT, st, load, { turbo: wantT, weather: curWeather, assist: 0.82 }); p.acc -= DT; }
        mudCoat = Math.min(1, mudCoat + (run.slip * 0.5 + run.v * 0.012) * dt);
        if (Math.random() < 0.2 + run.thr * 0.6) {
          const c = Math.round(200 - (0.25 + run.thr * 0.6) * 170);
          const ex = exhaustPos(save.tr, run, 0);
          if (run.nitroOn) puff(ex.x, ex.y, -0.6 - run.v * 0.5, 1.8, 0.15, 'rgba(70,210,255,', 0.6, 0.6);
          else puff(ex.x, ex.y, -0.4 - run.v * 0.5 + Math.random() * 0.4, 1.2 + Math.random() * 0.8, 0.12 + run.thr * 0.1, `rgba(${c},${c},${c},`, 1.4, 0.5 + run.thr * 0.6);
        }
        if (run.slip > 0.02 || run.v > 1.5) {
          const n = run.slip > 0.02 ? 2 : 1;
          for (let k = 0; k < n; k++) chunk(run.x - 0.6, 0.15, -2 - Math.random() * 3 - run.slip * 4, 2 + Math.random() * 3);
        }
        if (run.thr > eth) { eth = run.thr; ev = run.v; es = run.slip; }
        if (run.nitroOn) en = true;
        if (run.state !== 'run') vsEndPull(p);
      } else if (run.state !== 'run') {
        p.wait -= dt;
        if (run.state === 'flip') { flipV += 6 * dt; flipA = Math.min(Math.PI * 0.92 - run.pitch, flipA + flipV * dt); }
        if (run.state === 'blow' && Math.random() < 0.6) {
          const ex = exhaustPos(save.tr, run, flipA);
          puff(ex.x - 0.6, ex.y - 0.4, Math.random() - 0.5, 1 + Math.random(), 0.35, 'rgba(40,40,40,', 2.2, 1.2);
        }
        if (run.state === 'full' && Math.random() < 0.5) {
          const cols = ['#ffc53d', VS_COL[p.i], '#5fc85a', '#fff'];
          parts.push({ x: run.x + (Math.random() - 0.5) * 8, y: 6, vx: (Math.random() - 0.5) * 2, vy: -1, r: 0.09, col: cols[(Math.random() * 4) | 0], life: 2.5, max: 2.5, grow: 0, g: 1.5, conf: true });
        }
        if (live && p.wait <= 0) {
          run = newRun(0); p.acc = 0; flipA = flipV = 0; mudCoat = 0; camX = -1;
        }
      } else if (Math.random() < 0.08) {
        const ex = exhaustPos(save.tr, run, 0);
        puff(ex.x, ex.y, -0.2 + Math.random() * 0.2, 0.8 + Math.random() * 0.4, 0.1, 'rgba(120,120,120,', 1.6, 0.4);
      }
      vsTBtn[p.i].classList.toggle('empty', run.nitro < 1);
      if (p.msgT > 0) p.msgT -= dt;
      stepParts(dt);
      vsOut(p);
    }
    if (live) engineSound(true, eth, ev, es, en);
    if (live && vs.t <= 0) vsFinish();
  }

  function vsFinish() {
    vsRelease();
    for (const p of vs.P) {
      if (p.run.state === 'run') {
        const pts = Math.round(p.run.x * 10);
        p.score += pts; p.pulls++; p.best = Math.max(p.best, p.run.x);
        p.run.state = 'stop'; p.msg = 'Süre bitti +' + pts; p.msgT = 3;
      }
    }
    save.vsPlayed = (save.vsPlayed || 0) + 1;
    persist(); checkMissions({});
    mode = 'result'; engineSound(false, 0, 0, 0, false);
    cheer(1.2, 0.22);
    blip(523, 0.15); setTimeout(() => blip(659, 0.15), 150); setTimeout(() => blip(784, 0.35), 300); buzz([60, 60, 60]);
    const [a, b] = vs.P;
    const w = a.score === b.score ? -1 : a.score > b.score ? 0 : 1;
    lastShareText = `⚔️ Traktör Çekişme 2 Kişilik VS: Kırmızı ${fmt(a.score)} - ${fmt(b.score)} Mavi! (${w < 0 ? 'Berabere' : VS_NAME[w] + ' kazandı'})`;
    $('resTitle').textContent = w < 0 ? 'BERABERE! 🤝' : `${VS_NAME[w]} KAZANDI! 🏆`;
    $('resTitle').style.color = w < 0 ? '' : VS_COL[w];
    $('resDist').innerHTML = `<span style="color:${VS_COL[0]}">${fmt(a.score)}</span> - <span style="color:${VS_COL[1]}">${fmt(b.score)}</span>`;
    const line = (p) => `<b style="color:${VS_COL[p.i]}">${p.i ? '🔵 Mavi' : '🔴 Kırmızı'}</b>: ${p.pulls} çekiş, en iyisi ${p.best.toFixed(1)} m${p.full ? `, ${p.full} tam çekiş` : ''}`;
    $('resInfo').innerHTML = `${line(a)}<br>${line(b)}<br><small>${load.name} yük · ${VS_TIME} saniye. Turbo stratejisi kazandırır!</small>`;
    $('garBtn').style.display = 'none';
    show('result'); $('result').classList.add('vsres');
  }

  function drawVs(dt) {
    const sH = H, half = sH / 2;
    const pad = vsPad(sH);
    const L = Math.max(96, half - pad);
    ctx.fillStyle = '#3a2416'; ctx.fillRect(0, 0, W, sH);
    for (const p of vs.P) {
      ctx.save();
      if (p.i === 1) { ctx.translate(W, half); ctx.rotate(Math.PI); } else ctx.translate(0, half);
      const zg = ctx.createRadialGradient(W / 2, half, 10, W / 2, half, Math.max(W, half - L) * 0.8);
      zg.addColorStop(0, p.i ? '#2f5f9e' : '#8e2b18'); zg.addColorStop(1, p.i ? '#141f33' : '#2e120b');
      ctx.fillStyle = zg; ctx.fillRect(0, L, W, half - L);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      for (let k = -1; k < W / 28 + 1; k++) { ctx.beginPath(); ctx.moveTo(k * 28, half); ctx.lineTo(k * 28 + 14, L); ctx.lineTo(k * 28 + 22, L); ctx.lineTo(k * 28 + 8, half); ctx.fill(); }
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, L); ctx.clip();
      H = L; vsIn(p);
      try { draw(dt); laneHud(p, L); } finally { vsOut(p); H = sH; }
      ctx.restore();
      ctx.restore();
    }
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(0, half - 3, W, 6);
    ctx.fillStyle = '#ffc53d'; ctx.fillRect(0, half - 1, W, 2);
  }

  function laneHud(p, L) {
    const col = VS_COL[p.i];
    const padX = 60;
    ctx.textAlign = 'left'; ctx.font = '900 13.5px system-ui';
    const tag = `${VS_NAME[p.i]} · ${fmt(p.score)}`;
    const tw = ctx.measureText(tag).width + 14;
    ctx.fillStyle = '#2a1a12'; rr(padX - 2, 9, tw + 4, 26, 8);
    ctx.fillStyle = col; rr(padX, 7, tw, 26, 8);
    ctx.fillStyle = '#fff'; ctx.fillText(tag, padX + 7, 25);
    const bw = Math.min(96, W * 0.24), by = 40;
    ctx.fillStyle = '#2a1a12'; rr(padX, by, bw, 9, 4);
    const h = Math.min(100, run.heat) / 100;
    ctx.fillStyle = h > 0.8 ? '#e5301b' : h > 0.55 ? '#ffc53d' : '#5fc85a';
    if (h > 0.01) rr(padX + 2, by + 1.5, (bw - 4) * h, 6, 3);
    ctx.font = '900 9px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('ISI', padX + bw + 5, by + 8);
    const nby = by + 12;
    ctx.fillStyle = '#2a1a12'; rr(padX, nby, bw, 8, 4);
    const nf = Math.min(100, run.nitro) / 100;
    ctx.fillStyle = '#38d9ff';
    if (nf > 0.01) rr(padX + 2, nby + 1.5, (bw - 4) * nf, 5, 2.5);
    ctx.fillStyle = '#aef3ff'; ctx.fillText('NOS', padX + bw + 5, nby + 7);
    ctx.textAlign = 'right'; ctx.font = '900 19px system-ui';
    ctx.lineWidth = 4; ctx.strokeStyle = '#2a1a12';
    const dtx = run.x.toFixed(1) + ' m';
    ctx.strokeText(dtx, W - padX, 27); ctx.fillStyle = '#fff'; ctx.fillText(dtx, W - padX, 27);
    let msg = '', mcol = '#ffc53d';
    if (p.msgT > 0) { msg = p.msg; mcol = '#fff'; }
    else if (run.state === 'run' && mode === 'vs') msg = run.heat > 80 ? 'MOTOR KIZIYOR!' : run.pitch > 0.55 ? 'ŞAHA KALKIYOR!' : run.nitroOn ? '🔥 TURBO!' : '';
    if (msg) {
      ctx.textAlign = 'center'; ctx.font = `900 ${Math.round(Math.min(24, W / 14))}px system-ui`;
      ctx.lineWidth = 5; ctx.strokeText(msg, W / 2, L * 0.36);
      ctx.fillStyle = mcol; ctx.fillText(msg, W / 2, L * 0.36);
    }
    const sec = mode === 'vscount' ? VS_TIME : Math.ceil(vs.t);
    ctx.textAlign = 'center'; ctx.font = '900 24px system-ui'; ctx.lineWidth = 5;
    ctx.strokeText(sec, W / 2, 30); ctx.fillStyle = sec <= 10 && mode === 'vs' ? '#ffc53d' : '#fff'; ctx.fillText(sec, W / 2, 30);
    let big = '';
    if (mode === 'vscount') big = String(Math.max(1, Math.ceil(countT)));
    else if (mode === 'vs' && vs.goT > 0) big = 'ÇEK!';
    if (big) {
      ctx.font = `900 ${Math.round(Math.min(90, L * 0.32))}px system-ui`; ctx.lineWidth = 8;
      ctx.strokeText(big, W / 2, L * 0.62); ctx.fillStyle = '#fff'; ctx.fillText(big, W / 2, L * 0.62);
    }
    if (mode === 'result') {
      const o = vs.P[1 - p.i];
      const t = p.score === o.score ? 'BERABERE! 🤝' : p.score > o.score ? 'KAZANDIN! 🏆' : 'KAYBETTİN';
      ctx.fillStyle = 'rgba(42,26,18,.55)'; ctx.fillRect(0, 0, W, L);
      ctx.font = `900 ${Math.round(Math.min(38, W / 10))}px system-ui`; ctx.lineWidth = 6;
      ctx.strokeText(t, W / 2, L * 0.42); ctx.fillStyle = p.score >= o.score ? '#ffc53d' : '#fff'; ctx.fillText(t, W / 2, L * 0.42);
      ctx.font = '900 20px system-ui';
      const sc = `Sen ${fmt(p.score)} · Rakip ${fmt(o.score)}`;
      ctx.strokeText(sc, W / 2, L * 0.42 + 32); ctx.fillStyle = '#fff'; ctx.fillText(sc, W / 2, L * 0.42 + 32);
    }
    ctx.textAlign = 'left';
  }

  // ---------- 2 Kişilik KAFA KAFAYA HALAT ÇEKİŞME ----------
  const TUG_SPAN = 3.2;
  function tugQuit() {
    if (!tug) return;
    vsRelease(); tug = null; drawPaint = null;
    parts = []; shake = 0; flash = 0;
  }
  function resetTugRound() {
    tug.sim = newTug();
    tug.acc = 0;
    tug.wA = [0, 0]; tug.fA = [0, 0];
    tug.flipA = [0, 0]; tug.flipV = [0, 0];
    tug.mud = [0, 0];
    tug.goT = 0;
    tug.roundMsg = '';
    parts = [];
    countT = 3;
    mode = 'tugcount';
    blip(440);
  }
  function startTug() {
    vsQuit(); tugQuit();
    kind = 'tug'; rival = null; ghost = null; ghostCol = null; bonusGate = null;
    st = stats(save.lv, save.tr);
    curWeather = WEATHERS[weatherIdx];
    tug = { wins: [0, 0], round: 1, sim: newTug(), acc: 0, wait: 0, goT: 0, roundMsg: '', wA: [0, 0], fA: [0, 0], flipA: [0, 0], flipV: [0, 0], mud: [0, 0] };
    resetGas(); resetTurbo();
    show('vshud');
    vsTBtn.forEach((b) => b.classList.remove('empty'));
    $('count').style.display = 'none';
    resetTugRound();
  }

  function tugUpdate(dt) {
    const sim = tug.sim;
    if (mode === 'tugcount') {
      const prev = Math.ceil(countT);
      countT -= dt;
      const c = Math.ceil(countT);
      if (c !== prev && c > 0) blip(440);
      if (countT <= 0) { blip(880, 0.25); tug.goT = 0.7; mode = 'tug'; }
      engineSound(true, vsCtrl.hold[0] || vsCtrl.hold[1] ? 0.5 : 0.1, 0, 0, false);
    } else if (mode === 'tug') {
      tug.goT = Math.max(0, tug.goT - dt);
      const holds = [vsCtrl.hold[0] || vsCtrl.turbo[0], vsCtrl.hold[1] || vsCtrl.turbo[1]];
      const turbos = [vsCtrl.turbo[0], vsCtrl.turbo[1]];
      tug.acc += dt;
      while (tug.acc >= DT && sim.winner < 0) {
        stepTug(sim, holds, turbos, DT, st, curWeather);
        tug.acc -= DT;
      }
      const T = TRACTORS[save.tr];
      tug.slams = tug.slams || [0, 0];
      for (let i = 0; i < 2; i++) {
        const p = sim.P[i];
        const dir = i === 0 ? -1 : 1;
        const tx = sim.pos + dir * TUG_SPAN;
        if (p.slams > tug.slams[i]) {
          tug.slams[i] = p.slams;
          shake = Math.max(shake, 0.45); buzz(90); blip(150, 0.18, 'sawtooth', 0.1);
          addPopup(tx + dir * 1.2, 3.2, '😬 ŞAHA KALKTI! Gazı bırak', '#ffc53d');
          for (let k2 = 0; k2 < 6; k2++) chunk(tx + dir * 2.4, 0.1, dir * (1 + Math.random() * 2), 2 + Math.random() * 2);
        }
        tug.mud[i] = Math.min(1, tug.mud[i] + (p.slip * 0.5 + Math.abs(sim.v) * 0.03) * dt);
        const speed = dir * sim.v + p.slip * 8 * p.thr;
        tug.wA[i] += (speed * dt) / RR;
        tug.fA[i] += (dir * sim.v * dt) / FR;
        vsTBtn[i].classList.toggle('empty', p.nitro < 1);
        if (Math.random() < 0.2 + p.thr * 0.6) {
          const c = Math.round(200 - (0.25 + p.thr * 0.6) * 170);
          const lx = (T.ex ? T.ex[0] : 1.78) * T.s * dir, ly = (T.ex ? T.ex[1] : 2.66) * T.s;
          const exx = tx + lx * Math.cos(p.pitch) - ly * Math.sin(p.pitch) * dir;
          const exy = lx * Math.sin(p.pitch) * dir + ly * Math.cos(p.pitch);
          if (p.nitroOn) puff(exx, exy, -dir * 0.8, 1.8, 0.15, 'rgba(70,210,255,', 0.55, 0.6);
          else puff(exx, exy, -dir * 0.4 + (Math.random() - 0.5) * 0.3, 1.2 + Math.random() * 0.6, 0.12 + p.thr * 0.08, `rgba(${c},${c},${c},`, 1.2, 0.5);
        }
        if (p.slip > 0.02 || p.thr > 0.45) {
          chunk(tx - dir * 0.4, 0.15, -dir * (2 + Math.random() * 3 + p.slip * 3), 1.8 + Math.random() * 2.5);
        }
      }
      const p0 = sim.P[0], p1 = sim.P[1];
      engineSound(true, Math.max(p0.thr, p1.thr), Math.abs(sim.v), Math.max(p0.slip, p1.slip), p0.nitroOn || p1.nitroOn);
      if (p0.nitroOn || p1.nitroOn) shake = Math.max(shake, 0.14);

      if (sim.winner >= 0) {
        const w = sim.winner, l = 1 - w;
        tug.wins[w]++;
        const rTxt = sim.reason === 'blow' ? `${VS_NAME[l]} MOTOR PATLATTI!` : sim.reason === 'flip' ? `${VS_NAME[l]} DEVRİLDİ!` : `${VS_NAME[w]} ÇEKTİ ALDI!`;
        tug.roundMsg = `TUR ${tug.round}: ${rTxt}`;
        if (sim.reason === 'blow') {
          boom(0.85, 0.65); shake = 1.0; flash = 0.9; buzz([70, 30, 160]);
          const ldir = l === 0 ? -1 : 1;
          spawnBlowDebris(sim.pos + ldir * TUG_SPAN + ldir * 1.4, 2.0);
        } else if (sim.reason === 'flip') {
          boom(0.5, 0.45); shake = 0.6; buzz(180); tug.flipV[l] = 1.6;
        } else {
          cheer(1.1, 0.22); blip(523, 0.12); setTimeout(() => blip(784, 0.24), 120); buzz([60, 40, 60]);
        }
        tug.wait = 2.0;
        mode = 'tuground';
      }
    } else if (mode === 'tuground') {
      tug.wait -= dt;
      engineSound(false, 0, 0, 0, false);
      const l = 1 - sim.winner;
      if (sim.reason === 'flip') {
        tug.flipV[l] += 6 * dt;
        tug.flipA[l] = Math.min(Math.PI * 0.9 - sim.P[l].pitch, tug.flipA[l] + tug.flipV[l] * dt);
      }
      if (sim.reason === 'blow' && Math.random() < 0.7) {
        const ldir = l === 0 ? -1 : 1;
        puff(sim.pos + ldir * TUG_SPAN + ldir * 1.2, 1.9, (Math.random() - 0.5), 1.2 + Math.random(), 0.3, 'rgba(40,40,40,', 1.8, 1.1);
      }
      if (Math.random() < 0.55) {
        const cols = ['#ffc53d', VS_COL[sim.winner], '#5fc85a', '#fff'];
        parts.push({ x: sim.pos + (Math.random() - 0.5) * 10, y: 6.5, vx: (Math.random() - 0.5) * 2, vy: -1, r: 0.09, col: cols[(Math.random() * 4) | 0], life: 2.5, max: 2.5, grow: 0, g: 1.5, conf: true });
      }
      if (tug.wait <= 0) {
        if (tug.wins[0] >= 2 || tug.wins[1] >= 2) tugFinish();
        else { tug.round++; resetTugRound(); }
      }
    }
    stepParts(dt);
  }

  function tugFinish() {
    vsRelease();
    save.vsPlayed = (save.vsPlayed || 0) + 1;
    save.tugPlayed = (save.tugPlayed || 0) + 1;
    persist(); checkMissions({});
    mode = 'result'; engineSound(false, 0, 0, 0, false);
    cheer(1.4, 0.25);
    blip(523, 0.15); setTimeout(() => blip(659, 0.15), 150); setTimeout(() => blip(784, 0.35), 300); buzz([60, 60, 60]);
    const w = tug.wins[0] > tug.wins[1] ? 0 : 1;
    lastShareText = `⛓️ Traktör Çekişme Kafa Kafaya Halat Çekişme: ${VS_NAME[w]} ${tug.wins[0]}-${tug.wins[1]} kazandı!`;
    $('resTitle').textContent = `⛓️ ${VS_NAME[w]} ŞAMPİYON! 🏆`;
    $('resTitle').style.color = VS_COL[w];
    $('resDist').innerHTML = `<span style="color:${VS_COL[0]}">${tug.wins[0]}</span> - <span style="color:${VS_COL[1]}">${tug.wins[1]}</span>`;
    $('resInfo').innerHTML = `<b>${VS_NAME[w]}</b> kafa kafaya halat çekişmede 2 tur kazanarak kupayı aldı!<br><small>Traktör: ${esc(trName(save.tr))} · ${curWeather.icon} ${curWeather.name}</small>`;
    $('garBtn').style.display = 'none';
    show('result'); $('result').classList.add('vsres');
  }

  function drawTug(dt) {
    const sH = H;
    const pad = vsPad(sH);
    const arenaTop = pad;
    const arenaH = Math.max(180, sH - pad * 2);
    const sim = tug.sim;

    const drawZone = (y0, h0, blue) => {
      const zg = ctx.createRadialGradient(W / 2, blue ? y0 : y0 + h0, 10, W / 2, blue ? y0 : y0 + h0, Math.max(W, h0) * 0.85);
      zg.addColorStop(0, blue ? '#2f5f9e' : '#8e2b18'); zg.addColorStop(1, blue ? '#141f33' : '#2e120b');
      ctx.fillStyle = zg; ctx.fillRect(0, y0, W, h0);
    };
    drawZone(0, arenaTop, true);
    drawZone(arenaTop + arenaH, sH - (arenaTop + arenaH), false);

    ctx.save();
    ctx.beginPath(); ctx.rect(0, arenaTop, W, arenaH); ctx.clip();
    ctx.translate(0, arenaTop);
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 12, (Math.random() - 0.5) * shake * 12);

    const keepH = H;
    H = arenaH;
    ppm = Math.max(16, Math.min(48, Math.min(W / 18.5, arenaH / 7.2)));
    groundY = arenaH * 0.72;
    camX = sim.pos * 0.35;

    drawBackdrop(curWeather, sim.tension > 0.7 || mode === 'tuground');

    const lx = sx(-TUG_GOAL), rx = sx(TUG_GOAL), cx0 = sx(0);
    ctx.fillStyle = 'rgba(200,54,31,.25)'; ctx.fillRect(0, groundY - ppm * 0.5, Math.max(0, lx), ppm * 1.4);
    ctx.fillStyle = 'rgba(47,111,192,.25)'; ctx.fillRect(rx, groundY - ppm * 0.5, Math.max(0, W - rx), ppm * 1.4);
    for (const [px0, col, lbl] of [[lx, VS_COL[0], '◀ KIRMIZI'], [cx0, '#fff', 'MERKEZ'], [rx, VS_COL[1], 'MAVİ ▶']]) {
      ctx.fillStyle = col; ctx.fillRect(px0 - 2.5, groundY - ppm * 2.2, 5, ppm * 2.2);
      ctx.font = `900 ${Math.max(10, Math.round(ppm * 0.36))}px system-ui`; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12';
      ctx.strokeText(lbl, px0, groundY - ppm * 2.38); ctx.fillText(lbl, px0, groundY - ppm * 2.38);
    }

    noSled = true;
    let h0, h1;
    try {
      const p0 = sim.P[0], p1 = sim.P[1];
      drawPaint = VS_COL[0]; wheelA = tug.wA[0]; frontA = tug.fA[0]; mudCoat = tug.mud[0]; run = p0;
      h0 = drawRig(sim.pos - TUG_SPAN, p0.pitch + tug.flipA[0], p0.sink, p0.thr, 0, false, null, save.tr, p0.nitroOn, -1);

      drawPaint = VS_COL[1]; wheelA = tug.wA[1]; frontA = tug.fA[1]; mudCoat = tug.mud[1]; run = p1;
      h1 = drawRig(sim.pos + TUG_SPAN, p1.pitch + tug.flipA[1], p1.sink, p1.thr, 0, false, null, save.tr, p1.nitroOn, 1);
    } finally {
      noSled = false; drawPaint = null; run = null;
    }

    if (h0 && h1) {
      drawChain(h0.hx, h0.hy, h1.hx, h1.hy, (col) => col);
      const kx = (h0.hx + h1.hx) / 2, ky = (h0.hy + h1.hy) / 2;
      ctx.fillStyle = '#2a1a12'; circ(kx, ky, 9);
      ctx.fillStyle = '#ffc53d'; circ(kx, ky, 6);
      ctx.fillStyle = '#e5301b'; poly([kx - 5, ky + 6, kx + 5, ky + 6, kx, ky + 22]);
    }

    drawParts();
    drawWeatherOverlay(curWeather);

    const drawPlayerBar = (i, upsideDown) => {
      const p = sim.P[i];
      ctx.save();
      if (upsideDown) { ctx.translate(W, arenaH); ctx.rotate(Math.PI); }
      const y = arenaH - 36;
      const bw = Math.min(110, W * 0.26);
      ctx.textAlign = 'left'; ctx.font = '900 13px system-ui';
      const label = `${VS_NAME[i]}  ${'🏆'.repeat(tug.wins[i])}${'○'.repeat(Math.max(0, 2 - tug.wins[i]))}`;
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = '#2a1a12'; rr(8, y - 2, tw + 4, 26, 8);
      ctx.fillStyle = VS_COL[i]; rr(10, y - 4, tw, 26, 8);
      ctx.fillStyle = '#fff'; ctx.fillText(label, 18, y + 13);
      const bx = W - bw - 12;
      ctx.fillStyle = '#2a1a12'; rr(bx, y - 2, bw, 10, 4);
      const h = Math.min(100, p.heat) / 100;
      ctx.fillStyle = h > 0.8 ? '#e5301b' : h > 0.55 ? '#ffc53d' : '#5fc85a';
      if (h > 0.01) rr(bx + 2, y, (bw - 4) * h, 6, 3);
      ctx.fillStyle = '#2a1a12'; rr(bx, y + 11, bw, 8, 4);
      const nf = Math.min(100, p.nitro) / 100;
      ctx.fillStyle = '#38d9ff';
      if (nf > 0.01) rr(bx + 2, y + 12.5, (bw - 4) * nf, 5, 2.5);
      const warn = p.heat > 80 ? '🔥 MOTOR KIZIYOR!' : p.pitch > 0.55 ? '⚠️ ŞAHA KALKIYOR!' : '';
      if (warn && mode === 'tug') {
        ctx.textAlign = 'center'; ctx.font = '900 16px system-ui';
        ctx.lineWidth = 4; ctx.strokeStyle = '#2a1a12';
        ctx.strokeText(warn, W / 2, y + 13); ctx.fillStyle = '#ffc53d'; ctx.fillText(warn, W / 2, y + 13);
      }
      ctx.restore();
    };
    drawPlayerBar(0, false);
    drawPlayerBar(1, true);

    let big = '';
    if (mode === 'tugcount') big = `TUR ${tug.round} · ${Math.max(1, Math.ceil(countT))}`;
    else if (mode === 'tug' && tug.goT > 0) big = 'ÇEK!';
    else if (mode === 'tuground') big = tug.roundMsg;
    if (big) {
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(Math.min(mode === 'tuground' ? 28 : 54, W / (mode === 'tuground' ? 13 : 7)))}px system-ui`;
      ctx.lineWidth = 7; ctx.strokeStyle = '#2a1a12';
      ctx.strokeText(big, W / 2, arenaH * 0.44);
      ctx.fillStyle = mode === 'tuground' ? '#ffc53d' : '#fff';
      ctx.fillText(big, W / 2, arenaH * 0.44);
    }

    H = keepH;
    ctx.restore();

    ctx.fillStyle = '#2a1a12'; ctx.fillRect(0, arenaTop - 3, W, 6); ctx.fillRect(0, arenaTop + arenaH - 3, W, 6);
    ctx.fillStyle = '#ffc53d'; ctx.fillRect(0, arenaTop - 1, W, 2); ctx.fillRect(0, arenaTop + arenaH - 1, W, 2);
    if (flash > 0) { ctx.fillStyle = `rgba(255,220,150,${flash * 0.6})`; ctx.fillRect(0, 0, W, sH); }
  }

  goMenu('home');
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
