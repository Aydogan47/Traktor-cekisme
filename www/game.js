// Traktör Çekişme — oyun, çizim, ses ve arayüz
(function () {
  'use strict';
  const { TRACK, LOADS, UPGRADES, TRACTORS, RIVALS, stats, newRun, step, coins, rivalRun, beats } = window.Phys;
  const PAINTS = [
    { id: 'fabrika', name: 'Fabrika', col: null, cost: 0 },
    { id: 'kirmizi', name: 'Kırmızı', col: '#c8361f', cost: 0 },
    { id: 'yesil', name: 'Yeşil', col: '#3f8f3a', cost: 150 },
    { id: 'mavi', name: 'Mavi', col: '#2f6fc0', cost: 150 },
    { id: 'turuncu', name: 'Turuncu', col: '#e0761e', cost: 250 },
    { id: 'siyah', name: 'Siyah', col: '#2b2b2b', cost: 400 },
  ];
  const $ = (id) => document.getElementById(id);

  // ---------- kayıt ----------
  const SAVE_KEY = 'tc_save_v1';
  const defSave = () => ({ coins: 0, lv: { motor: 1, lastik: 1, agirlik: 1, sogutma: 1 }, best: {}, top: [], load: 0, sound: true, league: 0, paint: 'fabrika', paints: ['fabrika'], tr: 0, trs: [0] });
  let save;
  try { save = Object.assign(defSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { save = defSave(); }
  if (!save.paints.includes('fabrika')) save.paints.unshift('fabrika');
  if (!Array.isArray(save.trs) || !save.trs.includes(0)) save.trs = [0];
  if (!save.trs.includes(save.tr)) save.tr = 0;
  if (save.load >= LOADS.length) save.load = 0;
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  const ghostKey = (l) => 'tc_ghost_' + LOADS[l].id;
  const loadGhost = (l) => { try { return JSON.parse(localStorage.getItem(ghostKey(l)) || 'null'); } catch (e) { return null; } };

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
  let ac = null, eng = null, engGain = null, filt = null, chug = null, turbo = null, turboGain = null;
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
      // dizel vuruntusu: silindir ateşlemesi kadar hızla sesi aç-kapa
      const chugGain = ac.createGain(); chugGain.gain.value = 0.55;
      chug = ac.createOscillator(); chug.type = 'square'; chug.frequency.value = 12;
      const chugAmt = ac.createGain(); chugAmt.gain.value = 0.45;
      chug.connect(chugAmt); chugAmt.connect(chugGain.gain);
      filt.connect(chugGain); chugGain.connect(engGain); engGain.connect(ac.destination);
      chug.start();
      // turbo ıslığı
      turbo = ac.createOscillator(); turbo.type = 'sine'; turbo.frequency.value = 900;
      turboGain = ac.createGain(); turboGain.gain.value = 0;
      turbo.connect(turboGain); turboGain.connect(ac.destination); turbo.start();
      eng.frequency.value = 45; sub.frequency.value = 22.5;
      eng.start(); sub.start();
      eng._sub = sub;
    } catch (e) { ac = null; }
  }
  function engineSound(on, thr, v, slip) {
    if (!ac || !eng) return;
    const t = ac.currentTime;
    const f = 38 + thr * 75 + v * 5 + Math.min(1, slip) * 35;
    eng.frequency.setTargetAtTime(f, t, 0.05);
    eng._sub.frequency.setTargetAtTime(f / 2, t, 0.05);
    filt.frequency.setTargetAtTime(300 + thr * 900, t, 0.05);
    engGain.gain.setTargetAtTime(on && save.sound ? 0.06 + thr * 0.08 : 0, t, 0.08);
    chug.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    turbo.frequency.setTargetAtTime(900 + thr * 1900 + v * 60, t, 0.25);
    turboGain.gain.setTargetAtTime(on && save.sound ? thr * thr * 0.012 : 0, t, 0.3);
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
  function blip(freq, dur = 0.12) {
    if (!ac || !save.sound) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = freq; g.gain.value = 0.08;
    g.gain.setTargetAtTime(0, ac.currentTime + dur * 0.6, 0.03);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur + 0.1);
  }
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  // ---------- oyun durumu ----------
  const gas = $('gas');
  let curLoad = save.load || 0;
  let mode = 'home'; // home | garage | league | records | count | pull | anim | result
  let paused = false;
  let run = null, st = null, load = null, loadIdx = save.load || 0;
  let hold = false, countT = 0, animT = 0;
  let ghost = null, rec = [], recT = 0;
  let wheelA = 0, frontA = 0, mudCoat = 0, shake = 0, flash = 0, flipA = 0, flipV = 0;
  let parts = [];
  let camX = 0;
  let kind = 'free'; // free | league
  let rival = null; // lig rakibi: { rv, idx, res }
  let ghostCol = null;
  let noSled = false, idleThr = 0.1;
  let viewTr = save.tr; // garajda bakılan traktör
  const MENUS = ['home', 'garage', 'league', 'records'];
  const isMenu = () => MENUS.includes(mode);
  let drawPaint = null; // VS modunda oyuncu rengi
  const paintFor = (i) => {
    if (drawPaint) return drawPaint;
    if (save.paint === 'fabrika') return TRACTORS[i].color;
    return (PAINTS.find((p) => p.id === save.paint) || PAINTS[0]).col || TRACTORS[i].color;
  };
  const fmt = (n) => n.toLocaleString('tr-TR');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function bestAll() {
    let b = null;
    LOADS.forEach((ld, i) => { const d = save.best[ld.id]; if (d && (!b || d * ld.mult > b.d * LOADS[b.l].mult)) b = { d, l: i }; });
    return b;
  }
  const unlock = () => { audioInit(); if (ac && ac.state === 'suspended') ac.resume(); };

  // ---------- ekranlar ----------
  const LAYERS = ['home', 'garage', 'league', 'records', 'hud', 'vshud', 'result'];
  function show(id) {
    for (const l of LAYERS) $(l).classList.toggle('on', l === id);
    $('pause').classList.remove('on'); paused = false;
  }
  function goMenu(m) {
    mode = m; run = null; rival = null; ghost = null; parts = []; mudCoat = 0; flipA = 0; vsQuit();
    hold = false; gas.classList.remove('on'); $('count').style.display = 'none';
    engineSound(false, 0, 0, 0);
    show(m); render();
  }
  function render() {
    if (mode === 'home') renderHome();
    if (mode === 'garage') renderGarage();
    if (mode === 'league') renderLeague();
    if (mode === 'records') renderRecords();
  }

  // ana sayfa
  function renderHome() {
    $('hCoins').textContent = fmt(save.coins);
    const b = bestAll();
    $('hBest').textContent = b ? `${b.d.toFixed(1)} m · ${LOADS[b.l].name}` : 'Rekor yok';
    $('hSnd').textContent = save.sound ? '🔊' : '🔇';
    const T = TRACTORS[save.tr];
    $('hTr').textContent = `${T.name} · ${T.hp} beygir`;
    const ld = LOADS[loadIdx], bd = save.best[ld.id];
    $('ldTxt').innerHTML = `<b>${ld.name} yük</b><small>${ld.ton} ton · x${ld.mult} para · Rekor ${bd ? bd.toFixed(1) + ' m' : '—'}</small>`;
    $('hLeague').textContent = save.league >= RIVALS.length ? 'Şampiyonsun!' : `${save.league + 1}/${RIVALS.length} · ${RIVALS[save.league].name}`;
    const next = TRACTORS.findIndex((t, i) => !save.trs.includes(i));
    $('hGarage').textContent = next < 0 ? 'Bütün traktörler senin' : `Sıradaki: ${TRACTORS[next].name} · 🪙 ${fmt(TRACTORS[next].cost)}`;
  }
  $('startBtn').onclick = () => { unlock(); startPull('free'); };
  $('homeVs').onclick = () => { unlock(); startPull('vs'); };
  $('homeLeague').onclick = () => { blip(440, 0.06); goMenu('league'); };
  $('homeGarage').onclick = () => { blip(440, 0.06); viewTr = save.tr; goMenu('garage'); };
  $('homeRec').onclick = () => { blip(440, 0.06); goMenu('records'); };
  $('ldPrev').onclick = () => { loadIdx = (loadIdx + LOADS.length - 1) % LOADS.length; save.load = loadIdx; curLoad = loadIdx; persist(); blip(440, 0.05); renderHome(); };
  $('ldNext').onclick = () => { loadIdx = (loadIdx + 1) % LOADS.length; save.load = loadIdx; curLoad = loadIdx; persist(); blip(440, 0.05); renderHome(); };
  const toggleSound = () => { save.sound = !save.sound; persist(); if (save.sound) unlock(); else engineSound(false, 0, 0, 0); render(); $('pSnd').textContent = save.sound ? '🔊 Ses açık' : '🔇 Ses kapalı'; };
  $('hSnd').onclick = toggleSound;
  for (const id of ['gBack', 'lBack', 'rBack']) $(id).onclick = () => { blip(330, 0.05); goMenu('home'); };

  // garaj
  function statBar(label, v, max) {
    return `<div class="stat"><span>${label}</span><i><b style="width:${Math.min(100, v / max * 100).toFixed(0)}%"></b></i></div>`;
  }
  function renderGarage() {
    $('gCoins').textContent = fmt(save.coins);
    const T = TRACTORS[viewTr], own = save.trs.includes(viewTr), sel = save.tr === viewTr;
    $('trName').textContent = `${viewTr + 1}. ${T.name}`;
    $('trSub').textContent = `${T.hp} beygir · ${T.cab ? 'Kabinli' : 'Açık kasa'}${T.duals ? ' · Çift teker' : ''}${T.blower ? ' · Kompresörlü' : ''}`;
    const a = stats({ motor: 1, lastik: 1, agirlik: 1, sogutma: 1 }, viewTr), top = stats({ motor: 5, lastik: 5, agirlik: 5, sogutma: 5 }, 9);
    $('trStats').innerHTML = statBar('Güç', a.power, top.power) + statBar('Tutuş', a.grip, top.grip) + statBar('Denge', a.front, top.front) + statBar('Soğutma', a.cool, top.cool);
    const b = $('trBtn');
    b.classList.toggle('owned', own);
    if (sel) { b.textContent = '✔ KULLANILIYOR'; b.disabled = true; }
    else if (own) { b.textContent = 'BUNU KULLAN'; b.disabled = false; }
    else { b.textContent = `SATIN AL · 🪙 ${fmt(T.cost)}`; b.disabled = save.coins < T.cost; }
    $('trNeed').textContent = !own && save.coins < T.cost ? `${fmt(T.cost - save.coins)} altın daha biriktir` : '';
    $('trDots').innerHTML = TRACTORS.map((t, i) => `<button class="${i === viewTr ? 'cur' : ''} ${save.trs.includes(i) ? 'own' : ''}" data-i="${i}" aria-label="${esc(t.name)}">${i + 1}</button>`).join('');
    drawPreview();
    // parçalar
    const u = $('upgs'); u.innerHTML = '';
    for (const up of UPGRADES) {
      const lv = save.lv[up.id];
      const div = document.createElement('div'); div.className = 'upg';
      let pips = ''; for (let i = 1; i <= up.max; i++) pips += `<span class="pip ${i <= lv ? 'f' : ''}"></span>`;
      const maxed = lv >= up.max;
      const cost = maxed ? 0 : up.cost[lv - 1];
      div.innerHTML = `<div><b>${up.name}</b> <small>${up.desc}</small><div class="pips">${pips}</div></div>`;
      const btn = document.createElement('button');
      btn.textContent = maxed ? 'TAM' : `🪙 ${fmt(cost)}`;
      btn.disabled = maxed || save.coins < cost;
      btn.onclick = () => { if (save.coins >= cost && !maxed) { save.coins -= cost; save.lv[up.id]++; persist(); unlock(); blip(660); renderGarage(); } };
      div.appendChild(btn); u.appendChild(div);
    }
    // boya
    const pc = $('paints'); pc.innerHTML = '';
    for (const pt of PAINTS) {
      const ownP = save.paints.includes(pt.id);
      const pb = document.createElement('button');
      pb.className = 'paintbtn' + (save.paint === pt.id ? ' sel' : '');
      pb.innerHTML = `<span class="swatch" style="background:${pt.col || T.color}"></span><small>${ownP ? pt.name : '🪙 ' + pt.cost}</small>`;
      pb.disabled = !ownP && save.coins < pt.cost;
      pb.onclick = () => {
        if (!ownP) { if (save.coins < pt.cost) return; save.coins -= pt.cost; save.paints.push(pt.id); blip(660); }
        else blip(440, 0.06);
        save.paint = pt.id; persist(); renderGarage();
      };
      pc.appendChild(pb);
    }
  }
  $('trPrev').onclick = () => { viewTr = (viewTr + TRACTORS.length - 1) % TRACTORS.length; blip(440, 0.05); renderGarage(); };
  $('trNext').onclick = () => { viewTr = (viewTr + 1) % TRACTORS.length; blip(440, 0.05); renderGarage(); };
  $('trDots').onclick = (e) => { const b = e.target.closest('button'); if (b) { viewTr = +b.dataset.i; blip(440, 0.05); renderGarage(); } };
  $('trBtn').onclick = () => {
    const T = TRACTORS[viewTr];
    if (!save.trs.includes(viewTr)) {
      if (save.coins < T.cost) return;
      save.coins -= T.cost; save.trs.push(viewTr); save.trs.sort((a, b) => a - b);
      unlock(); blip(523, 0.12); setTimeout(() => blip(784, 0.2), 120); buzz(60);
    } else blip(660);
    save.tr = viewTr; persist(); renderGarage();
  };

  // garajdaki önizleme: ana tuvalin çizim kodunu küçük tuvale yönlendir
  function drawPreview() {
    const pv = $('pv');
    const w = pv.clientWidth || 300, h = Math.round(w * 0.5);
    pv.style.height = h + 'px';
    pv.width = Math.round(w * DPR); pv.height = Math.round(h * DPR);
    const pc = pv.getContext('2d');
    const keep = { ctx, W, ppm, groundY, camX, mudCoat, wheelA, frontA, run, flipA };
    ctx = pc; pc.setTransform(DPR, 0, 0, DPR, 0, 0);
    const S = TRACTORS[viewTr].s;
    W = w; ppm = Math.min(w / (5.2 * S + 0.9), h / (3.35 * S + 0.55)); groundY = h * 0.88; camX = 1.25 * S; mudCoat = 0; run = null; flipA = 0;
    const sky = pc.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#8fd0f0'); sky.addColorStop(1, '#e3f4fb');
    pc.fillStyle = sky; pc.fillRect(0, 0, w, h);
    pc.fillStyle = '#c9573f'; pc.beginPath(); pc.moveTo(0, groundY); pc.quadraticCurveTo(w * 0.25, h * 0.3, w * 0.55, groundY); pc.quadraticCurveTo(w * 0.8, h * 0.45, w, groundY); pc.fill();
    pc.fillStyle = '#6e4627'; pc.fillRect(0, groundY, w, h - groundY);
    pc.fillStyle = '#6b8f3a'; pc.fillRect(0, groundY - 4, w, 6);
    noSled = true;
    try {
      if (!save.trs.includes(viewTr)) pc.globalAlpha = 0.92;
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
      const target = res.state === 'full' ? `Tam çekiş · ${res.t.toFixed(1)} sn` : `${res.x.toFixed(1)} m`;
      lg.innerHTML = `<div class="rival"><div class="swatch" style="background:${rv.color}">🚜</div><div><b>${li + 1}. ${esc(rv.name)}</b>`
        + `<small>${LOADS[rv.load].name} yük (${LOADS[rv.load].ton} ton) · Hedef: ${target}</small>`
        + `<small>Traktörü: ${TRACTORS[rv.tr].name} · Parçalar ${rv.lv.join('/')}</small>`
        + `<small>Ödül: 🪙 ${fmt(rv.prize)}</small></div></div>`;
    }
    $('ladder').innerHTML = RIVALS.map((r, i) => `<li class="${i < li ? 'won' : i === li ? 'cur' : ''}"><span>${i < li ? '✔' : i + 1}</span>${esc(r.name)}<small>${TRACTORS[r.tr].name} · ${LOADS[r.load].name}</small></li>`).join('');
    $('leagueBtn').textContent = li >= RIVALS.length ? 'ŞAMPİYONA RÖVANŞ' : 'MEYDAN OKU';
    $('lCoins').textContent = fmt(save.coins);
  }
  $('leagueBtn').onclick = () => { unlock(); startPull('league'); };

  // rekorlar
  function renderRecords() {
    $('recLoads').innerHTML = LOADS.map((ld) => { const d = save.best[ld.id]; return `<div class="recrow"><span>${ld.name} <small>${ld.ton} ton</small></span><b>${d ? d.toFixed(1) + ' m' : '—'}</b></div>`; }).join('');
    const tl = $('topList');
    tl.innerHTML = save.top.length ? save.top.map((t) => `<li>${t.d.toFixed(1)} m · ${LOADS[t.l].name} yük · ${esc(t.r)}</li>`).join('') : '<li>Henüz çekiş yok. İlk rekoru sen kır!</li>';
    $('recLeague').textContent = save.league >= RIVALS.length ? 'Kızıl Tepe Şampiyonu 🏆' : `${save.league}/${RIVALS.length} rakip yenildi`;
    $('recTr').textContent = `${save.trs.length}/${TRACTORS.length} traktör`;
  }

  // sonuç ekranı düğmeleri
  $('againBtn').onclick = () => startPull(kind);
  $('garBtn').onclick = () => { viewTr = save.tr; goMenu('garage'); };
  $('resHome').onclick = () => goMenu('home');

  // ---------- duraklatma ----------
  function pause() {
    if (paused || !(mode === 'count' || mode === 'pull' || mode === 'anim' || mode === 'vscount' || mode === 'vs')) return;
    paused = true; hold = false; gas.classList.remove('on'); vsRelease();
    engineSound(false, 0, 0, 0);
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

  // Rakip sonucu deterministik: bir kez hesapla, sakla.
  const rivalCache = {};
  function rivalResult(i) {
    if (!rivalCache[i]) rivalCache[i] = rivalRun(RIVALS[i]);
    return rivalCache[i];
  }

  function startPull(k) {
    if (k === 'vs') return startVs();
    vsQuit();
    kind = k || 'free';
    rival = null; ghostCol = null;
    let li = loadIdx;
    if (kind === 'league') {
      const idx = Math.min(save.league, RIVALS.length - 1);
      const rv = RIVALS[idx];
      rival = { rv, idx, res: rivalResult(idx) };
      li = rv.load; ghostCol = rv.color;
    }
    st = stats(save.lv, save.tr); load = LOADS[li]; curLoad = li;
    run = newRun(); hold = false; gas.classList.remove('on');
    ghost = rival ? rival.res.rec : loadGhost(li); rec = [[0, 0]]; recT = 0;
    wheelA = frontA = mudCoat = 0; shake = flash = 0; flipA = flipV = 0; parts = []; camX = 0;
    countT = 3; acc = 0; mode = 'count'; show('hud');
    $('count').style.display = 'flex'; $('count').textContent = '3'; blip(440);
    $('dist').textContent = '0.0 m'; $('heatBar').style.width = '0%';
    $('warn').textContent = ''; $('ghostInfo').textContent = rival ? `Rakip: ${rival.rv.name} · ${load.name} yük` : ghost ? 'Hayalet: kendi rekorun' : '';
  }

  // ---------- gaz düğmesi ----------
  const press = (e) => { e.preventDefault(); if (paused) return; hold = true; gas.classList.add('on'); audioInit(); if (ac && ac.state === 'suspended') ac.resume(); };
  const release = (e) => { if (e) e.preventDefault(); hold = false; gas.classList.remove('on'); };
  gas.addEventListener('pointerdown', press);
  gas.addEventListener('pointerup', release);
  gas.addEventListener('pointercancel', release);
  gas.addEventListener('pointerleave', release);
  gas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (vs && (mode === 'vs' || mode === 'vscount') && !paused) {
      if (e.code === 'KeyA') vsHold(0, true);
      if (e.code === 'KeyL') vsHold(1, true);
    }
    if (e.code === 'Space' && !paused && (mode === 'pull' || mode === 'count')) { e.preventDefault(); hold = true; gas.classList.add('on'); }
    if (e.code === 'Escape' || e.code === 'KeyP') { if (paused) resume(); else pause(); }
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); if (e.code === 'KeyA') vsHold(0, false); if (e.code === 'KeyL') vsHold(1, false); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); engineSound(false, 0, 0, 0); pause(); } });

  // ---------- parçacıklar ----------
  function puff(x, y, vx, vy, r, col, life, grow) { parts.push({ x, y, vx, vy, r, col, life, max: life, grow, g: 0 }); }
  function chunk(x, y, vx, vy) { parts.push({ x, y, vx, vy, r: 0.06 + Math.random() * 0.08, col: '#4a2c16', life: 1.2, max: 1.2, grow: 0, g: 9 }); }

  // ---------- ana döngü ----------
  let last = performance.now(), acc = 0;
  const DT = 1 / 120;
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) update(dt);
    if (vsOn()) drawVs(paused ? 0 : dt); else draw(paused ? 0 : dt);
    requestAnimationFrame(frame);
  }

  function update(dt) {
    if (vsOn()) return vsUpdate(dt);
    if (isMenu() && Math.random() < 0.12) {
      // menüde rölantide bekleyen traktörün egzozu
      const ex = exhaustPos();
      puff(ex.x, ex.y, -0.2 + Math.random() * 0.2, 0.8 + Math.random() * 0.4, 0.1, 'rgba(120,120,120,', 1.6, 0.4);
    }
    if (mode === 'count') {
      const prev = Math.ceil(countT);
      countT -= dt;
      const c = Math.ceil(countT);
      if (c !== prev && c > 0) { $('count').textContent = c; blip(440); }
      if (countT <= 0) { $('count').textContent = 'ÇEK!'; blip(880, 0.25); setTimeout(() => { $('count').style.display = 'none'; }, 500); mode = 'pull'; }
      engineSound(true, hold ? 0.5 : 0.1, 0, 0);
    }
    if (mode === 'pull') {
      acc += dt;
      while (acc >= DT && run.state === 'run') { step(run, hold, DT, st, load); acc -= DT; }
      recT += dt;
      if (recT >= 0.1) { recT -= 0.1; rec.push([+run.x.toFixed(2), +run.pitch.toFixed(3)]); }
      engineSound(true, run.thr, run.v, run.slip);
      mudCoat = Math.min(1, mudCoat + (run.slip * 0.5 + run.v * 0.012) * dt);
      // efektler
      const rx = run.x;
      if (Math.random() < 0.25 + run.thr * 0.7) {
        const dark = 0.25 + run.thr * 0.6;
        const c = Math.round(200 - dark * 170);
        const ex = exhaustPos();
        puff(ex.x, ex.y, -0.4 - run.v * 0.5 + Math.random() * 0.4, 1.2 + Math.random() * 0.8, 0.12 + run.thr * 0.1, `rgba(${c},${c},${c},`, 1.4, 0.5 + run.thr * 0.6);
      }
      if (run.slip > 0.02 || run.v > 1.5) {
        const n = run.slip > 0.02 ? 3 : 1;
        for (let i = 0; i < n; i++) chunk(rx - 0.6, 0.15, -2 - Math.random() * 3 - run.slip * 4, 2 + Math.random() * 3);
      }
      const warn = run.heat > 80 ? 'MOTOR KIZIYOR!' : run.pitch > 0.55 ? 'ŞAHA KALKIYOR!' : run.slip > 0.15 ? 'PATİNAJ!' : '';
      $('warn').textContent = warn;
      $('dist').textContent = run.x.toFixed(1) + ' m';
      $('heatBar').style.width = run.heat.toFixed(0) + '%';
      if (ghost) {
        const gi = Math.min(ghost.length - 1, Math.floor(run.t * 10));
        const diff = run.x - ghost[gi][0];
        $('ghostInfo').textContent = (rival ? rival.rv.name + ': ' : 'Hayalete göre: ') + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' m · ' + run.t.toFixed(1) + ' sn';
      }
      if (run.state !== 'run') endPull();
    }
    if (mode === 'anim') {
      animT -= dt;
      engineSound(run.state === 'full', 0.3, 0, 0);
      if (run.state === 'flip') {
        flipV += 6 * dt; flipA = Math.min(Math.PI * 0.92 - run.pitch, flipA + flipV * dt);
      }
      if (run.state === 'blow' && Math.random() < 0.8) {
        const ex = exhaustPos();
        puff(ex.x - 0.6, ex.y - 0.4, Math.random() - 0.5, 1 + Math.random(), 0.35, 'rgba(40,40,40,', 2.2, 1.2);
      }
      if (run.state === 'full' && Math.random() < 0.6) {
        const cols = ['#ffc53d', '#c8361f', '#3aa0ff', '#5fc85a', '#fff'];
        parts.push({ x: run.x + (Math.random() - 0.5) * 8, y: 7, vx: (Math.random() - 0.5) * 2, vy: -1, r: 0.09, col: cols[(Math.random() * 5) | 0], life: 3, max: 3, grow: 0, g: 1.5, conf: true });
      }
      if (animT <= 0) showResult();
    }
    stepParts(dt);
  }

  function stepParts(dt) {
    // parçacık fiziği
    for (const p of parts) {
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt;
      if (p.g > 5 && p.y < 0) { p.y = 0; p.vx *= 0.3; p.vy = 0; }
    }
    parts = parts.filter((p) => p.life > 0);
    if (parts.length > 400) parts.splice(0, parts.length - 400);
    shake = Math.max(0, shake - dt * 2); flash = Math.max(0, flash - dt * 2);
  }

  function endPull() {
    hold = false; gas.classList.remove('on');
    $('warn').textContent = '';
    const msg = { full: 'TAM ÇEKİŞ!', stop: 'Traktör durdu', flip: 'DEVRİLDİN!', blow: 'MOTOR PATLADI!' }[run.state];
    $('warn').textContent = msg;
    if (run.state === 'blow') { boom(0.9, 0.7); shake = 1; flash = 1; buzz([80, 40, 200]); }
    if (run.state === 'flip') { boom(0.5, 0.5); shake = 0.6; buzz(250); flipV = 1.5; flipA = 0; }
    if (run.state === 'full') { blip(523, 0.15); setTimeout(() => blip(659, 0.15), 150); setTimeout(() => blip(784, 0.3), 300); buzz([60, 60, 60]); }
    rec.push([+run.x.toFixed(2), +run.pitch.toFixed(3)]);
    mode = 'anim'; animT = run.state === 'stop' ? 1.0 : 2.0;
  }

  function canBuy() {
    const i = TRACTORS.findIndex((t, k) => !save.trs.includes(k));
    if (i < 0) return '';
    return save.coins >= TRACTORS[i].cost ? `<b class="hot">🚜 Yeni traktör alabilirsin: ${TRACTORS[i].name}!</b><br>` : `<small>${TRACTORS[i].name} için ${fmt(TRACTORS[i].cost - save.coins)} altın daha</small><br>`;
  }

  function showResult() {
    mode = 'result'; engineSound(false, 0, 0, 0);
    const full = run.state === 'full';
    // devrilme ve patlamada da gidilen mesafe sayılır
    const d = run.x;
    const earned = coins(d, load, full);
    save.coins += earned;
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
    if (window.Online) window.Online.submitRun({ load: load.id, dist: d, ghost: rec });
    const titles = {
      full: 'TAM ÇEKİŞ! 🏆',
      stop: 'Traktör durdu',
      flip: 'Devrildin! 🙃',
      blow: 'Motor patladı! 💥',
    };
    const tips = {
      full: 'Daha ağır bir yük dene!',
      stop: 'Motor güçsüz kaldı. Garajda Motor, Lastik ya da yeni traktör al.',
      flip: 'Şaha kalkınca gazı bırak. Garajda Ön ağırlık al.',
      blow: 'Isı çubuğu kızarınca gazı bırak. Soğutma işe yarar.',
    };
    $('garBtn').style.display = ''; $('resTitle').style.color = ''; $('result').classList.remove('vsres');
    $('resTitle').textContent = titles[run.state];
    $('resDist').textContent = d.toFixed(1) + ' m';
    $('resInfo').innerHTML = leagueTxt + `${isBest ? '<b>YENİ REKOR!</b> Hayaletin kaydedildi.<br>' : `Rekorun: ${prev.toFixed(1)} m<br>`}+${earned} 🪙 · ${load.name} yük · Toplam 🪙 ${fmt(save.coins)}<br>${canBuy()}<small>${tips[run.state]}</small>`;
    show('result');
  }

  // ---------- çizim ----------
  let ppm = 40, groundY = 0;
  const sx = (x) => (x - camX) * ppm + W * 0.5;
  const sy = (y) => groundY - y * ppm;

  // traktör geometrisi (metre): arka teker merkezi (0, R) ; ön teker (2.7, r)
  const RR = 0.85, FR = 0.45, WB = 2.7;
  function exhaustPos() {
    const p = run ? run.pitch + flipA : 0;
    const T = TRACTORS[save.tr] || TRACTORS[0];
    const k = (Math.random() * (T.stacks || 1)) | 0;
    const lx = (1.78 - k * 0.3) * T.s, ly = 2.66 * T.s; // yerel koordinat (pivot: arka teker temas noktası)
    const sink = run ? run.sink * 0.3 : 0;
    return { x: (run ? run.x : 0) + lx * Math.cos(p) - ly * Math.sin(p), y: lx * Math.sin(p) + ly * Math.cos(p) - sink };
  }

  function draw(dt) {
    const menu = isMenu();
    ppm = menu ? Math.max(30, Math.min(90, Math.min(W / 7.5, H / 10))) : Math.max(26, Math.min(70, Math.min(W / 11.5, H / 12)));
    groundY = H * (menu ? 0.6 : 0.66);
    const tx = run ? run.x : 0;
    const targetCam = menu ? 1.0 : tx - 1.0;
    camX += (targetCam - camX) * Math.min(1, dt * 6);

    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 14);

    // gökyüzü
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#5fb6e6'); sky.addColorStop(1, '#cfeaf5');
    ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, groundY + 20);
    // güneş
    ctx.fillStyle = '#ffe38a'; ctx.beginPath(); ctx.arc(W * 0.8, H * 0.14, 34, 0, 7); ctx.fill();
    // uzak kırmızı tepeler (parallax)
    hills(0.15, '#c9573f', 0.32, 90);
    hills(0.3, '#a8442e', 0.2, 60);
    // seyirci çiti
    const fy = groundY - ppm * 0.9;
    ctx.fillStyle = '#7a5532';
    for (let i = -2; i < W / 30 + 3; i++) {
      const x = ((i * 30 - (camX * ppm * 0.6) % 30) + 30) % (W + 60) - 30;
      ctx.fillRect(x, fy - 18, 5, 26);
    }
    ctx.fillRect(0, fy - 14, W, 4); ctx.fillRect(0, fy - 4, W, 4);
    crowd(fy - 18);

    // zemin
    ctx.fillStyle = '#6b8f3a'; ctx.fillRect(0, groundY - ppm * 0.5, W, ppm * 0.5);
    const g2 = ctx.createLinearGradient(0, groundY, 0, H);
    g2.addColorStop(0, '#6e4627'); g2.addColorStop(1, '#3f2614');
    ctx.fillStyle = g2; ctx.fillRect(0, groundY - 2, W, H - groundY + 2);
    // çamur lekeleri
    ctx.fillStyle = 'rgba(40,22,10,.35)';
    for (let m = Math.floor(camX - 8); m < camX + 8; m += 1) {
      const h = Math.sin(m * 12.9898) * 43758.5453; const r = h - Math.floor(h);
      ctx.beginPath(); ctx.ellipse(sx(m + r), groundY + 8 + r * 30, ppm * (0.4 + r * 0.6), 4 + r * 4, 0, 0, 7); ctx.fill();
    }
    // tekerlek izleri
    if (run) {
      ctx.fillStyle = 'rgba(30,15,5,.5)';
      ctx.fillRect(sx(-3), groundY - 1, Math.max(0, sx(run.x) - sx(-3)), 5);
    }
    // mesafe işaretleri
    ctx.textAlign = 'center'; ctx.font = `bold ${Math.round(ppm * 0.35)}px system-ui`;
    for (let m = 0; m <= TRACK; m += 10) {
      const x = sx(m); if (x < -60 || x > W + 60) continue;
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, groundY - ppm * 1.4, 4, ppm * 1.4);
      ctx.fillStyle = m === TRACK ? '#c8361f' : '#ffc53d';
      ctx.fillRect(x, groundY - ppm * 1.4, ppm * 0.7, ppm * 0.45);
      ctx.fillStyle = '#2a1a12'; ctx.fillText(m, x + ppm * 0.35, groundY - ppm * 1.07);
    }
    // bitiş
    const fx = sx(TRACK);
    if (fx > -50 && fx < W + 50) {
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(fx - 4, groundY - i * 10 - 10, 8, 10); }
    }
    // rekor bayrağı
    const best = save.best[LOADS[curLoad].id];
    if (best && !isMenu() && !rival && !vs) {
      const bx = sx(best);
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(bx - 1.5, groundY - ppm * 2.4, 3, ppm * 2.4);
      ctx.fillStyle = '#e5301b'; ctx.beginPath(); ctx.moveTo(bx, groundY - ppm * 2.4); ctx.lineTo(bx + ppm * 0.9, groundY - ppm * 2.15); ctx.lineTo(bx, groundY - ppm * 1.9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(ppm * 0.28)}px system-ui`; ctx.fillText('REKOR', bx + ppm * 0.4, groundY - ppm * 2.55);
    }

    // hayalet
    if (ghost && run && !isMenu()) {
      const gi = Math.min(ghost.length - 1, run.t * 10);
      const a = ghost[Math.floor(gi)], b = ghost[Math.min(ghost.length - 1, Math.ceil(gi))];
      const f = gi - Math.floor(gi);
      const gx = a[0] + (b[0] - a[0]) * f, gp = a[1] + (b[1] - a[1]) * f;
      ctx.globalAlpha = ghostCol ? 0.5 : 0.33;
      drawRig(gx, gp, 0, 0, gx / TRACK, true, ghostCol, rival ? rival.rv.tr : save.tr);
      ctx.globalAlpha = 1;
    }

    // oyuncu
    const rx = run ? run.x : 0;
    const pitch = run ? run.pitch + flipA : 0.0;
    if (run) {
      wheelA += ((run.state === 'run' ? run.v + run.slip * 9 * run.thr : 0) * dt) / RR;
      frontA += ((run.state === 'run' ? run.v : 0) * dt) / FR;
    }
    drawRig(rx, pitch, run ? run.sink : 0, run ? run.thr : idleThr, rx / TRACK, false, null, save.tr);

    // parçacıklar
    for (const p of parts) {
      const a = Math.max(0, p.life / p.max);
      if (p.col.endsWith(',')) ctx.fillStyle = p.col + (a * 0.7).toFixed(2) + ')';
      else { ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = p.col; }
      ctx.beginPath();
      if (p.conf) ctx.rect(sx(p.x), sy(p.y), ppm * 0.18, ppm * 0.1);
      else ctx.arc(sx(p.x), sy(p.y), Math.max(1, p.r * ppm), 0, 7);
      ctx.fill(); ctx.globalAlpha = 1;
    }
    // çamur ön katman (batma)
    ctx.fillStyle = 'rgba(70,40,18,.9)';
    if (run && run.sink > 0.05) {
      ctx.beginPath(); ctx.ellipse(sx(rx), groundY + 3, ppm * 1.1, ppm * 0.25 * run.sink + 3, 0, Math.PI, 0); ctx.fill();
    }
    ctx.restore();

    if (flash > 0) { ctx.fillStyle = `rgba(255,220,150,${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
    if (mode === 'garage') { ctx.fillStyle = 'rgba(255,231,189,.0)'; }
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

  function crowd(y) {
    const off = camX * ppm * 0.6;
    const cols = ['#e5301b', '#3a7bd5', '#ffc53d', '#2e9e57', '#8a4fd1', '#fff'];
    for (let i = -2; i < W / 16 + 2; i++) {
      const id = Math.floor((i * 16 + off) / 16);
      const x = id * 16 - off;
      const h = Math.abs(Math.sin(id * 7.13));
      const bob = (mode === 'anim' || vs) && run && run.state === 'full' ? Math.abs(Math.sin(performance.now() / 120 + id)) * 6 : 0;
      ctx.fillStyle = cols[id % cols.length < 0 ? 0 : Math.abs(id) % cols.length];
      ctx.fillRect(x + 2, y - 12 - h * 8 - bob, 10, 14);
      ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x + 7, y - 16 - h * 8 - bob, 5, 0, 7); ctx.fill();
    }
  }

  // ---------- traktör ve kızak çizimi ----------
  // Renk açma/koyultma (#rrggbb, amt -1..1)
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
    const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  function poly(pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }
  function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  // metre koordinatında yazı (y yukarı eksende ters dönmesin)
  function mtext(t, x, y, size, col, align) {
    ctx.save(); ctx.translate(x, y); ctx.scale(0.01, -0.01);
    ctx.fillStyle = col; ctx.font = `900 ${Math.round(size * 100)}px system-ui`; ctx.textAlign = align || 'center'; ctx.fillText(t, 0, 0); ctx.restore();
  }

  const SLED_BACK = 5.9; // kızağın arka ucu, traktör arka tekerinden bu kadar geride
  const SLED_LEN = 3.5;
  const HITCH = { x: -1.02, y: 0.52 }; // traktör çeki demiri (yerel)

  // Ağırlık transfer kızağı: arkada tandem tekerler, önde çamura gömülen tava,
  // raylar üzerinde öne kayan ağırlık kutusu.
  function drawSled(x, prog, isGhost, tint) {
    const G = isGhost ? (tint || '#ffffff') : null, c = (col) => G || col;
    const x0 = x - SLED_BACK;
    ctx.save(); ctx.translate(sx(x0), groundY); ctx.scale(ppm, -ppm);
    // tava (önde, çamura gömülü)
    ctx.fillStyle = c('#2e2e2e');
    poly([2.0, 0.5, 2.0, 0.08, 3.05, -0.04, 3.45, 0.3, 3.45, 0.5]);
    ctx.fillStyle = c('#4a4a4a'); poly([2.05, 0.46, 2.05, 0.14, 3.0, 0.04, 3.35, 0.32, 3.35, 0.46]);
    // şasi rayları
    ctx.fillStyle = c('#ffc53d'); ctx.fillRect(-0.05, 0.5, SLED_LEN, 0.2);
    ctx.fillStyle = c('#2a1a12'); ctx.fillRect(-0.05, 0.5, SLED_LEN, 0.04); ctx.fillRect(-0.05, 0.68, SLED_LEN, 0.03);
    if (!isGhost) { ctx.fillStyle = '#2a1a12'; for (let i = 0; i < 9; i++) poly([0.1 + i * 0.38, 0.54, 0.26 + i * 0.38, 0.54, 0.16 + i * 0.38, 0.68, 0.0 + i * 0.38, 0.68]); }
    // çeki dili
    ctx.fillStyle = c('#333'); poly([3.3, 0.52, 3.3, 0.38, 3.72, 0.3, 3.72, 0.4]);
    ctx.fillStyle = c('#111'); circ(3.7, 0.35, 0.06);
    // arka tandem tekerler
    for (const wx of [0.35, 1.05]) {
      ctx.fillStyle = c('#1b1b1b'); circ(wx, 0.32, 0.32);
      ctx.fillStyle = c('#9a9a9a'); circ(wx, 0.32, 0.16);
      ctx.fillStyle = c('#333'); circ(wx, 0.32, 0.06);
    }
    // ağırlık kutusu
    const bw = 1.25, bh = 0.95, bx = 0.05 + (SLED_LEN - 0.15 - bw) * Math.min(1, Math.max(0, prog));
    ctx.fillStyle = c('#222'); circ(bx + 0.2, 0.75, 0.07); circ(bx + bw - 0.2, 0.75, 0.07);
    ctx.fillStyle = c('#a82c19'); ctx.fillRect(bx, 0.78, bw, bh);
    if (!isGhost) {
      // üst üste plakalar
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

  // Traktör + kızak. x: arka teker temas noktası, pitch: şaha kalkma açısı
  function drawRig(x, pitch, sink, thr, prog, isGhost, tint, trI) {
    const T = TRACTORS[trI | 0] || TRACTORS[0], S = T.s;
    const hook = noSled ? null : drawSled(x, prog, isGhost, tint);
    const G = isGhost ? (tint || '#ffffff') : null, c = (col) => G || col;
    const px = sx(x), py = groundY + sink * 0.3 * ppm;

    // zincir: sıra sıra halka
    const hX = HITCH.x * S, hY = HITCH.y * S;
    const hx = px + (hX * Math.cos(pitch) - hY * Math.sin(pitch)) * ppm;
    const hy = py - (hX * Math.sin(pitch) + hY * Math.cos(pitch)) * ppm;
    if (hook) {
    const cx0 = sx(hook.x), cy0 = sy(hook.y);
    const len = Math.hypot(hx - cx0, hy - cy0), ang = Math.atan2(hy - cy0, hx - cx0);
    const link = ppm * 0.16, n = Math.max(2, Math.floor(len / link));
    ctx.save(); ctx.translate(cx0, cy0); ctx.rotate(ang);
    ctx.lineWidth = Math.max(1.5, ppm * 0.035);
    for (let i = 0; i < n; i++) {
      ctx.strokeStyle = c(i % 2 ? '#3a3a3a' : '#6a6a6a');
      ctx.beginPath(); ctx.ellipse((i + 0.5) * (len / n), 0, (len / n) * 0.62, i % 2 ? ppm * 0.02 : ppm * 0.06, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    }

    const paint = isGhost ? G : paintFor(trI | 0);
    const hi = isGhost ? G : shade(paint, 0.28), lo = isGhost ? G : shade(paint, -0.32);
    const steel = c('#3b3b3b'), black = c('#1e1e1e');

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-pitch);
    ctx.scale(ppm * S, -ppm * S); // 1 birim = 1 metre (traktör ölçeğiyle), y yukarı

    // uzak taraftaki tekerler (derinlik için, koyu)
    if (!isGhost) {
      ctx.fillStyle = '#0d0d0d'; circ(0.1, RR + 0.03, RR * 0.98); circ(WB + 0.06, FR + 0.02, FR * 0.96);
    }

    // motor bloğu, karter, ön dingil
    const vib = isGhost ? 0 : Math.sin(performance.now() * 0.11) * 0.012 * (0.25 + thr);
    ctx.save(); ctx.translate(0, vib);
    ctx.fillStyle = steel; poly([0.5, 0.62, 2.95, 0.62, 2.95, 1.0, 0.5, 1.0]);
    ctx.fillStyle = c('#2b2b2b'); poly([1.1, 0.62, 2.55, 0.62, 2.45, 0.5, 1.2, 0.5]);
    if (!isGhost) {
      ctx.fillStyle = '#555'; for (let i = 0; i < 4; i++) ctx.fillRect(1.25 + i * 0.32, 0.7, 0.2, 0.2);
      ctx.fillStyle = '#6a6a6a'; ctx.fillRect(2.4, 0.4, 0.5, 0.12); // ön dingil
    }
    // yakıt deposu + basamak
    ctx.fillStyle = c('#262626'); rr(0.32, 0.62, 0.55, 0.5, 0.08);
    if (!isGhost) {
      ctx.fillStyle = '#888'; circ(0.6, 1.13, 0.05);
      ctx.fillStyle = '#4a4a4a'; for (let i = 0; i < 3; i++) ctx.fillRect(0.82, 0.55 + i * 0.22, 0.24, 0.04);
      ctx.fillRect(0.82, 0.55, 0.03, 0.5);
    }

    // kaput
    const hg = isGhost ? G : (() => { const g = ctx.createLinearGradient(0, 0.95, 0, 1.75); g.addColorStop(0, lo); g.addColorStop(0.55, paint); g.addColorStop(1, hi); return g; })();
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(0.78, 0.96); ctx.lineTo(0.78, 1.7); ctx.lineTo(2.7, 1.62);
    ctx.quadraticCurveTo(3.06, 1.6, 3.08, 1.38); ctx.lineTo(3.1, 0.96); ctx.closePath(); ctx.fill();
    if (!isGhost) {
      // panel çizgisi, havalandırma, şerit, logo
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0.82, 1.18, 2.1, 0.02);
      ctx.fillStyle = '#1e1e1e'; for (let i = 0; i < 6; i++) ctx.fillRect(2.18, 1.24 + i * 0.05, 0.6, 0.025);
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(0.85, 1.6, 1.85, 0.035);
      ctx.fillStyle = '#f4ead2'; ctx.fillRect(0.9, 1.46, 1.2, 0.04);
      mtext('RHF', 1.45, 1.24, 0.24, '#ffc53d');
      mtext(String(T.hp), 1.9, 1.26, 0.13, '#f4ead2');
      // ızgara ve farlar
      ctx.fillStyle = '#1a1a1a'; poly([2.98, 1.0, 3.1, 1.0, 3.08, 1.45, 2.97, 1.5]);
      ctx.fillStyle = '#7a7a7a'; for (let i = 0; i < 7; i++) ctx.fillRect(2.99, 1.03 + i * 0.06, 0.1, 0.02);
      ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.ellipse(2.82, 1.44, 0.09, 0.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,170,.35)'; ctx.beginPath(); ctx.ellipse(2.82, 1.44, 0.15, 0.09, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (T.blower) {
      // kompresör (blower): kaputtan çıkan krom kutu ve hava ağzı
      ctx.fillStyle = c('#bfbfbf'); rr(2.0, 1.6, 0.62, 0.26, 0.04);
      ctx.fillStyle = c('#8a8a8a'); for (let i = 0; i < 4; i++) ctx.fillRect(2.05 + i * 0.15, 1.64, 0.04, 0.2);
      ctx.fillStyle = c('#2a2a2a'); poly([2.1, 1.86, 2.55, 1.86, 2.6, 2.12, 2.05, 2.12]);
      if (!isGhost) { ctx.fillStyle = '#c8361f'; ctx.fillRect(2.08, 2.08, 0.54, 0.05); ctx.fillStyle = '#111'; for (let i = 0; i < 3; i++) ctx.fillRect(2.15 + i * 0.15, 2.0, 0.1, 0.07); }
    } else {
      // hava ön temizleyici
      ctx.fillStyle = c('#2a2a2a'); ctx.fillRect(2.36, 1.62, 0.05, 0.14);
      ctx.fillStyle = c('#4a4a4a'); rr(2.27, 1.74, 0.23, 0.14, 0.05);
    }

    // egzoz (krom boru, susturucu, yağmur kapağı)
    for (let k = 0; k < (T.stacks || 1); k++) {
    const ex = 1.72 - k * 0.3;
    const hot = run ? Math.min(1, Math.max(0, (run.heat - 55) / 45)) : 0;
    const pipe = isGhost ? G : (() => { const g = ctx.createLinearGradient(ex, 0, ex + 0.12, 0); g.addColorStop(0, '#6d6d6d'); g.addColorStop(0.45, '#e8e8e8'); g.addColorStop(1, '#5a5a5a'); return g; })();
    ctx.fillStyle = pipe; ctx.fillRect(ex, 1.64, 0.12, 0.98);
    ctx.fillStyle = isGhost ? G : `rgb(${40 + hot * 160},${40 + hot * 20},${35})`; rr(ex - 0.04, 1.88, 0.2, 0.42, 0.05);
    if (!isGhost) {
      ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 5; i++) ctx.fillRect(ex - 0.02, 1.93 + i * 0.075, 0.16, 0.02);
      if (hot > 0) { ctx.fillStyle = `rgba(255,90,30,${hot * 0.5})`; ctx.fillRect(ex, 2.3, 0.12, 0.32); }
    }
    // kapak gaza göre açılır
    const flap = isGhost ? 0.3 : Math.min(1.3, 0.15 + thr * 1.1 + (thr > 0.5 ? Math.random() * 0.15 : 0));
    ctx.save(); ctx.translate(ex + 0.12, 2.62); ctx.rotate(flap);
    ctx.fillStyle = c('#2b2b2b'); ctx.fillRect(-0.16, 0, 0.17, 0.03); ctx.restore();
    if (!isGhost && thr > 0.92 && Math.random() < 0.35) {
      ctx.fillStyle = Math.random() < 0.5 ? '#ffb02e' : '#ff6a1f';
      poly([ex + 0.01, 2.63, ex + 0.11, 2.63, ex + 0.06 + (Math.random() - 0.5) * 0.08, 2.8 + Math.random() * 0.18]);
    }
    }

    const driver = () => {
      ctx.fillStyle = '#2b5fa8'; rr(-0.3, 1.82, 0.46, 0.5, 0.12);
      ctx.fillStyle = '#f2c79b'; circ(-0.05, 2.44, 0.13);
      ctx.fillStyle = '#ffc53d'; poly([-0.2, 2.5, 0.08, 2.5, 0.22, 2.47, 0.22, 2.53, 0.08, 2.6, -0.18, 2.62]);
      ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(0.05, 2.18); ctx.lineTo(0.32, 2.17); ctx.stroke();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(0.42, 1.95); ctx.lineTo(0.33, 2.2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0.33, 2.2, 0.05, 0.14, -0.5, 0, Math.PI * 2); ctx.stroke();
    };
    if (!T.cab) {
      // açık kasa: platform, koltuk, sürücü, devrilme koruma çerçevesi
      ctx.fillStyle = lo; poly([-0.7, 1.15, 0.8, 1.15, 0.8, 1.72, -0.7, 1.72]);
      ctx.fillStyle = c('#222'); rr(-0.42, 1.72, 0.5, 0.12, 0.04); rr(-0.5, 1.72, 0.1, 0.55, 0.04);
      ctx.strokeStyle = c('#222'); ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(0.78, 1.65); ctx.lineTo(0.42, 1.95); ctx.stroke();
      if (!isGhost) driver();
      ctx.fillStyle = black;
      ctx.fillRect(-0.74, 1.4, 0.1, 1.45); ctx.fillRect(-0.74, 2.75, 0.55, 0.1);
      ctx.beginPath(); ctx.arc(-0.24, 2.75, 0.1, 0, Math.PI / 2); ctx.lineTo(-0.24, 2.75); ctx.fill();
      ctx.fillStyle = c('#ffc53d'); ctx.fillRect(-0.74, 2.2, 0.1, 0.06);
    } else {
    // kabin
    ctx.fillStyle = lo; poly([-0.7, 1.15, 0.8, 1.15, 0.8, 1.9, -0.7, 1.9]);
    // sürücü (camın arkasında)
    if (!isGhost) {
      driver();
      // cam
      const gl = ctx.createLinearGradient(-0.6, 2.7, 0.7, 1.9); gl.addColorStop(0, 'rgba(200,235,255,.55)'); gl.addColorStop(1, 'rgba(120,170,200,.35)');
      ctx.fillStyle = gl; poly([-0.62, 1.9, 0.74, 1.9, 0.63, 2.76, -0.62, 2.76]);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; poly([0.2, 2.76, 0.38, 2.76, 0.0, 1.9, -0.18, 1.9]);
    }
    // direkler ve kapı
    ctx.fillStyle = black;
    poly([-0.72, 1.88, -0.6, 1.88, -0.6, 2.8, -0.72, 2.8]);
    poly([0.7, 1.88, 0.82, 1.88, 0.7, 2.8, 0.59, 2.8]);
    ctx.fillRect(-0.72, 1.86, 1.54, 0.05);
    if (!isGhost) { ctx.fillRect(0.02, 1.9, 0.04, 0.86); ctx.fillStyle = '#999'; ctx.fillRect(-0.05, 2.05, 0.06, 0.03); }
    // tavan
    ctx.fillStyle = hi; rr(-0.85, 2.78, 1.75, 0.17, 0.06);
    if (!isGhost) { ctx.fillStyle = '#f4ead2'; rr(-0.8, 2.9, 1.6, 0.06, 0.03); }
    // tepe lambası (yanıp söner) ve ayna
    const blink = !isGhost && run && run.state === 'run' && Math.sin(performance.now() / 110) > 0;
    ctx.fillStyle = c(blink ? '#ffb02e' : '#c97a12'); ctx.beginPath(); ctx.arc(-0.5, 2.96, 0.08, 0, Math.PI); ctx.fill();
    if (blink) { ctx.fillStyle = 'rgba(255,176,46,.35)'; circ(-0.5, 3.0, 0.2); }
    ctx.fillStyle = black; ctx.fillRect(0.78, 2.55, 0.2, 0.03); ctx.fillRect(0.95, 2.4, 0.06, 0.2);
    if (!isGhost) { ctx.fillStyle = '#f4ead2'; ctx.fillRect(0.5, 2.82, 0.22, 0.06); } // çalışma lambası
    }

    // üç nokta askı ve çeki demiri
    ctx.strokeStyle = steel; ctx.lineWidth = 0.08;
    ctx.beginPath(); ctx.moveTo(-0.35, 1.0); ctx.lineTo(-0.95, 0.7); ctx.moveTo(-0.3, 0.55); ctx.lineTo(-0.95, 0.62); ctx.stroke();
    ctx.fillStyle = c('#2a2a2a'); ctx.fillRect(-1.1, 0.46, 0.85, 0.12);
    ctx.fillStyle = c('#777'); circ(HITCH.x, HITCH.y, 0.05);

    // ön ağırlık çantaları
    const fw = isGhost ? 3 : save.lv.agirlik;
    ctx.fillStyle = steel; ctx.fillRect(3.08, 0.72, 0.12, 0.42);
    for (let i = 0; i < fw; i++) {
      const wx = 3.18 + i * 0.12;
      ctx.fillStyle = c(i % 2 ? '#3d3d3d' : '#474747'); rr(wx, 0.66, 0.11, 0.5, 0.025);
      ctx.fillStyle = c('#2a2a2a'); ctx.fillRect(wx + 0.02, 1.16, 0.07, 0.06);
    }
    ctx.restore(); // titreşim sonu

    // yakın taraftaki tekerler
    if (T.duals && !isGhost) {
      // çift arka teker: dış teker biraz kayık görünür
      ctx.save(); ctx.translate(0.16, 0.02); wheel(0, RR, RR, wheelA + 0.2, isGhost, true, c);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; circ(0, RR, RR); ctx.restore();
    }
    wheel(0, RR, RR, wheelA, isGhost, true, c);
    wheel(WB, FR, FR, frontA, isGhost, false, c);

    // çamurluklar
    ctx.fillStyle = paint;
    ctx.beginPath(); ctx.arc(0, RR, 1.06, 0.12, Math.PI - 0.05); ctx.arc(0, RR, 0.97, Math.PI - 0.05, 0.12, true); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lo; ctx.beginPath(); ctx.arc(0, RR, 0.99, 0.12, Math.PI - 0.05); ctx.arc(0, RR, 0.97, Math.PI - 0.05, 0.12, true); ctx.closePath(); ctx.fill();
    if (!isGhost) {
      ctx.fillStyle = '#ff9a2e'; ctx.fillRect(0.95, 1.08, 0.08, 0.1); // sinyal
      ctx.fillStyle = '#1e1e1e'; ctx.fillRect(-1.07, 0.35, 0.06, 0.55); // çamur lastiği
    }
    ctx.fillStyle = paint;
    ctx.beginPath(); ctx.arc(WB, FR, 0.55, 0.35, Math.PI - 0.6); ctx.arc(WB, FR, 0.5, Math.PI - 0.6, 0.35, true); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill();
  }

  // Tarım lastiği: V desenli tırnaklar, yanak, sarı jant, bijonlar, çamur
  function wheel(cx, cy, r, ang, isGhost, big, c) {
    if (isGhost) {
      ctx.fillStyle = c('#fff'); circ(cx, cy, r);
      return;
    }
    // tırnaklar (dönen)
    const n = big ? 24 : 16;
    ctx.fillStyle = '#151515';
    for (let i = 0; i < n; i++) {
      const a = -ang + (i / n) * Math.PI * 2;
      const w = (big ? 0.11 : 0.08) * (i % 2 ? 0.8 : 1.15);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      poly([r * 0.86, -w, r, -w * 0.7 + (i % 2 ? 0.03 : -0.03), r, w * 0.7 + (i % 2 ? 0.03 : -0.03), r * 0.86, w]);
      ctx.restore();
    }
    // lastik gövdesi ve yanak
    ctx.fillStyle = '#1f1f1f'; circ(cx, cy, r * 0.9);
    const sw = ctx.createRadialGradient(cx - r * 0.25, cy + r * 0.25, r * 0.2, cx, cy, r * 0.9);
    sw.addColorStop(0, '#3a3a3a'); sw.addColorStop(1, '#1a1a1a');
    ctx.fillStyle = sw; circ(cx, cy, r * 0.84);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = r * 0.03;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.76, 0, Math.PI * 2); ctx.stroke();
    // çamur sıvası (alt kısım ağır)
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
    // jant
    const rim = r * (big ? 0.56 : 0.6);
    ctx.fillStyle = '#c9a21a'; circ(cx, cy, rim);
    ctx.fillStyle = '#ffcf3d'; circ(cx, cy, rim * 0.9);
    ctx.fillStyle = '#e2b52a'; circ(cx, cy, rim * 0.62);
    ctx.fillStyle = '#9c7a12';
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

  // ---------- 2 kişilik VS (tek telefon) ----------
  // İki arkadaş aynı yükü, aynı traktörle çeker. Süre bitene kadar
  // her çekişin puanı toplanır; en çok puanı toplayan kazanır.
  const VS_TIME = 60;
  const VS_COL = ['#c8361f', '#2f6fc0'];
  const VS_NAME = ['KIRMIZI', 'MAVİ'];
  // Karşılıklı oturma: ekran ikiye bölünür. Kırmızı alttan, Mavi üstten bakar;
  // üst yarı 180° döndürülür, her oyuncunun düğmesi kendi kenarındadır.
  const VS_PAD = 174; // her yarının kenarında gaz düğmesine ayrılan yer
  let vs = null;
  const vsBtn = [$('gas1'), $('gas2')];
  const vsOn = () => !!vs && (mode === 'vscount' || mode === 'vs' || (mode === 'result' && kind === 'vs'));
  const vsPlayer = (i) => ({ i, run: newRun(), hold: false, score: 0, pulls: 0, best: 0, full: 0, wait: 0, msg: '', msgT: 0, acc: 0,
    wheelA: 0, frontA: 0, mudCoat: 0, flipA: 0, flipV: 0, parts: [], camX: -1, shake: 0, flash: 0 });
  // oyuncunun durumunu çizim ve fizik değişkenlerine yükle / geri al
  function vsIn(p) { run = p.run; wheelA = p.wheelA; frontA = p.frontA; mudCoat = p.mudCoat; flipA = p.flipA; flipV = p.flipV; parts = p.parts; camX = p.camX; shake = p.shake; flash = p.flash; drawPaint = VS_COL[p.i]; }
  function vsOut(p) { p.run = run; p.wheelA = wheelA; p.frontA = frontA; p.mudCoat = mudCoat; p.flipA = flipA; p.flipV = flipV; p.parts = parts; p.camX = camX; p.shake = shake; p.flash = flash; drawPaint = null; }
  function vsHold(i, on) {
    if (!vs) return;
    if (on && (paused || !(mode === 'vs' || mode === 'vscount'))) return;
    vs.P[i].hold = on; vsBtn[i].classList.toggle('on', on);
  }
  function vsRelease() { if (vs) { vsHold(0, false); vsHold(1, false); } }
  function vsQuit() {
    if (!vs) return;
    vsRelease(); vs = null; drawPaint = null;
    run = null; parts = []; mudCoat = 0; flipA = 0; flipV = 0; shake = 0; flash = 0;
  }
  vsBtn.forEach((b, i) => {
    const on = (e) => { e.preventDefault(); unlock(); vsHold(i, true); };
    const off = (e) => { e.preventDefault(); vsHold(i, false); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('pointerleave', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  function startVs() {
    vsQuit();
    kind = 'vs'; rival = null; ghost = null; ghostCol = null;
    st = stats(save.lv, save.tr); load = LOADS[loadIdx]; curLoad = loadIdx;
    vs = { t: VS_TIME, P: [vsPlayer(0), vsPlayer(1)], tick: 0 };
    run = null; parts = []; hold = false; gas.classList.remove('on');
    countT = 3; vs.goT = 0; mode = 'vscount'; show('vshud');
    $('count').style.display = 'none'; blip(440);
  }

  function vsEndPull(p) {
    const s = run.state, d = run.x, full = s === 'full';
    let pts = Math.round(d * 10) + (full ? 250 : 0);
    if (s === 'flip' || s === 'blow') pts = Math.round(pts / 2);
    p.score += pts; p.pulls++; p.best = Math.max(p.best, d); if (full) p.full++;
    p.msg = { full: 'TAM ÇEKİŞ!', stop: 'Durdu', flip: 'Devrildi!', blow: 'Motor patladı!' }[s] + ' +' + pts;
    p.msgT = 1.8;
    if (s === 'blow') { boom(0.7, 0.5); shake = 0.8; flash = 1; buzz(120); }
    if (s === 'flip') { boom(0.4, 0.4); shake = 0.5; buzz(120); flipV = 1.5; flipA = 0; }
    if (full) { blip(523, 0.12); setTimeout(() => blip(784, 0.2), 120); }
    p.wait = s === 'stop' ? 0.9 : 1.6;
  }

  function vsUpdate(dt) {
    if (mode === 'vscount') {
      const prev = Math.ceil(countT);
      countT -= dt;
      const c = Math.ceil(countT);
      if (c !== prev && c > 0) blip(440);
      if (countT <= 0) { blip(880, 0.25); vs.goT = 0.7; mode = 'vs'; }
      engineSound(true, vs.P[0].hold || vs.P[1].hold ? 0.5 : 0.1, 0, 0);
    }
    const live = mode === 'vs';
    if (live) {
      vs.t = Math.max(0, vs.t - dt);
      vs.goT = Math.max(0, vs.goT - dt);
      const sec = Math.ceil(vs.t);
      if (sec !== vs.tick) { vs.tick = sec; if (sec <= 5 && sec > 0) blip(660, 0.08); }
    }
    let eth = 0.1, ev = 0, es = 0;
    for (const p of vs.P) {
      vsIn(p);
      if (live && run.state === 'run') {
        p.acc += dt;
        while (p.acc >= DT && run.state === 'run') { step(run, p.hold, DT, st, load); p.acc -= DT; }
        mudCoat = Math.min(1, mudCoat + (run.slip * 0.5 + run.v * 0.012) * dt);
        if (Math.random() < 0.2 + run.thr * 0.6) {
          const c = Math.round(200 - (0.25 + run.thr * 0.6) * 170);
          const ex = exhaustPos();
          puff(ex.x, ex.y, -0.4 - run.v * 0.5 + Math.random() * 0.4, 1.2 + Math.random() * 0.8, 0.12 + run.thr * 0.1, `rgba(${c},${c},${c},`, 1.4, 0.5 + run.thr * 0.6);
        }
        if (run.slip > 0.02 || run.v > 1.5) {
          const n = run.slip > 0.02 ? 2 : 1;
          for (let k = 0; k < n; k++) chunk(run.x - 0.6, 0.15, -2 - Math.random() * 3 - run.slip * 4, 2 + Math.random() * 3);
        }
        if (run.thr > eth) { eth = run.thr; ev = run.v; es = run.slip; }
        if (run.state !== 'run') vsEndPull(p);
      } else if (run.state !== 'run') {
        p.wait -= dt;
        if (run.state === 'flip') { flipV += 6 * dt; flipA = Math.min(Math.PI * 0.92 - run.pitch, flipA + flipV * dt); }
        if (run.state === 'blow' && Math.random() < 0.6) {
          const ex = exhaustPos();
          puff(ex.x - 0.6, ex.y - 0.4, Math.random() - 0.5, 1 + Math.random(), 0.35, 'rgba(40,40,40,', 2.2, 1.2);
        }
        if (run.state === 'full' && Math.random() < 0.5) {
          const cols = ['#ffc53d', VS_COL[p.i], '#5fc85a', '#fff'];
          parts.push({ x: run.x + (Math.random() - 0.5) * 8, y: 6, vx: (Math.random() - 0.5) * 2, vy: -1, r: 0.09, col: cols[(Math.random() * 4) | 0], life: 2.5, max: 2.5, grow: 0, g: 1.5, conf: true });
        }
        if (live && p.wait <= 0) {
          // yeni çekiş: traktör başa döner
          run = newRun(); p.acc = 0; flipA = flipV = 0; mudCoat = 0; camX = -1;
        }
      } else if (Math.random() < 0.08) {
        const ex = exhaustPos();
        puff(ex.x, ex.y, -0.2 + Math.random() * 0.2, 0.8 + Math.random() * 0.4, 0.1, 'rgba(120,120,120,', 1.6, 0.4);
      }
      if (p.msgT > 0) p.msgT -= dt;
      stepParts(dt);
      vsOut(p);
    }
    if (live) engineSound(true, eth, ev, es);
    if (live && vs.t <= 0) vsFinish();
  }

  function vsFinish() {
    vsRelease();
    for (const p of vs.P) {
      // süre bittiğinde çekişi süren oyuncunun o ana kadarki mesafesi sayılır
      if (p.run.state === 'run') {
        const pts = Math.round(p.run.x * 10);
        p.score += pts; p.pulls++; p.best = Math.max(p.best, p.run.x);
        p.run.state = 'stop'; p.msg = 'Süre bitti +' + pts; p.msgT = 3;
      }
    }
    mode = 'result'; engineSound(false, 0, 0, 0);
    blip(523, 0.15); setTimeout(() => blip(659, 0.15), 150); setTimeout(() => blip(784, 0.35), 300); buzz([60, 60, 60]);
    const [a, b] = vs.P;
    const w = a.score === b.score ? -1 : a.score > b.score ? 0 : 1;
    $('resTitle').textContent = w < 0 ? 'BERABERE! 🤝' : `${VS_NAME[w]} KAZANDI! 🏆`;
    $('resTitle').style.color = w < 0 ? '' : VS_COL[w];
    $('resDist').innerHTML = `<span style="color:${VS_COL[0]}">${fmt(a.score)}</span> - <span style="color:${VS_COL[1]}">${fmt(b.score)}</span>`;
    const line = (p) => `<b style="color:${VS_COL[p.i]}">${p.i ? '🔵 Mavi' : '🔴 Kırmızı'}</b>: ${p.pulls} çekiş, en iyisi ${p.best.toFixed(1)} m${p.full ? `, ${p.full} tam çekiş` : ''}`;
    $('resInfo').innerHTML = `${line(a)}<br>${line(b)}<br><small>${load.name} yük · ${VS_TIME} saniye. Her metre 10 puan, tam çekiş +250. Devrilirsen ya da motoru patlatırsan o çekişin puanı yarıya iner.</small>`;
    $('garBtn').style.display = 'none';
    show('result'); $('result').classList.add('vsres');
  }

  function drawVs(dt) {
    const sH = H, half = sH / 2;
    const L = Math.max(100, half - VS_PAD);
    ctx.fillStyle = '#3a2416'; ctx.fillRect(0, 0, W, sH);
    for (const p of vs.P) {
      ctx.save();
      // Kırmızı: alt yarı, düz. Mavi: üst yarı, ters (karşıdan bakan oyuncu için).
      if (p.i === 1) { ctx.translate(W, half); ctx.rotate(Math.PI); } else ctx.translate(0, half);
      // yarının kenarındaki düğme bölgesi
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
    // orta çizgi
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(0, half - 3, W, 6);
    ctx.fillStyle = '#ffc53d'; ctx.fillRect(0, half - 1, W, 2);
  }

  function laneHud(p, L) {
    const col = VS_COL[p.i];
    ctx.textAlign = 'left'; ctx.font = '900 15px system-ui';
    const tag = `${VS_NAME[p.i]} · ${fmt(p.score)} puan`;
    const tw = ctx.measureText(tag).width + 18;
    ctx.fillStyle = '#2a1a12'; rr(8, 10, tw + 4, 30, 9);
    ctx.fillStyle = col; rr(10, 8, tw, 30, 9);
    ctx.fillStyle = '#fff'; ctx.fillText(tag, 19, 29);
    // ısı çubuğu
    const bw = Math.min(120, W * 0.3), by = 46;
    ctx.fillStyle = '#2a1a12'; rr(10, by, bw, 12, 5);
    const h = Math.min(100, run.heat) / 100;
    ctx.fillStyle = h > 0.8 ? '#e5301b' : h > 0.55 ? '#ffc53d' : '#5fc85a';
    if (h > 0.01) rr(12, by + 2, (bw - 4) * h, 8, 3);
    ctx.font = '900 10px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('ISI', bw + 16, by + 10);
    // mesafe
    ctx.textAlign = 'right'; ctx.font = '900 22px system-ui';
    ctx.lineWidth = 4; ctx.strokeStyle = '#2a1a12';
    const dtx = run.x.toFixed(1) + ' m';
    ctx.strokeText(dtx, W - 12, 31); ctx.fillStyle = '#fff'; ctx.fillText(dtx, W - 12, 31);
    // uyarı / çekiş sonucu
    let msg = '', mcol = '#ffc53d';
    if (p.msgT > 0) { msg = p.msg; mcol = '#fff'; }
    else if (run.state === 'run' && mode === 'vs') msg = run.heat > 80 ? 'MOTOR KIZIYOR!' : run.pitch > 0.55 ? 'ŞAHA KALKIYOR!' : '';
    if (msg) {
      ctx.textAlign = 'center'; ctx.font = `900 ${Math.round(Math.min(26, W / 14))}px system-ui`;
      ctx.lineWidth = 5; ctx.strokeText(msg, W / 2, L * 0.36);
      ctx.fillStyle = mcol; ctx.fillText(msg, W / 2, L * 0.36);
    }
    // süre (her oyuncu kendi yarısında görür)
    const sec = mode === 'vscount' ? VS_TIME : Math.ceil(vs.t);
    ctx.textAlign = 'center'; ctx.font = '900 26px system-ui'; ctx.lineWidth = 5;
    ctx.strokeText(sec, W / 2, 32); ctx.fillStyle = sec <= 10 && mode === 'vs' ? '#ffc53d' : '#fff'; ctx.fillText(sec, W / 2, 32);
    // geri sayım
    let big = '';
    if (mode === 'vscount') big = String(Math.max(1, Math.ceil(countT)));
    else if (mode === 'vs' && vs.goT > 0) big = 'ÇEK!';
    if (big) {
      ctx.font = `900 ${Math.round(Math.min(96, L * 0.32))}px system-ui`; ctx.lineWidth = 8;
      ctx.strokeText(big, W / 2, L * 0.62); ctx.fillStyle = '#fff'; ctx.fillText(big, W / 2, L * 0.62);
    }
    // sonuç: her oyuncuya kendi gözünden
    if (mode === 'result') {
      const o = vs.P[1 - p.i];
      const t = p.score === o.score ? 'BERABERE! 🤝' : p.score > o.score ? 'KAZANDIN! 🏆' : 'KAYBETTİN';
      ctx.fillStyle = 'rgba(42,26,18,.55)'; ctx.fillRect(0, 0, W, L);
      ctx.font = `900 ${Math.round(Math.min(40, W / 10))}px system-ui`; ctx.lineWidth = 6;
      ctx.strokeText(t, W / 2, L * 0.42); ctx.fillStyle = p.score >= o.score ? '#ffc53d' : '#fff'; ctx.fillText(t, W / 2, L * 0.42);
      ctx.font = '900 22px system-ui';
      const sc = `Sen ${fmt(p.score)} · Rakip ${fmt(o.score)}`;
      ctx.strokeText(sc, W / 2, L * 0.42 + 34); ctx.fillStyle = '#fff'; ctx.fillText(sc, W / 2, L * 0.42 + 34);
    }
    ctx.textAlign = 'left';
  }

  goMenu('home');
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
